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

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.render.fps = 30
OUT = '/workspace/soulkindred/avatar-build'
COL = dict(skin='#E3A07D', cheek='#D98466', lips='#C46953', brows='#B08A5A', lash='#4A3426',
           hair='#E8C77A', hair_dark='#C9A35A', tie='#BBA6DD', iris='#4A90D9', iris_rim='#2C5A92',
           pupil='#14202E', sclera='#F6F1EC', hoodie='#1B98A6', joggers='#F2EDE8', shoe='#BBA6DD', sole='#F7F7F5')
MATS = {}
def mat(name, hexc, rough=0.75, vcol=False, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    p.inputs['Base Color'].default_value = lin(hexc)
    if emit:
        p.inputs['Emission Color'].default_value = lin(hexc); p.inputs['Emission Strength'].default_value = emit
    if vcol:
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        nt.links.new(vc.outputs['Color'], p.inputs['Base Color'])
    MATS[name] = m; return m
mat('skin', COL['skin'], 0.6, vcol=True); mat('lips', COL['lips'], 0.5); mat('brows', COL['brows'], 0.8)
mat('lash', COL['lash'], 0.8); mat('hair', COL['hair'], 0.55, vcol=True); mat('hair_tie', COL['tie'], 0.8)
mat('sclera', COL['sclera'], 0.3); mat('iris', COL['iris'], 0.3); mat('iris_rim', COL['iris_rim'], 0.3)
mat('pupil', COL['pupil'], 0.3); mat('eye_highlight', '#FFFFFF', 0.2, emit=1.5)
mat('hoodie', COL['hoodie'], 0.9); mat('joggers', COL['joggers'], 0.9); mat('shoe', COL['shoe'], 0.7); mat('sole', COL['sole'], 0.7)

def finish(ob, sub=1, m=None, solid=0.0):
    if solid:
        md = ob.modifiers.new('solid', 'SOLIDIFY'); md.thickness = solid; md.offset = -1
    if sub:
        md = ob.modifiers.new('sub', 'SUBSURF'); md.levels = sub; md.render_levels = sub
    if ob.modifiers: apply_all(ob)
    for p in ob.data.polygons: p.use_smooth = True
    if m: ob.data.materials.clear(); ob.data.materials.append(MATS[m])
    return ob
# ---------------- HEAD v1: one sphere mesh with two eye-opening holes ----------------
HC = Vector((0, 0, 1.455))
def shape_head(co, scale=1.0):
    x, y, z = co
    t = max(0.0, -z)
    x *= 1 - 0.30*t**1.6
    y *= 1 - 0.10*t**1.5
    if y > 0: y *= 1.06
    rz = 0.120 if z > 0 else 0.098
    return Vector((x*0.095*scale, y*0.105*scale, z*rz*scale)) + HC

RE = 0.0245           # eyeball radius
EO = 0.0212           # half-distance between eye centres
EYE_Z = 1.4485
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=192, v_segments=144, radius=1.0)
for v in bm.verts: v.co = shape_head(v.co)
me = bpy.data.meshes.new('Head'); bm.to_mesh(me); bm.free()
head = link(bpy.data.objects.new('Head', me))
def proj(x, z):
    loc, nor = ray_front(head, x, z)
    return Vector((x, loc.y, z))
EYE_C = {}; EYEBALL = {}
for s_, tag in ((1, 'L'), (-1, 'R')):
    loc, nor = ray_front(head, s_*EO, EYE_Z)
    EYE_C[tag] = Vector((s_*EO, loc.y, EYE_Z))
    EYEBALL[tag] = Vector((s_*EO, loc.y + 0.95*RE, EYE_Z))

def opening_curve(ang):
    up = max(0.0, math.sin(ang)); dn = max(0.0, -math.sin(ang))
    outer = max(0.0, math.cos(ang))**3
    A = 0.0186
    B = 0.0154*up + 0.0110*dn
    return (A*math.cos(ang), (B*math.sin(ang) + 0.0012*outer))
