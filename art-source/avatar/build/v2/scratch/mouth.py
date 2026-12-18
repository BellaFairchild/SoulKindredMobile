import bpy, numpy as np
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; me=b.data; co=np.array([v.co[:] for v in me.vertices])
# mouth corners: find where lip line ends. Scan horizontal line at z=1.462 (mouth gap)
for z in (1.460,1.4625,1.465):
    m=(np.abs(co[:,2]-z)<0.0012)&(co[:,1]<-0.1)&(co[:,0]>=0)
    pts=sorted(co[m],key=lambda p:p[0])
    P('z',z,' '.join('(%.3f,%.3f)'%(p[0],p[1]) for p in pts))
# nose width: at nose tip z
for z in (1.490,1.494,1.497):
    m=(np.abs(co[:,2]-z)<0.0012)&(co[:,1]<-0.12)&(co[:,0]>=0)
    pts=sorted(co[m],key=lambda p:p[0])
    P('nose z',z,' '.join('(%.3f,%.3f)'%(p[0],p[1]) for p in pts))
