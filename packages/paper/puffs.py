"""where the puffs of every cloud sit. Reads the edge of each cloud from apps/web/assets/sheets/sky_*.webp and fills it with circles, big ones inside, small ones along the crest -> apps/web/js/clouds.js. film.js draws each one"""
import cv2,numpy as np,pathlib,json
R=pathlib.Path(__file__).resolve().parents[2]/'apps/web'; out={}
for f in sorted((R/'assets/sheets').glob('sky_*.webp')):
    im=cv2.imread(str(f),0); H=im.shape[0]//3; e=im[H:2*H]; P=[]; pad=130; m=cv2.copyMakeBorder((e>127).astype('u1'),pad,pad,pad,pad,cv2.BORDER_REPLICATE); rs=np.random.default_rng(3); full=cv2.distanceTransform(m,cv2.DIST_L2,5); yy,xx=np.mgrid[0:m.shape[0],0:m.shape[1]].astype('f4'); free=full.copy()
    for cap,low,lap in ((104,60,.62),(58,30,.6),(29,15,.66)):
        if cap<100: free=np.where(full<cap*2.6,full,0.); 
        if cap<100:
            for x,y,r in P: free=np.minimum(free,np.hypot(xx-x,yy-y)-r*(.52 if r>cap*1.4 else .3))
        for _ in range(400):
            c=np.minimum(free,cap*rs.uniform(.8,1)); y,x=np.unravel_index((c+rs.random(c.shape)*2).argmax(),c.shape); r=float(c[y,x])
            if r<low: break
            P.append((float(x),float(y),r)); free=np.minimum(free,np.hypot(xx-x,yy-y)-r*(1-lap)-r*.35)
    P=[(x-pad,y-pad,r) for x,y,r in P if -r<x-pad<1200+r and -r<y-pad<H+r]; P.sort(key=lambda q:q[1]+q[2]*.35); out[f.stem]=[round(v) for q in P for v in q]; print(f.stem,len(P))
(R/'js/clouds.js').write_text('// written by packages/paper/puffs.py: every puff of every cloud, back to front, as x, y and radius on a sky 1200 by 675\nexport const PUFFS = '+json.dumps(out,separators=(',',':')).replace('],','],\n  ')+';\n')
