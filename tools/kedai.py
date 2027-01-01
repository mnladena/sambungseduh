# Renders the cafe as the barista sees it: seats, windows and the door behind the customer.
# blender -b --factory-startup -P tools/kedai.py -- <output.png> [percent] [samples] [pagi|senja|hujan|malam|sakura|laut|salju]
import bpy, math, random, sys
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
out, percent, samples, mood = args[0], int(args[1]), int(args[2]), (args + ['pagi'])[3]
# sky colour and glow, garden glow, sun colour and strength, fill strength, world colour and strength, lamp power
skyc, skyg, gardeng, sunc, suns, fill, worldc, worlds, lampw = {
    'pagi': ('ffe9b8', 1.0, .2, (1, .82, .55), 5.5, 1.1, (1, .8, .64), .5, 26),
    'senja': ('ff8a5c', 1.0, .1, (1, .45, .2), 5.5, .42, (1, .5, .42), .33, 95),
    'hujan': ('a9bcc4', .8, .07, (.75, .85, 1), .5, .5, (.8, .88, 1), .34, 85),
    'sakura': ('f6d3dc', .95, .08, (1, .84, .74), 5.0, 1.0, (1, .84, .8), .5, 26),
    'laut': ('9fdcf2', 1.0, .2, (1, .9, .7), 6.0, 1.05, (.86, .93, 1), .5, 24),
    'salju': ('d3e4f2', .95, .25, (.85, .92, 1), 1.6, .6, (.8, .88, 1), .38, 90),
    'malam': ('27376f', .8, .03, (.45, .6, 1), .7, .34, (.55, .55, 1), .2, 115)}[mood]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
WALL = 8.0
EYE = 1.5

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]

mats = {}
def mat(name, color, rough=.6, bump=0, scale=6, glow=0, color2=None, stretch=(1, 1, 1), sss=.0, metal=0):
    if name in mats: return mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); L = t.links.new
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Scale'].default_value = .04
    if glow:
        b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = glow
    if bump or color2:
        co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); n = t.nodes.new('ShaderNodeTexNoise')
        mp.inputs['Scale'].default_value = stretch; n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5
        L(co.outputs['Object'], mp.inputs['Vector']); L(mp.outputs['Vector'], n.inputs['Vector'])
        if bump:
            bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .03
            L(n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0], bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
        if color2:
            r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[1].position = .66
            r.color_ramp.elements[0].color = lin(color); r.color_ramp.elements[1].color = lin(color2)
            L(n.outputs[0], r.inputs['Fac']); L(r.outputs['Color'], b.inputs['Base Color'])
    mats[name] = m; return m

wallc = {'sakura': ('eab4a0', 'f2c4b0', 'd98f80'), 'laut': ('74b3ac', '86c2b8', '4f918c'), 'salju': ('b9604c', 'c66e57', '9c4c3e')}.get(mood, ('de8467', 'e59275', 'cf6f54'))
plaster = mat('plaster', wallc[0], .85, .3, 2.2, color2=wallc[1])
trim = mat('trim', wallc[2], .85, .3, 4)
wood = mat('wood', 'b8652c', .5, .12, 5, color2='d4843f', stretch=(.35, 5, 5))
woodz = mat('woodz', 'b0602a', .5, .12, 5, color2='cb7a39', stretch=(5, 5, .35))
# The bar sits right under the morning fill light, so it starts darker there.
bar = mat('bar', *(('93521f', .6, .1, 3.2, 0, 'b0702f') if mood in ('pagi', 'sakura', 'laut') else ('d07c34', .6, .1, 3.2, 0, 'eda356')), stretch=(.3, 6, 6))
floor = mat('floor', 'c67c48', .5, .1, 3, color2='dc9760', stretch=(5, .4, 1))
sage = mat('sage', '8fb58c', .5, .1, 9, sss=.1)
cream = mat('cream', 'f2dfc2', .6, .15, 12, color2='ead2b0', sss=.1)
pink = mat('pink', 'f0998a', .55, .1, 9, sss=.1)
honey = mat('honey', 'e9ae45', .7, .2, 25)
pot = mat('pot', 'e8d3b6', .75, .2, 14, color2='d8bb98')
terra = mat('terra', 'c9694a', .75, .2, 12)
leafA = mat('leafA', '5f9a3c', .45, sss=.15); leafB = mat('leafB', '8fbd4b', .45, sss=.15); leafC = mat('leafC', '3f7d3e', .45, sss=.15)
coffee = mat('coffee', '55291a', .3)
brass = mat('brass', 'd9a25a', .3, metal=.8)
bulb = mat('bulb', 'ffd27a', .5, glow=9)
soil = mat('soil', '4c2a1d', .9)

