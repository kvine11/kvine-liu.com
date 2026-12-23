# The world's models, built in Blender: npm run models
# Everything here is our own design (PRD §3): nothing is traced or imported.
#
#   blender -b -P scripts/world-models.py             → src/world/models/town.glb
#   blender -b -P scripts/world-models.py -- clouds D → cumulus renders in folder D
#
# Authored Y-up in metres, the way the scene uses them. Each model has up to
# four materials the scene swaps for its own: body (vertex colours), roof
# (tile texture × vertex colour), glass and leaf (sways in the wind). Extents match src/world/layout.js,
# so the art can't change where guided travel goes or lands.
import math
import os
import random
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src/world/models/town.glb")
MATS = ["body", "roof", "glass", "leaf"]

PLASTER = "#efe3cb"
PLASTER_LOW = "#dccfb6"
TIMBER = "#6b5342"
TIMBER_DARK = "#524035"
STONE = "#b9b0a0"
STONE_DARK = "#958c7f"
STONE_PALE = "#d3cabb"
DOOR = "#6d4a33"
SHUTTERS = ["#6d7560", "#7d8483", "#8d6a52"]
IRON = "#4b4a4e"
BRASS = "#c39a4c"
WHITE = "#ffffff"


def linear(hex_color):
    c = [int(hex_color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]


def linear_mix(a, b, t):
    """Mix two hex colours, returned as hex."""
    ca = [int(a[i : i + 2], 16) for i in (1, 3, 5)]
    cb = [int(b[i : i + 2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * t) for x, y in zip(ca, cb))


def rgb_hex(h, k):
    """A hex colour brightened or darkened by k."""
    return "#%02x%02x%02x" % tuple(min(255, round(int(h[i : i + 2], 16) * k)) for i in (1, 3, 5))


FAR = False  # building the plain version of a house, for a distance


class Model:
    """Faces with a material, a colour and UVs; becomes one mesh per material."""

    def __init__(self, name, seed=1):
        self.name = name
        self.faces = []  # (points, material, linear colour, uvs)
        self.rand = random.Random(seed)

    def face(self, pts, color, mat="body", uv=None):
        n = len(pts)
        uv = uv or [(0, 0), (1, 0), (1, 1), (0, 1)][:n]
        k = 0.95 + self.rand.random() * 0.1
        self.faces.append(([Vector(p) for p in pts], mat, [c * k for c in linear(color)], uv))

    def hexa(self, a, b, color, skip=(), mat="body"):
        """A solid between two 4-point rings (a: one end, b: the other)."""
        if "a" not in skip:
            self.face(list(reversed(a)), color, mat)
        if "b" not in skip:
            self.face(b, color, mat)
        for i in range(4):
            if i not in skip:
                j = (i + 1) % 4
                self.face([a[i], a[j], b[j], b[i]], color, mat)

    def box(self, x, y, z, w, h, d, color, skip=(), top=1.0, mat="body"):
        """Centred in x and z, standing on y. top: how much it tapers."""
        def ring(k, yy):
            return [(x - w / 2 * k, yy, z + d / 2 * k), (x + w / 2 * k, yy, z + d / 2 * k),
                    (x + w / 2 * k, yy, z - d / 2 * k), (x - w / 2 * k, yy, z - d / 2 * k)]
        self.hexa(ring(1, y), ring(top, y + h), color, skip, mat)

    def beam(self, p, q, thick, out, color=TIMBER, up=(0, 0, 1)):
        """A timber lying on a wall from p to q; up is the wall's outward side."""
        p, q, up = Vector(p), Vector(q), Vector(up)
        side = (q - p).normalized().cross(up) * thick / 2
        lift = up * out
        self.hexa([p - side, p + side, p + side + lift, p - side + lift],
                  [q - side, q + side, q + side + lift, q - side + lift], color, skip=(0,))

    def prism(self, x, y, z, r0, r1, h, color, sides=8, turn=0.0, mat="body", cap=True, uv=(1, 1)):
        ring = lambda r, yy: [(x + r * math.sin(turn + k * math.tau / sides), yy, z + r * math.cos(turn + k * math.tau / sides)) for k in range(sides)]
        lo, hi = ring(r0, y), ring(r1, y + h)
        for i in range(sides):
            j = (i + 1) % sides
            if r1 < 0.001:
                self.face([lo[i], lo[j], hi[i]], color, mat, [(0, 0), (uv[0], 0), (uv[0] / 2, uv[1])])
            else:
                self.face([lo[i], lo[j], hi[j], hi[i]], color, mat, [(0, 0), (uv[0], 0), (uv[0], uv[1]), (0, uv[1])])
        if cap and r1 >= 0.001:
            self.face(hi, color, mat, [(0, 0)] * sides)

    def warp(self, fn, start=0):
        for i in range(start, len(self.faces)):
            for p in self.faces[i][0]:
                p[:] = fn(*p)

    def build(self, ao=1.0, ground=True):
        """Ambient occlusion goes into the vertex colours, then to a mesh."""
        verts, polys = [], []
        for pts, *_ in self.faces:
            polys.append(range(len(verts), len(verts) + len(pts)))
            verts.extend(pts)
        tree = BVHTree.FromPolygons(verts, [list(p) for p in polys])
        rnd = random.Random(7)
        dirs = []
        while len(dirs) < 28:
            v = Vector([rnd.uniform(-1, 1) for _ in range(3)])
            if 0.1 < v.length < 1:
                dirs.append(v.normalized())
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(verts, [], [list(p) for p in polys])
        for m in MATS:
            mesh.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
        uvs = mesh.uv_layers.new(name="uv")
        cols = mesh.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        corner = 0
        for poly, (pts, mat, color, uv) in zip(mesh.polygons, self.faces):
            poly.material_index = MATS.index(mat)
            n = poly.normal
            mid = sum(pts, Vector()) / len(pts)
            for k, p in enumerate(pts):
                at = p.lerp(mid, 0.06) + n * 0.03
                hit = seen = 0
                for d in dirs:
                    if d.dot(n) < 0.1:
                        d = -d
                    if d.dot(n) < 0.1:
                        continue
                    seen += 1
                    t = tree.ray_cast(at, d, 3.0)[3]
                    if t is not None:
                        hit += 1 - t / 3.0
                    elif ground and d.y < 0 and -at.y / d.y < 3.0:
                        hit += 0.6
                shade = 1 - 0.62 * ao * (hit / max(seen, 1)) if mat != "glass" else 1
                # Shadows lean cool, the way painted ones do.
                cols.data[corner].color = (color[0] * shade, color[1] * shade ** 0.95, color[2] * shade ** 0.82, 1)
                uvs.data[corner].uv = uv[k]
                corner += 1
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        if not FAR and not any(self.name.startswith(n) for n in UNBEVELLED):
            soften(obj)
        return obj


# Organic or tiny models keep their faces as they are.
UNBEVELLED = ("tree", "poplar", "sails", "bell")
# Seen up close (the first view, every wall trip): their hard edges get a chamfer.
# Everywhere else a chamfer costs more file than it shows.
CHAMFERED = ("board", "gate", "wall-tower")


def soften(obj):
    """Welds the faces and shades round what was meant to be round (drums,
    cones), leaving corners crisp, for no extra triangles. The models seen up
    close also get a one-segment chamfer on every hard edge."""
    weld = obj.modifiers.new("weld", "WELD")
    weld.merge_threshold = 0.002
    if obj.name in CHAMFERED:
        bevel = obj.modifiers.new("bevel", "BEVEL")
        bevel.width = 0.07
        bevel.segments = 1
        bevel.limit_method = "ANGLE"
        bevel.angle_limit = math.radians(40)
        bevel.use_clamp_overlap = True
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
    obj.modifiers.clear()
    old, obj.data = obj.data, mesh
    bpy.data.meshes.remove(old)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=math.radians(32))


# ── House parts ────────────────────────────────────────────────────────────

SIDES = {  # wall: (outward, along)
    "front": ((0, 0, 1), (1, 0, 0)),
    "back": ((0, 0, -1), (-1, 0, 0)),
    "right": ((1, 0, 0), (0, 0, -1)),
    "left": ((-1, 0, 0), (0, 0, 1)),
}


class Wall:
    """One face of a storey: x runs along it, y up, z out of it."""

    def __init__(self, m, side, half_w, half_d):
        self.m = m
        self.out, self.along = (Vector(v) for v in SIDES[side])
        front = side in ("front", "back")
        self.off = half_d if front else half_w
        self.half = half_w if front else half_d

    def p(self, x, y, z=0.0):
        return self.along * x + Vector((0, y, 0)) + self.out * (self.off + z)

    def quad(self, x0, y0, x1, y1, z, color, mat="body", uv=None):
        self.m.face([self.p(x0, y0, z), self.p(x1, y0, z), self.p(x1, y1, z), self.p(x0, y1, z)], color, mat, uv)

    def slab(self, x0, y0, x1, y1, z0, z1, color):
        a = [self.p(x0, y0, z0), self.p(x1, y0, z0), self.p(x1, y1, z0), self.p(x0, y1, z0)]
        b = [self.p(x0, y0, z1), self.p(x1, y0, z1), self.p(x1, y1, z1), self.p(x0, y1, z1)]
        self.m.hexa(a, b, color, skip=("a",))

    def beam(self, x0, y0, x1, y1, thick=0.24, out=0.1, color=TIMBER):
        if FAR:
            p, q = self.p(x0, y0, 0.06), self.p(x1, y1, 0.06)
            side = (q - p).normalized().cross(self.out) * thick / 2
            self.m.face([p + side, q + side, q - side, p - side][::-1], color)
            return
        self.m.beam(self.p(x0, y0), self.p(x1, y1), thick, out, color, self.out)

    def window(self, x, y, w=0.95, h=1.35, shutters=None, box=False, frame=TIMBER_DARK):
        if FAR:
            self.quad(x - w / 2 - 0.13, y - 0.13, x + w / 2 + 0.13, y + h + 0.13, 0.05, frame)
            self.quad(x - w / 2, y, x + w / 2, y + h, 0.09, "#%02x8080" % self.m.rand.randrange(256), "glass")
            return
        f, z, back = 0.13, 0.16, 0.03
        x0, x1, y0, y1 = x - w / 2, x + w / 2, y, y + h
        outer = [(x0 - f, y0 - f), (x1 + f, y0 - f), (x1 + f, y1 + f), (x0 - f, y1 + f)]
        inner = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        for i in range(4):
            j = (i + 1) % 4
            self.m.face([self.p(*outer[i], z), self.p(*outer[j], z), self.p(*inner[j], z * 0.7), self.p(*inner[i], z * 0.7)], frame)
            self.m.face([self.p(*outer[i], 0), self.p(*outer[j], 0), self.p(*outer[j], z), self.p(*outer[i], z)], frame)
        # The glass keeps white: its red channel is a random number, set here.
        self.quad(x0, y0, x1, y1, back, "#%02x8080" % self.m.rand.randrange(256), "glass")
        if shutters:
            for s in (-1, 1):
                xs = x + s * (w / 2 + f + w * 0.27)
                self.slab(xs - w * 0.25, y0 - 0.08, xs + w * 0.25, y1 + 0.08, 0, 0.09, shutters)
        if box:
            self.slab(x0 - 0.15, y0 - 0.46, x1 + 0.15, y0 - 0.16, 0, 0.42, TIMBER)
            for k in range(4):
                cx = x0 + (k + 0.5) * w / 4
                self.m.box(*self.p(cx, y0 - 0.2, 0.26), 0.3, 0.3, 0.3, ["#d9705f", "#f0d9c0", "#7f9455", "#5f7d45"][k], top=0.5)

    def door(self, x, w=1.3, h=2.3):
        n = 6
        arc = [(x + w / 2 * math.cos(a), h - w / 2 + w / 2 * math.sin(a)) for a in [math.pi * k / n for k in range(n + 1)]]
        pts = [(x - w / 2, 0.0), (x + w / 2, 0.0)] + arc
        self.m.face([self.p(px, py, 0.06) for px, py in pts], DOOR, uv=[(0, 0)] * len(pts))
        big = [(x + (px - x) * 1.28, py * 1.09) for px, py in pts]
        for i in range(1, len(pts)):
            j = (i + 1) % len(pts)
            self.m.face([self.p(*big[i], 0.2), self.p(*big[j], 0.2), self.p(*pts[j], 0.12), self.p(*pts[i], 0.12)], STONE_DARK)
            self.m.face([self.p(*big[i], 0), self.p(*big[j], 0), self.p(*big[j], 0.2), self.p(*big[i], 0.2)], STONE_DARK)
        self.slab(x - w * 0.8, 0, x + w * 0.8, 0.22, 0, 0.8, STONE)


def roof(m, half_x, half_z, y, rise, over=0.7, courses=7, segs=6, clip=0.0, thick=0.26, flare=0.16, tex=4.0):
    """A tiled roof in stepped courses, ridge along x. The eaves kick out
    (flare); clip cuts the gable tips back into a half-hip."""
    slope = rise / half_z
    if FAR:
        courses, segs = 2, 3
    prof = []
    for k in range(courses + 1):
        t = k / courses
        z = (half_z + over) * (1 - t)
        yy = y + rise * (1 - z / half_z) + flare * slope * over * max(0, 1 - t * 3) ** 2
        prof.append((z, yy))
    lx = half_x + over * 0.75
    for s in (1, -1):
        for k in range(courses):
            (z0, y0), (z1, y1) = prof[k], prof[k + 1]
            def end(yy):
                return lx - clip * max(0, (yy - (y + rise * 0.55)) / (rise * 0.45))
            e0, e1 = end(y0), end(y1)
            wob = [m.rand.uniform(-0.1, 0.1) for _ in range(segs + 1)]
            for i in range(segs):
                u0, u1 = i / segs, (i + 1) / segs
                a = (-e0 + 2 * e0 * u0, y0 + 0.1 + wob[i], s * z0)
                b = (-e0 + 2 * e0 * u1, y0 + 0.1 + wob[i + 1], s * z0)
                c = (-e1 + 2 * e1 * u1, y1 + 0.02, s * z1)
                d = (-e1 + 2 * e1 * u0, y1 + 0.02, s * z1)
                uv = [(a[0] / tex, k * 0.25), (b[0] / tex, k * 0.25), (c[0] / tex, k * 0.25 + 0.25), (d[0] / tex, k * 0.25 + 0.25)]
                quad = [a, b, c, d] if s > 0 else [b, a, d, c]
                m.face(quad, WHITE, "roof", uv if s > 0 else [uv[1], uv[0], uv[3], uv[2]])
                drop = thick if k == 0 else 0.13
                lip = [(a[0], a[1] - drop, a[2]), (b[0], b[1] - drop, b[2]), b, a]
                m.face(lip if s > 0 else [lip[1], lip[0], lip[3], lip[2]], "#8d6a58" if k else TIMBER_DARK, "body")
            # Bargeboard along each gable edge.
            for g in (-1, 1):
                p, q = Vector((g * e0, y0 + 0.02, s * z0)), Vector((g * e1, y1, s * z1))
                dn, o = Vector((0, 0.34, 0)), Vector((g * 0.12, 0, 0))
                ring = [p - dn, q - dn, q + o * 0 + Vector((0, 0.1, 0)), p + Vector((0, 0.1, 0))]
                f = [v + o for v in ring]
                m.face(f if g * s < 0 else list(reversed(f)), TIMBER)
        # Underside of the overhang.
        z0, y0 = prof[0]
        und = [(-lx, y0 - thick + 0.1, s * z0), (lx, y0 - thick + 0.1, s * z0), (lx, y - 0.3, s * (half_z - 0.05)), (-lx, y - 0.3, s * (half_z - 0.05))]
        m.face(und if s < 0 else list(reversed(und)), TIMBER_DARK)
    e = lx - clip
    if clip:
        for g in (-1, 1):
            yb = y + rise * 0.55
            zb = half_z * (1 - 0.55)
            tip = (g * e, y + rise + 0.06, 0)
            tri = [(g * lx, yb, zb), (g * lx, yb, -zb), tip]
            m.face(tri if g > 0 else [tri[1], tri[0], tri[2]], WHITE, "roof", [(0, 0), (zb * 2 / tex, 0), (zb / tex, 0.8)])
    for i in range(segs):  # ridge tiles
        x0, x1 = -e + 2 * e * i / segs, -e + 2 * e * (i + 1) / segs
        m.box((x0 + x1) / 2, y + rise - 0.08, 0, (x1 - x0) * 1.02, 0.3, 0.42, "#e6c9b8", top=0.9, mat="roof")


def gable(m, half_x, half_z, y, rise, clip=0.0, color=PLASTER):
    """The timbered triangle under each end of the roof."""
    top = 0.6 if clip else 1.0
    for side in ("left", "right"):
        w = Wall(m, side, half_x, half_z)
        zt = half_z * (1 - top)
        pts = [w.p(-half_z, y), w.p(half_z, y), w.p(zt, y + rise * top), w.p(-zt, y + rise * top)]
        m.face(pts if zt else pts[:3], color)
        w.beam(-half_z * 0.55, y + rise * 0.45, half_z * 0.55, y + rise * 0.45)
        w.beam(0, y + rise * 0.45, 0, y + rise * top * 0.97)
        for s in (-1, 1):
            w.beam(s * half_z * 0.36, y, s * half_z * 0.36, y + rise * 0.45)
            w.beam(s * half_z * 0.9, y, s * half_z * 0.4, y + rise * 0.44, 0.2)
        w.window(0, y + rise * 0.1, 0.9, 1.3)


def storey(m, half_x, half_z, y0, y1, bays, shutters, low=False, skip_window=0.0, tier=0):
    """A half-timbered box: plaster, posts, rails, crossed braces, windows."""
    h = y1 - y0
    m.box(0, y0, 0, half_x * 2, h, half_z * 2, PLASTER_LOW if low else PLASTER, skip=("b",) if low else ("b",))
    for name in SIDES:
        w = Wall(m, name, half_x, half_z)
        n = bays
        xs = [-w.half + 2 * w.half * i / n for i in range(n + 1)]
        w.beam(-w.half, y0 + 0.14, w.half, y0 + 0.14, 0.32, 0.16)
        w.beam(-w.half, y1 - 0.42, w.half, y1 - 0.42, 0.3, 0.14)  # below the eaves
        for x in xs:
            x = max(-w.half + 0.13, min(w.half - 0.13, x))
            w.beam(x, y0 + 0.2, x, y1 - 0.4, 0.26, 0.12)
        for i in range(n):
            a, b = xs[i] + 0.13, xs[i + 1] - 0.13
            mid = (a + b) / 2
            braced = (i + tier) % 2 == 0 and n > 2 or m.rand.random() < skip_window
            if braced and i in (0, n - 1):
                s = 1 if i == 0 else -1
                w.beam(a if s > 0 else b, y0 + 0.3, b if s > 0 else a, y1 - 0.3, 0.2, 0.09)
                w.beam(a, y0 + h * 0.5, b, y0 + h * 0.5, 0.18, 0.08)
            else:
                w.beam(a, y0 + h * 0.27, b, y0 + h * 0.27, 0.18, 0.08)
                w.window(mid, y0 + h * 0.36, min(1.0, b - a - 0.5), h * 0.4, shutters if b - a > 2 else None)


def brackets(m, hx0, hz0, hx1, hz1, y, n=4):
    """Carved brackets under a jetty."""
    if FAR:
        return
    for name in SIDES:
        lo, hi = Wall(m, name, hx0, hz0), Wall(m, name, hx1, hz1)
        for i in range(n):
            x = -lo.half + 0.3 + (2 * lo.half - 0.6) * i / (n - 1)
            a = [lo.p(x - 0.12, y - 0.8), lo.p(x + 0.12, y - 0.8), lo.p(x + 0.12, y), lo.p(x - 0.12, y)]
            b = [hi.p(x - 0.12, y - 0.2), hi.p(x + 0.12, y - 0.2), hi.p(x + 0.12, y), hi.p(x - 0.12, y)]
            m.hexa(a, b, TIMBER_DARK, skip=("a", 2))


def ground_floor(m, hx, hz, h, shutters, shop=False):
    m.box(0, 0, 0, hx * 2 + 0.3, 0.9, hz * 2 + 0.3, STONE, skip=("a",))
    m.box(0, 0.9, 0, hx * 2, h - 0.9, hz * 2, PLASTER_LOW, skip=("a", "b"))
    for x in (-1, 1) if not FAR else ():  # dressed corner stones
        for z in (-1, 1):
            for k in range(int((h - 0.9) / 0.62)):
                s = 0.75 if k % 2 else 0.55
                m.box(x * (hx - s / 2 + 0.05), 0.92 + k * 0.62, z * (hz - (1.3 - s) / 2 + 0.05), s, 0.54, 1.3 - s, STONE_PALE, skip=("a",))
    for name in SIDES:
        w = Wall(m, name, hx, hz)
        if name == "front":
            w.door(-hx * 0.35)
            if shop:  # a striped awning over a wide shop window
                w.window(hx * 0.42, 1.2, 2.2, 1.4)
                for i in range(6):
                    x0 = hx * 0.42 - 1.5 + i * 0.5
                    c = "#c9705a" if i % 2 else "#f1e2c6"
                    m.face([w.p(x0, 2.75, 1.25), w.p(x0 + 0.5, 2.75, 1.25), w.p(x0 + 0.5, 3.4, 0.05), w.p(x0, 3.4, 0.05)], c)
                    m.face([w.p(x0, 2.5, 1.26), w.p(x0 + 0.5, 2.5, 1.26), w.p(x0 + 0.5, 2.75, 1.25), w.p(x0, 2.75, 1.25)], c)
            else:
                w.window(hx * 0.42, 1.5, 1.0, 1.25, shutters, box=True)
        elif name == "back":
            w.window(-hx * 0.4, 1.5, 0.95, 1.2, shutters)
            w.window(hx * 0.4, 1.5, 0.95, 1.2, shutters)
        else:
            w.window(0, 1.5, 0.95, 1.2, shutters)


def dormer(m, x, y, z_front, s, w=1.7, h=1.5, depth=2.4):
    """A small gabled window standing on the roof slope."""
    hw = w / 2
    zf, zb = s * z_front, s * (z_front - depth)
    flip = s < 0
    def f(pts, color, mat="body", uv=None):
        m.face(list(reversed(pts)) if flip else pts, color, mat, list(reversed(uv)) if uv and flip else uv)
    f([(x - hw, y, zf), (x + hw, y, zf), (x + hw, y + h, zf), (x, y + h + 0.95, zf), (x - hw, y + h, zf)], PLASTER, uv=[(0, 0)] * 5)
    f([(x + hw, y, zf), (x + hw, y, zb), (x + hw, y + h, zb), (x + hw, y + h, zf)], PLASTER)
    f([(x - hw, y, zb), (x - hw, y, zf), (x - hw, y + h, zf), (x - hw, y + h, zb)], PLASTER)
    o = 0.28
    zo = s * (z_front + o)
    for g in (-1, 1):
        q = [(x + g * (hw + o), y + h - 0.28, zo), (x + g * (hw + o), y + h - 0.28, zb), (x, y + h + 1.05, zb), (x, y + h + 1.05, zo)]
        f(q if g > 0 else list(reversed(q)), WHITE, "roof", [(0, 0), (0.6, 0), (0.6, 0.4), (0, 0.4)])
        b = [(x + g * (hw + o), y + h - 0.5, zo), (x, y + h + 0.82, zo), (x, y + h + 1.08, zo), (x + g * (hw + o), y + h - 0.22, zo)]
        f(b if g < 0 else list(reversed(b)), TIMBER)
    wall = Wall(m, "front" if s > 0 else "back", 1, z_front)
    wall.window(x * s, y + 0.3, w * 0.5, h * 0.72)


def chimney(m, x, y, z, h):
    m.box(x, y, z, 1.0, h, 0.8, STONE_DARK, skip=("a",), top=0.88)
    m.box(x, y + h, z, 1.16, 0.26, 0.96, STONE)
    for s in (-1, 1):
        m.prism(x + s * 0.24, y + h + 0.26, z, 0.17, 0.14, 0.42, "#a9694f", 6)


def crooked(m, sag, lean, half_x, eaves, rise):
    """Old houses settle: the ridge dips in the middle and the frame leans."""
    def fn(x, y, z):
        t = max(0, (y - eaves) / rise)
        k = y / (eaves + rise)
        dip = sag * min(t, 1) * (1 - (x / half_x) ** 2 * 0.8)
        return (x + lean[0] * k * k + 0.05 * math.sin(y * 1.7 + z), y - dip, z + lean[1] * k * k + 0.05 * math.sin(y * 1.3 + x))
    m.warp(fn)


# Authored on a 9 × 9 m footprint; the scene scales each to its plot. Low
# houses are 10.5 m to the eaves, tall ones 16 m.
def house(name, eaves, tiers, seed, shutters, rise=6.6, clip=0.0, dormers=(), shop=False, lean=(0.15, 0.1), low_wing=False):
    m = Model(name, seed)
    hx = hz = 4.5
    g = eaves * 0.36
    ground_floor(m, hx - 0.25, hz - 0.25, g, shutters, shop)
    y, h = g, (eaves - g) / tiers
    a = hx - 0.25
    for t in range(tiers):
        b = min(a + 0.45, 4.95)
        brackets(m, a, a, b, b, y)
        m.box(0, y - 0.02, 0, b * 2, 0.05, b * 2, TIMBER_DARK, skip=("b", 0, 1, 2, 3))
        storey(m, b, b, y, y + h, 4 if t == 0 else 3, shutters, skip_window=0.12, tier=t)
        y += h
        a = b
    gable(m, a, a, eaves, rise, clip)
    roof(m, a, a, eaves, rise, clip=clip)
    for x, s in dormers:
        dormer(m, x, eaves + rise * 0.24, a * 0.8, s)
    chimney(m, 2.7, eaves + rise * 0.45, 0.95, rise * 0.72)
    crooked(m, 0.75, lean, a + 0.6, eaves, rise)
    return m


def arch(wall, x, y, w, h, color, z=0.05, n=7):
    pts = [(x - w / 2, y), (x + w / 2, y)] + [(x + w / 2 * math.cos(math.pi * k / n), y + h - w / 2 + w / 2 * math.sin(math.pi * k / n)) for k in range(n + 1)]
    wall.m.face([wall.p(px, py, z) for px, py in pts], color, uv=[(0, 0)] * len(pts))


def quoins(m, hx, hz, y0, y1, step=0.9, size=1.0):
    for k in range(int((y1 - y0) / step)):
        for sx in (-1, 1):
            for sz in (-1, 1):
                a, b = (size, size * 0.6) if k % 2 else (size * 0.6, size)
                m.box(sx * (hx - a / 2 + 0.07), y0 + k * step + 0.04, sz * (hz - b / 2 + 0.07), a, step - 0.08, b, STONE_PALE, skip=("a",))


def arcade(m, half, y, h, post, color=STONE_PALE, n=6):
    """Four open arches on corner posts: a belfry you can see through."""
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.box(sx * (half - post / 2), y, sz * (half - post / 2), post, h, post, color, skip=("a",))
    r = half - post
    for name in SIDES:
        w = Wall(m, name, half, half)
        spring = y + h - r - 0.4
        for k in range(n):
            a0, a1 = math.pi * k / n, math.pi * (k + 1) / n
            p0 = (r * math.cos(a0), spring + r * math.sin(a0))
            p1 = (r * math.cos(a1), spring + r * math.sin(a1))
            for z, flip in ((0, False), (-post, True)):
                q = [w.p(p0[0], y + h, z), w.p(p1[0], y + h, z), w.p(*p1, z), w.p(*p0, z)]
                m.face(q if flip is False else list(reversed(q)), color)
            m.face([w.p(*p1, 0), w.p(*p0, 0), w.p(*p0, -post), w.p(*p1, -post)][::-1], STONE_DARK)


# 6 × 6 m, authored 27 m to the belfry floor.
def bell_tower():
    m = Model("tower", 21)
    H = 27.0
    m.box(0, 0, 0, 7.0, 1.6, 7.0, STONE_DARK, skip=("a",), top=0.92)
    m.box(0, 1.6, 0, 6.0, H - 1.6, 6.0, STONE, skip=("a", "b"), top=0.96)
    quoins(m, 3.0, 3.0, 1.6, H - 1.2, 1.1, 1.05)
    for y in (9.0, 18.0, H - 0.5):
        m.box(0, y, 0, 6.5, 0.5, 6.5, STONE_PALE)
    for name in SIDES:
        w = Wall(m, name, 3.0, 3.0)
        for y in (5.0, 12.5):
            arch(w, 0, y, 1.4, 3.0, STONE_PALE, 0.08)
            arch(w, 0, y + 0.25, 0.95, 2.5, "#45413c", 0.12)
        # A clock on every side.
        for r, z, c in ((1.65, 0.12, TIMBER_DARK), (1.42, 0.17, "#f4ecd8")):
            pts = [(r * math.cos(k * math.tau / 16), 22.2 + r * math.sin(k * math.tau / 16)) for k in range(16)]
            m.face([w.p(*p, z) for p in pts], c, uv=[(0, 0)] * 16)
        for k in range(12):
            a = k * math.tau / 12
            c, s = math.cos(a), math.sin(a)
            w.beam(1.12 * c, 22.2 + 1.12 * s, 1.32 * c, 22.2 + 1.32 * s, 0.1, 0.2, TIMBER_DARK)
        w.beam(0, 22.2, 0.62, 22.75, 0.13, 0.24, IRON)
        w.beam(0, 22.2, -0.3, 23.2, 0.1, 0.25, IRON)
    arcade(m, 2.7, H, 5.0, 0.85)
    m.box(0, H + 5.0, 0, 6.6, 0.5, 6.6, STONE_PALE)
    m.box(0, H + 4.0, 0, 5.2, 0.24, 0.24, TIMBER)
    # A flared, eight-sided slate cap.
    ry, prof = H + 5.5, [(3.9, 0), (2.7, 1.3), (1.9, 3.4), (1.15, 5.8), (0.35, 8.4), (0.0, 9.4)]
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        m.prism(0, ry + y0, 0, r0, r1, y1 - y0, "#86928f", 8, math.pi / 8, "roof", cap=False, uv=(r0 * 0.3, (y1 - y0) * 0.22))
    m.prism(0, ry + 9.2, 0, 0.09, 0.05, 1.7, BRASS, 5)
    m.prism(0, ry + 9.6, 0, 0.26, 0.26, 0.4, BRASS, 6)
    return m


def bell():
    m = Model("bell", 3)  # hangs from its origin
    for (r0, y0), (r1, y1) in zip([(1.0, -2.1), (0.85, -1.85), (0.62, -1.1), (0.5, -0.5)], [(0.85, -1.85), (0.62, -1.1), (0.5, -0.5), (0.12, -0.15)]):
        m.prism(0, y0, 0, r0, r1, y1 - y0, BRASS, 12)
    m.prism(0, -2.35, 0, 0.16, 0.16, 0.5, IRON, 6)
    m.box(0, -0.2, 0, 0.2, 0.3, 0.2, IRON)
    return m


# ── Landmarks: 14 × 14 m with a flat landing pad on top ────────────────────

def crenels(m, half, y, h=1.3, thick=0.7, step=2.2, color=STONE_PALE):
    n = int(half * 2 / step)
    step = half * 2 / n
    for name in SIDES:
        w = Wall(m, name, half, half)
        w.slab(-half, y, half, y + h * 0.45, -thick, 0.0, color)
        m.face([w.p(half, y, -thick), w.p(-half, y, -thick), w.p(-half, y + h * 0.45, -thick), w.p(half, y + h * 0.45, -thick)], color)
        for k in range(n):
            x = -half + step * (k + 0.5)
            c = w.p(x, y + h * 0.45, -thick / 2)
            size = (step * 0.56, thick) if name in ("front", "back") else (thick, step * 0.56)
            m.box(*c, size[0], h * 0.55, size[1], color, skip=("a",), top=0.94)
            m.box(c.x, c.y + h * 0.55, c.z, size[0] * 1.1, 0.3, size[1] * 1.15, STONE, top=0.55)  # weathered coping


def pad(m, half, y, color, plank=False):
    """The terrace floor: worn paving in broken courses, or old boards.
    No two pieces are the same shade, and the joints stay close in tone."""
    joint = [c * 0.62 for c in linear(color)]
    under = [(-half, y - 0.03, half), (half, y - 0.03, half), (half, y - 0.03, -half), (-half, y - 0.03, -half)]
    m.face(under, color)
    m.faces[-1] = (m.faces[-1][0], "body", joint, m.faces[-1][3])
    deep, short, long = (0.42, 2.4, 5.0) if plank else (0.82, 0.8, 1.7)
    rows = round(half * 2 / deep)
    deep = half * 2 / rows
    g = 0.015
    for i in range(rows):
        z, x = -half + deep * i, -half
        while x < half - 0.01:
            end = x + m.rand.uniform(short, long)
            end = half if end > half - short * 0.6 else end
            m.face([(x + g, y, z + deep - g), (end - g, y, z + deep - g), (end - g, y, z + g), (x + g, y, z + g)], color)
            f = m.faces[-1]
            k = m.rand.uniform(0.84, 1.06)
            m.faces[-1] = (f[0], f[1], [c * k for c in f[2]], f[3])
            x = end


def turret(m, x, z, y, r, h, cone=3.2):
    """A round corner turret on a corbel, with a tiled cone."""
    m.prism(x, y - 2.2, z, 0.2, r, 2.2, STONE_DARK, 16, cap=False)
    m.prism(x, y, z, r, r, h, STONE, 16, cap=False)
    m.prism(x, y + h - 0.3, z, r * 1.12, r * 1.12, 0.4, STONE_PALE, 16)
    m.prism(x, y + h, z, r * 1.45, r * 0.6, cone * 0.5, WHITE, 16, 0, "roof", False, (0.5, 0.5))
    m.prism(x, y + h + cone * 0.5, z, r * 0.6, 0, cone * 0.5, WHITE, 16, 0, "roof", False, (0.3, 0.5))


def watchtower():
    m = Model("watchtower", 31)
    H = 22.0
    m.box(0, 0, 0, 15.4, 2.2, 15.4, STONE_DARK, skip=("a",), top=0.95)
    m.box(0, 2.2, 0, 14.4, H - 4.6, 14.4, STONE, skip=("a", "b"), top=0.955)
    quoins(m, 7.05, 7.05, 2.2, H - 3.4, 1.2, 1.5)
    m.box(0, 9.6, 0, 14.6, 0.5, 14.6, STONE_PALE)
    for name in SIDES:
        w = Wall(m, name, 7.0, 7.0)
        for x in (-3.6, 0, 3.6):
            arch(w, x, 11.4, 1.7, 4.2, STONE_PALE, 0.12)
            arch(w, x, 11.7, 1.15, 3.6, "#45413c", 0.17)
        for x in (-3.6, 3.6):
            w.window(x, 5.0, 0.9, 1.9, frame=STONE_DARK)
        if name == "front":
            arch(w, 0, 0, 4.4, 6.0, STONE_PALE, 0.45)
            arch(w, 0, 0, 3.4, 5.3, DOOR, 0.52)
            for y in (1.4, 3.4):
                w.beam(-1.6, y, 1.6, y, 0.18, 0.6, IRON)
        else:
            w.window(0, 5.0, 0.9, 1.9, frame=STONE_DARK)
        for k in range(10):  # corbels carrying the battlement
            x = -6.6 + 13.2 * k / 9
            a = [w.p(x - 0.3, H - 3.0, -0.3), w.p(x + 0.3, H - 3.0, -0.3), w.p(x + 0.3, H - 1.4, -0.3), w.p(x - 0.3, H - 1.4, -0.3)]
            b = [w.p(x - 0.3, H - 1.9, 0.6), w.p(x + 0.3, H - 1.9, 0.6), w.p(x + 0.3, H - 1.4, 0.6), w.p(x - 0.3, H - 1.4, 0.6)]
            m.hexa(a, b, STONE_DARK, skip=("a",))
    m.box(0, H - 1.4, 0, 15.3, 1.38, 15.3, STONE_PALE, skip=("b",))
    pad(m, 7.65, H, STONE)
    crenels(m, 7.65, H)
    for x, z in ((-1, -1), (1, -1), (-1, 1)):
        turret(m, x * 7.4, z * 7.4, H - 3.2, 1.35, 5.0)
    return m


def hall(name, H, seed, shutters, stone_front):
    """Library and guild hall: a stone ground floor, a timbered storey, then
    a steep tiled skirt climbing to a railed roof terrace (the pad)."""
    m = Model(name, seed)
    g, e = H * 0.36, H * 0.68
    m.box(0, 0, 0, 14.4, 0.9, 14.4, STONE_DARK, skip=("a",))
    m.box(0, 0.9, 0, 13.6, g - 0.9, 13.6, STONE if stone_front else PLASTER_LOW, skip=("a", "b"))
    quoins(m, 6.8, 6.8, 0.9, g, 0.7, 1.1)
    for side in SIDES:
        w = Wall(m, side, 6.8, 6.8)
        for x in (-4.4, 4.4) if side == "front" else (-4.4, 0, 4.4):
            if stone_front:
                arch(w, x, 1.2, 1.9, g - 1.8, STONE_PALE, 0.1)
                arch(w, x, 1.45, 1.35, g - 2.3, "#45413c", 0.15)
            else:
                w.window(x, 1.5, 1.5, g - 2.6, shutters)
        if side == "front":
            w.door(0, 2.4, g - 0.8)
            for k in range(3):
                w.slab(-2.2 - 0.3 * (2 - k), 0, 2.2 + 0.3 * (2 - k), 0.3 * (k + 1), 0, 1.9 - 0.5 * k, STONE_PALE)
    brackets(m, 6.8, 6.8, 7.1, 7.1, g, 8)
    storey(m, 7.05, 7.05, g, e, 5, shutters)
    # The tiled skirt: eaves out at 8.0, in to the terrace edge at 6.9.
    n = 5
    prof = [(8.05 - 1.15 * (k / n) ** 0.8, e - 0.25 + (H - e + 0.05) * k / n) for k in range(n + 1)]
    for k in range(n):
        (r0, y0), (r1, y1) = prof[k], prof[k + 1]
        for side in SIDES:
            w = Wall(m, side, 0, 0)
            segs = 8
            for i in range(segs):
                a, b = -1 + 2 * i / segs, -1 + 2 * (i + 1) / segs
                j0, j1 = 0.1, 0.0
                pts = [w.p(a * r0, y0 + j0, r0 + j0), w.p(b * r0, y0 + j0, r0 + j0), w.p(b * r1, y1 + j1, r1), w.p(a * r1, y1 + j1, r1)]
                m.face(pts, WHITE, "roof", [(a * r0 / 4, k * 0.25), (b * r0 / 4, k * 0.25), (b * r1 / 4, k * 0.25 + 0.25), (a * r1 / 4, k * 0.25 + 0.25)])
                d = 0.3 if k == 0 else 0.14
                m.face([w.p(a * r0, y0 - d, r0), w.p(b * r0, y0 - d, r0), pts[1], pts[0]], TIMBER_DARK if k == 0 else "#8d6a58")
    m.box(0, e - 0.6, 0, 16.0, 0.1, 16.0, TIMBER_DARK, skip=("b", 0, 1, 2, 3))
    for side in SIDES:  # dormers poking through the skirt
        w = Wall(m, side, 7.3, 7.3)
        for x in (-3.6, 0, 3.6):
            y = e + 0.2
            h = (H - e) * 0.5
            w.slab(x - 0.95, y, x + 0.95, y + h, -0.6, 0.55, PLASTER)
            tip = [w.p(x, y + h + 0.95, 0.85), w.p(x, y + h + 0.95, -0.8)]
            m.face([w.p(x - 0.95, y + h, 0.55), w.p(x + 0.95, y + h, 0.55), w.p(x, y + h + 0.8, 0.55)], PLASTER)
            m.face([w.p(x + 1.25, y + h - 0.2, 0.85), w.p(x + 1.25, y + h - 0.2, -0.8), tip[1], tip[0]], WHITE, "roof", [(0, 0), (0.4, 0), (0.4, 0.4), (0, 0.4)])
            m.face([w.p(x - 1.25, y + h - 0.2, -0.8), w.p(x - 1.25, y + h - 0.2, 0.85), tip[0], tip[1]], WHITE, "roof", [(0, 0), (0.4, 0), (0.4, 0.4), (0, 0.4)])
            Wall(m, side, 7.85, 7.85).window(x, y + 0.15, 0.95, h * 0.78)
    m.box(0, H - 0.3, 0, 14.0, 0.28, 14.0, TIMBER_DARK, skip=("a", "b"))
    pad(m, 7.0, H, "#a08c74", plank=True)
    for side in SIDES:  # the terrace rail
        w = Wall(m, side, 6.9, 6.9)
        w.slab(-6.9, H + 0.85, 6.9, H + 1.03, -0.12, 0.12, TIMBER)
        for k in range(13):
            x = -6.9 + 13.8 * k / 12
            m.box(*w.p(x, H, 0), 0.16, 0.9, 0.16, TIMBER, skip=("a",))
    for x, z in ((-6.2, -6.2), (6.2, -6.2)):
        chimney(m, x, H - 0.4, z, 2.4)
    return m


def keep():
    """The skyline's centre: a pale stone keep, seen over all three walls."""
    m = Model("keep", 41)
    m.box(0, 0, 0, 18, 3, 18, STONE_DARK, skip=("a",), top=0.95)
    m.box(0, 3, 0, 16, 31, 16, STONE_PALE, skip=("a",), top=0.95)
    quoins(m, 7.9, 7.9, 3, 33, 1.5, 1.8)
    m.box(0, 34, 0, 16.6, 1.2, 16.6, STONE)
    crenels(m, 8.3, 35.2, 1.8, 0.8, 2.4)
    m.box(0, 35, 0, 9.5, 14, 9.5, STONE_PALE, skip=("a",), top=0.94)
    m.box(0, 49, 0, 10, 0.8, 10, STONE)
    for side in SIDES:
        for half, rows in ((8.0, (8, 15, 22, 28)), (4.8, (39, 44))):
            w = Wall(m, side, half, half)
            for y in rows:
                for x in (-half * 0.5, 0, half * 0.5):
                    arch(w, x, y, 1.5, 3.4, STONE, 0.1)
                    arch(w, x, y + 0.25, 1.0, 2.9, "#45413c", 0.16)
    for (r0, y0), (r1, y1) in zip([(6.8, 0), (4.6, 2.2), (2.8, 7), (1.2, 13)], [(4.6, 2.2), (2.8, 7), (1.2, 13), (0, 18)]):
        m.prism(0, 49.8 + y0, 0, r0, r1, y1 - y0, "#7b8a88", 8, math.pi / 8, "roof", False, (1.6, (y1 - y0) * 0.2))
    m.prism(0, 67.4, 0, 0.12, 0.05, 3, BRASS, 5)
    for x in (-1, 1):
        for z in (-1, 1):
            cx, cz = x * 7.4, z * 7.4
            m.prism(cx, 0, cz, 2.5, 2.2, 38, STONE, 12, cap=False)
            m.prism(cx, 37.6, cz, 2.6, 2.6, 0.8, STONE_PALE, 12)
            m.prism(cx, 38.4, cz, 3.1, 1.5, 3, "#7b8a88", 12, 0, "roof", False, (0.6, 0.7))
            m.prism(cx, 41.4, cz, 1.5, 0, 6, "#7b8a88", 12, 0, "roof", False, (0.4, 1.2))
            for y in (12, 22, 31):
                a = math.atan2(cx, cz)
                m.box(cx + math.sin(a) * 2.25, y, cz + math.cos(a) * 2.25, 0.5, 2, 0.5, "#45413c")
    return m


def wall_tower():
    """A round tower on the town wall: a stone drum, a timbered watch room
    that juts out over it, and a tall, slightly bent tiled cap."""
    m = Model("wall-tower", 91)
    n = 20
    m.prism(0, 0, 0, 4.4, 4.0, 4, STONE_DARK, n, cap=False)
    m.prism(0, 4, 0, 3.9, 3.5, 39, STONE, n, cap=False)
    for y in (16, 30):
        m.prism(0, y, 0, 3.95, 3.85, 0.5, STONE_PALE, n)
    for y in (10, 22, 36):
        for a in (math.pi / 6, math.pi / 2, 5 * math.pi / 6, -math.pi / 2):
            m.box(3.62 * math.sin(a), y, 3.62 * math.cos(a), 0.5, 2.2, 0.5, "#4a4640")
    m.prism(0, 41.6, 0, 3.5, 4.5, 1.6, TIMBER_DARK, n, cap=False)
    m.prism(0, 43.2, 0, 4.4, 4.4, 4.4, PLASTER, n, cap=False)
    for y, h in ((43.2, 0.35), (45.0, 0.22), (47.2, 0.4)):
        m.prism(0, y, 0, 4.5, 4.5, h, TIMBER, n)
    for k in range(n):
        a = k * math.tau / n
        o = Vector((math.sin(a), 0, math.cos(a)))
        m.beam(o * 4.38 + Vector((0, 43.2, 0)), o * 4.38 + Vector((0, 47.4, 0)), 0.3, 0.14, TIMBER, o)
        if k % 2 == 0:
            b = a + math.pi / n
            r = 4.4 * math.cos(math.pi / n) + 0.04
            out, along = Vector((math.sin(b), 0, math.cos(b))), Vector((math.cos(b), 0, -math.sin(b)))
            p = lambda u, v: out * r + along * u + Vector((0, v, 0))
            m.face([p(-0.55, 45.3), p(0.55, 45.3), p(0.55, 46.9), p(-0.55, 46.9)], "#3d3a37")
    prof = [(5.5, 47.0), (4.3, 48.5), (3.0, 51.6), (1.75, 55.4), (0.6, 59.2), (0.0, 61.0)]
    start = len(m.faces)
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        m.prism(0, y0, 0, r0, r1, y1 - y0, WHITE, n, 0, "roof", False, (r0 * 0.14, (y1 - y0) * 0.24))
    m.warp(lambda x, y, z: (x + 0.5 * max(0, (y - 50) / 11) ** 2, y, z), start)
    m.prism(0.5, 60.6, 0, 0.07, 0.04, 2.2, IRON, 5)
    return m


def gate():
    """The town gate: stands against the outer wall's foot, facing +z."""
    m = Model("gate", 51)
    H = 24.0
    w = Wall(m, "front", 8.0, 0.0)
    w.slab(-8, 0, 8, H, -3.0, 1.2, STONE_PALE)
    crenel = Wall(m, "front", 8.0, 1.2)
    for k in range(7):
        m.box(-6.6 + 2.2 * k, H, 0.7, 1.3, 1.5, 0.9, STONE_PALE, skip=("a",))
    arch(crenel, 0, 0, 12, 17, STONE_DARK, 0.25, 12)
    arch(crenel, 0, 0, 10.6, 16, "#4d4038", 0.4, 12)
    arch(crenel, 0, 0, 9.4, 15.2, "#7a573c", 0.55, 12)  # the great doors
    for x in [k * 1.17 - 4.1 for k in range(8)]:
        crenel.beam(x, 0, x, 10.4 + 3.4 * math.sqrt(max(0, 1 - (x / 4.8) ** 2)), 0.1, 0.62, TIMBER_DARK)
    for y in (2.0, 6.0, 10.0):
        crenel.beam(-4.6, y, 4.6, y, 0.45, 0.72, IRON)
    crenel.beam(0, 0, 0, 14.9, 0.16, 0.7, "#2f2823")
    for x in (-0.7, 0.7):
        m.prism(x, 4.2, 1.95, 0.3, 0.3, 0.16, BRASS, 10)
    crenel.slab(-6.8, 19.0, 6.8, 19.5, 0, 0.35, STONE)
    for x in (-4, 0, 4):
        arch(crenel, x, 20.2, 1.1, 2.6, "#45413c", 0.1)
    for s in (-1, 1):
        x = s * 9.6
        m.prism(x, 0, 0.4, 4.3, 3.9, 3, STONE_DARK, 14, cap=False)
        m.prism(x, 3, 0.4, 3.8, 3.5, 27, STONE, 14, cap=False)
        for y in (10, 20):
            m.prism(x, y, 0.4, 3.9, 3.9, 0.6, STONE_PALE, 14)
        m.prism(x, 29, 0.4, 3.5, 4.4, 1.6, STONE_DARK, 14, cap=False)
        m.prism(x, 30.6, 0.4, 4.4, 4.4, 1.6, STONE_PALE, 14)
        for k in range(12):
            a = k * math.tau / 12
            m.prism(x + 4.0 * math.sin(a), 32.2, 0.4 + 4.0 * math.cos(a), 0.62, 0.58, 1.3, STONE_PALE, 4, a + math.pi / 4)
        for y in (6, 14, 24):
            m.box(x, y, 4.05, 0.5, 2.6, 0.4, "#45413c")
    return m


def windmill():
    m = Model("windmill", 61)
    m.prism(0, 0, 0, 4.6, 4.2, 2.6, STONE, 8, math.pi / 8, cap=False)
    m.prism(0, 2.6, 0, 4.7, 4.7, 0.3, TIMBER, 8, math.pi / 8)
    m.prism(0, 2.9, 0, 3.9, 2.5, 9.6, PLASTER, 8, math.pi / 8, cap=False)
    for y, r in ((2.9, 3.95), (7.4, 3.25), (12.3, 2.6)):
        m.prism(0, y, 0, r, r - 0.05, 0.3, TIMBER, 8, math.pi / 8)
    for k in range(8):
        a = math.pi / 8 + k * math.tau / 8
        o = Vector((math.sin(a), 0, math.cos(a)))
        m.beam(o * 3.86 + Vector((0, 2.9, 0)), o * 2.48 + Vector((0, 12.4, 0)), 0.3, 0.12, TIMBER, o)
    m.prism(0, 12.5, 0, 3.4, 2.4, 1.4, WHITE, 8, math.pi / 8, "roof", False, (0.6, 0.4))
    m.prism(0, 13.9, 0, 2.4, 0.0, 2.8, WHITE, 8, math.pi / 8, "roof", False, (0.5, 0.7))
    m.box(0, 12.6, 2.6, 0.5, 0.5, 2.4, TIMBER_DARK)
    Wall(m, "front", 4.0, 3.9).door(0, 1.5, 2.5)
    for y, r in ((5.0, 3.25), (9.2, 2.72)):
        for side in ("front", "left", "right", "back"):
            Wall(m, side, r, r).window(0, y, 0.9, 1.2)
    return m


def sails():
    m = Model("sails", 62)  # turn about z, through the origin
    m.prism(0, -0.35, 0.1, 0.42, 0.42, 0.7, TIMBER_DARK, 8)
    for k in range(4):
        a = k * math.pi / 2 + 0.3
        u, v = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        m.beam(u * 0.2, u * 9.2, 0.24, 0.2, TIMBER_DARK)
        m.beam(u * 2.0 + v * 1.7, u * 9.0 + v * 1.7, 0.12, 0.1, TIMBER)
        for i in range(8):
            m.beam(u * (2.0 + i) - v * 0.1, u * (2.0 + i) + v * 1.75, 0.1, 0.1, TIMBER)
        for i in range(7):
            q = [u * (2.05 + i) + v * 0.12, u * (2.95 + i) + v * 0.12, u * (2.95 + i) + v * 1.65, u * (2.05 + i) + v * 1.65]
            q = [p + Vector((0, 0, 0.02 + 0.03 * p.dot(v))) for p in q]
            m.face(q, "#f3e8d2")
    return m


# ── Growing things ─────────────────────────────────────────────────────────

def leafy(name, seed, clumps, leaves, leaf, trunk):
    """A trunk and forks under clumps of leaf cards. The cards take their
    normals from the clump's sphere, so light rolls over the crown in big
    painted shapes instead of flickering from card to card."""
    rnd = random.Random(seed)
    m = Model(name, seed)
    for a, b, r0, r1 in trunk:
        a, b = Vector(a), Vector(b)
        axis = (b - a).normalized()
        side = axis.cross(Vector((0.3, 0.1, 1))).normalized()
        other = axis.cross(side)
        ring = lambda c, r: [c + (side * math.cos(k * math.tau / 7) + other * math.sin(k * math.tau / 7)) * r for k in range(7)]
        lo, hi = ring(a, r0), ring(b, r1)
        for i in range(7):
            j = (i + 1) % 7
            m.face([lo[j], lo[i], hi[i], hi[j]], "#6a523f")
    trunk_faces = len(m.faces)
    normals = []
    total = sum(r * r for *_, r in clumps)
    top = max(y + r for _, y, _, r in clumps)
    low = min(y - r for _, y, _, r in clumps)
    for x, y, z, r in clumps:
        c = Vector((x, y, z))
        for _ in range(int(leaves * r * r / total)):
            d = Vector([rnd.gauss(0, 1) for _ in range(3)]).normalized()
            if d.y < -0.55:
                d.y = -d.y
            at = c + d * r * rnd.uniform(0.8, 1.06)
            if any((at - Vector(o[:3])).length < o[3] * 0.72 for o in clumps):
                continue
            n = (d + Vector([rnd.uniform(-0.45, 0.45) for _ in range(3)])).normalized()
            u = n.cross(Vector((0.1, 1, 0.2))).normalized()
            v = n.cross(u)
            t = rnd.uniform(0, math.tau)
            u, v = u * math.cos(t) + v * math.sin(t), v * math.cos(t) - u * math.sin(t)
            s = leaf * rnd.uniform(0.7, 1.25)
            pts = [at - u * s, at - v * s * 0.62 + u * s * 0.1, at + u * s, at + v * s * 0.62 + u * s * 0.1]
            k = 0.42 + 0.58 * ((at.y - low) / (top - low)) ** 0.8
            k *= rnd.uniform(0.88, 1.1)
            m.face(pts, WHITE, "leaf")
            m.faces[-1] = (pts, "leaf", [k, k, k * 0.95 + 0.03], m.faces[-1][3])
            normals.append((d * 0.85 + Vector((0, 0.25, 0)) + (at - Vector((0, y, 0))).normalized() * 0.4).normalized())
        # A dark core, so the sky doesn't show through the middle.
        for i in range(8):
            for j in range(4):
                p = lambda i, j: c + Vector((math.sin(i * math.tau / 8) * math.sin(j * math.pi / 4), math.cos(j * math.pi / 4), math.cos(i * math.tau / 8) * math.sin(j * math.pi / 4))) * r * 0.8
                q = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)]
                q = q[:3] if j == 0 else q[1:] if j == 3 else q
                k = 0.3 + 0.25 * (q[0].y - low) / (top - low)
                m.face(q, WHITE, "leaf")
                m.faces[-1] = (q, "leaf", [k * 0.9, k, k], m.faces[-1][3])
                normals.append(((q[0] + q[1] + q[2]) / 3 - c).normalized())
    obj = m.build(ao=0.35)
    mesh = obj.data
    custom = [None] * len(mesh.loops)
    for i, poly in enumerate(mesh.polygons):
        n = normals[i - trunk_faces] if i >= trunk_faces else poly.normal
        for k in poly.loop_indices:
            custom[k] = n
    mesh.normals_split_custom_set(custom)
    return obj


