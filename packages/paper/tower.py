"""the tower at Thanjavur, drawn again over its own photograph. In the photo it is 340 pixels wide, so its storeys printed as mush.
The outline and the height of every storey are measured off the picture. The little shrines, eaves and pillars on it are drawn, all in one hand. No faces: those we leave to the temple."""
import cv2,numpy as np
STOREYS=(572,662,762,860,962,1064,1168,1276,1384,1498,1622,1764); INK=np.array((70,24,64),'f4')
class Plate:
    def __init__(s,h,w,f): s.f=f; s.tone=np.full((h,w),.2,'f4'); s.ink=np.zeros((h,w),'f4')
    def p(s,q): return np.int32(np.round(s.f(np.asarray(q,'f4'))*8))
    def w(s,t): return max(1,int(round(t*s.k)))
    def fill(s,q,tone,line=3.,close=True):
        q=s.p(q); cv2.fillPoly(s.tone,[q],tone,cv2.LINE_AA,3); cv2.fillPoly(s.ink,[q],0,cv2.LINE_8,3)
        if line: cv2.polylines(s.ink,[q],close,1,s.w(line),cv2.LINE_AA,3)
    def line(s,q,t=2.): cv2.polylines(s.ink,[s.p(q)],False,1,s.w(t),cv2.LINE_AA,3)
    def box(s,x0,y0,x1,y1,tone,line=2.6): s.fill(((x0,y0),(x1,y0),(x1,y1),(x0,y1)),tone,line)
def arc(cx,cy,rx,ry,a=0,b=360,n=40): t=np.radians(np.linspace(a,b,n)); return np.stack([cx+rx*np.cos(t),cy-ry*np.sin(t)],1)
def shoe(cx,cy,r): return np.vstack([arc(cx,cy,r,r,-42,222,34)]) # the horseshoe every Chola window has
def shrine(P,cx,y,w,h,long):
    """a small shrine on a ledge: feet, a pillared body, an eave, a roof and its pots"""
    a=w/2; P.box(cx-a*.98,y-h*.1,cx+a*.98,y,.1,2.2); P.box(cx-a*.74,y-h*.42,cx+a*.74,y-h*.1,.62,2.2)
    n=4 if long else 3
    for i in range(n): x=cx+a*.66*(2*i/(n-1)-1); P.box(x-a*.075,y-h*.42,x+a*.075,y-h*.1,.02,1.4)
    P.fill(((cx-a*1.04,y-h*.4),(cx-a*.9,y-h*.52),(cx+a*.9,y-h*.52),(cx+a*1.04,y-h*.4)),.06,2.4)
    if long: top=np.vstack([arc(cx-a*.66,y-h*.52,a*.3,h*.36,180,90,12),arc(cx+a*.66,y-h*.52,a*.3,h*.36,90,0,12)])
    else: top=np.vstack([[(cx-a*.7,y-h*.52)],arc(cx,y-h*.6,a*.84,h*.3,196,-16,26),[(cx+a*.7,y-h*.52)]])
    P.fill(top,.16,2.8); s=top.copy(); s[:,0]=np.maximum(s[:,0],cx+a*.34); P.tone_only(s,.5)
    r=min(a*.34,h*.155); P.fill(shoe(cx,y-h*.66,r),.02,2.2); P.fill(shoe(cx,y-h*.66,r*.48),.95,0)
    for x in ((-.42,0,.42) if long else (0,)): X=cx+a*x; P.fill(arc(X,y-h*.93,h*.035,h*.045,0,360,10),.05,1.6)