def add(ob, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True):
    ob.location, ob.rotation_euler, ob.scale = loc, rot, scale
    if m: ob.data.materials.clear(); ob.data.materials.append(m)
    if smooth and ob.type == 'MESH':
        for p in ob.data.polygons: p.use_smooth = True
    return ob
def last(): return bpy.context.object
def box(m, loc, size, bevel=.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1); o = last(); o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(bevel, min(size) * .48); b.segments = 4
    return add(o, m, loc, rot)
def cyl(m, loc, r, h, r2=None, bevel=.02, rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); o = last()
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4; b.limit_method = 'ANGLE'
    return add(o, m, loc, rot)
def ball(m, loc, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1)
    return add(last(), m, loc, rot, size if hasattr(size, '__len__') else (size,) * 3)
def ring(m, loc, R, r, rot=(0, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=14)
    return add(last(), m, loc, rot, scale)
def lathe(m, loc, profile, seg=48):
    v, f = [], []
    for r, z in profile:
        v += [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for i in range(seg)]
    for j in range(len(profile) - 1):
        f += [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for i in range(seg)]
    me = bpy.data.meshes.new('lathe'); me.from_pydata(v, [], f); o = bpy.data.objects.new('lathe', me); S.collection.objects.link(o)
    return add(o, m, loc)
def tube(m, pts, r):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4
    s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('t', c); S.collection.objects.link(o); c.materials.append(m); return o

# A rounded, folded leaf with its stem at the origin, pointing along +Y.
def leafmesh(kind):
    v, f = [], []; N, M = 14, 6
    for j in range(N + 1):
        t = j / N
        w = .46 * math.sin(math.pi * min(1, t ** .62)) ** .8 if kind == 'heart' else .2 * math.sin(math.pi * t ** .8)
        if kind == 'monstera': w = .5 * math.sin(math.pi * t ** .62) ** .7 * (1 if j % 3 else .55) if 0 < j < N else 0
        for i in range(-M, M + 1):
            s = i / M
            v.append((w * s, t + (-.12 * abs(s) * (1 - t) if kind != 'long' else 0), .16 * abs(s) * w * 2 - .32 * t * t))
    W = 2 * M + 1
    for j in range(N):
        for i in range(W - 1): f.append((j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i))
    me = bpy.data.meshes.new(kind); me.from_pydata(v, [], f)
    for p in me.polygons: p.use_smooth = True
    return me
leaves = {k: leafmesh(k) for k in ('heart', 'long', 'monstera')}
def leaf(kind, m, loc, rot, s):
    o = bpy.data.objects.new('leaf', leaves[kind].copy()); S.collection.objects.link(o)
    o.modifiers.new('s', 'SOLIDIFY').thickness = .025
    o.modifiers.new('u', 'SUBSURF').render_levels = 1
    return add(o, m, loc, rot, (s, s, s))
def plant(x, y, z, kind, n, size, height, spread=.9, p=pot, pr=.2, ph=.34):
    lathe(p, (x, y, z), [(0, 0), (pr * .72, 0), (pr * .8, .02), (pr, ph * .9), (pr * 1.06, ph), (pr * .95, ph), (pr * .9, ph * .88)])
    cyl(soil, (x, y, z + ph * .86), pr * .9, .02, bevel=0)
    for i in range(n):
        a = i * 2.4 + random.uniform(-.25, .25); h = height * (.45 + .6 * i / n) * random.uniform(.9, 1.1); r = spread * size * (.9 - .5 * i / n)
        tip = (x + math.cos(a) * r * .6, y + math.sin(a) * r * .6, z + ph + h)
        tube(leafC, [(x, y, z + ph * .8), (x + math.cos(a) * r * .15, y + math.sin(a) * r * .15, z + ph + h * .6), tip], .011)
        leaf(kind, random.choice([leafA, leafB, leafC]), tip, (random.uniform(-.1, .45), random.uniform(-.25, .25), a - math.pi / 2), size * random.uniform(.85, 1.15))

# Shell. Openings are cut out of the back wall.
def arch(w, h, depth, loc, m=None):
    r = w / 2; pts = [(-r, 0), (r, 0)] + [(r * math.cos(a), h - r + r * math.sin(a)) for a in [math.pi * i / 32 for i in range(33)]]
    n = len(pts); v = [(x, -depth / 2, z) for x, z in pts] + [(x, depth / 2, z) for x, z in pts]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new('arch'); me.from_pydata(v, [], f); me.validate()
    o = bpy.data.objects.new('arch', me); S.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    return add(o, m, loc, smooth=False)
def archframe(m, x, z, w, h, r=.055, y=WALL - .12):
    k = w / 2
    tube_pts = [(x - k, y, z), (x - k, y, z + h - k)]
    for a in range(0, 181, 10): tube_pts.append((x - k * math.cos(math.radians(a)), y, z + h - k + k * math.sin(math.radians(a))))
    tube_pts.append((x + k, y, z))
    c = tube(m, tube_pts, r); c.data.splines[0].order_u = 2
wall = box(plaster, (0, WALL + .15, 2.5), (16, .3, 5), 0)
holes = [(-4.0, .95, 1.9, 2.3), (.42, 0, 1.35, 2.75), (2.55, .95, 1.5, 2.15), (4.35, .95, 1.5, 2.15)]
for x, z, w, h in holes:
    c = arch(w, h, 1, (x, WALL + .15, z)); c.hide_render = True; c.hide_set(True)
    b = wall.modifiers.new('cut', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
box(floor, (0, 4, -.05), (16, 10, .1), 0)
for i in range(-22, 23): box(soil, (i * .34, 4, .001), (.012, 10, .004), 0)
box(trim, (0, WALL - .03, .1), (16, .1, .2), .03)
for x in (-6.2, 6.2): box(plaster, (x, 4, 2.5), (.3, 10, 5), 0)
# Windows
for x, z, w, h in (holes[0], *holes[2:]):
    archframe(wood, x, z, w, h)
    box(woodz, (x, WALL - .1, z + h / 2), (.06, .07, h), .02); box(wood, (x, WALL - .1, z + h * .5), (w, .07, .06), .02)
    box(wood, (x, WALL - .2, z - .04), (w + .34, .44, .09), .035)
# Entrance door, closed, with a round wreath of leaves and a bell.
dx, _, dw, dh = holes[1]
archframe(woodz, dx, 0, dw, dh, .075)
for s in (-1, 1): box(woodz, (dx + s * (dw / 2 - .1), WALL + .01, 1.1), (.19, .13, 2.15), .03)
box(wood, (dx, WALL + .02, .38), (dw - .1, .09, .75), .04); box(wood, (dx, WALL - .03, .38), (dw - .48, .06, .42), .05)
box(wood, (dx, WALL + .02, 1.98), (dw - .1, .09, .12), .03)
box(woodz, (dx, WALL + .02, 1.36), (.05, .06, 1.3), .02)
cyl(brass, (dx + dw / 2 - .15, WALL - .1, 1.02), .018, .26, bevel=.01); ball(brass, (dx + dw / 2 - .15, WALL - .1, 1.16), .03); ball(brass, (dx + dw / 2 - .15, WALL - .1, .88), .03)
for i in range(18):
    a = 2 * math.pi * i / 18; leaf('long', [leafA, leafB, leafC][i % 3], (dx + .2 * math.cos(a), WALL - .1, 1.55 + .2 * math.sin(a)), (1.2, a + random.uniform(-.3, .3), a + 1.2), .17)
for i in range(5): ball(pink, (dx + .2 * math.cos(i * 1.26 + .4), WALL - .16, 1.55 + .2 * math.sin(i * 1.26 + .4)), .035)
lathe(brass, (dx, WALL - .25, 2.3), [(.0, .16), (.03, .15), (.06, .06), (.095, 0), (.08, .005)]); tube(brass, [(dx, WALL - .25, 2.44), (dx, WALL - .25, 2.55), (dx, WALL - .02, 2.58)], .012)
# Doormat and rug
box(mat('mat', 'd9a066', .95, .6, 60, color2='c98a52'), (dx, 7.25, .02), (1.35, .6, .04), .02)

# Garden outside: bright sky, soft hedge, flowers.
sky = mat('sky', skyc, glow=skyg); bpy.ops.mesh.primitive_plane_add(size=1); add(last(), sky, (0, 16, 3), (math.pi / 2, 0, 0), (30, 14, 1)).visible_shadow = False
box(mat('street', 'f3cf9d', .9), (0, 11, -.1), (26, 6, .1), 0)
g = [mat('g%d' % i, c, .7, glow=gardeng) for i, c in enumerate({'senja': ['b08a3c', 'd59a48', '8a7a3a', 'eeb95c'], 'sakura': ['f5a9bd', 'fbc8d4', 'e98aa6', 'ffdfe5'], 'salju': ['f4f8fb', 'dfeaf2', '6f9c86', 'ffffff']}.get(mood, ['7fb04a', 'a6cb5b', '5c9748', 'c3d96b']))]
for i in range(0 if mood == 'laut' else 60):
    o = ball(random.choice(g), (random.uniform(-8.5, 8.5), random.uniform(12.5, 14), random.uniform(.2, 3.1)), (random.uniform(.5, 1), .5, random.uniform(.45, .8))); o.visible_shadow = False
for i in range(70 if mood == 'laut' else 300):
    x = random.uniform(-7.5, 7.5); z = random.uniform(0, .75 if mood == 'laut' else 2.3) if abs(x - dx) > .75 else random.uniform(0, .8)
    o = leaf(random.choice(['heart', 'monstera', 'long']), random.choice(g), (x, random.uniform(9.2, 11), z), (random.uniform(.6, 1.6), random.uniform(-.6, .6), random.uniform(-.8, .8)), random.uniform(.45, .85))
flower = mat('flower', {'sakura': 'fff2f4', 'salju': 'd9483b'}.get(mood, 'ef6a5e'), .6, glow=.25)
for x, z in [(-4.5, 1.75), (-3.55, 1.5), (2.3, 1.7), (2.95, 1.45), (4.1, 1.8), (.1, .75), (.75, .6)]:
    for k in range(5): a = k * 1.257; ball(flower, (x + .1 * math.cos(a), 8.9, z + .1 * math.sin(a)), (.085, .03, .085))
    ball(honey, (x, 8.85, z), .04)

# A bay behind the windows: sea, foam, sand, palms, clouds and a sailing boat.
if mood == 'laut':
    sea = mat('sea', '3aa6bd', .3, glow=.3); foam = mat('foam', 'f4fdff', .8, glow=.4); sand = mat('sand', 'f6dca6', .9, glow=.15); hull = mat('hull', 'd9604a', .6, glow=.15); frond = mat('frond', '5fa552', .6, glow=.15)
    box(sea, (0, 15, .2), (30, .5, 3.3), 0).visible_shadow = False; box(sand, (0, 12, .2), (30, .5, 1.5), .1).visible_shadow = False
    for z, k in ((1.02, 1), (1.3, .6), (1.55, .4)):
        for i in range(14): ball(foam, (-8 + i * 1.25 + k, 14.6, z), (.55 * k, .03, .035))
    for x in (-5.9, 5.2): box(hull, (x, 14.4, 1.75), (1.0, .2, .22), .09); box(wood, (x, 14.4, 2.4), (.05, .05, 1.2), .01); leaf('long', foam, (x + .08, 14.35, 1.95), (math.pi / 2, 0, 0), 1.1).scale = (2.6, 1.0, 1)
    for x, z in ((-7.3, 4.0), (-4.5, 4.35), (.9, 3.9), (4.0, 4.2), (7.2, 3.9)):
        for k in range(4): ball(foam, (x + k * .36 - .5, 15.6, z + .1 * (k % 2)), (.36, .1, .22)).visible_shadow = False
    for x, lean_ in ((-7.1, .5), (3.2, -.35), (7.4, -.6)):
        tube(wood, [(x, 11.5, 0), (x + lean_ * .4, 11.5, 1.6), (x + lean_, 11.5, 3.0)], .09)
        for k in range(8): a = k * .785; leaf('long', frond, (x + lean_, 11.45, 3.0), (-.35 if math.sin(a) < 0 else .1, 0, 0) if False else (math.pi / 2 - .25, a, 0), 1.25)
# Petals or snow in the air
if mood in ('sakura', 'salju'):
    fall = mat('fall', 'ffd3dd' if mood == 'sakura' else 'ffffff', .7, glow=.5)
    for i in range(170): ball(fall, (random.uniform(-7, 7), random.uniform(8.5, 8.9), random.uniform(.6, 3.3)), (.045, .012, .03) if mood == 'sakura' else (.026,) * 3, (0, random.uniform(0, 3), 0))
if mood == 'salju':
    drift = mat('drift', 'ffffff', .8, .2, 6, glow=.25)
    for x, z, w_, h in (holes[0], *holes[2:]): ball(drift, (x, WALL + .1, z + .02), (w_ * .5, .1, .13))

# Furniture
def cup(x, y, z, m):
    lathe(m, (x, y, z), [(0, .012), (.09, .012), (.115, .03), (.11, .026), (.05, .02)])
    lathe(m, (x, y, z + .02), [(0, 0), (.045, 0), (.065, .03), (.072, .1), (.066, .1), (.06, .075), (0, .075)])
    cyl(coffee, (x, y, z + .105), .062, .006, bevel=0); ring(m, (x + .085, y, z + .07), .028, .009, (math.pi / 2, 0, 0))
def table(x, y, m=wood):
    cyl(m, (x, y, .74), .46, .06, bevel=.025); cyl(woodz, (x, y, .37), .05, .7); cyl(woodz, (x, y, .03), .26, .05, bevel=.02)
def chair(x, y, a, m):
    e = bpy.data.objects.new('chair', None); S.collection.objects.link(e); parts = []
    parts.append(cyl(m, (0, 0, .46), .225, .09, bevel=.04))
    for sx in (-1, 1):
        for sy in (-1, 1): parts.append(cyl(woodz, (sx * .15, sy * .15, .21), .022, .44, bevel=.005, rot=(-sy * .09, sx * .09, 0)))
    for sx in (-1, 1): parts.append(cyl(woodz, (sx * .17, -.2, .68), .022, .46, bevel=.005))
    parts.append(box(m, (0, -.21, .85), (.46, .07, .24), .06))
    for p in parts: p.parent = e
    e.location = (x, y, 0); e.rotation_euler = (0, 0, a)
table(-3.15, 6.15); cup(-3.3, 5.95, .77, cream); cup(-2.95, 6.3, .77, pink)
chair(-3.95, 6.2, -1.45, sage); chair(-2.35, 6.25, 1.5, sage)
table(1.95, 5.5); cup(1.8, 5.35, .77, sage); chair(1.25, 5.75, -1.3, pink); chair(2.3, 6.25, 2.9, pink)
table(3.85, 5.9); cup(3.7, 5.75, .77, pink); cup(4.05, 5.95, .77, cream); chair(3.2, 6.35, -2.3, sage); chair(4.6, 6.2, 1.7, sage)
# Bench with cushions under the right windows
box(wood, (3.5, 7.55, .25), (3.1, .6, .5), .05); box(honey, (3.5, 7.5, .55), (3.05, .56, .13), .06)
for x, m in [(2.35, sage), (3.1, cream), (4.0, pink), (4.7, sage)]: box(m, (x, 7.55, .84), (.46, .2, .44), .095, (-.25, random.uniform(-.12, .12), 0))
def lamp(x, y, z, m, s=1):
    lathe(m, (x, y, z), [(.3 * s, 0), (.285 * s, .08 * s), (.2 * s, .2 * s), (.08 * s, .27 * s), (.05 * s, .3 * s), (.0, .3 * s)])
    lathe(cream, (x, y, z), [(.29 * s, .005), (.27 * s, .07 * s), (.18 * s, .18 * s), (0, .24 * s)])
    cyl(brass, (x, y, z + .33 * s), .045 * s, .09 * s); cyl(brass, (x, y, z + 2), .01, 3.3, bevel=0); ball(bulb, (x, y, z + .06 * s), .085 * s)
    l = bpy.data.lights.new('lamp', 'POINT'); l.energy = lampw; l.color = (1, .72, .4); l.shadow_soft_size = .12
    o = bpy.data.objects.new('lamp', l); o.location = (x, y, z - .1); S.collection.objects.link(o)
lamp(-2.35, 5.2, 2.62, sage, 1.15); lamp(1.9, 5.5, 2.5, cream); lamp(3.9, 5.9, 2.55, sage)
# Plants
plant(-4.55, 7.72, .95, 'heart', 9, .3, .35, pr=.15, ph=.22); plant(-3.5, 7.74, .95, 'long', 12, .36, .2, pr=.12, ph=.2, p=terra)
plant(-.72, 7.35, 0, 'monstera', 13, .62, 1.1, pr=.27, ph=.48)
plant(1.5, 7.55, 0, 'heart', 15, .4, .95, pr=.22, ph=.42, p=sage)
plant(4.9, 7.72, .95, 'heart', 9, .28, .3, pr=.13, ph=.2)
def hanging(x, y, z):
    lathe(pot, (x, y, z), [(0, 0), (.1, .01), (.17, .1), (.17, .2), (.15, .2)]); 
    for a in (0, 2.1, 4.2): tube(cream, [(x + .16 * math.cos(a), y + .16 * math.sin(a), z + .2), (x, y, z + .85)], .006)
    cyl(cream, (x, y, z + 1.8), .006, 2, bevel=0)
    for i in range(8):
        a = i * .8; n = random.randint(3, 6); px, py, pz = x + .15 * math.cos(a), y + .15 * math.sin(a), z + .2; pts = [(x, y, z + .18), (px, py, pz + .05)]
        for k in range(n):
            q = (px + .06 * math.cos(a), py + .06 * math.sin(a), pz - .15 * k); pts.append(q)
            leaf('heart', random.choice([leafA, leafB]), q, (random.uniform(-1.2, -.5), 0, a - math.pi / 2 + random.uniform(-.6, .6)), .19)
        tube(leafC, pts, .007)
hanging(-.75, 7.3, 2.75); hanging(1.55, 7.5, 2.65)
# Stars and a moon for the evening sky
if mood == 'malam':
    star = mat('star', 'fff3c4', glow=3)
    for i in range(70): ball(star, (random.uniform(-9, 9), 15.5, random.uniform(2.6, 5.5)), random.uniform(.012, .03))
    ball(star, (-5.1, 15, 4.1), .33)
# Rain on the panes: short streaks and round drops
if mood == 'hujan':
    drop = mat('drop', 'dfeaf0', .15, glow=.35)
    for x, z, w, h in (holes[0], (dx, 1.0, .95, 1.6), *holes[2:]):
        for i in range(60):
            px, pz = x + random.uniform(-w / 2 + .08, w / 2 - .08), z + random.uniform(.1, h * .8); long = random.random() < .6
            ball(drop, (px, WALL + .07, pz), (.006, .006, random.uniform(.05, .13)) if long else (.016, .008, .02))
# Pictures
def frame(x, z, w, h, m, art):
    box(m, (x, WALL - .04, z), (w, .07, h), .025); box(cream, (x, WALL - .085, z), (w - .1, .02, h - .1), .005)
    if art == 'cup': ball(pink, (x, WALL - .1, z - .02), (.1, .02, .08)); ring(pink, (x + .11, WALL - .1, z), .035, .012, (math.pi / 2, 0, 0))
    elif art == 'sun': ball(honey, (x, WALL - .1, z + .03), (.1, .02, .1)); box(sage, (x, WALL - .1, z - .12), (w - .12, .02, .09), .01)
    else: leaf('heart', leafA, (x, WALL - .11, z - .12), (math.pi / 2, 0, 0), .26)
frame(-2.45, 2.35, .5, .62, wood, 'sun'); frame(-1.8, 2.1, .42, .5, sage, 'leaf'); frame(-1.78, 2.72, .36, .38, wood, 'cup')

# The barista's own side: a counter that runs out of the bottom of the view.
box(bar, (0, 1.0, 1.0), (9, 1.82, .1), .03)

# Light: sun from the garden, warm bounce from the bar.
def area(loc, target, size, energy, color):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = energy; l.size = size; l.color = color; o = bpy.data.objects.new('a', l); S.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = suns; sun.angle = .025; sun.color = sunc
o = bpy.data.objects.new('sun', sun); S.collection.objects.link(o); o.rotation_euler = Vector((.42, -1, -.84)).to_track_quat('-Z', 'Y').to_euler()
area((-2, -1.5, 3.8), (0, 7, 1.2), 4, 330 * fill, (1, .86, .7)); area((3, 2.5, 4.4), (0, 7, 1), 3.5, 130 * fill, (1, .8, .6)); area((0, 1.2, 3.2), (0, 1.3, 1), 2.5, 20 * fill, (1, .85, .65))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (*worldc, 1); next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = worlds

cam = bpy.data.cameras.new('c'); cam.lens = 30; cam.sensor_width = 36; cam.shift_y = -.028
cam.dof.use_dof = True; cam.dof.focus_distance = 2.6; cam.dof.aperture_fstop = 5
c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); c.location = (0, 0, EYE); c.rotation_euler = (math.pi / 2, 0, 0); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True; S.cycles.max_bounces = 6
S.render.threads_mode = 'FIXED'; S.render.threads = 9
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = 1672, 941, percent
S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = 0
S.render.image_settings.file_format = 'PNG'; S.render.filepath = out
bpy.ops.render.render(write_still=True)
