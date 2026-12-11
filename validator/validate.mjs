import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { parse } from 'yaml';

export const NS = 'https://w3id.org/open-cwl-extensions/operation-bindings/#';
const bindingClass = NS + 'ECMAScriptModuleWorker';
const classes = new Set(['Operation', 'CommandLineTool', 'ExpressionTool', 'Workflow']);
const primitive = new Set(['null','boolean','int','long','float','double','string','File']);
const own = (o,k) => Object.hasOwn(o,k);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const fail = message => { throw new Error(message); };

function safeRelative(value) {
  if (!nonempty(value) || /[\\:?#\x00-\x1f]/.test(value) || path.isAbsolute(value) || value.endsWith('/')) fail('Expected a local relative file path: ' + value);
  return value;
}

async function inside(root, directory, reference) {
  const resolved = path.resolve(directory, safeRelative(reference));
  function check(candidate) {
    const rel = path.relative(root, candidate);
    if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) fail('Path leaves the skill: ' + reference);
  }
  check(resolved);
  const real = await fs.realpath(resolved);
  check(real);
  if (!(await fs.stat(real)).isFile()) fail('Expected a file: ' + reference);
  return real;
}

function readYaml(text) {
  return parse(text, { uniqueKeys: true, stringKeys: true, maxAliasCount: 50 });
}

function parseFrontmatter(markdown) {
  const match = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(markdown);
  if (!match || match.index !== 0) fail('SKILL.md needs YAML frontmatter.');
  const metadata = readYaml(match[1]);
  if (!object(metadata) || !nonempty(metadata.name) || !nonempty(metadata.description)) fail('SKILL.md needs a name and a description.');
  if (metadata.name.length > 64 || !/^[\p{Ll}\p{N}]+(?:-[\p{Ll}\p{N}]+)*$/u.test(metadata.name)) fail('Invalid skill name.');
  if (metadata.description.length > 1024) fail('Skill description exceeds 1024 characters.');
  if (metadata.metadata !== undefined && (!object(metadata.metadata) || Object.values(metadata.metadata).some(v => typeof v !== 'string'))) fail('metadata must map keys to strings.');
  return metadata;
}

function containsDirective(value, seen = new WeakSet()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return false;
  seen.add(value);
  return Object.keys(value).some(k => k === '$import' || k === '$include' || containsDirective(value[k], seen));
}

function listProcesses(doc) {
  if (!object(doc) || !nonempty(doc.cwlVersion)) fail('The tools document must declare a nonempty cwlVersion string.');
  if (own(doc,'$graph')) {
    if (own(doc,'class') || !Array.isArray(doc.$graph) || !doc.$graph.length) fail('A packed document needs a nonempty $graph and no root class.');
    const ids = new Set();
    for (const p of doc.$graph) {
      if (!object(p) || !nonempty(p.id)) fail('Each packed process needs an ID.');
      const id = p.id.replace(/^#/,'');
      if (!id || ids.has(id)) fail('Duplicate or empty process ID: ' + p.id);
      ids.add(id);
    }
    return doc.$graph;
  }
  return [doc];
}

function requirements(p, namespaces) {
  let list = p.requirements ?? [];
  if (object(list)) list = Object.entries(list).map(([name,value]) => {
    if (!object(value)) fail('Requirement must be a mapping: ' + name);
    if (own(value,'class') && value.class !== name) fail('Conflicting requirement class: ' + name);
    return { ...value, class:name };
  });
  if (!Array.isArray(list)) fail('requirements must be a map or list.');
  return list.map(r => {
    if (!object(r) || !nonempty(r.class)) fail('Requirement needs a class.');
    const match = /^([^:]+):(.+)$/.exec(r.class);
    const uri = match && own(namespaces,match[1]) ? namespaces[match[1]] + match[2] : r.class;
    return { ...r, class:uri };
  });
}

function supportedType(t) {
  if (typeof t === 'string') {
    if (t.endsWith('?')) return supportedType(t.slice(0,-1));
    if (t.endsWith('[]')) return supportedType(t.slice(0,-2));
    return primitive.has(t);
  }
  if (Array.isArray(t)) return t.length > 0 && t.every(supportedType);
  return object(t) && t.type === 'array' && supportedType(t.items);
}

function checkPorts(p, field, warnings) {
  const ports = p[field];
  if (!Array.isArray(ports) && !object(ports)) fail(field + ' must be a map or list.');
  const entries = Array.isArray(ports) ? ports.map(x => [x?.id, x]) : Object.entries(ports);
  const names = new Set();
  for (const [id, declaration] of entries) {
    if (!nonempty(id)) fail('Missing ' + field + ' parameter ID.');
    const local = id.split(/[#/]/).at(-1);
    if (!local || names.has(local)) fail('Duplicate local ' + field + ' name: ' + local);
    names.add(local);
    const t = object(declaration) ? declaration.type : declaration;
    if (t === undefined || t === null) fail('Missing type for ' + field + '/' + local);
    if (!supportedType(t)) warnings.push('Type outside the initial browser profile: ' + field + '/' + local);
  }
}

async function checkExport(root, directory, modulePath, name) {
  if (!vm.SourceTextModule) fail('Run Node with --experimental-vm-modules for static export checks.');
  if (!nonempty(name)) fail('Missing named export.');
  const modules = new Map();
  async function get(filename) {
    if (!modules.has(filename)) modules.set(filename,new vm.SourceTextModule(await fs.readFile(filename,'utf8'),{ identifier:filename }));
    return modules.get(filename);
  }
  const main = await get(await inside(root,directory,modulePath));
  await main.link(async (specifier,parent) => {
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) fail('Cannot statically check unbundled import: ' + specifier);
    return get(await inside(root,path.dirname(parent.identifier),specifier));
  });
  if (!Object.getOwnPropertyNames(main.namespace).includes(name)) fail('Missing export ' + name + ' in ' + modulePath);
}

export async function validateSkill(input) {
  const root = await fs.realpath(path.basename(input) === 'SKILL.md' ? path.dirname(input) : input);
  const skill = parseFrontmatter(await fs.readFile(await inside(root,root,'SKILL.md'),'utf8'));
  if (path.basename(root) !== skill.name) fail('Skill name must match its folder: ' + skill.name);
  const reference = skill.metadata?.['cwl-tools'];
  if (reference === undefined) return { count:0, warnings:['No cwl-tools metadata; ordinary Agent Skill.'] };
  const manifest = await inside(root,root,reference);
  const doc = readYaml(await fs.readFile(manifest,'utf8'));
  if (containsDirective(doc)) fail('External CWL imports/includes are not supported by this local checker.');
  const processes = listProcesses(doc);
  const warnings = [];
  const checkedVersion = doc.cwlVersion === 'v1.2';
  if (!checkedVersion) warnings.push('CWL version ' + doc.cwlVersion + ' discovered; version-specific validation and execution are not covered by this local checker.');
  for (const p of processes) {
    const prefix = p.id ?? p.label ?? 'process';
    try {
      if (!object(p) || !nonempty(p.class)) fail('A CWL process needs a class.');
      if (!classes.has(p.class)) {
        if (checkedVersion) fail('Unknown CWL process class for this local checker.');
        warnings.push(prefix + ': process class ' + p.class + ' is not covered by this local checker.');
        continue;
      }
      if (!checkedVersion) continue;
      if (p.class !== 'Operation') {
        warnings.push(prefix + ': ' + p.class + ' discovered; full validation and execution not covered.');
        continue;
      }
      checkPorts(p,'inputs',warnings);
      checkPorts(p,'outputs',warnings);
      const namespaces = { ...doc.$namespaces, ...p.$namespaces };
      const reqs = requirements(p,namespaces);
      const bindings = reqs.filter(r=>r.class===bindingClass);
      if (bindings.length > 1) fail('Duplicate ECMAScriptModuleWorker binding.');
      for (const req of reqs) {
        if (req.class !== bindingClass) warnings.push(prefix + ': requirement not checked: ' + req.class);
      }
      if (!bindings.length) {
        warnings.push(prefix + ': no supported execution binding.');
        continue;
      }
      const { module, export: name, ...other } = bindings[0];
      if (Object.keys(other).some(k=>k!=='class')) fail('Unexpected binding field.');
      if (!nonempty(module) || !nonempty(name)) fail('Binding needs module and export.');
      if (/[$][({]/.test(module) || /[$][({]/.test(name)) fail('Binding module and export must be literal strings.');
      await checkExport(root,path.dirname(manifest),module,name);
    } catch (error) { fail(prefix + ': ' + error.message); }
  }
  return { count:processes.length, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('--help')) {
    console.log('Usage: npm run validate -- <skill folder or SKILL.md> [...]');
    if (!args.length) process.exitCode = 1;
  } else {
    for (const input of args) {
      try {
        const { count,warnings } = await validateSkill(input);
        console.log(input + ': local checks completed (' + count + ' discovered processes; see notes for unsupported features).');
        for (const warning of warnings) console.warn('  Note: ' + warning);
      } catch (error) {
        console.error(input + ': ' + error.message);
        process.exitCode = 1;
      }
    }
  }
}
