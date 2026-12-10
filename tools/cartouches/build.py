import cv2,numpy as np,json,os
import os
H=os.path.dirname(os.path.abspath(__file__))+'/';D=H+'work/';os.makedirs(D,exist_ok=True)
# coins (haut-gauche, haut-droit, bas-droit, bas-gauche) relevés sur les images redimensionnées à 800 px max
Q={
'argent':('gb',[(40,55),(606,55),(608,735),(38,735)]),
'blanche':('ds',[(179,168),(617,167),(626,642),(171,642)]),
'blanche2':('ds',[(212,140),(623,160),(608,596),(170,578)]),
'bleu':('gb',[(168,143),(635,143),(634,681),(168,681)]),
'cristal':('gbc',[(46,26),(688,25),(708,778),(44,778)]),
'diamant':('ds',[(38,28),(722,28),(722,778),(38,778)]),
'emeraude':('gba',[(82,148),(782,148),(765,575),(85,537)]),
'heartgold':('ds',[(110,47),(722,58),(727,724),(76,708)]),
'jaune':('gb',[(110,68),(690,68),(690,722),(110,722)]),
'noire':('ds',[(114,121),(609,110),(630,648),(117,656)]),
'noire2':('ds',[(270,230),(529,231),(551,505),(246,500)]),
'or':('gb',[(152,112),(625,112),(625,648),(152,648)]),
'perle':('ds',[(165,141),(686,137),(697,646),(147,652)]),
'platine':('ds',[(182,147),(640,151),(648,652),(168,652)]),
'rouge':('gb',[(102,63),(641,63),(638,680),(118,680)]),
'rougefeu':('gba',[(115,140),(668,140),(682,478),(102,478)]),
'rubis':('gba',[(104,248),(662,248),(660,578),(106,578)]),
'saphir':('gba',[(107,130),(695,130),(695,467),(107,467)]),
'soulsilver':('ds',[(125,103),(698,111),(697,722),(117,716)]),
'vertfeuille':('gba',[(98,247),(705,247),(706,560),(98,560)]),
}
MM={'gb':(57,65,8),'gbc':(57,65,8),'gba':(57.5,33.5,8),'ds':(33,35,3.8)}
PX=20
# photos trop de biais : on redresse à partir des coins de l'étiquette (position normalisée de l'étiquette sur la cartouche)
LAB={'emeraude':([(148,222),(665,225),(662,500),(93,463)],(0.128,0.222,0.872,0.872))}
def warp(n):
  k,q=Q[n];im=cv2.imread(H+'photos/'+n+'.jpg');s=800/max(im.shape[:2])
  w,h=int(MM[k][0]*PX),int(MM[k][1]*PX)
  if n in LAB:
    lq,(a,b,c,d)=LAB[n];M=cv2.getPerspectiveTransform(np.float32(lq)/s,np.float32([(a*w,b*h),(c*w,b*h),(c*w,d*h),(a*w,d*h)]))
  else:M=cv2.getPerspectiveTransform(np.float32(q)/s,np.float32([(0,0),(w,0),(w,h),(0,h)]))
  return cv2.warpPerspective(im,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def dp(P,eps):
  P=np.array(P,float)
  if len(P)<3:return P.tolist()
  a,b=P[0],P[-1];ab=b-a;nn=np.hypot(*ab) or 1
  dist=np.abs(ab[0]*(P[:,1]-a[1])-ab[1]*(P[:,0]-a[0]))/nn;i=int(dist.argmax())
  if dist[i]>eps:return dp(P[:i+1],eps)[:-1]+dp(P[i:],eps)
  return [P[0].tolist(),P[-1].tolist()]
def template(n,thr):
  # contour du gabarit : photo de référence sur fond blanc, redressée avec une petite marge
  k,q=Q[n];im=cv2.imread(H+'photos/'+n+'.jpg');s=800/max(im.shape[:2]);w,h=int(MM[k][0]*PX),int(MM[k][1]*PX);m=40
  M=cv2.getPerspectiveTransform(np.float32(q)/s,np.float32([(m,m),(w+m,m),(w+m,h+m),(m,h+m)]))
  wi=cv2.warpPerspective(im,M,(w+2*m,h+2*m),flags=cv2.INTER_CUBIC,borderValue=(255,255,255)).astype(int)
  mk=(np.sqrt(((wi-np.array([255,255,255]))**2).sum(2))>thr).astype(np.uint8)
  mk=cv2.morphologyEx(mk,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
  L=[];R=[];ys=[]
  for y in range(mk.shape[0]):
    xs=np.nonzero(mk[y])[0]
    if len(xs)>w*0.3:ys.append(y);L.append(xs.min());R.append(xs.max()+1)
  L=cv2.medianBlur(np.array(L,np.uint8 if max(R)<256 else np.float32).reshape(-1,1).astype(np.float32),5).ravel() if False else np.array(L,float)
  raw=[[L[i],ys[i]] for i in range(len(ys))]+[[R[i],ys[i]] for i in range(len(ys)-1,-1,-1)]
  pts=dp(raw,PX*0.25)
  # normalisé sur le rectangle (0..1, y vers le haut), bornes forcées dans [0,1]
  return [[min(1,max(0,(x-m)/w)),min(1,max(0,1-(y-m)/h))] for x,y in pts]
T={'gb':template('jaune',60),'gba':json.load(open(H+'templates.json'))['gba'],'ds':template('heartgold',80)}
# Game Boy Color (Cristal) : même forme que la Game Boy mais sans l'encoche en haut à droite
T['gbc']=[[x,y] if not (x>0.8 and y>0.9) else [x if x<0.82 else 1.0, y] for x,y in T['gb']]
json.dump(T,open(H+'templates.json','w'))
for k,v in T.items():print(k,len(v))
os.makedirs(D+'flat',exist_ok=True)
for n in Q:cv2.imwrite(D+'flat/'+n+'.png',warp(n))
