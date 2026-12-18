import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
for x in (0.0,0.015,0.025,0.03,0.033,0.04,0.045,0.05):
  for z in (1.525,1.53,1.535,1.54,1.545):
    o=Vector((x,-0.4,z)); hits=[]
    while True:
        h=bvh.ray_cast(o,Vector((0,1,0)))
        if h[0] is None: break
        hits.append(round(h[0].y,4)); o=h[0]+Vector((0,0.0005,0))
    print('x %.3f z %.3f'%(x,z), hits)
