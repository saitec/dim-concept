"""one pillar of the Rameswaram corridor, carved in Blender after our photograph of the hall: plinth, square blocks with a flower, eight-sided neck, corbels with a bud under each arm.
Lit from the aisle, low, where the lamps are, then printed on the same plate as the monuments. -> out/pillar.webp"""
import bpy,bmesh,cv2,numpy as np,os,sys,math,random,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,rim,grain
W,H=800,1500; rnd=random.Random(3); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; root=os.getcwd()
def paint(name,c): m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.9; return m
STONE,PALE,RED,TEAL,OCHRE,DEEP=(paint(*v) for v in (('stone',(.74,.56,.33)),('pale',(.9,.76,.5)),('red',(.55,.09,.05)),('teal',(.05,.34,.31)),('ochre',(.78,.4,.05)),('deep',(.07,.02,.06))))
def put(b,m,smooth=False):
    me=bpy.data.meshes.new('o'); b.to_mesh(me); b.free(); o=bpy.data.objects.new('o',me); o.data.materials.append(m); S.collection.objects.link(o)
    if smooth: [setattr(p,'use_smooth',True) for p in me.polygons]
    return o
def slab(z0,z1,a,b=None,m=STONE,n=4,bev=.035): # a tier: half width a at the foot, b at the top, n sides
    b=b or a; k=1/math.cos(math.pi/n); q=bmesh.new(); r=[[q.verts.new((h*k*math.cos(math.tau*(i+.5)/n),h*k*math.sin(math.tau*(i+.5)/n),z)) for i in range(n)] for h,z in ((a,z0),(b,z1))]
    q.faces.new(r[0][::-1]); q.faces.new(r[1]); [q.faces.new((r[0][i],r[0][(i+1)%n],r[1][(i+1)%n],r[1][i])) for i in range(n)]
    if bev: bmesh.ops.bevel(q,geom=q.edges[:],offset=bev,segments=2,affect='EDGES')
    return put(q,m)
def ball(c,s,m): q=bmesh.new(); bmesh.ops.create_uvsphere(q,u_segments=20,v_segments=12,radius=1); [setattr(v,'co',(v.co.x*s[0]+c[0],v.co.y*s[1]+c[1],v.co.z*s[2]+c[2])) for v in q.verts]; return put(q,m,True)
def bar(c,s,m,bev=.02):
    q=bmesh.new(); bmesh.ops.create_cube(q,size=1); [setattr(v,'co',(v.co.x*s[0]+c[0],v.co.y*s[1]+c[1],v.co.z*s[2]+c[2])) for v in q.verts]
    if bev: bmesh.ops.bevel(q,geom=q.edges[:],offset=bev,segments=1,affect='EDGES')
    return put(q,m)
def side(k,u,out,z): return (u,-out,z) if k==0 else (-out,-u,z)    # 0: the face to us. 1: the face to the aisle
def size(k,a,d,h): return (a,d,h) if k==0 else (d,a,h)
def flower(k,h,z,r,m,mid=OCHRE,n=10):
    for i in range(n): a=math.tau*i/n; q=bmesh.new(); bmesh.ops.create_uvsphere(q,u_segments=12,v_segments=8,radius=1); [setattr(v,'co',side(k,*(lambda x,y,d:(x*math.cos(a)-y*math.sin(a),h+d,z+x*math.sin(a)+y*math.cos(a)))(v.co.x*r*.3+r*.62,v.co.y*r*.17,v.co.z*.07))) for v in q.verts]; put(q,m,True)
    ball(side(k,0,h,z),size(k,r*.24,.1,r*.24),mid)
def frame(k,h,z0,z1,w,m=PALE,t=.1):
    for u in (-w,w): bar(side(k,u,h,(z0+z1)/2),size(k,t,.12,z1-z0+t),m)
    for z in (z0,z1): bar(side(k,0,h,z),size(k,2*w+t,.12,t),m)
def petals(z,h,n,m,up=1): [ball(side(k,(i-(n-1)/2)*2*h/n,h,z),size(k,h/n*.92,.13,.24*up),m) for k in (0,1) for i in range(n)]
# the foot
slab(0,.75,2.05); slab(.75,1.0,1.93,m=RED); slab(1.0,1.25,2.08,m=PALE); slab(1.25,1.95,1.86); slab(1.95,2.15,2.02,m=PALE); slab(2.15,2.6,1.98,1.5)
for k in (0,1): [bar(side(k,u,1.88,1.6),size(k,.62,.1,.36),m) for u,m in ((-1.2,TEAL),(0,RED),(1.2,TEAL))]
petals(2.36,1.72,9,PALE)
# the shaft: square, eight sides, square, sixteen, square
slab(2.6,5.5,1.36)
for k in (0,1):
    frame(k,1.37,2.85,5.25,1.06); bar(side(k,0,1.36,4.05),size(k,1.7,.03,2.1),RED if k==0 else TEAL,0); frame(k,1.4,3.2,4.9,.7,OCHRE,.07); flower(k,1.44,4.05,.62,PALE)
    for zz in (3.1,5.0): [ball(side(k,u,1.42,zz),size(k,.09,.07,.09),PALE) for u in (-.85,.85)]
