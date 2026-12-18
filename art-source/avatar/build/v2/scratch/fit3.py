import bpy, numpy as np
co=np.array([v.co[:] for v in bpy.data.objects['Body'].data.vertices])
P=lambda *a: print('XX',*a)
# arm axis along t = x + 0.55 z
t=co[:,0]+0.55*co[:,2]
for lo in np.arange(0.55,1.15,0.025):
    m=(t>=lo)&(t<lo+0.025)&(co[:,0]>0.12)
    c=co[m]
    if len(c)<3: continue
    cen=c.mean(0); r=np.linalg.norm(c-cen,axis=1)
    P('t=%.3f n=%d centre=(%.3f,%.3f,%.3f) rmean=%.3f rmax=%.3f'%(lo+0.0125,len(c),*cen,r.mean(),r.max()))
# torso right side: x extent of torso only using |x|<0.2
P('--- torso sides')
for z in np.arange(0.80,1.36,0.02):
    m=(np.abs(co[:,2]-z)<0.008)&(np.abs(co[:,0])<0.2)&((co[:,0]+0.55*co[:,2])<0.5)
    c=co[m]
    if len(c)<3: continue
    P('z=%.2f x[%.3f,%.3f] y[%.3f,%.3f]'%(z,c[:,0].min(),c[:,0].max(),c[:,1].min(),c[:,1].max()))
P('--- crotch')
m=(np.abs(co[:,0])<0.02)&(co[:,2]>0.5)&(co[:,2]<0.9)
c=co[m]; P('crotch z range', c[:,2].min().round(3), 'y', c[:,1].min().round(3), c[:,1].max().round(3))
P('--- feet +x')
for y in np.arange(-0.16,0.10,0.02):
    m=(np.abs(co[:,1]-y)<0.01)&(co[:,0]>0.02)&(co[:,2]<0.12)
    c=co[m]
    if len(c)<3: continue
    P('y=%.2f x[%.3f,%.3f] z[%.3f,%.3f]'%(y,c[:,0].min(),c[:,0].max(),c[:,2].min(),c[:,2].max()))
