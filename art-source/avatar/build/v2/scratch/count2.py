import bpy, numpy as np
b=bpy.data.objects['Body']; me=b.data; me.calc_loop_triangles()
co=np.array([v.co[:] for v in me.vertices])
T=np.array([t.vertices[:] for t in me.loop_triangles])
cen=co[T].mean(1)
def cnt(mask,name): print('XX',name,int(mask.sum()))
head=cen[:,2]>1.365
hand=(np.abs(cen[:,0])>0.30)&(cen[:,2]<0.84)
cnt(head,'head+neck above 1.365'); cnt(hand,'hands |x|>0.30 z<0.84')
cnt(~(head|hand),'rest')
# neck profile
for z in np.arange(1.30,1.45,0.01):
    m=np.abs(co[:,2]-z)<0.006
    if m.sum(): print('XX z=%.3f xwidth=%.3f y=[%.3f,%.3f]'%(z,np.abs(co[m][:,0]).max(),co[m][:,1].min(),co[m][:,1].max()))