def inside_opening(tag, c):
    s_ = 1 if tag == 'L' else -1
    if c.y > -0.02 or c.x*s_ < -0.004: return False
    ang = math.atan2(c.z - EYE_Z, (c.x - s_*EO)*s_)
    bx, bz = opening_curve(ang)
    rb = math.hypot(bx, bz); rc = math.hypot(c.x - s_*EO, c.z - EYE_Z)
    return rc < rb

bm = bmesh.new(); bm.from_mesh(head.data)
kill = [f for f in bm.faces if any(inside_opening(t, f.calc_center_median()) for t in ('L', 'R'))]
bmesh.ops.delete(bm, geom=kill, context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
print('deleted eye faces', len(kill))
bm.to_mesh(head.data); bm.free()

# decimate the dense sphere down (keep the rims)
md = head.modifiers.new('dec', 'DECIMATE'); md.ratio = 0.32; md.decimate_type = 'COLLAPSE'
apply_all(head)
bm = bmesh.new(); bm.from_mesh(head.data)
def loops_of(bm):
    seen = set(); out = []
    for e in bm.edges:
        if not e.is_boundary or e in seen: continue
        st = [e]; seen.add(e); vs = set()
        while st:
            ce = st.pop(); vs.update(ce.verts)
            for v in ce.verts:
                for ne in v.link_edges:
                    if ne.is_boundary and ne not in seen: seen.add(ne); st.append(ne)
        out.append(list(vs))
    return out
print('boundary loops after decimate', [len(l) for l in loops_of(bm)])

# ---- smooth the rims onto the opening curve and add eyelid shells that wrap the eyeball ----
NB = 24
RIM = {}
bm = bmesh.new(); bm.from_mesh(head.data)
for l in loops_of(bm):
    cx = sum(v.co.x for v in l)/len(l)
    tag = 'L' if cx > 0 else 'R'
    s_ = 1 if tag == 'L' else -1
    l.sort(key=lambda v: math.atan2(v.co.z - EYE_Z, (v.co.x - s_*EO)*s_))
    RIM[tag] = l
    n = len(l)
    # resample: place n vertices evenly by angle on the opening curve, keeping vertex order
    for k, v in enumerate(l):
        a = -math.pi + 2*math.pi*(k + 0.5)/n
        dx, dz = opening_curve(a)
        p = proj(s_*EO + s_*dx, EYE_Z + dz)
        v.co = p
bm.to_mesh(head.data); bm.free()

# ---------------- EYELIDS: a ring of lid surface from each rim inward over the eyeball ----------------
bm = bmesh.new(); bm.from_mesh(head.data); bm.verts.ensure_lookup_table()
LID = {}
for l in loops_of(bm):
    cx = sum(v.co.x for v in l)/len(l); tag = 'L' if cx > 0 else 'R'
    s_ = 1 if tag == 'L' else -1
    l.sort(key=lambda v: math.atan2(v.co.z - EYE_Z, (v.co.x - s_*EO)*s_))
    LID[tag] = l
NL = 3          # lid rows
LIDROWS = {}; LID_INNER = {}
for s_, tag in ((1, 'L'), (-1, 'R')):
    rim = LID[tag]; n = len(rim); c = EYEBALL[tag]
    rows = [rim]
    for j in range(1, NL+1):
        row = []
        f = j/NL
        for k, v in enumerate(rim):
            p = v.co
            # move inward toward the eyeball centre in (x,z), and onto the eyeball surface in y
            x = p.x + (c.x - p.x)*0.10*f
            z = p.z + (c.z - p.z)*0.10*f
            # eyeball front surface
            dx = x - c.x; dz = z - c.z
            yb = c.y - math.sqrt(max(RE*RE*1.012 - dx*dx - dz*dz, 1e-9)) - 0.0004
            y = yb
            nv = bm.verts.new((x, y, z)); row.append(nv)
        rows.append(row)
    for j in range(NL):
        for k in range(n):
            k1 = (k+1) % n
            bm.faces.new((rows[j][k], rows[j][k1], rows[j+1][k1], rows[j+1][k]))
    LIDROWS[tag] = rows
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# flip lid faces so they face outward (forward, -y)
for tag in LIDROWS:
    for j in range(len(LIDROWS[tag])-1):
        pass
bm.normal_update()
bad = 0
for tag in LIDROWS:
    rows = LIDROWS[tag]
    for f in bm.faces:
        if f.verts[0] in rows[NL] or f.verts[0] in rows[1]:
            if f.normal.y > 0: f.normal_flip(); bad += 1
print('lid faces flipped', bad)
# tag lid vertices for shape keys
bm.verts.index_update()
LID_TAG = {}
for tag in LIDROWS:
    rows = LIDROWS[tag]
    LID_TAG[tag] = dict(rim=[v.index for v in rows[0]], rows=[[v.index for v in r] for r in rows])
bm.to_mesh(head.data); bm.free()
for p in head.data.polygons: p.use_smooth = True

# ---------------- EYEBALLS ----------------
eyeparts = []
for tag in ('L', 'R'):
    c = EYEBALL[tag]
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=RE)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(R(90), 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=c)
    ob = from_bm('eye_'+tag, bm); eyeparts.append(ob)
