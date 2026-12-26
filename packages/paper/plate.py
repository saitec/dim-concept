import cv2,numpy as np,sys,os; from print import rim,grain
def lift(k,keep=.02,bird=False,H=1300):
    im=cv2.imread(f'com/full/{k}.jpg'); f=1700/max(im.shape[:2]); im=cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC)
    if not bird: c=int(.02*im.shape[0]); im=im[c:-c,c:-c]
    # the bare paper: brightest thing nearby, smoothed. everything that differs from it is drawing
    small=cv2.resize(im,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA); bg=cv2.morphologyEx(small,cv2.MORPH_CLOSE,np.ones((31,31),'u1')); bg=cv2.GaussianBlur(cv2.medianBlur(bg,31),(0,0),12); bg=cv2.resize(bg,im.shape[1::-1],interpolation=cv2.INTER_CUBIC).astype('f4')
    n=(im/np.maximum(bg,1)).clip(0,1.05); lab=cv2.cvtColor((n.clip(0,1)*255).astype('u1'),cv2.COLOR_BGR2LAB).astype('f4'); d=np.sqrt(((255-lab[...,0])*.9)**2+((lab[...,1]-128)*2.2)**2+((lab[...,2]-128)*2.2)**2); d=cv2.GaussianBlur(d,(0,0),1.6)
    m=(d>(30 if bird else 34)).astype('u1'); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(11,11)))
    if bird: m[int(.86*m.shape[0]):]=0
    # holes: a pale patch with some colour in it is leaf, one as bare as the page is a gap between two stems
    inv,lab_,st,_=cv2.connectedComponentsWithStats(1-m); 
    page=np.median(d[lab_==1+st[1:,4].argmax()])+2
    for i in range(1,inv):
        if st[i,4]<(2500 if bird else 3200 if k=='p_fan' else 90) or (not bird and k!='p_fan' and st[i,0]>0 and st[i,1]>0 and st[i,4]<15000 and np.median(d[lab_==i])>page): m[lab_==i]=1
    j=cv2.dilate(m,np.ones((13,13),'u1')); c,l,st,_=cv2.connectedComponentsWithStats(j); top=st[1:,4].max()
    for i in range(1,c):
        if st[i,4]<keep*top or (keep>=1 and st[i,4]<top): m[l==i]=0
    c,l,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,c):
        if st[i,4]<400: m[l==i]=0
    y,x=np.where(m); s=slice(y.min(),y.max()+1),slice(x.min(),x.max()+1); m=m[s]; c=n[s].clip(0,1)
    hsv=cv2.cvtColor((c*255).astype('u1'),cv2.COLOR_BGR2HSV).astype('f4'); hsv[...,1]=(hsv[...,1]*1.35).clip(0,255); hsv[...,2]=255*((hsv[...,2]/255).clip(0,1)**1.12); c=cv2.cvtColor(hsv.clip(0,255).astype('u1'),cv2.COLOR_HSV2BGR)
    o=rim(c,cv2.GaussianBlur(m.astype('f4'),(0,0),1.2),r=3); cv2.imwrite(f'cut/{k}.png',o); return o
if __name__=='__main__':
    t=[]
    for k in sys.argv[1:]:
        if not os.path.exists(f'com/full/{k}.jpg'): continue
        o=lift(k,keep=1,bird=k[0]=='b'); a=o[...,3:]/255.; v=(o[...,:3]*a+np.array([120,125,40])*(1-a)).astype('u1'); f=min(470/v.shape[1],430/v.shape[0]); v=cv2.resize(v,None,fx=f,fy=f,interpolation=3); z=np.full((440,480,3),(120,125,40),'u1'); z[:v.shape[0],:v.shape[1]]=v; cv2.putText(z,k,(5,432),0,.6,(255,255,255)); t.append(z)
    while len(t)%4: t.append(np.zeros((440,480,3),'u1'))
    cv2.imwrite('cut/t2.jpg',np.vstack([np.hstack(t[i:i+4]) for i in range(0,len(t),4)]))
