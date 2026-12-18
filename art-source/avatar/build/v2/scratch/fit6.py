import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
def R(c,dv,mx=0.3):
    l,n,i,d=bvh.ray_cast(Vector(c),Vector(dv),mx); return round(d,3) if l else None
P('torso z | xside(+x,y=0) | front(x=0) | back(x=0) | front x=.06 | back x=.06 | front x=.11 | yc')
for z in np.arange(0.78,1.40,0.02):
    P('%.2f xs=%s F=%s B=%s F6=%s B6=%s F11=%s'%(z,R((0,0,z),(1,0,0),0.19),R((0,0,z),(0,-1,0)),R((0,0,z),(0,1,0)),R((0.06,0,z),(0,-1,0)),R((0.06,0,z),(0,1,0)),R((0.11,0,z),(0,-1,0))))
P('head: centre (0,-0.045,z) polar sweep')
for z in np.arange(1.44,1.65,0.02):
    vals=[]
    for k in range(12):
        a=2*np.pi*k/12
        dv=(np.sin(a),-np.cos(a),0)
        vals.append(R((0,-0.045,z),dv))
    P('z=%.2f %s'%(z,vals))
# top
P('top from above',R((0,-0.045,2),(0,0,-1)))
