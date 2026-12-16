'use strict';
const $ = id => document.getElementById(id);
const strings = [...document.querySelectorAll('[data-en]')].map(el => [el, el.textContent]);
const labels = {
  sample:['虚构示例','Synthetic sample'], review:['含错示例（虚构）','Synthetic sample with errors'],
  local:['本地文件','Local file'], empty:['请选择训练日志或试用示例。','Open a log or try a sample.'],
  loading:['正在读取…','Reading…'], size:['文件超过 2 MiB，请分批导入。','File exceeds 2 MiB. Split it into smaller logs.'],
  read:['读取失败，请确认文件为 UTF-8 编码。','Cannot read the file. Check the UTF-8 encoding.'],
  duplicate:['场次重复','Duplicate session'],columns:['列数不符','Wrong column count'],
  missing_rating:['评分漏填','Missing rating'],quoting:['引号有误','Malformed quotes'],
  invalid:['字段无效','Invalid fields'],kept:['保留','Kept'],excluded:['排除','Excluded']
};
let en = !navigator.language.toLowerCase().startsWith('zh');
let current, findings=[], version=0, mode='empty', error='';
const pages = {flags:0,body:0};
const t = (zh,english) => en ? english : zh;
const label = key => t(...labels[key]);
function add(parent,tag,value) {
  const el=document.createElement(tag);
  el.textContent=value;
  parent.append(el);
  return el;
}
function reset(next){
  current=null;
  findings=[];
  error='';
  mode=next;
  pages.flags=pages.body=0;
  return ++version;
}
function renderRows(id,rows,values) {
  const body=$(id), nav=$(id+'Nav'), size=50;
  body.replaceChildren();
  nav.replaceChildren();
  body.closest('.scroll').scrollTop=0;
  const page=pages[id];
  for(const row of rows.slice(page*size,(page+1)*size)){
    const tr=add(body,'tr','');
    values(row).forEach((value,i)=>{
      const cell=add(tr,'td',value);
      if (row.action && i===1) cell.className=row.action;
    });
  }
  nav.hidden=rows.length<=size;
  if(nav.hidden)return;
  const count=Math.ceil(rows.length/size);
  const previous=add(nav,'button',t('上一页','Previous'));
  add(nav,'span',(page+1)+' / '+count);
  const next=add(nav,'button',t('下一页','Next'));
  previous.disabled=page===0;
  next.disabled=page===count-1;
  function move(delta) {
    pages[id]+=delta;
    renderRows(id,rows,values);
    body.closest('.scroll').focus();
  }
  previous.onclick=()=>move(-1);
  next.onclick=()=>move(1);
}
function render(){
  const r=current;
  document.documentElement.lang=t('zh-CN','en');
  for(const [el,zh] of strings) el.textContent=t(zh,el.dataset.en);
  $('status').className=error||r?.issues.length?'warn':'';
  $('clear').hidden=mode==='empty';
  $('issues').hidden=!findings.length;
  $('stats').hidden=$('report').hidden=!r?.accepted;
  for(const id of ['stats','flags','flagsNav','body','bodyNav']) $(id).replaceChildren();
  if(!r){
    $('status').textContent=error||label(mode);
    return;
  }
  $('status').textContent=label(mode)+' · '+t(
    '共 '+r.total+' 行，纳入 '+r.accepted+' 行，排除 '+r.issues.length+' 行',
    r.total+' rows · '+r.accepted+' kept · '+r.issues.length+' excluded');
  if(findings.length)renderRows('flags',findings,row=>
    [row.line,label(row.action),label(row.code),row.fields.split('|').join(', ')||'—',row.group||'—']);
  if(!r.accepted)return;
  const stats=[
    [t('训练场次','Sessions'),r.accepted],
    [t('总距离（米）','Meters'),r.meters],
    [t('报告疼痛 / 已评','Pain / rated'),r.answered?r.positive+' / '+r.answered:'—'],
    [t('评分漏填（次）','Blank ratings'),r.missing]
  ];
  for(const [name,value] of stats) {
    const box=add($('stats'),'div','');
    add(box,'span',name);
    add(box,'b',value.toLocaleString('en-US'));
  }
  renderRows('body',r.weekly,w=>[w.week,w.id,w.sessions,w.meters,w.minutes,
    w.answered?w.positive+' / '+w.answered:'—',w.missing]);
}
function show(text,source){
  reset(source);
  try {
    current=SwimLog.analyze(text);
    findings=SwimLog.review(current);
  }catch(e){error=e.message;}
  render();
}
function download(name,content){
  const a=document.createElement('a');
  a.download=name;
  const url=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/csv;charset=utf-8'}));
  a.href=url;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
$('example').textContent=SwimLog.sample;
$('lang').onclick=()=>{en=!en;render();};
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  const ticket=reset('loading');
  e.target.value='';
  if(file.size>2*1024*1024){mode='size';render();return;}
  render();
  try{
    const data=await file.arrayBuffer();
    if(ticket===version)show(new TextDecoder('utf-8',{fatal:true}).decode(data),'local');
  } catch {
    if(ticket===version){mode='read';render();}
  }
};
$('demo').onclick=()=>show(SwimLog.sample,'sample');
$('inspect').onclick=()=>show(SwimLog.reviewSample,'review');
$('clear').onclick=()=>{reset('empty');render();$('open').focus();};
$('save').onclick=()=>{if(current?.accepted)download('swim-weekly.csv',SwimLog.csv(current));};
$('audit').onclick=()=>{if(findings.length)download('swim-review.csv',SwimLog.reviewCsv(current));};
$('template').onclick=()=>download('swim-example.csv',SwimLog.sample);
render();