eyes = join(eyeparts, 'Eyes')
# ---------------- HAIR ----------------
Hy = [-1, -0.7, -0.3, 0.15, 0.45, 1]
def cap_pt(th, ph):
    d = Vector((math.sin(ph)*math.sin(th), -math.sin(ph)*math.cos(th), math.cos(ph)))
    w = shape_head(d); return HC + (w - HC)*Vector((1.065, 1.06, 1.05)) + Vector((0, 0.002, 0.004))
NA, NR = 36, 12; verts = [None]; faces = []
for i in range(NA):
    th = 2*math.pi*i/NA; uy = -math.cos(th)
    lo, hi = 0.05, math.pi*0.95
    for _ in range(40):   # bisection: polar angle where the cap reaches the hairline
        mid = (lo + hi)/2; q = cap_pt(th, mid)
        H = float(np.interp(uy, Hy, [1.535 - 9.5*q.x*q.x, 1.535 - 9.5*q.x*q.x, 1.47, 1.482, 1.40, 1.395]))
        lo, hi = (mid, hi) if q.z > H else (lo, mid)
    for k in range(1, NR+1): verts.append(cap_pt(th, lo*(k/NR)**0.9))
verts[0] = cap_pt(0, 0)
for i in range(NA):
    j = (i+1) % NA
    faces.append((0, 1+i*NR, 1+j*NR))
    for k in range(NR-1): faces.append((1+i*NR+k, 1+i*NR+k+1, 1+j*NR+k+1, 1+j*NR+k))
cap = new_obj('hair_cap', verts, faces); fix_normals(cap, HC); finish(cap, 0, 'hair', solid=0.008)
hparts = [cap]
for i, (c, s) in enumerate([((0, 0.02, 1.622), (0.056, 0.052, 0.048)), ((0.02, 0.005, 1.64), (0.040, 0.037, 0.035)),
                            ((-0.021, 0.032, 1.637), (0.038, 0.035, 0.035)), ((0.003, 0.022, 1.662), (0.032, 0.031, 0.027))]):
    l = ellipsoid('bun%d' % i, Vector(c), s, 12, 9); finish(l, 0, 'hair'); hparts.append(l)
# face-framing pieces
for s in (1, -1):
    raw = [(0.058, -0.082, 1.53), (0.080, -0.068, 1.49), (0.090, -0.058, 1.44), (0.088, -0.050, 1.395), (0.080, -0.044, 1.36)]
    rad = [(0.012, 0.006), (0.011, 0.006), (0.010, 0.0055), (0.008, 0.005), (0.004, 0.004)]
    pts = [snap((s*p[0], p[1], p[2]), head, 0.009) for p in raw]
    fp = loft('frame', pts, rad, (s, -0.3, 0), seg=6); finish(fp, 1, 'hair'); hparts.append(fp)
hair = join(hparts, 'Hair')
# hair tie (scrunchie)
verts = []; faces = []; NU, NV = 28, 8
tc = Vector((0, 0.016, 1.588))
for i in range(NU):
    a = 2*math.pi*i/NU; rr = 0.011*(1 + 0.25*math.sin(7*a))
    for j in range(NV):
        b = 2*math.pi*j/NV
        verts.append(tc + Vector(((0.046 + rr*math.cos(b))*math.cos(a), (0.044 + rr*math.cos(b))*math.sin(a), rr*0.8*math.sin(b))))
