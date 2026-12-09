import bpy, numpy as np
from collections import defaultdict
b=bpy.data.objects['Body']; me=b.data
uv=me.uv_layers.active.data
P=lambda *a: print('XX',*a)
e2f=defaultdict(set)
for p in me.polygons:
    ls=list(p.loop_indices)
    for k in range(len(ls)):
        a,c=ls[k],ls[(k+1)%len(ls)]
        va,vc=me.loops[a].vertex_index, me.loops[c].vertex_index
        key=tuple(sorted([(va,round(uv[a].uv.x,5),round(uv[a].uv.y,5)),(vc,round(uv[c].uv.x,5),round(uv[c].uv.y,5))]))
        e2f[key].add(p.index)
adj=defaultdict(set)
for k,fs in e2f.items():
    fs=list(fs)
    for i in fs:
        for j in fs:
            if i!=j: adj[i].add(j)
seen=set(); isl=[]
for p in me.polygons:
    if p.index in seen: continue
    st=[p.index]; s={p.index}
    while st:
        x=st.pop()
        for y in adj[x]:
            if y not in s: s.add(y); st.append(y)
    seen|=s; isl.append(s)
for s in sorted(isl,key=len,reverse=True):
    vs=set(v for i in s for v in me.polygons[i].vertices)
    co=np.array([me.vertices[i].co[:] for i in vs])
    uvs=np.array([tuple(uv[li].uv) for i in s for li in me.polygons[i].loop_indices])
    P('faces %5d'%len(s),'3d',np.round(co.min(0),3).tolist(),np.round(co.max(0),3).tolist(),'uv',np.round(uvs.min(0),2).tolist(),np.round(uvs.max(0),2).tolist())
P('seam edges',sum(1 for e in me.edges if e.use_seam))
