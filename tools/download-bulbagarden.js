/* À coller dans la console (F12) sur une page archives.bulbagarden.net.
   Télécharge tous les fichiers d'une catégorie dans un seul .zip (bouton vert en haut à gauche).
   Changer CAT pour une autre catégorie. Catégories utilisées par le projet :
     Category:HeartGold_and_SoulSilver_Shiny_sprites
     Category:HeartGold_and_SoulSilver_Shiny_back_sprites
     Category:Platinum_Shiny_sprites
     Category:Platinum_Shiny_back_sprites                                                      */
(async()=>{
const CAT='Category:Platinum_Shiny_sprites';
const API=location.origin+'/w/api.php';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let files=[],cont={};
do{
  const q=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'categorymembers',gcmtitle:CAT,gcmtype:'file',gcmlimit:'50',prop:'imageinfo',iiprop:'url|size|mime',...cont});
  const j=await (await fetch(API+'?'+q)).json();
  Object.values(j.query?.pages||{}).forEach(p=>{const i=p.imageinfo?.[0];if(i)files.push({name:p.title.replace(/^File:/,'').replace(/ /g,'_'),url:i.url,mime:i.mime})});
  cont=j.continue||null;
  console.log('Liste :',files.length,'fichiers…');
}while(cont);
console.log('Total :',files.length);
const done=[];let n=0,fail=[];
async function get(f){
  for(let t=0;t<3;t++){
    try{const r=await fetch(f.url);if(!r.ok)throw 0;const b=new Uint8Array(await r.arrayBuffer());done.push({name:f.name,data:b});break}
    catch(e){if(t==2)fail.push(f.name);else await sleep(800*(t+1))}
  }
  if(++n%25==0)console.log(n+'/'+files.length);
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
window.zipBlob=blob;
console.log(`Terminé : ${done.length} fichiers, ${fail.length} échecs`,fail);
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=CAT.replace(/^Category:/,'')+'.zip';
a.textContent=`⬇ Télécharger le zip (${done.length} fichiers, ${(blob.size/1e6).toFixed(1)} Mo)`;
a.style.cssText='position:fixed;top:10px;left:10px;z-index:99999;background:#1a7f37;color:#fff;font:bold 18px sans-serif;padding:14px 20px;border-radius:8px;text-decoration:none';
document.body.appendChild(a);
})();
