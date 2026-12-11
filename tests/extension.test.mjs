import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSkill } from '../validator/validate.mjs';
import { countWords, uppercase } from '../examples/text-tools/text.mjs';
import { uppercaseFile } from '../examples/file-tools/text.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
async function fixture(t) {
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'cwl-skill-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const skill=path.join(dir,'text-tools');
  await fs.cp(path.join(root,'examples/text-tools'),skill,{recursive:true});
  return skill;
}

test('published single and packed skills are discovered and statically checked',async()=>{
  assert.deepEqual(await validateSkill(path.join(root,'examples/text-tools')),{count:2,warnings:[]});
  assert.deepEqual(await validateSkill(path.join(root,'examples/file-tools')),{count:1,warnings:[]});
  assert.equal((await validateSkill(path.join(root,'skill-add-cwl-tools'))).count,0);
});

test('static module check does not evaluate code',async t=>{
  const skill=await fixture(t);
  await fs.writeFile(path.join(skill,'text.mjs'),"export * from './functions.mjs'; throw Error('must not run');");
  await fs.writeFile(path.join(skill,'functions.mjs'),'export function countWords(){}; export function uppercase(){}');
  assert.equal((await validateSkill(skill)).count,2);
});
test('missing export, path escape and duplicate process ID are diagnosed',async t=>{
  const skill=await fixture(t);
  const cwl=path.join(skill,'tools.cwl');
  const original=await fs.readFile(cwl,'utf8');
  for(const [from,to,error] of [
    ['export: countWords','export: missing',/Missing export/],
    ['module: text.mjs','module: ../outside.mjs',/Path leaves/],
    ['id: "#uppercase"','id: "#count-words"',/Duplicate/]
  ]){
    await fs.writeFile(cwl,original.replace(from,to));
    await assert.rejects(validateSkill(skill),error);
  }
});
test('metadata must be a local path, not inline YAML or a remote URL',async t=>{
  const skill=await fixture(t);
  const md=path.join(skill,'SKILL.md');
  const text=await fs.readFile(md,'utf8');
  for(const bad of ['https://example.com/tools.cwl','../tools.cwl','tools.cwl#foo']){
    await fs.writeFile(md,text.replace('cwl-tools: tools.cwl','cwl-tools: '+bad));
    await assert.rejects(validateSkill(skill),/relative file path|Path leaves/);
  }
});
test('trusted example functions return the declared values and native files',async()=>{
  assert.deepEqual(countWords({text:'  one two\nthree  '}),{count:3});
  assert.deepEqual(countWords({text:''}),{count:0});
  assert.deepEqual(uppercase({text:'abc'}),{result:'ABC'});
  const document=new File(['abc'],'sample.txt',{type:'text/plain'});
  const {result}=await uppercaseFile({document});
  assert.ok(result instanceof File);
  assert.equal(await result.text(),'ABC');
  assert.equal(result.type,'text/plain');
});

test('specification site uses the shared Primer theme and the W3ID namespace', async () => {
  const page = await fs.readFile(path.join(root, 'docs/index.md'), 'utf8');
  const config = await fs.readFile(path.join(root, 'docs/_config.yml'), 'utf8');
  const alias = await fs.readFile(path.join(root, 'docs/spec/index.html'), 'utf8');
  const spec = await fs.readFile(path.join(root, 'spec/specification.md'), 'utf8');
  assert.match(config, /^theme: jekyll-theme-primer$/m);
  assert.match(page, /^layout: default$/m);
  assert.match(page, /^## Specification$/m);
  for (const section of ['Discovery', 'Exposed processes', 'Execution', 'Validation', 'Scope']) {
    assert.ok(page.includes(section));
  }
  assert.ok(page.includes('cwl-tools: tools.cwl'));
  assert.ok(page.includes('https://w3id.org/open-cwl-extensions/operation-bindings/#'));
  assert.ok(alias.includes('../#specification'));
  assert.ok(spec.includes('../docs/index.md#specification'));
  assert.doesNotMatch(page, /builder\.html|<img\b|<svg\b|!\[/);
});

test('discovery accepts a standard command-line tool in different CWL versions', async t => {
  const skill = await fixture(t);
  const example = path.join(root, 'examples/command-line-tool');
  const actual = await validateSkill(example);
  assert.equal(actual.count, 1);
  assert.match(actual.warnings.join(' '), /CWL version v1\.0 discovered/);
  const cwl = await fs.readFile(path.join(example, 'tools.cwl'), 'utf8');
  for (const version of ['v1.0', 'v1.1', 'v1.2', 'v1.3', 'v99.0']) {
    await fs.writeFile(path.join(skill, 'tools.cwl'), cwl.replace('v1.0', version));
    const result = await validateSkill(skill);
    assert.equal(result.count, 1);
    assert.match(result.warnings.join(' '), /not covered/);
    if (version !== 'v1.2') assert.ok(result.warnings.some(w => w.includes('CWL version ' + version + ' discovered')));
  }
});
test('unknown version and class are discovered with a warning, not certified', async t => {
  const skill = await fixture(t);
  await fs.writeFile(path.join(skill, 'tools.cwl'), 'cwlVersion: v99.0\nclass: FutureProcess\n');
  const result = await validateSkill(skill);
  assert.equal(result.count, 1);
  assert.ok(result.warnings.some(w => w.includes('v99.0')));
  assert.ok(result.warnings.some(w => w.includes('FutureProcess')));
});
test('missing, empty and non-string CWL versions are rejected', async t => {
  const skill = await fixture(t);
  for (const header of ['', 'cwlVersion: ""\n', 'cwlVersion: 1.2\n']) {
    await fs.writeFile(path.join(skill, 'tools.cwl'), header + 'class: CommandLineTool\n');
    await assert.rejects(validateSkill(skill), /nonempty cwlVersion string/);
  }
});
test('browser binding profile remains checked for v1.2 only', async t => {
  const skill = await fixture(t);
  const file = path.join(skill, 'tools.cwl');
  const cwl = await fs.readFile(file, 'utf8');
  await fs.writeFile(file, cwl.replace('v1.2', 'v1.3').replace('export: countWords', 'export: notPresent'));
  const result = await validateSkill(skill);
  assert.equal(result.count, 2);
  assert.match(result.warnings.join(' '), /version-specific validation/);
});
