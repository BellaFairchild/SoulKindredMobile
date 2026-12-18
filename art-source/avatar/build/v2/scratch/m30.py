import bpy, numpy as np
P=lambda *a: print('XX',*a)
for n in ('Eye_L','Eye_R'):
    o=bpy.data.objects[n]; co=np.array([v.co[:] for v in o.data.vertices])
    P(n,'local bbox',np.round(co.min(0),4),np.round(co.max(0),4),'scale',tuple(o.scale),'uvs',[u.name for u in o.data.uv_layers])
    me=o.data; me.calc_loop_triangles(); P('tris',len(me.loop_triangles))
