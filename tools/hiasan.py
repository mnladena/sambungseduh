# Renders one counter ornament on a transparent background, with the helpers from kedai.py.
# blender -b --factory-startup -P tools/hiasan.py -- <output.png> <percent> <samples> <kucing|vas|radio|kaktus|kue|seduh|gramofon|salju|koki>
import os, sys
from mathutils import Matrix
item = sys.argv.pop()
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kedai.py'), encoding='utf8').read().split('# Shell.')[0])
# Glass that lets the picture's transparency through: clear in the middle, bright at the edge.
def thin(name, color, body, edge):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; L = t.links.new
    p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); o = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    p.inputs['Base Color'].default_value = lin(color); p.inputs['Roughness'].default_value = .08
    w = t.nodes.new('ShaderNodeLayerWeight'); w.inputs[0].default_value = .22; k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY_ADD'; k.inputs[1].default_value = edge; k.inputs[2].default_value = body
    x = t.nodes.new('ShaderNodeMixShader'); L(w.outputs['Facing'], k.inputs[0]); L(k.outputs[0], x.inputs[0]); L(t.nodes.new('ShaderNodeBsdfTransparent').outputs[0], x.inputs[1]); L(p.outputs[0], x.inputs[2]); L(x.outputs[0], o.inputs['Surface'])
    return m
def smooth(o):
    u = o.modifiers.new('u', 'SUBSURF'); u.levels = u.render_levels = 2; return o
# A soft highlight drawn on the glass.
def shine(at):
    m = mat('shine', 'ffffff', .4, glow=.9); x, y, z = at; tube(m, [(x - .03, y + .05, z - .13), (x - .035, y + .035, z - .05), (x + .01, y + .02, z + .03)], .014); ball(m, (x + .055, y + .025, z + .075), .017)
# A flared horn along a path. The rim is scalloped like a flower, with a second colour inside.
def horn(out_, in_, path, radii, lobes):
    N, M, D = 72, 12, len(path) - 1
    def at(u, seq):
        i = min(int(u), D - 1); f = u - i; p = [seq[max(0, min(D, i + k))] for k in (-1, 0, 1, 2)]
        return .5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * f ** 3)
    for m, shrink in ((out_, 1), (in_, .97)):
        v, fs, J = [], [], D * M
        for j in range(J + 1):
            u = j / M; c = at(u, path); d = (at(min(D, u + .05), path) - at(max(0, u - .05), path)).normalized(); side = d.cross(Vector((0, 0, 1))).normalized(); up = side.cross(d); r = at(u, radii) * shrink; w = max(0, u / D - .6) / .4
            for i in range(N): a = 2 * math.pi * i / N; q = r * (1 + .075 * w * w * abs(math.cos(lobes * a / 2)) - .05 * w); v.append(c + (side * math.cos(a) + up * math.sin(a)) * q + d * (.012 * (1 - shrink) / .03 + .03 * w * w * abs(math.cos(lobes * a / 2))))
        for j in range(J): fs += [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for i in range(N)]
        me = bpy.data.meshes.new('horn'); me.from_pydata(v, [], fs); o = bpy.data.objects.new('horn', me); S.collection.objects.link(o); add(o, m)
        if m == out_: o.modifiers.new('t', 'SOLIDIFY').thickness = .012
