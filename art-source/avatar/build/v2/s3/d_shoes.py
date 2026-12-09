import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2/s3'); from lib3 import *
bpy.ops.wm.open_mainfile(filepath=D+'stage3_dressed.blend')
U=[];S=[]
for s in (1,-1):
    U.append(ell('upper',(s*0.138,-0.035,0.05),(0.052,0.135,0.05),14,8))
    S.append(loft('sole',[(s*0.138,0.10,0.012),(s*0.138,-0.175,0.012)],[(0.058,0.012),(0.056,0.012)],seg=12,n=4,hint=(0,0,1)))
u=join(U,'Sneakers'); setmat(u,mat('shoe','#BBA6DD'))
so=join(S,'Soles'); setmat(so,mat('sole','#F7F7F5'))
save('Stage 3d: low sneakers lilac #BBA6DD with white soles')