def tree():
    return leafy("tree", 71, [(0, 6.6, 0, 2.5), (2.1, 5.6, 0.5, 1.7), (-2.0, 5.9, -0.6, 1.8), (0.4, 5.4, 2.0, 1.6), (-0.6, 5.3, -2.0, 1.6), (0.7, 8.4, -0.3, 1.6), (-1.0, 7.9, 0.9, 1.4)],
                 330, 0.62, [((0, -0.2, 0), (0.15, 2.4, 0), 0.52, 0.34), ((0.15, 2.3, 0), (0, 5.5, 0), 0.34, 0.2), ((0.15, 2.4, 0), (1.9, 5.2, 0.5), 0.24, 0.1), ((0.1, 2.6, 0), (-1.7, 5.3, -0.5), 0.24, 0.1)])


def poplar():
    return leafy("poplar", 72, [(0, 3.0, 0, 1.15), (0.1, 4.8, 0, 1.35), (-0.1, 6.7, 0.1, 1.3), (0.05, 8.5, 0, 1.05), (0, 10.0, 0, 0.7), (0, 11.1, 0, 0.4)],
                 230, 0.5, [((0, -0.2, 0), (0, 3, 0), 0.32, 0.2)])


def guardian():
    """A colossal stone lantern-keeper: a hooded robe with nobody's face,
    both sleeves meeting on a tall lantern. 25 m, on a stepped plinth."""
    m = Model("guardian", 9)
    m.box(0, 0, 0, 7.4, 1.4, 7.0, STONE_DARK, skip=("a",), top=0.95)
    m.box(0, 1.4, 0, 6.4, 1.6, 6.0, STONE, skip=("a",), top=0.94)
    n = 40

    def shell(prof, color, folds=0.0, front=0.0, wide=1.0, turn=0.0):
        """A closed oval skin through (radius, y, z shift) rings, with cloth
        folds that deepen toward the hem."""
        top, low = prof[-1][1], prof[0][1]
        def ring(r, y, dz):
            t = (top - y) / (top - low)
            out = []
            for k in range(n):
                a = turn + k * math.tau / n
                f = 1 + folds * t * (0.6 * math.sin(a * 9 + 0.8 * math.sin(y * 0.4)) + 0.4 * math.sin(a * 5 + 1.3))
                out.append(Vector((math.sin(a) * r * f * wide, y, math.cos(a) * r * f * (0.82 + front * t) + dz)))
            return out
        rings = [ring(*p) for p in prof]
        for lo, hi in zip(rings, rings[1:]):
            for k in range(n):
                j = (k + 1) % n
                m.face([lo[k], lo[j], hi[j], hi[k]], color)

    # The robe, then a shoulder cape over it.
    shell([(3.0, 3.0, 0), (2.75, 5.0, 0), (2.4, 8.5, 0), (2.2, 12.0, 0), (2.3, 15.5, 0), (2.4, 18.0, 0), (1.2, 20.0, 0)], STONE, 0.11, 0.06)
    shell([(3.15, 13.6, 0), (3.1, 15.6, 0), (2.9, 17.6, 0), (2.3, 19.3, 0), (1.35, 20.4, 0), (1.0, 21.0, 0.1)], STONE_PALE, 0.07, 0.0, 1.06)
    # The hood: deep, peaked, tipped forward, with only shadow inside.
    shell([(1.5, 19.9, 0.1), (1.75, 21.2, 0.15), (1.8, 22.4, 0.15), (1.55, 23.6, 0.0), (0.95, 24.5, -0.25), (0.0, 25.0, -0.5)], STONE_PALE, 0.03)
    k = 14
    rim = [(1.12 * math.cos(math.pi * i / k), 22.0 + 1.75 * math.sin(math.pi * i / k)) for i in range(k + 1)] + [(-0.8, 20.5), (0.8, 20.5)]
    big = [(x * 1.28, 21.9 + (y - 21.9) * 1.2) for x, y in rim]
    m.face([(x, y, 1.72) for x, y in rim], "#3b3732", uv=[(0, 0)] * len(rim))
    for i in range(len(rim)):
        j = (i + 1) % len(rim)
        a, b, c, d = big[i], big[j], rim[j], rim[i]
        m.face([(*a, 1.25), (*b, 1.25), (*c, 2.05), (*d, 2.05)], STONE_PALE)
        m.face([(*d, 2.05), (*c, 2.05), (*c, 1.7), (*d, 1.7)], STONE_DARK)
    # Wide sleeves, bent in to the staff.
    for s in (-1, 1):
        path = [((s * 2.55, 17.6, 0.2), 1.0), ((s * 2.75, 15.2, 1.2), 1.1), ((s * 1.9, 13.5, 2.5), 1.15), ((s * 0.62, 13.3 + s * 0.7, 3.2), 0.95)]
        rings = []
        for i, (c, r) in enumerate(path):
            c = Vector(c)
            axis = (Vector(path[min(i + 1, 3)][0]) - Vector(path[max(i - 1, 0)][0])).normalized()
            u = axis.cross(Vector((0, 0, 1))).normalized()
            v = axis.cross(u)
            rings.append([c + (u * math.cos(t * math.tau / 12) + v * math.sin(t * math.tau / 12)) * r for t in range(12)])
        for lo, hi in zip(rings, rings[1:]):
            for t in range(12):
                j = (t + 1) % 12
                m.face([lo[j], lo[t], hi[t], hi[j]], STONE)
        m.face(rings[-1], STONE_DARK, uv=[(0, 0)] * 12)
    # The staff and its lantern.
    m.prism(0, 3.0, 3.1, 0.24, 0.2, 14.6, STONE_DARK, 8)
    m.prism(0, 17.4, 3.1, 0.3, 0.75, 0.6, STONE, 6)
    m.prism(0, 18.0, 3.1, 0.52, 0.52, 1.5, "#ffd27a", 6)
    for t in range(6):
        a = t * math.tau / 6
        m.box(0.66 * math.sin(a), 18.0, 3.1 + 0.66 * math.cos(a), 0.16, 1.5, 0.16, STONE_DARK)
    m.prism(0, 19.5, 3.1, 1.0, 0.0, 1.2, STONE, 6)
    return m


