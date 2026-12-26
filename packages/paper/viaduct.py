"""a stone railway viaduct: built in Blender block by block, faced with scanned stone (Poly Haven, CC0), lit from the left, then printed on the same plate as the monuments.
Run from a folder that has ph/castle_wall_slates_{diff,disp}.jpg and ph/large_sandstone_blocks_01_{diff,disp}.jpg -> out/viaduct.webp"""
import bpy,bmesh,cv2,numpy as np,os,sys,math,random,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,rim,grain
W,H,DECK=2700,1150,70; GAP,R,SPRING=4.5,1.63,-4.0; rnd=random.Random(4) # 100 pixels to a unit. z = 0 is the top of the wall
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; root=os.getcwd()
def stone(name,scale,tint,rough=.9):
    m=bpy.data.materials.new(name); m.use_nodes=True; n,l=m.node_tree.nodes,m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    g=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; l.new(g.outputs['Object'],mp.inputs['Vector'])
    def img(k,raw):
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{root}/ph/{name}_{k}.jpg'); t.projection='BOX'; t.projection_blend=.2; l.new(mp.outputs['Vector'],t.inputs['Vector']); 
        if raw: t.image.colorspace_settings.name='Non-Color'
        return t
    d=img('diff',0); x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; l.new(d.outputs['Color'],x.inputs[6]); x.inputs[7].default_value=(*tint,1); l.new(x.outputs[2],b.inputs['Base Color'])
    h=img('disp',1); u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=1; u.inputs['Distance'].default_value=.022; l.new(h.outputs['Color'],u.inputs['Height']); l.new(u.outputs['Normal'],b.inputs['Normal']); return m
WALL,ASH=stone('castle_wall_slates',.36,(1.5,1.32,1.1)),stone('large_sandstone_blocks_01',.4,(2.0,1.72,1.35))
ASHES=[ASH]+[stone('large_sandstone_blocks_01',.4+.07*i,t) for i,t in enumerate(((1.45,1.2,.95),(2.3,1.95,1.5),(1.75,1.35,1.0)))]
def add(me,m,name='o'): o=bpy.data.objects.new(name,me); o.data.materials.append(m); S.collection.objects.link(o); return o
def block(c,s,m=ASH,rot=0,j=.02): # one dressed stone, never quite square
    b=bmesh.new(); bmesh.ops.create_cube(b,size=1)
    for v in b.verts: v.co=(v.co.x*s[0]+rnd.uniform(-j,j),v.co.y*s[1]+rnd.uniform(-j,j),v.co.z*s[2]+rnd.uniform(-j,j))
    bmesh.ops.bevel(b,geom=b.edges[:],offset=.028,segments=1,affect='EDGES'); me=bpy.data.meshes.new('b'); b.to_mesh(me); b.free(); o=add(me,rnd.choice(ASHES)); o.location=c; o.rotation_euler=(0,rot,0); return o
cu=bpy.data.curves.new('wall','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=1.5
def loop(P): s=cu.splines.new('POLY'); s.points.add(len(P)-1); [setattr(s.points[i],'co',(x,z,0,1)) for i,(x,z) in enumerate(P)]; s.use_cyclic_u=True
N=range(-1,8); X0=-2.25+GAP*0; mid=[GAP*(k+.5) for k in N]
P=[(-6,0),(37,0),(37,-13)]
for c in mid[::-1]: P+=[(c+R+.1,-13)]+[(c+R*math.cos(a),SPRING+R*math.sin(a)) for a in np.linspace(0,math.pi,40)]+[(c-R-.1,-13)]
loop(P+[(-6,-13)]); w=bpy.data.objects.new('wall',cu); S.collection.objects.link(w); w.rotation_euler=(math.pi/2,0,0); w.location=(0,1.5,0); MORTAR=bpy.data.materials.new('mortar'); MORTAR.use_nodes=True; MORTAR.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.2,.15,.1,1); cu.materials.append(MORTAR) # the wall itself is only the joints: every face you can see is laid stone by stone, a scan wrapped over it smears
def course(x0,x1,z,h,ok=lambda x,w:True,off=0):
    x=x0-off
    while x<x1:
        s=rnd.uniform(.5,.72); a,b=max(x,x0),min(x+s,x1)
        if b-a>.12 and ok((a+b)/2,(b-a)/2): block(((a+b)/2,.02,z),((b-a)*.96,.12,h*.94),j=.008)
        x+=s
