# Stage 2: stylize the face of the CC0 base (enlarge eyes + eyeballs, small soft nose, fuller lips, gentle jaw)
import bpy, numpy as np, math, os
from mathutils import Vector
P=lambda *a: print('XX',*a)
body=bpy.data.objects['Body']; me=body.data
V=np.array([v.co[:] for v in me.vertices])
EYE={'L':np.array([0.0329,-0.1216,1.5344]),'R':np.array([-0.0329,-0.1214,1.5344])}
E=np.array([0.0329,-0.1215,1.5344])
def g(d,s): return np.exp(-(d/s)**2/2)
def radial(V,c,k,sig,an=(1,1,1)):
    # scale offsets from c by (1+k*gauss)
    d=(V-c)/np.array(an); r=np.linalg.norm(d,axis=1); w=g(r,sig)
    return c+(V-c)*(1+(k*w))[:,None]
def eye_scale(V,k,sig):
    for s in (1,-1):
        c=np.array([s*E[0],E[1],E[2]])
        V=radial(V,c,k,sig,an=(1,1.6,1))
    return V
def push(V,c,amt,sig,an=(1,1,1)):
    d=(V-c)/np.array(an); r=np.linalg.norm(d,axis=1); w=g(r,sig)
    return V+np.array(amt)[None,:]*w[:,None]

def stylize(V, mode):
    V=V.copy()
    if mode=='base': return V
    # eyes: enlarge opening and eyeball area around each eye centre
    V=eye_scale(V, float(os.environ.get('EYE_K','0.35')), 0.015)
    # nose: shrink width of the nose, slightly reduce projection
    nose_c=np.array([0,-0.158,1.503])
    d=(V-nose_c)/np.array([0.020,0.03,0.016]); r=np.linalg.norm(d,axis=1); w=g(r,1.0)
    V[:,0]=V[:,0]*(1-float(os.environ.get('NOSE_K','0.15'))*w)
    # lips: fuller -> push forward and make taller a touch
    lip_c=np.array([0,-0.15,1.462])
    V=push(V,lip_c,(0,-0.0022,0),1.0,an=(0.024,0.03,0.011))
    # jaw/cheeks: gentle: slightly narrow lower face at jaw sides
    return V
mode=os.environ.get('MODE','sty')
for o in (body,):
    Vn=stylize(V,mode)
    for i,v in enumerate(me.vertices): v.co=Vector(Vn[i])
# eyeballs
EK=float(os.environ.get('BALL_K','1.25'))
for n,s in (('Eye_L',1),('Eye_R',-1)):
    o=bpy.data.objects[n]
    if mode!='base': o.scale=tuple(x*EK for x in o.scale)
out=os.environ.get('OUT','/workspace/soulkindred/avatar-build/v2/stage2_face.blend')
bpy.ops.wm.save_as_mainfile(filepath=out)
