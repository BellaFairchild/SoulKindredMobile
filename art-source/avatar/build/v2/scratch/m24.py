import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']; me=b.data
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
for x in np.arange(0.0,0.06,0.002):
    row=''
    for z in np.arange(1.50,1.57,0.002):
        o=Vector((x,-0.4,z)); n=0
        while True:
            h=bvh.ray_cast(o,Vector((0,1,0)))
            if h[0] is None: break
            n+=1; o=h[0]+Vector((0,0.00005,0))
        row+=str(min(n,9))
    P('x %.3f'%x,row)
# check duplicate verts / faces
co=[tuple(round(c,6) for c in v.co) for v in me.vertices]
P('verts',len(co),'unique',len(set(co)))
fs=[tuple(sorted(p.vertices)) for p in me.polygons]
P('faces',len(fs),'unique',len(set(fs)))
