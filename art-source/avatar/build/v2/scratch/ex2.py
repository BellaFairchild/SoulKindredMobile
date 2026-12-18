import bpy, numpy as np, bmesh
scn=bpy.context.scene
src=bpy.data.objects['GEO-body_female_realistic']
for o in list(bpy.data.objects):
    if o is not src: bpy.data.objects.remove(o, do_unlink=True)
for m in list(src.modifiers): src.modifiers.remove(m)
src.parent=None; src.location=(0,0,0); src.name='Body'
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
if src.name not in scn.collection.objects: scn.collection.objects.link(src)
bm=bmesh.new(); bm.from_mesh(src.data)
print('boundary edges', sum(1 for e in bm.edges if e.is_boundary))
co=np.array([v.co[:] for v in bm.verts])
# look for holes by checking edges with 1 face
for e in bm.edges:
    if e.is_boundary:
        print('bnd', np.round(e.verts[0].co[:],4), np.round(e.verts[1].co[:],4))
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/stage1_base.blend')
