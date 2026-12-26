"""the autorickshaw: built in Blender to the measure of our photograph (100 pixels of it to a unit), lit from the left like the monuments, printed on the same plate. -> out/auto.webp
x runs to the front, y away from us, z up. The wheels stand on z = 0."""
import bpy,bmesh,cv2,numpy as np,os,sys,math,random,pathlib,mathutils
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from print import engrave,rim,grain
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; root=os.getcwd(); rnd=random.Random(2); HW=2.35
def paint(name,c,r=.7,e=0): m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; return m
GREEN,LEAF,YEL,ORANGE,TYRE,IRON,PALE,GLASS,SEAT,KHAKI,SKIN,HAIR,RED,IN=(paint(*v) for v in (('green',(.03,.33,.17),.45),('leaf',(.06,.48,.27),.5),('yellow',(.95,.66,.06),.8),('orange',(.95,.36,.03),.8),('tyre',(.035,.03,.04),.9),('iron',(.3,.3,.3),.4),('pale',(.85,.8,.68),.6),('glass',(.55,.78,.8),.2),('seat',(.42,.09,.05),.7),('khaki',(.62,.47,.27),.9),('skin',(.47,.23,.115),.6),('hair',(.02,.015,.02),.6),('red',(.7,.05,.03),.4),('inside',(.09,.1,.085),.9)))
def put(b,m,smooth=False,bev=0):
    if bev: bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=2,affect='EDGES')
    bmesh.ops.recalc_face_normals(b,faces=b.faces[:]); me=bpy.data.meshes.new('o'); b.to_mesh(me); b.free(); o=bpy.data.objects.new('o',me); o.data.materials.append(m); S.collection.objects.link(o)
    if smooth: [setattr(p,'use_smooth',True) for p in me.polygons]
    return o
def bar(c,s,m,bev=.05,rot=0):
    q=bmesh.new(); bmesh.ops.create_cube(q,size=1); [setattr(v,'co',(v.co.x*s[0],v.co.y*s[1],v.co.z*s[2])) for v in q.verts]; o=put(q,m,bev=min(bev,min(s)/3)); o.location=c; o.rotation_euler=(0,rot,0); return o
def ball(c,s,m): q=bmesh.new(); bmesh.ops.create_uvsphere(q,u_segments=24,v_segments=14,radius=1); [setattr(v,'co',(v.co.x*s[0]+c[0],v.co.y*s[1]+c[1],v.co.z*s[2]+c[2])) for v in q.verts]; return put(q,m,True)
def cut(P,y0,y1,m,bev=.05,w=lambda x,z:1): # a side view, given thickness. w: how wide it is there
    q=bmesh.new(); R=[[q.verts.new((x,y*w(x,z),z)) for x,z in P] for y in (y0,y1)]; n=len(P); q.faces.new(R[0]); q.faces.new(R[1][::-1]); [q.faces.new((R[0][i],R[1][i],R[1][(i+1)%n],R[0][(i+1)%n])) for i in range(n)]; return put(q,m,bev=bev)
def pipe(P,r,m,close=False):
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3; s=cu.splines.new('POLY'); s.points.add(len(P)-1); [setattr(s.points[i],'co',(*p,1)) for i,p in enumerate(P)]; s.use_cyclic_u=close; cu.materials.append(m); o=bpy.data.objects.new('p',cu); S.collection.objects.link(o); return o
def disc(c,r,d,m,n=48,bev=.04): q=bmesh.new(); bmesh.ops.create_cone(q,cap_ends=True,segments=n,radius1=r,radius2=r,depth=d); [setattr(v,'co',(v.co.x,v.co.z,v.co.y)) for v in q.verts]; o=put(q,m,bev=0); o.location=c; return o
def arc(x,z,r,a,b,n=24): return [(x+r*math.cos(t),z+r*math.sin(t)) for t in np.linspace(a,b,n)]
def wheel(x,y,z,r):
    pipe([(px,y,pz) for px,pz in arc(x,z,r-.2,0,math.tau,49)[:-1]],.21,TYRE,True); disc((x,y,z),r-.28,.24,IRON); disc((x,y-.12,z),r-.42,.08,PALE); disc((x,y-.17,z),.2,.12,IRON)
    for i in range(8): a=math.tau*i/8; ball((x+.33*math.cos(a),y-.17,z+.33*math.sin(a)),(.055,.03,.055),TYRE)
    for i in range(30): a=math.tau*i/30; bar((x+(r+.0)*math.cos(a),y,z+(r+.0)*math.sin(a)),(.05,.4,.07),TYRE,.01,-a)