def board():
    """The notice board at the start: a plank deck, posts, a tiled hood."""
    m = Model("board", 81)
    # Each row is two or three boards butted end to end, no two the same tone,
    # each a little proud or sunk, with a pair of nails at every end.
    for k in range(10):
        z = -2.7 + 0.6 * k
        x, right = -3.0 + m.rand.uniform(0, 0.15), 3.0 - m.rand.uniform(0, 0.15)
        while x < right - 0.05:
            end = min(right, x + m.rand.uniform(1.6, 3.2))
            end = right if right - end < 1.0 else end
            tone = rgb_hex(linear_mix("#8b6647", "#6f5039", m.rand.uniform(0, 0.55)), m.rand.uniform(0.9, 1.08))
            y = 0.12 + m.rand.uniform(-0.025, 0.025)
            m.box((x + end) / 2, y, z, end - x - 0.035, 0.36, 0.55 - m.rand.uniform(0, 0.04), tone, skip=("a",))
            for nx in (x + 0.12, end - 0.12):
                for nz in (z - 0.15, z + 0.15):
                    m.box(nx, y + 0.36, nz, 0.05, 0.012, 0.05, IRON, skip=("a",))
            x = end
    for x in (-2.6, 2.6):
        m.box(x, 0, 0, 0.5, 0.2, 5.8, TIMBER_DARK, skip=("a",))
    for z in (-1.9, 1.9):
        m.prism(-2, 0.4, z, 0.26, 0.2, 0.5, STONE_DARK, 8)
        m.box(-2, 0.8, z, 0.26, 3.4, 0.26, TIMBER, skip=("a",), top=0.9)
        m.beam((-2, 3.3, z), (-1.25, 4.05, z), 0.14, 0.14, TIMBER, (0, 0, 1))
    w = Wall(m, "right", -1.94, 0)
    for k in range(6):
        w.slab(-1.76, 1.5 + 0.34 * k, 1.76, 1.81 + 0.34 * k, -0.14, 0.0, "#94704f")
    for y in (1.42, 3.62):
        w.slab(-1.8, y - 0.08, 1.8, y + 0.08, -0.2, 0.1, TIMBER_DARK)
    for x, y, a, b, t in ((-1.1, 2.1, 0.75, 1.0, 0.05), (-0.1, 2.45, 0.8, 0.8, -0.06), (1.0, 2.2, 0.7, 0.95, 0.04), (-0.05, 1.68, 0.62, 0.55, 0.03), (0.95, 1.62, 0.55, 0.42, -0.05)):
        c, s = math.cos(t), math.sin(t)
        f = lambda u, v, z: w.p(x + u * c - v * s, y + b / 2 + u * s + v * c, z)
        m.face([f(-a / 2, -b / 2, 0.03), f(a / 2, -b / 2, 0.06), f(a / 2, b / 2, 0.03), f(-a / 2, b / 2, 0.03)], "#fbeccd")
        for k in range(3):
            v = b * (0.18 - 0.16 * k)
            m.face([f(-a * 0.34, v - 0.02, 0.075), f(a * (0.34 - 0.12 * (k == 2)), v - 0.02, 0.075), f(a * (0.34 - 0.12 * (k == 2)), v + 0.02, 0.075), f(-a * 0.34, v + 0.02, 0.075)], "#8a7460")
        m.prism(*f(0, b * 0.42, 0.06), 0.05, 0.04, 0.05, "#a4553f", 6)
    hood = len(m.faces)
    roof(m, 2.15, 0.75, 4.0, 0.75, over=0.35, courses=4, segs=5, thick=0.12, tex=2.0)
    for pts, *_ in m.faces[hood:]:
        for p in pts:
            p[:] = (p.z - 2, p.y, -p.x)
    # A lantern on the corner post.
    m.beam((-2, 3.95, 2.0), (-2, 3.95, 2.75), 0.08, 0.08, IRON, (1, 0, 0))
    m.prism(-2, 3.35, 2.65, 0.14, 0.17, 0.4, "#ffd98a", 6)
    m.prism(-2, 3.75, 2.65, 0.22, 0.03, 0.18, IRON, 6)
    return m


