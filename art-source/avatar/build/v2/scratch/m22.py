import bpy, numpy as np, bmesh
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
P=lambda *a: print('XX',*a)
# vertex islands
seen=set(); comps=[]
for v in bm.verts:
    if v.index in seen: continue
    st=[v]; s=[v]; seen.add(v.index)
    while st:
        x=st.pop()
        for e in x.link_edges:
            o=e.other_vert(x)
            if o.index not in seen: seen.add(o.index); st.append(o); s.append(o)
    comps.append(s)
for s in sorted(comps,key=len,reverse=True):
    co=np.array([v.co[:] for v in s])
    P('island verts',len(s),'bbox',np.round(co.min(0),4),np.round(co.max(0),4))
# boundary
bnd=[e for e in bm.edges if e.is_boundary]; P('boundary edges',len(bnd))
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
    P('loop',len(L),np.round(c,4))
