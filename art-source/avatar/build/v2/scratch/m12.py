import bpy, numpy as np, bmesh
from collections import deque
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
co=np.array([v.co[:] for v in bm.verts])
m=(np.abs(co[:,0])>0.015)&(np.abs(co[:,0])<0.05)&(co[:,2]>1.515)&(co[:,2]<1.556)
front=set(np.where(m&(co[:,1]<-0.12))[0]); back=set(np.where(m&(co[:,1]>-0.115))[0])
# BFS from a back vertex restricted to region
for label,S in (('back',back),('front',front)):
    st=[next(iter(S))]; seen=set(st)
    while st:
        v=bm.verts[st.pop()]
        for e in v.link_edges:
            o=e.other_vert(v)
            if o.index not in seen: seen.add(o.index); st.append(o.index)
    zs=co[list(seen),2]; xs=np.abs(co[list(seen),0])
    print(label,'reached',len(seen),'| region front reached',len(seen&front),'region back reached',len(seen&back))
# region middle-y vertices
mid=m&(co[:,1]>=-0.12)&(co[:,1]<=-0.115); print('mid',mid.sum())
