import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
for x in (0.028,0.033,0.038):
  line=[]
  for z in np.arange(1.518,1.556,0.002):
    o=Vector((x,-0.4,z)); hits=[]
    while True:
        h=bvh.ray_cast(o,Vector((0,1,0)))
        if h[0] is None: break
        hits.append(round(h[0].y,4)); o=h[0]+Vector((0,0.0003,0))
    print('x %.3f z %.3f'%(x,z), hits)
