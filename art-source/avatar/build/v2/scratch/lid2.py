import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
for x in np.arange(0.016,0.050,0.003):
    row=[]
    for z in np.arange(1.520,1.550,0.0015):
        o=Vector((x,-0.4,z)); hs=[]
        while True:
            h=bvh.ray_cast(o,Vector((0,1,0)))
            if h[0] is None: break
            hs.append(h[0].y); o=h[0]+Vector((0,0.00005,0))
        row.append('.' if hs[0]>-0.115 else '#')
    P('x %.3f'%x,''.join(row), 'z from 1.520 step .0015')