def tone_only(P,q,t): m=np.zeros_like(P.tone); cv2.fillPoly(m,[P.p(q)],1,cv2.LINE_AA,3); P.tone=np.maximum(P.tone,m*t)
Plate.tone_only=tone_only
def draw(im,mask,at,scale):
    """im: the engraved plate, mask: its outline, at/scale: where the measured picture sits on it"""
    z=2; h,w=im.shape[:2]; P=Plate(h*z,w*z,lambda q:(q/3.3333+(240,20)-at)*scale*z); P.k=scale*z/3.3333
    c=lambda y:648-(y-572)*.008; half=lambda y:np.interp(y,(572,662,962,1276,1622,1764),(208,234,338,432,540,566))
    for i,(a,b) in enumerate(zip(STOREYS[:-1],STOREYS[1:])):
        p=b-a; H=half(b); x=c(b); far=700
        P.box(x-far,a-4,x+far,b,.82,0) # shade behind the row
        e=a+p*.60; n=(3,3,3,4,4,4,5,5,5,5,5)[i]; W=2*H/(2*n+1); xs=np.linspace(-1,1,2*n+1)*(H-W*.5)
        for j,q in enumerate(xs):
            if j==n: continue
            shrine(P,x+q,e,W*(.8 if (j%2)==(n%2) else .98),p*.74,(j%2)!=(n%2))
        # the eave: a rounded lip with its row of windows, then steps
        P.box(x-far,e,x+far,e+p*.15,.03,3.4); P.line(((x-far,e+p*.05),(x+far,e+p*.05)),1.4); m=int(H*2/26)
        for q in np.linspace(-1,1,m)*(H-10): P.fill(shoe(x+q,e+p*.098,p*.034),.9,1.)
        P.box(x-far,e+p*.15,x+far,e+p*.21,.55,2.); P.box(x-far,e+p*.21,x+far,b,.74,2.6)
        for q in np.linspace(-1,1,m//2*2+1)*(H-8): P.box(x+q-4.2,e+p*.21,x+q+4.2,b-2,.08,1.5)
        # the middle bay stands proud, all the way up
        bw=60+i*3.2; P.box(x-bw*.98,e-p*.02,x+bw*.98,b,.12,3.2); P.box(x-bw*.5,e+p*.08,x+bw*.5,b,.95,2.4); shrine(P,x,e+p*.02,bw*1.85,p*.86,True)
        for q in (-.74,.74): P.box(x+q*bw-6,e+p*.06,x+q*bw+6,b,.03,1.8)
    # the great arch on the front
    cx,by=640,1768; L=np.array(((455,0),(452,60),(425,120),(388,176),(330,244),(262,322),(176,376),(92,396),(40,420),(0,436)),'f4')
    from scipy.interpolate import splprep,splev
    L=np.stack(splev(np.linspace(0,1,60),splprep(L.T,s=60)[0]),1); O=lambda k:np.vstack([np.c_[cx-L[:,0]*k,by-L[:,1]*k],np.c_[cx+L[::-1,0]*k,by-L[::-1,1]*k]])
    P.fill(O(1.03),.7,0); P.fill(O(1),.05,5); P.fill(O(.955),.5,2.6); P.fill(O(.93),.03,2.6); P.fill(O(.865),.12,3)
    q=O(.897); d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
    for s in np.arange(9,d[-1],19.): P.fill(arc(np.interp(s,d,q[:,0]),np.interp(s,d,q[:,1]),6.6,6.6,0,360,14),.02,1.8)
    P.fill(O(.845),.86,3)
    for r,(y,hw,n) in enumerate(((1766,378,9),(1666,316,7),(1570,232,5),(1484,112,3))): # little pillared rooms, floor by floor
        P.box(cx-hw,y-84,cx+hw,y,.8,0); P.box(cx-hw,y-15,cx+hw,y,.05,2.8); P.line(((cx-hw,y-9),(cx+hw,y-9)),1.4); W=2*hw/n
        for j in range(n):
            shrine(P,cx-hw+W*(j+.5),y-15,W*.92,78,(j%2)==(n//2%2))
    P.box(cx-132,1716,cx+132,1766,.04,3.6); P.box(cx-108,1692,cx+108,1716,.1,3.2) # the big window in the middle, ring in ring
    for r,t,l in ((122,.04,5),(104,.6,2.6),(94,.03,2.8),(68,.1,2.8),(58,.95,2.6)): P.fill(shoe(cx,1612,r),t,l)
    for a in np.arange(-36,217,9.): u=np.radians(a); P.line(((cx+72*np.cos(u),1612-72*np.sin(u)),(cx+90*np.cos(u),1612-90*np.sin(u))),2.6)
    P.fill(np.vstack([[(cx-30,1664)],arc(cx,1616,26,34,180,0,16),[(cx+30,1664)]]),.06,2.6); P.fill(np.vstack([[(cx-14,1664)],arc(cx,1622,12,18,180,0,12),[(cx+14,1664)]]),1.,1.8)
    # the neck and the dome
    dx=650; P.box(dx-300,470,dx+300,574,.84,0); P.box(dx-200,556,dx+200,574,.04,3); P.box(dx-192,540,dx+192,556,.3,2.4)
    for q in (-172,-128,-84,84,128,172): P.box(dx+q-10,470,dx+q+10,540,.05,2.4); P.box(dx+q-15,496,dx+q+15,508,.02,1.8)
    P.box(dx-52,470,dx+52,540,.05,2.8); P.fill(np.vstack([[(dx-24,540)],arc(dx,512,24,24,180,0,16),[(dx+24,540)]]),1.,2.2)
    lip=lambda o:np.c_[np.linspace(-240,240,40),470+o+28*(np.linspace(-1,1,40)**2)]+(dx,0)
    P.fill(np.vstack([[(dx-240,180),(dx+240,180)],lip(0)[::-1]]),.08,0)
    for i in range(-7,8): # ribs run up to the pot
        a=np.radians(i*11.4); t=1-np.linspace(1,0,40)**1.8; r=176*(1-t**2.5)**(1/2.1); P.line(np.c_[dx+r*np.sin(a)/np.sin(np.radians(80)),(470+20*np.sin(a)**2)-t*250],2.2 if i%2 else 3.)
    m=np.linspace(-172,172,30)
    for y0,u in ((448,22),(436,20)): P.line(np.c_[dx+np.linspace(-215,215,30),y0+u*np.linspace(-1,1,30)**2],2.4)
    for s in (-1,1): # the windows seen from the side, like wings
        g=np.array(((166,470),(158,420),(172,370),(196,350),(214,320),(224,500),(206,520))); P.fill(np.c_[dx+s*g[:,0],g[:,1]],.42 if s>0 else .12,3.6)
        for k in (.3,.55,.8): P.line(np.c_[dx+s*(166+48*k+np.array((0,-6,4,14))),(500-k*4,430,380,345+k*4)],2.)
    for r,t,l in ((76,.04,4.4),(62,.62,2.4),(54,.03,2.6),(34,.1,2.4),(26,.96,2.2)): P.fill(shoe(dx,400,r),t,l)
    for a in np.arange(-36,217,14.): u=np.radians(a); P.line(((dx+37*np.cos(u),400-37*np.sin(u)),(dx+51*np.cos(u),400-51*np.sin(u))),2.2)
    P.fill(((dx-13,324),(dx,286),(dx+13,324)),.04,2.8)
    for s in (-1,1):
        P.fill(shoe(dx+s*128,418,26),.04,3); P.fill(shoe(dx+s*128,418,13),.95,1.8)
    q=lip(0); P.fill(np.vstack([q,(q+(0,22))[::-1]]),.03,3.6)
    for k in np.linspace(.04,.96,27): x=dx-240+480*k; P.fill(shoe(x,482+28*(2*k-1)**2,5),.9,1.)
    f=652 # the pot on top
    P.box(f-60,40,f+60,222,.06,0)
    for y0,y1 in ((205,216),(190,200),(136,144),(122,130)): P.box(f-40,y0,f+40,y1,.5,2.6)
    P.line(arc(f,167,30,9,180,360,20),2.6); P.line(arc(f,160,30,9,180,360,20),2.); P.line(((f-3,112),(f,72)),2.2); P.tone_only(arc(f+22,167,16,24),.5); P.tone_only(((f+4,120),(f+4,60),(f+20,60),(f+20,120)),.5)
    # one light, from the left: the plate rules thicker where it is dark
    yy,xx=np.mgrid[0:h*z,0:w*z].astype('f4'); u=(xx/z/w-.5); rng=np.random.default_rng(3); wob=cv2.resize(cv2.GaussianBlur(rng.normal(size=(h//6+1,w//6+1)).astype('f4'),(0,0),8),(w*z,h*z),interpolation=cv2.INTER_CUBIC); wob/=wob.std()
    tone=np.clip(P.tone+np.clip(u*.75-.02,0,.26)*(P.tone<.6),0,1); g=np.abs(((yy+xx*.05+wob*1.6*z)/(6.*z))%1-.5)*2; soft=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
    rule=soft(.13,-.13,g-np.where(tone<.09,-1,np.minimum((tone-.05)*1.06,.86))); ink=cv2.resize(np.maximum(P.ink,rule),(w,h),interpolation=cv2.INTER_AREA)[...,None]; t2=cv2.resize(tone,(w,h),interpolation=cv2.INTER_AREA)[...,None]
    grain=1+.03*cv2.resize(wob,(w,h))[...,None]; paper=(np.array((146,182,250),'f4')*(1-t2)+np.array((104,96,226),'f4')*t2)*grain; out=paper*(1-ink)+INK*ink
    d=cv2.distanceTransform((mask>.5).astype('u1'),cv2.DIST_L2,5); e=soft(5.5,3.5,d)[...,None]; out=out*(1-e)+INK*e # the outline
    return out.clip(0,255).astype('u1')
