"""Blender helpers: meshes, materials, two-light baking and GLB export.
Run with the `bpy` wheel (pip install bpy==5.3.1 numpy scipy pillow). One unit is one metre and the water is z = 0."""
import bpy, bmesh, math, os, random, sys, time
import numpy as np
from mathutils import Vector, Matrix, Euler


def lin(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (a,)

ANCHORS, _m, HEX = {}, {}, {}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); ANCHORS.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    return s

def ambient(color, strength):
    n = bpy.context.scene.world.node_tree.nodes['Background']
    n.inputs[0].default_value = lin(color); n.inputs[1].default_value = strength

def mat(color, rough=.6, emit=0.0, noise=0.0, scale=6.0, img=None, tag=''):
    """A diffuse-led material. `noise` mottles the colour so no surface is one flat tone."""
    key = (color, rough, emit, noise, scale, img, tag)
    if key in _m and _m[key].name in bpy.data.materials: return _m[key]
    m = bpy.data.materials.new(f'm{len(_m)}{tag}'); HEX[m.name] = (color, bool(emit)); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; c = lin(color)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(img), check_existing=True)
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'art'
        nt.links.new(uv.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], b.inputs['Base Color'])
        if emit: nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    elif emit:
        b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    elif noise:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5
        g = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], n.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        mx.inputs[6].default_value = tuple(v * (1 - noise) for v in c[:3]) + (1,)
        mx.inputs[7].default_value = tuple(min(.9, v * (1 + noise)) for v in c[:3]) + (1,)
        nt.links.new(n.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    _m[key] = m; return m

def put(ob, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    if ob.name not in bpy.context.collection.objects: bpy.context.collection.objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot
    if m: ob.data.materials.clear(); ob.data.materials.append(m)
    for p in ob.data.polygons: p.use_smooth = smooth
    return ob

def mesh(verts, faces, m=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, name='o'):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces]); me.update()
    return put(bpy.data.objects.new(name, me), m, loc, rot, smooth)

def bm_obj(bm, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, name='o'):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return put(bpy.data.objects.new(name, me), m, loc, rot, smooth)

def autosmooth(ob, deg=35):
    me = ob.data
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(deg)); return ob

