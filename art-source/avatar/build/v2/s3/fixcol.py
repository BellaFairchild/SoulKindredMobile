import bpy
for m in bpy.data.materials:
    if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes:
        c=m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
        f=lambda x: 12.92*x if x<=0.0031308 else 1.055*x**(1/2.4)-0.055
        m.diffuse_color=(f(c[0]),f(c[1]),f(c[2]),1)
bpy.ops.wm.save_mainfile()
