# Renders the parts of a drink. minuman.mjs stacks and tints them, so every recipe gets its own picture.
# blender -b --factory-startup -P tools/minuman.py -- <folder> 100 <samples> minuman
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hiasan.py'), encoding='utf8').read().split("if item == 'kucing':")[0]
exec(src.replace('os.path.abspath(__file__)', repr(os.path.abspath(__file__))))
white = mat('white', 'ffffff', .35, .05, 8); soft = mat('soft', 'fffaf0', .7, .12, 14, sss=.3); glass = thin('glass', 'f3fbfa', .02, .55); icy = thin('icy', 'eef8fc', .42, .5)
cocoa = mat('cocoa', '5a2b1c', .4); red = mat('red', 'e0352f', .35, sss=.2); seed = mat('seed', 'ffdf8a', .5); sugar = mat('sugar', 'b9621f', .6, .25, 40, color2='d07c2e')
parts, TOP = {}, .84
R = lambda z: .245 + .125 * z                       # inner radius of the glass at a height
def part(name):
    def run(build):
        before = set(S.objects); build(); parts[name] = set(S.objects) - before
    return run
@part('alas')
def _():
    cyl(mat('cloth', 'd2d2d2', .9, .3, 40), (0, 0, -.045), .54, .06, bevel=.025, seg=96)
    for i in range(36): a = i * math.pi / 18; o = ball(soft, (.47 * math.cos(a), .47 * math.sin(a), -.012), (.03, .009, .008), (0, 0, a + math.pi / 2))
@part('isi')
def _(): smooth(lathe(white, (0, 0, 0), [(0, .05), (R(.05) - .03, .05), (R(.09), .09), (R(.4), .4), (R(TOP - .02), TOP - .02), (R(TOP) - .01, TOP), (0, TOP)]))
@part('kaca')
def _():
    smooth(lathe(glass, (0, 0, 0), [(0, 0), (.25, 0), (.272, .04), (R(.3) + .022, .3), (R(.7) + .022, .7), (R(1) + .022, 1.0)]))
    ring(glass, (0, 0, 1.0), R(1) + .012, .016); ring(glass, (0, 0, .03), .25, .022)
    m = mat('shine', 'ffffff', .4, glow=.9); tube(m, [(-.24, -.245, .3), (-.262, -.262, .52), (-.275, -.275, .68)], .015); ball(m, (-.283, -.28, .77), .017)
@part('es')
def _():
    for x, y, z, r in ((-.15, -.1, .87, (.3, .5, .4)), (.13, -.13, .85, (-.4, .25, 1.1)), (.02, .13, .9, (.5, -.3, .2))): box(icy, (x, y, z), (.21, .21, .21), .045, r)
@part('krim')
def _():
    for i in range(260):
        t = i / 259; a = t * 6.283 * 3.1; r = .225 * (1 - t) ** .85; ball(soft, (r * math.cos(a), r * math.sin(a), .87 + .4 * t ** 1.1), .125 * (1 - t) ** .7 * min(1, .35 + t * 9) + .018)
@part('tabur')
def _():
    for a, t in ((-2.3, .12), (-1.7, .3), (-1.1, .1), (-.7, .33), (-2.0, .52), (-1.3, .55), (-2.7, .36), (-1.5, .05), (-.3, .14)): r = .33 * (1 - t) + .02; box(cocoa, (r * math.cos(a), r * math.sin(a), .93 + .33 * t), (.05, .035, .045), .01, (a, t * 3, a))
@part('cokelat')
def _():
    e = bpy.data.objects.new('e', None); S.collection.objects.link(e); made = [box(cocoa, (0, 0, 0), (.26, .05, .4), .015)] + [box(cocoa, (x, -.03, z), (.1, .025, .1), .012) for x in (-.06, .06) for z in (-.125, 0, .125)]
    for o in made: o.parent = e
    e.location = (.2, .08, 1.07); e.rotation_euler = (-.12, .35, -.2)
@part('stroberi')
def _():
    e = bpy.data.objects.new('e', None); S.collection.objects.link(e); made = [smooth(lathe(red, (0, 0, 0), [(0, -.17), (.05, -.15), (.115, -.02), (.12, .05), (.07, .1), (0, .1)]))]
    for k in range(22): z = -.11 + .17 * ((k * .7549) % 1); a = -math.pi + math.pi * ((k * .5698) % 1); q = .125 - .55 * max(0, -.02 - z); made.append(ball(seed, (q * math.cos(a), q * math.sin(a), z), (.008, .006, .012)))
    for k in range(6): made.append(leaf('long', leafB, (0, 0, .11), (.1, 0, k * 1.05), .17))
    for o in made: o.parent = e
    e.location = (-.3, -.2, 1.02); e.rotation_euler = (.15, -.35, 0); e.scale = (1.25,) * 3
@part('aren')
def _(): box(sugar, (-.34, -.36, .05), (.17, .15, .13), .03, (0, 0, .4)); box(sugar, (-.19, -.47, .035), (.13, .12, .1), .026, (0, 0, -.35))
@part('biji')
def _():
    for x, y, r in ((.27, -.42, .5), (.4, -.31, 1.5)):
        ball(coffee, (x, y, .045), (.095, .062, .058), (0, 0, r)); tube(soil, [(x + k * .085 * math.cos(r), y + k * .085 * math.sin(r) - .012, .103 - .035 * abs(k)) for k in (-1, -.4, .4, 1)], .008)
@part('sedotan')
def _():
    o = cyl(white, (.21, .1, .88), .042, 1.15, bevel=.008, rot=(0, .17, 0)); cyl(soil, (.3075, .1, 1.4565), .03, .004, bevel=0, rot=(0, .17, 0))
@part('uap')
def _():
    w = mat('steam', 'fffaf2', .9, glow=.35)
    for x, h in ((-.14, .28), (.01, .38), (.16, .28)): tube(w, [(x, 0, .98), (x + .06, 0, 1.0 + h * .3), (x - .05, 0, 1.0 + h * .65), (x + .03, 0, 1.0 + h)], .02)
def area(loc, size, energy, color):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = energy; l.size = size; l.color = color; o = bpy.data.objects.new('a', l); S.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector((0, 0, .5)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
area((-2, -1.8, 2.6), 1.4, 52, (1, .94, .85)); area((2, -2.4, 1.3), 2, 20, (1, .9, .8)); area((.5, 2, 2.4), 1, 26, (1, .9, .75))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
n = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); n.inputs[0].default_value = (1, .93, .86, 1); n.inputs[1].default_value = .42
# minuman.mjs repeats these numbers: 1.72 units across, centre .66 high, camera 16 degrees up.
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1.72; c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); e = math.radians(16)
c.location = (0, -4 * math.cos(e), .66 + 4 * math.sin(e)); c.rotation_euler = (math.pi / 2 - e, 0, 0); S.camera = c
S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.render.film_transparent = True; S.render.threads_mode = 'FIXED'; S.render.threads = 6
S.render.resolution_x = S.render.resolution_y = 400; S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
S.render.use_persistent_data = True
for name in parts:
    for other, objs in parts.items():
        # Ice, straw and chocolate stand in the drink, which hides their lower half.
        hold = other == 'isi' and name in ('es', 'sedotan', 'cokelat')
        for o in objs: o.hide_render = not (other == name or hold); o.is_holdout = hold
    S.render.filepath = os.path.join(out, 'd-' + name + '.png'); bpy.ops.render.render(write_still=True)
