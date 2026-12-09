import bpy, numpy as np, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
C=np.array([0.0329,-0.1216,1.5344])
K=float(os.environ.get('K','1.3')); SIG=float(os.environ.get('SIG','0.024'))
BALL=float(os.environ.get('BALL','1.0'))
for s in (1,-1):
    c=C*np.array([s,1,1])
    d=co-c; r=np.sqrt(d[:,0]**2+d[:,2]**2)
    w=np.exp(-(r/SIG)**2/2)
    # only front half of head
    w*= (co[:,1]< -0.08)
    KZ=float(os.environ.get('KZ',str(K)))
    f=1+(K-1)*w; fz=1+(KZ-1)*w
    co[:,0]=c[0]+d[:,0]*f; co[:,2]=c[2]+d[:,2]*fz
for i,v in enumerate(me.vertices): v.co=Vector(co[i])
for n in ('Eye_L','Eye_R'):
    o=bpy.data.objects[n]; o.scale=tuple(x*BALL for x in o.scale)
tag=os.environ.get('TAG','t')
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/scratch/eye_%s.blend'%tag)
