import bpy, math
from mathutils import Vector
keep={'GEO-body_female_stylized','GEO-body_female_stylized.eye.L','GEO-body_female_stylized.eye.R','GEO-body_female_realistic','GEO-body_female_realistic.eye.L','GEO-body_female_realistic.eye.R'}
scn=bpy.context.scene
for o in bpy.data.objects:
    o.hide_render = o.name not in keep
    for m in o.modifiers: m.show_render=False
# place realistic body next to stylized: move stylized to x=+0.5, realistic to -0.5
for n in keep:
    o=bpy.data.objects[n]
    if 'stylized' in n: o.location.x += -0.636 + 0.5
    else: o.location.x += 1.34 - 0.5
m=bpy.data.materials.new('clay'); m.use_nodes=True
m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.8,0.7,0.62,1)
for n in keep:
    o=bpy.data.objects[n]; o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
scn.render.engine='BLENDER_EEVEE_NEXT'
scn.render.resolution_x=1200; scn.render.resolution_y=1200
w=bpy.data.worlds.new('w'); scn.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.9,0.9,0.9,1)
for e,rot in [(3,(-50,0,30)),(1.5,(-40,0,-120))]:
    l=bpy.data.lights.new('s','SUN'); l.energy=e
    lo=bpy.data.objects.new('s',l); scn.collection.objects.link(lo); lo.rotation_euler=[math.radians(r) for r in rot]
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=1.9
co=bpy.data.objects.new('c',cam); scn.collection.objects.link(co); scn.camera=co
co.location=(0,-5,0.8); co.rotation_euler=(math.radians(90),0,0)
scn.render.filepath='/workspace/soulkindred/avatar-build/v2/src/base_compare_full.png'
bpy.ops.render.render(write_still=True)
cam.ortho_scale=0.5
co.location=(0,-5,1.45)
scn.render.filepath='/workspace/soulkindred/avatar-build/v2/src/base_compare_face.png'
bpy.ops.render.render(write_still=True)
