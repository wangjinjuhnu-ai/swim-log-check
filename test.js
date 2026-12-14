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
