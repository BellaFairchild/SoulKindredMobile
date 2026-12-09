import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
e=bpy.data.objects['Eye_L']
print('XX',e.matrix_world.translation[:], e.scale[:], e.hide_render, e.hide_viewport)
eb=BVHTree.FromObject(e,dg)
print('XX',eb.ray_cast(Vector((0.0329,-0.4,1.5344)),Vector((0,1,0))))
print('XX',[ (o.name,o.type) for o in bpy.data.objects])
