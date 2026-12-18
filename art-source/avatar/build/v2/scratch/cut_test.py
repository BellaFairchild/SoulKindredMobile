import bpy, bmesh, numpy as np, sys
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
def neck_del(c): return c.z<1.365 and abs(c.x)<0.13
def arm_del(c):
    return abs(c.x)>0.10 and c.z<1.345 and abs(c.x)>0.455-0.235*c.z and not (abs(c.x)>0.30 and c.z<0.862)
def torso_del(c): return c.z<1.365
faces=[f for f in bm.faces if (lambda c: neck_del(c) or arm_del(c) or torso_del(c))(f.calc_center_median())]
bmesh.ops.delete(bm,geom=faces,context='FACES')
loose=[v for v in bm.verts if not v.link_faces]
bmesh.ops.delete(bm,geom=loose,context='VERTS')
bm.to_mesh(me); bm.free(); me.calc_loop_triangles()
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/scratch/cut_test.blend')
P('body tris',len(me.loop_triangles),'verts',len(me.vertices))
# boundary loops
bm=bmesh.new(); bm.from_mesh(me)
be=[e for e in bm.edges if e.is_boundary]
P('boundary edges',len(be))
# group boundary loops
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
for n in ('Eye_L','Eye_R'):
    e=bpy.data.objects[n]; e.data.calc_loop_triangles(); P(n,len(e.data.loop_triangles))
