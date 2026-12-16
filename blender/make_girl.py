# Builds the desk character as smooth Blender meshes, one object per body part, authored in the
# local frame of the joint it attaches to. index.html parents each piece onto the matching pivot.
# Names: <frame>__<part>   frames: me, head, arm, fore, hip, knee
# three.js (x,y,z) == blender (x,-z,y)
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/out'
bpy.ops.wm.read_factory_settings(use_empty=True)
def T(x, y, z): return Vector((x, -z, y))
def mat(name, col, rough=.6, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = [int(col[i:i+2], 16) / 255 for i in (1, 3, 5)]; c = [(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
SKIN = mat('skin', '#d9a37e', .55); TOP = mat('top', '#8c1220', .7); SKIRT = mat('skirt', '#76101b', .75); SHOE = mat('shoe', '#16161a', .35)
HAIR = mat('hair', '#2a170f', .55); GOLD = mat('gold', '#e3b44f', .25, 1.0); LIP = mat('lip', '#b3263a', .35); NAIL = mat('nail', '#d98a8a', .3)
WHITE = mat('white', '#f4f1ec', .25); IRIS = mat('iris', '#4a2a18', .25); BLACK = mat('black', '#0b0706', .2); BELT = mat('belt', '#1b1b20', .5)
parts = []
def finish(o, m, subsurf=2):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    if subsurf:
        md = o.modifiers.new('s', 'SUBSURF'); md.levels = subsurf; md.render_levels = subsurf
    parts.append(o); return o
def tube(name, path, m, seg=28, ref=(0, 1, 0), subsurf=1, cap=True):
    """path: list of (point (three coords), rx, ry). Lofted elliptical tube with pole caps."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []; n = len(path)
    pts = [Vector(T(*p[0])) for p in path]
    for i, (pt, (_, rx, ry)) in enumerate(zip(pts, path)):
        d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized(); r = Vector(T(*ref)) if abs(d.dot(Vector(T(*ref)).normalized())) < .95 else Vector((1, 0, 0))
        u = d.cross(r).normalized(); v = d.cross(u).normalized(); ring = []
        for k in range(seg):
            a = k / seg * math.tau; ring.append(bm.verts.new(pt + u * math.cos(a) * rx + v * math.sin(a) * ry))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(seg): bm.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
    if cap:
        for ring, pt, sgn in ((rings[0], pts[0], -1), (rings[-1], pts[-1], 1)):
            c = bm.verts.new(pt + (pts[1] - pts[0]).normalized() * sgn * (-.0 if False else 0) * 0)
            for k in range(seg):
                a, b = ring[k], ring[(k + 1) % seg]; bm.faces.new((a, b, c) if sgn > 0 else (b, a, c))
    bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return finish(o, m, subsurf)
def ball(name, c, r, sc, m, subsurf=2, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=32, ring_count=20, location=T(*c)); o = bpy.context.active_object; o.name = name
    o.scale = (sc[0], sc[2], sc[1]); o.rotation_euler = rot; bpy.ops.object.transform_apply(scale=True, rotation=True, location=False)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); parts.append(o); return o
def torus(name, c, R, r, m, axis_rot):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=32, minor_segments=8, location=T(*c), rotation=axis_rot); o = bpy.context.active_object; o.name = name
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(m); parts.append(o); return o
def P(y, rx, rz, cz=0, x=0): return ((x, y, cz), rx, rz)

# ---------------- torso, neck, skirt (me frame)
tube('me__top', [P(1.30, .02, .02, .09), P(1.31, .205, .165, .085), P(1.45, .205, .155, .09), P(1.62, .255, .185, .095), P(1.78, .30, .215, .085), P(1.92, .335, .19, .09), P(1.99, .25, .15, .1), P(2.05, .12, .1, .1), P(2.08, .02, .02, .1)], TOP, subsurf=2)
tube('me__skirt', [P(1.43, .02, .02, -.04), P(1.42, .27, .235, -.04), P(1.33, .33, .3, -.04), P(1.15, .43, .39, -.04), P(.98, .50, .45, -.04), P(.88, .545, .5, -.04), P(.87, .53, .485, -.04), P(.865, .02, .02, -.04)], SKIRT, seg=40, subsurf=2)
tube('me__belt', [P(1.36, .02, .02, .06), P(1.37, .262, .222, .065), P(1.42, .262, .222, .065), P(1.43, .02, .02, .06)], BELT, subsurf=1)
ball('me__bustL', (-.115, 1.77, -.105), .095, (1, 1, .9), TOP); ball('me__bustR', (.115, 1.77, -.105), .095, (1, 1, .9), TOP)
tube('me__neck', [P(1.95, .09, .085, .1), P(2.1, .068, .065, .1), P(2.25, .062, .06, .1), P(2.34, .07, .068, .09)], SKIN, subsurf=1)
ball('me__neckline', (0, 1.975, -.085), .12, (1, .62, .32), SKIN)
# ---------------- arms: sleeve + puff shoulder (arm frame), forearm, hand (fore frame). authored for the LEFT arm
ELBOW = Vector((0, -.55, -.1)); FORE = Vector((0, -.03, -.42))
ball('arm__puff', (0, .0, 0), .13, (1, 1, 1), TOP)
tube('arm__sleeve', [((0, -.02, 0), .085, .085), ((0, -.2, -.04), .085, .08), ((0, -.42, -.08), .072, .068), ((ELBOW.x, ELBOW.y, ELBOW.z), .066, .064)], TOP, subsurf=1)
ball('arm__elbow', tuple(ELBOW), .066, (1, 1, 1), TOP)
tube('fore__forearm', [((0, 0, 0), .06, .058), ((0, -.012, -.15), .056, .052), ((0, -.022, -.3), .048, .042), ((FORE.x, FORE.y, FORE.z), .041, .034)], SKIN, subsurf=1)
torus('fore__bracelet', tuple(FORE * .9), .047, .0065, GOLD, (math.radians(90) + math.atan2(-FORE.y, -FORE.z) * 0, 0, 0))
# hand frame: f=finger dir, s=side(+x = thumb side for left hand), u=up
f = FORE.normalized(); up = Vector((0, 1, 0)); s = Vector((1, 0, 0)); u = (up - f * up.dot(f)).normalized()
def H(x, y, z): return Vector((0, 0, 0)) + s * x + f * y + u * z + FORE      # hand-space -> fore frame (three coords as Vector)
def hp(x, y, z, rx, ry): p = H(x, y, z); return ((p.x, p.y, p.z), rx, ry)
tube('fore__palm', [hp(0, -.01, 0, .05, .03), hp(0, .02, 0, .056, .031), hp(0, .08, .0, .062, .026), hp(0, .14, -.004, .058, .021), hp(0, .165, -.01, .05, .015)], SKIN, ref=(1, 0, 0), subsurf=2)
fingers = [(-.043, .105, .0095, .02), (-.0145, .125, .0105, .025), (.0145, .132, .0108, .03), (.043, .115, .0102, .035)]   # x, length, radius, curl
for i, (fx, L, r, curl) in enumerate(fingers):
    pts = []; y = .15; z = -.006; ang = 0; seg_len = L / 3
    pts.append(hp(fx, y - .01, z, r * 1.1, r * 1.0))
    for k in range(3):
        ang += curl * (k + 1.2) * 1.3; y += seg_len * math.cos(ang); z -= seg_len * math.sin(ang)
        pts.append(hp(fx, y, z, r * (1 - k * .06), r * (.95 - k * .05)))
    pts.append(hp(fx, y + .004, z - .001, r * .55, r * .5))
    tube('fore__finger%d' % i, pts, SKIN, seg=12, ref=(1, 0, 0), subsurf=1)
    ball('fore__nail%d' % i, tuple(H(fx, y - .003, z + r * .65)), r * .72, (1, 1.2, .35), NAIL, subsurf=0, rot=(0, 0, 0))
th = [hp(.045, .03, .002, .021, .02), hp(.062, .07, -.002, .019, .018), hp(.07, .105, -.012, .0165, .0155), hp(.062, .135, -.026, .0148, .014), hp(.05, .152, -.038, .008, .008)]
tube('fore__thumb', th, SKIN, seg=12, ref=(0, 1, 0), subsurf=1)
# ---------------- legs (hip frame: thigh; knee frame: shin, shoe)
tube('hip__thigh', [P(0.0, .02, .02), P(-.02, .155, .15), P(-.2, .14, .135), P(-.4, .12, .115), P(-.56, .108, .105), P(-.58, .02, .02)], SKIN, subsurf=1)
tube('knee__shin', [P(.0, .02, .02), P(-.02, .102, .1), P(-.12, .097, .095, .005), P(-.26, .1, .105, .028), P(-.45, .078, .08, .01), P(-.7, .052, .052), P(-.84, .042, .042), P(-.9, .04, .04)], SKIN, subsurf=1)
ball('knee__kneecap', (0, 0, -.02), .102, (1, 1, 1), SKIN)
tube('knee__shoe', [((0, -.93, .06), .033, .03), ((0, -.94, -.0), .045, .036), ((0, -.955, -.1), .052, .03), ((0, -.97, -.2), .038, .02), ((0, -.972, -.235), .02, .012)], SHOE, ref=(0, 1, 0), subsurf=1)
tube('knee__heel', [((0, -.935, .055), .017, .015), ((0, -.99, .058), .011, .011)], SHOE, seg=10, subsurf=0)
# ---------------- head (head frame, origin = head centre, face towards -z)
tube('head__skull', [P(-.305, .03, .03, -.14), P(-.28, .1, .09, -.12), P(-.2, .17, .16, -.08), P(-.1, .225, .215, -.03), P(0, .265, .255, 0), P(.12, .272, .265, .005), P(.22, .245, .245, .01), P(.3, .17, .18, .015), P(.345, .05, .06, .015)], SKIN, seg=36, subsurf=2)
ball('head__nose', (0, -.058, -.285), .03, (.8, 1.3, 1.2), SKIN)
ball('head__noseBridge', (0, -.01, -.262), .022, (.7, 2.0, 1.0), SKIN)
ball('head__lipU', (0, -.148, -.252), .03, (1.5, .42, .55), LIP); ball('head__lipL', (0, -.169, -.246), .031, (1.45, .5, .6), LIP)
ball('head__cheekL', (-.135, -.08, -.215), .07, (1, 1, .6), SKIN); ball('head__cheekR', (.135, -.08, -.215), .07, (1, 1, .6), SKIN)
for sx, n in ((-1, 'L'), (1, 'R')):
    ex, ey, ez = sx * .105, .03, -.232
    ball('head__eyeWhite' + n, (ex, ey, ez), .052, (1, 1.02, .75), WHITE, subsurf=0)
    ball('head__eyeIris' + n, (ex, ey, ez - .028), .036, (1, 1, .5), IRIS, subsurf=0)
    ball('head__eyePupil' + n, (ex, ey, ez - .043), .0185, (1, 1, .4), BLACK, subsurf=0)
    ball('head__eyeGlint' + n, (ex + sx * -.012, ey + .014, ez - .052), .007, (1, 1, .5), WHITE, subsurf=0)
    arc = [((sx * (.105 + dx), .078 + .026 * math.cos(dx / .06 * math.pi / 2), -.262 + .018 * (1 - abs(dx) / .06) * 0 - abs(dx) * .06), .0045, .005) for dx in (-.06, -.03, 0, .03, .06)]
    tube('head__lash' + n, arc, BLACK, seg=8, ref=(0, 0, 1), subsurf=0, cap=True)
    brow = [((sx * (.105 + dx), .125 + .016 * math.cos(dx / .07 * math.pi / 2) + sx * dx * .08, -.245 - abs(dx) * .1), .0065, .006) for dx in (-.07, -.035, 0, .035, .07)]
    tube('head__brow' + n, brow, HAIR, seg=8, ref=(0, 0, 1), subsurf=0)
    ball('head__ear' + n, (sx * .268, -.01, .0), .04, (.35, 1.1, .7), SKIN)
    torus('head__ring' + n, (sx * .285, -.075, .0), .042, .0065, GOLD, (0, math.radians(90), 0)); ball('head__stud' + n, (sx * .275, -.032, 0), .013, (1, 1, 1), GOLD, subsurf=0)
# hair: solid base cap + curls
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=24, location=T(0, .035, .085)); cap = bpy.context.active_object; cap.name = 'head__hairCap'
cap.scale = (.292, .292 * .98, .345); bpy.ops.object.transform_apply(scale=True)
for p in cap.data.polygons: p.use_smooth = True
cap.data.materials.append(HAIR); parts.append(cap)
random.seed(7)
def curl(name, start, drop, radius, turns, tilt=(0, 0), r=.021):
    pts = []; N = 34
    for i in range(N):
        t = i / (N - 1); a = t * turns * math.tau + random.random() * .0
        x = start[0] + tilt[0] * t + math.cos(a) * radius * (1 - t * .25)
        z = start[2] + tilt[1] * t + math.sin(a) * radius * (1 - t * .25)
        y = start[1] - drop * t
        pts.append(T(x, y, z))
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(N - 1)
    for i, p in enumerate(pts): sp.points[i].co = (p.x, p.y, p.z, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); o.data.materials.append(HAIR); parts.append(o); return o
for i in range(95):
    th_ = random.uniform(-math.pi * .95, math.pi * .95) + math.pi / 2     # around the head, skipping the face
    phi = random.uniform(.25, 1.25)
    R = .285
    sx_ = math.cos(th_) * math.sin(phi) * R; sz_ = math.sin(th_) * math.sin(phi) * R * 1.0 + .06; sy_ = math.cos(phi) * R * 1.15 + .02
    if sz_ < -.12 and sy_ < .24: continue
    side = 1 if sx_ >= 0 else -1
    curl('head__curl%d' % i, (sx_, sy_, sz_), random.uniform(.25, .75) if sy_ > -.05 else .3, random.uniform(.03, .05), random.uniform(2.5, 5.5), (side * .02, .05), r=random.uniform(.02, .03))
for i, (x, y, z) in enumerate([(-.2, .27, -.19), (-.07, .31, -.21), (.08, .31, -.21), (.2, .26, -.19), (.27, .12, -.1), (-.27, .12, -.1)]):
    curl('head__fringe%d' % i, (x, y, z), .16, .028, 2.2, (x * .2, .0), r=.026)

# ---------------- export
for o in list(bpy.data.objects):
    if o.type == 'CURVE':
        bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.select_all(action='DESELECT')
for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.wm.save_as_mainfile(filepath=OUT + '.blend')
bpy.ops.export_scene.gltf(filepath=OUT + '.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_materials='EXPORT', export_cameras=False, export_lights=False)
print('PARTS', len(parts))
