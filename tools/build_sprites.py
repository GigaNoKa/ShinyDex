import os,re,json,io,math,collections,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image,ImageSequence
from enc import encode_p,same
FORM={**{(201,l):l.lower() for l in 'BCDEFGHIJKLMNOPQRSTUVWXYZ'},(201,'EX'):'exclamation',(201,'QU'):'question',
 (386,'A'):'attack',(386,'D'):'defense',(386,'S'):'speed',(412,'G'):'sandy',(412,'S'):'trash',(413,'G'):'sandy',(413,'S'):'trash',
 (479,'F'):'fan',(479,'L'):'mow',(479,'O'):'heat',(479,'R'):'frost',(479,'W'):'wash',(487,'O'):'origin',(492,'S'):'sky'}
for t in ['Bug','Dark','Dragon','Electric','Fighting','Fire','Flying','Ghost','Grass','Ground','Ice','Poison','Psychic','Rock','Steel','Unknown','Water']:FORM[(493,'-'+t)]=t.lower()
# Dossiers de sprites bruts (zips Bulbagarden décompressés), voir CLAUDE.md. Chemin modifiable par variable d'environnement.
RAW=os.environ.get('RAW','raw')
HGF,HGB,PTF,PTB=[os.path.join(RAW,n)+'/' for n in ('hgss_front','hgss_back','plat_front','plat_back')]
SETS={'z':{'h':[HGF],'p':[PTF,HGF],'d':[PTF,HGF]},   # faces : le 1er dossier a la priorité
      'b':{'h':[HGB],'p':[PTB,HGB],'d':[PTB,HGB]}}   # dos
def scan(dirs,back):
    rx=re.compile(r'^Spr_%s4([hpd])_(\d{3})(-[A-Za-z]+|[A-Z]{1,2})?(?:_([mf]))?_s\.png$'%('b_' if back else ''))
    res=collections.defaultdict(dict)  # L-> key -> (dirIndex,prio,path)
    for di,d in enumerate(dirs):
        for n in sorted(os.listdir(d)):
            m=rx.match(n)
            if not m:continue
            L,i,suf,g=m.groups();i=int(i)
            if suf:
                k=FORM.get((i,suf))
                if not k:continue
                key=f'{i}-{k}';pr=0
            elif g=='f':key=f'{i}-f';pr=0   # femelle différente du mâle (Pikachu queue en cœur…) : clé « n°-f »
            else:key=str(i);pr={None:0,'m':1}[g]
            yield L,key,di,pr,d+n
def proc(path):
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
PREF={'qh':'hpd','qp':'pdh','qd':'dph'}
OUT=os.environ.get('OUT','../docs/p')
os.makedirs(OUT,exist_ok=True)
for f in os.listdir(OUT):
    if re.match(r'^[zb][hpd]\d+\.png$',f):os.remove(os.path.join(OUT,f))   # supprime seulement les anciens lots de 4e gen
TAB={'FR':{},'BR':{}}
for kind,pfx,back in (('FR','z',False),('BR','b',True)):
    pool={} # (L,key)->path
    for L,dirs in SETS[pfx].items():
        best={}
        for LL,key,di,pr,path in scan(dirs,back):
            if LL!=L:continue
            cur=best.get(key)
            if cur is None or (di,pr)<cur[:2]:best[key]=(di,pr,path)
        for k,(di,pr,path) in best.items():pool[(L,k)]=path
    print(kind,{L:sum(1 for (l,k) in pool if l==L) for L in 'hpd'})
    # tables per game, then pack only used
    sel={g:{} for g in PREF}
    for g,order in PREF.items():
        keys={k for (L,k) in pool}
        for k in keys:
            for L in order:
                if (L,k) in pool:sel[g][k]=(L,k);break
        miss=[i for i in range(1,494) if str(i) not in sel[g]];assert not miss,(kind,g,miss)
    used=sorted({v for t in sel.values() for v in t.values()},key=lambda v:(v[0],int(v[1].split('-')[0]),v[1]))
    packs=collections.defaultdict(bytearray);idx={};seen={};dup=0
    for (L,k) in used:
        b=proc(pool[(L,k)])
        if b in seen:idx[(L,k)]=seen[b];dup+=1;continue   # image identique déjà rangée (ex. femelle = mâle) : on la réutilise, pas de doublon
        pk=f'{pfx}{L}{int(k.split("-")[0])//40}';idx[(L,k)]=seen[b]=[pk,len(packs[pk]),len(b)];packs[pk]+=b
    print(kind,dup,'doublons évités')
    for pk,b in packs.items():open(os.path.join(OUT,f'{pk}.png'),'wb').write(b)
    TAB[kind]={g:{k:idx[v] for k,v in t.items() if not (k.endswith('-f') and idx[v]==idx.get(t.get(k[:-2])))} for g,t in sel.items()}
    print(kind,len(packs),'packs',sum(len(b) for b in packs.values())/1e6,'MB')
json.dump(TAB,open('tables.json','w'),separators=(',',':'))   # a injecter dans docs/index.html avec inject_tables.py
