import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2')
from lib_render import *
b=bpy.data.objects['Body']
co=setup((1400,700))
clay([b])
# front head
shoot(co,(0,-0.05,1.51),(0,-1,0),1.0,'/workspace/soulkindred/avatar-build/v2/p_base_head_front.png')
