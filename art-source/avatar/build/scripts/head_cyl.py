# ---------------- HEAD v1: cylindrical grid, symmetric, with a 24-vertex rim around each eye opening ----------------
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
NU = 96               # columns around
def surf_from_cyl(u, v):
    """u: angle around (0 = front, -y), v in -1..1 vertical param (before mapping)"""
    # map v to unit-sphere z via asin-like: use sphere param
    ph = v*math.pi/2
    c = math.cos(ph)
    return shape_head(Vector((c*math.sin(u), -c*math.cos(u), math.sin(ph))))

# temporary dense surface for ray tests
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=72, radius=1.0)
for v in bm.verts: v.co = shape_head(v.co)
me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free()
head_tmp = link(bpy.data.objects.new('tmp', me))
def proj(x, z):
    loc, nor = ray_front(head_tmp, x, z)
    return Vector((x, loc.y, z))
EYE_C = {}; EYEBALL = {}
for s_, tag in ((1, 'L'), (-1, 'R')):
    loc, nor = ray_front(head_tmp, s_*EO, EYE_Z)
    EYE_C[tag] = Vector((s_*EO, loc.y, EYE_Z))
    EYEBALL[tag] = Vector((s_*EO, loc.y + 0.80*RE, EYE_Z))

NB = 24
def opening_curve(ang):
    up = max(0.0, math.sin(ang)); dn = max(0.0, -math.sin(ang))
    outer = max(0.0, math.cos(ang))**3
    A = 0.0186
    B = 0.0154*up + 0.0110*dn
    return (A*math.cos(ang), (B*math.sin(ang) + 0.0012*outer))

verts = []; faces = []; VID = {}
def V(key, co):
    if key not in VID: VID[key] = len(verts); verts.append(Vector(co))
    return VID[key]

# ---- columns: place column angles so that columns pass through the eye-patch vertical edges ----
def xz_to_u(x, z):
    # invert shape for the azimuth: search u
    lo, hi = -math.pi, math.pi
    # brute force
    best = None
    for k in range(721):
        u = -math.pi + 2*math.pi*k/720
        p = surf_from_cyl(u, 0)
        d = abs(p.x - x)
        if best is None or d < best[0]: best = (d, u)
    return best[1]

# z rows
NROW = 40
