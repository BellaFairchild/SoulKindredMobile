import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b=bpy.data.objects['Body']; me=b.data
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
found=set()
for x in np.arange(0.02,0.048,0.002):
  for z in np.arange(1.524,1.548,0.002):
    h=bvh.ray_cast(Vector((x,-0.4,z)),Vector((0,1,0)))
    if h[0] is not None and h[0].y>-0.115: found.add(h[2])
P=lambda *a: print('XX',*a)
P('faces',len(found))
vs=set()
for i in found: vs.update(me.polygons[i].vertices)
co=np.array([me.vertices[i].co[:] for i in vs])
P('verts',len(vs),'bbox',np.round(co.min(0),4),np.round(co.max(0),4))
# adjacency faces via edges
from collections import defaultdict
e2f=defaultdict(list)
for p in me.polygons:
    for ek in p.edge_keys: e2f[ek].append(p.index)
s=set(found); st=list(found)
while st:
    i=st.pop()
    for ek in me.polygons[i].edge_keys:
        for j in e2f[ek]:
            if j not in s: s.add(j); st.append(j)
P('connected faces',len(s),'of',len(me.polygons))
