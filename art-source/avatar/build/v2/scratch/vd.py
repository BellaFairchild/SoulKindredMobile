import bpy, numpy as np
b=bpy.data.objects['Body']; co=np.array([v.co[:] for v in b.data.vertices])
m=(co[:,0]>0.028)&(co[:,0]<0.038)&(co[:,1]<-0.12)&(co[:,2]>1.51)&(co[:,2]<1.56)
print('XX', sorted(np.round(co[m][:,[1,2]],4).tolist()))
