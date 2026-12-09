import bpy, numpy as np
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
print('XX bbox',co.min(0).round(3),co.max(0).round(3))
for z in np.arange(0.02,1.65,0.05):
    m=np.abs(co[:,2]-z)<0.025
    if m.sum()==0: continue
    c=co[m]
    torso=c[np.abs(c[:,0])<0.18]; arm=c[c[:,0]>=0.18]
    if len(torso):
        # separate legs?
        xs=np.sort(torso[:,0]); 
        gap=np.diff(xs).max() if len(xs)>1 else 0
        print('XX z=%.2f torso n=%d x=[%.3f,%.3f] y=[%.3f,%.3f] maxgap=%.3f | arm x=[%.3f,%.3f] y=[%.3f,%.3f]'%(z,len(torso),torso[:,0].min(),torso[:,0].max(),torso[:,1].min(),torso[:,1].max(),gap, arm[:,0].min() if len(arm) else 0, arm[:,0].max() if len(arm) else 0, arm[:,1].min() if len(arm) else 0, arm[:,1].max() if len(arm) else 0))
