# matte.py name x0 y0 x1 y1 : what is the subject? -> cut/<name>-m.png (mask in the crop), cut/<name>-c.png
import sys,cv2,numpy as np,onnxruntime as ort,pathlib
o=ort.SessionOptions(); o.intra_op_num_threads=3; o.enable_cpu_mem_arena=False
s=ort.InferenceSession('depth/bire.onnx',o); n=s.get_inputs()[0].name
for a in sys.argv[1:]:
    k,src,*b=a.split(','); im=cv2.imread(f'com/full/{src}.jpg'); H,W=im.shape[:2]; b=[float(v) for v in b] or [0,0,1,1]; im=im[int(b[1]*H):int(b[3]*H),int(b[0]*W):int(b[2]*W)]
    x=(cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)[:,:,::-1].astype('f4')/255-[.485,.456,.406])/[.229,.224,.225]
    m=s.run(None,{n:x.transpose(2,0,1)[None].astype('f4')})[-1][0,0]; m=1/(1+np.exp(-m)) if m.min()<-.01 or m.max()>1.01 else m
    m=cv2.resize(m,im.shape[1::-1],interpolation=cv2.INTER_CUBIC).clip(0,1); cv2.imwrite(f'cut/{k}-m.png',(m*255).astype('u1')); cv2.imwrite(f'cut/{k}-c.png',im); print(k,im.shape,flush=True)
