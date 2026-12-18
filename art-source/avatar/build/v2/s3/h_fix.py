import bpy, bmesh, sys, math
sys.path.append('/workspace/soulkindred/avatar-build/v2/s3'); from lib3 import *
bpy.ops.wm.open_mainfile(filepath=D+'stage3_dressed.blend')
for n in ('Hair','HairTie','Jeans','Sneakers','Soles'): bpy.data.objects.remove(bpy.data.objects[n])
# ---- hair: cap from shrunk-copy of scalp, cut at hairline
src=bpy.data.objects['HeadNeck']
cap=src.copy(); cap.data=src.data.copy(); cap.name='cap'; link(cap)
bm=bmesh.new(); bm.from_mesh(cap.data)
for v in bm.verts: v.co += v.normal*0.007
kill=[]
for f in bm.faces:
    c=f.calc_center_median()
    front = c.y < -0.045
    lim = 1.585 if front else 1.47
    if front and abs(c.x)>0.06: lim=1.55
geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
bmesh.ops.bisect_plane(bm,geom=geom,plane_co=(0,0,1.47),plane_no=(0,0,1),clear_inner=True)
geom=list(bm.verts)+list(bm.edges)+list(bm.faces)
kill=[f for f in bm.faces if f.calc_center_median().y < 0.0 and f.calc_center_median().z < 1.562 + 0.6*max(0.0,-0.03-abs(f.calc_center_median().x)) + 0.9*max(0.0,abs(f.calc_center_median().x)-0.07)]
bmesh.ops.delete(bm,geom=kill,context='FACES')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(cap.data); bm.free()
md=cap.modifiers.new('s','SOLIDIFY'); md.thickness=0.004
bpy.context.view_layer.objects.active=cap; cap.select_set(True); bpy.ops.object.modifier_apply(modifier='s')
P=[cap, ell('bun',(0,0.012,1.69),(0.058,0.055,0.046),14,9), ell('bun2',(0.014,0.006,1.722),(0.036,0.034,0.027),10,6)]
for s in (1,-1):
    P.append(loft('frame',[(s*0.066,-0.12,1.60),(s*0.086,-0.105,1.55),(s*0.093,-0.085,1.50),(s*0.088,-0.07,1.455)],[(0.012,0.006),(0.011,0.005),(0.009,0.004),(0.003,0.003)],seg=6,hint=(s,-0.4,0)))
hm=mat('hair','#B98A64')
for o in P: setmat(o,hm)
join(P,'Hair')
t=torus('HairTie',(0,0.012,1.652),0.046,0.012,24,6,0.25); setmat(t,mat('tie','#BBA6DD'))
# ---- jeans
P=[loft('hips',[(0,-0.008,0.55),(0,-0.008,0.62),(0,-0.008,0.86)],[(0.176,0.094),(0.182,0.098),(0.183,0.1)],seg=16,n=2.3)]
for s in (1,-1):
    L=[(0.72,0.088,-0.005,0.092),(0.55,0.098,-0.005,0.088),(0.35,0.104,0.025,0.08),(0.15,0.108,0.03,0.074),(0.085,0.108,0.028,0.072)]
    P.append(loft('leg',[(s*x,y,z) for z,x,y,r in L],[r for z,x,y,r in L],seg=14))
setmat(join(P,'Jeans'),mat('denim','#435F82'))
# ---- sneakers
U=[];S=[]
for s in (1,-1):
    cx=s*0.118
    pts=[(cx,0.085,0.04),(cx,0.03,0.05),(cx,-0.04,0.045),(cx,-0.10,0.035),(cx,-0.145,0.026)]
    U.append(loft('upper',pts,[(0.045,0.04),(0.05,0.052),(0.05,0.045),(0.047,0.034),(0.034,0.02)],seg=10,n=3,hint=(0,0,1)))
    S.append(loft('sole',[(cx,0.095,0.011),(cx,-0.155,0.011)],[(0.052,0.011),(0.05,0.011)],seg=12,n=4,hint=(0,0,1)))
setmat(join(U,'Sneakers'),mat('shoe','#BBA6DD')); setmat(join(S,'Soles'),mat('sole','#F7F7F5'))
save('Stage 3h: front hairline lowered to cover the forehead (back/nape unchanged); jeans hip block made shallower and tapered; Hair cap rebuilt from the scalp with a proper hairline, bigger bun, shorter face-framing pieces; jeans hips blended into legs; sneakers stretched into low-shoe shape')