slab(5.5,5.7,1.5,m=PALE); slab(5.7,6.9,1.3,n=8); slab(6.15,6.4,1.37,n=8,m=RED); slab(6.9,7.1,1.5,m=PALE); slab(7.1,8.7,1.34)
for k in (0,1): frame(k,1.35,7.3,8.5,1.04); bar(side(k,0,1.34,7.9),size(k,1.9,.03,1.05),TEAL if k==0 else RED,0); flower(k,1.4,7.9,.52,OCHRE,PALE,12)
slab(8.7,8.88,1.48,m=PALE); slab(8.88,9.7,1.28,n=16); slab(9.15,9.38,1.35,n=16,m=OCHRE)
# the head: petals, then arms that reach out for the beam
slab(9.7,9.9,1.45,m=PALE); slab(9.9,10.4,1.38,1.72); petals(10.16,1.6,8,PALE); slab(10.4,10.62,1.86,m=RED); slab(10.62,10.85,1.98,m=PALE); slab(10.85,11.5,1.5)
def arm(k,s): # a corbel: three curls under a flat top, then the bud that hangs from it
    P=[(1.3,10.95)]+[(1.3+c+.42*math.sin(t)-.0,z+.38-.38*math.cos(t)) for c,z in ((.15,10.98),(.75,11.42),(1.4,11.86)) for t in np.linspace(.2,2.0,8)]+[(3.35,12.35),(3.35,12.85),(0,12.85),(0,10.95)]
    q=bmesh.new(); w=.62; R=[[q.verts.new((s*x,y,z) if k else (y,-x,z)) for x,z in P] for y in (-w,w)]; q.faces.new(R[0]); q.faces.new(R[1][::-1]); n=len(P); [q.faces.new((R[0][i],R[1][i],R[1][(i+1)%n],R[0][(i+1)%n])) for i in range(n)]; bmesh.ops.recalc_face_normals(q,faces=q.faces[:]); put(q,STONE)
    e=lambda x,z:(s*x,0,z) if k else (0,-x,z)
    for r,z,m in ((.3,12.2,PALE),(.38,11.95,OCHRE),(.26,11.66,RED),(.12,11.45,OCHRE)): ball(e(3.05,z),(r,r,.17 if r>.2 else .2),m)
    bar((s*2.0,0,12.72) if k else (0,-2.0,12.72),(2.9,1.36,.16) if k else (1.36,2.9,.16),RED)
for s in (-1,1): arm(1,s)
arm(0,1); slab(11.4,12.85,1.42)
for k in (0,): frame(k,1.44,11.6,12.4,.95,PALE,.08)
bar((0,0,13.05),(6.9,6.7,.34),PALE); bar((0,0,13.38),(6.6,6.4,.36),RED); bar((0,0,14.3),(6.9,6.7,1.5),STONE)
for k in (0,1):
    for i in range(13): bar(side(k,(i-6)*.52,3.36+.1*k,13.38),size(k,.3,.14,.24),OCHRE)
    for i in range(5): u=(i-2)*1.3; bar(side(k,u,3.4+.05*k,14.25),size(k,1.06,.1,1.0),(RED,TEAL)[(i+k)%2]); flower(k,3.5+.05*k,14.25,.42,PALE,n=8)
def lamp(at,to,e,c,sz):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.color=c; l.size=sz; o=bpy.data.objects.new('l',l); o.location=at; S.collection.objects.link(o); v=np.array(to)-np.array(at); import mathutils; o.rotation_euler=mathutils.Vector(v).to_track_quat('-Z','Y').to_euler()
lamp((-9,-11,1.5),(0,0,6),2600,(1,.8,.55),1.6); lamp((6,-16,14),(0,0,8),900,(.75,.8,1),6)
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.6,.5,.7,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.22
yaw=math.radians(-24); cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=H/100; cam.shift_x=0; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; L=np.array((0,0,H/200)); D=np.array((math.sin(yaw)*40,-40*math.cos(yaw),0)); X=np.array((math.cos(yaw),math.sin(yaw),0)); co.location=tuple(L+D+X*(-.02)); co.rotation_euler=(math.pi/2,0,yaw)
S.render.engine='CYCLES'; S.cycles.samples=48; S.cycles.use_denoising=True; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.resolution_x,S.render.resolution_y=W,H; S.render.image_settings.color_mode='RGBA'; S.render.filepath=root+'/out/pillar.png'; bpy.ops.render.render(write_still=True)
a=cv2.imread('out/pillar.png',-1); m=np.clip((a[...,3].astype('f4')/255-.4)*3,0,1); c=a[...,:3].astype('f4'); dirt=np.clip((grain(H,W,90)-.55)*1.4,0,.4)[...,None]; c=(c*(1-dirt*.5)).clip(0,255).astype('u1')
o=rim(engrave(c,ink=(70,24,40),sat=1.3,light=1.25,gap=6,lines=.75,hatch=1.1,steps=.6),m,r=5); o=o[:H,:W+40].clip(0,255).astype('u1'); cv2.imwrite('out/pillar.webp',o,[64,74]); print('pillar',o.shape,os.path.getsize('out/pillar.webp')//1024,'KB'); o[o[...,3]<9]=(200,200,200,255); cv2.imwrite('goal/m3/x.jpg',np.hstack([a[...,:3],o[:H,:,:3]]))
