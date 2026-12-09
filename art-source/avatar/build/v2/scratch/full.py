import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2/scratch')
from lib_render import *
co=setup((600,1000),(0.8,0.8,0.8))
clay([o for o in bpy.data.objects if o.type=='MESH'])
shoot(co,(0,0,0.82),(0,-1,0),1.75,'/workspace/soulkindred/avatar-build/v2/scratch/img/s2_full_front.png')
shoot(co,(0,0,0.82),(1,0,0),1.75,'/workspace/soulkindred/avatar-build/v2/scratch/img/s2_full_side.png')
