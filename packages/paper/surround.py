"""the wall round the Charminar's gate, drawn again. You end up so close that the photograph has nothing left to give: its lines turn to lumps.
What is there is plain geometry (a rope, two rosettes, a scalloped line, straight frames), so it is measured on the plate and drawn clean, in the plate's own ink."""
import cv2,numpy as np
from scipy.interpolate import splprep,splev
from scipy.spatial import cKDTree
W0,H0=3141,2410; INK=np.array((92,36,60),'f4'); ROSE=((935,858),(2202,858)); APEX=(1550,897)
def soft(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def redraw(im,arch):
    h,w=im.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype('f4'); X,Y=xx*W0/w,yy*H0/h; rng=np.random.default_rng(4)
    wob=cv2.resize(cv2.GaussianBlur(rng.normal(size=(h//8+1,w//8+1)).astype('f4'),(0,0),9),(w,h),interpolation=cv2.INTER_CUBIC); wob/=wob.std() # a hand, not a ruler
    X2,Y2=X+wob*1.3,Y+wob*1.1; ink=np.zeros((h,w),'f4')
    paper=np.array((172,214,250),'f4')+wob[...,None]*np.array((5,4,2),'f4'); add=lambda m:np.maximum(ink,m,out=ink); line=lambda d,t,a=1.:add(a*soft(t/2+1.1,t/2-1.1,np.abs(d)))
    # the arch: how far out from the opening, and how far along it, each half on its own so the bands meet in a point
    D=np.full((h,w),999.,'f4'); S=np.zeros((h,w),'f4')
    for side,q in ((1,arch[:9]),(-1,np.vstack([arch[9:],arch[:1]])[::-1])):
        c=np.stack(splev(np.linspace(0,1,3000),splprep(q.T,s=0)[0]),1)*(W0,H0); t=c[0]-c[12]; t/=np.hypot(*t); c=np.vstack([c[0]+t*np.arange(260,0,-1)[:,None],c]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
        m=((X-APEX[0])*side>=0)&(Y>600); d,i=cKDTree(c).query(np.stack([X2[m],Y2[m]],1),distance_upper_bound=230); ok=i<len(c); dd=np.full(len(i),999.,'f4'); ss=np.zeros(len(i),'f4'); dd[ok]=d[ok]; ss[ok]=s[i[ok]]; D[m]=dd; S[m]=ss
    lx,rx=lambda y:700-(y-604)*.031,lambda y:2438+(y-604)*.032; L,R=X2-lx(Y),X2-rx(Y); inside=(L>18)&(R<-18)&(Y>620)
    band=inside&(D>78)&(D<114); paper[band]=(128,172,232); paper[inside&(D<30)]=(140,176,240)
    # the scalloped line, and the rosettes on top of it
    f=(X2-APEX[0])/141.; sc=808-54*np.abs(np.sin(np.pi*f)); k=inside&(D>120); line(np.where(k,(Y2-sc)*.8,99),5.5); line(np.where(k,(Y2-sc+13)*.8,99),2.2,.8)
    for cx,cy in ROSE:
        r=np.hypot(X2-cx,Y2-cy)/107; a=np.arctan2(Y2-cy,X2-cx); near=r<1.4; i2=np.zeros_like(ink); on=lambda m:np.maximum(i2,m,out=i2); e=.013
        sh=np.hypot(X2-cx-9,Y2-cy-11)/107; on(soft(1.04,1.02,sh)*(np.abs(((X+Y*.4)/9)%1-.5)<.3)) # its shade on the wall
        i2[r<1]=0; on(soft(e*2,0,np.abs(r-.98)-.022)); b=np.hypot((((a/np.pi*18)%1)-.5)*.155,r-.86)/1.; on(((r>.78)&(r<.95))*soft(.048,.062,b)); on(soft(e*2,0,np.abs(r-.74)-.014)); on(soft(e*2,0,np.abs(r-.66)-.008))
        p=np.abs(((a/np.pi*4)%1)-.5)*2; petal=(r-.36)**2/.2**2+(p*r*.42/ .115)**2; q=np.abs((((a/np.pi*4)+.5)%1)-.5)*2; bud=np.hypot(q*r*.4,r-.5)/.055; dark=(r<.61)*1.; dark*=soft(.8,1.05,petal); dark*=soft(.8,1.1,bud); dark*=1-soft(.13,.11,r); on(dark); on(soft(.03,.015,np.abs(petal-.25))*(r<.6)*.0+soft(.014,.004,p*r*.4)*((r>.28)&(r<.5))); on(soft(.012,.002,np.abs(r-.075)-.004))
        v=soft(1.02,1.0,r); ink[near]=np.maximum(ink*(1-v),i2)[near]
    clean=D<120; ink[clean&inside]=0
    A=lambda d,t,a=1.:line(np.where(inside,D-d,99),t,a)
    A(30,6); A(66,6); A(80,4); A(114,9)
    t=(D-33)/30; ph=(S/25+t*.85+.12*np.sin(t*np.pi))%1; add((inside&(t>0)&(t<1))*soft(.27,.21,np.minimum(ph,1-ph))) # the rope
    g=(S/11.5+(D-78)*.02)%1; add(band*soft(.30,.2,np.abs(g-.5)-.1*soft(114,84,D))*.85); add(band*soft(99,114,D)*soft(.32,.2,np.abs((S/5.75)%1-.5))*.8)
    g=(S/9)%1; add((inside&(D<27))*soft(.2,.1,np.abs(g-.5))*.8)
    for d,t in ((126,3.2),(136,2.4),(147,1.7),(159,1.1)): A(d,t,.85) # and what it throws on the wall
    # frames and mouldings: straight, because they are
    Yt=Y2>598; line(np.where(X2<lx(Y)-3,99,np.where(X2>rx(Y)+3,99,Y2-606)),8); line(np.where((L>14)&(R<-14),Y2-626,99),5)
    for d,t in ((0,8),(19,4.5),(-52,4.5),(-68,3),(-96,13),(-122,4.5),(-140,3)): line(np.where(Yt,L-d,99),t); line(np.where(Yt,R+d,99),t)
    for q in (L+96,-R+96): add(Yt*(q>6)*(q<27)*soft(.3,.18,np.abs((Y2/8.5)%1-.5))*soft(27,6,q)*.9) # the deep groove, ruled
    # the bud on top of the arch
    bx,by=X2-APEX[0],Y2-700; g=np.clip((by+78)/128,0,1); wid=54*np.maximum(np.sin(np.pi*g**1.35),0)**.8*soft(0,.16,g)+.01; body=(np.abs(bx)<wid)&(g>0)&(g<1); neck=(np.abs(bx)<15+np.maximum(0,(Y2-752))*.5)&(Y2>740)&(Y2<800); v=body|neck; ink[v]=0; line(np.where(Y2<775,np.abs(bx)-wid,99),7)
    for o in (.34,.72): line(np.where(body&(by<16),np.abs(bx)-wid*o,99),4)
    line(np.where(body&(by<16),bx,99),2.5); line(np.where(body,by-17,99),6)
    add(body*(by>18)*soft(.32,.2,np.abs((by/8.5)%1-.5))*.9); add((neck&~body)*soft(.34,.22,np.abs((Y2/9)%1-.5)))
    paper[v]=(150,196,244)
    # the ledge above it: a railing of leaves, beads, and stone brackets with a drop on each, deep shade behind them
    t=Y<598; T=94.; U=X2-APEX[0]; ink[t]=0; paper[t]=(172,214,250)
    for y_,w_ in ((300,9),(312,4),(366,7),(376,3),(412,8),(424,4),(452,9),(596,8)): line(np.where(t,Y2-y_,99),w_)
    u=(U/42.)%1-.5; v=(Y2-339)/22.; add(t*(np.abs(v)<1.02)*soft(.92,1.06,np.hypot(u*2.3,v))); add(t*(np.abs(v)<.8)*soft(.05,.02,np.abs(u))*.9)   # leaves
    b=np.hypot(((U/21.)%1-.5)*21,Y2-394); add(t*(np.abs(Y2-394)<14)*soft(7.6,9.2,b)); g=(U/11.)%1; add(t*(Y2>427)*(Y2<449)*soft(.3,.18,np.abs(g-.5)))   # beads, then teeth
    u=((U/T)%1-.5)*T; q=Y2-456; wid=np.interp(q,(0,18,30,52,60,72,86),(46,46,30,17,8,13,.1)); dark=t*(q>0)*(Y2<594); body=(np.abs(u)<wid)&(q<86)&(q>=0); add(dark*(1-body)*(.8+.2*soft(.3,.2,np.abs((Y2/9.)%1-.5))))
    line(np.where(t&(q>4)&(q<90),np.abs(u)-wid+7,99),2.4,.9); line(np.where(t&body&(q<58),np.abs(u),99),2.6); add(t*body*(q<30)*soft(.3,.2,np.abs((np.abs(u)/7.)%1-.5))*(np.abs(u)>12)*.7)
    ledge=soft(296,304,Y)*soft(604,596,Y)*soft(360,470,X)*soft(2780,2670,X)
    m=np.maximum(soft(0,14,X-lx(Y)+158)*soft(0,14,rx(Y)+158-X)*soft(594,602,Y),ledge); m=m[...,None]; o=im.astype('f4'); new=paper*(1-ink[...,None])+INK*ink[...,None]
    o[...,:3]=o[...,:3]*(1-m)+new*m; return o.clip(0,255).astype('u1')

def stone(im,z=1.6):
    """India Gate, close up: courses of sandstone, a ruled arch and a dark way through. The outline is the photograph's, the stones are drawn"""
    im=cv2.resize(im,None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); h,w=im.shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype('f4'); X,Y=xx/z,yy/z; rng=np.random.default_rng(7); K=np.array((66,28,58),'f4')
    wob=cv2.resize(cv2.GaussianBlur(rng.normal(size=(h//8+1,w//8+1)).astype('f4'),(0,0),6),(w,h),interpolation=cv2.INTER_CUBIC); wob/=wob.std(); X=X+wob*.8; Y=Y+wob*.7
    ink=np.zeros((h,w),'f4'); lite=np.zeros((h,w),'f4'); add=lambda m:np.maximum(ink,m,out=ink); A=lambda d,t:soft(t/2+.7,t/2-.7,np.abs(d))
    c=621.; S=X-c; r=np.hypot(S,Y-590); a=np.arctan2(S,590-Y); wall=(r>378)|(Y>590)
    # the courses: every other row starts half a stone along, every stone has its own tone and its own ruling
    C,B=34.,82.; row=np.floor(Y/C); jog=np.sin(row*37.3)*4375.5; jog-=np.floor(jog); u=(X+(row%2)*B/2+jog*B*.4)/B; col=np.floor(u); v=np.sin(row*127.1+col*311.7)*43758.5; v=v-np.floor(v); y=(Y/C-row)*C; x=(u-col)*B
    pn=lambda s,sd:(lambda g:cv2.resize(g/g.std(),(w,h),interpolation=cv2.INTER_CUBIC))(cv2.GaussianBlur(np.random.default_rng(sd).normal(size=(h//2+1,w//2+1)).astype('f4'),(0,0),s)); old,pit,chip=pn(26,1),pn(.8,2),pn(3.4,3) # where it is worn, the pits in it, and the bites out of the edges
    ring=(r>378)&(r<452)&(Y<590); n=np.floor(a/np.pi*30+.5); va=(a/np.pi*30+.5-n); q=np.sin(n*91.7)*4375.5; v=np.where(ring,q-np.floor(q),v)
    paper=np.array((112,150,240),'f4')*(.90+.2*v[...,None]); tone=.10+.20*v
    jo=np.minimum(np.minimum(y,C-y),np.minimum(x,B-x))-np.clip(chip-1.2,0,1.4)*1.7; add(np.where(ring,0,soft(2.1,.9,jo))); lite=np.maximum(lite,np.where(ring,0,A(y-4.,1.6)*.7)); add(wall*soft(0,.5,pit-1.75+.55*old+.5*(v-.5))*.9); paper*=(1+.035*np.clip(old,-1.5,1.5))[...,None]
    e=np.minimum(va,1-va)*np.pi/30*r; add(np.where(ring,A(e,3.6),0)); add(A(np.where(Y<600,r-378,99),7)); add(A(np.where(Y<600,r-452,99),6)); add(A(np.where(Y<600,r-463,99),2.4))
    shade=np.zeros((h,w),'f4')+tone; key=(np.abs(S)<34+(214-Y)*.10)&(Y>96)&(Y<222); ink[key]=0; paper[key]=(124,166,246); add(np.where((Y>94)&(Y<224),A(np.abs(S)-34-(214-Y)*.10,6),0)); add(np.where(np.abs(S)<46,A(Y-222,5),0))
    side=np.abs(S); fr=501.; recess=side<fr # the face steps back between the two buttresses, so the edge throws a shade inwards
    shade+=recess*np.exp(-np.maximum(fr-side,0)/26)*.75*(Y>96)+recess*soft(150,96,Y)*(Y>96)*.6; add(np.where(Y>90,A(side-fr,7),0)); add(np.where(recess,A(Y-95,7),0))
    for t,b,lo,hi in ((604,640,382,999),(968,1052,fr,999),(1574,1592,fr,999),(1770,1796,fr,999)):
        m=(Y>t)&(Y<b)&(side>lo)&(side<hi); ink[m]=0; lite[m]=0; paper[m]=(126,168,248); g=(Y-t)/(b-t); shade=np.where(m,.08+.7*soft(.55,1,g),shade); z2=(side>lo)&(side<hi); add(np.where(z2,np.maximum(A(Y-t,5),A(Y-b,7)),0)); shade+=z2*(Y>b)*np.exp(-np.maximum(Y-b,0)/16)*.8
        if b-t>30: add(np.where(m,A((Y-t)-(b-t)*.36,3),0))
    f=np.abs(((Y+S*.06)/4.4)%1-.5)*2; f2=np.abs(((Y*.55-X)/5.2)%1-.5)*2; add(np.where(wall,soft(.16,-.16,f-shade.clip(0,.94)),0)*.95); add(np.where(wall,soft(.16,-.16,f2-(shade-.36).clip(0,.7)),0)*.9) # one ruling for all of it, thicker where it is dark
    jamb=(side<382)&(Y>640); under=(r<=378)&(Y<=640)|((side<382)&(Y>590)&(Y<=640)); dark=jamb|under
    ink[dark]=1; g=np.where(Y<590,r,590-Y+378); l=np.where(under,A(((g/9.)%1-.5)*9,2.1)*soft(376,300,r)*.8,0); l=np.maximum(l,np.where(under&(Y<590),A((((a/np.pi*24)%1)-.5)*np.pi/24*r,2.6)*.8,0)); l=np.maximum(l,np.where(jamb,A(((Y/C)%1-.5)*C,2.)*.8,0)); l=np.maximum(l,np.where(jamb,A(((Y+S*.5)/7%1-.5)*7,1.4)*soft(382,352,side)*.7,0))
    out=paper*(1-ink[...,None])+K*ink[...,None]; out=out+(np.array((190,215,252),'f4')-out)*(lite*(1-ink)*wall)[...,None]; out=out+(np.array((120,120,200),'f4')-out)*(l*dark)[...,None]
    d=cv2.distanceTransform(np.pad((im[...,3]>128).astype('u1'),1,mode='edge'),cv2.DIST_L2,5)[1:-1,1:-1]/z; hole=(side<470)&(Y>300); k=soft(6,8.5,d); k=np.where(hole,k,1)[...,None]; o=im.astype('f4'); o[...,:3]=o[...,:3]*(1-k)+out*k; return o.clip(0,255).astype('u1')