for i in range(2): course(-6,37,-.37-.35*i,.35,off=.3*i)
for c in mid:
    n=23
    for i in range(n): a=math.pi*(i+.5)/n; r=R+.2+rnd.uniform(-.02,.03); block((c+r*math.cos(a),.0,SPRING+r*math.sin(a)),(.44,.34+rnd.uniform(0,.07),(R+.2)*math.pi/n*.95),rot=-a)
    for s in (-1,1): block((c+s*(R+.24),.0,SPRING-.1),(.72,.5,.24))
    for i in range(9): # between the arches: courses that run in behind the ring of the arch
        zz=-1.62-.36*i; course(c-GAP/2+.5,c+GAP/2-.5,zz,.36,lambda x,w,zz=zz:min(math.hypot(x+k*w-c,zz+q*.18-SPRING) for k in (-1,1) for q in (-1,1))>R+.06,off=.28*(i%2))
    q=SPRING-.25
    while q>-13: # the inner face of the pier, seen at a slant
        h=.42
        for i in range(2): d=1.5 if (int(q*10)%2)==0 else (1.0 if i==0 else 2.0); y0=0 if i==0 else (1.5 if (int(q*10)%2)==0 else 1.0); block((c+R,.12+y0+d/2,q-h/2),(.08,d*.965,h*.93),j=.006)
        q-=h
    z=-1.3
    while z>-12: h=rnd.uniform(.36,.46); k=rnd.uniform(-.12,.12); block((c-GAP/2-.24+k/2,-.02,z-h/2),(.47+k,.44,h*.955)); block((c-GAP/2+.24+k/2,-.02,z-h/2),(.47-k,.44,h*.955)); z-=h # the pilaster between two arches
x=-6
while x<37: s=rnd.uniform(.85,1.1); block((x+s/2,.0,-.1),(s*.985,.75,.2)); block((x+s/2,.02,-1.02),(s*.985,.6,.24)); x+=s
STEEL=bpy.data.materials.new('steel'); STEEL.use_nodes=True; STEEL.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.10,.045,.03,1)
def iron(c,s): o=block(c,s,j=0); o.data.materials.clear(); o.data.materials.append(STEEL)
iron((15.5,.0,.115),(43,.1,.075)); iron((15.5,.03,.05),(43,.06,.08)) # one rail, head and web
for i in range(75): iron((-5.8+i*.575,.0,.03),(.2,.24,.06)) # and the chairs it is bolted to
for i in range(94): block((-6+i*.46,-.03,-1.26),(.23,.5,.24))
sun=bpy.data.lights.new('s','SUN'); sun.energy=3.6; sun.angle=.02; o=bpy.data.objects.new('s',sun); o.rotation_euler=(math.radians(50),math.radians(-8),math.radians(-38)); S.collection.objects.link(o)
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.55,.68,.9,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.42
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=W/100*math.cos(math.radians(13)); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; yaw=math.radians(13); L=np.array((GAP*3,0,-(H/2-DECK)/100)); co.location=tuple(L+np.array((math.sin(yaw)*-40,-40*math.cos(yaw),0))); co.rotation_euler=(math.pi/2,0,-yaw)
S.render.engine='CYCLES'; S.cycles.samples=40; S.cycles.use_denoising=True; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; f=1/math.cos(yaw); S.render.resolution_x,S.render.resolution_y=W,int(H*1.0); S.render.resolution_percentage=100; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.render.filepath=root+'/out/viaduct.png'; os.makedirs('out',exist_ok=True); bpy.ops.render.render(write_still=True)
a=cv2.imread('out/viaduct.png',-1); a=a[:H]; m=np.clip((a[...,3].astype('f4')/255-.4)*3,0,1); yy=np.mgrid[0:H,0:W][0]; c=a[...,:3]; moss=np.clip((cv2.GaussianBlur(grain(H,W,48),(0,0),14)-.5)*3-.55+np.clip((yy-560)/1100,0,.4),0,.55)[...,None]; c=cv2.bilateralFilter(c.copy(),7,18,4); c=(c*(1-moss)+c*np.array((.8,.95,.78))*moss).clip(0,255).astype('u1')
s=cv2.medianBlur(c,9)
for _ in range(4): s=cv2.bilateralFilter(s,17,42,9) # every stone is wiped nearly flat first, so the ink follows the joints and the shade more than the bumps in the scan
o=rim(engrave(cv2.addWeighted(s,.68,c,.32,0),ink=(58,30,24),sat=1.6,tint=(120,170,226),light=1.12,gap=6,lines=.72,hatch=1.15,steps=.65),m,r=5); o=o[:15+H].clip(0,255).astype('u1'); cv2.imwrite('out/viaduct.webp',o,[64,62]); print('viaduct',o.shape,os.path.getsize('out/viaduct.webp')//1024,'KB')