if item == 'kucing':
    fur = mat('fur', 'eea052', .75, .25, 22, color2='f2ad62', sss=.15); stripe = mat('stripe', 'c96f30', .75, .2, 22); milk = mat('milk', 'fff1da', .75, .2, 22, sss=.15); dark = mat('dark', '4a2418', .4); nose = mat('nose', 'ec7f78', .5)
    ball(fur, (.12, .1, .25), (.5, .32, .27)); ball(fur, (.42, .02, .2), (.24, .26, .2))
    for x, s in ((-.02, .262), (.16, .272), (.33, .262)): ring(stripe, (x, .1, .25), 1, .085, (0, math.pi / 2, 0), (s, s * 1.14, .32))
    ball(fur, (-.34, -.1, .29), (.285, .25, .24)); ball(milk, (-.36, -.27, .215), (.14, .11, .09))
    for s in (-1, 1):
        cyl(fur, (-.34 + s * .17, -.07, .52), .105, .2, r2=.02, bevel=.02, rot=(0, s * .32, 0)); cyl(nose, (-.34 + s * .172, -.115, .505), .06, .13, r2=.01, bevel=.01, rot=(.12, s * .32, 0))
        x = -.35 + s * .115; tube(dark, [(x + .05 * math.cos(a), -.325 - .012 * math.sin(a), .31 - .035 * math.sin(a)) for a in [math.pi * k / 8 for k in range(9)]], .011)
        ball(nose, (-.35 + s * .185, -.29, .235), (.038, .02, .025)); ball(milk, (-.3 + s * .13, -.31, .06), (.09, .12, .062))
        tube(dark, [(-.36 + s * .02, -.375, .2), (-.36 + s * .035, -.372, .185), (-.36 + s * .06, -.362, .195)], .007)
    ball(nose, (-.36, -.378, .235), (.026, .018, .018))
    for x in (-.4, -.34, -.28): tube(stripe, [(x, -.24, .5), (x, -.315, .44)], .017)
    tube(fur, [(.6, .1, .12), (.72, -.12, .08), (.55, -.33, .075), (.25, -.36, .075), (.06, -.34, .08)], .068); ball(milk, (.05, -.34, .08), .07)
elif item == 'vas':
    lathe(sage, (0, 0, 0), [(0, 0), (.15, 0), (.21, .08), (.22, .2), (.15, .34), (.1, .4), (.125, .45), (.1, .45)]); ring(cream, (0, 0, .2), .221, .012)
    for i, (x, z, m) in enumerate([(-.24, .78, pink), (0, .95, honey), (.25, .8, pink), (-.1, .68, cream), (.14, .66, honey)]):
        y = -.05 * (i % 2) - .03 * i; tube(leafC, [(0, 0, .42), (x * .4, y, .55), (x, y, z)], .012); k0 = i * .3
        for k in range(7): a = k0 + k * 2 * math.pi / 7; ball(m, (x + .085 * math.cos(a), y - .03, z + .085 * math.sin(a)), (.055, .025, .055))
        ball(coffee if m != cream else honey, (x, y - .055, z), (.045, .03, .045))
    for a, t in ((.5, .6), (2.6, .55), (1.2, .5), (-2.8, .6)): leaf('long', leafB if a > 1 else leafA, (0, -.04, .45), (.9, 0, a - math.pi / 2), t * .55)
elif item == 'kaktus':
    green = mat('green', '6fa25f', .6, .2, 16, sss=.1); spike = mat('spike', 'fff1da', .6); glass = mat('glass', '4a2418', .4)
    lathe(terra, (0, 0, 0), [(0, 0), (.2, 0), (.26, .28), (.3, .28), (.3, .36), (.25, .36), (.24, .32)]); cyl(soil, (0, 0, .32), .24, .03, bevel=0)
    ball(green, (0, 0, .62), (.23, .21, .34)); tube(green, [(.16, 0, .56), (.34, 0, .56), (.36, 0, .62), (.36, 0, .78)], .075); ball(green, (.36, 0, .79), .078); tube(green, [(-.16, 0, .66), (-.31, 0, .66), (-.33, 0, .72), (-.33, 0, .84)], .065); ball(green, (-.33, 0, .85), .068)
    for i in range(46):
        a, t = random.uniform(-2.9, -.25), random.uniform(-.7, .95); r = math.sqrt(1 - t * t) * 1.01; ball(spike, (.23 * r * math.cos(a), .21 * r * math.sin(a), .62 + .34 * t), (.009, .009, .016))
    for k in range(6): a = k * math.pi / 3; ball(pink, (.055 * math.cos(a), -.04 + .03 * math.sin(a), .98), (.05, .035, .045))
    ball(honey, (0, -.06, .99), .03)
    for s in (-1, 1): ball(glass, (s * .07, -.205, .64), (.018, .012, .022)); ball(pink, (s * .115, -.19, .585), (.026, .012, .016))
    tube(glass, [(-.03, -.215, .6), (0, -.222, .585), (.03, -.215, .6)], .007)
