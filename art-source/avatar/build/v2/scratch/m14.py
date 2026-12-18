import bpy, numpy as np, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']
dg=bpy.context.evaluated_depsgraph_get()
bvh=BVHTree.FromObject(b,dg)
bm=bmesh.new(); bm.from_mesh(b.data); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
bm=bmesh.new(); bm.from_mesh(b.data); bm.faces.ensure_lookup_table()
found=set()
for x in np.arange(0.02,0.048,0.002):
  for z in np.arange(1.524,1.548,0.002):
    o=Vector((x,-0.4,z))
    h=bvh.ray_cast(o,Vector((0,1,0)))
    if h[0] is not None and h[0].y>-0.115:
        found.add(h[2])
print("XX",'faces seen first in eye aperture',len(found))
fs=[bm.faces[i] for i in found]
vs=set(v.index for f in fs for v in f.verts)
co=np.array([bm.verts[i].co[:] for i in vs])
print("XX",'verts',len(vs),'bbox',np.round(co.min(0),4),np.round(co.max(0),4))
# normals
n=np.array([f.normal[:] for f in fs]); print('mean normal',np.round(n.mean(0),3))
# grow: connected faces (through edges) to these
s=set(found); st=list(found)
while st:
    f=bm.faces[st.pop()]
    for e in f.edges:
        for g in e.link_faces:
            if g.index not in s: s.add(g.index); st.append(g.index)
print("XX",'connected faces total',len(s),'of',len(bm.faces))
# how many connected components of faces?
