const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
await p.goto('http://localhost:8000/');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>JSON.stringify({ANS:Object.fromEntries(Object.entries(ANS).map(([k,v])=>[k,[v[0],v[1],v[2]]])),FRT,BRT,HOLD0}));
fs.writeFileSync('tabs.json',r);await b.close()})();
