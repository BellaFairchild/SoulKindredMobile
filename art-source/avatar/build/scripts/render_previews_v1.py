import bpy, math, sys, os
from mathutils import Vector
OUT = '/workspace/soulkindred/avatar-build/previews/v1'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath='/workspace/soulkindred/avatar-build/lilac_v1_draft.blend')
scn = bpy.context.scene; R = math.radians
scn.render.engine = 'BLENDER_EEVEE_NEXT'; scn.eevee.taa_render_samples = 32
scn.view_settings.view_transform = 'Standard'; scn.render.film_transparent = True; scn.render.resolution_percentage = 100
w = bpy.data.worlds.new('W'); scn.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.75, 0.78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
def sun(name, rot, e):
    l = bpy.data.lights.new(name, 'SUN'); l.energy = e; l.angle = R(20); o = bpy.data.objects.new(name, l); scn.collection.objects.link(o); o.rotation_euler = [R(a) for a in rot]
sun('key', (50, 0, -25), 2.6); sun('fill', (60, 0, 60), 0.8); sun('rim', (110, 0, 180), 1.2)
cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); scn.collection.objects.link(cam); scn.camera = cam
def shot(name, loc, rot, ortho=True, scale=1.8, res=(600, 1000), lens=85, frame=1, keys=None):
    scn.frame_set(frame)
    head = bpy.data.objects['Head']
    for k, v in (keys or {}).items(): head.data.shape_keys.key_blocks[k].value = v
    cam_d.type = 'ORTHO' if ortho else 'PERSP'; cam_d.ortho_scale = scale; cam_d.lens = lens
    cam.location = loc; cam.rotation_euler = [R(a) for a in rot]
    scn.render.resolution_x, scn.render.resolution_y = res
    scn.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    for k in (keys or {}): head.data.shape_keys.key_blocks[k].value = 0
which = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['all']
if 'all' in which or 'body' in which:
    shot('front', (0, -5, 0.84), (90, 0, 0)); shot('side', (-5, 0, 0.84), (90, 0, -90)); shot('back', (0, 5, 0.84), (90, 0, 180))
if 'all' in which or 'face' in which:
    shot('face_closeup', (0, -1.06, 1.475), (90, 0, 0), ortho=False, res=(800, 800))
    shot('face_threequarter', (-0.6, -0.88, 1.48), (90, 0, -34), ortho=False, res=(800, 800))
if 'all' in which or 'expr' in which:
    shot('face_blink_frame100', (0, -0.8, 1.455), (90, 0, 0), ortho=False, res=(600, 600), frame=100)
    shot('face_smile', (0, -0.8, 1.455), (90, 0, 0), ortho=False, res=(600, 600), keys={'smile': 1.0})
