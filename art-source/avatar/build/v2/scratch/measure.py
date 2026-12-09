import bpy, numpy as np
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
import bmesh
bm=bmesh.new(); bm.from_mesh(me)
# connected components
seen=set(); comps=[]
for v in bm.verts:
    if v.index in seen: continue
    st=[v]; comp=[]; seen.add(v.index)
    while st:
        x=st.pop(); comp.append(x.index)
        for e in x.link_edges:
            o=e.other_vert(x)
            if o.index not in seen: seen.add(o.index); st.append(o)
    comps.append(comp)
print('components', len(comps), sorted([len(c) for c in comps], reverse=True)[:10])
# slice widths along z (center body only)
for z in np.arange(1.30,1.65,0.01):
    m=(np.abs(co[:,2]-z)<0.005)&(np.abs(co[:,0])<0.12)
    if m.sum(): print('z %.2f xwidth %.3f yfront %.3f yback %.3f n %d'%(z, co[m,0].max()-co[m,0].min(), co[m,1].min(), co[m,1].max(), m.sum()))
# vertices around eyes: find凹陷? print eye region
