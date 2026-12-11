"""Sprites animés de Diamant/Perle (famille qd) à partir des vrais fichiers DP de Bulbagarden.
Usage : cd tools && DP=../raw/dp python3 build_dp.py
  DP/front : Category:Diamond_and_Pearl_Shiny_sprites (Spr_4d_025_s.png, …_f_s.png, 201B…)
  DP/back  : Category:Diamond_and_Pearl_Shiny_back_sprites (Spr_b_4d_025_s.png…)
Règles : sprite DP identique (pixels + durées) à un sprite déjà rangé (Platine, HGSS…) → on réutilise celui-ci (pas de doublon) ;
femelle identique au mâle DP → pas de clé « n°-f » ; morceaux devenus inutiles retirés des lots zd*/bd*/f4z/f4b.
Ensuite : refaire ANIMFIX (tools/anim/) puis vérifier, et augmenter VERSION dans docs/sw.js."""
import os,re,io,json,math,hashlib,collections,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image,ImageSequence
from enc import encode_p,same
DP=os.environ.get('DP','../raw/dp');IDX='../docs/index.html';PD='../docs/p/'
FORM={**{(201,l):l.lower() for l in 'BCDEFGHIJKLMNOPQRSTUVWXYZ'},(201,'EX'):'exclamation',(201,'QU'):'question',
 (386,'A'):'attack',(386,'D'):'defense',(386,'S'):'speed',(412,'G'):'sandy',(412,'S'):'trash',(413,'G'):'sandy',(413,'S'):'trash',
 (479,'F'):'fan',(479,'L'):'mow',(479,'O'):'heat',(479,'R'):'frost',(479,'W'):'wash',(487,'O'):'origin',(492,'S'):'sky'}
for t in ['Bug','Dark','Dragon','Electric','Fighting','Fire','Flying','Ghost','Grass','Ground','Ice','Poison','Psychic','Rock','Steel','Unknown','Water']:FORM[(493,'-'+t)]=t.lower()
s=open(IDX,encoding='utf-8').read()
def getc(n):
    i=s.index('const %s='%n)+len('const %s='%n);o,j=json.JSONDecoder().raw_decode(s,i);return i,j,o
_,_,BRT=getc('BRT');_,_,FRT=getc('FRT');_,_,F4=getc('FEM4')
cache={}
def raw(pk):
    if pk not in cache:cache[pk]=open(PD+pk+'.png','rb').read()
    return cache[pk]
def sig_bytes(b):
    im=Image.open(io.BytesIO(b));h=hashlib.md5()
    for f in ImageSequence.Iterator(im):
        a=np.array(f.convert('RGBA'));a[a[...,3]==0]=0;h.update(str(a.shape).encode());h.update(a.tobytes());h.update(str(round(f.info.get('duration',0))).encode())
    return h.hexdigest()
# 1) signatures de tout ce qui existe déjà
SIG={}
def allent():   # tout ce qu'utilisent Platine et HGSS (qui ne change pas)
    for T in (FRT,BRT):
        for fam in ('qp','qh'):
            for k,e in T[fam].items():yield tuple(e)
    for K in ('FR','BR'):
        for fam in ('qp','qh'):
            for k,e in F4[K][fam].items():yield tuple(e)
for e in set(allent()):
    SIG.setdefault(sig_bytes(raw(e[0])[e[1]:e[1]+e[2]]),list(e))
print('signatures existantes',len(SIG))
# 2) fichiers DP
rx=re.compile(r'^Spr_(b_)?4d_(\d{3})(-[A-Za-z]+|[A-Z]{1,2})?(?:_([mf]))?_s\.png$')
files={}   # (side,key) -> path
for side,d in (('f','front'),('b','back')):
    best={}
    for n in sorted(os.listdir(os.path.join(DP,d))):
        m=rx.match(n)
        if not m or bool(m.group(1))!=(side=='b'):continue
        i=int(m.group(2));suf,g=m.group(3),m.group(4)
        if suf:
            k=FORM.get((i,suf))
            if not k:continue
            key,pr=f'{i}-{k}',0
        elif g=='f':key,pr=f'{i}-f',0
        else:key,pr=str(i),{None:0,'m':1}[g]
        if key not in best or pr<best[key][0]:best[key]=(pr,os.path.join(DP,d,n))
    for k,(pr,p) in best.items():files[(side,k)]=p
