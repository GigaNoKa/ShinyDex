import io,zlib,struct,numpy as np
from PIL import Image,ImageSequence
def chunk(t,d):
    c=struct.pack('>I',len(d))+t+d;return c+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
def png_parts(p):
    b=io.BytesIO();p.save(b,'PNG',transparency=0,optimize=True);d=b.getvalue();pos=8;ihdr=plte=trns=None;idat=b''
    while pos<len(d):
        n=struct.unpack('>I',d[pos:pos+4])[0];t=d[pos+4:pos+8];body=d[pos+8:pos+8+n];pos+=12+n
        if t==b'IHDR':ihdr=body
        elif t==b'PLTE':plte=body
        elif t==b'tRNS':trns=body
        elif t==b'IDAT':idat+=body
    return ihdr,plte,trns,idat
def apng(frames_p,durs):
    W,H=frames_p[0].size;parts=[png_parts(p) for p in frames_p]
    out=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',parts[0][0])+chunk(b'acTL',struct.pack('>II',len(frames_p),0))+chunk(b'PLTE',parts[0][1])+chunk(b'tRNS',parts[0][2] or b'\x00')
    seq=0
    for i,(h,pl,tr,idat) in enumerate(parts):
        ms=max(10,int(round(durs[i]*10)))
        out+=chunk(b'fcTL',struct.pack('>IIIIIHHBB',seq,W,H,0,0,ms,10000,0,0));seq+=1
        if i==0:out+=chunk(b'IDAT',idat)
        else:out+=chunk(b'fdAT',struct.pack('>I',seq)+idat);seq+=1
    return out+chunk(b'IEND',b'')
def encode_p(fr,du):
    arr=[np.array(f) for f in fr];cols={(0,0,0,0)}
    for a in arr:
        for p in np.unique(a.reshape(-1,4),axis=0): cols.add(tuple(int(x) for x in p) if p[3]>0 else (0,0,0,0))
    cols=[(0,0,0,0)]+sorted(c for c in cols if c!=(0,0,0,0))
    if len(cols)>256 or any(c[3] not in(0,255) for c in cols): return None
    lut={c:i for i,c in enumerate(cols)};pal=[]
    for c in cols: pal.extend(c[:3])
    out=[]
    for a in arr:
        f=a.reshape(-1,4);idx=np.zeros(len(f),dtype='uint8')
        for c,i in lut.items():
            if i: idx[(f==np.array(c,dtype='uint8')).all(1)]=i
        p=Image.fromarray(idx.reshape(a.shape[:2]),'P');p.putpalette(pal);out.append(p)
    return apng(out,du)
def same(d,fr):
    r=Image.open(io.BytesIO(d));rf=[f.convert('RGBA') for f in ImageSequence.Iterator(r)];bad=0
    for x,y in zip(fr,rf):
        a,b=np.array(x),np.array(y);m=(a[...,3]>0)|(b[...,3]>0)
        if (a[...,3]!=b[...,3]).any() or (a[m]!=b[m]).any(): bad+=1
    return len(rf)==len(fr),bad,[round(f.info['duration']) for f in ImageSequence.Iterator(r)][:3]
if __name__=='__main__':
    n='/tmp/bz/x/Spr_4h_006_s.png';im=Image.open(n)
    fr=[f.convert('RGBA') for f in ImageSequence.Iterator(im)];du=[f.info['duration'] for f in ImageSequence.Iterator(im)]
    d=encode_p(fr,du);print(len(d),same(d,fr));open('/tmp/t.png','wb').write(d)
