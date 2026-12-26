"""age for a plate that was drawn clean (the temple tower), so it sits next to the ones that began as photographs. Tried on the houseboat and the bridge too: nothing gained there.
Weather lands in patches, darkens the side away from the light, pits the pale stone, and rubs the ink off here and there. sheets.py calls it on the finished sheet."""
import cv2,numpy as np
SET=dict(thanjavur=dict(ink=(62,22,58),pits=1.,side=.34,rub=.5))
def noise(h,w,s,seed):
    k=max(1,int(s/2)); g=cv2.GaussianBlur(np.random.default_rng(seed).normal(size=(h//k+2,w//k+2)).astype('f4'),(0,0),max(.6,s/k)); g=cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); return (g-g.mean())/g.std()
def wear(im,ink,pits=1.,side=.3,rub=.5):
    h,w=im.shape[:2]; o=im[...,:3].astype('f4'); a=im[...,3:]/255.; ink=np.array(ink,'f4'); u=h/1400
    solid=cv2.erode((im[...,3]>250).astype('u1'),np.ones((3,3),'u8'),iterations=max(3,int(7*u))).astype('f4'); solid=cv2.GaussianBlur(solid,(0,0),2)
    L=o.mean(2)/255; tone=cv2.GaussianBlur(L,(0,0),9*u); old=noise(h,w,70*u,1)*.7+noise(h,w,24*u,2)*.5; yy,xx=np.mgrid[0:h,0:w].astype('f4')
    m=a[...,0]>.5; l=np.where(m.any(1),m.argmax(1),0); r=np.where(m.any(1),w-1-m[:,::-1].argmax(1),w-1); l,r=(cv2.GaussianBlur(v.astype('f4').reshape(-1,1),(1,0),1,sigmaY=30*u)[:,0] for v in (l,r)); t=np.clip((xx-l[:,None])/np.maximum(r-l,1)[:,None],0,1)
    shade=np.clip(side*np.clip((t-.5)*2.4,0,1)+.13*np.clip(old,-.4,1.6),0,.6)            # light comes from the left, as on the photographs
    f=np.abs(((yy*.62+xx)/(5.2*max(u,.7))+noise(h,w,40*u,5)*.12)%1-.5)*2; hatch=np.clip((shade*1.25-f)*3.2+.5,0,1)*(shade>.03)      # a second burin, slanting, where it is dark
    pit=np.clip((noise(h,w,1.5*max(u,.7),3)*pits-2.05+.62*old)*2.2,0,1)*(L>.42)
    k=np.maximum(hatch*.62*(L>.3),pit*.9)*solid; o=o*(1-k[...,None])+ink*k[...,None]
    worn=np.clip((noise(h,w,2.2*max(u,.7),4)-2.3-.55*old)*2,0,1)*rub*(L<.36)*solid; warm=np.minimum(255,cv2.GaussianBlur(o,(0,0),14*u)*1.35+18); o=o*(1-worn[...,None])+warm*worn[...,None]
    o*=(1+.05*np.clip(-old,-1.4,1.4)*solid)[...,None]; return np.dstack([o.clip(0,255),im[...,3]]).astype('u1')
