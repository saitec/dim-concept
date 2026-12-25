# The two skies (HDRI): python sky.py -- day|dusk out.hdr. Needs Blender's bpy.
import bpy,sys,math,random
which,out=sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=96; sc.cycles.use_denoising=True
sc.render.resolution_x,sc.render.resolution_y=1024,512; sc.render.image_settings.file_format='HDR'; sc.render.filepath=out; sc.view_settings.view_transform='Raw'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; sky=nt.nodes.new('ShaderNodeTexSky')
types=[i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]; print(types); sky.sky_type='MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
sky.sun_disc=False; day=which=='day'; sky.sun_elevation=math.radians(34 if day else 1.2); sky.sun_rotation=math.radians(48 if day else 62); 
for k,v in (('air_density',1.0),('dust_density',1.0 if day else 2.4),('aerosol_density',.8 if day else 2.0),('ozone_density',2.0 if day else 4.)):
    if hasattr(sky,k): setattr(sky,k,v)
# soft trade-wind cumulus, low on the horizon
N=nt.nodes; L=nt.links; tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.7,1.7,4.6); L.new(tc.outputs['Generated'],mp.inputs[0]); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.3; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.56; L.new(mp.outputs[0],no.inputs['Vector'])
cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position=.55; cr.color_ramp.elements[1].position=.72; L.new(no.outputs[0],cr.inputs[0]); sep=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sep.inputs[0]); hz=N.new('ShaderNodeMapRange'); hz.inputs[1].default_value=.62; hz.inputs[2].default_value=.12; L.new(sep.outputs[2],hz.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(cr.outputs[0],mu.inputs[0]); L.new(hz.outputs[0],mu.inputs[1])
mix=N.new('ShaderNodeMix'); mix.data_type='RGBA'; L.new(mu.outputs[0],mix.inputs[0]); L.new(sky.outputs[0],mix.inputs[6]); mix.inputs[7].default_value=(9,8.7,8.3,1) if day else (3.4,1.35,.75,1); L.new(mix.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.12 if day else .16
def mat(c,r=.8): m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; return m
bpy.ops.mesh.primitive_plane_add(size=4000); bpy.context.object.data.materials.append(mat((.60,.40,.20)))
random.seed(4); g=mat((.05,.13,.04))
for i in range(900):
    a=random.random()*math.tau; d=random.uniform(420,1300); s=random.uniform(5,13); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=s,location=(math.cos(a)*d,math.sin(a)*d,s*.3)); bpy.context.object.scale=(1.3,1.3,1.0); bpy.context.object.data.materials.append(g)
l=bpy.data.lights.new('s','SUN'); l.energy=3.2 if day else .5; l.color=(1,.93,.82) if day else (1,.45,.2); o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); e=math.radians(34 if day else 4); az=math.radians(48 if day else 62); o.rotation_euler=(math.pi/2-e,0,math.pi-az)
c=bpy.data.cameras.new('c'); c.type='PANO'; c.panorama_type='EQUIRECTANGULAR'; co=bpy.data.objects.new('c',c); co.location=(0,0,9); co.rotation_euler=(math.pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
bpy.ops.render.render(write_still=True)
