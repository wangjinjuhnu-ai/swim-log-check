'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {analyze,sample,csv}=require('./swim.js');
const header=sample.split('\n')[0];
const read=(...rows)=>analyze([header,...rows].join('\n'));
test('six synthetic sessions span four swimmer-weeks',()=>{
  const r=analyze(sample);
  assert.deepEqual([r.total,r.accepted,r.meters,r.minutes,r.answered,r.positive,r.missing,r.weekly.length],[6,6,8300,245,5,3,1,4]);
});
test('a missing rating still contributes to volume',()=>{
  const r=read('A,2026-02-01,1,600,21,');
  assert.deepEqual([r.meters,r.answered,r.missing,r.positive],[600,0,1,0]);
});
test('explicit zero counts as answered',()=>{
  const r=read('A,2026-02-01,1,0,10,0');
  assert.deepEqual([r.answered,r.missing,r.positive],[1,0,0]);
});
test('exclude every valid duplicate while keeping a second session',()=>{
  const r=read('A,2026-02-01,1,100,9,1','A,2026-02-01,2,200,20,10','A,2026-02-01,1,900,17,0');
  assert.deepEqual(r.issues.map(i=>i.line),[2,4]);
  assert.equal(r.meters,200);assert.equal(r.positive,1);
});
test('Sunday and Monday fall in different weeks across the new year',()=>{
  const r=read('A,2026-01-04,1,500,10,0','A,2026-01-05,1,500,10,0');
  assert.deepEqual(r.weekly.map(w=>w.week),['2025-12-29','2026-01-05']);
});
test('reject impossible dates and accept leap days',()=>{
  const r=read('A,2025-02-29,1,0,30,','A,2024-02-29,1,0,30,');
  assert.equal(r.accepted,1); assert.equal(r.issues[0].line,2);
});
test('reject formula-like identifiers, out-of-range numbers and non-integers',()=>{
  const r=read('=A,2026-01-01,1,90,6,0','B,2026-01-01,0,90,6,0','C,2026-01-01,1,-9,6,0','D,2026-01-01,1,90,0,1','E,2026-01-01,1,90,6,11','F,2026-01-01,1,90,6,1.5');
  assert.equal(r.accepted,0); assert.equal(r.issues.length,6);
});
test('accept BOM, CRLF, quoted fields, reordered columns and empty lines',()=>{
  const r=analyze('\uFEFFdate,athlete_id,minutes,pain,meters,session\r\n\r\n2026-01-05,"A01",45,"",1200,1\r\n');
  assert.equal(r.weekly[0].id,'A01');assert.equal(r.missing,1);
});
test('report malformed rows with original line numbers',()=>{
  const r=read('','"A,2026-01-01,1,90,6,1','B,2026-01-01,1,20,5','"X"z,2026-01-02,1,20,5,0');
  assert.deepEqual(r.issues.map(i=>i.line),[3,4,5]);
});
test('reject an extra column, a duplicate header or a header alone',()=>{
  for (const s of [header+',name',header.replace('pain','date'),header])assert.throws(()=>analyze(s));
});
test('export preserves denominators and missing counts',()=>{
  const r=analyze(sample);
  assert.equal(csv(r).split('\r\n')[2],'2026-01-05,B02,1,1800,50,0,0,1');
  assert.equal(csv(r).split('\r\n')[1],'2026-01-05,A01,3,3700,110,3,2,0');
});

