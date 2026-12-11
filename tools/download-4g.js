/* À coller dans la console (F12) sur une page archives.bulbagarden.net.
   Télécharge les sprites shiny animés de 4e génération (mâles, femelles, formes), en 4 zips séparés :
     dl4g('plat_front')   faces Platine (et Diamant/Perle s'il y en a)
     dl4g('plat_back')    dos Platine
     dl4g('hgss_front')   faces HeartGold/SoulSilver
     dl4g('hgss_back')    dos HeartGold/SoulSilver
   Coller ce script une fois, puis taper chaque ligne dl4g(...) (attendre « Terminé » entre deux).
   Deux sources pour ne rien rater : la catégorie Bulbagarden + une recherche directe des noms
   (Spr_4p_025_s.png, Spr_4p_025_f_s.png, Spr_b_4h_025_m_s.png…) pour les 493 Pokémon.
   Le zip contient un dossier au nom de la partie (celui qu'attend tools/build_sprites.py). */
window.dl4g=async(part)=>{
const PARTS={plat_front:['Category:Platinum_Shiny_sprites','pd',''],plat_back:['Category:Platinum_Shiny_back_sprites','pd','b_'],
  hgss_front:['Category:HeartGold_and_SoulSilver_Shiny_sprites','h',''],hgss_back:['Category:HeartGold_and_SoulSilver_Shiny_back_sprites','h','b_']};
if(!PARTS[part]){console.log('Choisis : dl4g("plat_front"), dl4g("plat_back"), dl4g("hgss_front") ou dl4g("hgss_back")');return}
const [CAT,LS,B]=PARTS[part],API=location.origin+'/w/api.php',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=n=>{const m=n.match(/^Spr_(b_)?4([hpd])_/);return m&&!!m[1]===!!B&&LS.includes(m[2])};
const found=new Map();
const add=(title,ii)=>{const name=title.replace(/^File:/,'').replace(/ /g,'_');if(ii&&ii.url&&ok(name)&&!found.has(name))found.set(name,ii.url)};
async function api(params){for(let t=0;t<4;t++){try{const r=await fetch(API+'?'+new URLSearchParams({format:'json',origin:'*',...params}));if(r.ok)return await r.json()}catch(e){}await sleep(1000*(t+1))}return {}}
console.log('▶',part,': recherche des fichiers…');
let cont={};
do{const j=await api({action:'query',generator:'categorymembers',gcmtitle:CAT,gcmtype:'file',gcmlimit:'50',prop:'imageinfo',iiprop:'url',...cont});
  Object.values(j.query?.pages||{}).forEach(p=>add(p.title,p.imageinfo?.[0]));
  cont=j.continue||null;await sleep(200);
}while(cont);
console.log('Catégorie →',found.size,'fichiers');
const titles=[];
for(let i=1;i<=493;i++){const n=String(i).padStart(3,'0');for(const L of LS)for(const g of ['','_f','_m'])titles.push(`File:Spr_${B}4${L}_${n}${g}_s.png`)}
for(let k=0;k<titles.length;k+=50){
  const j=await api({action:'query',titles:titles.slice(k,k+50).join('|'),prop:'imageinfo',iiprop:'url'});
  Object.values(j.query?.pages||{}).forEach(p=>{if(!('missing' in p))add(p.title,p.imageinfo?.[0])});
  await sleep(150);
}
const files=[...found].map(([name,url])=>({name:part+'/'+name,url}));
console.log('À télécharger :',files.length,'dont femelles :',files.filter(f=>/_f_s\.png$/.test(f.name)).length);
const done=[],fail=[];let n=0;
async function get(f){
  for(let t=0;t<4;t++){
    try{const r=await fetch(f.url);if(!r.ok)throw 0;done.push({name:f.name,data:new Uint8Array(await r.arrayBuffer())});break}
    catch(e){if(t==3)fail.push(f.name);else await sleep(1000*(t+1))}
  }
  if(++n%100==0)console.log('Téléchargés',n+'/'+files.length);
}
const queue=[...files];
await Promise.all(Array.from({length:4},async()=>{while(queue.length)await get(queue.shift())}));
const T=new Uint32Array(256).map((_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
const crc=d=>{let c=0xFFFFFFFF;for(let i=0;i<d.length;i++)c=T[(c^d[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
const enc=new TextEncoder(),parts=[],cd=[];let off=0;
for(const f of done){
  const nm=enc.encode(f.name),c=crc(f.data),h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,c,true);h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,nm.length,true);
  parts.push(h.buffer,nm,f.data);
  const e=new DataView(new ArrayBuffer(46));
  e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x0800,true);e.setUint32(16,c,true);e.setUint32(20,f.data.length,true);e.setUint32(24,f.data.length,true);e.setUint16(28,nm.length,true);e.setUint32(42,off,true);
  cd.push(e.buffer,nm);off+=30+nm.length+f.data.length;
}
const cdSize=cd.reduce((s,x)=>s+x.byteLength,0),end=new DataView(new ArrayBuffer(22));
end.setUint32(0,0x06054b50,true);end.setUint16(8,done.length,true);end.setUint16(10,done.length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
const blob=new Blob([...parts,...cd,end.buffer],{type:'application/zip'});
console.log(`✔ Terminé ${part} : ${done.length} fichiers, ${fail.length} échecs`,fail);
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=part+'.zip';
a.textContent=`⬇ ${part}.zip (${done.length} fichiers, ${(blob.size/1e6).toFixed(1)} Mo)`;
a.style.cssText='display:block;margin:6px 0;background:#1a7f37;color:#fff;font:bold 18px sans-serif;padding:12px 18px;border-radius:8px;text-decoration:none';
let box=document.getElementById('dl4g');if(!box){box=document.createElement('div');box.id='dl4g';box.style.cssText='position:fixed;top:10px;left:10px;z-index:99999';document.body.appendChild(box)}
box.appendChild(a);a.click();
};
console.log('Prêt. Tape maintenant : dl4g("plat_front")   puis dl4g("plat_back"), dl4g("hgss_front"), dl4g("hgss_back")');
