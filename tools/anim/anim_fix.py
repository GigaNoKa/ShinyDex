"""Analyse image par image de tous les sprites animés et calcule ANIMFIX (voir docs/index.html).
Étapes (serveur local lancé dans docs/ sur le port 8000) : node dump_tables.js (écrit tabs.json),
python3 anim_fix.py (écrit animfix.json), coller dans index.html, puis node verif_pauses.js (vérifie : pause 7 s sur la pose de repos)."""
import json,io,hashlib,collections,statistics
import numpy as np
from PIL import Image,ImageSequence
P='../../docs/p/'
t=json.load(open('tabs.json'))
cache={}
def data(fn):
  if fn not in cache:cache[fn]=open(P+fn,'rb').read()
  return cache[fn]
items=[]  # (famside,key,fn,off,len)
for ak,(T,px,_) in t['ANS'].items():
  if ak[0]=='q':continue
  for k,e in T.items():
    fn=(str(e[0]) if px=='p' and not str(e[0]).startswith('f') else ('fa' if px=='p' else px+str(e[0])))+'.gif'
    if px=='p' and str(e[0])=='fa':fn='fa.gif'
    if not(len(e)>3 and e[2]==0):items.append((ak+'f',k,fn,e[1],e[2]))
    if len(e)>3 and e[4]:items.append((ak+'b',k,fn,e[3],e[4]))
for side,T in (('f',t['FRT']),('b',t['BRT'])):
  for fam,tt in T.items():
    for k,e in tt.items():items.append((fam+side,k,e[0]+'.png',e[1],e[2]))
res={};memo={}
def an(fn,o,l):
  key=(fn,o,l)
  if key in memo:return memo[key]
  im=Image.open(io.BytesIO(data(fn)[o:o+l]));fr=[];du=[]
  for f in ImageSequence.Iterator(im):
    a=np.array(f.convert('RGBA'));a[a[...,3]==0]=0;fr.append(a);du.append(f.info.get('duration',0) or 0)
  n=len(fr)
  if n<2:r={'n':n};memo[key]=r;return r
  f0=fr[0];op=f0[...,3]>0
  flat=(len(np.unique(f0[op][:,:3],axis=0))<=2) if op.any() else True
  eq=[i for i in range(1,n) if fr[i].shape==f0.shape and (fr[i]==f0).all()]
  dl=int((np.abs(fr[-1].astype(int)-f0.astype(int)).sum(-1)>0).sum()) if fr[-1].shape==f0.shape else -1
  r={'n':n,'flat':bool(flat),'eq':eq,'dl':dl,'du':[round(x) for x in du]}
  memo[key]=r;return r
for fs,k,fn,o,l in items:res[(fs,k)]=an(fn,o,l)
json.dump({f'{a}|{b}':v for (a,b),v in res.items()},open('anal.json','w'))
st=collections.Counter()
for (fs,k),r in res.items():
  if r['n']<2:st[(fs,'fixe')]+=1;continue
  if r['dl']==0:c='fin=repos'
  elif r['flat']:c='flash'
  elif r['eq'] and r['n']-1-r['eq'][-1]<=3:c='queue courte'
  else:c='ajout repos'
  st[(fs,c)]+=1
for x in sorted(st):print(x,st[x])

# --- Codes ANIMFIX (à coller dans docs/index.html à la place de « const ANIMFIX=… ») ---
FIX=collections.defaultdict(list)
for (fs,key),r in res.items():
  if r['n']<2 or r['dl']==0 or r['flat']:continue
  n=r['n'];eq=r['eq']
  if eq and n-1-eq[-1]<=3:FIX[fs].append(f'{key}:t{eq[-1]+1}')
  else:
    du=r['du'];med=statistics.median(du[:-1]) or 33;cap=round(med) if du[-1]>2*med else 0
    FIX[fs].append(f'{key}:r{cap}')
json.dump({k:' '.join(v) for k,v in sorted(FIX.items())},open('animfix.json','w'),separators=(',',':'))
print('animfix.json écrit')
