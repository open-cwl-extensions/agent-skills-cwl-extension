export const NAMESPACE = 'https://open-cwl-extensions.github.io/cwl-operation-bindings/#';
export const TYPES = [
  ['string','Text'],
  ['int','Whole number'],
  ['double','Number with decimals'],
  ['boolean','Yes or no'],
  ['File','File (photo, document, audio, …)']
];

const namePattern = /^[A-Za-z_][A-Za-z0-9_]*$/;
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const q = value => JSON.stringify(value);
export const slug = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'tool';
export const newPort = name => ({ name, title:'', type:'string', multiple:false, optional:false, format:'', hasDefault:false, defaultValue:'' });
export const newTool = () => ({ id:'new-tool', title:'New tool', description:'', module:'text.mjs', functionName:'run', inputs:[newPort('input')], outputs:[newPort('result')] });
export const firstTool = () => ({ id:'count-words', title:'Count words', description:'Count the words in a piece of text.', module:'text.mjs', functionName:'countWords', inputs:[newPort('text')], outputs:[{...newPort('count'),type:'int'}] });

function defaultValue(p) {
  switch(p.type) {
    case 'string': return p.defaultValue;
    case 'boolean':
      if (!['true','false'].includes(p.defaultValue)) throw Error('Choose yes or no.');
      return p.defaultValue === 'true';
    case 'int': case 'double': {
      if (!p.defaultValue.trim() || !Number.isFinite(Number(p.defaultValue))) throw Error('Enter a number.');
      const number = Number(p.defaultValue);
      if (p.type === 'int' && (!Number.isInteger(number) || number < -2147483648 || number > 2147483647)) throw Error('Enter a whole number in the CWL int range.');
      return number;
    }
    default: throw Error('Defaults are supported only for text, numbers and yes/no values.');
  }
}
function formats(p) {
  return p.format.split(/\r?\n|,/).map(v=>v.trim()).filter(Boolean).map(value=>{
    if (/^https?:\/\/[^\s]+$/i.test(value)) return value;
    if (/^[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*\/[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*$/.test(value)) return 'https://www.iana.org/assignments/media-types/'+value.toLowerCase();
    throw Error('Use an exact media type, such as image/png, or a full format URL. Wildcards are not supported.');
  });
}
function typeOf(p) {
  let type = p.multiple ? {type:'array',items:p.type} : p.type;
  return p.optional ? ['null',type] : type;
}
export function check(tools) {
  const errors=[];
  if (!Array.isArray(tools)||!tools.length) return ['Add at least one piece of code.'];
  const ids=new Set();
  for (const [i,t] of tools.entries()) {
    const prefix = 'Tool '+(i+1)+': ';
    if (!t.title.trim()) errors.push(prefix+'give it a name.');
    if (!t.description.trim()) errors.push(prefix+'explain what it does.');
    if (!idPattern.test(t.id)||ids.has(t.id)) errors.push(prefix+'use a unique technical name with letters, numbers and dashes.');
    ids.add(t.id);
    if (!t.module.trim()||/^[\/\\]|[:\\?#\x00-\x1f]|\$\(|\$\{/.test(t.module)||t.module.endsWith('/')||t.module.split('/').includes('..')) errors.push(prefix+'enter a relative path inside the skill.');
    if (!namePattern.test(t.functionName)) errors.push(prefix+'enter the exported function name.');
    for (const side of ['inputs','outputs']) {
      const names=new Set();
      for (const [j,p] of t[side].entries()) {
        const label=prefix+side.slice(0,-1)+' '+(j+1)+': ';
        if (!namePattern.test(p.name)||names.has(p.name)) errors.push(label+'use a unique name with letters, numbers or underscores, starting with a letter or underscore.');
        names.add(p.name);
        if (!TYPES.some(([type])=>type===p.type)) errors.push(label+'choose a type.');
        if (p.type==='File'&&p.format.trim()) {
          try { const values = formats(p); if (side==='outputs' && values.length!==1) errors.push(label+'choose one format for the returned file.'); } catch(error) { errors.push(label+error.message); }
        }
        if (side==='inputs'&&p.hasDefault) {
          if(p.multiple||p.type==='File') errors.push(label+'a list or file cannot have a default in this builder.');
          else try { defaultValue(p); } catch(error) { errors.push(label+error.message); }
        }
      }
    }
  }
  return errors;
}
function portLines(ports, side, indent) {
  const pad=' '.repeat(indent);
  if (!ports.length) return [pad+side+': {}'];
  const result=[pad+side+':'];
  for(const p of ports) {
    const name=pad+'  '+q(p.name)+':';
    const hasDefault=side==='inputs'&&p.hasDefault;
    const types=typeOf(p);
    const fs=p.type==='File'&&p.format.trim()?formats(p):[];
    if(!p.title.trim()&&!hasDefault&&!fs.length&&typeof types==='string') {
      result.push(name+' '+q(types));
    } else {
      result.push(name,pad+'    type: '+q(types));
      if(p.title.trim()) result.push(pad+'    label: '+q(p.title));
      if(fs.length) result.push(pad+'    format: '+q(side==='outputs'?fs[0]:fs));
      if(hasDefault) result.push(pad+'    default: '+q(defaultValue(p)));
    }
  }
  return result;
}
function operation(t,pad,graph) {
  const prefix=' '.repeat(pad), inner=' '.repeat(pad+(graph?2:0));
  return [
    prefix+(graph?'- ':'')+'class: Operation',
    inner+'id: '+q('#'+t.id),
    inner+'label: '+q(t.title),
    inner+'doc: '+q(t.description),
    '',
    inner+'requirements:',
    inner+'  binding:ECMAScriptModuleWorker:',
    inner+'    module: '+q(t.module),
    inner+'    export: '+q(t.functionName),
    '',
    ...portLines(t.inputs,'inputs',inner.length),
    '',
    ...portLines(t.outputs,'outputs',inner.length)
  ].join('\n');
}
export function generate(tools) {
  const errors=check(tools);
  if(errors.length) throw Error(errors.join('\n'));
  const header='cwlVersion: v1.2\n\n$namespaces:\n  binding: '+q(NAMESPACE)+'\n\n';
  return header+(tools.length===1?operation(tools[0],0,false):'$graph:\n'+tools.map(t=>operation(t,2,true)).join('\n\n'))+'\n';
}
export function functionShape(tool) {
  // Show names as object properties; do not generate fake implementation.
  const inputs=tool.inputs.map(p=>p.name).filter(name=>namePattern.test(name));
  const outputs=tool.outputs.map(p=>p.name).filter(name=>namePattern.test(name));
  return 'export async function '+(namePattern.test(tool.functionName)?tool.functionName:'run')+'({ '+inputs.join(', ')+' }) {\n  // Write your code here.\n  // Return an object with: '+(outputs.join(', ')||'no outputs')+'.\n}\n';
}
