import bpy, math, sys
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]; VIEW = sys.argv[sys.argv.index('--') + 2] if len(sys.argv) > sys.argv.index('--') + 2 else 'front'
bpy.ops.wm.open_mainfile(filepath=OUT + '.blend')
def T(x, y, z): return Vector((x, -z, y))
OFF = {'me': (0, 0, 0), 'head': (0, 2.46, .1), 'arm': (-.38, 1.97, .1), 'fore': (-.38, 1.97 - .55, .1 - .1), 'hip': (-.15, 1.04, -.03), 'knee': (-.15, 1.04 - .56, -.03)}
orig = [o for o in bpy.data.objects if '__' in o.name]
for o in orig:
    fr = o.name.split('__')[0]; off = Vector(T(*OFF[fr]))
    if fr in ('arm', 'fore', 'hip', 'knee'):
        m = o.copy(); m.data = o.data; bpy.context.scene.collection.objects.link(m)
        m.location = Vector((-(o.location.x), o.location.y, o.location.z)) + Vector((-off.x, off.y, off.z)); m.scale.x = -1
        for md in o.modifiers: pass
    o.location = o.location + off
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = False
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
if VIEW == 'front': cam.data.ortho_scale = 3.2; cam.location = (0, 8, 1.4); cam.rotation_euler = (math.radians(90), 0, math.pi); sc.render.resolution_x = 700; sc.render.resolution_y = 1000
elif VIEW == 'face': cam.data.ortho_scale = .9; cam.location = (0, 8, 2.56); cam.rotation_euler = (math.radians(90), 0, math.pi); sc.render.resolution_x = 800; sc.render.resolution_y = 800
elif VIEW == 'hand': cam.data.ortho_scale = .5; cam.location = (-.42, 8, 1.2); cam.rotation_euler = (math.radians(90), 0, math.pi); sc.render.resolution_x = 700; sc.render.resolution_y = 700
else: cam.data.ortho_scale = 3.2; cam.location = (7, 5, 3); cam.rotation_euler = (math.radians(75), 0, math.radians(125)); sc.render.resolution_x = 700; sc.render.resolution_y = 1000
sc.render.filepath = OUT + '_' + VIEW + '.png'; bpy.ops.render.render(write_still=True)
