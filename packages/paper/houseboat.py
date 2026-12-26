"""a kettuvallam, the stitched houseboat of the Kerala backwaters, drawn from the side: a plank hull sewn with coir and a roof of woven bamboo -> out/houseboat.webp"""
import sys,cv2,numpy as np,os,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import rim
Z=1; W,H=2400,860; yy,xx=np.mgrid[0:H,0:W].astype('f4'); rng=np.random.default_rng(5)
wob=cv2.resize(cv2.GaussianBlur(rng.normal(size=(H//8+1,W//8+1)).astype('f4'),(0,0),7),(W,H),interpolation=cv2.INTER_CUBIC); wob/=wob.std(); X,Y=xx+wob*2,yy+wob*1.8
soft=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); A=lambda d,t:soft(t/2+1.1,t/2-1.1,np.abs(d)); K=np.array((44,26,34),'f4')
col=np.zeros((H,W,3),'f4'); ink=np.zeros((H,W),'f4'); mask=np.zeros((H,W),'f4')
def part(m,c):
    v=m>.5; col[v]=c; ink[v]=0; np.maximum(mask,m,out=mask); e=cv2.distanceTransform(v.astype('u1'),cv2.DIST_L2,5); ink[v]=np.maximum(ink,soft(8,5,e))[v]; return v
def add(v,k): ink[v]=np.maximum(ink,k)[v]
def shade(v,t,gap=9.,slope=.05): add(v,soft(.14,-.14,np.abs(((Y+X*slope)/gap)%1-.5)*2-np.clip(t,0,.9)))
# the open cabin under the roof
v=part(((X>520)&(X<1900)&(Y>392)&(Y<600)).astype('f4'),(60,38,40)); ink[v]=0; shade(v,np.full((H,W),.45),11)
for x in np.arange(560,1890,166):
    for a,b,s in ((14,58,1),(100,144,-1)): # a pair of curtains, tied back
        t=np.clip((Y-410)/150,0,1); w=(b-a)*(1-.45*np.sin(np.pi*np.clip(t*1.05,0,1))); x0=x+a if s>0 else x+b-w; c=part(((X>x0)&(X<x0+w)&(Y>404)&(Y<590)).astype('f4'),(196,226,244) if int(x/166)%2 else (70,84,226)); shade(c,.2+.5*np.abs(((X-x0)/w*3)%1-.5),7,.5)
for x in np.arange(545,1890,166): p=part((np.abs(X-x)<13).astype('f4')*(Y>392)*(Y<600),(84,140,206)); add(p,A(X-x-5,3))
r=part(((X>520)&(X<1900)&(Y>536)&(Y<604)).astype('f4'),(74,128,196)); add(r,A(Y-552,4)); add(r,(np.abs(((X+Y)/34)%1-.5)<.09)*(Y>556)*1.); add(r,(np.abs(((X-Y)/34)%1-.5)<.09)*(Y>556)*1.) # the rail, in a cane lattice
# the roof: three barrels of matting on bamboo ribs
def roof(x0,x1,top,eave,c,sag=0):
    u=(X-(x0+x1)/2)/((x1-x0)/2); hump=np.abs(np.sin(np.pi*(X-x0)/((x1-x0)/max(1,round((x1-x0)/230))))); ridge=eave-(eave-top)*(1-np.clip(np.abs(u),0,1)**5)**.5+(1-hump)*16; lip=eave+10*hump+sag*np.abs(u)**2
    v=part(((np.abs(u)<1)&(Y>ridge)&(Y<lip)).astype('f4'),c); t=(Y-ridge)/(lip-ridge+1e-3); cx,cy=np.floor(X/34),np.floor(Y/26); odd=(cx+cy)%2<1
    add(v,np.where(odd,soft(.34,.16,np.abs((Y/6.5)%1-.5)),soft(.30,.13,np.abs((X/8.5)%1-.5)))*.85); shade(v,(t-.45)*1.25,8)
    lite=v&(t>.12)&(t<.26); ink[lite]*=.35 # where the sun lies along it
    n=max(1,round((x1-x0)/115)); f=np.abs(((X-x0)/((x1-x0)/n)+.5)%1-.5)*(x1-x0)/n; rib=v&(f<9); col[rib]=(70,118,190); ink[rib]=0; add(v,A(f-9,4)); 
    for q in (.36,.7): b=v&(np.abs(t-q)*(lip-ridge)<7); col[b]=(70,118,190); ink[b]=0; add(v,A((t-q)*(lip-ridge)-7,3.4)); add(v,A((t-q)*(lip-ridge)+7,3.4)); add(b,(f<16)*(np.abs((X/5)%1-.5)<.2)*1.)
    fr=part(((np.abs(u)<.992)&(Y>lip-2)&(Y<lip+24-8*np.abs(((X/22)%1)-.5)*2)).astype('f4'),(58,96,170)); add(fr,(np.abs((X/7.3)%1-.5)<.17)*1.)
roof(360,700,300,424,(112,178,232),6); roof(1740,2030,318,430,(112,178,232),6); roof(590,1830,150,398,(130,196,242))
# the hull: sewn planks, tar-dark at the water, both ends swept up
u=(X-1200)/1160; up=np.where(u<0,330,250)*np.clip(np.abs(u),0,1.02)**5.; s=590-up; k=s+215*np.clip(1-np.abs(u)**3.4,0,1)**.8+10; h=part(((np.abs(u)<1)&(Y>s)&(Y<k)).astype('f4'),(62,92,150)); t=(Y-s)/(k-s)
g=h&(Y-s<26); col[g]=(84,170,240); add(h,A(Y-s-26,6)); add(g,A(Y-s-13,3)*(np.abs((X/46)%1-.5)<.38))
for q in (.3,.48,.66,.84): add(h&(t>.16),A((t-q)*(k-s),4.4)); add(h&(t>.16),(np.abs((t-q)*(k-s))<9)*(np.abs(((X+(Y-s)*.35)/26)%1-.5)<.1)*1.) # the stitches
j=np.floor(t*5.55); add(h&(t>.2),A(((X+j*173)%520)-260,4)); shade(h&(t>.16),(t-.25)*1.05,8.5,-.03)
for x,sg in ((58,1),(2342,-1)): # the brass at the tips
    yb=590-np.where(sg>0,330,250)*(np.abs((x-1200)/1160))**5; c=part((np.hypot(X-x,Y-yb-6)<34).astype('f4'),(70,196,250)); add(c,A(np.hypot(X-x,Y-yb-6)-19,4)); shade(c,(X-x+Y-yb)/60,6)
rgb=col*(1-ink[...,None]*.94)+K*ink[...,None]*.94; rgb=rgb*(1+wob[...,None]*.02); m=cv2.GaussianBlur(mask,(0,0),1); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5)))
o=rim(rgb.clip(0,255).astype('u1'),m,r=7); a=o[...,3]; r,c=np.where((a>8).any(1))[0],np.where((a>8).any(0))[0]; o=cv2.copyMakeBorder(o[r[0]:r[-1]+1,c[0]:c[-1]+1],12,12,12,12,cv2.BORDER_CONSTANT,value=(222,240,248,0))
cv2.imwrite('out/houseboat.webp',o,[cv2.IMWRITE_WEBP_QUALITY,70]); print(o.shape,os.path.getsize('out/houseboat.webp')//1024,'KB')
