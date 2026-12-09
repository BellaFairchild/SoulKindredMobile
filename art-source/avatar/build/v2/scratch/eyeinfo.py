import bpy, numpy as np
P=lambda *a: print('XX',*a)
for n in ('Eye_L','Eye_R'):
    o=bpy.data.objects[n]
    co=np.array([(o.matrix_world @ v.co)[:] for v in o.data.vertices])
    P(n,'world bbox',np.round(co.min(0),4),np.round(co.max(0),4),'scale',np.round(o.scale,3))
    # uv info
    me=o.data
    if me.uv_layers:
        uv=np.array([tuple(l.uv) for l in me.uv_layers.active.data]); P(' uv bbox',np.round(uv.min(0),3),np.round(uv.max(0),3))
    # pole direction: vertex with min y
    i=np.argmin(co[:,1]); P(' front pole',np.round(co[i],4))