for i in range(NU):
    for j in range(NV): faces.append((i*NV+j, i*NV+(j+1) % NV, ((i+1) % NU)*NV+(j+1) % NV, ((i+1) % NU)*NV+j))
tie = new_obj('tie', verts, faces); fix_normals(tie); finish(tie, 0, 'hair_tie')
hair = join([hair, tie], 'Hair')
ha, hd = lin(COL['hair']), lin(COL['hair_dark'])
tie_v = set(vv for poly in hair.data.polygons if hair.data.materials[poly.material_index].name == 'hair_tie' for vv in poly.vertices)
hr = [hd[i]/ha[i] for i in range(3)]
ca = hair.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for v in hair.data.vertices:
    z = v.co.z; w = 1 - sstep(1.40, 1.575, z)
    if z > 1.59: w = 0.45*(1 - sstep(1.59, 1.66, z))
    if v.index in tie_v: ca.data[v.index].color = (1, 1, 1, 1); continue
    ang = math.atan2(v.co.x, -v.co.y); w = min(1, w + 0.12*(0.5 + 0.5*math.sin(ang*18)))
    ca.data[v.index].color = [ha[i]*(1 + (hr[i]-1)*w) for i in range(3)] + [1]

# ---------------- BODY (neck + hands) ----------------
SH = {1: Vector((0.118, 0.0, 1.235))}; EL = {1: Vector((0.252, 0.012, 1.035))}; WR = {1: Vector((0.372, 0.0, 0.858))}
for d_ in (SH, EL, WR): d_[-1] = Vector((-d_[1].x, d_[1].y, d_[1].z))
neck = loft('neck', [(0, 0.012, 1.25), (0, 0.010, 1.32), (0, 0.006, 1.38), (0, 0.008, 1.43)],
            [(0.044, 0.042), (0.041, 0.039), (0.041, 0.040), (0.042, 0.042)], seg=12)
finish(neck, 1, 'skin')
FINGERS = {}
def hand(s):
    W = WR[s]; d = (WR[s] - EL[s]).normalized()
    w = Vector((0, -1, 0)); w = (w - d*w.dot(d)).normalized()
    n = d.cross(w)
    if n.x*s > 0: n = -n            # palm faces body
    out = []
    palm = loft('palm', [W - d*0.012, W + d*0.03, W + d*0.07, W + d*0.086],
                [(0.025, 0.013), (0.032, 0.016), (0.035, 0.015), (0.032, 0.012)], hint=n, seg=8, n=2.4)
    out.append(palm); joints = {}
    for nm, off, L, rr in (('Index', 0.021, 0.070, 0.0080), ('Middle', 0.007, 0.077, 0.0082), ('Ring', -0.007, 0.072, 0.0078), ('Pinky', -0.020, 0.057, 0.0068)):
        J = [W + d*0.080 + w*off]; dirv = d.copy()
        for seg_len, curl in ((0.45, 10), (0.30, 16), (0.25, 16)):
            ax = dirv.cross(n).normalized(); dirv = Matrix.Rotation(R(curl), 3, ax) @ dirv
            if dirv.dot(n) < 0: dirv = Matrix.Rotation(R(-2*curl), 3, ax) @ dirv
            J.append(J[-1] + dirv*L*seg_len)
        joints[nm] = J
        f = loft('f', J, [rr*1.2, rr*1.15, rr*1.05, rr*0.9], hint=n, seg=6); out.append(f)
    T0 = W + d*0.018 + w*0.022 + n*0.006; dirv = (d*0.55 + w*0.6 + n*0.4).normalized(); J = [T0]
    for L, curl in ((0.034, 8), (0.027, 12), (0.023, 12)):
        J.append(J[-1] + dirv*L); ax = dirv.cross(n).normalized()
        dirv = Matrix.Rotation(R(curl), 3, ax) @ dirv
        if dirv.dot(n) < 0: dirv = Matrix.Rotation(R(-2*curl), 3, ax) @ dirv
    joints['Thumb'] = J
    out.append(loft('t', J, [0.011, 0.0098, 0.0088, 0.0072], hint=n, seg=6))
    FINGERS[s] = joints
    for o in out: finish(o, 1, 'skin')
    return out
