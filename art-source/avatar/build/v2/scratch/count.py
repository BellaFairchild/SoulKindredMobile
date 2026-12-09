import bpy, bmesh, numpy as np
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
# connected components
seen=set(); comps=[]
for f in bm.faces:
    if f.index in seen: continue
    st=[f]; comp=[]
    seen.add(f.index)
    while st:
        x=st.pop(); comp.append(x)
        for e in x.edges:
            for ff in e.link_faces:
                if ff.index not in seen: seen.add(ff.index); st.append(ff)
    comps.append(comp)
for c in sorted(comps,key=len,reverse=True):
    vs=np.array([v.co[:] for f in c for v in f.verts])
    print('XX comp faces=%d tris~%d bbox=%s %s'%(len(c), sum(len(f.verts)-2 for f in c), vs.min(0).round(3), vs.max(0).round(3)))
