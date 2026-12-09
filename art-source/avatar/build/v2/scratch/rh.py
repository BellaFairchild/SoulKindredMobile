import bpy, sys, bmesh, numpy as np
sys.path.append('/workspace/soulkindred/avatar-build/v2/scratch')
from lib_render import *
bpy.data.objects.remove(bpy.data.objects['Body'])
h=bpy.data.objects['Hands']
bm=bmesh.new(); bm.from_mesh(h.data)
seen=set()
for f in bm.faces:
    if f.index in seen: continue
    st=[f]; comp=[]; seen.add(f.index)
    while st:
        x=st.pop(); comp.append(x)
        for e in x.edges:
            for ff in e.link_faces:
                if ff.index not in seen: seen.add(ff.index); st.append(ff)
    vs=np.array([v.co[:] for f in comp for v in f.verts])
    print('XX island faces',len(comp),vs.min(0).round(3),vs.max(0).round(3))
co=setup((700,700),(0.8,0.8,0.8))
clay([o for o in bpy.data.objects if o.type=='MESH'])
shoot(co,(0.37,-0.06,0.78),(0,-1,0),0.26,'/workspace/soulkindred/avatar-build/v2/scratch/img/hand_front.png')
shoot(co,(0.37,-0.06,0.78),(-1,0,0),0.26,'/workspace/soulkindred/avatar-build/v2/scratch/img/hand_side.png')
