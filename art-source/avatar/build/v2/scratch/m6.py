import bpy, numpy as np, bmesh
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
# duplicate vertex positions?
from collections import Counter
co=[tuple(round(c,6) for c in v.co) for v in bm.verts]
cnt=Counter(co); print('dup positions', sum(1 for k,v in cnt.items() if v>1))
# materials
print('materials',[m.name if m else None for m in me.materials])
# face islands by faces sharing edges but not crossing "seam"? Use edge connectivity allowing only non-sharp/angle
# try: region grow from face 7846, crossing only edges with angle < 60deg
bm.faces.ensure_lookup_table()
start=bm.faces[7846]; seen={start.index}; st=[start]; islands=[]
while st:
    f=st.pop()
    for e in f.edges:
        for g in e.link_faces:
            if g.index in seen: continue
            if e.calc_face_angle(0)>0.9: continue
            seen.add(g.index); st.append(g)
print('smooth island size',len(seen))
# all islands
vis=set(); sizes=[]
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
    vis|=s; sizes.append(len(s))
print(sorted(sizes,reverse=True)[:20])