# ── Set pieces: one per landmark, about what its card says ─────────────────
# Each stands on the terrace in front of where you land: x within ±5, z from
# −6.6 to −3, facing +z, floor at y = 0. Lettering is painted by the scene
# (src/world/themes.js), on the boards framed here.

BRASS_DARK = "#8f6f38"
CLAY = "#a5654c"
TEAL = "#4f8f92"
LAMP = "#ffd98a"


def rod(m, a, b, r, color, r1=None, sides=8):
    a, b = Vector(a), Vector(b)
    r1 = r if r1 is None else r1
    axis = (b - a).normalized()
    u = axis.cross(Vector((0.31, 0.2, 1))).normalized()
    v = axis.cross(u)
    ring = lambda c, k: [c + (u * math.cos(t * math.tau / sides) + v * math.sin(t * math.tau / sides)) * k for t in range(sides)]
    lo, hi = ring(a, r), ring(b, r1)
    for i in range(sides):
        j = (i + 1) % sides
        m.face([lo[j], lo[i], hi[i], hi[j]], color)
    m.face(lo, color, uv=[(0, 0)] * sides)
    m.face(hi[::-1], color, uv=[(0, 0)] * sides)


def ball(m, c, r, color, n=10, squash=1.0):
    """color: a hex, or a function of the unit direction."""
    c = Vector(c)
    rows = max(4, n // 2)
    p = lambda i, j: Vector((math.sin(i * math.tau / n) * math.sin(j * math.pi / rows), math.cos(j * math.pi / rows), math.cos(i * math.tau / n) * math.sin(j * math.pi / rows)))
    at = lambda d: c + Vector((d.x * r, d.y * r * squash, d.z * r))
    for i in range(n):
        for j in range(rows):
            ds = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)]
            ds = ds[:3] if j == 0 else ds[1:] if j == rows - 1 else ds
            if j == rows - 1:
                ds = [p(i, j + 1), p(i + 1, j), p(i, j)]
            mid = sum(ds, Vector()) / len(ds)
            m.face([at(d) for d in ds], color(mid) if callable(color) else color)


