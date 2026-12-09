import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2')
from lib_render import *
b=bpy.data.objects['Body']; eyes=[bpy.data.objects['Eye_L'],bpy.data.objects['Eye_R']]
for e in eyes:
    print('XX',e.name,[round(x,4) for x in e.dimensions], len(e.data.vertices), e.matrix_world.to_euler())
    # apply transforms
co=setup((2000,800))
clay([b]); 
m=bpy.data.materials.new('eyeball'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.9,0.9,0.95,1)
for e in eyes: e.data.materials.clear(); e.data.materials.append(m)
shoot(co,(0,-0.06,1.525),(0,-1,0),0.24,'/workspace/soulkindred/avatar-build/v2/p_base_eyes_front.png')
shoot(co,(0,-0.06,1.525),(0.8,-1,0),0.24,'/workspace/soulkindred/avatar-build/v2/p_base_eyes_34.png')
