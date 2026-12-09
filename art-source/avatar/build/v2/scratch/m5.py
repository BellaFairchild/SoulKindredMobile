import bpy, numpy as np, bmesh
from collections import deque
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
# face adjacency through edges
co=np.array([v.co[:] for v in bm.verts])
fc=np.array([f.calc_center_median()[:] for f in bm.faces])
E=np.array([0.0329,-0.1215,1.5344])
# pick a face inside eyeball: face whose center is close to E and normal pointing out from E
cand=[]
for f in bm.faces:
    c=np.array(f.calc_center_median()); d=np.linalg.norm(c-E)
    if 0.010<d<0.013: cand.append((d,f.index, np.dot(f.normal, (c-E)/d)))
print(len(cand))
for c in sorted(cand)[:12]: print(c)