elif item == 'kue':
    sponge = mat('sponge', 'eab56c', .85, .3, 30); cocoa = mat('cocoa', '7a3f26', .5, .1, 12); berry = mat('berry', 'e0453f', .4, sss=.2)
    lathe(cream, (0, 0, 0), [(0, 0), (.2, 0), (.2, .03), (.07, .07), (.06, .2), (.12, .24), (.52, .25), (.54, .29), (.5, .28), (0, .28)])
    cyl(sponge, (0, 0, .36), .36, .15, bevel=.03); cyl(cream, (0, 0, .445), .365, .05, bevel=.02); cyl(sponge, (0, 0, .54), .36, .15, bevel=.03); cyl(cocoa, (0, 0, .635), .375, .06, bevel=.028)
    for i in range(13): a = i * 2 * math.pi / 13; h = random.uniform(.05, .13); ball(cocoa, (.36 * math.cos(a), .36 * math.sin(a), .62 - h / 2), (.045, .045, h))
    for i in range(8): a = i * math.pi / 4 + .2; x, y = .25 * math.cos(a), .25 * math.sin(a); ball(cream, (x, y, .69), (.07, .07, .045)); ball(cream, (x, y, .73), .04); ball(berry, (x, y, .79), (.045, .045, .055)); leaf('long', leafB, (x, y, .835), (.3, 0, a), .07)
elif item == 'seduh':
    glass = thin('glass', 'e4f2ee', .03, .62); brew = mat('brew', '6b2f17', .12); grounds = mat('grounds', '3c1c12', .9, .6, 60); paper = mat('paper', 'fff3de', .85, .15, 20, sss=.2); cord = mat('cord', '8a4527', .7)
    smooth(lathe(brew, (-.14, 0, 0), [(0, .02), (.28, .02), (.315, .08), (.29, .24), (.255, .3), (0, .3)])); ring(mat('foam', 'c98d55', .5), (-.14, 0, .3), .24, .012)
    smooth(lathe(glass, (-.14, 0, 0), [(0, 0), (.3, 0), (.345, .07), (.31, .26), (.2, .42), (.115, .53), (.14, .62), (.25, .86), (.3, .97)])); ring(glass, (-.14, 0, .97), .3, .014)
    smooth(lathe(paper, (-.14, 0, 0), [(.06, .56), (.13, .64), (.24, .86), (.3, 1.0), (.285, 1.0), (.22, .86)])); ball(grounds, (-.14, 0, .9), (.235, .235, .035)); ball(brew, (-.14, -.03, .925), (.1, .1, .015))
    smooth(lathe(woodz, (-.14, 0, 0), [(.12, .42), (.215, .42), (.175, .5), (.165, .54), (.175, .59), (.205, .66), (.14, .66)])); ring(cord, (-.14, 0, .535), .172, .017); ring(cord, (-.14, 0, .558), .174, .015)
    ball(honey, (-.12, -.2, .535), .036); tube(cord, [(-.12, -.2, .53), (-.15, -.215, .46), (-.16, -.24, .41)], .01); tube(cord, [(-.12, -.2, .53), (-.09, -.215, .47), (-.08, -.235, .42)], .01)
    smooth(lathe(sage, (.4, -.1, 0), [(0, 0), (.11, 0), (.125, .03), (.16, .12), (.175, .24), (.158, .24), (.145, .2)])); cyl(brew, (.4, -.1, .205), .148, .01, bevel=0); tube(sage, [(.55, -.1, .19), (.66, -.1, .2), (.66, -.1, .08), (.53, -.1, .07)], .024)
    for x, z in ((-.045, 0), (.045, 0)): ball(cream, (.4 + x, -.12, .213), (.055, .05, .006))
    ball(cream, (.4, -.165, .213), (.045, .05, .006))
    for x, y, r in ((.12, -.36, .4), (.25, -.42, 1.3), (.02, -.45, 2.3)):
        ball(coffee, (x, y, .035), (.055, .038, .034), (0, 0, r)); tube(soil, [(x + k * .048 * math.cos(r), y + k * .048 * math.sin(r) - .004, .068 - .022 * abs(k)) for k in (-1, -.4, .4, 1)], .005)
