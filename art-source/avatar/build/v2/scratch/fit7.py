import bpy, numpy as np
co=np.array([v.co[:] for v in bpy.data.objects['Body'].data.vertices])
P=lambda *a: print('XX',*a)
for z in np.arange(1.20,1.42,0.01):
    m=(np.abs(co[:,2]-z)<0.005)&(np.abs(co[:,0])<0.15)
    c=co[m]
    if len(c)==0: continue
    xs=np.unique(np.round(np.abs(c[:,0]),3))
    P('z=%.2f |x| max=%.3f  xsorted=%s'%(z,np.abs(c[:,0]).max(),xs[:12]))
# hands: along arm direction, find wrist
P('--- hands/wrist slices by z')
for z in np.arange(0.70,0.92,0.015):
    m=(np.abs(co[:,2]-z)<0.0075)&(co[:,0]>0.27)
    c=co[m]
    if len(c)==0: continue
    P('z=%.3f x[%.3f,%.3f] y[%.3f,%.3f] n=%d'%(z,c[:,0].min(),c[:,0].max(),c[:,1].min(),c[:,1].max(),len(c)))
