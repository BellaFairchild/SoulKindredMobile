import bpy, numpy as np, bmesh
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
co=np.array([v.co[:] for v in bm.verts])
m=(np.abs(co[:,0])>0.015)&(np.abs(co[:,0])<0.05)&(co[:,2]>1.515)&(co[:,2]<1.556)
# classify: verts in front layer (y<-0.12) vs back (y>-0.115)
front=m&(co[:,1]<-0.12); back=m&(co[:,1]>-0.115)
print('front verts',front.sum(),'back verts',back.sum())
# check if front and back are connected by edges
fidx=set(np.where(front)[0]); bidx=set(np.where(back)[0])
cross=0
for e in bm.edges:
    a,c=e.verts[0].index,e.verts[1].index
    if (a in fidx and c in bidx) or (c in fidx and a in bidx): cross+=1
print('edges crossing front/back',cross)
# face count with centers in region
