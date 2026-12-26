"""the Pamban Bridge, cut from a photograph: the steel is the only thing in it that is not sea-coloured, so the sea is taken out by colour and every gap in the truss stays open.
Run from a folder that has com/full/pamban.jpg (credit in THIRD-PARTY.md) -> out/pamban.webp"""
import sys,cv2,numpy as np,os,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,rim
im=cv2.imread('com/full/pamban.jpg'); H,W=im.shape[:2]; f=cv2.GaussianBlur(im,(0,0),1).astype('f4')/255; B,G,R=[f[...,i] for i in range(3)]; s=W/1600
sea=B-R-.10*(B<.62); k=np.clip((.115-(B-R))/.07+.5,0,1); k*=np.clip((R-.06)/.05,0,1)
P=lambda q:(np.array(q,'f4')*s).astype('i4'); one=np.zeros((H,W),'u1')
for q in ([(345,664),(355,700),(400,752),(526,716),(526,650),(535,640),(470,605)],[(379,745),(404,733),(503,722),(512,764),(491,807),(435,823),(385,807)],[(156,368),(240,360),(400,398),(292,410),(318,540),(275,548),(168,402)],[(1428,392),(1600,324),(1600,362),(1447,420)]): cv2.fillPoly(one,[P(q)],1)
area=np.zeros((H,W),'u1'); cv2.fillPoly(area,[P([(38,300),(60,295),(160,340),(290,370),(560,420),(880,395),(965,415),(1020,360),(1230,295),(1335,190),(1455,195),(1505,440),(1562,440),(1562,475),(1480,490),(1360,452),(1370,485),(1300,478),(1290,455),(960,560),(600,680),(530,700),(530,725),(395,752),(270,800),(290,845),(400,900),(0,900),(0,700),(35,690)])],1)
m=np.maximum(k*area,one); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5))); n,l,st,_=cv2.connectedComponentsWithStats((m>.5).astype('u1')); m*=(l==1+st[1:,4].argmax()); m=cv2.GaussianBlur(m,(0,0),1.1)
y0,y1=int(180*s),int(900*s); c,m=im[y0:y1],m[y0:y1]
e=engrave(c,ink=(66,34,20),tint=None,sat=1.5,light=1.35,gap=9,lines=.8,hatch=1.1,steps=.8)
w=np.array((58,78,196),'f4')/255; e=e.astype('f4'); blue=np.clip((e[...,:1]-e[...,2:3])/70,0,1); e[...,:3]=e[...,:3]*(blue+(1-blue)*(w*1.3+.16)) # steel, in red, so it stands off the sea
open_=cv2.morphologyEx((m>.5).astype('u1'),cv2.MORPH_CLOSE,np.ones((181,181),'u1')); d=cv2.distanceTransform(open_,cv2.DIST_L2,5); o=rim(e.clip(0,255).astype('u1'),m,r=5); q=o.shape[0]-e.shape[0]; p=q//2; inner=np.pad(np.clip((d-9)/6,0,1)*np.clip(m*3-.3,0,1)*1.,((p,q-p),(p,q-p))) if q else np.clip((d-9)/6,0,1); hal=np.pad(np.clip((d-9)/6,0,1),((p,q-p),(p,q-p))) if q else np.clip((d-9)/6,0,1); solid=np.pad(m,((p,q-p),(p,q-p))) if q else m
o=o.astype('f4'); o[...,3]=o[...,3]*(1-hal)+np.minimum(o[...,3],solid*255)*hal; E=np.pad(e,((p,q-p),(p,q-p),(0,0)),mode='edge') if q else e; h=hal[...,None]; o[...,:3]=o[...,:3]*(1-h)+E[...,:3]*h # paper shows round the outside only, not round every strut
f=2600/o.shape[1]; o=cv2.resize(o.clip(0,255).astype('u1'),None,fx=f,fy=f,interpolation=cv2.INTER_AREA)
k=.17; o=cv2.warpAffine(o,np.array([[1,0,0],[k,1,0]],'f4'),(o.shape[1],int(o.shape[0]+k*o.shape[1])),flags=cv2.INTER_AREA)[:,300:]; r=np.where((o[...,3]>40).any(1))[0]; o=o[r[0]:r[-1]+1] # the photo looks up along the deck: this lays it level and keeps the tower upright. The hut at the near end goes
cv2.imwrite('out/pamban.webp',o,[64,56]); print(o.shape,os.path.getsize('out/pamban.webp')//1024)
