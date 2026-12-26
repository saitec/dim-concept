"""skies, hills and jungle, cut out of old paintings (Cleveland Museum of Art, CC0). paint.py [name ...] -> out/<name>.webp
   paintings are read from art/<museum number>.jpg; the list is in THIRD-PARTY.md"""
import cv2,numpy as np,os,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,grain,xdog
want=sys.argv[1:]; need=lambda k: not want or k in want
def art(k,x0=0,y0=0,x1=1,y1=1,W=1800):
    im=cv2.imread(f'art/{k}.jpg'); h,w=im.shape[:2]; im=im[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]; f=W/im.shape[1]; return cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC)
def ink(im,gap=6.,dark=(60,40,20),k=.5,lines=.5,lift=1.,sat=1.3,duo=None,mix=.6):
    """old varnish off, colour up, then the engraver's lines, which follow the paint"""
    H,W=im.shape[:2]; g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4')/255; lo,hi=np.percentile(g,1),np.percentile(g,99); L=np.clip((g-lo)/(hi-lo),0,1)**(1/lift)
    c=im.astype('f4')/255*(L/np.maximum(g,.02))[...,None]; m=c.mean(2,keepdims=True); c=(m+(c-m)*sat).clip(0,1)
    if duo: # [dark, middle, light] rgb, the colours of the city
        d,mi,p=[np.array(x[::-1],'f4') for x in duo]; q=L[...,None]; w=np.where(q<.5,d+(mi-d)*q*2,mi+(p-mi)*(q*2-1)); c=c*(1-mix)+w*mix
    s=cv2.GaussianBlur(L,(0,0),6); yy,xx=np.mgrid[0:H,0:W].astype('f4'); soft=cv2.GaussianBlur(grain(H,W,90),(0,0),12)
    def rule(a): p=(xx*np.sin(a)+yy*np.cos(a)+(s*2.6+soft*3)*gap)/gap; return np.abs((p%1)-.5)*2
    D=1-L; h=np.clip((np.clip(D*.95-.2,0,.6)-rule(.1))*gap*.5+.5,0,1); h=np.maximum(h,np.clip((np.clip(D*1.4-.85,0,.5)-rule(-.9))*gap*.5+.5,0,1)); e=1-xdog(g,1.1)
    a=np.maximum(h*k,e*lines)[...,None]; return ((c*(1-a)+np.array(dark,'f4')/255*a).clip(0,1)*255).astype('u1')
def seam(cost,start,end):
    """the cheapest way from the top to the bottom: along the dark gaps between the leaves. start and end: about where (x)"""
    H,W=cost.shape; t=np.linspace(0,1,H)[:,None]; c=cost+((np.arange(W)[None]-(start+(end-start)*t))/W*2.2)**2; D=c.copy()
    for y in range(1,H): D[y]+=cv2.erode(D[y-1][None],np.ones((1,5)))[0]
    x=int(D[-1].argmin()); P=[x]
    for y in range(H-2,-1,-1): a=max(0,x-2); x=a+int(D[y,a:x+3].argmin()); P.append(x)
    return np.array(P[::-1])
