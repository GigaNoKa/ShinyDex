/* À coller dans la console (F12) sur une page archives.bulbagarden.net.
   Télécharge TOUS les sprites shiny animés de 4e génération (Platine, HeartGold/SoulSilver ; et Diamant/Perle s'il y en a),
   de face et de dos, mâles, femelles et formes, dans un seul .zip :
   dossiers hgss_front, hgss_back, plat_front, plat_back (ceux qu'attend tools/build_sprites.py).
   Deux sources pour ne rien rater : les 4 catégories, plus une recherche directe des noms de fichiers
   Spr_4p_025_s.png, Spr_4p_025_f_s.png, Spr_4p_025_m_s.png, Spr_b_4p_025_s.png… pour les 493 Pokémon. */
(async()=>{
const API=location.origin+'/w/api.php',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const CATS={hgss_front:'Category:HeartGold_and_SoulSilver_Shiny_sprites',hgss_back:'Category:HeartGold_and_SoulSilver_Shiny_back_sprites',
            plat_front:'Category:Platinum_Shiny_sprites',plat_back:'Category:Platinum_Shiny_back_sprites'};
const dirOf=n=>{const m=n.match(/^Spr_(b_)?4([hpd])_/);if(!m)return null;return (m[2]==='h'?'hgss':'plat')+(m[1]?'_back':'_front')};
const found=new Map();   // nom -> {dir,url}
const add=(title,ii,dir)=>{const name=title.replace(/^File:/,'').replace(/ /g,'_');const d=dirOf(name)||dir;if(ii&&ii.url&&d&&!found.has(name))found.set(name,{dir:d,url:ii.url})};
async function api(params){for(let t=0;t<4;t++){try{const r=await fetch(API+'?'+new URLSearchParams({format:'json',origin:'*',...params}));if(r.ok)return await r.json()}catch(e){}await sleep(1000*(t+1))}return {}}
/* 1) Catégories */
for(const [dir,CAT] of Object.entries(CATS)){let cont={};
  do{const j=await api({action:'query',generator:'categorymembers',gcmtitle:CAT,gcmtype:'file',gcmlimit:'50',prop:'imageinfo',iiprop:'url',...cont});
    Object.values(j.query?.pages||{}).forEach(p=>add(p.title,p.imageinfo?.[0],dir));
    cont=j.continue||null;await sleep(200);
  }while(cont);
  console.log('Catégorie',dir,'→ total trouvé :',found.size);
}
/* 2) Recherche directe des noms (rattrape les fichiers absents des catégories) */
const titles=[];
for(let i=1;i<=493;i++){const n=String(i).padStart(3,'0');
  for(const L of 'phd')for(const b of ['','b_'])for(const g of ['','_f','_m'])titles.push(`File:Spr_${b}4${L}_${n}${g}_s.png`)}
for(let k=0;k<titles.length;k+=50){
  const j=await api({action:'query',titles:titles.slice(k,k+50).join('|'),prop:'imageinfo',iiprop:'url'});
  Object.values(j.query?.pages||{}).forEach(p=>{if(!('missing' in p))add(p.title,p.imageinfo?.[0])});
  if(k%1000===0)console.log('Recherche directe',k+'/'+titles.length,'→ total trouvé :',found.size);
  await sleep(150);
}
const files=[...found].map(([name,v])=>({name:v.dir+'/'+name,url:v.url}));
const cnt={};files.forEach(f=>{const d=f.name.split('/')[0];cnt[d]=(cnt[d]||0)+1});
console.log('À télécharger :',files.length,cnt,'dont femelles :',files.filter(f=>/_f_s\.png$/.test(f.name)).length);
/* 3) Téléchargement */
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
/* 4) Fabrication du .zip (sans compression) */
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
console.log(`Terminé : ${done.length} fichiers, ${fail.length} échecs`,fail);
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sprites-4g-shiny.zip';
a.textContent=`⬇ Télécharger le zip (${done.length} fichiers, ${(blob.size/1e6).toFixed(1)} Mo)`;
a.style.cssText='position:fixed;top:10px;left:10px;z-index:99999;background:#1a7f37;color:#fff;font:bold 18px sans-serif;padding:14px 20px;border-radius:8px;text-decoration:none';
document.body.appendChild(a);a.click();
})();