body = join([neck] + hand(1) + hand(-1), 'Body')
sk = lin(COL['skin'])
cb = body.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i in range(len(body.data.vertices)): cb.data[i].color = sk

# ---------------- HOODIE ----------------
TOR = [(0.832, 0.120, 0.082), (0.829, 0.156, 0.112), (0.842, 0.158, 0.114), (0.866, 0.161, 0.117), (0.888, 0.173, 0.125), (0.95, 0.177, 0.128),
       (1.03, 0.173, 0.124), (1.11, 0.172, 0.121), (1.17, 0.170, 0.116), (1.22, 0.160, 0.106), (1.258, 0.128, 0.092),
       (1.288, 0.088, 0.074), (1.305, 0.064, 0.058)]
TN = 2.3
tor = loft('torso', [(0, 0.0, z) for z, a, b in TOR], [(a, b) for z, a, b in TOR], seg=18, n=TN, caps=(False, True))
finish(tor, 1, 'hoodie')
def tor_y(x, z):
    T2 = TOR[1:]; zs = [t[0] for t in T2]; rx = float(np.interp(z, zs, [t[1] for t in T2])); ry = float(np.interp(z, zs, [t[2] for t in T2]))
    q = min(0.999, abs(x/rx)**TN); return -ry*(1 - q)**(1/TN)
hp = [tor]
for s in (1, -1):
    S, E, W = SH[s], EL[s], WR[s]
    pts = [S + Vector((-s*0.03, 0, -0.012)), S.lerp(E, 0.5), E, E.lerp(W, 0.45), E.lerp(W, 0.80), E.lerp(W, 0.88), E.lerp(W, 0.92), W + (W-E).normalized()*0.008]
    rad = [0.050, 0.051, 0.049, 0.048, 0.047, 0.040, 0.041, 0.038]
    sl = loft('sleeve', pts, rad, hint=(0, -1, 0), seg=12); finish(sl, 1, 'hoodie'); hp.append(sl)
hood = ellipsoid('hood', Vector((0, 0.085, 1.245)), (0.128, 0.068, 0.10), 20, 14, Matrix.Rotation(R(-14), 3, 'X'))
finish(hood, 0, 'hoodie'); hp.append(hood)
verts = []; faces = []; NU, NV = 24, 8; tc = Vector((0, 0.004, 1.312))
for i in range(NU):
    a = 2*math.pi*i/NU
    for j in range(NV):
        b = 2*math.pi*j/NV; rr = 0.025
        verts.append(tc + Vector(((0.070 + rr*math.cos(b))*math.sin(a), -(0.064 + rr*math.cos(b))*math.cos(a), rr*math.sin(b) - (0.012 if math.cos(a) > 0 else 0)*math.cos(a)**2)))
for i in range(NU):
    for j in range(NV): faces.append((i*NV+j, i*NV+(j+1) % NV, ((i+1) % NU)*NV+(j+1) % NV, ((i+1) % NU)*NV+j))
col = new_obj('collar', verts, faces); fix_normals(col); finish(col, 0, 'hoodie'); hp.append(col)
# pocket
pz = [0.878, 0.90, 0.965, 0.99]; prx = [0.112, 0.110, 0.092, 0.085]
pk = loft('pocket', [(0, 0, z) for z in pz], [(r, 0.006) for r in prx], seg=16, n=5)
for v in pk.data.vertices: v.co.y += tor_y(v.co.x, v.co.z) - 0.001
finish(pk, 1, 'hoodie'); hp.append(pk)
# drawstrings
for s in (1, -1):
    pts = []
    for k in range(7):
        z = 1.262 - k*0.026; x = s*(0.030 + 0.002*k)
        pts.append((x, tor_y(x, z) - 0.008, z))
    ds = loft('string', pts, [0.0042]*6 + [0.0055], seg=6); finish(ds, 0, 'hoodie'); hp.append(ds)
hoodie = join(hp, 'Hoodie')