def save(k,im,m=None,q=78,rim=2.6):
    if m is not None: # a hairline of paper, no more
        H,W=m.shape; d=cv2.distanceTransform((m>.5).astype('u1'),cv2.DIST_L2,5); w=np.clip((rim+1.4*(grain(H,W,50)-.4)-d),0,1)[...,None]; im=np.dstack([im*(1-w)+np.array((214,236,244))*w,np.clip(cv2.GaussianBlur(m.astype('f4'),(0,0),.8),0,1)*255]).clip(0,255).astype('u1')
        im=cv2.copyMakeBorder(im,8,0,8,8,cv2.BORDER_CONSTANT,value=(214,236,244,0))
    cv2.imwrite(f'out/{k}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(k,im.shape[1::-1],os.path.getsize(f'out/{k}.webp')//1024,'KB',flush=True)
def crest(land,k=61):
    """the top edge of the land as one clean line"""
    H,W=land.shape; l=cv2.morphologyEx(land.astype('u1'),cv2.MORPH_OPEN,np.ones((25,25),'u1')); y=np.where(l.any(0),l.argmax(0),H-1).astype('f4'); s=cv2.medianBlur(y[None].astype('f4'),5)[0]
    from scipy.ndimage import median_filter as mf
    b=mf(y,k); y=np.where(np.abs(y-b)>7,b,y); taper=lambda v: v+(H-v)*np.clip(1-np.minimum(np.arange(W),W-1-np.arange(W))/(.2*W),0,1)**1.7; fine=np.array([land[max(0,int(v)-14):int(v)+6,x].argmax()+max(0,int(v)-14) if land[max(0,int(v)-14):int(v)+6,x].any() else int(v) for x,v in enumerate(y)],'f4'); return (np.arange(H)[:,None]>=taper(fine)[None]).astype('f4')
SKY=dict( # painting, a part of it that is only sky (x, y, width, height or 0 for 16:9), how much its blue counts, where cloud begins
 delhi=('111470',.4,.012,.59,0,.6,.45),mumbai=('147017',.25,.012,.56,0,.15,.36),hyderabad=('143602',.5,.012,.49,0,.4,.5),train=('143602',.33,.012,.45,0,.4,.42),hampi=('111470',.012,.012,.5,0,.6,.5),thanjavur=('141639',.03,.02,.6,0,.75,.5),kerala=('143602',0,.012,.56,0,.4,.44),kanya=('147017',.02,.012,.5,0,.15,.5))
def billow(m):
    """pile a painter's cloud up again from round puffs, big ones inside and small ones along the rim, each lit from the top left. The place and size of every cloud stay as they were painted"""
    H,W=m.shape; dt=cv2.distanceTransform(np.pad(m,220,mode='edge'),cv2.DIST_L2,5)[220:-220,220:-220]; rs=np.random.RandomState(7); out=np.zeros((H,W),'u1'); form=np.full((H,W),.5,'f4'); P=[]
    for lo,hi,step in ((120,150,.8),(70,95,.75),(38,55,.7),(24,32,.8)):
        ys,xs=np.where((dt>lo*.62)&(dt<lo*2.6)); o=rs.permutation(len(ys)); kept=np.zeros((0,2))
        for i in o[:9000]:
            q=np.array([xs[i],ys[i]],'f4')
            if len(kept)==0 or ((kept-q)**2).sum(1).min()>(lo*step*1.25)**2: kept=np.vstack([kept,q]); P.append((q[0],q[1],rs.uniform(lo,hi)))
    P.sort(key=lambda p:p[1]+p[2]*.55)
    for x,y,r in P: # the lower ones stand in front
        a,b,c,e=max(0,int(y-r)),min(H,int(y+r)+1),max(0,int(x-r)),min(W,int(x+r)+1); yy,xx=np.mgrid[a:b,c:e]; u,v=(xx-x)/r,(yy-y)/r; k=u*u+v*v; z=np.sqrt(np.clip(1-k,0,1)); L=np.clip(.36+.42*(-.45*u-.8*v)+.34*z,0,1); w=np.clip((1-np.sqrt(k))*r/3,0,1); fade=np.clip(1.25-(v+1)*.42,0,1)*w
        form[a:b,c:e]=form[a:b,c:e]*(1-fade)+L*fade; out[a:b,c:e][k<1]=1
    keep=m&(dt>60).astype('u1'); return np.maximum(out,keep),cv2.GaussianBlur(form,(0,0),1.6)
def cloud(im,blue=.5,cut=.42):
    """only the shape of a sky, no colour and no line: film.js prints it, sharp at any size. Three soft grey maps, one under the other: light, edge of the cloud, form"""
    im=cv2.bilateralFilter(cv2.GaussianBlur(im,(0,0),2),9,26,7); lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype('f4'); norm=lambda v:(lambda a,b:np.clip((v-a)/(b-a),0,1))(np.percentile(v,1.5),np.percentile(v,98.5)); blur=lambda v,r:cv2.GaussianBlur(v.astype('f4'),(0,0),r)
    L=norm(lab[...,0]); B=norm(blur(-lab[...,2]-.3*lab[...,1],7)); wide=blur(L,70); D=np.clip(.5+(L-wide)*1.15+(wide-.5)*.55,0,1); q=norm(blur(L*(1-blue)+(1-B)*blue,9))
    for up in (1,0): # a few big clouds, no crumbs and no pinholes
        m=((q>cut) if up else (q<=cut)).astype('u1'); n,l,st,_=cv2.connectedComponentsWithStats(m); s=np.isin(l,1+np.where(st[1:,4]<(46000 if up else 30000))[0]); s=cv2.dilate(s.astype('u1'),np.ones((25,25),'u1'))>0; q=np.where(s,np.minimum(q,cut-.04) if up else np.maximum(q,cut+.04),q).astype('f4')
    D=blur(D,2.2); fine=q+(D-blur(D,14))*.42; m=(fine>cut).astype('u1')
    for up in (1,0): n,l,st,_=cv2.connectedComponentsWithStats(m if up else 1-m); m[np.isin(l,1+np.where(st[1:,4]<16000)[0])]=1-up
    o=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27)); m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_OPEN,o),cv2.MORPH_CLOSE,o) # no slivers: scissors can't cut them
    for up in (1,0): n,l,st,_=cv2.connectedComponentsWithStats(m if up else 1-m); m[np.isin(l,1+np.where(st[1:,4]<16000)[0])]=1-up
    w=np.pad(m,200,mode='edge'); o=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(171,171)); w=cv2.morphologyEx(cv2.morphologyEx(w,cv2.MORPH_OPEN,o),cv2.MORPH_CLOSE,cv2.resize(o,(121,121),interpolation=cv2.INTER_NEAREST)); m,puffs=billow(w[200:-200,200:-200].copy()) # nothing thinner than a cloud
    for up in (1,0): n,l,st,_=cv2.connectedComponentsWithStats(m if up else 1-m); m[np.isin(l,1+np.where(st[1:,4]<90000)[0])]=1-up
    D=.45*D+.55*puffs; d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5); r=np.sort(D[m>0][::17]); D=.35*D+.65*np.interp(D,r,np.linspace(.02,1,len(r))).astype('f4')
    maps=[blur(D,2.4),np.clip(.5+blur(d,2.2)/80,0,1),norm(blur(D,18))]; return (np.vstack([cv2.resize(v.astype('f4'),(1200,675),interpolation=cv2.INTER_AREA) for v in maps])*255).clip(0,255).astype('u1')