elif item == 'gramofon':
    rosy = mat('rosy', 'd9705c', .38, .06, 8, color2='e58a72', sss=.1); inner = mat('inner', 'f6c98a', .4, .06, 8); gold = mat('gold', 'e2a848', .28, metal=.55); vinyl = mat('vinyl', '2e1c1c', .25); dark = mat('dark', '4a2418', .5)
    box(woodz, (.06, 0, .035), (.86, .62, .07), .025); box(wood, (.06, 0, .17), (.76, .54, .22), .03); box(woodz, (.06, 0, .295), (.84, .6, .05), .022)
    for x in (-.26, .38):
        for y in (-.24,): ball(gold, (x, y - .01, .0), (.05, .05, .035))
    box(cream, (.06, -.272, .17), (.34, .012, .11), .008); 
    for k in range(5): a = k * 2 * math.pi / 5; ball(rosy, (.06 + .03 * math.cos(a), -.282, .17 + .03 * math.sin(a)), (.02, .01, .02))
    ball(honey, (.06, -.288, .17), (.016, .01, .016))
    for x in (-.24, .36): ball(gold, (x, -.27, .17), (.022, .014, .022))
    cyl(vinyl, (.02, -.02, .335), .255, .02, bevel=.006); cyl(gold, (.02, -.02, .322), .27, .016, bevel=.005); cyl(rosy, (.02, -.02, .348), .085, .008, bevel=.002); ball(gold, (.02, -.02, .36), .016)
    for r in (.13, .17, .21): ring(mat('groove', '513534', .3), (.02, -.02, .346), r, .0022)
    tube(gold, [(.43, 0, .18), (.52, 0, .18), (.52, -.05, .09)], .016); ball(rosy, (.52, -.07, .08), (.035, .05, .035))
    path = [Vector(p) for p in ((.34, .16, .33), (.38, .18, .5), (.33, .17, .68), (.18, .1, .79), (.02, -.02, .83), (-.14, -.16, .84), (-.22, -.235, .845))]
    horn(rosy, inner, path, (.026, .032, .044, .075, .135, .27, .4), 9)
    tube(gold, [(.34, .16, .5), (.3, .1, .44), (.2, .02, .42), (.12, 0, .39)], .016); ball(gold, (.12, 0, .375), (.035, .035, .025)); cyl(gold, (.34, .16, .33), .05, .05, bevel=.012)
