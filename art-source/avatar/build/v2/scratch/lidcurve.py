import bpy, numpy as np
P=lambda *a: print('XX',*a)
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
adj={}
for e in me.edges:
    a,c=e.vertices; adj.setdefault(a,set()).add(c); adj.setdefault(c,set()).add(a)
c0=np.array([0.0329,1.5344])
m=(co[:,0]>0.010)&(co[:,0]<0.056)&(co[:,2]>1.512)&(co[:,2]<1.558)&(co[:,1]<-0.118)
idx=set(np.where(m)[0])
# rim: front-layer vertices that have a neighbour on an inner layer (y larger by > 0.002) inside region
rim=[]
for i in idx:
    if co[i,1] < -0.128:
        for j in adj[i]:
            if co[j,1] > co[i,1]+0.0022 and j in idx:
                rim.append(i); break
rim=np.array(rim)
P('rim',len(rim))
ang=np.degrees(np.arctan2(co[rim,2]-c0[1],co[rim,0]-c0[0]))
o=np.argsort(ang)
for k in o:
    i=rim[k]; P('%5d x %.4f y %.4f z %.4f ang %4.0f'%(i,co[i,0],co[i,1],co[i,2],ang[k]))
