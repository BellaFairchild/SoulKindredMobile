import bpy
for o in bpy.data.objects:
    info=f"{o.name} {o.type} loc={tuple(round(x,3) for x in o.location)} dims={tuple(round(x,3) for x in o.dimensions)} mats={[m.name for m in o.data.materials] if hasattr(o.data,'materials') else ''}"
    if o.type=='MESH':
        me=o.data; me.calc_loop_triangles(); info+=f" verts={len(me.vertices)} tris={len(me.loop_triangles)}"
    print('XX',info)
