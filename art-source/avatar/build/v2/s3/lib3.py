import bpy, bmesh, math
from mathutils import Vector, Matrix
D='/workspace/soulkindred/avatar-build/v2/'
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple([(x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4) for x in c]+[1.0])
def mat(name,hexc):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name); m.use_nodes=True; c=lin(hexc)
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=c; m.diffuse_color=c; return m
def link(o): bpy.context.scene.collection.objects.link(o); return o
def setmat(o,m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
def loft(name,pts,radii,seg=12,n=2.0,hint=(0,-1,0)):
    pts=[Vector(p) for p in pts]; hint=Vector(hint); V=[];F=[];N=len(pts)
    for i,p in enumerate(pts):
        t=(pts[min(i+1,N-1)]-pts[max(i-1,0)]).normalized(); a=hint-t*hint.dot(t)
        if a.length<1e-6: a=Vector((1,0,0))-t*t.x
        a.normalize(); b=t.cross(a); r=radii[i]; rs,rf=(r,r) if not isinstance(r,(tuple,list)) else r
        for k in range(seg):
            g=2*math.pi*k/seg; c,s=math.cos(g),math.sin(g)
            V.append(p+b*rs*math.copysign(abs(c)**(2/n),c)+a*rf*math.copysign(abs(s)**(2/n),s))
    for i in range(N-1):
        for k in range(seg): k1=(k+1)%seg; F.append((i*seg+k,i*seg+k1,(i+1)*seg+k1,(i+1)*seg+k))
    F.append(tuple(reversed(range(seg)))); F.append(tuple((N-1)*seg+k for k in range(seg)))
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); me.update()
    o=link(bpy.data.objects.new(name,me)); fixn(o); return o
def ell(name,c,s,u=16,v=10):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=u,v_segments=v,radius=1.0)
    bmesh.ops.transform(bm,matrix=Matrix.Translation(c)@Matrix.Diagonal((*s,1)),verts=bm.verts)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(name,me))
def torus(name,c,R,r,nu=24,nv=8,wob=0.0):
    V=[];F=[]
    for i in range(nu):
        a=2*math.pi*i/nu; rr=r*(1+wob*math.sin(7*a))
        for j in range(nv):
            b=2*math.pi*j/nv; V.append(Vector(c)+Vector(((R+rr*math.cos(b))*math.cos(a),(R+rr*math.cos(b))*math.sin(a),rr*math.sin(b))))
    for i in range(nu):
        for j in range(nv): F.append((i*nv+j,i*nv+(j+1)%nv,((i+1)%nu)*nv+(j+1)%nv,((i+1)%nu)*nv+j))
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],F); me.update()
    o=link(bpy.data.objects.new(name,me)); fixn(o); return o
def fixn(o):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
def join(objs,name):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.join(); objs[0].name=name; return objs[0]
def tris():
    t=0
    for o in bpy.data.objects:
        if o.type=='MESH': o.data.calc_loop_triangles(); t+=len(o.data.loop_triangles)
    return t
def save(note):
    bpy.ops.wm.save_as_mainfile(filepath=D+'stage3_dressed.blend')
    import time
    with open(D+'PROGRESS.md','a') as f: f.write('- [x] %s %s (total %d triangles) -> stage3_dressed.blend\n'%(time.strftime('%H:%M'),note,tris()))
    print('XX saved',note,tris())
