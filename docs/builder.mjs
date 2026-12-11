import { TYPES, firstTool, newTool, newPort, slug, check, generate, functionShape } from './generate.mjs';

const $=id=>document.getElementById(id);
let tools=[firstTool()], selected=0, yaml='';
const current=()=>tools[selected];
const element=(tag,attrs={},text='')=>{
  const node=document.createElement(tag);
  for(const [key,value] of Object.entries(attrs)) {
    if(key==='class') node.className=value;
    else if(key==='checked'||key==='disabled') node[key]=value;
    else node.setAttribute(key,value);
  }
  if(text) node.textContent=text;
  return node;
};
function renderTabs(){
  const wrap=$('tool-tabs');wrap.replaceChildren();
  tools.forEach((t,index)=>{
    const b=element('button',{type:'button',class:'tab','aria-pressed':String(index===selected)},t.title||'Untitled tool');
    b.addEventListener('click',()=>{selected=index;render();});
    wrap.append(b);
  });
  $('remove-tool').hidden=tools.length===1;
}
function field(container,id,label,value,change,options) {
  const box=element('div',{class:'field'});
  box.append(element('label',{for:id},label));
  let input;
  if(options){
    input=element('select',{id});
    for(const [v,t] of options) input.append(element('option',{value:v},t));
  } else input=element('input',{id,type:'text'});
  input.value=value;
  input.addEventListener(options?'change':'input',()=>change(input.value));
  box.append(input);container.append(box);
  return input;
}
function toggle(container,id,label,value,change){
  const l=element('label',{class:'check',for:id});
  const input=element('input',{id,type:'checkbox',checked:value});
  input.addEventListener('change',()=>change(input.checked));
  l.append(input,document.createTextNode(label));container.append(l);
  return input;
}
function renderPorts(side){
  const area=$(side), list=current()[side];
  area.replaceChildren();
  if(!list.length) area.append(element('p',{class:'empty'},side==='inputs'?'This code does not need any inputs.':'This code does not return any values.'));
  list.forEach((p,index)=>{
    const id=side+'-'+index;
    const card=element('div',{class:'param'});
    const head=element('div',{class:'param-head'});
    head.append(element('h3',{},(side==='inputs'?'Input ':'Result ')+(index+1)));
    const remove=element('button',{type:'button',class:'subtle-button danger-button','aria-label':'Remove '+(side==='inputs'?'input ':'result ')+(index+1)},'Remove');
    remove.addEventListener('click',()=>{list.splice(index,1);renderPorts(side);update();});
    head.append(remove);card.append(head);
    field(card,id+'-name','What does your code call it?',p.name,v=>{p.name=v;update();});
    field(card,id+'-type','What kind of value is it?',p.type,v=>{p.type=v;if(v==='File')p.hasDefault=false;renderPorts(side);update();},TYPES);
    toggle(card,id+'-list','It can be a list of values',p.multiple,v=>{p.multiple=v;if(v)p.hasDefault=false;renderPorts(side);update();});
    toggle(card,id+'-optional','It is OK if this is missing (null)',p.optional,v=>{p.optional=v;update();});
    const details=element('details');details.append(element('summary',{},'More details (optional)'));
    field(details,id+'-title','Label to show to people',p.title,v=>{p.title=v;update();});
    if(p.type==='File') {
      const input=field(details,id+'-format',side==='inputs'?'File types (for example image/png)':'File type of the result (for example image/png)',p.format,v=>{p.format=v;update();});
      input.placeholder=side==='inputs'?'image/png, image/jpeg':'image/png';
      details.append(element('p',{class:'hint'},side==='inputs'?'Use exact media types or CWL format URLs, separated by commas. Leave blank for any file.':'Use one exact media type or CWL format URL. Leave blank if no format is declared.'));
    }
    if(side==='inputs'&&!p.multiple&&p.type!=='File'){
      toggle(details,id+'-default','Fill in a starting value',p.hasDefault,v=>{p.hasDefault=v;if(v&&p.type==='boolean'&&!p.defaultValue)p.defaultValue='false';renderPorts(side);update();});
      if(p.hasDefault){
        field(details,id+'-value','Starting value',p.defaultValue,v=>{p.defaultValue=v;update();},p.type==='boolean'?[['true','Yes'],['false','No']]:undefined);
        details.open=true;
      }
    }
    if(p.title||p.format)details.open=true;
    card.append(details);area.append(card);
  });
}
function render(){
  const t=current();
  for(const [id,key] of [['tool-title','title'],['tool-description','description'],['tool-id','id'],['module','module'],['function','functionName']])$(id).value=t[key];
  renderTabs();renderPorts('inputs');renderPorts('outputs');update();
}
function update(){
  const errors=check(tools);
  $('errors').textContent=errors.join('\n');
  $('copy').disabled=$('download').disabled=errors.length>0;
  yaml=errors.length?'':generate(tools);
  $('yaml').textContent=yaml||'Finish the answers to make your CWL file.';
  $('stub').textContent=functionShape(current());
  $('status').textContent='';
}
for(const [id,key] of [['tool-title','title'],['tool-description','description'],['tool-id','id'],['module','module'],['function','functionName']]){
  $(id).addEventListener('input',()=>{
    const t=current(),oldSlug=slug(t.title);
    t[key]=$(id).value;
    if(key==='title'&&t.id===oldSlug){
      t.id=slug(t.title);
      $('tool-id').value=t.id;
    }
    if(key==='title')renderTabs();
    update();
  });
}
$('add-tool').addEventListener('click',()=>{
  const t=newTool();
  let n=tools.length+1;
  while(tools.some(x=>x.id==='tool-'+n))n++;
  t.id='tool-'+n;t.title='Tool '+n;
  tools.push(t);selected=tools.length-1;render();$('tool-title').focus();
});
$('remove-tool').addEventListener('click',()=>{
  if(tools.length===1)return;
  tools.splice(selected,1);selected=Math.min(selected,tools.length-1);render();
});
for(const side of ['inputs','outputs']){
  $('add-'+side.slice(0,-1)).addEventListener('click',()=>{
    const list=current()[side];let n=list.length+1;
    const prefix=side==='inputs'?'input':'result';
    while(list.some(p=>p.name===prefix+n))n++;
    list.push(newPort(prefix+n));renderPorts(side);update();
    $(side+'-'+(list.length-1)+'-name').focus();
  });
}
$('copy').addEventListener('click',async()=>{
  if(!yaml)return;
  try { await navigator.clipboard.writeText(yaml);$('status').textContent='Copied. Paste into tools.cwl.'; }
  catch { $('status').textContent='Copy is unavailable here. Select the text above or download the file.'; }
});
$('download').addEventListener('click',()=>{
  if(!yaml)return;
  const url=URL.createObjectURL(new Blob([yaml],{type:'text/yaml'}));
  const a=element('a',{href:url,download:'tools.cwl'});document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('status').textContent='Save tools.cwl next to SKILL.md.';
});
render();
