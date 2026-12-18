import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
# vertical profile through eye center x=0.0329
for z in np.arange(1.520,1.550,0.001):
    o=Vector((0.0329,-0.4,z)); hs=[]
    while True:
        h=bvh.ray_cast(o,Vector((0,1,0)))
        if h[0] is None: break
        hs.append(round(h[0].y,4)); o=h[0]+Vector((0,0.00005,0))
    P('z %.3f'%z, hs[:4])
for e in ('Eye_L','Eye_R'):
    o=bpy.data.objects[e]; co=np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices])
    P(e,'center',np.round((co.min(0)+co.max(0))/2,4),'bbox',np.round(co.min(0),4),np.round(co.max(0),4))
