const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:900}});
await ctx.addInitScript(()=>{window.__V=[];document.addEventListener('securitypolicyviolation',e=>window.__V.push(e.violatedDirective+' '+e.blockedURI));localStorage.setItem('shinydex-psask','1')});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('DIALOG '+d.message());d.dismiss()});
await p.goto('http://localhost:8000/');await p.waitForTimeout(1500);
// données réalistes : aller-retour sans perte
const real={25:[{id:'mxa1',game:'HeartGold',ball:'Poké Ball',sex:'Femelle',ab:'Statik',nature:'Hardi',nick:'Pika « star »',place:'Route 1 (près de Bourg-Geon)',dt:'2025-03-01T14:30',enc:'4096',lv:'12',s0:'34',s1:'20',s2:'15',s3:'18',s4:'17',s5:'30',ev0:'0',iv0:'31',iv1:'12-15',mv0:'Éclair',mv1:'Fatal-Foudre',evo:'26',pin:true,imp:'g4-ab12-3f',ot:'GNK',sv:'mxsv1',tr:'1',hm:'Rencontres aléatoires',og:'Cristal',fm:'',isp:'25'}],201:[{id:'mxa2',game:'Platine',fm:'exclamation'}]};
const rt=await p.evaluate(r=>JSON.stringify(clS(r))===JSON.stringify(r),real);console.log('aller-retour sans perte :',rt);
// fichier piégé
const evil={'25':[{id:'"><img src=x onerror=alert(1)>',game:'Platine',dt:'"><img src=x onerror=alert(2)>',fm:'"><svg onload=alert(3)>',nick:'<img src=x onerror=alert(4)>',sv:'"><b>x'}],'__proto__':{polluted:1},'abc':[{id:'z'}],_sv:[{id:'"><img src=x onerror=alert(5)>',name:'<script>alert(6)</script>',game:'Rubis / Saphir'}],_hu:[{id:'"><img src=x onerror=alert(7)>',sp:'"><x>',game:'Platine'}],_ps:'<img src=x onerror=alert(8)>'};
await p.evaluate(()=>backup());await p.waitForTimeout(300);
await p.evaluate(j=>{$('#tb').value=j},JSON.stringify(evil));await p.click('[data-act="imp"]');await p.waitForTimeout(500);await p.evaluate(()=>{try{$('#dlg').close()}catch(e){}});
for(const v of ['vit','hu']){await p.evaluate(v=>{view=v;render()},v);await p.waitForTimeout(500)}
await p.evaluate(()=>{view='dex';render()});await p.evaluate(()=>openSaves());await p.waitForTimeout(400);
await p.evaluate(()=>{try{$('#dlg').close()}catch(e){};const k=Object.keys(S)[0];if(k)openDex(+k)});await p.waitForTimeout(500);await p.screenshot({path:'/tmp/claude-0/s/834263287990/scratchpad/evil.png'});await p.waitForTimeout(300);
console.log('données après import piégé :',await p.evaluate(()=>JSON.stringify({S,SV,HU,PS,poll:({}).polluted})));
console.log('images piégées dans la page :',await p.evaluate(()=>document.querySelectorAll('img[src="x"],svg[onload],[onerror="alert(1)"]').length));
// cadre
const f=await ctx.newPage();await f.setContent('<iframe src="http://localhost:8000/" width=600 height=400></iframe>');await f.waitForTimeout(1500);console.log('dans un cadre, page principale :',f.url().slice(0,40));
// fichier trop gros
require('fs').writeFileSync('/tmp/claude-0/s/834263287990/scratchpad/big.sav',Buffer.alloc(3e6));
await p.evaluate(()=>{try{$('#dlg').close()}catch(e){};openImport()});await p.setInputFiles('#sf','/tmp/claude-0/s/834263287990/scratchpad/big.sav');await p.waitForTimeout(300);console.log('gros fichier :',await p.$eval('#imr',e=>e.innerText));
console.log('violations CSP :',await p.evaluate(()=>window.__V),'erreurs :',errs);await b.close()})()