for k,(a,x,y,w,tl,bl,cu) in SKY.items():
    if not need('sky_'+k): continue
    h,W0=cv2.imread(f'art/{a}.jpg').shape[:2]; save('sky_'+k,cloud(cv2.resize(art(a,x,y,x+w,y+(tl or w*W0*9/16/h)),(2000,1125),interpolation=cv2.INTER_CUBIC),bl,cu),q=80)
if need('jungle'): # the right of Rousseau's forest, without the tiger
    im=art('126769',.565,.004,.992,.955,1050); H,W=im.shape[:2]; lab=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),1),cv2.COLOR_BGR2LAB).astype('f4'); y=np.mgrid[0:H,0:W][0]/H
    sky=((lab[...,0]>104)&(lab[...,2]<130)&(np.abs(lab[...,1]-122)<7)&(y<.36)).astype('f4'); sky=cv2.morphologyEx(sky,cv2.MORPH_OPEN,np.ones((3,3)))
    m=1-np.clip(cv2.GaussianBlur(sky,(0,0),1.1)*1.6-.3,0,1); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4')/255; P=seam(cv2.GaussianBlur(g,(0,0),2)*1.2+cv2.dilate(np.abs(cv2.Laplacian(cv2.GaussianBlur(g,(0,0),3),5)),np.ones((3,3)))*.0,.34*W,.05*W); m[np.arange(W)[None]<P[:,None]]=0
    n,l,st,_=cv2.connectedComponentsWithStats((m>.5).astype('u1')); m*=(l==1+st[1:,4].argmax()); save('jungle',ink(im,k=.42,lines=.6,lift=1.75,sat=1.45,dark=(44,34,8)),m,q=68)
