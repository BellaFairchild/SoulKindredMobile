import bpy, numpy as np
from collections import defaultdict
b=bpy.data.objects['Body']; me=b.data
uv=me.uv_layers.active.data
# UV islands via shared uv edges
parent={}
def f(x):
    while parent.setdefault(x,x)!=x: x=parent[x]
    return x
def u(a,b): parent[f(a)]=f(b)
key={}
def kid(p):
    k=(round(p[0],5),round(p[1],5))
    if k not in key: key[k]=len(key)
    return key[k]
for poly in me.polygons:
    ids=[kid(uv[li].uv) for li in poly.loop_indices]
    for i in ids[1:]: u(ids[0],i)
islands=defaultdict(list)
for poly in me.polygons:
    islands[f(kid(uv[poly.loop_indices[0]].uv))].append(poly.index)
P=lambda *a: print('XX',*a)
for k,fs in sorted(islands.items(), key=lambda kv:-len(kv[1])):
    vs=set(v for i in fs for v in me.polygons[i].vertices)
    co=np.array([me.vertices[i].co[:] for i in vs])
    uvs=[tuple(uv[li].uv) for i in fs for li in me.polygons[i].loop_indices]
    ua=np.array(uvs)
    P('island faces',len(fs),'bbox3d',np.round(co.min(0),3),np.round(co.max(0),3),'uvbbox',np.round(ua.min(0),3),np.round(ua.max(0),3))
