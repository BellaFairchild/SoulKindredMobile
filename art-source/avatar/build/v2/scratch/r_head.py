import bpy, sys, os
sys.path.append('/workspace/soulkindred/avatar-build/v2')
from lib_render import *
b=bpy.data.objects['Body']
co=setup((900,900))
clay([b])
m=bpy.data.materials.new('eyeball'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.92,0.93,0.95,1)
for n in ('Eye_L','Eye_R'):
    e=bpy.data.objects[n]; e.data.materials.clear(); e.data.materials.append(m)
tag=os.environ.get('TAG','x')
shoot(co,(0,-0.06,1.525),(0,-1,0),0.30,'/workspace/soulkindred/avatar-build/v2/p_head_%s_front.png'%tag)
shoot(co,(0,-0.06,1.525),(0.7,-1,0),0.30,'/workspace/soulkindred/avatar-build/v2/p_head_%s_34.png'%tag)
shoot(co,(0,-0.06,1.525),(1,0,0),0.30,'/workspace/soulkindred/avatar-build/v2/p_head_%s_side.png'%tag)
