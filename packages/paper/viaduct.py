"""a stone railway viaduct, drawn block by block and printed like the monuments. No photograph in it. viaduct.py -> out/viaduct.webp"""
import cv2,numpy as np,os,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,rim,grain
W,H,DECK,GAP,R,SPRING=2700,1150,70,450,163,470 # deck: top of the wall. GAP: arch to arch. R: half an arch. SPRING: where the round part starts
rng=np.random.default_rng(5); yy,xx=np.mgrid[0:H,0:W].astype('f4'); soft=lambda s,a: (cv2.GaussianBlur(grain(H,W,s),(0,0),s*.3)-.5)*2*a
x,y=xx+soft(26,1.8)+soft(120,5),yy+soft(26,1.5)+soft(160,5) # nothing is quite straight
u=(x%GAP)-GAP/2; n=np.floor(x/GAP).astype(int)
def hole(u,y,r=R): return np.where(y<SPRING,np.hypot(u,y-SPRING)-r,np.abs(u)-r+(y-SPRING)*.028)
front,back=hole(u,y),hole(u+46,y-10); open_=(front<0)&(back<0); inner=(front<0)&~open_
def blocks(a,b,h,w,seed):
    """courses of stone: a tone for every block, and how far each point is from a joint"""
    c=np.floor(b/h).astype(int); q=np.random.default_rng(seed); off=q.random(400)*w; wid=w*(.8+.5*q.random(400)); a=a+off[c%400]; k=np.floor(a/wid[c%400]).astype(int); t=q.random((400,997))[c%400,k%997]
    ja=np.minimum(a%wid[c%400],wid[c%400]-a%wid[c%400]); jb=np.minimum(b%h,h-b%h); return t,np.minimum(ja,jb),(b%h)/h
t,j,v=blocks(x,y,30,64,1); L=.6+.3*(t-.5)+.1*(1-v); L=np.where(j<1.9,.16,L) # the wall
pier=np.abs((x%GAP)-0)<40; pier|=np.abs((x%GAP)-GAP)<40; p=((x+GAP/2)%GAP)-GAP/2; t,j,v=blocks(p+400,y,38,52,2); top=y>DECK+118; P=.78+.22*(t-.5)-.0045*np.clip(p,0,40); P=np.where(j<1.9,.2,P); on=(np.abs(p)<40)&top; L=np.where(on,P,L); L=np.where((p>40)&(p<58)&top,L*.42,L) # pilasters, lit from the left
ang=np.arctan2(y-SPRING,u); ring=(front>=0)&(front<40)&(y<SPRING); k=ang/np.pi*23; t=np.random.default_rng(3).random((99,99))[n%99,np.floor(k).astype(int)%99]; jr=np.minimum(np.abs(k-np.round(k))*R*.137,np.minimum(front,40-front)); L=np.where(ring,np.where(jr<1.7,.14,.8+.26*(t-.5)-front*.002),L); L=np.where((front>=40)&(front<47)&(y<SPRING),.12,L) # the ring of the arch
imp=(np.abs(y-SPRING)<13)&(front>=-0)&(front<62); L=np.where(imp,np.where(np.abs(y-SPRING)>10.5,.12,.86),L)
d=np.clip(back/60,0,1); L=np.where(inner,.10+.16*(np.abs(((ang if False else y)/19%1)-.5)*2>.5)*(1-d)+.1*(1-d),L) # the inside of the arch
for a,b,l in ((DECK,DECK+16,.95),(DECK+92,DECK+118,.9)): s=(y>=a)&(y<b); L=np.where(s,np.where((y-a<2.5)|(b-y<3),.14,np.where(np.abs((x%90)-45)>43.5,.3,l)),L) # coping and string course
L=np.where((y>=DECK+118)&(y<DECK+136)&~on,L*.45,L); c=(y>=DECK+118)&(y<DECK+140)&(np.abs((x%46)-23)<12); L=np.where(c,np.where(np.abs((x%46)-23)>9.5,.12,.82),L) # corbels and their shadow
L*=1-.24*np.clip(cv2.resize(rng.random((7,190)).astype('f4'),(W,H),interpolation=cv2.INTER_CUBIC)-.52,0,1)*np.clip(1.2-(yy-DECK)/600,.3,1)*1.6; L*=1-.16*np.clip(soft(70,1),0,1); L=np.clip(L+soft(4,.035),0,1) # a hundred monsoons
moss=np.clip(soft(48,1.4)*1.3-.78+np.clip((yy-560)/900,0,.5),0,1)*(L>.2)*~inner; col=np.array((150,196,240),'f4')*(1-moss[...,None])+np.array((96,176,140),'f4')*moss[...,None]; im=(col*L[...,None]*1.06).clip(0,255).astype('u1')
m=((y>DECK)&~open_).astype('f4'); m=cv2.GaussianBlur(m,(0,0),1.1); o=rim(engrave(im,ink=(62,34,26),sat=1.6,light=1.35,gap=8,lines=.5,steps=.3),m,r=5); o=o[:15+H]; o=o.clip(0,255).astype('u1'); os.makedirs('out',exist_ok=True); cv2.imwrite('out/viaduct.webp',o,[64,74]); print('viaduct',o.shape,'deck at',1-(DECK+15)/o.shape[0],os.path.getsize('out/viaduct.webp')//1024,'KB')
