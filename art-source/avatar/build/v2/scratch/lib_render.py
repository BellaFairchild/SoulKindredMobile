import bpy, math
from mathutils import Vector
def setup(res=(900,900), bg=(0.55,0.55,0.55), samples=8):
    scn=bpy.context.scene
    try: scn.render.engine='BLENDER_WORKBENCH'
    except: scn.render.engine='BLENDER_WORKBENCH'
    scn.render.resolution_x, scn.render.resolution_y = res
    scn.render.film_transparent=False
    w=scn.world or bpy.data.worlds.new('w'); scn.world=w; w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=(*bg,1)
    w.node_tree.nodes['Background'].inputs[1].default_value=0.35
    for o in list(scn.objects):
        if o.type in ('LIGHT','CAMERA'): bpy.data.objects.remove(o)
    for e,rot,col in [(3.0,(50,0,-30),(1,0.97,0.92)),(1.2,(60,0,140),(0.9,0.95,1)),(0.8,(120,0,180),(1,1,1))]:
        l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=col; l.angle=math.radians(20)
        lo=bpy.data.objects.new('s',l); scn.collection.objects.link(lo); lo.rotation_euler=[math.radians(r) for r in rot]
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'
    co=bpy.data.objects.new('c',cam); scn.collection.objects.link(co); scn.camera=co
    scn.view_settings.view_transform='Standard'
    return co
def shoot(co, target, direction, scale, path):
    # direction: vector from target to camera
    d=Vector(direction).normalized(); co.location=Vector(target)+d*5
    co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    co.data.ortho_scale=scale
    bpy.context.scene.render.filepath=path
    bpy.ops.render.render(write_still=True)
def clay(objs, col=(0.85,0.72,0.62,1)):
    m=bpy.data.materials.new('clay'); m.use_nodes=True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=col
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.6
    for o in objs:
        o.data.materials.clear(); o.data.materials.append(m)
        for p in o.data.polygons: p.use_smooth=True