elif item == 'salju':
    glass = thin('glass', 'dff1fa', .05, .6); snow = mat('snow', 'fffaf2', .8, .3, 14, sss=.3); wall = mat('wall', 'e58e69', .8, .2, 14); roof = mat('roof', '8f4a33', .7, .2, 16); lit = mat('lit', 'ffcb62', .5, glow=3.2); pine = mat('pine', '5c9468', .7, .25, 20); gold = mat('gold', 'e2a848', .28, metal=.55)
    smooth(lathe(woodz, (0, 0, 0), [(0, 0), (.4, 0), (.42, .03), (.42, .07), (.36, .1), (.33, .17), (.35, .2), (.35, .23), (0, .23)])); ring(gold, (0, 0, .215), .345, .014)
    box(gold, (0, -.375, .115), (.2, .03, .07), .012, (-.28, 0, 0)); ball(snow, (0, 0, .3), (.33, .33, .1)); ball(snow, (-.15, .05, .33), (.17, .17, .1))
    box(wall, (.03, .02, .47), (.27, .22, .24), .02)
    for s in (-1, 1): box(roof, (.03 + s * .085, .02, .635), (.24, .3, .032), .012, (0, s * .72, 0)); box(snow, (.03 + s * .088, .02, .66), (.215, .29, .035), .016, (0, s * .72, 0))
    for z, w in ((.6, .2), (.64, .12), (.67, .05)): box(wall, (.03, .02, z), (w, .2, .05), .008)
    box(roof, (.11, .07, .72), (.05, .05, .13), .008); ball(snow, (.11, .07, .79), (.04, .04, .02))
    box(roof, (.085, -.095, .43), (.08, .02, .15), .01); box(lit, (-.035, -.095, .485), (.085, .016, .085), .008); ball(lit, (.03, -.09, .61), (.024, .012, .024)); box(roof, (-.035, -.106, .485), (.008, .008, .085), 0); box(roof, (-.035, -.106, .485), (.085, .008, .008), 0); ball(gold, (.11, -.11, .43), .008)
    for x, y, k in ((-.2, -.02, 1), (.235, -.04, .72)):
        cyl(roof, (x, y, .38), .016, .08, bevel=0)
        for j in range(3): cyl(pine, (x, y, .42 + k * (.03 + j * .085)), k * (.1 - j * .024), k * .13, r2=.008, bevel=.008); ball(snow, (x, y - .01, .42 + k * (.075 + j * .085)), (k * (.055 - j * .014), k * (.055 - j * .014), .02))
    for i in range(34):
        a, t, r = random.uniform(0, 6.28), random.uniform(-.25, .95), random.uniform(.2, .94); q = math.sqrt(1 - t * t) * r * .37; ball(snow, (q * math.cos(a), q * math.sin(a) - .04, .58 + t * .36), random.uniform(.008, .015))
    ball(glass, (0, 0, .585), (.405, .405, .4)); shine((-.22, -.34, .76))
elif item == 'koki':
    glass = thin('glass', 'e8f6f6', .015, .6); water = thin('water', '7fd0d8', .06, .3); gold = mat('fish', 'e8601c', .35, .06, 20, color2='f07f2a', sss=.1); belly = mat('belly', 'ffe2b0', .45, sss=.25); fin = mat('fin', 'f59a3c', .4, sss=.2); white = mat('white', 'fffdf5', .3); dark = mat('dark', '33201c', .2); weed = mat('weed', '4f9a5e', .5, sss=.2)
    for i in range(70):
        a, r = random.uniform(0, 6.28), math.sqrt(random.random()) * .27; ball([cream, pink, honey, sage, terra][i % 5], (r * math.cos(a), r * math.sin(a), .07 + .05 * random.random() + r * r * .5), (random.uniform(.03, .045), random.uniform(.03, .045), .027))
    smooth(lathe(water, (0, 0, 0), [(0, .03), (.24, .035), (.36, .15), (.425, .33), (.41, .5), (.36, .6), (0, .6)]))
    smooth(lathe(glass, (0, 0, 0), [(0, 0), (.24, 0), (.37, .12), (.445, .32), (.43, .51), (.34, .67), (.31, .72), (.35, .78)])); ring(glass, (0, 0, .78), .35, .018)
    for x, y, h, t in ((.24, .08, .42, .06), (.29, .02, .3, .05), (.19, .14, .33, -.05), (-.28, .1, .25, -.04)):
        tube(weed, [(x, y, .1), (x + t, y, .1 + h * .35), (x - t, y, .1 + h * .7), (x + t * .5, y, .1 + h)], .013)
        for k in range(5): leaf('long', leafB if k % 2 else weed, (x + t * (.5 - k % 2), y, .16 + h * k / 5.5), (.5, 0, 1.3 if k % 2 else -1.3), .12)
    others = set(S.objects)
    ball(gold, (-.03, -.1, .36), (.185, .13, .145)); ball(belly, (-.05, -.115, .315), (.145, .115, .095)); ball(gold, (-.15, -.11, .39), (.1, .105, .1))
    for s in (-1, 1): ball(white, (-.165 + .035 * s, -.12 + s * -.085, .415), (.046, .036, .046)); 
    ball(dark, (-.137, -.238, .415), (.027, .014, .03)); ball(white, (-.147, -.25, .427), (.008, .005, .009)); ball(pink, (-.19, -.208, .36), (.024, .012, .016)); tube(dark, [(-.247, -.13, .365), (-.235, -.17, .35), (-.215, -.185, .355)], .007)
    for z, r, l in ((.44, .6, .25), (.38, .05, .28), (.31, -.5, .24)): ball(fin, (.13 + .5 * l * math.cos(r), -.08, .36 + .5 * l * math.sin(r)), (l * .58, .018, .062), (0, -r, 0))
    ball(fin, (-.02, -.1, .515), (.1, .018, .06), (0, .25, 0)); ball(fin, (-.02, -.235, .31), (.07, .016, .042), (.3, .5, 0)); ball(fin, (.03, -.16, .235), (.05, .014, .045), (0, .6, 0))
    for x in range(3):
        for z in range(2): ring(fin, (-.0 + x * .05 + z * .025, -.222 + x * .012, .385 - z * .05), .022, .004, (math.pi / 2, 0, .1))
    # The fish is modelled large, then shrunk as a whole so it has room to swim.
    bpy.context.view_layer.update(); mid = Vector((.02, -.12, .4))
    for o in set(S.objects) - others: o.matrix_world = Matrix.Translation(mid) @ Matrix.Scale(.6, 4) @ Matrix.Translation(-Vector((.03, -.1, .36))) @ o.matrix_world
    for x, z, r in ((-.26, .46, .018), (-.24, .525, .013), (-.275, .57, .016)): ball(glass, (x, -.14, z), r); ball(white, (x - .004, -.14 - r, z + .005), r * .3)
    shine((-.27, -.345, .5))
