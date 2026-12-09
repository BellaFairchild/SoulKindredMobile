import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2/s3'); from lib3 import *
bpy.ops.wm.open_mainfile(filepath=D+'stage3_dressed.blend')
P=[loft('hips',[(0,-0.01,0.70),(0,-0.01,0.86)],[(0.175,0.115),(0.18,0.12)],seg=16,n=2.3)]
for s in (1,-1):
    L=[(0.74,0.098,-0.015,0.09),(0.55,0.105,-0.005,0.075),(0.35,0.12,0.03,0.068),(0.15,0.125,0.035,0.062),(0.085,0.128,0.03,0.062)]
    P.append(loft('leg',[(s*x,y,z) for z,x,y,r in L],[r for z,x,y,r in L],seg=14))
j=join(P,'Jeans'); setmat(j,mat('denim','#435F82'))
save('Stage 3c: straight-leg jeans denim #435F82 (hips + two legs, wash/seams to be painted later)')
