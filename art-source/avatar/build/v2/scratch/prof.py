import bpy, numpy as np
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; co=np.array([v.co[:] for v in b.data.vertices])
for z in np.arange(1.415,1.60,0.003):
    m=(np.abs(co[:,0])<0.0025)&(np.abs(co[:,2]-z)<0.0016)&(co[:,1]<-0.05)
    if m.sum(): P('z %.3f'%z, round(co[m,1].min(),4))
