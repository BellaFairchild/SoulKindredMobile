import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2/s3'); from lib3 import *
bpy.ops.wm.open_mainfile(filepath=D+'stage3_dressed.blend')
m=mat('hoodie','#1B98A6'); P=[]
# z, half width x, half depth y (centre y=-0.035)
T=[(0.80,0.185,0.135),(0.84,0.19,0.14),(0.95,0.175,0.15),(1.05,0.17,0.15),(1.15,0.185,0.15),(1.24,0.20,0.135),(1.30,0.19,0.115),(1.35,0.13,0.09),(1.38,0.07,0.07)]
P.append(loft('torso',[(0,-0.035,z) for z,a,b in T],[(a,b) for z,a,b in T],seg=20,n=2.4))
for s in (1,-1):
    pts=[(s*0.17,-0.01,1.31),(s*0.215,0.0,1.20),(s*0.26,-0.005,1.07),(s*0.30,-0.015,0.95),(s*0.322,-0.022,0.885),(s*0.328,-0.024,0.868)]
    P.append(loft('sleeve',pts,[0.065,0.062,0.058,0.054,0.047,0.042],seg=12))
P.append(ell('hood',(0,0.085,1.33),(0.13,0.07,0.095),16,10))
P.append(torus('collar',(0,-0.02,1.375),0.068,0.022,20,8))
P.append(loft('pocket',[(0,-0.187,0.88),(0,-0.187,0.99)],[(0.11,0.01),(0.09,0.01)],seg=12,n=5))
for s in (1,-1): P.append(loft('string',[(s*0.03,-0.165,1.33),(s*0.032,-0.19,1.22),(s*0.034,-0.192,1.15)],[0.004]*3,seg=6))
h=join(P,'Hoodie'); setmat(h,m)
save('Stage 3b: hoodie shell (torso, sleeves, hood, collar, front pocket, drawstrings) teal #1B98A6')
