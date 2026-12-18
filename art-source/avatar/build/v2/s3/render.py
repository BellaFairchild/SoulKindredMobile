import bpy, sys
sys.path.append('/workspace/soulkindred/avatar-build/v2/scratch'); from lib_render import *
O='/workspace/soulkindred/avatar-build/previews/v2/'
co=setup((600,1000),(0.95,0.94,0.93))
scn=bpy.context.scene; scn.render.engine='BLENDER_WORKBENCH'; scn.display.shading.color_type='MATERIAL'
scn.display.shading.light='STUDIO'; scn.render.film_transparent=True
scn.display.shading.show_cavity=True
shoot(co,(0,0,0.83),(0,-1,0),1.9,O+'front.png')
shoot(co,(0,0,0.83),(1,0,0),1.9,O+'side.png')
shoot(co,(0,0,0.83),(0,1,0),1.9,O+'back.png')
scn.render.resolution_x=scn.render.resolution_y=800
shoot(co,(0,-0.05,1.52),(0,-1,0),0.36,O+'face_closeup.png')
