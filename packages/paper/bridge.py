"""the old Pamban bridge, drawn beam by beam: short spans on stone piers, and the lifting span in the middle. No photograph in it. bridge.py -> out/pamban.webp"""
import cv2,numpy as np,os,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import rim,grain
W,H,A=2800,1000,2 # A: drawn twice as big, then made smaller
DECK,GAP,C=560,200,1400; INK=(58,30,22); im=np.zeros((H*A,W*A,3),'u1'); m=np.zeros((H*A,W*A),'u1'); rng=np.random.default_rng(4)
STEEL,SHADE,DIM=(176,206,220),(138,156,150),(120,124,104); P=lambda *p: tuple(int(round(v*A)) for v in p)
def poly(pts,fill,edge=2.2):
    q=np.array([P(*p) for p in pts],'i4'); cv2.fillPoly(im,[q],fill,cv2.LINE_AA); cv2.polylines(im,[q],True,INK,max(1,int(edge*.72*A)),cv2.LINE_AA); cv2.fillPoly(m,[q],255); cv2.polylines(m,[q],True,255,int(edge*A))
def beam(a,b,w,fill=STEEL,lace=False):
    """one steel member, lit from the left and above, with its shadow side ruled"""
    a,b=np.array(a,'f8'),np.array(b,'f8'); d=(b-a)/np.hypot(*(b-a)); n=np.array((-d[1],d[0])); n=n if n[1]+n[0]*.6>0 else -n; poly([a+n*w/2,b+n*w/2,b-n*w/2,a-n*w/2],fill)
    L=np.hypot(*(b-a))
    if lace: # a laced member: zigzag flats between two angles
        k=max(2,int(L/(w*.95)))
        for i in range(k): p=a+d*L*i/k+n*w*.32*(1 if i%2 else -1); r=a+d*L*(i+1)/k+n*w*.32*(-1 if i%2 else 1); cv2.line(im,P(*p),P(*r),INK,int(1.5*A),cv2.LINE_AA)
        for s in (-1,1): cv2.line(im,P(*(a+n*w*.34*s)),P(*(b+n*w*.34*s)),INK,int(1.1*A),cv2.LINE_AA)
    else:
        for s,t in ((.14,1.1),(.27,1.5),(.38,1.9)): cv2.line(im,P(*(a+n*w*s)),P(*(b+n*w*s)),INK,int(t*A),cv2.LINE_AA)
def rivets(p,r=11):
    x,y=p; poly([(x-r*1.5,y-r),(x+r*1.5,y-r),(x+r*1.9,y),(x+r*1.5,y+r),(x-r*1.5,y+r),(x-r*1.9,y)],STEEL,2)
    for i in (-1,0,1):
        for j in (-.45,.45): cv2.circle(im,P(x+i*r*.9,y+j*r),int(1.6*A),INK,-1,cv2.LINE_AA)
def pier(x,w0,w1,top):
    """dressed stone, course by course, darker on the right"""
    y=top; c=0
    while y<H:
        h=30; t=(y-top)/(H-top); a=w0+(w1-w0)*t; b=w0+(w1-w0)*(t+h/(H-top)); poly([(x-a,y),(x+a,y),(x+b,y+h),(x-b,y+h)],(150,190,222) if c%2 else (164,204,232),1.8); n=3; o=(c%2)*.5
        for i in range(n+1):
            u=-1+2*(i+o)/n
            if -.98<u<.98: cv2.line(im,P(x+a*u,y),P(x+b*u,y+h),INK,int(1.8*A),cv2.LINE_AA)
        for i in range(9): # the shade side
            u=.12+.88*i/9; ln=.35+.65*u+rng.uniform(-.1,.1); cv2.line(im,P(x+a*u,y+2),P(x+b*u,y+h*min(1,ln)),INK,int((.7+1.5*u)*A),cv2.LINE_AA)
        y+=h; c+=1
    poly([(x-w0-12,top-16),(x+w0+12,top-16),(x+w0+12,top+4),(x-w0-12,top+4)],(190,222,240))
arm=300; L0,R0=C-arm,C+arm
for x in list(np.arange(L0-GAP,-GAP,-GAP))+list(np.arange(R0+GAP,W+GAP,GAP)): pier(x,30,40,DECK+64)
for x in (L0,R0): pier(x,58,76,DECK+64)
def deck(x0,x1):
    poly([(x0,DECK+14),(x1,DECK+14),(x1,DECK+48),(x0,DECK+48)],SHADE); [cv2.line(im,P(x,DECK+14),P(x,DECK+48),INK,int(1.6*A),cv2.LINE_AA) for x in np.arange(x0+22,x1,25)]
    for i in range(5): cv2.line(im,P(x0,DECK+33+i*3.2),P(x1,DECK+33+i*3.2),INK,int((.8+i*.25)*A),cv2.LINE_AA)
    for x in np.arange(x0+6,x1-4,17): poly([(x,DECK+4),(x+9,DECK+4),(x+9,DECK+14),(x,DECK+14)],(96,140,190),1.3) # sleepers
    poly([(x0,DECK-3),(x1,DECK-3),(x1,DECK+4),(x0,DECK+4)],STEEL,1.6)
