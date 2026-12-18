import bpy, numpy as np
from mathutils import Vector
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
# region around left eye
for s,lab in ((1,'L'),(-1,'R')):
    m=(co[:,0]*s>0.012)&(co[:,0]*s<0.052)&(co[:,2]>1.515)&(co[:,2]<1.555)&(co[:,1]<-0.10)
    idx=np.where(m)[0]
    # classify by layer
    P(lab,'region verts',len(idx))
# find lid margin: vertices on front surface whose neighbour is inner (going back)
# Use: for each vertex compute if it is on the rim = has edges connecting front outer to inner surface
adj={}
for e in me.edges:
    a,c=e.vertices; adj.setdefault(a,[]).append(c); adj.setdefault(c,[]).append(a)
c=np.array([0.0329,-0.1216,1.5344])
m=(co[:,0]>0.012)&(co[:,0]<0.052)&(co[:,2]>1.515)&(co[:,2]<1.556)
idx=np.where(m)[0]
rim=[]
for i in idx:
    # front-facing outer surface vertex: y < -0.128
    if co[i,1]<-0.129:
        nb=adj[i]
        # has a neighbour with y significantly larger (going inward)
        if any(co[j,1]>co[i,1]+0.0025 for j in nb):
            rim.append(i)
P('rim candidates',len(rim))
pts=co[rim]
o=np.argsort(np.arctan2(pts[:,2]-c[2],pts[:,0]-c[0]))
for i in np.array(rim)[o]:
    P('rim %5d'%i, np.round(co[i],4), 'ang %.0f'%np.degrees(np.arctan2(co[i,2]-c[2],co[i,0]-c[0])))
