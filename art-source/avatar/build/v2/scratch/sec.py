import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
e=bpy.data.objects['Eye_L']
eco=np.array([(e.matrix_world @ v.co)[:] for v in e.data.vertices])
c=(eco.min(0)+eco.max(0))/2; R=(eco.max(0)-eco.min(0))/2
P('eye centre',np.round(c,4),'radii',np.round(R,4))
x=0.0329
for z in np.arange(1.515,1.556,0.0015):
    o=Vector((x,-0.4,z)); hs=[]
    while True:
        h=bvh.ray_cast(o,Vector((0,1,0)))
        if h[0] is None: break
        hs.append(round(h[0].y,4)); o=h[0]+Vector((0,0.00005,0))
    # eyeball front y at this z
    dz=(z-c[2])/R[2]; ey = c[1]-R[1]*np.sqrt(max(0,1-dz*dz)) if abs(dz)<1 else None
    P('z %.4f'%z, hs[:4], 'eyeball front', None if ey is None else round(ey,4))
