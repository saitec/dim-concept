"""dyes the card's torn scrap, so each city has its own paper. Run from anywhere -> apps/web/assets/scrap-<name>.webp"""
import pathlib,numpy as np
from PIL import Image
A=pathlib.Path(__file__).parents[2]/'apps/web/assets'; s=np.asarray(Image.open(A/'scrap.webp').convert('RGBA')).astype('f4'); base=np.median(s[s[...,3]>250][:,:3],0)
for n,c in dict(rain=(206,222,217),marigold=(244,204,120),sand=(243,221,178)).items():
    o=s.copy(); k=np.clip(s[...,:3]/base,0,1.06); o[...,:3]=np.clip(k*np.array(c),0,255); Image.fromarray(o.astype('u1')).save(A/f'scrap-{n}.webp',quality=82); print(n,(A/f'scrap-{n}.webp').stat().st_size//1024,'KB')