def ringed(m, c, r, thick, color, axis="z", n=24):
    """A hoop of square section, lying across the given axis."""
    c = Vector(c)
    to = {"z": lambda a, k, d: Vector((math.cos(a) * k, math.sin(a) * k, d)),
          "y": lambda a, k, d: Vector((math.cos(a) * k, d, -math.sin(a) * k)),
          "x": lambda a, k, d: Vector((d, math.sin(a) * k, -math.cos(a) * k))}[axis]
    q = thick / 2
    for i in range(n):
        a, b = i * math.tau / n, (i + 1) * math.tau / n
        for (k0, d0), (k1, d1) in (((r - q, q), (r + q, q)), ((r + q, q), (r + q, -q)), ((r + q, -q), (r - q, -q)), ((r - q, -q), (r - q, q))):
            m.face([c + to(a, k0, d0), c + to(a, k1, d1), c + to(b, k1, d1), c + to(b, k0, d0)], color)


def framed(m, x, y, z, w, h, face="#e9d8b4", legs=True):
    """A lettered board: centre (x, y), its face at z."""
    m.box(x, y - h / 2, z - 0.09, w, h, 0.16, face, skip=())
    for s in (-1, 1):
        m.box(x + s * (w / 2 + 0.08), y - h / 2 - 0.16, z - 0.07, 0.18, h + 0.32, 0.3, TIMBER_DARK)
        m.box(x, y + s * (h / 2 + 0.08) - 0.08, z - 0.07, w + 0.1, 0.16, 0.26, TIMBER_DARK)
        if legs:
            m.box(x + s * (w / 2 + 0.08), 0, z - 0.12, 0.2, y - h / 2, 0.22, TIMBER)