def box(size, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.03, seg=2):
    """A box with real bevels, centred on loc."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    b = min(bevel, min(size) * .45)
    if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=.5, affect='EDGES')
    return autosmooth(bm_obj(bm, m, loc, rot))

def lathe(profile, m, loc=(0, 0, 0), rot=(0, 0, 0), n=40, smooth=35):
    """Spin (radius, z) pairs around z."""
    v, f = [], []; k = len(profile)
    for i in range(n):
        a = 2 * math.pi * i / n
        v += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
    for i in range(n):
        for j in range(k - 1):
            a, b = i * k + j, ((i + 1) % n) * k + j
            f.append((a, b, b + 1, a + 1))
    bm = bmesh.new(); vs = [bm.verts.new(x) for x in v]
    for q in f: bm.faces.new([vs[i] for i in q])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return autosmooth(bm_obj(bm, m, loc, rot), smooth)

def cyl(r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.02, n=32, r2=None):
    r2 = r if r2 is None else r2; b = min(bevel, r * .4, h * .4)
    return lathe([(0, -h/2), (r - b, -h/2), (r - b * .3, -h/2 + b * .3), (r, -h/2 + b), (r2, h/2 - b), (r2 - b * .3, h/2 - b * .3), (r2 - b, h/2), (0, h/2)], m, loc, rot, n)

def ball(r, m, loc=(0, 0, 0), scale=(1, 1, 1), sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return bm_obj(bm, m, loc)

def tube(pts, r, m, loc=(0, 0, 0), n=10, close=False, caps=True):
    """A round tube through points, with parallel-transported rings."""
    P = [Vector(p) for p in pts]; N = len(P); v, f = [], []
    up = Vector((0, 0, 1)); T0 = (P[1] - P[0]).normalized()
    nrm = T0.orthogonal().normalized()
    for i, p in enumerate(P):
        a = P[(i - 1) % N] if close or i else P[0]; b = P[(i + 1) % N] if close or i < N - 1 else P[-1]
        t = (b - a).normalized(); nrm = (nrm - t * nrm.dot(t)).normalized(); bi = t.cross(nrm)
        ri = r(i / (N - 1)) if callable(r) else r
        for k in range(n):
            q = 2 * math.pi * k / n; v.append(p + (nrm * math.cos(q) + bi * math.sin(q)) * ri)
    for i in range(N if close else N - 1):
        j = (i + 1) % N
        for k in range(n): f.append((i*n+k, i*n+(k+1) % n, j*n+(k+1) % n, j*n+k))
    if not close and caps: f += [tuple(range(n))[::-1], tuple(range((N-1)*n, N*n))]
    o = mesh(v, f, m, loc); return autosmooth(o, 60)

def group(obs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    """Move a list of objects together, writing the move into their meshes."""
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(scale, 4)
    bpy.context.view_layer.update()
    for o in obs: o.matrix_world = M @ o.matrix_world
    bpy.context.view_layer.update(); return obs

def area(loc, target, size, power, color='#ffffff', spread=180):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = lin(color)[:3]; l.spread = math.radians(spread)
    o = bpy.data.objects.new('a', l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o

def point(loc, power, color='#ffffff', r=.1):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = power; l.color = lin(color)[:3]; l.shadow_soft_size = r
    o = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(o); o.location = loc; return o

def spot(loc, target, power, color='#ffffff', deg=60, blend=.4, r=.1):
    l = bpy.data.lights.new('s', 'SPOT'); l.energy = power; l.color = lin(color)[:3]; l.spot_size = math.radians(deg); l.spot_blend = blend; l.shadow_soft_size = r
    o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


# ---------------------------------------------------------------- finishing: light bake and a small GLB writer
def anchor(name, loc, rot=(0, 0, 0), size=(1, 1), **kw):
    """A named spot the page puts something live on (a screen, a portrait, a pair of feet). Stored in three.js axes."""
    x, y, z = loc; ANCHORS.setdefault(name, []).append(dict(p=[round(x, 3), round(z, 3), round(-y, 3)], r=[round(rot[0], 3), round(rot[2], 3), round(-rot[1], 3)], s=[round(v, 3) for v in size], **kw))

def paint(obs):
    """Write each object's flat colour and a part id into a corner attribute: rgb = sRGB colour, a = what it is (0 stone or wood, .5 metal, 1 lamp)."""
    for k, o in enumerate(obs):
        me = o.data; a = me.attributes.get('ink') or me.attributes.new('ink', 'FLOAT_COLOR', 'CORNER')
        if o.get('painted'): continue
        cols = []
        for m in me.materials:
            h, e = HEX[m.name]; h = h.lstrip('#'); cols.append([int(h[i:i+2], 16)/255 for i in (0, 2, 4)] + [1.0 if e else .5 if m.name.endswith('metal') else 0.0])
        cols = np.array(cols or [[1, 1, 1, 0]]); mi = np.empty(len(me.polygons), int); me.polygons.foreach_get('material_index', mi)
        lt = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_total', lt)
        a.data.foreach_set('color', cols[np.minimum(np.repeat(mi, lt), len(cols) - 1)].ravel().astype('f'))

def arrays(o):
    """Triangles with split normals, colour and bake UV, welded where everything matches."""
    me = o.data; me.calc_loop_triangles(); n = len(me.loops)
    vi = np.empty(n, int); me.loops.foreach_get('vertex_index', vi)
    P = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)[vi]
    N = np.empty(n * 3, 'f'); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
    C = np.empty(n * 4, 'f'); me.attributes['ink'].data.foreach_get('color', C); C = C.reshape(-1, 4)
    uv = me.uv_layers.get('bake'); U = None
    if uv: U = np.empty(n * 2, 'f'); uv.data.foreach_get('uv', U); U = U.reshape(-1, 2).copy(); U[:, 1] = 1 - U[:, 1]
    T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', T)
    zup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1)
    P, N = zup(P), zup(N); key = np.concatenate([np.round(P, 4), np.round(N, 2), np.round(C, 3)] + ([np.round(U, 5)] if uv else []), 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return P[first], N[first], C[first], (U[first] if uv else None), inv.ravel()[T]

def glb(path, nodes):
    """nodes: list of (name, object, parent index or None, pivot xyz in Blender axes). Vertices are written relative to the pivot."""
    import json, struct
    buf, views, accs, meshes, js = b'', [], [], [], []
    def add(a, target, comp, typ, norm=False, mm=False):
        nonlocal buf
        while len(buf) % 4: buf += b'\0'
        views.append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=target)); buf += a.tobytes()
        d = dict(bufferView=len(views)-1, componentType=comp, count=len(a) if a.ndim > 1 else a.size, type=typ)
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        accs.append(d); return len(accs) - 1
    piv = []
    for name, o, par, pv in nodes:
        pv = np.array([pv[0], pv[2], -pv[1]], float); piv.append(pv); nd = dict(name=name)
        base = pv - (piv[par] if par is not None else 0); nd['translation'] = [float(v) for v in base]
        if o is not None:
            P, N, C, U, I = arrays(o); P = (P - pv).astype('f')
            n4 = np.zeros((len(N), 4), 'i1'); n4[:, :3] = np.clip(np.round(N * 127), -127, 127)
            at = dict(POSITION=add(P, 34962, 5126, 'VEC3', mm=True), COLOR_0=add((C * 255 + .5).clip(0, 255).astype('u1'), 34962, 5121, 'VEC4', True))
            views[-1].pop('byteStride', None); at['NORMAL'] = add(n4.view('i1'), 34962, 5120, 'VEC3', True); accs[-1]['count'] = len(N); views[-1]['byteStride'] = 4
            if U is not None: at['TEXCOORD_0'] = add((U.clip(0, 1) * 65535 + .5).astype('u2'), 34962, 5123, 'VEC2', True)
            big = len(P) > 65535; ix = add(I.astype('u4' if big else 'u2'), 34963, 5125 if big else 5123, 'SCALAR')
            meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=ix)])); nd['mesh'] = len(meshes) - 1
        js.append(nd)
    for i, (_, _, par, _) in enumerate(nodes):
        if par is not None: js[par].setdefault('children', []).append(i)
    while len(buf) % 4: buf += b'\0'
    g = dict(asset=dict(version='2.0', generator='MAD kit'), scene=0, scenes=[dict(nodes=[i for i, n in enumerate(nodes) if n[2] is None])], nodes=js, meshes=meshes, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(buf))])
    if not meshes: g.pop('meshes')
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf)

