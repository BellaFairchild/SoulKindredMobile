import bpy, numpy as np
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
E=(0.0329,-0.1215,1.5344)
for name,d in [('front',(0,-1,0)),('front-up',(0,-1,0.3)),('in',(-1,0,0))]:
    hit=bvh.ray_cast(__import__('mathutils').Vector(E),__import__('mathutils').Vector(d).normalized())
    print(name, hit[0] and [round(x,4) for x in hit[0]], hit[3])
co=np.array([v.co[:] for v in b.data.vertices])
# eye region left (x>0): y profile on horizontal line z=1.534
for z in (1.528,1.534,1.540):
    m=(co[:,0]>0)&(np.abs(co[:,2]-z)<0.0015)
    pts=sorted(co[m],key=lambda p:p[0])
    print('z',z,' '.join('(%.3f,%.3f)'%(p[0],p[1]) for p in pts))