def crate(m, x, y, z, s, color="#94704f"):
    m.box(x, y, z, s, s, s, color, skip=("a",))
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.box(x + sx * s * 0.46, y, z + sz * s * 0.46, s * 0.14, s * 1.02, s * 0.14, TIMBER_DARK, skip=("a",))


def books(m, x, y, z, n, w=0.8):
    for k in range(n):
        m.box(x + m.rand.uniform(-0.06, 0.06), y + k * 0.17, z, w - m.rand.random() * 0.15, 0.15, 0.56, ["#7d4f3c", "#5f6f52", "#8d7a52", "#54606a"][k % 4])


def automaton(m, x, z, s, base=0.0, arms=((0.7, 0.9, 0.6), (-0.7, 0.9, 0.6))):
    """A riveted brass clerk with one lamp for a face. s: its size."""
    at = lambda a, b, c: (x + a * s, base + b * s, z + c * s)
    for k in (-1, 1):
        rod(m, at(k * 0.28, 0, 0), at(k * 0.24, 0.8, 0), 0.13 * s, IRON)
        m.box(*at(k * 0.28, 0, 0.08), 0.3 * s, 0.13 * s, 0.46 * s, BRASS_DARK)
    m.prism(*at(0, 0.75, 0), 0.42 * s, 0.56 * s, 0.95 * s, BRASS, 12, cap=True)
    m.prism(*at(0, 1.02, 0), 0.5 * s, 0.52 * s, 0.1 * s, BRASS_DARK, 12)
    m.prism(*at(0, 1.7, 0), 0.2 * s, 0.2 * s, 0.14 * s, IRON, 8)
    ball(m, at(0, 2.1, 0), 0.38 * s, BRASS, 12)
    rod(m, at(0, 2.1, 0.3), at(0, 2.1, 0.43), 0.2 * s, IRON, sides=12)
    rod(m, at(0, 2.1, 0.41), at(0, 2.1, 0.46), 0.14 * s, LAMP, sides=12)
    for k, hand in zip((1, -1), arms):
        elbow = at(k * 0.78, 1.15, 0.12)
        ball(m, at(k * 0.58, 1.55, 0), 0.17 * s, BRASS_DARK, 8)
        rod(m, at(k * 0.58, 1.55, 0), elbow, 0.1 * s, IRON)
        rod(m, elbow, at(*hand), 0.09 * s, BRASS)
        ball(m, at(*hand), 0.13 * s, BRASS_DARK, 8)


def kit_probatai():
    """Still being built: scaffolding, a treadwheel crane, half a wall."""
    m = Model("kit-probatai", 101)
    for row, n in enumerate((8, 7, 5, 3, 2)):
        for k in range(n):
            m.box(-3.6 + k * 0.92 + (row % 2) * 0.4, row * 0.56, -5.0, 0.88, 0.53, 0.8, STONE_PALE if (k + row) % 3 else STONE)
    for x in (-4.1, -1.6, 0.9):
        for z in (-5.7, -4.1):
            rod(m, (x, 0, z), (x + 0.05, 5.6, z), 0.08, TIMBER)
        rod(m, (x, 3.2, -5.8), (x, 3.2, -4.0), 0.07, TIMBER_DARK)
        rod(m, (x, 5.0, -5.8), (x, 5.0, -4.0), 0.07, TIMBER_DARK)
    for y in (3.28, 5.08):
        for z in (-5.4, -4.95, -4.5):
            m.box(-1.6, y, z, 5.6, 0.08, 0.4, "#9a7a58")
    rod(m, (-4.1, 0.2, -4.1), (-1.6, 3.1, -4.1), 0.06, TIMBER)
    rod(m, (-1.6, 3.3, -4.1), (0.9, 5.0, -4.1), 0.06, TIMBER)
    for k in range(9):
        m.box(1.25, 0.35 * k + 0.2, -4.15, 0.5, 0.05, 0.07, TIMBER_DARK)
    for s in (-0.25, 0.25):
        rod(m, (1.25 + s, 0, -4.15), (1.25 + s, 3.4, -4.15), 0.04, TIMBER)
    m.box(3.2, 0, -5.0, 1.5, 0.25, 1.5, TIMBER_DARK)  # the crane
    rod(m, (3.2, 0.2, -5.0), (3.2, 6.4, -5.0), 0.17, TIMBER)
    rod(m, (4.4, 5.2, -4.9), (0.2, 7.5, -5.0), 0.12, TIMBER)
    rod(m, (3.2, 4.2, -5.0), (1.7, 6.6, -5.0), 0.08, TIMBER_DARK)
    ringed(m, (3.2, 1.6, -4.7), 1.15, 0.2, TIMBER_DARK)
    for k in range(4):
        a = k * math.pi / 4
        rod(m, (3.2 - math.cos(a) * 1.1, 1.6 - math.sin(a) * 1.1, -4.7), (3.2 + math.cos(a) * 1.1, 1.6 + math.sin(a) * 1.1, -4.7), 0.05, TIMBER)
    rod(m, (0.3, 7.4, -5.0), (0.3, 5.9, -5.0), 0.03, IRON)
    m.box(0.3, 5.3, -5.0, 0.95, 0.6, 0.8, STONE_PALE)
    framed(m, 3.3, 3.75, -3.95, 2.3, 1.1, "#cdbb96", legs=False)
    for x in (2.3, 4.3):
        rod(m, (x, 0, -4.1), (x, 3.2, -4.1), 0.07, TIMBER)
    return m


def kit_rove():
    """A wooden glider on its launch rail, beside a departures board."""
    m = Model("kit-rove-miles", 102)
    for x in (-3.9, 1.1):
        h = 1.0 if x < 0 else 1.9
        for z in (-5.3, -4.3):
            rod(m, (x, 0, z), (x, h, z), 0.1, TIMBER)
        rod(m, (x, h * 0.2, -5.3), (x, h * 0.9, -4.3), 0.06, TIMBER_DARK)
    for z in (-5.2, -4.4):
        rod(m, (-4.6, 0.95, z), (1.7, 2.1, z), 0.09, TIMBER_DARK)
    # Banked toward you, so the wings read from where you land.
    roll = math.radians(38)
    up = lambda t, dy=0, dz=0: Vector((-4.2 + t * 5.6, 2.5 + t * 1.02 + dy * math.cos(roll) - dz * math.sin(roll), -4.9 + dy * math.sin(roll) + dz * math.cos(roll)))
    prof = [(0, 0.08), (0.12, 0.18), (0.4, 0.3), (0.7, 0.36), (0.9, 0.28), (1.0, 0.12)]
    for (t0, r0), (t1, r1) in zip(prof, prof[1:]):
        rod(m, up(t0), up(t1), r0, "#b98d5e", r1, 12)
    rod(m, up(1.0), up(1.04), 0.15, BRASS, 0.05)
    ball(m, up(0.74, 0.32), 0.26, "#c9d2cc", 10)
    for t in (0.3, 0.75):  # the cradle it rests in
        rod(m, (up(t).x, 0.95 + t * 1.1, -4.8), up(t), 0.07, TIMBER)
    canvas = "#f4e8cb"
    def wing(t, dy, span, chord, sweep):
        for s in (-1, 1):
            root = [up(t, dy, 0), up(t + chord, dy, 0)]
            end = [up(t - sweep, dy + 0.12, s * span), up(t - sweep + chord * 0.55, dy + 0.12, s * span)]
            q = [root[0], root[1], end[1], end[0]]
            m.face(q if s < 0 else q[::-1], canvas)
            m.face([p - Vector((0, 0.05, 0)) for p in (q if s > 0 else q[::-1])], "#d2bd92")
            for k in range(1, 5):
                f = k / 4
                rod(m, root[0].lerp(end[0], f), root[1].lerp(end[1], f), 0.03, "#a5825a", sides=5)
            rod(m, root[1], end[1], 0.05, TIMBER, sides=5)
    wing(0.46, 0.25, 2.1, 0.3, 0.04)
    wing(0.0, 0.1, 0.85, 0.15, 0.02)
    fin = [up(-0.02, 0.1), up(0.15, 0.1), up(0.05, 0.9), up(-0.04, 0.9)]
    m.face(fin, TEAL)
    m.face(fin[::-1], TEAL)
    framed(m, 3.4, 2.7, -4.2, 2.7, 2.0, "#3b3d3a")
    rod(m, (4.5, 3.8, -4.3), (4.5, 6.6, -4.3), 0.06, TIMBER)
    for k in range(5):  # a windsock
        rod(m, (4.45 - k * 0.42, 6.4 - k * 0.05, -4.3), (4.03 - k * 0.42, 6.35 - k * 0.05, -4.3), 0.3 - k * 0.035, CLAY if k % 2 == 0 else "#efe0be", 0.265 - k * 0.035)
    for x, y, s in ((2.0, 0, 0.75), (2.7, 0, 0.6), (2.1, 0.75, 0.5)):  # luggage
        m.box(x, y, -3.6, s * 1.25, s, s * 0.5, "#84573d")
        m.box(x, y, -3.6, s * 0.12, s * 1.03, s * 0.54, BRASS_DARK)
    return m


