# Renders one counter ornament on a transparent background, with the helpers from kedai.py.
# blender -b --factory-startup -P tools/hiasan.py -- <output.png> <percent> <samples> <kucing|vas|radio|kaktus|kue>
import os, sys
item = sys.argv.pop()
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kedai.py'), encoding='utf8').read().split('# Shell.')[0])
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
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = 480, 480 * 3 // 4 if item != 'vas' else 480, percent
S.view_settings.view_transform = 'Standard'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = out
bpy.ops.render.render(write_still=True)
