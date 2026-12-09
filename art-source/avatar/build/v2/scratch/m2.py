import bpy, numpy as np, bmesh
b=bpy.data.objects['Body']; me=b.data
bm=bmesh.new(); bm.from_mesh(me)
co=np.array([v.co[:] for v in bm.verts])
# eye socket: search region x 0.015..0.05, z 1.50..1.56, front
m=(np.abs(co[:,0])>0.01)&(np.abs(co[:,0])<0.06)&(co[:,2]>1.49)&(co[:,2]<1.57)
idx=np.where(m)[0]
# for each vertex compute if it's "inside" a socket: local front-most vs neighbours
for z in np.arange(1.49,1.575,0.005):
    mm=m&(np.abs(co[:,2]-z)<0.0025)&(co[:,1]<0)
    if mm.sum():
        xs=co[mm,0]; ys=co[mm,1]
        print('z %.3f n %d x %.3f..%.3f y %.3f..%.3f'%(z,mm.sum(),xs.min(),xs.max(),ys.min(),ys.max()))
# boundary edges (holes?)
bnd=[e for e in bm.edges if e.is_boundary]; print('boundary edges',len(bnd))
# non-manifold
nm=[e for e in bm.edges if not e.is_manifold and not e.is_boundary]; print('nonmanifold',len(nm))
# UV seams count
print('seam edges', sum(1 for e in bm.edges if e.seam))
