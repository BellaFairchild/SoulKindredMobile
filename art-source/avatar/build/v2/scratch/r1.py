import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2')
from lib_render import *
b=bpy.data.objects['Body']
co=setup((1500,600))
clay([b])
for i,(d) in enumerate([(0,-1,0),(0.5,-1,0),(-1,0,0)]):
    shoot(co,(0,-0.06,1.53),d,0.36,'/workspace/soulkindred/avatar-build/v2/p_base_face_%d.png'%i)
