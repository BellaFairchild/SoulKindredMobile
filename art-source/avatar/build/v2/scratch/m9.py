import bpy, numpy as np, bmesh
from mathutils import Vector
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
vis=set(); isl=[]
for f0 in bm.faces:
    if f0.index in vis: continue
    s={f0.index}; st=[f0]
    while st:
        f=st.pop()
        for e in f.edges:
            for g in e.link_faces:
                if g.index in s: continue
                if e.calc_face_angle(0)>0.9: continue
                s.add(g.index); st.append(g)
    vis|=s; isl.append(s)
isl=sorted(isl,key=len,reverse=True)
bm.faces.ensure_lookup_table()
rem=set()
for s in isl[1:]:
    fs=[bm.faces[i] for i in s]; c=np.mean([f.calc_center_median()[:] for f in fs],axis=0)
    if c[2]>1.4: rem|=s
bmesh.ops.delete(bm, geom=[bm.faces[i] for i in rem], context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
seen=set(); loops=[]
for e in bm.edges:
    if not e.is_boundary or e.index in seen: continue
    st=[e]; L=[]; seen.add(e.index)
    while st:
        x=st.pop(); L.append(x)
        for v in x.verts:
            for y in v.link_edges:
                if y.is_boundary and y.index not in seen: seen.add(y.index); st.append(y)
    loops.append(L)
for L in loops:
    vs=list(set(v for e in L for v in e.verts))
    if len(L)>4:
        c=sum((v.co for v in vs),Vector())/len(vs); r=max((v.co-c).length for v in vs)
        res=bmesh.ops.contextual_create(bm, geom=vs)
        print('filled eye hole', len(L), 'center',np.round(c[:],4),'radius %.4f'%r)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    else:
        print('small boundary loop', [tuple(np.round(v.co[:],4)) for v in vs])
bm.to_mesh(me); me.update()
print('tris', sum(len(p.vertices)-2 for p in me.polygons), 'verts', len(me.vertices))
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/stage1_base.blend')