print('fichiers DP',collections.Counter(s for s,k in files))
def proc(path):   # même recentrage que build_sprites.py
    im=Image.open(path);fr=[];du=[]
    for f in ImageSequence.Iterator(im):fr.append(f.convert('RGBA'));du.append(f.info.get('duration',34))
    W,H=fr[0].size;cx,cy=W/2,H/2;hx=hy=40
    for f in fr:
        b=f.getchannel('A').getbbox()
        if b:hx=max(hx,cx-b[0],b[2]-cx);hy=max(hy,cy-b[1],b[3]-cy)
    S=int(math.ceil(max(hx,hy)))*2;ox,oy=(S-W)//2,(S-H)//2;out=[]
    for f in fr:
        c=Image.new('RGBA',(S,S),(0,0,0,0));c.paste(f,(ox,oy));out.append(c)
    d=encode_p(out,du)
    if d is None:
        bio=io.BytesIO();out[0].save(bio,'PNG',save_all=True,append_images=out[1:],duration=du,loop=0);d=bio.getvalue()
    ok=same(d,out);assert ok[0] and not ok[1],path
    return d
# 3) nouvelles entrées qd
NEW=collections.defaultdict(bytearray);newsig={};stat=collections.Counter()
newT={'f':dict(FRT['qd']),'b':dict(BRT['qd'])};newF={'f':{},'b':{}}
for (side,key),path in sorted(files.items()):
    b=proc(path);sg=sig_bytes(b)
    if sg in SIG:e=SIG[sg];stat['réutilisé (identique à Platine/HGSS)']+=1
    elif sg in newsig:e=newsig[sg];stat['doublon DP évité']+=1
    else:
        fem=key.endswith('-f') and key!='201-f'
        pk=('f4z' if side=='f' else 'f4b') if fem else f"{'zd' if side=='f' else 'bd'}{int(key.split('-')[0])//40}"
        e=['@'+pk,len(NEW[pk]),len(b)];NEW[pk]+=b;newsig[sg]=e;stat['nouveau']+=1
    if key.endswith('-f') and key!='201-f':newF[side][key[:-2]]=e
    else:newT[side][key]=e
# femelle identique au mâle DP → pas de clé
for side in 'fb':
    for i in list(newF[side]):
        if newF[side][i]==newT[side].get(i):del newF[side][i];stat['femelle = mâle']+=1
print(dict(stat))
FRT['qd']=newT['f'];BRT['qd']=newT['b'];F4['FR']['qd']=newF['f'];F4['BR']['qd']=newF['b']
# 4) réécriture des lots zd*/bd*/f4z/f4b : seulement les morceaux encore utilisés + les nouveaux
used=collections.defaultdict(set)
def refs():
    for T in (FRT,BRT):
        for t in T.values():
            for e in t.values():yield e
    for K in ('FR','BR'):
        for t in F4[K].values():
            for e in t.values():yield e
for e in refs():
    if not e[0].startswith('@') and (e[0].startswith(('zd','bd')) or e[0] in('f4z','f4b')):used[e[0]].add((e[1],e[2]))
packs={p for p in used}|{p[1:] if p.startswith('@') else p for p in ['@'+x for x in NEW]}
remap={};out={}
for pk in sorted(packs|{f[:-4] for f in os.listdir(PD) if re.match(r'^(zd|bd)\d+\.png$',f)}):
    buf=bytearray()
    for (o,l) in sorted(used.get(pk,())):remap[(pk,o,l)]=[pk,len(buf),l];buf+=raw(pk)[o:o+l]
    base=len(buf);buf+=NEW.get(pk,b'');remap[('@'+pk,)]=base;out[pk]=buf
def fix(e):
    if e[0].startswith('@'):pk=e[0][1:];return [pk,remap[('@'+pk,)]+e[1],e[2]]
    if (e[0],e[1],e[2]) in remap:return remap[(e[0],e[1],e[2])]
    return e
for T in (FRT,BRT):
    for fam,t in T.items():
        for k in t:t[k]=fix(t[k])
for K in ('FR','BR'):
    for fam,t in F4[K].items():
        for k in t:t[k]=fix(t[k])
for pk,b in out.items():
    p=PD+pk+'.png'
    if b:open(p,'wb').write(b)
    elif os.path.exists(p):os.remove(p)
print('lots réécrits',{k:round(len(v)/1e6,2) for k,v in out.items()})
# 5) tables dans index.html
for n,obj in (('BRT',BRT),('FRT',FRT),('FEM4',F4)):
    i,j,_=getc(n);s=s[:i]+json.dumps(obj,separators=(',',':'))+s[j:]
open(IDX,'w',encoding='utf-8').write(s);print('index.html mis à jour')
