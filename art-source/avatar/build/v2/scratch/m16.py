import bpy
from mathutils import Vector
b=bpy.data.objects['Body']
pts=[Vector((-0.0329,-0.5,1.5344)),Vector((-0.03,-0.5,1.525)),Vector((-0.03,-0.5,1.545)),Vector((-0.02,-0.5,1.535)),Vector((-0.045,-0.5,1.535)),Vector((-0.03,-0.5,1.52)),Vector((-0.03,-0.5,1.55))]
for p in pts:
    o=p.copy(); hits=[]
    while True:
        ok,loc,n,i=b.ray_cast(o,Vector((0,1,0)))
        if not ok: break
        hits.append((round(loc.y,4), round(n.y,2))); o=loc+Vector((0,0.0003,0))
    print('XX',round(p.x,4),round(p.z,4),hits)