if need('hills'): # round trees on a hill, from a view of Saint-Cloud
    im=art('148964',.012,.3,.4,.66,1700); H,W=im.shape[:2]; hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); g=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),(0,0),1.5); land=crest(g<92); save('hills',engrave(im,ink=(62,48,16),tint=(120,190,110),sat=1.5,light=2.2,gap=9,lines=.9),land,q=66)
    o=cv2.imread('out/hills.webp',cv2.IMREAD_UNCHANGED); y,x=np.mgrid[0:o.shape[0],0:o.shape[1]]; A=o[...,3]; side=((A>0)&((np.argmax(A>128,0)[None]>.14*o.shape[0]))); in_=cv2.erode(A,np.ones((9,9),'u1')); o[...,3]=np.where(side,in_,A); b=o.shape[0]*(.95+(grain(1,o.shape[1],90)[0]-.5)*.09+(grain(1,o.shape[1],9)[0]-.5)*.012); o[y>b[None]]=0; rim_=(y>b[None]-7)&(o[...,3]>0); o[rim_,:3]=(214,232,240); cv2.imwrite('out/hills.webp',o,[cv2.IMWRITE_WEBP_QUALITY,66]) # the paper edge belongs on the skyline, not down the sides where one hill lies on another
if need('mountain'): # Schroon Mountain, warmed up for Hampi
    im=art('93014',.012,.17,.64,.95,1800); g=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),(0,0),2.5); land=crest(g<88); save('mountain',engrave(im,ink=(50,26,56),tint=(80,130,240),sat=1.6,light=2.4,gap=9,lines=.9),land,q=66)
for n,(a,b,th) in enumerate((('111470',(.12,.04,.42,.33),0),),1): # clouds, lifted off their skies
    if not need(f'puff{n}'): continue
    im=art(a,*b,W=1200); lab=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),2),cv2.COLOR_BGR2LAB).astype('f4'); blue=(128-lab[...,2])+(128-lab[...,1])*(1.4 if not th else .4); sky=np.percentile(blue,92); cl=np.percentile(blue,8); m=np.clip((sky*.62+cl*.38-blue)/(sky-cl)*5,0,1); H,W=m.shape; yy,xx=np.mgrid[0:H,0:W]; ed=np.minimum(np.minimum(xx,W-xx)/W,np.minimum(yy,H-yy)/H); m=m*np.clip(ed*16+(grain(H,W,40)-.5)*.6,0,1) if n==1 else m; q,l,st,_=cv2.connectedComponentsWithStats((m>.4).astype('u1')); m*=cv2.dilate((l==1+st[1:,4].argmax()).astype('u1'),np.ones((9,9),'u1')); m=cv2.GaussianBlur(m,(0,0),1.5)
    im=engrave(cv2.bilateralFilter(cv2.GaussianBlur(im,(0,0),2.2),9,40,9),ink=(128,98,52),tint=(200,222,240),sat=.9,light=1.7,lines=.15,gap=8); y,x=np.where(m>.1); s=slice(y.min(),y.max()+1),slice(x.min(),x.max()+1); im=np.dstack([im[s],m[s]*255]).astype('u1'); cv2.imwrite(f'out/puff{n}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,76]); print('puff',n,im.shape[1::-1],os.path.getsize(f'out/puff{n}.webp')//1024)
