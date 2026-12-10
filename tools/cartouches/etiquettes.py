# Prépare les étiquettes pour les modèles 3D (Game Boy et DS) à partir des photos redressées (work/flat/<jeu>.png)
# Game Boy : l'étiquette est collée, pivotée, dans l'image du modèle (zone UV 0.693–0.982 × 0.518–0.843), agrandie ×4.
# DS : partie intérieure (85 %) de la carte, retournée verticalement.
import os,json
from PIL import Image,ImageEnhance,ImageFilter
H=os.path.dirname(os.path.abspath(__file__))+'/';W=H+'work/';O=W+'m3d/';os.makedirs(O,exist_ok=True)
def clean(im):
  im=im.convert('RGB');im=ImageEnhance.Color(im).enhance(1.08);im=ImageEnhance.Contrast(im).enhance(1.05)
  return im.filter(ImageFilter.UnsharpMask(radius=2,percent=60,threshold=2))
# rectangle de l'étiquette sur la photo redressée (1140 × 1300 px)
GB={'rouge':(133,370,1000,1108),'bleu':(150,362,1000,1100),'argent':(155,362,1062,1100),'jaune':(137,362,1005,1150),'or':(140,365,1000,1115)}
DS=['diamant','perle','platine','heartgold','soulsilver','noire','blanche','noire2','blanche2']
if __name__=='__main__':
  import struct
  b=open(H+'modeles/gb.glb','rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);bin0=20+l+8
  bv=j['bufferViews'][j['images'][3]['bufferView']];o=bin0+bv.get('byteOffset',0);open(O+'gb_atlas.png','wb').write(b[o:o+bv['byteLength']])
  base=Image.open(O+'gb_atlas.png').convert('RGB').resize((4096,4096),Image.LANCZOS);x0,y0,x1,y1=709*4,530*4,1005*4,862*4
  for n,r in GB.items():
    at=base.copy();lab=clean(Image.open(W+'flat/'+n+'.png').crop(r)).resize((y1-y0,x1-x0),Image.LANCZOS).transpose(Image.TRANSPOSE)
    at.paste(lab,(x0,y0));at.save(O+'lab_'+n+'.png')
  for n in DS:
    f=Image.open(W+'flat/'+n+'.png');w,h=f.size
    clean(f.crop((int(w*0.075),int(h*0.075),int(w*0.925),int(h*0.925)))).resize((1024,1024),Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM).save(O+'lab_'+n+'.png')
