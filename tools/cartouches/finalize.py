import cv2,numpy as np,json,os
H=os.path.dirname(os.path.abspath(__file__))+'/';D=H+'work/';T=json.load(open(H+'templates.json'));COL=json.load(open(H+'couleurs.json'))
src=open(H+'build.py').read();Q=eval(src.split('Q=')[1].split('\nMM=')[0])
for n,(k,_) in Q.items():
  im=cv2.imread(D+'flat/'+n+'.png');h,w=im.shape[:2]
  poly=np.int32([[x*w,(1-y)*h] for x,y in T[k]])
  mk=np.zeros((h,w),np.uint8);cv2.fillPoly(mk,[poly],255)
  e=max(3,int(w*(0.03 if k=='gba' else 0.012)));inner=cv2.erode(mk,np.ones((e,e),np.uint8))
  # on remplace la bordure (et l'extérieur) par la couleur du plastique voisin : plus de fond ni de liseré
  fill=cv2.inpaint(im,255-inner,7,cv2.INPAINT_TELEA)
  ring=cv2.subtract(inner,cv2.erode(inner,np.ones((3*e,3*e),np.uint8)))
  px=im[ring>0].astype(int);lum=px.sum(1);sel=px[(lum>=np.percentile(lum,55))&(lum<=np.percentile(lum,92))]
  col=np.median(sel,axis=0)[::-1].astype(int).tolist()
  rgba=cv2.cvtColor(fill,cv2.COLOR_BGR2BGRA);rgba[:,:,3]=cv2.GaussianBlur(mk,(3,3),0)
  os.makedirs(D+'r_'+n,exist_ok=True);cv2.imwrite(D+'r_'+n+'/face.png',rgba)
  json.dump({'w':w,'h':h,'pts':T[k],'color':COL[n]['color'],'tr':COL[n]['tr'],'kind':k},open(D+'r_'+n+'/shape.json','w'))
  print(n,k,col)
