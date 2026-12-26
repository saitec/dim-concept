import cv2,numpy as np
rng=np.random.default_rng(7)
def grain(h,w,s):  # soft blotches, like watercolour on rag paper
    n=rng.random((max(2,h//s),max(2,w//s))).astype('f4'); return cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
def xdog(g,s=1.0,k=1.6,p=18,e=.62,phi=9):
    a=cv2.GaussianBlur(g,(0,0),s); b=cv2.GaussianBlur(g,(0,0),s*k); d=(1+p)*a-p*b; return np.where(d>e,1,1+np.tanh(phi*(d-e)))
def engrave(im,ink=(74,46,22),paper=(214,236,246),gap=7.,sat=1.5,light=1.,tint=None,hatch=1.,lines=1.,span=None,steps=.55,burin=0):
    """a photo as a hand-coloured engraving. im BGR u8 -> BGR u8"""
    H,W=im.shape[:2]; x=im
    for _ in range(3): x=cv2.bilateralFilter(x,9,28,7)
    lab=cv2.cvtColor(x,cv2.COLOR_BGR2LAB).astype('f4'); L=lab[...,0]/255
    lo,hi=span or (np.percentile(L,2),np.percentile(L,98)); L=np.clip((L-lo)/(hi-lo+1e-5),0,1)**(.8/light)
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4')/255; g=np.clip((g-lo)/(hi-lo+1e-5),0,1)**(.8/light)
    e=xdog(cv2.createCLAHE(2.2,(8,8)).apply((g*255).astype('u1')).astype('f4')/255)
    # the wash: few flat tones, strong colour, cream lights
    T=.42+.58*(np.floor(L*5+ .9*(grain(H,W,26)-.5))/5*steps+L*(1-steps)).clip(0,1)
    c=lab.copy(); c[...,0]=T*255; ab=cv2.GaussianBlur(lab[...,1:],(0,0),3); c[...,1:]=128+(ab-128)*sat
    if tint is not None: t=cv2.cvtColor(np.uint8([[tint]]),cv2.COLOR_BGR2LAB)[0,0].astype('f4'); c[...,1:]=c[...,1:]*.45+t[1:]*.55
    wash=cv2.cvtColor(c.clip(0,255).astype('u1'),cv2.COLOR_LAB2BGR).astype('f4')/255; P=np.array(paper,'f4')/255
    wash=wash*(.6*P/P.max()+.4)*(.94+.12*grain(H,W,40)[...,None]); hi=np.clip((L-.8)/.2,0,1)[...,None]; wash=wash*(1-hi*.55)+P*hi*.55
    # the plate: lines that swell in the dark
    yy,xx=np.mgrid[0:H,0:W].astype('f4'); wob=(cv2.GaussianBlur(L,(0,0),5)-.5)*gap*1.3
    def rule(a,f): p=(xx*np.sin(a)+yy*np.cos(a)+wob)/f; return np.abs((p%1)-.5)*2
    D=1-L; h=np.clip((D*1.05-.18-rule(.12,gap))*gap*.5+.0,0,1)*.0+np.clip((np.clip(D*1.0-.12,0,.62)-rule(.12,gap))*gap*.55+.5,0,1)
    h=np.maximum(h,np.clip((np.clip(D*1.5-.82,0,.55)-rule(-.9,gap))*gap*.55+.5,0,1))
    k=np.maximum((1-e)*lines,h*.8*hatch)[...,None]; I=np.array(ink,'f4')/255
    if burin: # where the ink would be one flat black, fine pale lines are scraped out of it
        s=np.clip((cv2.GaussianBlur(k[...,0],(0,0),7)-.86)*9,0,1); q=(yy*.98+xx*.2+(cv2.GaussianBlur(grain(H,W,70),(0,0),16)-.5)*46)/(gap*1.05); q=np.clip((.24-np.abs((q%1)-.5)*2)*gap*.5+.5,0,1)*s; I=I+(P-I)*(burin*q)[...,None]
    return ((wash*(1-k)+I*k).clip(0,1)*255).astype('u1')
def rim(bgr,m,r=4,cream=(222,240,248),foot=None):
    """scissors: a paper edge round the piece, cut a little loosely"""
    p=r*3; bgr=cv2.copyMakeBorder(bgr,p,p,p,p,cv2.BORDER_REPLICATE); m=cv2.copyMakeBorder(m.astype('f4'),p,p,p,p,cv2.BORDER_CONSTANT,value=0)
    if foot: m[p+int(foot):]=0
    H,W=m.shape; d=cv2.distanceTransform((m<.5).astype('u1'),cv2.DIST_L2,5); d=cv2.GaussianBlur(d+ (grain(H,W,60)-.5)*r*.7,(0,0),1.5); a=np.clip(r-d+.5,0,1)
    c=bgr*m[...,None]+np.array(cream)*(1-m[...,None]); return np.dstack([c,a*255]).clip(0,255).astype('u1')
