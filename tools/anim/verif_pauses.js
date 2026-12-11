const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch(),p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8000/');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const items=[];
 for(const [ak,[T,px]] of Object.entries(ANS)){
   if(ak[0]==='q'){for(const [pt,TT] of [['f',FRT[ak]],['b',BRT[ak]]])for(const [k,e] of Object.entries(TT))items.push([ak,pt,k,e[0],'png',e[1],e[2]]);continue}
   const pf=n=>px==='p'?n.slice(1):n;
   for(const [k,e] of Object.entries(T)){const nm=pf(px+e[0]);if(!(e.length>3&&e[2]===0))items.push([ak,'f',k,nm,'gif',e[1],e[2]]);if(e.length>3&&e[4])items.push([ak,'b',k,nm,'gif',e[3],e[4]])}}
 const seen=new Set(),bad=[],st={};const cv=new OffscreenCanvas(256,256),cx=cv.getContext('2d',{willReadFrequently:true});
 const px=async(d,i)=>{const f=(await d.decode({frameIndex:i})).image;cv.width=f.displayWidth;cv.height=f.displayHeight;cx.clearRect(0,0,cv.width,cv.height);cx.drawImage(f,0,0);const dur=f.duration;f.close();return [cx.getImageData(0,0,cv.width,cv.height).data,dur]};
 for(const [ak,pt,k,nm,ext,o,l] of items){const id=[nm,o,l,ak+pt].join();if(seen.has(id))continue;seen.add(id);
   try{const buf=await getPart(nm,ext,o,l);const mime=new Uint8Array(buf,0,1)[0]===137?'image/png':'image/gif';const md=animFix(ak,pt,k);const out=pauseAnim(buf,md);
     const d=new ImageDecoder({data:out,type:mime});await d.tracks.ready;const n=d.tracks.selectedTrack.frameCount;if(n<2){st.fixe=(st.fixe||0)+1;d.close();continue}
     const [a]=await px(d,0);const [z,dur]=await px(d,n-1);d.close();
     let diff=0;for(let i=0;i<a.length;i+=4){if(a[i+3]===0&&z[i+3]===0)continue;if(a[i]!==z[i]||a[i+1]!==z[i+1]||a[i+2]!==z[i+2]||a[i+3]!==z[i+3])diff++}
     const c=(md||'-')[0];st[c]=(st[c]||0)+1;
     if(Math.round(dur/1000)!==7000)bad.push([ak+pt,k,md,'durée',dur/1000]);
     if(diff)bad.push([ak+pt,k,md,'diff',diff]);
   }catch(e){bad.push([ak+pt,k,'err',String(e)])}}
 return {n:seen.size,st,bad}});
fs.writeFileSync('verif.json',JSON.stringify(r));console.log(r.n,JSON.stringify(r.st),'problèmes',r.bad.length);
const c={};for(const x of r.bad){const k=x[0]+' '+x[3]+' '+(x[2]||'-')[0];c[k]=(c[k]||0)+1}console.log(c);console.log(r.bad.slice(0,15).map(x=>x.join(' ')).join('\n'),errs);await b.close()})();
