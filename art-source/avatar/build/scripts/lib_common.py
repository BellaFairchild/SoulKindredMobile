# Shared helpers for the Lilac build scripts (copied into v1 script by include-style exec).
import bpy, bmesh, math, os, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion
R = math.radians
C = bpy.context; scn = C.scene

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple([(x/12.92 if x <= 0.04045 else ((x+0.055)/1.055)**2.4) for x in c] + [1.0])
def sstep(a, b, x):
    t = min(1, max(0, (x-a)/(b-a))); return t*t*(3-2*t)
def link(ob): scn.collection.objects.link(ob); return ob
def new_obj(name, verts, faces):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    return link(bpy.data.objects.new(name, me))
def from_bm(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(name, me))
def fix_normals(ob, center=None):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    if center is None: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    else:
        for f in bm.faces:
            if f.normal.dot(f.calc_center_median() - Vector(center)) < 0: f.normal_flip()
    bm.to_mesh(ob.data); bm.free()
def apply_all(ob):
    dg = C.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear(); old = ob.data; ob.data = me; bpy.data.meshes.remove(old)
def join(objs, name):
    for o in C.view_layer.objects: o.select_set(False)
    for o in objs: o.select_set(True)
    C.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    objs[0].name = name; objs[0].data.name = name; return objs[0]
def vgroup(ob, name, idx=None, w=1.0):
    g = ob.vertex_groups.get(name) or ob.vertex_groups.new(name=name)
    g.add(list(range(len(ob.data.vertices))) if idx is None else idx, w, 'REPLACE'); return g
def loft(name, pts, radii, hint=(0, -1, 0), seg=12, n=2.0, caps=(True, True)):
    pts = [Vector(p) for p in pts]; hint = Vector(hint); verts = []; faces = []; N = len(pts)
    for i, p in enumerate(pts):
        t = (pts[min(i+1, N-1)] - pts[max(i-1, 0)]).normalized()
        a = hint - t*hint.dot(t)
        if a.length < 1e-6: a = Vector((1, 0, 0)) - t*t.x
        a.normalize(); b = t.cross(a)
        r = radii[i]; rs, rf = (r, r) if not isinstance(r, (tuple, list)) else r
        for k in range(seg):
            ang = 2*math.pi*k/seg; c, s = math.cos(ang), math.sin(ang)
            cx = math.copysign(abs(c)**(2/n), c); sy = math.copysign(abs(s)**(2/n), s)
            verts.append(p + b*rs*cx + a*rf*sy)
    for i in range(N-1):
        for k in range(seg):
            k1 = (k+1) % seg; faces.append((i*seg+k, i*seg+k1, (i+1)*seg+k1, (i+1)*seg+k))
    if caps[0]: faces.append(tuple(reversed(range(seg))))
    if caps[1]: faces.append(tuple((N-1)*seg+k for k in range(seg)))
    ob = new_obj(name, verts, faces); fix_normals(ob); return ob
def ellipsoid(name, c, s, u=16, v=10, rot=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1.0)
    M = Matrix.Diagonal((s[0], s[1], s[2], 1.0))
    if rot: M = rot.to_4x4() @ M
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ M, verts=bm.verts)
    return from_bm(name, bm)
def snap(p, ob, off):
    ok, loc, nor, i = ob.closest_point_on_mesh(Vector(p))
    return loc + nor*off
def ray_front(ob, x, z):
    ok, loc, nor, i = ob.ray_cast(Vector((x, -0.6, z)), Vector((0, 1, 0)))
    return loc, nor