# ---------------- JOGGERS ----------------
JG = [(0.86, 0.074, 0.080, 0.106), (0.76, 0.085, 0.094, 0.100), (0.64, 0.088, 0.082, 0.088),
      (0.50, 0.090, 0.072, 0.077), (0.36, 0.092, 0.066, 0.069), (0.24, 0.094, 0.057, 0.060), (0.19, 0.095, 0.054, 0.058),
      (0.168, 0.095, 0.044, 0.046), (0.152, 0.095, 0.047, 0.049), (0.118, 0.095, 0.046, 0.048), (0.108, 0.095, 0.040, 0.042)]
jp = []
for s in (1, -1):
    lg = loft('leg', [(s*cx, 0.0, z) for z, cx, rx, ry in JG], [(rx, ry) for z, cx, rx, ry in JG], seg=12, n=2.1)
    finish(lg, 1, 'joggers'); jp.append(lg)
joggers = join(jp, 'Joggers')

# ---------------- SHOES ----------------
SHO = [(0.085, 0.062, 0.050, 0.044), (0.066, 0.068, 0.058, 0.052), (0.02, 0.070, 0.060, 0.060), (-0.03, 0.060, 0.048, 0.063),
       (-0.09, 0.050, 0.037, 0.062), (-0.14, 0.043, 0.030, 0.054), (-0.175, 0.039, 0.024, 0.045), (-0.193, 0.036, 0.015, 0.032)]
sp = []
for s in (1, -1):
    cx = s*0.095
    up = loft('upper', [(cx, y, z) for y, z, h, w in SHO], [(w, h) for y, z, h, w in SHO], hint=(0, 0, 1), seg=10, n=3)
    finish(up, 1, 'shoe')
    so = loft('sole', [(cx, y, 0.014) for y in (0.091, 0.078, 0.0, -0.1, -0.175, -0.198)], [(0.046, 0.014), (0.058, 0.014), (0.062, 0.014), (0.066, 0.014), (0.055, 0.014), (0.036, 0.013)], hint=(0, 0, 1), seg=16, n=4)
    finish(so, 0, 'sole')
    sp += [up, so]
    for y in (-0.035, -0.06, -0.085):
        zt = float(np.interp(-y, [-t[0] for t in SHO], [t[1]+t[2] for t in SHO]))
        la = loft('lace', [(cx - 0.024, y, zt - 0.005), (cx, y, zt + 0.001), (cx + 0.024, y, zt - 0.005)], [(0.004, 0.0025)]*3, hint=(0, 0, 1), seg=6)
        finish(la, 0, 'sole'); sp.append(la)
shoes = join(sp, 'Shoes')

# ---------------- ARMATURE (Mixamo names) ----------------
arm = bpy.data.armatures.new('Lilac_Rig'); rig = link(bpy.data.objects.new('Lilac_Rig', arm))
C.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
BONES = []
def B(n, h, t, p, deform=True): BONES.append((n, Vector(h), Vector(t), p, deform))
B('Hips', (0, 0, 0.94), (0, 0, 1.02), None); B('Spine', (0, 0, 1.02), (0, 0, 1.10), 'Hips')
B('Spine1', (0, 0, 1.10), (0, 0, 1.18), 'Spine'); B('Spine2', (0, 0, 1.18), (0, 0.005, 1.28), 'Spine1')
B('Neck', (0, 0.005, 1.28), (0, 0.006, 1.37), 'Spine2'); B('Head', (0, 0.006, 1.37), (0, 0.0, 1.58), 'Neck')
B('HeadTop_End', (0, 0, 1.58), (0, 0, 1.66), 'Head', False)
B('LeftEye', EYEBALL['L'], EYEBALL['L'] + Vector((0, -0.03, 0)), 'Head'); B('RightEye', EYEBALL['R'], EYEBALL['R'] + Vector((0, -0.03, 0)), 'Head')
for s, side in ((1, 'Left'), (-1, 'Right')):
    W = WR[s]; d = (WR[s] - EL[s]).normalized()
    B(side+'Shoulder', (s*0.025, 0.0, 1.245), SH[s], 'Spine2')
    B(side+'Arm', SH[s], EL[s], side+'Shoulder'); B(side+'ForeArm', EL[s], W, side+'Arm')
    B(side+'Hand', W, W + d*0.075, side+'ForeArm')
    for nm, J in FINGERS[s].items():
        for k in range(3): B('%sHand%s%d' % (side, nm, k+1), J[k], J[k+1], side+'Hand' if k == 0 else '%sHand%s%d' % (side, nm, k))
    x = s*0.088
    B(side+'UpLeg', (x, 0, 0.93), (s*0.091, 0.0, 0.50), 'Hips'); B(side+'Leg', (s*0.091, 0.0, 0.50), (s*0.095, 0.01, 0.095), side+'UpLeg')
    B(side+'Foot', (s*0.095, 0.01, 0.095), (s*0.095, -0.09, 0.035), side+'Leg'); B(side+'ToeBase', (s*0.095, -0.09, 0.035), (s*0.095, -0.165, 0.03), side+'Foot')
    B(side+'Toe_End', (s*0.095, -0.165, 0.03), (s*0.095, -0.19, 0.03), side+'ToeBase', False)