else:
    box(sage, (0, 0, .3), (.95, .34, .54), .1); box(cream, (-.18, -.165, .29), (.48, .04, .4), .07); cyl(honey, (.3, -.19, .4), .085, .06, bevel=.015, rot=(math.pi / 2, 0, 0)); cyl(cream, (.3, -.18, .19), .05, .05, bevel=.012, rot=(math.pi / 2, 0, 0))
    for k in range(5): box(wood, (-.18, -.187, .17 + k * .06), (.36, .02, .022), .008)
    box(mat('dark', '4a2418', .5), (.3, -.215, .43), (.012, .03, .05), .003)
    tube(wood, [(-.38, 0, .52), (-.36, 0, .74), (.36, 0, .74), (.38, 0, .52)], .028); cyl(brass, (.3, .1, .75), .008, .5, bevel=0, rot=(0, .35, 0)); ball(brass, (.386, .1, .985), .022)
    for s in (-1, 1): ball(woodz, (s * .33, 0, .025), (.06, .1, .04))
bpy.ops.mesh.primitive_plane_add(size=6); last().is_shadow_catcher = True
def area(loc, size, energy, color):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = energy; l.size = size; l.color = color; o = bpy.data.objects.new('a', l); S.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, .3)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
area((-2, -1.5, 2.6), 1.2, 95, (1, .88, .7)); area((2, -2.4, 1.3), 2, 32, (1, .8, .66)); area((.5, 2, 2), 1, 40, (1, .8, .5))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
n = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); n.inputs[0].default_value = (1, .85, .72, 1); n.inputs[1].default_value = .45
cam = bpy.data.cameras.new('c'); cam.lens = 70; c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); c.location = (0, -3.6, 1.15)
c.rotation_euler = (Vector((.04, 0, .41)) - c.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.render.film_transparent = True
S.render.threads_mode = 'FIXED'; S.render.threads = 4
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = 480, 360 if item in ('kucing', 'radio', 'kaktus', 'kue') else 480, percent
S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = out
bpy.ops.render.render(write_still=True)
