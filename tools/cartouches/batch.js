const {chromium}=require('playwright');const fs=require('fs');(async()=>{const names=process.argv[2].split(',');const q=process.argv[3]||'';
fs.mkdirSync(__dirname+'/work/out',{recursive:true});const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
for(const n of names){await p.goto(`http://localhost:8090/render.html?d=work/r_${n}&${q}`);await p.waitForFunction(()=>window.DONE,null,{timeout:120000});
fs.writeFileSync(`${__dirname}/work/out/${n}.png`,Buffer.from((await p.evaluate(()=>window.DONE)).split(',')[1],'base64'));console.log('ok',n)}
await b.close()})();