for n, h, t, p, dfm in BONES:
    eb = arm.edit_bones.new('mixamorig:'+n); eb.head = h; eb.tail = t; eb.use_deform = dfm
    if p: eb.parent = arm.edit_bones['mixamorig:'+p]
bpy.ops.object.mode_set(mode='OBJECT')
print('BONES', len(arm.bones))

def rigid(ob, groups):
    ob.parent = rig; md = ob.modifiers.new('Armature', 'ARMATURE'); md.object = rig
    for g, idx in groups: vgroup(ob, 'mixamorig:'+g, idx)
def autoweight(ob):
    for o in C.view_layer.objects: o.select_set(False)
    ob.select_set(True); rig.select_set(True); C.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
def seg_dist(p, a, b):
    ab = b - a; t = max(0, min(1, (p - a).dot(ab)/ab.length_squared)); return (p - (a + ab*t)).length
def fill_unweighted(ob, allowed):
    names = {g.index: g.name for g in ob.vertex_groups}; fixed = 0
    for v in ob.data.vertices:
        tot = sum(g.weight for g in v.groups if names[g.group].startswith('mixamorig:'))
        if tot > 0.01: continue
        best = min(allowed, key=lambda bn: seg_dist(v.co, rig.data.bones['mixamorig:'+bn].head_local, rig.data.bones['mixamorig:'+bn].tail_local))
        g = ob.vertex_groups.get('mixamorig:'+best) or ob.vertex_groups.new(name='mixamorig:'+best)
        g.add([v.index], 1.0, 'REPLACE'); fixed += 1
    return fixed
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/debug_v1.blend')
import sys; sys.exit(0)
rigid(head, [('Head', None)]); rigid(hair, [('Head', None)])
eyes.parent = rig; md = eyes.modifiers.new('Armature', 'ARMATURE'); md.object = rig
foot_idx = {}
rigid(shoes, [])
for s, side in ((1, 'Left'), (-1, 'Right')):
    gF = shoes.vertex_groups.new(name='mixamorig:%sFoot' % side); gT = shoes.vertex_groups.new(name='mixamorig:%sToeBase' % side)
    for v in shoes.data.vertices:
        if v.co.x*s <= 0: continue
        t = sstep(-0.06, -0.11, v.co.y); gF.add([v.index], 1-t, 'REPLACE'); gT.add([v.index], t, 'REPLACE')
deform_bones = [n for n, h, t, p, dfm in BONES if dfm and 'Eye' not in n]
report = {}
for ob in (body, hoodie, joggers):
    autoweight(ob); report[ob.name] = fill_unweighted(ob, deform_bones)
print('UNWEIGHTED_FIXED', report)

# ---------------- SHAPE KEYS ----------------
head.shape_key_add(name='Basis'); kb_bl = head.shape_key_add(name='blink'); kb_sm = head.shape_key_add(name='smile')
gidx = {g.name: g.index for g in head.vertex_groups}
def in_group(v, name): return any(g.group == gidx[name] for g in v.groups)
for tag, c in EYES.items():
    Rb = Matrix.Rotation(R(UP0 - LO0 + 1), 3, 'X'); Rs = Matrix.Rotation(R(-7), 3, 'X')
    for v in head.data.vertices:
        if in_group(v, 'lid_up_'+tag): kb_bl.data[v.index].co = c + Rb @ (v.co - c)
        if in_group(v, 'lid_lo_'+tag): kb_sm.data[v.index].co = c + Rs @ (v.co - c)
