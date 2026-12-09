import bpy, bmesh, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2/s3'); from lib3 import *
bpy.ops.wm.open_mainfile(filepath=D+'scratch/cut_test.blend')
b=bpy.data.objects['Body']; bm=bmesh.new(); bm.from_mesh(b.data)
geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
bmesh.ops.bisect_plane(bm,geom=geom,plane_co=(0,0,1.372),plane_no=(0,0,1),clear_inner=True)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(b.data); bm.free()
skin=mat('skin','#E8B796')
for n in ('Body','Hands'): setmat(bpy.data.objects[n],skin)
bpy.data.objects['Body'].name='HeadNeck'
for n in ('Eye_L','Eye_R'):
    e=bpy.data.objects[n]; setmat(e,mat('sclera','#F6F1EC'))
    s=1 if n=='Eye_L' else -1
    ir=ell('Iris_'+n[-1],(s*0.0329,-0.1375,1.5344),(0.0115,0.004,0.0115),12,6); setmat(ir,mat('iris','#5A8DA3'))
    pu=ell('Pupil_'+n[-1],(s*0.0329,-0.1412,1.5344),(0.005,0.0015,0.005),8,4); setmat(pu,mat('pupil','#14202E'))
save('Stage 3a: body cut to head+neck (bisect z=1.372) and hands (wrist planes); eyes kept, blue irises #5A8DA3 added; skin #E8B796')
