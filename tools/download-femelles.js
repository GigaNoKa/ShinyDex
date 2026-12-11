/* À coller dans la console (F12) sur une page archives.bulbagarden.net
   (ex. https://archives.bulbagarden.net/wiki/Category:Platinum_Shiny_sprites).
   Parcourt les 4 catégories de 4e génération et ne garde que les sprites FEMELLES (fichiers « …_f_s.png »),
   rangés dans un seul .zip avec les dossiers hgss_front, hgss_back, plat_front, plat_back.
   Mettre TOUT=true pour tout télécharger (mâles + femelles + formes), c'est beaucoup plus long. */
(async()=>{
const TOUT=false;
const CATS={hgss_front:'Category:HeartGold_and_SoulSilver_Shiny_sprites',hgss_back:'Category:HeartGold_and_SoulSilver_Shiny_back_sprites',
            plat_front:'Category:Platinum_Shiny_sprites',plat_back:'Category:Platinum_Shiny_back_sprites'};
const API=location.origin+'/w/api.php',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const files=[];
for(const [dir,CAT] of Object.entries(CATS)){let cont={},n=0;
  do{const q=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'categorymembers',gcmtitle:CAT,gcmtype:'file',gcmlimit:'500',prop:'imageinfo',iiprop:'url',...cont});
    const j=await (await fetch(API+'?'+q)).json();
    Object.values(j.query?.pages||{}).forEach(p=>{const i=p.imageinfo?.[0],name=p.title.replace(/^File:/,'').replace(/ /g,'_');
      if(i&&(TOUT||/_f_s\.png$/.test(name))){files.push({name:dir+'/'+name,url:i.url});n++}});
    cont=j.continue||null;await sleep(300);
  }while(cont);
  console.log(dir+' :',n,'fichiers');
}
console.log('Total à télécharger :',files.length);
const done=[],fail=[];let n=0;
async function get(f){
  for(let t=0;t<3;t++){
    try{const r=await fetch(f.url);if(!r.ok)throw 0;done.push({name:f.name,data:new Uint8Array(await r.arrayBuffer())});break}
    catch(e){if(t==2)fail.push(f.name);else await sleep(800*(t+1))}
  }
  if(++n%25==0)console.log(n+'/'+files.length);
}
const queue=[...files];
await Promise.all(Array.from({length:4},async()=>{while(queue.length)await get(queue.shift())}));
/* Fabrication du .zip (sans compression) */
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
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=TOUT?'sprites-4g.zip':'femelles-4g.zip';
a.textContent=`⬇ Télécharger le zip (${done.length} fichiers, ${(blob.size/1e6).toFixed(1)} Mo)`;
a.style.cssText='position:fixed;top:10px;left:10px;z-index:99999;background:#1a7f37;color:#fff;font:bold 18px sans-serif;padding:14px 20px;border-radius:8px;text-decoration:none';
document.body.appendChild(a);a.click();
})();
