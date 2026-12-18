import bpy, numpy as np
P=lambda *a: print('XX',*a)
for n in ('Eye_L','Eye_R'):
    o=bpy.data.objects[n]
    P(n,'loc',tuple(round(x,4) for x in o.location),'scale',tuple(round(x,4) for x in o.scale),'rot',tuple(round(x,3) for x in o.rotation_euler))
    co=np.array([v.co[:] for v in o.data.vertices]); P(' local bbox',co.min(0).round(4),co.max(0).round(4))
    mw=np.array(o.matrix_world); w=(np.c_[co,np.ones(len(co))]@mw.T)[:,:3]; P(' world bbox',w.min(0).round(4),w.max(0).round(4))
