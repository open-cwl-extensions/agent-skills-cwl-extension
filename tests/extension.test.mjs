import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { validateSkill } from '../validator/validate.mjs';
import { check, generate, firstTool, newPort } from '../docs/generate.mjs';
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
test('builder generates valid YAML for the documented single operation',async t=>{
  const skill=await fixture(t);
  const yaml=generate([firstTool()]),cwl=parse(yaml);
  assert.equal(cwl.class,'Operation');
  assert.equal(cwl.$namespaces.binding,'https://w3id.org/open-cwl-extensions/operation-bindings/#');
  assert.equal(cwl.inputs.text,'string');
  assert.equal(cwl.outputs.count,'int');
  await fs.writeFile(path.join(skill,'tools.cwl'),yaml);
  assert.equal((await validateSkill(skill)).count,1);
});
test('builder handles multiple tools, named ports, arrays, optional values and defaults',()=>{
  const a=firstTool();
  const b={...firstTool(),id:'photo-list',title:'Photos: "for a collage"',functionName:'makeCollage',inputs:[
    {...newPort('photos'),type:'File',multiple:true,format:'image/png, image/jpeg'},
    {...newPort('columns'),type:'int',hasDefault:true,defaultValue:'3'},
    {...newPort('caption'),optional:true}
  ],outputs:[{...newPort('result'),type:'File',format:'image/png'}]};
  const doc=parse(generate([a,b]));
  assert.equal(doc.$graph.length,2);
  assert.equal(doc.$graph[1].id,'#photo-list');
  assert.equal(doc.$graph[1].label,b.title);
  assert.deepEqual(doc.$graph[1].inputs.photos.type,{type:'array',items:'File'});
  assert.deepEqual(doc.$graph[1].inputs.photos.format,['https://www.iana.org/assignments/media-types/image/png','https://www.iana.org/assignments/media-types/image/jpeg']);
  assert.equal(doc.$graph[1].inputs.columns.default,3);
  assert.equal(doc.$graph[1].outputs.result.format,'https://www.iana.org/assignments/media-types/image/png');
  assert.deepEqual(doc.$graph[1].inputs.caption.type,['null','string']);
});
test('builder rejects invalid names, paths, duplicate IDs and invalid defaults or media ranges',()=>{
  const a=firstTool();
  assert.ok(check([a,{...a}]).length);
  assert.ok(check([{...a,module:'https://example.com/a.mjs'}]).length);
  assert.ok(check([{...a,inputs:[newPort('bad name')]}]).length);
  assert.ok(check([{...a,inputs:[{...newPort('x'),type:'int',hasDefault:true,defaultValue:'1.2'}]}]).length);
  assert.ok(check([{...a,inputs:[{...newPort('file'),type:'File',format:'image/*'}]}]).length);
  assert.ok(check([{...a,outputs:[{...newPort('file'),type:'File',format:'image/png,image/jpeg'}]}]).length);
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

test('website preserves the example, builder and existing entry points', async () => {
  const page = name => fs.readFile(path.join(root, 'docs', name), 'utf8');
  const [home, example, builder, layout] = await Promise.all([
    page('index.html'), page('example.html'), page('builder.html'), page('_layouts/default.html')
  ]);
  assert.match(home, /href="example\.html"/);
  for (const id of ['first', 'with-ai', 'check']) assert.ok(home.includes('id="' + id + '"'));
  assert.ok(home.includes('href="skill.zip"'));
  for (const id of ['sample', 'count', 'count-result']) assert.ok(example.includes('id="' + id + '"'));
  assert.ok(example.includes('src="home.mjs"'));
  for (const id of ['tool-tabs','add-tool','remove-tool','tool-title','tool-description','tool-id','module','function','inputs','outputs','add-input','add-output','errors','yaml','download','copy','status','stub']) {
    assert.ok(builder.includes('id="' + id + '"'), 'Missing builder control: ' + id);
  }
  assert.ok(builder.includes('src="builder.mjs"'));
  assert.ok(layout.includes('/example.html'));
});
