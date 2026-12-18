import bpy, math, sys
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=sys.argv[sys.argv.index('--')+1])
for o in bpy.data.objects:
    if o.name in sys.argv[sys.argv.index('--')+4:]: o.hide_render = True
scn = bpy.context.scene
scn.render.engine = 'BLENDER_WORKBENCH'; scn.display.shading.light = 'STUDIO'; scn.display.shading.show_cavity = True
scn.display.shading.color_type = 'OBJECT'
scn.render.film_transparent = False
w = bpy.data.worlds.new('W'); scn.world = w
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); scn.collection.objects.link(cam); scn.camera = cam
args = sys.argv[sys.argv.index('--')+2:]
mode = args[0] if args else 'face'
if mode == 'face':
    cd.type = 'ORTHO'; cd.ortho_scale = 0.34; cam.location = (0, -2, 1.46); cam.rotation_euler = (math.radians(90), 0, 0)
elif mode == 'front':
    cd.type = 'ORTHO'; cd.ortho_scale = 1.8; cam.location = (0, -5, 0.84); cam.rotation_euler = (math.radians(90), 0, 0)
scn.render.resolution_x, scn.render.resolution_y = 700, 700
scn.render.filepath = args[1]
bpy.ops.render.render(write_still=True)
