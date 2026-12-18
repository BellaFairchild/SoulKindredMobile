import bpy, numpy as np, bmesh
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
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
rem=set()
for s in isl[1:]:
    fs=[bm.faces[i] for i in s]; c=np.mean([f.calc_center_median()[:] for f in fs],axis=0)
    if c[2]>1.4: rem|=s
print('remove faces',len(rem))
bmesh.ops.delete(bm, geom=[bm.faces[i] for i in rem], context='FACES')
loose=[v for v in bm.verts if not v.link_faces]
bmesh.ops.delete(bm, geom=loose, context='VERTS')
bnd=[e for e in bm.edges if e.is_boundary]
# group boundary loops
print('boundary edges',len(bnd))
seen=set(); loops=[]
for e in bnd:
    if e.index in seen: continue
    st=[e]; L=[]; seen.add(e.index)
    while st:
        x=st.pop(); L.append(x)
        for v in x.verts:
            for y in v.link_edges:
                if y.is_boundary and y.index not in seen: seen.add(y.index); st.append(y)
    loops.append(L)
for L in loops:
    vs=list(set(v for e in L for v in e.verts)); c=np.mean([v.co[:] for v in vs],axis=0)
    print('loop edges',len(L),'center',np.round(c,4))
bm.to_mesh(me)
