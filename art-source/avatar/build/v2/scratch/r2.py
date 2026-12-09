import bpy, sys, bmesh, numpy as np
sys.path.append('/workspace/soulkindred/avatar-build/v2')
from lib_render import *
b=bpy.data.objects['Body']
# edge-wire overlay
bm=bmesh.new(); bm.from_mesh(b.data)
wire=bpy.data.objects.new('wire', b.data.copy()); bpy.context.scene.collection.objects.link(wire)
md=wire.modifiers.new('w','WIREFRAME'); md.thickness=0.0006; md.use_replace=True
mw=bpy.data.materials.new('wiremat'); mw.use_nodes=True
nt=mw.node_tree; nt.nodes.clear()
em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(0.05,0.05,0.1,1); out=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0],out.inputs[0])
wire.data.materials.clear(); wire.data.materials.append(mw)
co=setup((2000,1000))
clay([b])
shoot(co,(0,0,0.82),(0,-1,0),1.75,'/workspace/soulkindred/avatar-build/v2/p_base_wire_full_front.png')
shoot(co,(0,0,0.82),(-1,0,0),1.75,'/workspace/soulkindred/avatar-build/v2/p_base_wire_full_side.png')
