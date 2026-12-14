'use strict';
const fs = require('node:fs');
const path = require('node:path');
const read = filename => fs.readFileSync(path.join(__dirname,filename),'utf8');

function build() {
  let html=read('index.html');
  for (const name of ['swim.js','app.js']) {
    const tag='<script src="'+name+'"></script>';
    const js=read(name);
    if (!html.includes(tag) || /<\/script/i.test(js)) throw Error('Cannot inline '+name);
    html=html.replace(tag,()=>'<script>\n'+js+'\n</script>');
  }
  return html+'\n<!--\n'+read('LICENSE').trim()+'\n-->\n';
}
if (require.main===module) process.stdout.write(build());
module.exports=build;
