import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=lambda *a: print('XX',*a)
bpy.context.view_layer.update()
def tb(o):
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); t=ev.to_mesh()
    return BVHTree.FromPolygons([o.matrix_world@v.co for v in t.vertices],[list(p.vertices) for p in t.polygons])
bb=tb(bpy.data.objects['Body']); eb=tb(bpy.data.objects['Eye_L'])
step=0.0012
xs=np.arange(0.008,0.060,step); zs=np.arange(1.512,1.558,step)
for z in zs[::-1]:
    row=''
    for x in xs:
        o=Vector((x,-0.4,z))
        hb=bb.ray_cast(o,Vector((0,1,0))); he=eb.ray_cast(o,Vector((0,1,0)))
        if he[0] is not None and (hb[0] is None or he[0].y<hb[0].y-0.0001): row+='O'
        elif hb[0] is not None: row+='.'
        else: row+=' '
    P('%s'%row)
