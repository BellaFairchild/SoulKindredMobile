import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']; me=b.data
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
for x in np.arange(0.012,0.056,0.004):
  row=''
  for z in np.arange(1.522,1.550,0.003):
    o=Vector((x,-0.4,z)); hits=[]
    while True:
        h=bvh.ray_cast(o,Vector((0,1,0)))
        if h[0] is None: break
        hits.append(h[0].y); o=h[0]+Vector((0,0.0002,0))
    # classify: gap if first hit > -0.115
    c='.' if hits[0]>-0.115 else ('#' if len(hits)>=4 else 'o')
    row+=c
  P('x %.3f'%x, row)