const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {review,reviewSample,reviewCsv}=require('./swim.js');
const build=require('./build.js');
const fixture=name=>fs.readFileSync(path.join(__dirname,'examples',name+'.csv'),'utf8').replace(/\r\n/g,'\n');
const run=(mode,input)=>spawnSync(process.execPath,[path.join(__dirname,'cli.js'),mode,'-'],{input,encoding:'utf8'});
test('worked example gives exactly the documented weekly and review tables',()=>{
  const r=analyze(fixture('log'));
  assert.equal(fixture('log').trim(),reviewSample);
  assert.equal(csv(r).replace(/\r\n/g,'\n'),fixture('weekly'));
  assert.equal(reviewCsv(r).replace(/\r\n/g,'\n'),fixture('review'));
});
test('no cell values leak into a review file',()=>{
  const r=read('TestPrivateID,2026-01-03,1,1789,40,','=MYFORMULA(),2026-01-02,1,1789,40,11');
  assert.doesNotMatch(reviewCsv(r),/TestPrivateID|2026|1789|MYFORMULA/);
  assert.deepEqual(review(r).map(x=>[x.action,x.code]),[['kept','missing_rating'],['excluded','invalid']]);
});
test('invalid records are excluded before duplicate detection',()=>{
  const r=read('A,2026-01-01,1,100,10,0','A,2026-01-01,1,100,10,12');
  assert.equal(r.accepted,1); assert.equal(r.issues[0].code,'invalid');
});
test('all excluded rows remain available for review',()=>{
  const r=read('Z,2026-01-01,1,120,50,','Z,2026-01-01,1,120,60,');
  assert.equal(r.accepted,0); assert.equal(r.missing,0);
  assert.deepEqual(review(r).map(x=>x.group),[2,2]);
});
test('the export is complete for more than 100 flagged lines',()=>{
  const r=read(...Array.from({length:151},(_,i)=>'P'+i+',2026-01-05,1,400,10,'));
  assert.equal(r.weekly.length,151);assert.equal(reviewCsv(r).trim().split('\n').length,152);
  assert.equal(r.answered+r.missing,r.accepted);
});
test('numeric totals and rating denominators agree across 1200 synthetic sessions',()=>{
  const rows=Array.from({length:1200},(_,i)=>['S'+(i%50),'2026-01-'+String(1+Math.floor(i/50)).padStart(2,'0'),1,200+i,25,i%8?i%11:''].join(','));
  const r=read(...rows,rows[0],rows[1],'malformed');
  assert.equal(r.total,r.accepted+r.issues.length);
  assert.equal(r.accepted,1198);
  for(const f of ['meters','minutes','answered','positive','missing'])
    assert.equal(r[f],r.weekly.reduce((n,w)=>n+w[f],0));
  assert.ok(r.weekly.every(w=>w.missing+w.answered===w.sessions && w.positive<=w.answered));
});
test('CLI weekly output remains usable with excluded rows, exit 1',()=>{
  const r=run('weekly',reviewSample);
  assert.equal(r.status,1);assert.equal(r.stdout.replace(/\r\n/g,'\n'),fixture('weekly'));
  assert.match(r.stderr,/kept=6 excluded=3 missing=1/);
});
test('CLI reviews preserve blanks without treating them as errors',()=>{
  const r=run('review',sample);
  assert.equal(r.status,0);assert.equal(r.stdout,reviewCsv(analyze(sample)));
});
test('CLI rejects bad headers, non-UTF-8 input and invalid modes with exit 2',()=>{
  for(const r of [run('review','name'),run('weekly',Buffer.from([255,254,253])),run('other',sample)]){
    assert.equal(r.status,2);assert.equal(r.stdout,'');
  }
});
test('single-file build is deterministic, includes the license and embeds both scripts',()=>{
  const html=build();
  assert.equal(html,build());assert.match(html,/MIT License/);
  assert.doesNotMatch(html,/<script[^>]*\bsrc\s*=|<link\b|\bfetch\(/i);
  assert.match(html,/connect-src 'none'/);
  const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
  assert.equal(scripts.length,2);
  for (const script of scripts) new (require('node:vm').Script)(script[1]);
});

test('offline build opens and can switch language before loading a log',()=>{
  const elements=new Map();
  const getElementById=id=>{
    if(!elements.has(id))elements.set(id,{replaceChildren(){}});
    return elements.get(id);
  };
  const document={getElementById,querySelectorAll:()=>[],documentElement:{}};
  const vm=require('node:vm');
  const context=vm.createContext({document,navigator:{language:'zh-CN'}});
  const scripts=Array.from(build().matchAll(/<script>([\s\S]*?)<\/script>/g));
  for(const [,script] of scripts)vm.runInContext(script,context);
  assert.equal(document.documentElement.lang,'zh-CN');
  assert.equal(getElementById('status').textContent,'请选择训练日志或试用示例。');
  assert.equal(getElementById('issues').hidden,true);
  getElementById('lang').onclick();
  assert.equal(document.documentElement.lang,'en');
  assert.equal(getElementById('status').textContent,'Open a log or try a sample.');
});
