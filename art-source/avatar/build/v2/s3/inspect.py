import bpy, numpy as np
for o in bpy.data.objects:
    if o.type!='MESH': continue
    co=np.array([(o.matrix_world@v.co)[:] for v in o.data.vertices]); o.data.calc_loop_triangles()
    print('XX %-10s tris=%5d bbox=%s %s mats=%s'%(o.name,len(o.data.loop_triangles),co.min(0).round(3),co.max(0).round(3),[m.name for m in o.data.materials]))
