const {chromium}=require('playwright');const fs=require('fs');const D=require('os').tmpdir()+'/';  // lancer depuis docs/ avec le serveur local sur le port 8000
const store=new Map();let nid=0;const log=[];
async function drive(route){const req=route.request(),u=new URL(req.url()),m=req.method();log.push(m+' '+u.pathname.replace(/\/files\/[^/]+/,'/files/ID'));
  const json=o=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
  const pub=(id,f)=>({id,name:f.name,parents:f.parents,appProperties:f.appProperties});
  if(u.pathname.endsWith('/about'))return json({user:{emailAddress:'test@exemple.fr'}});
  const mm=u.pathname.match(/\/files\/([^/]+)$/),up=u.pathname.includes('/upload/'),buf=req.postDataBuffer()||Buffer.alloc(0);
  if(m==='GET'&&!mm)return json({files:[...store].filter(([,f])=>!f.trashed&&!(f.parents||[]).some(p=>store.get(p)&&store.get(p).trashed)).map(([id,f])=>pub(id,f))});
  if(m==='GET'&&mm){const f=store.get(mm[1]);return f?route.fulfill({status:200,body:f.data}):route.fulfill({status:404})}
  if(m==='PATCH'&&up){store.get(mm[1]).data=buf;return json({id:mm[1]})}
  if(m==='PATCH'){const f=store.get(mm[1]),b=JSON.parse(buf.toString()||'{}');if(b.name)f.name=b.name;if(b.trashed)f.trashed=true;if(b.appProperties)f.appProperties=Object.assign({},f.appProperties,b.appProperties);
    const ad=u.searchParams.get('addParents'),rm=u.searchParams.get('removeParents');if(ad){f.parents=(f.parents||[]).filter(p=>!(rm||'').split(',').includes(p)).concat(ad)}return json(pub(mm[1],f))}
  if(m==='POST'&&!up){const b=JSON.parse(buf.toString()),id='f'+(++nid);store.set(id,{name:b.name,parents:b.parents||['root'],appProperties:b.appProperties,data:Buffer.alloc(0)});return json(pub(id,store.get(id)))}
  if(m==='POST'){const ct=req.headers()['content-type'],B='--'+ct.split('boundary=')[1];const p1=buf.indexOf(B),h1=buf.indexOf('\r\n\r\n',p1)+4,p2=buf.indexOf(B,h1),meta=JSON.parse(buf.slice(h1,p2-2).toString()),h2=buf.indexOf('\r\n\r\n',p2)+4,end=buf.lastIndexOf('\r\n'+B+'--');
    const id='f'+(++nid);store.set(id,{name:meta.name,parents:meta.parents||['root'],appProperties:meta.appProperties,data:buf.slice(h2,end)});return json(pub(id,store.get(id)))}
  route.fulfill({status:400})}
const tree=(p='root',ind='')=>[...store].filter(([,f])=>!f.trashed&&(f.parents||[])[0]===p).map(([id,f])=>ind+(f.data.length||!f.appProperties||f.appProperties.k==='readme'||f.appProperties.k==='data'||f.appProperties.k==='rp'||f.appProperties.k==='sav'?'📄 ':'📁 ')+f.name+'\n'+tree(id,ind+'   ')).join('');
async function dev(b,name){const ctx=await b.newContext({viewport:{width:1300,height:950},colorScheme:'dark',locale:process.env.LOC||'fr-FR'});
  await ctx.addInitScript(()=>{try{localStorage.setItem('shinydex-psask','1')}catch(e){}window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>setTimeout(()=>o.callback({access_token:'TOK',expires_in:3600}),20)}),revoke:(t,c)=>c&&c()}}}});
  await ctx.route('https://www.googleapis.com/**',drive);
  await ctx.route('http://localhost:8000/',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace("const GCID='';","const GCID='test.apps.googleusercontent.com';");r.fulfill({response:res,body:t})});
  const pg=await ctx.newPage();pg.E=[];pg.on('pageerror',e=>pg.E.push(name+': '+e.message));return pg}
const st=pg=>pg.evaluate(()=>({caps:nCap(S),names:Object.keys(S),dsy:+localStorage.getItem('shinydex-dsync'),pill:!document.querySelector('#drv').hidden}));
(async()=>{const b=await chromium.launch();
 const A=await dev(b,'A');await A.goto('http://localhost:8000/');
 await A.evaluate(()=>{localStorage.setItem('shinydex-v1',JSON.stringify({147:[{id:'a',game:'Cristal',sv:'s1'}],25:[{id:'b',game:'HeartGold'}]}));localStorage.setItem('shinydex-saves-v1',JSON.stringify([{id:'s1',name:'Cristal – Batou',game:'Cristal',games:['Cristal'],ot:'BATOU',tid:1,sid:0,imports:1,last:Date.now()}]))});
 await A.reload();await A.waitForTimeout(1000);
 await A.evaluate(async()=>{const buf=new Uint8Array(1000);buf[3]=9;IMP={buf:buf.buffer,fname:'crystal.sav',mons:[{shiny:true}],sel:[]};await savKeep('s1');await rpTake('Point de test')});
 await A.click('#sb');await A.waitForTimeout(300);await A.screenshot({path:D+'d1.png'});
 await A.click('[data-act="drvon"]');await A.waitForTimeout(1500);await A.screenshot({path:D+'d2.png'});
 console.log('A connected',await st(A));console.log(tree());
 const B=await dev(b,'B');await B.goto('http://localhost:8000/');await B.waitForTimeout(1000);
 await B.click('#sb');await B.click('[data-act="drvon"]');await B.waitForTimeout(1500);
 console.log('B after connect',await st(B),await B.evaluate(async()=>[(await IDB.all('sav')).length,(await IDB.all('rp')).length]));
 await B.click('[data-act="close"]');
 await B.evaluate(()=>{delete S[25];save();render()});await B.waitForTimeout(4500);
 console.log('B after edit',await st(B));
 await A.reload();await A.waitForTimeout(1200);console.log('A reload',await st(A));await A.screenshot({path:D+'d3.png',clip:{x:0,y:0,width:1300,height:200}});
 await A.click('#drv');await A.waitForTimeout(1500);console.log('A after pill',await st(A));
 // conflit : A et B modifient chacun de leur côté
 await A.evaluate(()=>{DRV.tok='';S[1]=[{id:'c',game:'Rubis'}];save()});await A.waitForTimeout(3500);
 await B.evaluate(()=>{S[4]=[{id:'d',game:'Saphir'}];save()});await B.waitForTimeout(4500);
 await A.click('#drv');await A.waitForTimeout(1500);await A.screenshot({path:D+'d4.png'});
 await A.click('[data-act="dcfd"]');await A.waitForTimeout(2000);console.log('A keeps drive',await st(A));
 await A.click('#sb');await A.click('[data-t="rp"]');await A.waitForTimeout(400);console.log(await A.$$eval('.rpi',e=>e.map(x=>x.innerText.split('\n').slice(0,2).join(' / '))));
 console.log(tree());await A.evaluate(()=>{SV[0].name='Cristal – partie 2';saveSV()});await A.waitForTimeout(4000);console.log(tree());console.log(A.E,B.E,log.length);await b.close()})()
