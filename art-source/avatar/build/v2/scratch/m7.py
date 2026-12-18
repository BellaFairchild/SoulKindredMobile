import bpy, numpy as np, bmesh
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.edges.ensure_lookup_table()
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
for s in sorted(isl,key=len,reverse=True)[1:]:
    fs=[bm.faces[i] for i in s]; c=np.mean([f.calc_center_median()[:] for f in fs],axis=0)
    verts=set(v.index for f in fs for v in f.verts)
    # boundary edges shared with outside
    be=[e for f in fs for e in f.edges if any(g.index not in s for g in e.link_faces)]
    be=set(be)
    print(len(s),'center',np.round(c,4),'verts',len(verts),'shared-with-outside edges',len(be), 'quads', sum(1 for f in fs if len(f.verts)==4))
