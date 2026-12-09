# reshape visible eye aperture to an almond (tapered inner and outer corners, arched upper lid)
import bpy, numpy as np, os
from mathutils import Vector
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
C=np.array([0.0329,-0.1216,1.5344])
A=float(os.environ.get('TAPER','0.35'))    # corner taper strength (fraction of half-height pulled in)
ARCH=float(os.environ.get('ARCH','0.0012')) # upper lid arch lift
LOWC=float(os.environ.get('LOWC','0.0006'))
for s in (1,-1):
    c=C*np.array([s,1,1]); dx=co[:,0]-c[0]; dz=co[:,2]-c[2]
    # region: eye area, front of head
    reg=(np.abs(dx)<0.026)&(np.abs(dz)<0.020)&(co[:,1]<-0.10)
    # horizontal taper: near corners (|dx| large) pull z toward eye centre line
    t=np.clip((np.abs(dx)-0.006)/0.018,0,1); t=t*t*(3-2*t)
    co[reg,2]=c[2]+dz[reg]*(1-A*t[reg])
    SZ=float(os.environ.get('SZ','1.0'))
    co[reg,2]=c[2]+(co[reg,2]-c[2])*SZ
    # arch: upper lid (dz>0) lifted in the middle
    up=reg&(dz>0.0)
    m=np.exp(-(dx/0.010)**2/2)
    co[up,2]+=ARCH*m[up]*np.clip(dz[up]/0.006,0,1)
    lo=reg&(dz<0.0)
    co[lo,2]-=LOWC*m[lo]*np.clip(-dz[lo]/0.005,0,1)
for i,v in enumerate(me.vertices): v.co=Vector(co[i])
me.update()
bpy.ops.wm.save_as_mainfile(filepath=os.environ['OUT'])
