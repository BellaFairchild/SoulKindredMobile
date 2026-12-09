import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']; me=b.data
dg=bpy.context.evaluated_depsgraph_get()
bvh=BVHTree.FromObject(b,dg)
co=np.array([v.co[:] for v in me.vertices])
# Body axis: centre of torso vs z
print('XX --- torso cross sections (x in [-0.19,0.19]) z: yfront yback xhalf, superellipse n~ fit rough')
for z in np.arange(0.80,1.40,0.02):
    m=(np.abs(co[:,2]-z)<0.01)&(np.abs(co[:,0])<0.19)
    c=co[m]
    if len(c)==0: continue
    # exclude arms: arms are outside and forward? at high z shoulders
    xf=c[:,0].min(); xb=c[:,0].max()
    yf=c[:,1].min(); yb=c[:,1].max()
    print('XX z=%.2f x[%.3f,%.3f] y[%.3f,%.3f] n=%d'%(z,xf,xb,yf,yb,len(c)))
print('XX --- legs: right leg (+x)')
for z in np.arange(0.05,0.95,0.04):
    m=(np.abs(co[:,2]-z)<0.015)&(co[:,0]>0)
    c=co[m]
    if len(c)==0: continue
    print('XX z=%.2f x[%.3f,%.3f] cx=%.3f y[%.3f,%.3f] cy=%.3f'%(z,c[:,0].min(),c[:,0].max(),(c[:,0].min()+c[:,0].max())/2,c[:,1].min(),c[:,1].max(),(c[:,1].min()+c[:,1].max())/2))