for x in np.arange(L0-GAP*6,L0-1,GAP): deck(x+4,x+GAP-4)
for x in np.arange(R0,W+GAP,GAP): deck(x+4,x+GAP-4)
for x in np.r_[np.arange(L0-70,0,-50),np.arange(R0+70,W,50)]: beam((x,DECK-2),(x,DECK-44),5)
for a,b in ((0,L0-60),(R0+60,W)): beam((a,DECK-44),(b,DECK-44),5); beam((a,DECK-24),(b,DECK-24),3.5)
for s in (-1,1): # the two leaves of the lifting span
    X=lambda t: C+s*(6+(arm+46)*t); top=lambda t: DECK-92-215*t**1.35; N=np.linspace(0,1,6); far=(20,-15)
    for a,b in zip(N,N[1:]): beam((X(a)+far[0],top(a)+far[1]),(X(b)+far[0],top(b)+far[1]),9,DIM); beam((X(b)+far[0],DECK+far[1]),(X(a)+far[0],top(a)+far[1]),6,DIM)
    beam((X(0),DECK+26),(X(1),DECK+26),34)
    for a,b in zip(N,N[1:]): beam((X(b),DECK+6),(X(a),top(a)),13,SHADE)
    for t in N: beam((X(t),DECK+6),(X(t),top(t)),16,STEEL,True)
    for a,b in zip(N,N[1:]): beam((X(a),top(a)),(X(b),top(b)),19)
    for t in N: rivets((X(t),top(t))); rivets((X(t),DECK+8),9)
    x=X(1); beam((x,DECK+6),(x+s*96,DECK-70),20); beam((x,top(1)),(x+s*96,DECK-70),17); poly([(x+s*62,DECK-122),(x+s*132,DECK-122),(x+s*132,DECK-40),(x+s*62,DECK-40)],(108,132,196)); [cv2.line(im,P(x+s*62,DECK-122+i*9),P(x+s*132,DECK-122+i*9),INK,int((.8+i*.22)*A),cv2.LINE_AA) for i in range(1,9)] # its weight
    c=P(x-s*4,DECK+34); cv2.ellipse(im,c,P(62,42),0,0,180,STEEL,-1,cv2.LINE_AA); cv2.ellipse(im,c,P(62,42),0,0,180,INK,int(3*A),cv2.LINE_AA); cv2.ellipse(m,c,P(62,42),0,0,180,255,-1); [cv2.ellipse(im,c,P(62-i*8,42-i*5.4),0,20,160,INK,int(1.6*A),cv2.LINE_AA) for i in range(1,5)] # it rolls back on these
im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA).astype('f4'); m=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype('f4')/255
yy,xx=np.mgrid[0:H,0:W].astype('f4'); dx,dy=[(cv2.GaussianBlur(grain(H,W,24),(0,0),7)-.5)*2 for _ in 'xy']; im,m=[cv2.remap(q,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) for q in (im,m)] # a hand, not a ruler
rust=np.clip((cv2.GaussianBlur(grain(H,W,46),(0,0),9)*.6+cv2.GaussianBlur(grain(H,W,11),(0,0),2)*.4-.5)*5,0,1)*(yy<DECK+60); im=im*(1-rust[...,None]*.55)+np.array((70,112,176),'f4')*(im.mean(2,keepdims=True)/200)*rust[...,None]*.55; ln=np.abs(((yy*.97+xx*.24+(cv2.GaussianBlur(grain(H,W,60),(0,0),14)-.5)*12)/6.5)%1-.5)*2; tone=np.clip(.5-(im.mean(2)/255-.35)*.55+(cv2.GaussianBlur(grain(H,W,90),(0,0),20)-.5)*.6,0,.62); im=im*(1-np.clip((tone-ln)*3.4+.4,0,1)*.5)[...,None]; im=(im*(.9+.16*grain(H,W,40)[...,None])*(1-.1*np.clip(yy/H,0,1))[...,None]).clip(0,255); top=np.where(m.max(1)>.5)[0][0]-14; o=rim(im[top:],m[top:],r=3); o=o[:H-top+9]; os.makedirs('out',exist_ok=True); cv2.imwrite('out/pamban.webp',o,[64,78]); print('pamban',o.shape,os.path.getsize('out/pamban.webp')//1024,'KB')
