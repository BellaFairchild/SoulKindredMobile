import bpy, numpy as np, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from collections import defaultdict
b=bpy.data.objects['Body']; me=b.data
bvh=BVHTree.FromObject(b,bpy.context.evaluated_depsgraph_get())
P=lambda *a: print('XX',*a)
seeds=set()
for sx in (1,-1):
  for x in np.arange(0.012,0.056,0.002):
    for z in np.arange(1.52,1.552,0.002):
        o=Vector((sx*x,-0.4,z))
        while True:
            h=bvh.ray_cast(o,Vector((0,1,0)))
            if h[0] is None: break
            seeds.add(h[2]); o=h[0]+Vector((0,0.0002,0))
            if h[0].y>0: break
bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.edges.ensure_lookup_table()
# islands split at edges with face angle > 50 degrees
vis=set(); isl=[]
for f0 in bm.faces:
    if f0.index in vis: continue
    s={f0.index}; st=[f0]; vis.add(f0.index)
    while st:
        f=st.pop()
        for e in f.edges:
            if len(e.link_faces)!=2: continue
            if e.calc_face_angle(0)>np.radians(float(__import__("os").environ.get("ANG","50"))): continue
            for g in e.link_faces:
                if g.index not in s: s.add(g.index); vis.add(g.index); st.append(g)
    isl.append(s)
isl=sorted(isl,key=len,reverse=True)
for s in isl:
    inter=len(s&seeds)
    if inter>0 and len(s)<3000:
        fs=[bm.faces[i] for i in s]
        vs=list(set(v for f in fs for v in f.verts))
        co=np.array([v.co[:] for v in vs])
        c=co.mean(0); r=np.linalg.norm(co-c,axis=1)
        # radial variance about centroid
        P('island faces',len(s),'in-eye-view',inter,'center',np.round(c,4),'r mean %.4f std %.4f min %.4f max %.4f'%(r.mean(),r.std(),r.min(),r.max()),'bbox',np.round(co.min(0),4),np.round(co.max(0),4))
