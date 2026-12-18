import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=lambda *a: print('XX',*a)
bpy.context.view_layer.update()
def tb(o):
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); t=ev.to_mesh()
    return BVHTree.FromPolygons([o.matrix_world@v.co for v in t.vertices],[list(p.vertices) for p in t.polygons])
bb=tb(bpy.data.objects['Body']); eb=tb(bpy.data.objects['Eye_L'])
for x in np.arange(0.012,0.056,0.003):
    zs=np.arange(1.512,1.558,0.0004); vis=[]
    for z in zs:
        o=Vector((x,-0.4,z))
        hb=bb.ray_cast(o,Vector((0,1,0))); he=eb.ray_cast(o,Vector((0,1,0)))
        vis.append(he[0] is not None and (hb[0] is None or he[0].y<hb[0].y-0.0001))
    vis=np.array(vis)
    if vis.any():
        idx=np.where(vis)[0]; P('x %.3f'%x,'visible z %.4f .. %.4f  height %.4f'%(zs[idx[0]],zs[idx[-1]],zs[idx[-1]]-zs[idx[0]]))
    else: P('x %.3f'%x,'none')
