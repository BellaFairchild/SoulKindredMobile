# ---------------- HEAD v1: one quad mesh with real eye openings, sculpted nose and lips ----------------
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
EO = 0.0212           # half distance between eye centres
EYE_Z = 1.4485
# ---- head as a front-facing spherical-cap grid: symmetric, with a clean loop of edges around each eye opening ----
NG_A = 72          # rings
NG_T = 144         # columns
TH_MAX = R(135)
def sph_dir(th, t):
    return Vector((math.sin(th)*math.sin(t), -math.sin(th)*math.cos(t), math.cos(th)))
NB = 24
def opening_curve(ang, scale=1.0):
    up = max(0.0, math.sin(ang)); dn = max(0.0, -math.sin(ang))
    outer = max(0.0, math.cos(ang))**3
    A = 0.0186
    B = 0.0152*up + 0.0110*dn
    return (A*math.cos(ang)*scale, (B*math.sin(ang) + 0.0012*outer)*scale)
def opening_on_surface(tag, ang, scale=1.0):
    s_ = 1 if tag == 'L' else -1
    dx, dz = opening_curve(ang, scale)
    x = s_*EO + s_*dx; z = EYE_Z + dz
    loc, nor = ray_front(head_tmp, x, z)
    return Vector((x, loc.y, z))

# temporary full head for ray tests
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=72, radius=1.0)
for v in bm.verts: v.co = shape_head(v.co)
me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free()
head_tmp = link(bpy.data.objects.new('tmp', me))
EYE_C = {}; EYEBALL = {}
for s_, tag in ((1, 'L'), (-1, 'R')):
    loc, nor = ray_front(head_tmp, s_*EO, EYE_Z)
    EYE_C[tag] = Vector((s_*EO, loc.y, EYE_Z))
    EYEBALL[tag] = Vector((s_*EO, loc.y + 0.86*RE, EYE_Z))


# ---- cut eye holes with a boolean, then rebuild each hole rim as an evenly spaced, mirrored loop ----
def cutter(tag):
    s_ = 1 if tag == 'L' else -1
    verts = []; faces = []
    N = 48
    for k in range(N):
        a = 2*math.pi*k/N
        dx, dz = opening_curve(a)
        verts.append((s_*EO + s_*dx, -0.25, EYE_Z + dz))
    for k in range(N):
        a = 2*math.pi*k/N
        dx, dz = opening_curve(a)
        verts.append((s_*EO + s_*dx, 0.06, EYE_Z + dz))
    for k in range(N):
        k1 = (k+1) % N
        faces.append((k, k1, N+k1, N+k))
    faces.append(tuple(reversed(range(N)))); faces.append(tuple(N+k for k in range(N)))
    ob = new_obj('cut_'+tag, verts, faces); fix_normals(ob); return ob
for tag in ('L', 'R'):
    c = cutter(tag)
    md = head_tmp.modifiers.new('bool', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c; md.solver = 'EXACT'
    apply_all(head_tmp)
    bpy.data.objects.remove(c)
head = head_tmp; head.name = 'Head'
# The boolean rim has arbitrary vertices. Rebuild: collect rim loops, collapse them onto NB evenly spaced mirrored points.
bm = bmesh.new(); bm.from_mesh(head.data)
def rim_loops(bm):
    bedges = [e for e in bm.edges if e.is_boundary]
    seen = set(); out = []
    for e in bedges:
        if e in seen: continue
        loop = [e]; seen.add(e); stack = [e]
        while stack:
            ce = stack.pop()
            for v in ce.verts:
                for ne in v.link_edges:
                    if ne.is_boundary and ne not in seen:
                        seen.add(ne); loop.append(ne); stack.append(ne)
        out.append(list({v for e2 in loop for v in e2.verts}))
    return out
ALL = rim_loops(bm)
print('all loops', [(len(l), round(min(v.co.y for v in l),3), round(max(v.co.y for v in l),3)) for l in ALL], 'boundary edges', sum(1 for e in bm.edges if e.is_boundary))
RL = [l for l in ALL if all(v.co.y < 0.05 for v in l) and len(l) > 6]
print('rim loops', [len(l) for l in RL])
TAGLOOP = {}
for l in RL:
    cx = sum(v.co.x for v in l)/len(l)
    TAGLOOP['L' if cx > 0 else 'R'] = l
BOUNDARY_IDX = {}
for s_, tag in ((1, 'L'), (-1, 'R')):
    l = TAGLOOP[tag]
    pts = sorted([(math.atan2(v.co.z - EYE_Z, (v.co.x - s_*EO)*s_), v) for v in l], key=lambda p: p[0])
    cand = [-math.pi + 2*math.pi*(k+0.5)/NB for k in range(NB)]
    # for each candidate angle choose the rim vertex closest in angle; vertices not chosen are removed by collapsing into neighbours
    chosen = {}
    for ci, ca in enumerate(cand):
        best = min(pts, key=lambda p: abs(math.atan2(math.sin(p[0]-ca), math.cos(p[0]-ca))))
        chosen[ci] = best[1]
    # snap chosen vertices; dissolve the others into the loop edges if possible
    keep = set(v.index for v in chosen.values())
    for ci, ca in enumerate(cand):
        v = chosen[ci]; dx, dz = opening_curve(ca)
        loc, nor = ray_front(head, s_*EO + s_*dx, EYE_Z + dz)
        v.co = Vector((s_*EO + s_*dx, loc.y, EYE_Z + dz))
    others = [v for a, v in pts if v.index not in keep]
    # collapse each non-kept vertex onto nearest kept along the loop
    ok_all = True
    for v in others:
        nb = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
        tgt = min([u for u in nb if u.index in keep] or nb, key=lambda u: (u.co - v.co).length)
        try:
            bmesh.ops.pointmerge(bm, verts=[v, tgt], merge_co=tgt.co)
            keep.discard(v.index)
        except Exception as ex:
            ok_all = False
    print(tag, 'rim verts', len(l), 'kept', len(keep), 'removed', len(others), ok_all)
bm.to_mesh(head.data); bm.free()
bpy.data.objects.remove(bpy.data.objects['tmp']) if 'tmp' in bpy.data.objects else None
