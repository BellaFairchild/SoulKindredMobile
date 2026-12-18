import bpy, numpy as np
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
P=lambda *a: print('XX',*a)
for zz in np.arange(0.05,1.40,0.05):
    m=np.abs(co[:,2]-zz)<0.012
    # torso part: |x|<0.2 ; legs separate?
    c=co[m]
    left=c[c[:,0]>0.01]; 
    # find gaps in x
    xs=np.sort(c[:,0])
    gaps=[(round(xs[i],3),round(xs[i+1],3)) for i in range(len(xs)-1) if xs[i+1]-xs[i]>0.015]
    P('z %.2f'%zz,'x',np.round([c[:,0].min(),c[:,0].max()],3),'y',np.round([c[:,1].min(),c[:,1].max()],3),'gaps',gaps)