for y in (-1.95,1.95): wheel(2.27,y,.88,.9)
wheel(10.95,0,.88,.88)
# the tub at the back, with the arch over the wheel cut out of it
P=[(.72,1.55),(.75,3.95),(4.02,3.95),(4.28,3.4),(4.42,2.3),(4.75,1.62),(4.75,1.3),(3.4,1.3)]+arc(2.27,.95,1.1,.32,2.6,20)
cut(P,-HW,HW,GREEN); cut(arc(2.27,.95,1.2,.1,3.04,24),-HW+.5,HW-.5,IN,.02); cut(arc(2.27,.95,1.32,.2,2.75,24)+arc(2.27,.95,1.1,2.75,.2,24),-HW-.14,-HW+.1,LEAF,.02)
bar((2.4,-HW-.04,3.62),(3.0,.08,.16),YEL); bar((2.3,-HW-.04,3.2),(2.9,.06,.05),PALE,.01); bar((2.75,-HW-.03,2.75),(1.5,.05,.05),TYRE,.01); bar((3.75,-HW-.05,2.6),(.5,.06,.34),PALE,.02)
bar((3.9,-HW-.04,1.95),(.55,.06,.5),IN,.03); bar((.68,-1.9,2.7),(.16,.4,.8),RED); bar((.68,-1.9,2.15),(.16,.4,.25),ORANGE); pipe([(.4,-2.3,1.35),(.3,-1.8,1.35),(.3,1.8,1.35)],.09,IRON); pipe([(.4,-2.3,1.35),(1.0,-2.3,1.35)],.09,IRON)
# floor, seats, the wall behind the driver
bar((6.9,0,1.34),(5.2,HW*1.96,.26),GREEN); bar((6.9,-HW,1.4),(4.6,.1,.1),LEAF,.02); bar((2.6,0,4.2),(2.4,4.2,.55),SEAT,.15); bar((1.35,.1,5.1),(.4,4.2,1.7),SEAT,.15); bar((6.0,0,2.25),(.16,4.5,1.8),GREEN); cut([(6.05,1.45),(6.05,3.25),(7.9,3.25),(7.75,1.45)],-1.6,1.6,SEAT); bar((6.95,0,3.42),(1.9,3.3,.36),IN,.12); bar((6.05,0,4.4),(.25,3.0,1.1),IN,.1)
bar((5.2,HW-.05,2.2),(1.6,.1,1.6),IN); pipe([(4.35,-HW,3.0),(6.0,-HW,3.0)],.055,IRON)
# the cowl narrows to the lamp
nose=lambda x,z:1-.42*max(0,min(1,(x-8.9)/1.75))**1.3
q=bmesh.new(); st=np.linspace(0,1,9); lo=[(8.95+1.05*t,1.3+.0*t) for t in st]; rings=[]
for z,f in ((1.25,.62),(1.7,.8),(2.4,.95),(3.2,1.02),(3.9,1.0),(4.45,.93)): L=1.72*f; rings.append([q.verts.new((8.9+L*math.sin(t),-HW*(abs(math.cos(t))**.62)*(1 if math.cos(t)>0 else -1),z)) for t in np.linspace(0,math.pi,25)])
for a,b in zip(rings,rings[1:]): [q.faces.new((a[i],a[i+1],b[i+1],b[i])) for i in range(24)]
q.faces.new(rings[-1]); put(q,GREEN,True)
for z,f in ((2.0,.875),(4.32,.955)): pipe([(8.9+1.74*f*math.sin(t),-(HW+.02)*(abs(math.cos(t))**.62)*(1 if math.cos(t)>0 else -1),z) for t in np.linspace(0,math.pi,25)],.06,YEL if z>4 else LEAF)
bar((9.55,-HW*.93,3.75),(.75,.05,.4),IN,.03,-.02); [bar((9.55,-HW*.93-.03,3.63+.12*i),(.68,.05,.035),PALE,.01) for i in range(3)]
ball((10.55,-.75,3.35),(.32,.42,.42),IRON); ball((10.68,-.75,3.35),(.26,.34,.34),PALE); ball((10.3,-1.65,2.7),(.16,.16,.16),ORANGE)
# screen
def glass(d,m,g): cut([(9.0+g,4.5+g),(10.38-g*1.2,4.5+g),(9.62-g*.4,6.95-g),(9.0+g,6.95-g)],-HW*.86-d,-HW*.86+.05,m,.02)
glass(0,ORANGE,0); glass(.04,TYRE,.13); glass(.07,GLASS,.18); cut([(10.38,4.5),(10.42,4.5),(9.66,6.95),(9.62,6.95)],-HW*.8,HW*.8,GLASS,0); pipe([(10.42,-HW*.8,4.5),(9.66,-HW*.8,6.95)],.07,ORANGE); pipe([(9.3,-HW*.86-.12,4.75),(9.62,-HW*.86-.12,6.3)],.022,PALE); pipe([(9.5,-HW*.86-.12,4.75),(9.72,-HW*.86-.12,5.8)],.016,PALE)
# canvas
def zt(x): return float(np.interp(x,(.72,.95,1.5,2.4,4,6.5,8.6,9.5,9.9),(6.0,6.65,7.15,7.42,7.62,7.66,7.5,7.22,6.98)))
q=bmesh.new(); X=np.linspace(.72,9.9,60); T=np.linspace(-1,1,33); G=[[q.verts.new((x,t*(HW+.06),6.42+(zt(x)-6.42)*(1-abs(t)**5)**.45+.035*math.sin(x*2.6)*(1-abs(t)))) for t in T] for x in X]; [q.faces.new((G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1])) for i in range(59) for j in range(32)]; put(q,YEL,True)
q=bmesh.new(); n=70; G=[[q.verts.new((x,-HW-.05-.05*math.sin(x*9+z*.6)*min(1,(6.6-z)/1.4)*.6-.04*math.sin(z*3),z)) for z in np.linspace(3.9,6.55,20)] for x in np.linspace(.74,3.78,n)]; [q.faces.new((G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1])) for i in range(n-1) for j in range(19)]; put(q,YEL,True); bar((.72,0,5.2),(.1,HW*2,2.7),YEL)
q=bmesh.new(); G=[[q.verts.new((x,-HW-.2-.03*math.sin(x*11),6.34+.28*z+(.09*abs(math.sin(x*3.1)) if z==0 else 0))) for z in (0,1)] for x in np.linspace(.74,9.7,150)]; [q.faces.new((G[i][0],G[i+1][0],G[i+1][1],G[i][1])) for i in range(149)]; put(q,ORANGE,True) # the scalloped edge
pipe([(3.8,-HW-.06,3.95),(3.8,-HW-.06,6.4)],.06,ORANGE); [pipe([(x,-HW-.02,z),(x,-HW-.02,6.5)],.06,TYRE) for x,z in ((5.95,1.5),(8.95,4.4))]; bar((2.2,-HW-.13,5.25),(1.15,.04,.75),GLASS,.02); pipe([(1.62,-HW-.15,4.87),(2.78,-HW-.15,4.87),(2.78,-HW-.15,5.63),(1.62,-HW-.15,5.63)],.035,ORANGE,True); bar((2.2,HW,5.2),(3.0,.06,2.7),YEL); bar((5.2,HW,6.4),(9,.06,.34),ORANGE)
# front fork, guard, bars
cut(arc(10.95,.88,1.22,.05,3.0,24)+arc(10.95,.88,1.06,3.0,.05,24),-.42,.42,LEAF,.02); pipe([(10.1,-.42,2.2),(10.95,-.5,.88)],.08,IRON); pipe([(11.95,-1.2,2.0),(10.35,-1.35,2.0),(10.2,-1.3,1.7)],.055,IRON); pipe([(11.95,-1.2,2.0),(11.95,1.2,2.0)],.055,IRON); pipe([(11.95,-1.2,2.0),(11.9,-1.2,2.75),(10.6,-1.3,2.35)],.05,IRON)
pipe([(9.1,-HW-.1,5.0),(9.55,-HW-.45,5.35)],.035,TYRE); ball((9.6,-HW-.5,5.5),(.1,.12,.27),TYRE)
# marigolds, looped along the top of the screen and down
for i in range(27): t=i/26; x=8.95+t*.95; ball((x,-HW-.16,6.12-.5*math.sin(math.pi*t)),(.1,.1,.1),ORANGE if i%3 else YEL)
for i in range(9): ball((8.95,-HW-.17,6.1-.17*i),(.1,.1,.1),YEL if i%3==1 else ORANGE)
# the driver: one lump of clay for the shirt, one for the trousers
def clay(E,m,vox=.05):
    b=bpy.data.metaballs.new('c'); b.resolution=b.render_resolution=.07; b.threshold=.35; o=bpy.data.objects.new('c'+m.name,b); S.collection.objects.link(o)
    for A,B,r0,r1 in E:
        k=max(2,int(math.dist(A,B)/.12)); 
        for i in range(k+1): t=i/k; e=b.elements.new(); e.co=[A[j]+(B[j]-A[j])*t for j in range(3)]; e.radius=(r0+(r1-r0)*t)*1.45
    o.data.materials.append(m); return o
