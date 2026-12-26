"""the scraps of paper the words sit on: a torn sheet with loose fibres and its own shadow. scrap.py -> out/scrap.webp (cut in nine by css)"""
import cv2,numpy as np
from print import grain
rng=np.random.default_rng(5); N=900; M=44; y,x=np.mgrid[0:N,0:N].astype('f4')
d=np.minimum(np.minimum(x,N-1-x),np.minimum(y,N-1-y))-M; big=(grain(N,N,70)-.5)*16+(grain(N,N,22)-.5)*7; fine=(grain(N,N,5)-.5)*4+(grain(N,N,2)-.5)*2.6
lip=5+9*grain(N,N,46).clip(0,1)**1.5; e=d+big+fine; print_=d+big*1.0+(grain(N,N,9)-.5)*3-lip # where the paper ends, and where its coloured skin ends: between the two is the white, ripped inside
a=np.clip(e+.5,0,1); hair=np.zeros((N,N),'f4')
ys,xs=np.where(np.abs(e)<1); 
for i in rng.choice(len(ys),520,replace=False): # fibres
    p=np.array([xs[i],ys[i]],'f4'); c=p-N/2; ax=np.argmax(np.abs(c)); o=np.zeros(2); o[ax]=np.sign(c[ax]); o=o+rng.normal(0,.55,2); q=p+o*rng.uniform(2,6.5); cv2.line(hair,tuple(int(v*8) for v in p),tuple(int(v*8) for v in q),float(rng.uniform(.3,.75)),1,cv2.LINE_AA,3)
a=np.maximum(a,hair); skin=np.array((221,240,246),'f4'); torn=np.array((246,252,255),'f4'); k=np.clip(print_/1.6+.5,0,1)[...,None]
c=(torn*(.93+.09*grain(N,N,3)[...,None]))*(1-k)+(skin*(.982+.03*grain(N,N,4)[...,None])*(.99+.02*grain(N,N,60)[...,None]))*k; c-=(np.exp(-np.abs(print_)/1.3)*9)[...,None]
sh=cv2.GaussianBlur(np.roll(np.roll(a,7,0),4,1),(0,0),7)*.42+cv2.GaussianBlur(np.roll(a,2,0),(0,0),1.6)*.22; A=a+(1-a)*sh.clip(0,1); rgb=(c*a[...,None]+np.array((30,18,14),'f4')*((1-a)*sh)[...,None])/np.maximum(A,1e-4)[...,None]
cv2.imwrite('out/scrap.webp',np.dstack([rgb,A*255]).clip(0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,82])
