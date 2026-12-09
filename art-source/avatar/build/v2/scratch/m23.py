import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from collections import defaultdict
b=bpy.data.objects['Body']; me=b.data
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
for sx in (1,-1):
  for x in np.arange(0.02,0.048,0.003):
    for z in np.arange(1.524,1.548,0.003):
        o=Vector((sx*x,-0.4,z)); hs=[]
        for k in range(3):
            h=bvh.ray_cast(o,Vector((0,1,0)))
            if h[0] is None: break
            hs.append(h); o=h[0]+Vector((0,0.0001,0))
        if len(hs)==3 and hs[0][0].y>-0.115:
            P('side',sx,'x %.3f z %.3f'%(x,z),[(round(h[0].y,4),h[2],tuple(np.round(h[1],2))) for h in hs])
            break
