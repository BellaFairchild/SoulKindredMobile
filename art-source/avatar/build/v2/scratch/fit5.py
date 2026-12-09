import bpy, numpy as np
co=np.array([v.co[:] for v in bpy.data.objects['Body'].data.vertices])
P=lambda *a: print('XX',*a)
def arm(c):
    x,y,z=c[:,0],c[:,1],c[:,2]
    return (x>0.10)&(z<1.345)&(x>0.455-0.235*z)
def hands(c):
    x,z=c[:,0],c[:,2]
    return (x>0.29)&(z<0.85)
A=arm(co); H=hands(co)
P('verts arm',A.sum(),'hands',H.sum())
for z in np.arange(0.80,1.34,0.03):
    m=(np.abs(co[:,2]-z)<0.012)&(~A)&(~H)
    c=co[m]
    if len(c)<3: continue
    P('torso z=%.2f x[%.3f,%.3f] yF=%.3f yB=%.3f  front@x.07=%.3f back@x.07=%.3f'%(z,c[:,0].min(),c[:,0].max(),c[:,1].min(),c[:,1].max(),
      c[np.abs(c[:,0]-0.07)<0.02][:,1].min() if (np.abs(c[:,0]-0.07)<0.02).any() else 0, c[np.abs(c[:,0]-0.07)<0.02][:,1].max() if (np.abs(c[:,0]-0.07)<0.02).any() else 0))
for z in np.arange(0.80,1.36,0.03):
    m=(np.abs(co[:,2]-z)<0.012)&A
    c=co[m]
    if len(c)<3: continue
    P('arm z=%.2f x[%.3f,%.3f] cx=%.3f y[%.3f,%.3f] cy=%.3f'%(z,c[:,0].min(),c[:,0].max(),(c[:,0].min()+c[:,0].max())/2,c[:,1].min(),c[:,1].max(),(c[:,1].min()+c[:,1].max())/2))
for z in np.arange(0.05,0.86,0.04):
    m=(np.abs(co[:,2]-z)<0.015)&(co[:,0]>0)&(~H)
    c=co[m]
    P('leg z=%.2f x[%.3f,%.3f] cx=%.3f y[%.3f,%.3f] cy=%.3f'%(z,c[:,0].min(),c[:,0].max(),(c[:,0].min()+c[:,0].max())/2,c[:,1].min(),c[:,1].max(),(c[:,1].min()+c[:,1].max())/2))
P('hand bbox', co[H].min(0).round(3), co[H].max(0).round(3))
