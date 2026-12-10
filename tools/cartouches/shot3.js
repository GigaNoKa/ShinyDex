const {chromium}=require('playwright');const fs=require('fs');(async()=>{const jobs=JSON.parse(process.argv[2]);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CON',m.text())});
for(const [q,out] of jobs){await p.goto('http://localhost:8090/m3d.html?'+q);await p.waitForFunction(()=>window.DONE,null,{timeout:180000});
fs.writeFileSync(out,Buffer.from((await p.evaluate(()=>window.DONE)).split(',')[1],'base64'));console.log(out,JSON.stringify(await p.evaluate(()=>window.INFO)))}
await b.close()})();
