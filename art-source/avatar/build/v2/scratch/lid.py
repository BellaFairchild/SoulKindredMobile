import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
# vertical section at eye center x, list hits
for z in np.arange(1.518,1.552,0.0015):
    o=Vector((0.0329,-0.4,z)); hs=[]
    while True:
        h=bvh.ray_cast(o,Vector((0,1,0)))
        if h[0] is None: break
        hs.append((round(h[0].y,4),round(h[1].y,2),round(h[1].z,2))); o=h[0]+Vector((0,0.00005,0))
    P('z %.4f'%z, hs[:4])
