#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const {analyze,reviewCsv,csv}=require('./swim.js');
function main(args) {
  const [mode,file]=args;
  if (args.length!==2 || !['weekly','review'].includes(mode)) {
    console.error('Usage: node cli.js weekly|review input.csv  (use - for stdin)');
    return 2;
  }
  try {
    const source=fs.readFileSync(file==='-'?0:file);
    const r=analyze(new TextDecoder('utf-8',{fatal:true}).decode(source));
    process.stdout.write(mode==='weekly'?csv(r):reviewCsv(r));
    console.error('rows='+r.total+' kept='+r.accepted+' excluded='+r.issues.length+' missing='+r.missing);
    return r.issues.length?1:0;
  } catch(e) {
    console.error(e.code||e.message);
    return 2;
  }
}
process.exitCode=main(process.argv.slice(2));