for v in head.data.vertices:
    if in_group(v, 'mouth'):
        u = v.co.x/0.021
        kb_sm.data[v.index].co = v.co + Vector((v.co.x*0.08, 0.0012*u*u, 0.0042*u*u))
    elif not any(in_group(v, g) for g in gidx) and v.co.y < -0.04:
        w = 0
        for s in (1, -1):
            e = v.co - Vector((s*0.045, 0, 1.395)); w = max(w, math.exp(-(e.x*e.x + e.z*e.z)/(2*0.014**2)))
        kb_sm.data[v.index].co = v.co + Vector((0, -0.0012*w, 0.0025*w))

# ---------------- ANIMATION: idle_breath (5 s @ 30 fps, frames 1..151) ----------------
scn.frame_start, scn.frame_end = 1, 151
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
def wq(bn, axis, deg):
    M = rig.data.bones['mixamorig:'+bn].matrix_local.to_quaternion()
    return M.inverted() @ Quaternion(Vector(axis), R(deg)) @ M
KEYS = {'Spine1': ((1, 0, 0), -1.0), 'Spine2': ((1, 0, 0), -1.8), 'Neck': ((1, 0, 0), 1.2), 'Head': ((1, 0, 0), 1.0),
        'LeftShoulder': ((0, 1, 0), -2.5), 'RightShoulder': ((0, 1, 0), 2.5), 'LeftArm': ((0, 1, 0), 2.0), 'RightArm': ((0, 1, 0), -2.0)}
rig.animation_data_create(); act = bpy.data.actions.new('idle_breath'); rig.animation_data.action = act
for f, amt in ((1, 0.0), (76, 1.0), (151, 0.0)):
    for bn, (ax, deg) in KEYS.items():
        pb = rig.pose.bones['mixamorig:'+bn]; pb.rotation_quaternion = wq(bn, ax, deg*amt)
        pb.keyframe_insert('rotation_quaternion', frame=f, group=pb.name)
skd = head.data.shape_keys; skd.animation_data_create(); act2 = bpy.data.actions.new('idle_breath_face'); skd.animation_data.action = act2
for f, val in ((1, 0), (96, 0), (99, 1), (101, 1), (105, 0), (151, 0)):
    skd.key_blocks['blink'].value = val; skd.key_blocks['blink'].keyframe_insert('value', frame=f)
for idb, a in ((rig, act), (skd, act2)):
    tr = idb.animation_data.nla_tracks.new(); tr.name = 'idle_breath'; tr.strips.new('idle_breath', 1, a); idb.animation_data.action = None
for pb in rig.pose.bones: pb.rotation_quaternion = Quaternion()
skd.key_blocks['blink'].value = 0
scn.frame_set(1)

import sys; sys.exit(0)
# ---------------- report + save + export ----------------
tris = {}
for ob in (head, eyes, hair, body, hoodie, joggers, shoes):
    ob.data.calc_loop_triangles(); tris[ob.name] = len(ob.data.loop_triangles)
for ob in (head, eyes, hair, body, hoodie, joggers, shoes): ob.data.validate()
print('TRIS', tris, 'TOTAL', sum(tris.values()))
top = max((o.matrix_world @ v.co).z for o in (hair,) for v in o.data.vertices)
json.dump({'top_z': top, 'tris': tris, 'total': sum(tris.values()), 'bones': len(arm.bones), 'unweighted_fixed': report}, open(OUT+'/build_report.json', 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/lilac_v1_draft.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'/lilac_v1_draft.glb', export_format='GLB', export_yup=True, export_apply=False,
    export_animations=True, export_animation_mode='NLA_TRACKS', export_morph=True, export_morph_normal=True, export_skins=True,
    export_cameras=False, export_lights=False, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=False, export_def_bones=False, export_leaf_bone=False,
    export_copyright='Soul Kindred (Geekett). Original model, made from scratch in Blender.')
print('DONE')
