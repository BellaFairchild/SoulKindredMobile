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
bm=bmesh.new(); bm.from_mesh(src.data)
for s in (1,-1):
    bisect(bm,(s*0.322,-0.022,0.866),(s*0.36,0.0,-0.93))
# keep hands: distal of wrist plane and outboard
def is_hand(c):
    for s in (1,-1):
        pco=np.array([s*0.322,-0.022,0.866]); n=np.array([s*0.36,0.0,-0.93])
        if np.dot(np.array([c.x,c.y,c.z])-pco,n)>0 and s*c.x>0.25: return True
    return False
dele=[f for f in bm.faces if not is_hand(f.calc_center_median())]
bmesh.ops.delete(bm,geom=dele,context='FACES')
cleanup(bm)
hands_me=bpy.data.meshes.new('hands'); bm.to_mesh(hands_me); bm.free()
for n,m in (('Body',None),('Hands',hands_me)):
    if m: o=bpy.data.objects.new(n,m); bpy.context.scene.collection.objects.link(o)
for o in bpy.data.objects:
    if o.type=='MESH': o.data.calc_loop_triangles(); P(o.name,len(o.data.loop_triangles))
bpy.ops.wm.save_as_mainfile(filepath='/workspace/soulkindred/avatar-build/v2/scratch/cut_test.blend')