def join(obs, name='j'):
    for o in obs:
        if o.data.users > 1: o.data = o.data.copy()
    paint([o for o in obs]); 
    for o in obs: o['painted'] = 1
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    J = bpy.context.view_layer.objects.active; J.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); J['painted'] = 1; J['live'] = 1; return J

def bake(name, out, res=1024, samples=32, fill=None, key=None):
    """Join the model, unwrap it, and path-trace two light maps on white clay: red = the night sky's fill, green = its own lamps.
    The page mixes them, so a place can wake up when the boat arrives. fill() and key() set the lights for each pass."""
    import json
    from PIL import Image
    from scipy.ndimage import gaussian_filter, median_filter
    t0 = time.time(); s = bpy.context.scene; bpy.context.view_layer.update()
    obs = [o for o in s.objects if o.type == 'MESH']
    for o in obs:
        if o.data.users > 1: o.data = o.data.copy()
        if not o.data.uv_layers.get('bake'): o.data.uv_layers.new(name='bake')
        o.data.uv_layers.active = o.data.uv_layers['bake']
    J = join(obs, name); J.data.uv_layers.active = J.data.uv_layers['bake']; J.data.uv_layers['bake'].active_render = True
    bpy.context.view_layer.objects.active = J; J.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=2.5 / res, rotate=True, margin_method='FRACTION'); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('bake', res, res, float_buffer=True, is_data=True); glow = []
    for m in J.data.materials:
        nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
        for l in list(b.inputs['Base Color'].links): nt.links.remove(l)
        b.inputs['Base Color'].default_value = (.6, .6, .6, 1); b.inputs['Roughness'].default_value = 1; glow.append((b, b.inputs['Emission Strength'].default_value))
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = img; nt.nodes.active = n
    s.cycles.samples = samples; s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 4; s.cycles.sample_clamp_indirect = 3
    b = s.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; b.margin = 8; b.margin_type = 'EXTEND'
    ch = []
    for lights in (fill, key):
        for o in [o for o in s.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
        ambient('#000000', 0)
        for g, e in glow: g.inputs['Emission Strength'].default_value = e if lights is key else 0
        lights(); bpy.ops.object.select_all(action='DESELECT'); J.select_set(True); bpy.context.view_layer.objects.active = J
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
        a = np.empty(res * res * 4, 'f'); img.pixels.foreach_get(a); L = a.reshape(res, res, 4)[..., :3].mean(-1)
        L = gaussian_filter(median_filter(np.minimum(L, 4), 3), .8); ch.append((np.sqrt(np.clip(L / 2, 0, 1)) * 255 + .5).astype('uint8')[::-1])   # undone in the shader: L = 2 t t
    Image.fromarray(np.dstack([ch[0], ch[1], ch[0] * 0])).save(f'{out}/{name}.webp', quality=86, method=6)
    glb(f'{out}/{name}.glb', [(name, J, None, (0, 0, 0))])
    json.dump(ANCHORS, open(f'{out}/{name}.json', 'w'), separators=(',', ':')); print(f'[{name}] {len(J.data.polygons)} faces, {time.time()-t0:.0f}s', flush=True)
