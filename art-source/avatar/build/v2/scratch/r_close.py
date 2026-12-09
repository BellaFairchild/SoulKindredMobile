import bpy, sys, os
sys.path.append('/workspace/soulkindred/avatar-build/v2/scratch')
from lib_render import *
b=bpy.data.objects['Body']
co=setup(tuple(int(x) for x in os.environ.get('RES','1000x700').split('x')))
clay([b])
m=bpy.data.materials.new('eyeball'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.95,0.95,0.97,1)
for n in ('Eye_L','Eye_R'):
    e=bpy.data.objects[n]; e.data.materials.clear(); e.data.materials.append(m)
tag=os.environ.get('TAG','x'); S=float(os.environ.get('SCALE','0.16'))
tz=float(os.environ.get('TZ','1.525'))
shoot(co,(0,-0.06,tz),(0,-1,0),S,'/workspace/soulkindred/avatar-build/v2/scratch/img/c_%s_front.png'%tag)
shoot(co,(0,-0.06,tz),(0.6,-1,0),S,'/workspace/soulkindred/avatar-build/v2/scratch/img/c_%s_34.png'%tag)
