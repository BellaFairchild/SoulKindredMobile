import bpy, bmesh, numpy as np
P=lambda *a: print('XX',*a)
bpy.ops.wm.open_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/stage2_face.blend')
src=bpy.data.objects['Body']
def bisect(bm,co,no,clear_inner=False,clear_outer=False):
    geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
    bmesh.ops.bisect_plane(bm,geom=geom,plane_co=co,plane_no=no,clear_inner=clear_inner,clear_outer=clear_outer)
def cleanup(bm):
    loose=[v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm,geom=loose,context='VERTS')
# head
bm=bmesh.new(); bm.from_mesh(src.data)
bisect(bm,(0,0,1.372),(0,0,1),clear_inner=True)
cleanup(bm)
head_me=bpy.data.meshes.new('head'); bm.to_mesh(head_me); bm.free()
# hands
bm=bmesh.new(); bm.from_mesh(src.data)
for s in (1,-1):
    bisect(bm,(s*0.322,-0.022,0.866),(s*0.36,0.0,-0.93),clear_inner=True)
# delete head part above neck
bisect(bm,(0,0,1.372),(0,0,1),clear_outer=True)
cleanup(bm)
hands_me=bpy.data.meshes.new('hands'); bm.to_mesh(hands_me); bm.free()
bpy.data.objects.remove(src)
for n,m in (('Body',head_me),('Hands',hands_me)):
    o=bpy.data.objects.new(n,m); bpy.context.scene.collection.objects.link(o)
    m.calc_loop_triangles(); P(n,len(m.loop_triangles))
# islands in hands
bm=bmesh.new(); bm.from_mesh(hands_me)
seen=set(); n=0
for f in bm.faces:
    if f.index in seen: continue
    n+=1; st=[f]; seen.add(f.index)
    while st:
        x=st.pop()
        for e in x.edges:
            for ff in e.link_faces:
                if ff.index not in seen: seen.add(ff.index); st.append(ff)
P('hand islands',n)
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/scratch/cut_test.blend')
