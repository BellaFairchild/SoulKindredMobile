import bpy, bmesh, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2/s3'); from lib3 import *
bpy.ops.wm.open_mainfile(filepath=D+'stage3_dressed.blend')
hm=mat('hair','#B98A64'); P=[]
cap=ell('cap',(0,-0.040,1.535),(0.096,0.108,0.118),24,14)
bm=bmesh.new(); bm.from_mesh(cap.data)
kill=[v for v in bm.verts if (v.co.y<-0.06 and v.co.z<1.575) or (v.co.z<1.47) or (v.co.y<0.0 and v.co.z<1.52 and abs(v.co.x)>0.07)]
bmesh.ops.delete(bm,geom=kill,context='VERTS'); bm.to_mesh(cap.data); bm.free()
mod=cap.modifiers.new('s','SOLIDIFY'); mod.thickness=0.006
P.append(cap)
P.append(ell('bun',(0,0.005,1.685),(0.05,0.048,0.042),14,9))
P.append(ell('bun2',(0.012,0.0,1.715),(0.032,0.03,0.025),10,6))
for s in (1,-1):
    P.append(loft('frame',[(s*0.07,-0.115,1.585),(s*0.088,-0.10,1.52),(s*0.092,-0.085,1.46),(s*0.085,-0.07,1.41)],[(0.011,0.005),(0.010,0.005),(0.008,0.004),(0.003,0.003)],seg=6,hint=(s,-0.4,0)))
for o in P: setmat(o,hm)
bpy.context.view_layer.objects.active=cap; cap.select_set(True); bpy.ops.object.modifier_apply(modifier='s')
h=join(P,'Hair')
t=torus('HairTie',(0,0.005,1.648),0.042,0.011,24,6,0.25); setmat(t,mat('tie','#BBA6DD'))
save('Stage 3e: honey-blonde #B98A64 hair cap, messy high bun, two face-framing pieces, lilac hair tie')
