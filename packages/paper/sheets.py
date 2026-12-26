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
    k=m.astype('f4'); k=k/k.max(); vol=sum(cv2.GaussianBlur(k,(0,0),q)*g for q,g in ((3,.2),(9,.35),(26,.45))); lit=-cv2.Sobel(vol,cv2.CV_32F,1,0,ksize=3); lit=lit/(np.percentile(np.abs(lit[k>.5]),97)+1e-6); rock=cv2.GaussianBlur(np.random.default_rng(4).random(k.shape).astype('f4'),(0,0),5); rock=(rock-rock.mean())/rock.std()*.05; tone=(.3-.62*lit+rock).clip(0,1); yy,xx=np.mgrid[0:h,0:w].astype('f4'); line=np.abs(((yy+8*vol*6+3*np.sin(xx/60))/7)%1-.5)*2; on=(line<1.05-tone*1.05)[...,None]; ink=np.where(on,np.array((58,18,44)),np.array((70,104,214))+np.array((60,90,40))*(tone[...,None]-.4).clip(0,1)).clip(0,255).astype(c.dtype); save('statue',rim(ink,m,r=4))
if need('corridor'): # the photograph unrolled: along x two pillars of the hall, up y once round it (floor, bench, pillars, beam, ceiling, right side then left). film.js folds it back into a hall
    c=cv2.imread('com/full/ram7.jpg'); H,W=c.shape[:2]; c=cv2.bilateralFilter(c,7,26,5).astype('f4'); U,V=1024,2048; mid=(.5045*W,.632*H); L=2.54
    C=[(0,-.55),(.6,-.55),(1,-.15),(1,1.29),(.68,1.9),(0,1.9)]; seg=[np.hypot(C[k+1][0]-C[k][0],C[k+1][1]-C[k][1]) for k in range(5)]; cum=np.cumsum([0]+seg)
    v=(np.arange(V)+.5)/V; r=(v%.5)*2*cum[-1]; px=np.interp(r,cum,[a for a,b in C])*np.where(v<.5,1,-1); py=np.interp(r,cum,[b for a,b in C]); z0=np.interp(r,[0,cum[3],cum[3]+.02,cum[-1]],[2.12,2.12,4.66,4.66])
    def look(z): return cv2.remap(c,(mid[0]+px[:,None]/z*W).astype('f4'),(mid[1]-py[:,None]/z*W).astype('f4'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    t=(np.arange(U)+.5)/U*L; z=z0[:,None]+t[None]; m=np.clip(t/(.16*L),0,1)[None,:,None]; m=m*m*(3-2*m); a=look(z)*m+look(z+L)*(1-m)
    g=a.mean(-1,keepdims=True); a=(g+(a-g)*1.25).clip(0,255); d=cv2.GaussianBlur(a,(0,0),1.2); a=(a+(a-cv2.GaussianBlur(a,(0,0),3))*.9).clip(0,255); L_=cv2.GaussianBlur(a.mean(-1),(0,0),1)/255; yy,xx=np.mgrid[0:V,0:U].astype('f4'); line=np.abs((yy/7+.3*np.sin(xx/40))%1-.5)*2; k=((.62-L_*1.1)-line+.25).clip(0,1)[...,None]; a=a*(1-.55*k)+np.array((62,18,30))*.55*k
    cv2.imwrite('out/corridor.webp',a.clip(0,255).astype('u1'),[64,74]); print('corridor',a.shape,os.path.getsize('out/corridor.webp')//1024)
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
P={k:() for k in 'p_butea p_copal p_hibiscus p_holigarna p_kino p_long p_nutmeg p_pods b_blue b_leaf b_owl b_parakeet b_kingfisher b_wood b_flycatcher'.split()}|dict(p_fan=((0,0,.27,1),(0,0,.36,.22),(0,.58,.45,1)),p_butea=((.86,.09,.98,.18),),p_copal=((0,.53,.118,.7),),p_kino=((.875,.03,1,.25),))
for k,w in P.items():
    if not need(k): continue
    o=lift(k,keep=1,bird=k[0]=='b'); H,W=o.shape[:2]
    for a,b,c,d in w: o[int(b*H):int(d*H),int(a*W):int(c*W)]=(222,240,248,0)
    n,l,st,_=cv2.connectedComponentsWithStats((o[...,3]>100).astype('u1')); i=1+st[1:,4].argmax(); o[...,3][cv2.dilate((l==i).astype('u1'),np.ones((3,3),'u1'))==0]=0
    if k=='p_fan': # the plate was cut by its page: trim it with scissors along a round line instead
        ys,xs=np.where(o[...,3]>100); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1].copy(); H,W=o.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype('f4'); u,v=X/W,Y/H; wob=.012*np.sin(np.arctan2(v-.4,u-.5)*23)
        kp=((np.abs(u-.5)/(.5+wob))**2.4+(np.abs(v-.44)/(.46+wob))**2.4<1)|((np.abs(u-.62)<.13)&(v>.7)&(v<.975))
        d=cv2.distanceTransform(kp.astype('u1'),cv2.DIST_L2,5); e=(d<9)&(o[...,3]>60); o[e]=(222,240,248,255); o[...,3]=(o[...,3]*np.clip(d/1.5,0,1)).astype('u1')
        g=o[...,:3].astype('f4')/255; L=g.mean(2,keepdims=True); hi=np.clip((L-.84)/.07,0,1); wash=np.array((96,190,120),'f4')/255; o[...,:3]=((g*wash*1.15).clip(0,1)*255*(1-hi)+g*255*hi).astype('u1')
        H,W=o.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype('f4')
        # cut round the tips of the leaves, not along the edge of the page
        cx,cy=.47*W,.57*H; t=np.degrees(np.arctan2(cy-Y,X-cx)); comb=np.abs(((t+2*np.sin(t*.09))/5.2)%1-.5)*2; lim=np.interp(t%360,(0,60,118,150,180,205,235,262,360),(.9,.9,.60,.46,.40,.42,.42,.9,.9))*W-comb*.055*W; cut=np.hypot(X-cx,Y-cy)-lim
        o[...,3][cut>0]=0; o[(cut>-3.5)&(cut<=0)&(o[...,3]>60)]=(222,240,248,255)
    save(k,o,h=min(1050,o.shape[0]),q=80)
if need('p_talipot'): # the whole tree from the same book, plate 3
    c=cv2.imread('com/full/p_palm.jpg'); H,W=c.shape[:2]; c=c[int(.09*H):int(.906*H),int(.568*W):int(.868*W)]; h,w=c.shape[:2]; g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype('f4'); g=(g/cv2.GaussianBlur(cv2.dilate(g,np.ones((25,25))),(0,0),30)).clip(0,1); yy,xx=np.mgrid[0:h,0:w].astype('f4')
    ink=(g<.72).astype('u1'); n,l,q,_=cv2.connectedComponentsWithStats(cv2.dilate(ink,np.ones((3,3),'u1'))); ink[np.isin(l,np.where(q[:,4]<260)[0])]=0 # specks and stains are not leaves
    tx=.475*w; top=np.interp(yy[:,0],[0,.09*h,.42*h,.96*h,h],[.012*w,.03*w,.055*w,.045*w,.10*w])[:,None]; trunk=np.abs(xx-tx)<top; crown=(yy>.09*h)&(yy<.5*h)
    m=cv2.morphologyEx(ink*crown.astype('u1'),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(11,11))); t=cv2.morphologyEx(ink*trunk.astype('u1'),cv2.MORPH_CLOSE,np.ones((9,71),'u1')); m=np.maximum(m,t); m[int(.925*h):]=0
    n,l,q,_=cv2.connectedComponentsWithStats(1-m)
    for k in range(1,n):
        if q[k,4]<900: m[l==k]=1
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(5,5))); n,l,q,_=cv2.connectedComponentsWithStats(m); m=(l==1+q[1:,4].argmax()).astype('f4')
    wash=np.where((t>0)[...,None],np.array((150,206,226),'f4'),np.array((104,190,116),'f4')).astype('f4'); wash=cv2.GaussianBlur(wash,(0,0),2); k=np.clip((.93-g)/.38,0,1)[...,None]; e=wash*(1-k)+np.array((42,52,16))*k
    save('p_talipot',rim(e,cv2.GaussianBlur(m,(0,0),1.2),r=3),h=1250,q=78)
