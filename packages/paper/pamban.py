"""the old Pamban Bridge from the side: low girders walking across the sea on stone piers, and in the middle the two steel leaves that lift for boats. Every bar, plate and rivet is drawn -> out/pamban.webp"""
import sys,cv2,numpy as np,os,pathlib,math
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import rim
W,H,C,D=3600,1180,1800,640; yy,xx=np.mgrid[0:H,0:W].astype('f4'); rng=np.random.default_rng(8)
wob=cv2.resize(cv2.GaussianBlur(rng.normal(size=(H//8+1,W//8+1)).astype('f4'),(0,0),9),(W,H),interpolation=cv2.INTER_CUBIC); wob/=wob.std(); X,Y=xx+wob*1.2,yy+wob*1.2
soft=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); A=lambda d,t:soft(t/2+1.1,t/2-1.1,np.abs(d)); K=np.array((52,24,30),'f4')
RED,DEEP,FAR,STONE,DARK=(62,92,232),(48,62,196),(74,52,138),(150,196,226),(62,44,92)
col=np.zeros((H,W,3),'f4'); ink=np.zeros((H,W),'f4'); mask=np.zeros((H,W),'f4')
class S: # one patch of the sheet, so a small bar costs little
    def __init__(s,x0,y0,x1,y1): s.b=np.s_[max(0,int(y0)):max(1,int(y1)),max(0,int(x0)):max(1,int(x1))]; s.x,s.y=X[s.b],Y[s.b]
    def part(s,m,c,edge=5):
        v=m>.5; col[s.b][v]=c; ink[s.b][v]=0; np.maximum(mask[s.b],m,out=mask[s.b]); e=cv2.distanceTransform(np.pad(v,1).astype('u1'),cv2.DIST_L2,5)[1:-1,1:-1]; s.v=v; s.add(soft(edge+2.5,edge,e)); return s
    def add(s,k,v=None): v=s.v if v is None else v; i=ink[s.b]; i[v]=np.maximum(i,k)[v]; return s
    def lines(s,t,gap=8.,a=0.): q=s.y*math.cos(a)+s.x*math.sin(a); return s.add(soft(.14,-.14,np.abs((q/gap)%1-.5)*2-np.clip(t,0,.9)))
    def tint(s,k,c): i=col[s.b]; k=(k*s.v)[...,None]; i[:]=i*(1-k)+np.array(c,'f4')*k; return s
def bar(p,q,w,c=RED,lace=False,rivets=True):
    """a steel bar: lit along the top, shaded along the bottom, riveted or laced"""
    (x0,y0),(x1,y1)=p,q; L=math.hypot(x1-x0,y1-y0); ux,uy=(x1-x0)/L,(y1-y0)/L; nx,ny=(-uy,ux) if (ux>0)==(ux>0) and ux>=0 else (uy,-ux); g=w+6
    s=S(min(x0,x1)-g,min(y0,y1)-g,max(x0,x1)+g,max(y0,y1)+g); t=(s.x-x0)*ux+(s.y-y0)*uy; n=(s.x-x0)*nx+(s.y-y0)*ny
    s.part(((t>-3)&(t<L+3)&(np.abs(n)<w/2)).astype('f4'),c,3.2); far=c is FAR
    if not far: s.tint((n<-w*.2)*1.,(112,150,255))
    if lace and not far:
        z=np.abs(((t/w)%2)-1)*2-1; s.add(A((n/(w*.3)-z)*w*.22,3.4)*(np.abs(n)<w*.34)); s.add(A(np.abs(n)-w*.34,3))
    elif rivets and w>17: s.add((np.hypot(((t/15)%1-.5)*15,np.abs(n)-w*.26)<2.1)*1.)
    s.add(A(n-w*.14,2.6)); s.add(A(n-w*.27,3.6)); s.add((n>w*.36)*1.)
    if far: s.add(A(n+w*.1,3)); s.add(A(n+w*.3,2.4))
    return s
def plate(x,y,r,c=RED): # a gusset, where bars meet
    s=S(x-r-6,y-r-6,x+r+6,y+r+6); d=np.abs(s.x-x)*.8+np.abs(s.y-y)*.8; s.part(((d<r)&(np.abs(s.x-x)<r*.82)&(np.abs(s.y-y)<r*.82)).astype('f4'),c,3); s.add((np.hypot(((s.x-x)/11%1-.5)*11,((s.y-y)/11%1-.5)*11)<2.3)*(d<r-6)*1.); s.lines((s.y-y)/r*.5,6.5)
def pier(x,w,top):
    b=H; s=S(x-w,top-4,x+w,b); f=w/2*(.76+.2*(s.y-top)/(b-top)); s.part((np.abs(s.x-x)<f).astype('f4'),STONE,5); row=np.floor((s.y-top)/34); s.add(A(((s.y-top)%34)-1,3.6)); s.add(A(((s.x-x+row%2*31+900)%62)-31,3.6)); u=(s.x-x)/f
    r=np.sin(row*12.9+np.floor((s.x-x+row%2*31+900)/62)*78.2)*.5; s.tint(np.clip(r,0,1)*.5,(112,160,206)); s.tint(np.clip(-r,0,1)*.6,(190,224,244)); s.lines(np.clip((u-.05)*1.0,0,.75)+np.clip(.55-(s.y-top)/110,0,.6),8.)
    c=S(x-w*.62,top-30,x+w*.62,top+16); c.part((np.abs(c.x-x)<w*.52).astype('f4')*(c.y>top-24)*(c.y<top+12),(176,216,240),4); c.lines(np.clip((c.x-x)/w,0,.6),7.)
def girder(x0,x1): # a plate girder with stiffeners, sleepers and a rail on top
    s=S(x0,D-6,x1,D+74); s.part(((s.y>D)&(s.y<D+66)&(s.x>x0+4)&(s.x<x1-4)).astype('f4'),RED,3.6); s.tint((s.y<D+12)*1.,(112,150,255)); s.add(A(s.y-D-13,3.6)); s.add(A(s.y-D-54,3.6)); n=round((x1-x0)/44); g=(x1-x0)/n; k=((s.x-x0)%g); s.add(A(k-g/2-5,3)*(s.y>D+13)*(s.y<D+54)); s.add(A(k-g/2+5,3)*(s.y>D+13)*(s.y<D+54)); s.lines(np.clip((s.y-D-14)/58,0,.75),6.5); s.add((np.hypot((s.x/13%1-.5)*13,s.y-D-60)<2.1)*1.)
def track(x0,x1):
    s=S(x0,D-24,x1,D+4); s.part((((s.x/27)%1<.56)&(s.y>D-15)&(s.y<D+1)).astype('f4'),DARK,3); s.part(((s.y>D-22)&(s.y<D-13)).astype('f4'),(120,130,150),2.2)
# the approach, pier by pier
SPAN=272; ends=(C-690,C+690)
for sg in (-1,1):
    for k in range(6):
        a=C+sg*(690+k*SPAN); b=a+sg*SPAN; lo,hi=min(a,b),max(a,b)
        bar((lo,D+84),(hi,D+84),12,FAR); girder(lo,hi)
    for k in range(1,6): pier(C+sg*(690+k*SPAN),104,D+92)
track(0,W)
# one lifting leaf, seen twice: the far side first, darker and a little higher
def leaf(sg,dx,dy,far):
    m=lambda x,y:(C+sg*x+dx,y+dy); c=FAR if far else RED; k=.8 if far else 1; heel,tip=560,14
    top=lambda x:D-86-(heel-x)*0-430*((x-tip)/(heel-tip))**1.75; P=np.linspace(tip,heel,8); bot=[m(x,D-8) for x in P]; up=[m(x,top(x)) for x in P]
    for i in range(7): bar(bot[i+1] if i%2 else up[i+1],up[i] if i%2 else bot[i],(17 if i<3 else 24)*k,c,lace=i>2)
    for i in range(8): bar(bot[i],up[i],(18 if i<4 else 27)*k,c,lace=i>3)
    for i in range(7): bar(up[i],up[i+1],27*k,c); bar(bot[i],bot[i+1],27*k,c)
    a,b=m(heel,top(heel)),m(heel+150,top(heel)+26); f=m(heel+330,D-8); g=m(heel+150,D-8) # the tower behind it, and its long back leg
    bar(b,g,30*k,c,lace=not far); bar(b,f,30*k,c,lace=not far); bar(a,b,34*k,c)
    for q0,q1 in ((.0,.36),(.36,.7),(.7,1.)):
        l=lambda t:(a[0],a[1]+(D-8+dy-a[1])*t); r=lambda t:(b[0],b[1]+(D-8+dy-b[1])*t); bar(l(q1),r(q1),18*k,c); bar(l(q0),r(q1),15*k,c); bar(r(q0),l(q1),15*k,c)
    j=lambda t:(b[0]+(f[0]-b[0])*t,b[1]+(f[1]-b[1])*t); 
    for t in (.42,.72): bar((b[0],j(t)[1]),j(t),16*k,c)
    bar(j(.42),(b[0],j(.72)[1]),13*k,c)
    if not far:
        for i in range(8): plate(*bot[i],25); plate(*up[i],25 if i<5 else 30)
        plate(*b,34); plate(*f,26); plate(*g,26)
for sg in (-1,1): leaf(sg,26,-20,True)
for sg in (-1,1): # the weight that balances the leaf, and the rocker it rolls on
    x=C+sg*640; s=S(x-66,196,x+66,330); s.part(((np.abs(s.x-x)<58)&(s.y>204)&(s.y<322)).astype('f4'),DEEP,4); s.add(A(((s.y-204)%30)-1,3.4)); s.lines(np.clip((s.x-x)/90+.35,0,.75),6.5); s.add((np.hypot(((s.x-x)/19%1-.5)*19,((s.y-204)/30%1-.5)*30)<2.5)*1.)
for sg in (-1,1): leaf(sg,0,0,False)
for sg in (-1,1):
    x=C+sg*560; s=S(x-150,D-20,x+150,D+104); d=np.hypot(s.x-x,s.y-(D-180)); s.part(((d<262)&(s.y>D+4)&(np.abs(s.x-x)<140)).astype('f4'),DEEP,4); s.add(A(d-240,4)); s.add(A(((s.x-x+300)%38)-19,3)*(d<238)); s.lines(np.clip((s.y-D)/110,0,.7),6.5)
    w=S(x-230,D+84,x+230,D+104); w.part(((w.y>D+84)&(w.y<D+102)&(np.abs(w.x-x)<170)).astype('f4'),DARK,3)
    for q in (-96,96): pier(x+q,150,D+118)
# a rail to hold along the walkway, on the approaches only
for sg in (-1,1):
    lo,hi=(0,C-900) if sg<0 else (C+900,W); s=S(lo,D-62,hi,D-20); s.part((((np.abs(s.y-D+58)<3.4)|(np.abs(s.y-D+40)<2.6)|(((s.x/45)%1)<.13))&(s.y>D-61)).astype('f4'),DEEP,1.2)
rgb=col*(1-ink[...,None]*.93)+K*ink[...,None]*.93; rgb*=1+wob[...,None]*.02; m=cv2.GaussianBlur(mask,(0,0),.9)
o=rim(rgb.clip(0,255).astype('u1'),m,r=5); q=(o.shape[0]-H)//2; pad=lambda a:np.pad(a,((q,o.shape[0]-H-q),(q,o.shape[1]-W-q)))
d=pad(np.clip((cv2.distanceTransform(cv2.morphologyEx((m>.5).astype('u1'),cv2.MORPH_CLOSE,np.ones((201,201),'u1')),cv2.DIST_L2,5)-7)/5,0,1)); o=o.astype('f4'); o[...,3]=o[...,3]*(1-d)+pad(m)*255*d # paper round the outside, not round every bar
h=(d*pad(m))[...,None]; o[...,:3]=o[...,:3]*(1-h)+np.stack([pad(rgb[...,i]) for i in range(3)],-1)*h
o=o[:, q+30:-q-30].clip(0,255).astype('u1'); r=np.where((o[...,3]>8).any(1))[0]; o=o[r[0]:r[-1]-q]; o=cv2.resize(o,None,fx=.82,fy=.82,interpolation=cv2.INTER_AREA)
cv2.imwrite('out/pamban.webp',o,[cv2.IMWRITE_WEBP_QUALITY,66]); print('pamban',o.shape,os.path.getsize('out/pamban.webp')//1024,'KB')
