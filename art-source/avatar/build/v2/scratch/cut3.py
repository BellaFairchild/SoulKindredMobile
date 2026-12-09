import bpy, bmesh, numpy as np, sys
from mathutils import Vector
P=lambda *a: print('XX',*a)
bpy.ops.wm.open_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/stage2_face.blend')
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
bmesh.ops.bisect_plane(bm,geom=geom,plane_co=(0,0,1.372),plane_no=(0,0,1),clear_inner=True)
bm.to_mesh(me); bm.free(); me.calc_loop_triangles()
P('body tris',len(me.loop_triangles))
bm=bmesh.new(); bm.from_mesh(me)
be=[e for e in bm.edges if e.is_boundary]
seen=set(); loops=[]
for e in be:
    if e.index in seen: continue
    st=[e]; comp=[]
    while st:
        x=st.pop()
        if x.index in seen: continue
        seen.add(x.index); comp.append(x)
        for v in x.verts:
            for ee in v.link_edges:
                if ee.is_boundary and ee.index not in seen: st.append(ee)
    loops.append(comp)
for L in loops:
    vs=np.array([v.co[:] for e in L for v in e.verts])
    P('loop edges=%d bbox %s %s'%(len(L),vs.min(0).round(3),vs.max(0).round(3)))
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/scratch/cut_test.blend')
