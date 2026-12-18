import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
co=np.array([v.co[:] for v in b.data.vertices])
def hit(o,d):
    l,n,i,dist=bvh.ray_cast(Vector(o),Vector(d))
    return l
print('XX TORSO: z | left x | right x | front y(x=0) | back y(x=0) | front y at x=0.08 | back y at x=0.08')
for z in np.arange(0.78,1.40,0.02):
    L=hit((-0.6,0.0,z),(1,0,0)); R=hit((0.6,0.0,z),(-1,0,0))
    F=hit((0,-0.6,z),(0,1,0)); Bk=hit((0,0.6,z),(0,-1,0))
    F8=hit((0.08,-0.6,z),(0,1,0)); B8=hit((0.08,0.6,z),(0,-1,0))
    f=lambda p,i: p[i] if p else float('nan')
    print('XX z=%.2f L=%.3f R=%.3f F=%.3f B=%.3f F8=%.3f B8=%.3f'%(z,f(L,0),f(R,0),f(F,1),f(Bk,1),f(F8,1),f(B8,1)))
print('XX ARM (+x) plane cuts: z, then centroid of arm cross-section & radius')
for z in np.arange(0.74,1.36,0.03):
    m=(np.abs(co[:,2]-z)<0.008)&(co[:,0]>0.0)
    c=co[m]
    if len(c)<4: continue
    xs=np.sort(c[:,0]); gaps=np.diff(xs)
    k=np.argmax(gaps)
    if gaps[k]>0.02 and xs[k]>0.1:
        arm=c[c[:,0]>xs[k]]
        print('XX z=%.2f arm x[%.3f,%.3f] cx=%.3f y[%.3f,%.3f] cy=%.3f n=%d'%(z,arm[:,0].min(),arm[:,0].max(),arm[:,0].mean(),arm[:,1].min(),arm[:,1].max(),(arm[:,1].min()+arm[:,1].max())/2,len(arm)))
    else:
        print('XX z=%.2f no separate arm; x[%.3f,%.3f]'%(z,c[:,0].min(),c[:,0].max()))
