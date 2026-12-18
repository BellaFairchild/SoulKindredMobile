# Checks: loop start == loop end, and a stress pose render to test the automatic weights.
import bpy, math, json
from mathutils import Quaternion, Vector
bpy.ops.wm.open_mainfile(filepath='/workspace/soulkindred/avatar-build/lilac_v0_draft.blend')
scn = bpy.context.scene; rig = bpy.data.objects['Lilac_Rig']; dg = bpy.context.evaluated_depsgraph_get()
def snapshot():
    out = []
    for name in ('Hoodie', 'Head', 'Body'):
        ob = bpy.data.objects[name].evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ob.to_mesh(); out += [v.co.copy() for v in me.vertices]; ob.to_mesh_clear()
    return out
res = {}
scn.frame_set(1); a = snapshot(); scn.frame_set(151); b = snapshot(); scn.frame_set(76); c = snapshot(); scn.frame_set(100); d = snapshot()
res['max_move_frame1_vs_151_mm'] = max((p-q).length for p, q in zip(a, b))*1000
res['max_move_frame1_vs_76_mm'] = max((p-q).length for p, q in zip(a, c))*1000
res['max_move_frame1_vs_100_blink_mm'] = max((p-q).length for p, q in zip(a, d))*1000
print('LOOP', json.dumps(res))
# stress pose
for tr in rig.animation_data.nla_tracks: tr.mute = True
scn.frame_set(1)
pb = rig.pose.bones
def rot(bn, axis, deg):
    b = rig.data.bones['mixamorig:'+bn]; M = b.matrix_local.to_quaternion()
    pb['mixamorig:'+bn].rotation_quaternion = M.inverted() @ Quaternion(Vector(axis), math.radians(deg)) @ M
rot('LeftArm', (0, 1, 0), -50); rot('RightForeArm', (1, 0, 0), -60); rot('LeftUpLeg', (1, 0, 0), 40); rot('LeftLeg', (1, 0, 0), -50)
rot('Head', (0, 0, 1), 25); rot('Spine1', (0, 1, 0), 8)
for f in ('Index', 'Middle', 'Ring', 'Pinky'):
    for k in (1, 2, 3): rot('RightHand%s%d' % (f, k), (0, 1, 0), 30)
scn.render.engine = 'BLENDER_WORKBENCH'; scn.display.shading.color_type = 'MATERIAL'; scn.display.shading.light = 'STUDIO'
scn.render.resolution_x, scn.render.resolution_y, scn.render.resolution_percentage = 800, 1000, 100
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); scn.collection.objects.link(cam); scn.camera = cam
cd.type = 'ORTHO'; cd.ortho_scale = 1.9; cam.location = (-2.2, -4.5, 0.9); cam.rotation_euler = (math.radians(90), 0, math.radians(-26))
scn.render.filepath = '/workspace/soulkindred/avatar-build/previews/rig_stress_test.png'; bpy.ops.render.render(write_still=True)
