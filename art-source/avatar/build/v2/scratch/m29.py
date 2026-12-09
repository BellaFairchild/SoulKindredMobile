import bpy, numpy as np
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
P=lambda *a: print('XX',*a)
# center profile: front-most y for |x|<0.003
for z in np.arange(1.41,1.60,0.004):
    m=(np.abs(co[:,0])<0.003)&(np.abs(co[:,2]-z)<0.002)&(co[:,1]<0)
    if m.sum(): P('z %.3f'%z,'front y',round(co[m,1].min(),4))
