import bpy, numpy as np, bmesh
b=bpy.data.objects['Body']; me=b.data
co=np.array([v.co[:] for v in me.vertices])
bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
# eye region: find vertices that are local "back" pockets: 
m=(co[:,0]>0.012)&(co[:,0]<0.055)&(co[:,2]>1.515)&(co[:,2]<1.555)&(co[:,1]<-0.10)
idx=np.where(m)[0]
# print points sorted by y (front-most = smallest y)
pts=co[idx]; o=np.argsort(pts[:,1])
for i in o: print('%5d x %.4f y %.4f z %.4f'%(idx[i],*pts[i]))
