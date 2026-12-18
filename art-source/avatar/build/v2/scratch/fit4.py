import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
S=np.array([0.17,0.02,1.30]); W=np.array([0.36,-0.03,0.85])
d=(W-S); d/=np.linalg.norm(d)
u=np.cross(d,[0,0,1]); u/=np.linalg.norm(u)   # roughly horizontal, front/back-ish
v=np.cross(d,u); v/=np.linalg.norm(v)
P('d',d.round(3),'u',u.round(3),'v',v.round(3))
for s in np.arange(-0.06,0.42,0.02):
    c=S+d*s
    out=[]
    for k in range(16):
        a=2*np.pi*k/16; dirv=np.cos(a)*u+np.sin(a)*v
        l,n,i,dist=bvh.ray_cast(Vector(c),Vector(dirv),0.2)
        out.append(round(dist,3) if l else None)
    P('s=%.2f c=%s r=%s'%(s,c.round(3),out))
