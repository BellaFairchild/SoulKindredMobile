import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']; me=b.data
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
for z in np.arange(1.528,1.542,0.002):
    o=Vector((0.032,-0.4,z)); hs=[]
    while True:
        h=bvh.ray_cast(o,Vector((0,1,0)))
        if h[0] is None: break
        hs.append((round(h[0].y,4), h[2], round(h[1].y,2))); o=h[0]+Vector((0,0.00005,0))
    P('z %.3f'%z, hs)
for fi in (6594,6619):
    p=me.polygons[fi]; P('face',fi,[tuple(np.round(me.vertices[i].co[:],4)) for i in p.vertices])
