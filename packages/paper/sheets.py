"""makes every paper sheet. sheets.py [name ...] -> out/<name>.webp"""
import cv2,numpy as np,os,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,rim,grain
from plate import lift
from surround import redraw,stone
O=pathlib.Path('out'); O.mkdir(exist_ok=True); want=sys.argv[1:]
def unstain(c,z): # rain stains on the plaster would print as smears: lift the light where it falls off slowly, leave the drawn lines and the niches alone
    n=int(7*z)*2+1; L=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype('f4'); slow=cv2.GaussianBlur(cv2.morphologyEx(L,cv2.MORPH_CLOSE,np.ones((n,n),'u1')),(0,0),9*z); k=np.clip((slow-52)/40,0,1); g=np.clip(205/np.maximum(slow,1),1,2.1)*k+1-k
    return np.clip(c.astype('f4')*g[...,None],0,255).astype('u1')
def need(k): return not want or k in want
ARCH=np.array([(.4936,.3722),(.55,.403),(.627,.446),(.687,.497),(.7253,.556),(.7468,.622),(.7536,.711),(.7553,.86),(.7553,1.03),(.2300,1.03),(.2318,.86),(.2361,.711),(.2446,.633),(.2661,.567),(.3047,.503),(.3605,.448),(.4335,.405)]) # the front edge of the Charminar's arch, measured on its close-up plate
def arch(im,x0=0.,y0=0.,x1=1.,y1=1.):
    """cut the gate along the front of the arch, not along the far wall, so the next city fills it. x0..y1: where the close-up sits on this sheet, from the top left"""
    from scipy.interpolate import splprep,splev
    H,W=im.shape[:2]; P=[np.stack(splev(np.linspace(0,1,200),splprep(q.T,s=0)[0]),1) for q in (ARCH[:9],np.vstack([ARCH[9:],ARCH[:1]]))]; P=np.vstack(P); P[:,0]=(x0+(x1-x0)*P[:,0])*W; P[:,1]=(y0+(y1-y0)*P[:,1])*H; F=(x1-x0)*W/1165
    m=np.zeros((H,W),'u1'); cv2.fillPoly(m,[np.round(P*16).astype('i4')],1,shift=4); m[-1]=m[-2]; d=cv2.distanceTransform(cv2.copyMakeBorder(m,0,60,0,0,cv2.BORDER_REPLICATE),cv2.DIST_L2,5)[:H]+(cv2.GaussianBlur(grain(H,W,30),(0,0),4)-.5)*2*F
    r=np.clip(d-7*F,0,1)[...,None]; im=im.astype('f4'); im[...,:3]=im[...,:3]*(1-r)+np.array((222,240,248))*r; im[...,3]*=1-np.clip(d-11.5*F,0,1); return im.clip(0,255).astype('u1')
