import bpy
from mathutils import Vector
scn=bpy.context.scene
keep=[o for o in scn.objects if o.name=='GEO-body_female_realistic']
for o in list(bpy.data.objects):
    if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
b=keep[0]
for m in list(b.modifiers): b.modifiers.remove(m)
b.parent=None; b.location=(0,0,0); b.name='Body'; b.data.name='Body'
bpy.ops.outliner.orphans_purge(do_recursive=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
bpy.context.scene.collection.objects.link(b) if b.name not in scn.collection.objects else None
print('tris', sum(len(p.vertices)-2 for p in b.data.polygons), 'uvs', [u.name for u in b.data.uv_layers])
zs=[v.co.z for v in b.data.vertices]; print('z', min(zs), max(zs))
xs=[v.co.x for v in b.data.vertices]; print('x', min(xs), max(xs))
ys=[v.co.y for v in b.data.vertices]; print('y', min(ys), max(ys))
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/stage1_base.blend')
