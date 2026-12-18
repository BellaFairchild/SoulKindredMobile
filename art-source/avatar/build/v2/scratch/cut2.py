import bpy, bmesh, numpy as np, sys
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
def keep(c):
    x,y,z=c.x,c.y,c.z
    head = z>=1.365
    neck = (1.30<=z<1.365) and abs(x)<0.075
    hand = abs(x)>0.305 and z<0.868
    return head or neck or hand
faces=[f for f in bm.faces if not keep(f.calc_center_median())]
bmesh.ops.delete(bm,geom=faces,context='FACES')
loose=[v for v in bm.verts if not v.link_faces]
bmesh.ops.delete(bm,geom=loose,context='VERTS')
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
