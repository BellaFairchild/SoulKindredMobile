import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
e=bpy.data.objects['Eye_L']
for eps in (0,):
    ev=e.evaluated_get(dg); tmp=ev.to_mesh(); print('XX tmp verts',len(tmp.vertices), [tuple(round(c,4) for c in (e.matrix_world@v.co)) for v in tmp.vertices[:2]]); eb=BVHTree.FromPolygons([e.matrix_world@v.co for v in tmp.vertices],[list(p.vertices) for p in tmp.polygons])
    for x in np.arange(0.02,0.05,0.003):
        r=eb.ray_cast(Vector((x,-0.4,1.5344)),Vector((0,1,0)))
        print('XX',round(x,3), r[0] and round(r[0].y,4))
co=np.array([(e.matrix_world @ v.co)[:] for v in e.data.vertices]); print('XX bbox',np.round(co.min(0),4),np.round(co.max(0),4))
