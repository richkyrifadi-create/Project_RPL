const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1240,height:800},deviceScaleFactor:2});
for (const n of ['01-branch','02-pipeline-hijau','03-pipeline-merah','04-pipeline-pulih','05-deploy-live']){
 await p.goto('file:///tmp/claude-0/render/'+n+'.html');await p.screenshot({path:'/home/user/repo/praditacare/docs/p11/bukti/'+n+'.png',fullPage:true});}
await b.close();})();
