"""real footage -> a flip book the page can turn by scroll. clips.py name  ->  out/clips/<name>.bin, <name>-tall.bin
   file: frame count, then every frame's length (uint32), then the frames (webp)"""
import cv2,numpy as np,subprocess,sys,struct
C=dict( # source, from, to (seconds), frames, crop centre for phones
 birds=('4457022',0,2.6,40,.5), train=('4027449',.2,17,48,.76,.92,36), flock=('4457089',2,14,44,.5), river=('6203545',6.6,13,60,.5,.9,46), bridge=('16591303',13.4,31,60,.5), sunrise=('4731823',0,12.6,52,.5), sea=('3571264',2,12,30,.5,.7,44))
# where in the clip we are at 0, .25 ... of the scroll: the hedge goes by faster
PACE=dict(train=((0,0),(.42,.27),(.6,.52),(1,1)))
for k in sys.argv[1:]:
    v,a,b,n,cx,z,q=(*C[k],1,55)[:7] if len(C[k])==5 else C[k]
    for tall in (0,1):
        W,H=[int(d*z)//2*2 for d in ((660,880) if tall else (1200,676))]; src=f'{v}.mp4'; crop=f"crop=ih*{W}/{H}:ih:(iw-ih*{W}/{H})*{cx}:0," if tall else ''
        raw=subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(b-a),'-i','src/'+src,'-vf',f"{crop}fps={(3 if k in PACE else 1)*n/(b-a):.4f},scale={W}:{H}:flags=area",'-pix_fmt','bgr24','-f','rawvideo','-'],capture_output=True).stdout
        F=np.frombuffer(raw,'u1').reshape(-1,H,W,3); F=F[np.interp(np.linspace(0,1,n),*zip(*PACE[k])).__mul__(len(F)-1).round().astype(int)] if k in PACE else F[:n]; out=[]
        lo,hi=np.percentile(F[::8,::4,::4].mean(-1),(1.,99.))
        for f in F:
            x=cv2.bilateralFilter(cv2.bilateralFilter(f,7,30,6),7,26,6).astype('f4'); x=((x-lo)*(255/(hi-lo))).clip(0,255)
            g=x.mean(-1); d=cv2.GaussianBlur(g,(0,0),1.1)*3.2-cv2.GaussianBlur(g,(0,0),2.2)*2.2; x*=np.clip(1+(d-g)/170,.35,1.12)[...,None]
            h=cv2.cvtColor(x.clip(0,255).astype('u1'),cv2.COLOR_BGR2HSV).astype('f4'); h[...,1]=(h[...,1]*1.35).clip(0,255); x=cv2.cvtColor(h.astype('u1'),cv2.COLOR_HSV2BGR)
            out.append(cv2.imencode('.webp',x,[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes())
        p=f"out/clips/{k}{'-tall' if tall else ''}.bin"; open(p,'wb').write(struct.pack(f'<{len(out)+1}I',len(out),*map(len,out))+b''.join(out)); print(p,len(out),sum(map(len,out))//1024,'KB',flush=True)