def save(k,im,h=None,q=80):
    a=im[...,3]; y,x=np.where(a>8); im=im[y.min():y.max()+1,x.min():x.max()+1]; im=cv2.copyMakeBorder(im,18,24,18,24,cv2.BORDER_CONSTANT,value=(222,240,248,0))
    if h: f=h/im.shape[0]; im=cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA)
    if k=='hyderabad': im=arch(im,.1698,.6,.8296,.9892)
    w=im.shape[1]
    cv2.imwrite(str(O/f'{k}.webp'),im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(k,im.shape[1::-1],os.path.getsize(O/f'{k}.webp')//1024,'KB',flush=True)
def one(m):
    n,l,st,_=cv2.connectedComponentsWithStats((m>.35).astype('u1')); return m*cv2.dilate((l==1+st[1:,4].argmax()).astype('u1'),np.ones((5,5),'u1'))
def piece(k,H,foot=None,grow=.35,wipe=(),**o):
    c=cv2.imread(f'cut/{k}-c.png'); m=cv2.imread(f'cut/{k}-m.png',0); 
    if k=='mumbai': c[600:650,1911:1921]=c[600:650,1925:1935] # the plaque says George V: the joint in the stone beside it printed as an I
    if foot: m[int(foot*m.shape[0]):]=0
    for a,b,c1,d in wipe: h,w=m.shape; m[int(b*h):int(d*h),int(a*w):int(c1*w)]=0
    y,x=np.where(m>90); b=6; s=slice(max(0,y.min()-b),y.max()+b),slice(max(0,x.min()-b),x.max()+b); c,m=c[s],m[s]; f=H/c.shape[0]; it=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC; c=cv2.resize(c,None,fx=f,fy=f,interpolation=it)
    if f>1.2: c=cv2.bilateralFilter(c,9,22,5)
    m=np.clip((cv2.resize(m,c.shape[1::-1],interpolation=cv2.INTER_CUBIC)/255.-grow)*3.3,0,1); return c,one(m),o
B=dict(  # name: height, straight cut at the foot, inks
 delhi=(1900,.915,dict(ink=(66,28,58),tint=(84,112,238),sat=1.3,light=1.75,lines=.55,hatch=.8)),
 mumbai=(1400,.925,dict(ink=(78,46,18),tint=(84,178,244),sat=1.5,light=1.35,burin=.26)),
 hyderabad=(2100,.9,dict(ink=(92,36,60),tint=(168,190,250),sat=1.7,light=1.4,gap=9,burin=.34)),
 hampi=(1200,.94,dict(ink=(66,42,40),tint=(70,150,250),sat=1.4,light=2.2,lines=.72,hatch=.85,burin=.3)),
 thanjavur=(1900,.568,dict(ink=(70,24,64),tint=(98,110,246),sat=1.5,light=2.75,lines=.6,hatch=.82,burin=.3)),
 boat=(1000,None,dict(ink=(60,40,20),sat=1.6,light=1.7))) # the rickshaw is built in auto.py, the pillar in pillar.py
for k,(H,f,o) in B.items():
    if not need(k): continue
    if k=='thanjavur': # drawn again over the photograph: see tower.py
        import tower,wear; m0=cv2.imread('cut/thanjavur-m.png',0); m0[int(f*m0.shape[0]):]=0; y,x=np.where(m0>90); at=(max(0,x.min()-6),max(0,y.min()-6)); fz=H/(y.max()+6-at[1]); c,m,o=piece(k,H,f,**o); save(k,wear.wear(rim(tower.draw(engrave(c,**o),m,at,fz),m,r=5),**wear.SET[k]),q=74); continue
    c,m,o=piece(k,H,f,**o); save(k,rim(engrave(unstain(c,1) if k=='hyderabad' else c,**o),m,r=6 if H>2000 else 4),q=72 if H>2000 else 80)
# you walk right through two of the gates, so the stone round the gate has a second plate, cut three times finer. Prints where it sits on its sheet
for k,(x0,y0,x1,y1),z,ov in (('hyderabad',(.17,.6,.83,1),2.9,dict(gap=13,burin=.26)),('delhi',(.26,.38,.74,1),1.7,dict(gap=11,lines=.8,hatch=.9))):
    if not need(k+'-near'): continue
    H,f,o=B[k]; c,m,o=piece(k,H,f,**o); r=6 if H>2000 else 4; a=rim(c,m,r=r)[...,3]; y,x=np.where(a>8); W_,H_=x.max()+1-x.min()+42,y.max()+1-y.min()+42; X,Y=x.min()-18-r*3,y.min()-18-r*3 # the sheet's own corner, in pixels of c
    q=[int(v) for v in (X+x0*W_,Y+y0*H_,X+x1*W_,min(c.shape[0],Y+y1*H_))]; c,m=c[q[1]:q[3],q[0]:q[2]],m[q[1]:q[3],q[0]:q[2]]; c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); m=cv2.GaussianBlur(cv2.resize(m,c.shape[1::-1],interpolation=cv2.INTER_CUBIC),(0,0),z*1.6); m=np.clip((m-.5)*3+.5,0,1)
    if k=='hyderabad': c=unstain(c,z)
    for _ in range(6 if k=='hyderabad' else 4): c=cv2.bilateralFilter(c,13 if k=='hyderabad' else 11,30 if k=='hyderabad' else 26,8)
    e=rim(engrave(c,**(o|ov)),m,r=int(r*z)); p=int(r*z)*3; e=e[p:-p,p:-p]; h,w=e.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype('f4'); e[...,3]=(e[...,3]*np.clip(np.minimum(np.minimum(xx,w-1-xx),yy)/90,0,1)).astype('u1')
    e=arch(redraw(e,ARCH)) if k=='hyderabad' else stone(e)
    cv2.imwrite(f'out/{k}-near.webp',e,[64,34]); print(k+'-near',e.shape,os.path.getsize(f'out/{k}-near.webp')//1024,'KB  near:',[round(v,4) for v in ((q[0]-X)/W_,1-(q[3]-Y)/H_,(q[2]-X)/W_,1-(q[1]-Y)/H_)])
if need('road'): # something for the rickshaw to drive on: tar, a painted kerb and a dashed line, drawn here
    H,W=400,3300; yy,xx=np.mgrid[0:H,0:W].astype('f4'); g=lambda s: cv2.GaussianBlur(np.random.default_rng(int(s)).random((H,W)).astype('f4'),(0,0),s); n=lambda s: (lambda q:(q-q.mean())/(q.std()+1e-6))(g(s)); wob=n(26)*1.6
    c=np.empty((H,W,3),'f4'); c[:]=(92,70,66); c+=n(2)[...,None]*4; y=yy+wob; l=np.abs(((y+xx*.02+n(9)*1.2)/7.5)%1-.5)*2; c=np.where(((l>.72+.1*n(14))&(y>62))[...,None],c*.62,c); k=y<44; c=np.where(k[...,None],np.where(((xx+yy*.35)//92%2>0)[...,None],np.float32((44,40,46)),np.float32((206,232,242))),c)
    c=np.where(((y>44)&(y<56))[...,None],np.float32((40,28,34)),c); face=(y>30)&(y<44); c=np.where(face[...,None],c*.72,c); dash=(np.abs(y-150-n(20)*1.2)<9)&(((xx-yy*.5)%300)<170); c=np.where(dash[...,None],np.float32((196,226,238))+n(3)[...,None]*6,c)
    m=((yy>6+n(40)*1.5)).astype('f4'); save('road',rim(c.clip(0,255).astype('u1'),m,r=5),q=80)
if need('rails'): # a rail on sleepers on a bed of stones, so the engine stands on a track and not on a wall
    H,W=78,4000; R=np.random.default_rng(4); c=np.full((H,W,3),(48,34,44),'u1'); m=np.zeros((H,W),'f4'); yy,xx=np.mgrid[0:H,0:W]
    for _ in range(4200): # the stones
        x,y,s=R.integers(0,W),int(R.uniform(48,H+3)),R.uniform(6,11); a=np.sort(R.uniform(0,6.28,6)); q=np.int32(np.c_[x+np.cos(a)*s*1.25,y+np.sin(a)*s*.8]); t=R.uniform(.72,1.1); cv2.fillPoly(c,[q],tuple(min(255.,v*t) for v in (168,206,224)),cv2.LINE_AA); cv2.polylines(c,[q],True,(48,34,44),2,cv2.LINE_AA)
    m[yy>46+4*np.sin(xx/37.)+2*np.sin(xx/11.)]=1
    for x in range(-20,W,96): cv2.rectangle(c,(x,32),(x+58,54),(58,96,168),-1); cv2.rectangle(c,(x,32),(x+58,54),(48,34,44),4); m[30:56,max(0,x-2):x+61]=1
    c[4:34]=(88,66,72); c[4:13]=(214,234,242); c[13:16]=(48,34,44); c[30:34]=(48,34,44); m[3:34]=1
    save('rails',rim(c,m,r=3),q=80)
if need('loco'): # the Nilgiri engine and its first coach, cut off the platform
    c=cv2.imread('cut/loco-c.png'); m=cv2.imread('cut/loco-m.png',0)/255.; H,W=m.shape; m[int(.835*H):]=0; m[:int(.40*H),int(.815*W):]=0; m[:int(.47*H),int(.868*W):int(.885*W)]=0
    yy,xx=np.mgrid[0:H,0:W]; m[(xx>.985*W)&(yy>.46*H)&(yy<.80*H)]=1; was=m.copy(); m=np.clip((cv2.morphologyEx((m*255).astype('u1'),cv2.MORPH_CLOSE,np.ones((25,25),'u1'))/255.-.35)*3.3,0,1).astype('f4')
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(95,95)); low=cv2.morphologyEx((m*255).astype('u1'),cv2.MORPH_CLOSE,k)/255.; m=np.where(yy>.6*H,low,m).astype('f4'); f=cv2.GaussianBlur(np.clip(was*2,0,1).astype('f4'),(0,0),2)[...,None]; c=np.where((yy>.6*H)[...,None],c*f+np.array((44,30,38))*(1-f),c).clip(0,255).astype('u1') # under the engine is one dark shape: the gaps between rods and wheels came out as scraps of white paper
    y,x=np.where(m>.4); c,m=c[y.min():y.max()+1,x.min():],m[y.min():y.max()+1,x.min():]; f=2300/c.shape[1]; c,m=(cv2.resize(q,None,fx=f,fy=f,interpolation=cv2.INTER_AREA) for q in (c,m)); save('loco',rim(engrave(c,ink=(66,30,24),sat=1.3,light=1.9,gap=6,lines=.9),one(m),r=5),q=76)
if need('statue'): # Thiruvalluvar on his rock. The floodlight towers are cut away; the waves cover his feet
    c=cv2.imread('cut/valluvar-c.png'); m=np.clip((cv2.imread('cut/valluvar-m.png',0)/255.-.35)*3.3,0,1).astype('f4'); H,W=m.shape; m[int(.69*H):]=0; m[int(.66*H):,:int(.31*W)]=0; m[int(.66*H):,int(.555*W):]=0; m[:int(.088*H)]=0; m=one(m); y,x=np.where(m>.4); q=slice(y.min(),y.max()+1),slice(x.min(),x.max()+1); c,m=c[q],m[q]; f=1500/c.shape[0]; c,m=(cv2.resize(k,None,fx=f,fy=f,interpolation=cv2.INTER_AREA) for k in (c,m))
    save('statue',rim(engrave(c,ink=(66,24,48),tint=(96,150,246),sat=1.2,light=2.5,gap=7,lines=.8),m,r=4),q=78)
# the pillar of the same hall is carved in pillar.py
if need('ceiling'): # one painted wheel of the ceiling, drawn flat after the photograph (it smeared when it was pulled out of it). x: across the hall, y: along it
    h,w=768,1024; k=3; c=np.full((h*k,w*k,3),(92,48,26),'u1'); ink=(52,20,34); gold,red,teal,cream,rose=(70,176,240),(44,52,176),(150,150,60),(196,228,248),(120,120,226); X,Y=w*k//2,h*k//2; e=5*k; ry=1.0*h/w*1.64/1.3 # a circle in the hall is not a circle on the sheet
    P=lambda r,a:(int(X+r*k*np.cos(a)),int(Y+r*k*ry*np.sin(a))); disc=lambda r,col:(cv2.ellipse(c,(X,Y),(int(r*k),int(r*k*ry)),0,0,360,col,-1,cv2.LINE_AA),cv2.ellipse(c,(X,Y),(int(r*k),int(r*k*ry)),0,0,360,ink,e,cv2.LINE_AA))
    def leaf(r0,r1,a,wd,col): q=np.linspace(0,1,24); r=r0+(r1-r0)*q; s_=wd*np.sin(np.pi*q**.8); n=np.int32([P(u,a+v) for u,v in zip(r,s_)]+[P(u,a-v) for u,v in zip(r[::-1],s_[::-1])]); cv2.fillPoly(c,[n],col,cv2.LINE_AA); cv2.polylines(c,[n],True,ink,e,cv2.LINE_AA)
    for sx in (-1,1): # bands along both sides, and a flower in every corner
        for u0,u1,col in ((.80,1.0,red),(.74,.80,gold),(.68,.74,teal),(.655,.68,cream)): a,b=sorted((int(X+sx*u0*X),int(X+sx*u1*X))); cv2.rectangle(c,(a,-20),(b,h*k+20),col,-1); cv2.rectangle(c,(a,-20),(b,h*k+20),ink,e)
        for q in range(8):
            y=int((q+.5)*h*k/8); x=int(X+sx*.9*X); n=np.int32([(x-.075*X,y),(x,y-h*k/19),(x+.075*X,y),(x,y+h*k/19)]); cv2.fillPoly(c,[n],gold if q%2 else teal,cv2.LINE_AA); cv2.polylines(c,[n],True,ink,e,cv2.LINE_AA); cv2.circle(c,(x,y),9*k,cream,-1,cv2.LINE_AA); cv2.circle(c,(x,y),9*k,ink,e//2,cv2.LINE_AA)
    x0=X-int(.655*X); x1=X+int(.655*X)
    for cx in (x0,x1):
        for cy in (0,h*k):
            for rr,col in ((118,gold),(98,red),(62,cream),(30,teal)): cv2.ellipse(c,(cx,cy),(rr*k,int(rr*k*ry)),0,-90 if cx==x0 else 90,90 if cx==x0 else 270,col,-1,cv2.LINE_AA); cv2.ellipse(c,(cx,cy),(rr*k,int(rr*k*ry)),0,-90 if cx==x0 else 90,90 if cx==x0 else 270,ink,e,cv2.LINE_AA)
    disc(308,gold); disc(290,cream)
    for q in range(24): leaf(236,288,q*np.pi/12,.1,red if q%2 else teal)
    disc(236,red)
    for q in range(16): leaf(120,232,q*np.pi/8+np.pi/16,.17,gold)
    for q in range(16): leaf(118,226,q*np.pi/8,.17,cream)
    for q in range(16): leaf(130,196,q*np.pi/8,.08,rose)
    disc(124,teal)
    for q in range(12): leaf(48,116,q*np.pi/6,.2,cream)
    disc(50,gold); disc(26,red); c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA); cv2.imwrite('out/ceiling.webp',c,[64,80]); print('ceiling',c.shape,os.path.getsize('out/ceiling.webp')//1024)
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
P={k:() for k in 'p_butea p_copal p_hibiscus p_holigarna p_kino p_long p_nutmeg b_blue b_leaf b_owl b_parakeet b_kingfisher b_wood b_flycatcher'.split()}|dict(p_fan=((0,0,.27,1),(0,0,.36,.22),(0,.58,.45,1)),p_butea=((.86,.09,.98,.18),),p_copal=((0,.53,.118,.7),),p_kino=((.875,.03,1,.25),))
for k,w in P.items():
    if not need(k): continue
    o=lift(k,keep=1,bird=k[0]=='b'); H,W=o.shape[:2]
    for a,b,c,d in w: o[int(b*H):int(d*H),int(a*W):int(c*W)]=(222,240,248,0)
    if k=='b_kingfisher': # leave the mud and the pond in the book: scissors follow the branch he sits on
        z=np.zeros((H,W),'u1'); cv2.fillPoly(z,[np.array([(x*W,y*H) for x,y in ((0,0),(1,0),(1,.835),(.9,.83),(.8,.8),(.72,.86),(.66,.8),(.6,.84),(.545,.79),(.5,.7),(.47,.63),(.4,.615),(.33,.6),(.27,.53),(.2,.47),(.1,.485),(0,.46))],'i4')],1); o[...,3]*=z
    n,l,st,_=cv2.connectedComponentsWithStats((o[...,3]>100).astype('u1')); i=1+st[1:,4].argmax(); o[...,3][cv2.dilate((l==i).astype('u1'),np.ones((3,3),'u1'))==0]=0
    if k=='p_fan': # the plate was cut by its page: trim it with scissors along a round line instead
        ys,xs=np.where(o[...,3]>100); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1].copy(); H,W=o.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype('f4'); u,v=X/W,Y/H; wob=.012*np.sin(np.arctan2(v-.4,u-.5)*23)
        kp=((np.abs(u-.5)/(.5+wob))**2.4+(np.abs(v-.44)/(.46+wob))**2.4<1)|((np.abs(u-.62)<.13)&(v>.7)&(v<.975))
        d=cv2.distanceTransform(kp.astype('u1'),cv2.DIST_L2,5); e=(d<9)&(o[...,3]>60); o[e]=(222,240,248,255); o[...,3]=(o[...,3]*np.clip(d/1.5,0,1)).astype('u1')
        g=o[...,:3].astype('f4')/255; L=g.mean(2,keepdims=True); col=np.array([np.median(L[o[:,i,3]>100,i]) if (o[:,i,3]>100).any() else 1 for i in range(W)],'f4'); w_=int(.09*W)|1; even=cv2.medianBlur((col[None]*255).astype('u1'),w_)[0]/255.; k_=np.where((np.arange(W)>.16*W)&(np.arange(W)<.34*W),(even+.02)/(col+.02),1); L=(L*cv2.GaussianBlur(k_[None].astype('f4'),(0,0),2)[0][None,:,None]).clip(0,1).astype('f4'); g=np.repeat(L,3,2); hi=np.clip((L-.84)/.07,0,1); wash=np.array((96,190,120),'f4')/255; o[...,:3]=((g*wash*1.15).clip(0,1)*255*(1-hi)+g*255*hi).astype('u1')
        H,W=o.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype('f4')
        # cut round the tips of the leaves, not along the edge of the page
        cx,cy=.47*W,.57*H; t=np.degrees(np.arctan2(cy-Y,X-cx)); comb=np.abs(((t+2*np.sin(t*.09))/5.2)%1-.5)*2; lim=np.interp(t%360,(0,60,118,150,180,205,235,262,360),(.9,.9,.60,.46,.40,.42,.42,.9,.9))*W-comb*.055*W; cut=np.hypot(X-cx,Y-cy)-lim
        o[...,3][cut>0]=0; o[(cut>-3.5)&(cut<=0)&(o[...,3]>60)]=(222,240,248,255)
    if k!='p_fan': # the same plate and the same ink as the monuments, so a bird and a gateway look cut by one hand
        if k[0]=='p': h=cv2.cvtColor(o[...,:3],cv2.COLOR_BGR2HSV); g=np.clip((62-h[...,1].astype('f4'))/40,0,1)[...,None]*np.clip((235-h[...,2:].astype('f4'))/25,0,1); o[...,:3]=(o[...,:3]*(1-g*(1-np.array((.62,.86,.66))))).astype('u1') # a leaf the old plate left grey gets a green wash
        m=o[...,3:]/255.; o[...,:3]=engrave((o[...,:3]*m+np.array((214,236,246))*(1-m)).astype('u1'),ink=(58,24,40),gap=6.5,sat=1.75 if k[0]=='b' else 1.6,light=3.6 if k=='b_blue' else 2. if k[0]=='b' else 1.8,lines=.85,hatch=.9 if k[0]=='b' else .6,steps=.8)
    save(k,o,h=min(1050 if k[0]=="b" else 960,o.shape[0]),q=62 if k[0]=="b" else 48)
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
