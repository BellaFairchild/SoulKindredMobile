import bpy, numpy as np
b=bpy.data.objects['Body']; me=b.data
P=lambda *a: print('XX',*a)
me.calc_loop_triangles()
co=np.array([v.co[:] for v in me.vertices])
# per-triangle region classification using centroid
cen=np.array([np.mean([co[i] for i in t.vertices],axis=0) for t in me.loop_triangles])
x,y,z=cen.T
head=(z>1.415)
hand=(np.abs(x)>0.315)&(z<1.0)&(z>0.6)
P('head+neck tris',int(head.sum()),'hand tris',int(hand.sum()),'rest',int((~(head|hand)).sum()))
# landmarks
def sl(cond, lab):
    m=cond
    if m.sum(): P(lab,'n',int(m.sum()),'x',np.round([co[m,0].min(),co[m,0].max()],4),'y',np.round([co[m,1].min(),co[m,1].max()],4),'z',np.round([co[m,2].min(),co[m,2].max()],4))
# shoulder joint: widest of torso at shoulder height
for zz in np.arange(1.25,1.42,0.01):
    m=np.abs(co[:,2]-zz)<0.005
    P('z %.2f'%zz,'xext',round(np.abs(co[m,0]).max(),4))
# crotch: lowest point on center line between legs
m=(np.abs(co[:,0])<0.004)&(co[:,2]<1.0)&(co[:,2]>0.5)
P('center low', np.round(co[m][np.argmin(co[m,2])],4) if m.sum() else None)
# neck
for zz in np.arange(1.36,1.45,0.005):
    m=(np.abs(co[:,2]-zz)<0.0025)&(np.abs(co[:,0])<0.08)
    if m.sum(): P('neck z %.3f'%zz,'xwidth',round(2*np.abs(co[m,0]).max(),4),'y',np.round([co[m,1].min(),co[m,1].max()],4))
# chin/jaw: lowest of head front
m=(np.abs(co[:,0])<0.01)&(co[:,1]<-0.1)&(co[:,2]<1.47)&(co[:,2]>1.40)
P('chin area', np.round(co[m][np.argmin(co[m,2])],4))
# skull top
P('top', round(co[:,2].max(),4))
