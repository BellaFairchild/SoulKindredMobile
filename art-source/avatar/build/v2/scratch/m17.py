import bpy, numpy as np
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
me.calc_loop_triangles()
fc=np.array([np.mean([co[i] for i in t.vertices],axis=0) for t in me.loop_triangles])
P=lambda *a: print('XX',*a)
P('total tris',len(fc))
for z0,z1,lab in [(1.40,2,'head+neck'),(1.25,1.40,'shoulders'),(0.9,1.25,'torso'),(0.45,0.9,'upper legs'),(0.1,0.45,'lower legs'),(-1,0.1,'feet')]:
    m=(fc[:,2]>=z0)&(fc[:,2]<z1); P(lab,int(m.sum()))
arms=np.abs(fc[:,0])>0.2
P('arms+hands |x|>0.2', int(arms.sum()))
# head tris: z>1.40
P('uv layers',[u.name for u in me.uv_layers])
# hands: find wrist
for x0 in np.arange(0.2,0.43,0.02):
    m=(np.abs(co[:,0])>x0)&(np.abs(co[:,0])<x0+0.02)
    if m.sum(): P('x %.2f z %.3f..%.3f y %.3f..%.3f n %d'%(x0,co[m,2].min(),co[m,2].max(),co[m,1].min(),co[m,1].max(),m.sum()))