N0=set(S.objects)
Y=-.95; clay([((6.75,Y,4.15),(6.95,Y,5.05),.52,.6),((6.95,Y-.42,5.2),(6.95,Y+.42,5.2),.3,.3),((7.0,Y-.6,5.15),(7.45,Y-.72,4.55),.25,.21)],KHAKI)
clay([((6.75,Y-.2,3.98),(8.0,Y-.32,3.92),.4,.33)],PALE); q=clay([((8.05,Y-.32,3.85),(8.25,Y-.34,2.1),.3,.22)],GLASS); q.data.materials[0]=PALE
clay([((7.45,Y-.72,4.55),(8.35,Y-.5,4.72),.17,.13),((8.4,Y-.5,4.74),(8.55,Y-.45,4.78),.16,.14)],SKIN); clay([((6.98,Y,5.4),(7.03,Y,5.62),.2,.2),((7.08,Y,5.85),(7.1,Y,6.02),.33,.33),((7.4,Y,5.86),(7.43,Y,5.84),.1,.1)],SKIN); ball((6.99,Y,6.08),(.39,.4,.32),HAIR); ball((7.36,Y-.05,5.72),(.1,.2,.05),HAIR); ball((8.4,Y-.35,1.72),(.42,.18,.15),SEAT)
pipe([(8.95,Y+.2,4.4),(8.6,Y+.1,4.75),(8.5,Y-.55,4.78)],.06,TYRE)
for o in set(S.objects)-N0: o.location.z-=.3 # he sits low, so the fringe clears his hair
def light(at,to,e,c,sz): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.color=c; l.size=sz; o=bpy.data.objects.new('l',l); o.location=at; S.collection.objects.link(o); o.rotation_euler=mathutils.Vector(np.array(to)-np.array(at)).to_track_quat('-Z','Y').to_euler()
light((-6,-14,17),(6,0,3),5200,(1,.95,.85),2.5); light((14,-20,6),(6,0,3),1500,(.85,.9,1),8)
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.4
W,H=1640,1060; K=128; yaw=math.radians(-13); pit=math.radians(5); cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=W/K; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co; d=np.array((math.sin(yaw)*math.cos(pit),-math.cos(yaw)*math.cos(pit),math.sin(pit))); co.location=tuple(np.array((6.1,0,3.75))+d*40); co.rotation_euler=(math.pi/2-pit,0,yaw)
S.render.engine='CYCLES'; S.cycles.samples=48; S.cycles.use_denoising=True; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.resolution_x,S.render.resolution_y=W,H; S.render.image_settings.color_mode='RGBA'; S.render.filepath=root+'/out/auto.png'; bpy.ops.render.render(write_still=True)
a=cv2.imread('out/auto.png',-1); y,x=np.where(a[...,3]>99); a=a[max(0,y.min()-4):y.max()+5,max(0,x.min()-4):x.max()+5]; h,w=a.shape[:2]; m=np.clip((a[...,3].astype('f4')/255-.4)*3,0,1); c=a[...,:3].astype('f4'); yy=np.mgrid[0:h,0:w][0]; mud=np.clip((yy/h-.62)*1.1,0,.3)[...,None]; c=(c*(1-mud)+np.array((60,84,110))*mud).clip(0,255).astype('u1') # road dust, low down
o=rim(engrave(c,ink=(52,34,20),sat=1.35,light=1.25,gap=5.5,lines=.75,hatch=1.1,steps=.6),m,r=5); f=1295/o.shape[1]; o=cv2.resize(o,None,fx=f,fy=f,interpolation=cv2.INTER_AREA).clip(0,255).astype('u1'); cv2.imwrite('out/auto.webp',o,[64,80]); print('auto',o.shape,os.path.getsize('out/auto.webp')//1024,'KB')
