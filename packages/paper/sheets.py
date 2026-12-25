"""makes every paper sheet. sheets.py [name ...] -> out/<name>.webp"""
import cv2,numpy as np,os,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,rim,grain
from plate import lift
O=pathlib.Path('out'); O.mkdir(exist_ok=True); want=sys.argv[1:]
def need(k): return not want or k in want
def save(k,im,h=None,q=80):
    a=im[...,3]; y,x=np.where(a>8); im=im[y.min():y.max()+1,x.min():x.max()+1]; im=cv2.copyMakeBorder(im,18,24,18,24,cv2.BORDER_CONSTANT,value=(222,240,248,0))
    if h: f=h/im.shape[0]; im=cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA)
    w=im.shape[1]
    cv2.imwrite(str(O/f'{k}.webp'),im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(k,im.shape[1::-1],os.path.getsize(O/f'{k}.webp')//1024,'KB',flush=True)
def one(m):
    n,l,st,_=cv2.connectedComponentsWithStats((m>.35).astype('u1')); return m*cv2.dilate((l==1+st[1:,4].argmax()).astype('u1'),np.ones((5,5),'u1'))
def piece(k,H,foot=None,grow=.35,wipe=(),**o):
    c=cv2.imread(f'cut/{k}-c.png'); m=cv2.imread(f'cut/{k}-m.png',0); 
    if foot: m[int(foot*m.shape[0]):]=0
    for a,b,c1,d in wipe: h,w=m.shape; m[int(b*h):int(d*h),int(a*w):int(c1*w)]=0
    y,x=np.where(m>90); b=6; s=slice(max(0,y.min()-b),y.max()+b),slice(max(0,x.min()-b),x.max()+b); c,m=c[s],m[s]; f=H/c.shape[0]; it=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC; c=cv2.resize(c,None,fx=f,fy=f,interpolation=it)
    if f>1.2: c=cv2.bilateralFilter(c,9,22,5)
    m=np.clip((cv2.resize(m,c.shape[1::-1],interpolation=cv2.INTER_CUBIC)/255.-grow)*3.3,0,1); return c,one(m),o
B=dict(  # name: height, straight cut at the foot, inks
 delhi=(1300,.915,dict(ink=(66,28,58),tint=(84,112,238),sat=1.3,light=1.75,lines=.55,hatch=.8)),
 mumbai=(1400,.925,dict(ink=(78,46,18),tint=(84,178,244),sat=1.5,light=1.35)),
 hyderabad=(1400,.9,dict(ink=(92,36,60),tint=(168,190,250),sat=1.7,light=1.4)),
 hampi=(1200,.94,dict(ink=(66,42,20),tint=(70,150,250),sat=1.3,light=1.35)),
 thanjavur=(1500,.568,dict(ink=(70,24,64),tint=(98,110,246),sat=1.4,light=2.5,lines=.6)),
 boat=(1000,None,dict(ink=(60,40,20),sat=1.6,light=1.7)),
 auto=(760,None,dict(ink=(40,40,20),sat=1.6,light=1.9,gap=6)))
for k,(H,f,o) in B.items():
    if not need(k): continue
    if k=='auto':
        c=cv2.imread('cut/auto-c.png'); h,w=c.shape[:2]; c[int(.52*h):int(.68*h),int(.17*w):int(.3*w)]=c[int(.7*h),int(.2*w)]; cv2.imwrite('cut/auto-c.png',c)
    c,m,o=piece(k,H,f,wipe=((.6,.9,.77,1),) if k=='auto' else (),**o); save(k,rim(engrave(c,**o),m))
if need('statue'):
    c=cv2.imread('com/full/kan15.jpg'); H,W=c.shape[:2]; c=c[int(.18*H):int(.402*H),int(.38*W):int(.86*W)]; g=cv2.GaussianBlur(cv2.cvtColor(c,cv2.COLOR_BGR2GRAY),(0,0),1.5); m=(g<62).astype('u1'); n,l,st,_=cv2.connectedComponentsWithStats(m); i=1+st[1:,4].argmax(); m=(l==i).astype('f4'); c=cv2.resize(c,None,fx=1.25,fy=1.25); m=np.clip((cv2.GaussianBlur(cv2.resize(m,c.shape[1::-1]),(0,0),2)-.4)*5,0,1); h,w=m.shape
    ink=np.zeros_like(c); ink[:]=(74,28,58); y=np.mgrid[0:h,0:w][0]; ink[((y+4*np.sin(np.mgrid[0:h,0:w][1]/60)).astype(int)%9<2)]=(120,52,110); save('statue',rim(ink,m,r=8))
if need('corridor'):
    c=cv2.imread('com/full/ram7.jpg'); f=1800/c.shape[1]; c=cv2.resize(c,None,fx=f,fy=f,interpolation=cv2.INTER_AREA); e=engrave(c,ink=(70,34,24),sat=1.9,light=1.15,gap=6,lines=.8); cv2.imwrite('out/corridor.webp',e,[64,78]); print('corridor',e.shape,os.path.getsize('out/corridor.webp')//1024)
for k,x0,x1 in (('doorL',0,.262),('doorR',.735,1)):
    if need(k): c=cv2.imread('com/full/tha14.jpg'); H,W=c.shape[:2]; c=c[:,int(x0*W):int(x1*W)]; c=cv2.resize(c,None,fx=1.1,fy=1.1); c=engrave(c,ink=(64,22,40),tint=(120,60,120),sat=1.4,light=1.9,lines=.8); m=np.ones(c.shape[:2],'f4'); save(k,rim(c,m),q=74)
if need('diya'):
    t=[]
    for i in range(4):
        c=cv2.imread(f'cut/diya{i}-c.png'); m=cv2.imread(f'cut/diya{i}-m.png',0); c,m=c[130:590,410:910],m[130:590,410:910]/255.; e=engrave(c,ink=(40,20,70),tint=(70,90,235),sat=1.4,light=1.7,gap=6)
        h=cv2.cvtColor(c,cv2.COLOR_BGR2HSV); f=cv2.GaussianBlur(((c[...,2]>215)&(c[...,1]>95)&(np.mgrid[0:460,0:500][0]<270)).astype('f4'),(0,0),1.5)[...,None]; hot=cv2.GaussianBlur((c[...,0]>150).astype('f4'),(0,0),2)[...,None]; e=e*(1-f)+f*(np.array((30,170,255))*(1-hot)+np.array((170,245,255))*hot); o=rim(e.astype('u1'),one(np.clip((np.maximum(m,f[...,0])-.3)*3,0,1)),r=8); t.append(cv2.resize(o,None,fx=.55,fy=.55,interpolation=3))
    o=np.hstack(t); cv2.imwrite('out/diya.webp',o,[64,84]); print('diya',o.shape)
rng=np.random.default_rng(3)
for n,(W,H,k) in enumerate(((1500,520,13),(1100,460,9),(1700,430,15)),1):
    if not need(f'cloud{n}'): continue
    yy,xx=np.mgrid[0:H,0:W].astype('f4'); m=np.zeros((H,W),'f4'); g=np.full((H,W),.9,'f4'); base=H*.8
    for i in np.argsort(-rng.random(k)):
        t=(i+.5)/k; r=H*(.12+.26*np.sin(np.pi*t)**.8*rng.uniform(.75,1.15)); x=60+r*.4+(W-120-r*.8)*t; y=base-r*rng.uniform(.35,.95); d=np.hypot(xx-x,(yy-y)*1.08)/r; ins=(d<1)&(yy<base+6*np.sin(xx/40)); m[ins]=1; q=np.clip(.62+.42*(-(xx-x)*.45-(yy-y)*.85)/r-.55*np.clip(d-.78,0,1)*2,0,1); g[ins]=q[ins]
    c=np.repeat((g*255)[...,None],3,2).astype('u1'); e=engrave(c,ink=(120,92,48),tint=(206,228,250),sat=1,light=1.5,lines=0,gap=8); save(f'cloud{n}',rim(e,m,r=7),q=76)
P={k:() for k in 'p_butea p_copal p_hibiscus p_holigarna p_kino p_long p_nutmeg p_pods b_blue b_leaf b_owl b_parakeet b_kingfisher b_wood b_flycatcher'.split()}|dict(p_fan=((0,0,.27,1),(0,0,.36,.22),(0,.58,.45,1)),p_talipot=((0,0,.56,1),(.5,.42,.745,1),(.79,.42,1,.87),(.56,.27,.655,.43)),p_butea=((.86,.09,.98,.18),),p_copal=((0,.53,.118,.7),),p_kino=((.875,.03,1,.25),))
for k,w in P.items():
    if not need(k): continue
    o=lift(k,keep=1,bird=k[0]=='b'); H,W=o.shape[:2]
    for a,b,c,d in w: o[int(b*H):int(d*H),int(a*W):int(c*W)]=(222,240,248,0)
    n,l,st,_=cv2.connectedComponentsWithStats((o[...,3]>100).astype('u1')); i=1+st[1:,4].argmax(); o[...,3][cv2.dilate((l==i).astype('u1'),np.ones((3,3),'u1'))==0]=0
    if k in('p_fan','p_talipot'): # the plate was cut by its page: trim it with scissors along a round line instead
        ys,xs=np.where(o[...,3]>100); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1].copy(); H,W=o.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype('f4'); u,v=X/W,Y/H; wob=.012*np.sin(np.arctan2(v-.4,u-.5)*23)
        if k=='p_fan': kp=((np.abs(u-.5)/(.5+wob))**2.4+(np.abs(v-.44)/(.46+wob))**2.4<1)|((np.abs(u-.62)<.13)&(v>.7)&(v<.975))
        else: kp=(v<.405-.13*np.abs(u-.52)**1.6*2+wob)|((u>.47)&(u<.605))
        d=cv2.distanceTransform(kp.astype('u1'),cv2.DIST_L2,5); e=(d<9)&(o[...,3]>60); o[e]=(222,240,248,255); o[...,3]=(o[...,3]*np.clip(d/1.5,0,1)).astype('u1')
        g=o[...,:3].astype('f4')/255; L=g.mean(2,keepdims=True); hi=np.clip((L-.84)/.07,0,1); wash=np.array((96,190,120),'f4')/255 if k=='p_fan' else np.array((104,186,96),'f4')/255; o[...,:3]=((g*wash*1.15).clip(0,1)*255*(1-hi)+g*255*hi).astype('u1')
    save(k,o,h=min(1050,o.shape[0]),q=80)
