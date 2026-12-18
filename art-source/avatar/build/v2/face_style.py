# Stage 2: stylize face of the CC0 realistic female base toward the Lilac v4 drawing.
# Start: stage1_base.blend  ->  End: stage2_face.blend
# Changes: larger round eye openings + larger eyeballs, smaller softer nose, fuller lips with upturned corners,
#          fuller rounded cheeks, slightly narrower gentle jaw.
import bpy, numpy as np, os
from mathutils import Vector
P=lambda *a: print('XX',*a)
D='/workspace/soulkindred/avatar-build/v2/'
bpy.ops.wm.open_mainfile(filepath=D+'stage1_base.blend')
body=bpy.data.objects['Body']; me=body.data
co=np.array([v.co[:] for v in me.vertices])
EYE_K=float(os.environ.get('EYE_K','1.5'))     # eye opening / eye area scale (x)
EYE_KZ=float(os.environ.get('EYE_KZ','1.32'))  # vertical
BALL_K=float(os.environ.get('BALL_K','1.62'))  # multiplier on the bundle eyeball (bundle scale 0.862, 24 mm -> about 35 mm)
SIG=0.024
C=np.array([0.0329,-0.1216,1.5344])
def g(r,s): return np.exp(-(r/s)**2/2)
front=co[:,1]< -0.08
# --- eyes
for s in (1,-1):
    c=C*np.array([s,1,1]); d=co-c
    r=np.sqrt(d[:,0]**2+d[:,2]**2); w=g(r,SIG)*front
    co[:,0]=c[0]+d[:,0]*(1+(EYE_K-1)*w)
    co[:,2]=c[2]+d[:,2]*(1+(EYE_KZ-1)*w)
# eyeballs
for n in ('Eye_L','Eye_R'):
    o=bpy.data.objects[n]; o.scale=tuple(x*BALL_K for x in o.scale)
ALMOND=float(os.environ.get('ALMOND','0.0022'))
for s_ in (1,-1):
    c=C*np.array([s_,1,1]); dx=(co[:,0]-c[0]); dz=co[:,2]-c[2]
    mid=np.exp(-(dx/0.016)**2/2)*front
    up=(dz>0.003)&(dz<0.022); lo=(dz<-0.003)&(dz>-0.018)
    co[up,2]+=ALMOND*mid[up]*np.exp(-((dz[up]-0.009)/0.008)**2/2)
    co[lo,2]-=ALMOND*0.6*mid[lo]*np.exp(-((dz[lo]+0.008)/0.007)**2/2)
# --- nose: shrink width and shorten projection a little, rounder tip
NK=float(os.environ.get('NOSE_W','0.80')); NP=float(os.environ.get('NOSE_P','0.80'))
nc=np.array([0,-0.145,1.497])
d=(co-nc)/np.array([0.020,0.035,0.017]); w=g(np.linalg.norm(d,axis=1),1.0)*(co[:,1]<-0.12)
co[:,0]*=1-(1-NK)*w
# projection: move toward a plane y=-0.150
plane=-0.150
co[:,1]=co[:,1]+ (plane-co[:,1])*(1-NP)*w*0+ 0
# pull nose tip back: scale y-offset from the nose base plane
base_y=-0.141
fwd=np.clip(base_y-co[:,1],0,None)
co[:,1]=co[:,1]+fwd*(1-NP)*w
# --- lips: fuller (push forward), slightly wider, corners up (soft smile)
LC_Z=1.4635
lipw=np.exp(-((co[:,2]-LC_Z)/0.011)**2/2)*np.exp(-(co[:,0]/0.030)**2/2)*(co[:,1]<-0.12)
co[:,1]-=0.0026*lipw
co[:,0]*=1+0.10*lipw
corner=np.exp(-((np.abs(co[:,0])-0.023)/0.009)**2/2)*np.exp(-((co[:,2]-LC_Z)/0.009)**2/2)*(co[:,1]<-0.12)
co[:,2]+=0.0030*corner
# --- cheeks: fuller (push out sideways and forward a bit)
for s in (1,-1):
    cc=np.array([s*0.050,-0.115,1.495])
    d=(co-cc)/np.array([0.030,0.040,0.026]); w=g(np.linalg.norm(d,axis=1),1.0)*(co[:,1]<-0.06)
    co[:,0]+=s*0.0030*w
    co[:,1]-=0.0015*w
# --- jaw: gentle, slightly narrower lower face
jw=np.exp(-((co[:,2]-1.435)/0.020)**2/2)*(co[:,1]<-0.05)
co[:,0]*=1-0.05*jw
for i,v in enumerate(me.vertices): v.co=Vector(co[i])
me.update()
bpy.ops.wm.save_as_mainfile(filepath=D+os.environ.get('OUT','stage2_face.blend'))
P('saved')
