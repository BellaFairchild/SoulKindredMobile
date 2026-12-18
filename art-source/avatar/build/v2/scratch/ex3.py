import bpy, numpy as np
scn=bpy.context.scene
keep=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('GEO-body_female_realistic')]
for o in list(bpy.data.objects):
    if o not in keep: bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
body=[o for o in keep if o.name=='GEO-body_female_realistic'][0]
for m in list(body.modifiers): body.modifiers.remove(m)
off=-body.matrix_world.translation.copy()
for o in keep:
    mw=o.matrix_world.copy(); o.parent=None
    mw.translation = mw.translation + off
    o.matrix_world=mw
    if o.name not in scn.collection.objects: scn.collection.objects.link(o)
    print('XX',o.name,[round(x,4) for x in o.matrix_world.translation])
body.name='Body'
for o in keep:
    if o is not body: o.name='Eye_L' if o.name.endswith('.L') else 'Eye_R'
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/stage1_base.blend')