def kit_frc():
    """The team's robot, red bumpers and all, next to a brick smoker."""
    m = Model("kit-frc-programming", 103)
    rx, rz = -0.9, -4.6
    for sx in (-1, 1):
        for sz in (-1, 1):
            rod(m, (rx + sx * 1.0 - 0.12, 0.3, rz + sz * 0.72), (rx + sx * 1.0 + 0.12, 0.3, rz + sz * 0.72), 0.3, "#3a3836", sides=14)
    m.box(rx, 0.32, rz, 2.5, 0.2, 2.0, IRON)
    red = "#a8382c"
    for s in (-1, 1):
        m.box(rx, 0.42, rz + s * 1.1, 3.0, 0.62, 0.3, red)
        m.box(rx + s * 1.36, 0.42, rz, 0.3, 0.62, 2.0, red)
    for s in (-1, 1):  # the elevator
        m.box(rx + s * 0.62, 0.5, rz - 0.3, 0.16, 3.7, 0.2, "#8d9092")
        m.box(rx + s * 0.42, 1.6, rz - 0.18, 0.12, 3.4, 0.16, "#b4b6b4")
    for y in (1.4, 4.1):
        m.box(rx, y, rz - 0.3, 1.3, 0.14, 0.22, "#8d9092")
    m.box(rx, 4.9, rz - 0.18, 0.95, 0.12, 0.18, "#b4b6b4")
    m.box(rx, 0.55, rz + 0.45, 1.1, 0.5, 0.7, "#3f4244")
    m.prism(rx, 1.05, rz + 0.45, 0.5, 0.5, 0.18, IRON, 14)
    for s in (-1, 1):  # the shooter
        m.box(rx + s * 0.34, 1.2, rz + 0.45, 0.1, 0.8, 0.8, "#8d9092", top=0.7)
    rod(m, (rx - 0.3, 1.8, rz + 0.6), (rx + 0.3, 1.8, rz + 0.6), 0.2, "#5f7a4a", sides=12)
    ball(m, (rx, 2.35, rz + 0.65), 0.34, "#d9a53f", 12)
    rod(m, (rx + 0.42, 3.4, rz - 0.05), (rx + 0.42, 3.4, rz + 0.08), 0.13, "#7fae5a", sides=10)
    # The smoker: brick firebox, iron barrel, chimney.
    m.box(3.1, 0, -4.7, 2.7, 0.8, 1.4, CLAY)
    for k in range(3):
        m.box(3.1, 0.24 * k + 0.12, -4.0, 2.72, 0.04, 0.05, "#c9b299")
    rod(m, (1.9, 1.35, -4.7), (4.3, 1.35, -4.7), 0.68, "#45413f", sides=14)
    rod(m, (2.3, 1.75, -4.0), (3.9, 1.75, -4.0), 0.06, BRASS)
    rod(m, (4.0, 1.8, -4.9), (4.0, 3.9, -4.9), 0.2, "#45413f")
    m.prism(4.0, 3.95, -4.9, 0.36, 0.05, 0.3, "#45413f", 10)
    m.box(2.1, 0.12, -3.98, 0.8, 0.5, 0.06, "#e08a3c")
    for k in range(5):
        rod(m, (2.6 + 0.3 * (k % 3), 0.14 + 0.24 * (k // 3), -3.2), (2.6 + 0.3 * (k % 3), 0.14 + 0.24 * (k // 3), -3.8), 0.13, TIMBER)
    framed(m, -3.95, 2.3, -4.0, 1.9, 1.9, "#3b3d3a")
    rod(m, (-4.3, 0, -4.6), (-4.3, 7.0, -4.6), 0.09, TIMBER)
    rod(m, (4.6, 0, -4.4), (4.6, 7.0, -4.4), 0.09, TIMBER)
    rod(m, (-4.4, 6.8, -4.6), (4.7, 6.8, -4.4), 0.05, TIMBER_DARK)
    return m


def kit_bruinplan():
    """A degree audit the size of a door, and the lens that reads it."""
    m = Model("kit-bruinplan", 104)
    paper = "#f0e2c0"
    m.box(-1.0, 1.0, -5.2, 4.2, 4.6, 0.12, paper)
    for y in (0.95, 5.65):
        rod(m, (-3.4, y, -5.2), (1.4, y, -5.2), 0.24, "#d9c69a", sides=12)
        for s in (-3.5, 1.5):
            ball(m, (s, y, -5.2), 0.26, BRASS, 8)
    for x in (-3.3, 1.3):
        rod(m, (x, 0, -5.5), (x, 6.0, -5.5), 0.1, TIMBER)
    # The lens on its swinging arm.
    m.prism(3.5, 0, -4.9, 0.7, 0.55, 0.3, IRON, 12)
    rod(m, (3.5, 0.2, -4.9), (3.5, 5.0, -4.9), 0.11, BRASS_DARK)
    rod(m, (3.5, 5.0, -4.9), (2.5, 4.75, -4.3), 0.08, BRASS_DARK)
    ringed(m, (1.6, 4.6, -4.25), 0.95, 0.16, BRASS)  # clear of the lettering
    ball(m, (3.5, 5.05, -4.9), 0.2, BRASS, 8)
    # A carved bear, sitting with a book.
    bx, bz = 3.7, -3.9
    fur = "#7a5a41"
    ball(m, (bx, 0.75, bz), 0.72, fur, 12, 1.1)
    ball(m, (bx, 1.75, bz + 0.1), 0.48, fur, 12)
    ball(m, (bx, 1.64, bz + 0.5), 0.21, "#a78462", 8)
    ball(m, (bx, 1.73, bz + 0.69), 0.07, "#2f2723", 6)
    for s in (-1, 1):
        ball(m, (bx + s * 0.34, 2.14, bz), 0.16, fur, 8)
        ball(m, (bx + s * 0.17, 1.86, bz + 0.5), 0.05, "#2f2723", 6)
        ball(m, (bx + s * 0.42, 0.2, bz + 0.55), 0.26, fur, 8)
        rod(m, (bx + s * 0.6, 1.2, bz + 0.1), (bx + s * 0.28, 0.85, bz + 0.72), 0.17, fur)
        m.box(bx + s * 0.2, 0.78, bz + 0.8, 0.4, 0.06, 0.5, paper)
    books(m, -4.3, 0, -4.4, 6)
    books(m, 2.35, 0, -3.7, 3, 0.7)
    return m


def kit_job_agent():
    """A sorting office: pigeonholes, and a brass clerk that fills in forms."""
    m = Model("kit-job-agent", 105)
    m.box(-2.3, 0.5, -5.5, 4.2, 3.6, 0.1, TIMBER_DARK)
    for k in range(7):
        m.box(-4.4 + 0.7 * k, 0.4, -5.2, 0.08, 3.7, 0.6, "#8b6647")
    for k in range(6):
        m.box(-2.3, 0.4 + 0.72 * k, -5.2, 4.3, 0.08, 0.6, "#8b6647")
    for i in range(6):
        for j in range(5):
            if m.rand.random() < 0.72:
                m.box(-4.05 + 0.7 * i, 0.5 + 0.72 * j, -5.1, 0.5, m.rand.uniform(0.2, 0.45), 0.5, ["#f0e2c0", "#e2cfa4", "#f6eedb"][(i + j) % 3])
    m.box(1.9, 1.1, -4.2, 3.4, 0.14, 1.4, "#8b6647")  # the desk
    for x in (0.4, 3.4):
        m.box(x, 0, -4.2, 0.2, 1.1, 1.2, TIMBER)
    m.box(1.4, 1.25, -3.95, 0.8, 0.03, 1.0, "#f6eedb")
    for k in range(5):
        m.box(1.4, 1.285, -4.3 + 0.16 * k, 0.6 - 0.2 * (k == 4), 0.006, 0.04, "#6b5a4a")
    automaton(m, 1.9, -5.2, 1.35, arms=((0.8, 0.98, 0.7), (-0.42, 1.0, 0.86)))
    rod(m, (1.35, 1.3, -4.02), (1.0, 2.15, -4.25), 0.035, "#efe6d2", 0.09)
    for k in range(9):
        m.box(3.05 + m.rand.uniform(-0.05, 0.05), 1.24 + 0.05 * k, -4.2, 0.7, 0.045, 0.9, "#f0e2c0")
    m.prism(4.0, 0, -3.6, 0.42, 0.46, 1.3, CLAY, 12)  # a post box
    m.prism(4.0, 1.3, -3.6, 0.54, 0.1, 0.35, CLAY, 12)
    m.box(4.0, 0.95, -3.15, 0.5, 0.09, 0.06, "#2f2723")
    m.box(-2.3, 4.35, -5.2, 4.4, 1.9, 0.2, "#e9d8b4")
    return m


def kit_aria():
    """A small machine asking a big one, and the table that says when."""
    m = Model("kit-aria", 106)
    m.box(2.5, 0, -4.9, 2.9, 0.9, 2.2, STONE)  # the advisor, seated high
    automaton(m, 2.5, -5.0, 2.25, 0.9, arms=((0.7, 0.75, 0.55), (-0.75, 1.0, 0.62)))
    automaton(m, -0.75, -3.7, 0.85, arms=((0.55, 1.95, 0.25), (-0.5, 0.75, 0.35)))
    rod(m, (0.2, 0, -4.2), (0.2, 2.3, -4.2), 0.06, IRON)  # the bell it rings
    rod(m, (0.2, 2.3, -4.2), (-0.35, 2.3, -4.0), 0.05, IRON)
    m.prism(-0.35, 1.78, -4.0, 0.24, 0.1, 0.42, BRASS, 12)
    # Twenty-four states by two actions, some of them lit, above the skills.
    m.box(-3.2, 0.7, -5.2, 2.5, 5.3, 0.2, TIMBER_DARK)
    for r in range(24):
        ask = m.rand.random() < 0.45
        for c in range(2):
            m.box(-3.72 + 1.04 * c, 3.1 + 0.097 * r, -5.05, 0.94, 0.075, 0.08, (LAMP if ask else "#7f918b") if ask == (c == 1) else "#57493d")
    for x in (-4.3, -2.1):
        rod(m, (x, 0, -5.25), (x, 6.1, -5.25), 0.08, TIMBER)
    return m


def kit_ubs():
    """Seven columns for seven committees; the Technology one is lit."""
    m = Model("kit-undergraduate-business-society", 107)
    for k in range(3):
        m.box(0, 0.2 * k, -4.9 - 0.1 * k, 9.6 - 0.5 * k, 0.2, 2.5 - 0.35 * k, STONE_PALE)
    for k in range(7):
        x = -3.9 + 1.3 * k
        h = 2.0 + 0.42 * k  # a chart, rising
        tech = k == 6
        c = "#54768c" if not tech else "#e0b04a"
        m.box(x, 0.6, -5.0, 0.86, 0.18, 0.86, STONE)
        m.prism(x, 0.78, -5.0, 0.35, 0.3, h, c, 14, cap=False)
        for t in range(7):
            a = t * math.tau / 7
            rod(m, (x + 0.34 * math.sin(a), 0.8, -5.0 + 0.34 * math.cos(a)), (x + 0.3 * math.sin(a), 0.76 + h, -5.0 + 0.3 * math.cos(a)), 0.035, "#dfe0d6" if not tech else "#f3d58c", sides=5)
        m.prism(x, 0.78 + h, -5.0, 0.32, 0.5, 0.24, STONE_PALE, 12)
        m.box(x, 1.02 + h, -5.0, 0.98, 0.16, 0.98, STONE_PALE)
    y = 1.18 + 2.0 + 0.42 * 6 + 0.75  # a gear over the last column
    ringed(m, (3.9, y, -5.0), 0.5, 0.2, BRASS, n=18)
    for t in range(9):
        a = t * math.tau / 9
        rod(m, (3.9 + 0.55 * math.cos(a), y + 0.55 * math.sin(a), -5.0), (3.9 + 0.76 * math.cos(a), y + 0.76 * math.sin(a), -5.0), 0.1, BRASS, sides=6)
    framed(m, -1.9, 5.6, -5.2, 4.6, 2.3, "#2f4a5e", legs=False)
    for x in (-4.0, 0.2):
        rod(m, (x, 0.6, -5.6), (x, 6.8, -5.6), 0.09, TIMBER)
    return m


def kit_dsp():
    """A small temple front with party lights strung across it."""
    m = Model("kit-delta-sigma-pi", 108)
    for k in range(3):
        m.box(0, 0.22 * k, -5.0, 8.2 - 0.5 * k, 0.22, 2.6 - 0.4 * k, STONE_PALE)
    for k in range(4):
        x = -3.0 + 2.0 * k
        m.box(x, 0.66, -5.1, 1.0, 0.16, 1.0, STONE)
        m.prism(x, 0.82, -5.1, 0.42, 0.35, 3.5, "#e6dcc6", 14, cap=False)
        m.prism(x, 4.32, -5.1, 0.36, 0.56, 0.24, STONE_PALE, 14)
        m.box(x, 4.56, -5.1, 1.1, 0.16, 1.1, STONE_PALE)
    m.box(0, 4.72, -5.1, 7.4, 0.95, 1.1, "#e6dcc6")
    m.box(0, 5.67, -5.1, 7.9, 0.16, 1.5, STONE_PALE)
    a = [(-3.9, 5.83, -4.4), (3.9, 5.83, -4.4), (0, 7.5, -4.4)]
    b = [(x, y, -5.8) for x, y, _ in a]
    m.face(a, "#6d4a52", uv=[(0, 0)] * 3)
    m.face(b[::-1], STONE, uv=[(0, 0)] * 3)
    for i, j in ((1, 2), (2, 0)):
        rod(m, a[i], a[j], 0.12, STONE_PALE)
        m.face([a[i], b[i], b[j], a[j]], CLAY)
    for s in (-1, 1):
        rod(m, (s * 4.7, 0, -3.6), (s * 4.7, 4.4, -3.6), 0.07, TIMBER)
        m.box(s * 2.0, 0.66, -5.75, 1.3, 3.0, 0.1, "#6d4a52")
    prev = None
    for k in range(17):  # the lights
        t = k / 16
        p = Vector((-4.7 + 9.4 * t, 4.35 - 1.15 * (1 - (2 * t - 1) ** 2), -3.6))
        if prev is not None:
            rod(m, prev, p, 0.02, "#3b332d", sides=4)
        if 0 < k < 16:
            ball(m, p - Vector((0, 0.13, 0)), 0.12, LAMP, 6)
        prev = p
    m.box(2.8, 0.75, -3.7, 2.2, 0.1, 0.9, "#8b6647")  # a table laid for a banquet
    for x in (1.9, 3.7):
        m.box(x, 0, -3.7, 0.12, 0.75, 0.7, TIMBER)
    for k in range(4):
        m.prism(2.05 + 0.5 * k, 0.85, -3.7, 0.05, 0.1, 0.24, BRASS, 8)
    return m


def kit_grc():
    """A globe with pins in it, and revenue growing beside it."""
    m = Model("kit-global-research-and-consulting", 109)
    c = Vector((-0.4, 3.7, -4.7))
    def land(d):
        k = math.sin(d.x * 3.1 + 1.7) + math.sin(d.y * 4.3 + d.z * 2.2) + math.sin(d.z * 5.1 - d.x * 2.4 + 0.6)
        if abs(d.y) > 0.93:
            return "#e9e4d2"
        return "#8f9a5c" if k > 0.95 else "#b7a76a" if k > 0.6 else TEAL
    ball(m, c, 1.75, land, 60)
    ringed(m, c, 2.05, 0.14, BRASS)
    ringed(m, c, 2.12, 0.16, TIMBER, "y")
    rod(m, c + Vector((0, 2.35, 0)), c + Vector((0, 1.7, 0)), 0.07, BRASS_DARK)
    m.prism(c.x, 0, c.z, 1.2, 0.9, 0.35, TIMBER_DARK, 12)
    m.prism(c.x, 0.35, c.z, 0.3, 0.18, 1.35, TIMBER, 10)
    pins = [Vector(v).normalized() for v in ((-0.55, 0.45, 0.8), (0.1, 0.65, 0.75), (0.62, 0.2, 0.75), (-0.2, -0.3, 0.95), (0.45, -0.45, 0.8))]
    for d in pins:
        rod(m, c + d * 1.75, c + d * 2.0, 0.025, IRON, sides=5)
        ball(m, c + d * 2.05, 0.1, CLAY, 6)
    for a, b in zip(pins, pins[1:]):  # where the work goes
        path = [c + a.lerp(b, t / 6).normalized() * (1.95 + 0.2 * math.sin(math.pi * t / 6)) for t in range(7)]
        for p, q in zip(path, path[1:]):
            rod(m, p, q, 0.022, "#f0e2c0", sides=4)
    for k, h in enumerate((0.7, 1.15, 1.7, 2.4)):  # revenue, sprouting
        x = 2.35 + 0.72 * k
        m.box(x, 0, -4.3, 0.56, h, 0.56, TEAL if k < 3 else "#7f9150")
        m.box(x, h, -4.3, 0.62, 0.08, 0.62, STONE_PALE)
    top = Vector((4.51, 2.48, -4.3))
    rod(m, top, top + Vector((0, 0.8, 0)), 0.05, "#6b7a45")
    for s in (-1, 1):
        q = top + Vector((0, 0.7, 0))
        leaf = [q, q + Vector((s * 0.35, 0.3, 0.12)), q + Vector((s * 0.72, 0.28, 0)), q + Vector((s * 0.35, 0.05, -0.12))]
        m.face(leaf if s < 0 else leaf[::-1], "#8ea352")
        m.face(leaf[::-1] if s < 0 else leaf, "#7f9150")
    framed(m, -3.95, 2.7, -4.2, 2.7, 2.9, "#e9d8b4")
    return m


def kit_devx():
    """A workshop: a commit graph wrought in iron, a bench, a pinned plan."""
    m = Model("kit-ucla-devx", 110)
    y = lambda k: 0.9 + 1.02 * k
    m.box(-0.2, 0, -5.2, 3.6, 0.35, 1.1, STONE)
    main, side = "#5a86a8", "#d09a4a"
    rod(m, (-0.9, 0.3, -5.2), (-0.9, 6.9, -5.2), 0.1, main)
    path = [(-0.9, y(0), -5.2), (0.7, y(1), -5.2), (0.7, y(3), -5.2), (-0.9, y(4), -5.2)]
    for p, q in zip(path, path[1:]):
        rod(m, p, q, 0.09, side)
    path = [(0.7, y(2), -5.2), (1.7, y(2.8), -5.2), (1.7, y(4), -5.2), (-0.9, y(5.3), -5.2)]
    for p, q in zip(path, path[1:]):
        rod(m, p, q, 0.08, "#7f9a62")
    for x, k, c in ((-0.9, 0, main), (-0.9, 2, main), (-0.9, 4, main), (-0.9, 5.3, main), (0.7, 1, side), (0.7, 2, side), (0.7, 3, side), (1.7, 2.8, "#7f9a62"), (1.7, 4, "#7f9a62")):
        ball(m, (x, y(k), -5.2), 0.3, c, 12)
        ringed(m, (x, y(k), -5.2), 0.36, 0.09, IRON, n=14)
    ball(m, (-0.9, 7.1, -5.2), 0.28, LAMP, 10)
    m.box(3.3, 1.0, -4.1, 2.9, 0.18, 1.2, "#8b6647")  # the bench
    for x in (2.1, 4.5):
        m.box(x, 0, -4.1, 0.22, 1.0, 1.0, TIMBER)
    m.box(2.5, 1.18, -4.1, 0.5, 0.3, 0.5, IRON, top=0.8)  # an anvil and hammer
    m.box(2.5, 1.48, -4.1, 1.0, 0.22, 0.4, IRON)
    rod(m, (3.2, 1.25, -3.8), (3.95, 1.25, -4.0), 0.04, TIMBER)
    m.box(3.2, 1.18, -3.8, 0.2, 0.18, 0.4, IRON)
    ringed(m, (4.2, 1.72, -4.3), 0.34, 0.16, BRASS, n=14)
    crate(m, 2.9, 0, -3.5, 0.75)
    crate(m, 3.75, 0, -3.5, 0.6)
    framed(m, -3.4, 2.85, -4.3, 3.7, 3.4, "#3f647e")
    return m


KITS = [kit_probatai, kit_rove, kit_frc, kit_bruinplan, kit_job_agent, kit_aria, kit_ubs, kit_dsp, kit_grc, kit_devx]


def far(make):
    def build():
        global FAR
        FAR = True
        m = make()
        FAR = False
        m.name += "-far"
        return m
    return build


HOUSES = [
    lambda: house("house-a", 10.5, 1, 1, SHUTTERS[0], dormers=((-1.6, 1), (1.4, -1)), lean=(0.2, 0.12)),
    lambda: house("house-b", 10.5, 2, 2, SHUTTERS[1], rise=7.0, clip=2.0, shop=True, lean=(-0.2, 0.1)),
    lambda: house("house-c", 16.0, 2, 3, SHUTTERS[2], rise=6.8, dormers=((0, 1), (-1.5, -1)), lean=(0.25, -0.2)),
    lambda: house("house-d", 16.0, 3, 4, None, rise=7.2, clip=1.8, shop=True, lean=(-0.3, 0.15)),
]
MODELS = HOUSES + [far(h) for h in HOUSES] + [
    board,
    bell_tower,
    bell,
    watchtower,
    lambda: hall("library", 14.0, 32, "#5f7a84", True),
    lambda: hall("guild-hall", 12.0, 33, "#7d4f3c", False),
    keep,
    wall_tower,
    gate,
    windmill,
    sails,
    tree,
    poplar,
    guardian,
] + KITS

FLOATING = (bell, sails)  # hung in the air: no contact shade from the ground


# ── Cumulus, rendered: heaped spheres fused into one volume, then billowed ──

def clouds(folder):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1024, 512
    scene.view_settings.view_transform = "Standard"
    world = scene.world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.3, 0.3, 0.3, 1)
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.data.angle = 2.5, 0.4
    sun.rotation_euler = (math.radians(42), 0, math.radians(38))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", 20
    cam.location, cam.rotation_euler = (0, -40, 4.2), (math.pi / 2, 0, 0)
    for o in (sun, cam):
        scene.collection.objects.link(o)
    scene.camera = cam
    billow = []
    for size, strength in ((2.6, 1.25), (1.1, 0.55), (0.42, 0.17)):
        t = bpy.data.textures.new("billow", "VORONOI")
        t.noise_scale, t.distance_metric = size, "DISTANCE_SQUARED"
        billow.append((t, strength))
    for c in range(6):
        rnd = random.Random(60 + c)
        width = [8.0, 6.6, 8.2, 5.2, 7.4, 4.4][c]
        tall = [4.6, 6.0, 2.6, 6.4, 3.6, 3.0][c]
        peaks = [(rnd.uniform(-0.55, 0.55) * width, rnd.uniform(0.55, 1), rnd.uniform(0.16, 0.34) * width) for _ in range(3)]
        peaks[0] = (peaks[0][0] * 0.4, 1.0, 0.3 * width)
        meta = bpy.data.metaballs.new("m")
        meta.resolution = meta.render_resolution = 0.16
        obj = bpy.data.objects.new("m", meta)
        scene.collection.objects.link(obj)
        for k in range(110):
            x = rnd.uniform(-1, 1) * width
            crown = max(h * math.exp(-(((x - at) / w) ** 2)) for at, h, w in peaks)
            crown = tall * (0.3 + 0.7 * crown) * (1 - (abs(x) / width) ** 2 * 0.7)
            r = max(0.6, min(1.7, crown * rnd.uniform(0.25, 0.5)))
            e = meta.elements.new()
            e.co, e.radius = (x * 0.95, rnd.uniform(-1, 1) * crown * 0.35, r * 0.5 + rnd.random() ** 0.7 * max(0, crown - r)), r * 1.35
        dg = bpy.context.evaluated_depsgraph_get()
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
        bpy.data.objects.remove(obj)
        puff = bpy.data.objects.new("cloud", mesh)
        scene.collection.objects.link(puff)
        sub = puff.modifiers.new("s", "SUBSURF")
        sub.levels = sub.render_levels = 2
        for t, strength in billow:
            d = puff.modifiers.new("d", "DISPLACE")
            d.texture, d.strength, d.mid_level = t, -strength, 0.25
        for p in mesh.polygons:
            p.use_smooth = True
        for v in mesh.vertices:  # a flat base
            v.co.z = v.co.z if v.co.z > 0.5 else 0.5 + (v.co.z - 0.5) * 0.25
        scene.render.filepath = os.path.join(folder, "cloud-%d.png" % c)
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(puff)


bpy.ops.wm.read_factory_settings(use_empty=True)
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if args[:1] == ["clouds"]:
    clouds(args[1])
else:
    for make in MODELS:
        made = make()
        if isinstance(made, Model):
            made = made.build(ground=make not in FLOATING)
        for o in made if isinstance(made, list) else [made]:
            print("%s: %d triangles" % (o.name, sum(len(p.vertices) - 2 for p in o.data.polygons)))
    bpy.ops.export_scene.gltf(
        filepath=OUT, export_format="GLB", export_yup=False, export_animations=False, export_apply=True,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_normals=True,
    )
    print("wrote %s, %.0f KB" % (OUT, os.path.getsize(OUT) / 1024))
