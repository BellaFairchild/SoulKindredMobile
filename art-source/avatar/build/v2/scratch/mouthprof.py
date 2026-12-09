import bpy, numpy as np
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; co=np.array([v.co[:] for v in b.data.vertices])
for z in np.arange(1.440,1.484,0.002):
    m=(np.abs(co[:,0])<0.003)&(np.abs(co[:,2]-z)<0.0011)&(co[:,1]<-0.1)
    P('z %.3f'%z, round(co[m,1].min(),4) if m.sum() else None)
# mouth width: corner detection - lip line at z 1.462 across x
for x in np.arange(0,0.036,0.003):
    m=(np.abs(co[:,0]-x)<0.0015)&(co[:,1]<-0.12)&(co[:,2]>1.45)&(co[:,2]<1.476)
    P('x %.3f'%x, 'n',int(m.sum()))
