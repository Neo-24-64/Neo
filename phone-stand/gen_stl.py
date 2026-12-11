#!/usr/bin/env python3
"""Parametric phone stand with charging-cable pass-through, in millimetres.

Geometry (side view, x = front->back, z = up, extruded along y = width):

  - Base slab 85 x 70 x 8 with a front lip (8 mm above the base top).
  - Backrest plate 8 mm thick, phone leans at LEAN_DEG from vertical.
  - Through slot in the base (x 7..38, y 25..45) right under the phone's
    bottom face so a charging cable drops through to the desk.
  - Open channel under the rear of the base (x 38..85, z 0..3.5, y 25..45)
    so the cable can also be routed towards the back while the stand sits flat.

The solid is emitted as a union of non-overlapping y-prisms (clean closed
shells), written as a binary STL.
"""
import math
import struct

LEAN_DEG = 30.0          # phone lean from vertical
BASE_L = 85.0            # depth (front->back)
BASE_W = 70.0            # width (y)
BASE_H = 8.0             # base thickness
LIP_H = 16.0             # total lip height (8 mm above base top)
LIP_T = 7.0              # lip thickness
PLATE_T = 8.0            # backrest plate thickness
PLATE_TOP = 80.0         # total stand height
PHONE_T = 8.5            # assumed phone (with case) thickness
SLOT_X0 = 7.0            # slot: from the lip back face...
SLOT_X1 = 38.0           # ...31 mm long, clears the USB-C plug moulding
SLOT_W = 20.0            # slot width in y
CHAN_H = 3.5             # underside channel height

t = math.tan(math.radians(LEAN_DEG))
# phone bottom face occupies x in [LIP_T, LIP_T + PHONE_T]
PBACK = LIP_T + PHONE_T          # 15.5: phone back/bottom edge line at z=BASE_H
FRONT_B = (PBACK, BASE_H)        # plate front face, bottom
FRONT_T = (PBACK + (PLATE_TOP - BASE_H) * t, PLATE_TOP)
dx = PLATE_T / math.cos(math.radians(LEAN_DEG))  # horizontal plate offset
REAR_T = (FRONT_T[0] + dx, PLATE_TOP)
# the rear face is the front face shifted by dx horizontally, so it emerges
# from the base slab top at x = PBACK + dx
REAR_EMERGE = (PBACK + dx, BASE_H)

FULL = [
    (0.0, 0.0),
    (BASE_L, 0.0),
    (BASE_L, BASE_H),
    REAR_EMERGE,
    REAR_T,
    FRONT_T,
    FRONT_B,
    (LIP_T, BASE_H),
    (LIP_T, LIP_H),
    (0.0, LIP_H),
]

cy0 = (BASE_W - SLOT_W) / 2.0    # 25
cy1 = cy0 + SLOT_W               # 45

PIECES = [
    (FULL, 0.0, cy0),            # left strip
    (FULL, cy1, BASE_W),         # right strip
    ([(0.0, 0.0), (LIP_T, 0.0), (LIP_T, LIP_H), (0.0, LIP_H)], cy0, cy1),  # lip
    ([(SLOT_X1, CHAN_H), (BASE_L, CHAN_H), (BASE_L, BASE_H), (SLOT_X1, BASE_H)], cy0, cy1),  # base strip
    ([FRONT_B, REAR_EMERGE, REAR_T, FRONT_T], cy0, cy1),                   # leaning plate
]


def signed_area(poly):
    s = 0.0
    for i in range(len(poly)):
        x0, z0 = poly[i]
        x1, z1 = poly[(i + 1) % len(poly)]
        s += x0 * z1 - x1 * z0
    return s / 2.0


def triangulate(poly):
    """Ear clipping for a simple polygon; returns triangles in CCW order."""
    pts = list(poly)
    if signed_area(pts) < 0:
        pts.reverse()
    tris = []
    idx = list(range(len(pts)))
    guard = 0
    while len(idx) > 3 and guard < 10000:
        guard += 1
        n = len(idx)
        for k in range(n):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % n]
            a, b, c = pts[i0], pts[i1], pts[i2]
            cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if cross <= 1e-12:
                continue
            bad = False
            for j in idx:
                if j in (i0, i1, i2):
                    continue
                p = pts[j]
                d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
                d2 = (c[0] - b[0]) * (p[1] - b[1]) - (c[1] - b[1]) * (p[0] - b[0])
                d3 = (a[0] - c[0]) * (p[1] - c[1]) - (a[1] - c[1]) * (p[0] - c[0])
                if d1 >= -1e-9 and d2 >= -1e-9 and d3 >= -1e-9:
                    bad = True
                    break
            if not bad:
                tris.append((a, b, c))
                idx.pop(k)
                break
        else:
            raise RuntimeError("triangulation stuck")
    tris.append(tuple(pts[i] for i in idx))
    return tris


def prism_tris(poly, y0, y1):
    tris = triangulate(poly)
    out = []
    for a, b, c in tris:                      # bottom cap (normal -y)
        out.append(((a[0], y0, a[1]), (c[0], y0, c[1]), (b[0], y0, b[1])))
    for a, b, c in tris:                      # top cap (normal +y)
        out.append(((a[0], y1, a[1]), (b[0], y1, b[1]), (c[0], y1, c[1])))
    n = len(poly)
    p = list(poly)
    if signed_area(p) < 0:
        p.reverse()
    for i in range(n):                        # side walls
        (x0, z0), (x1, z1) = p[i], p[(i + 1) % n]
        out.append(((x0, y0, z0), (x1, y0, z1), (x1, y1, z1)))
        out.append(((x0, y0, z0), (x1, y1, z1), (x0, y1, z0)))
    return out


def volume(tris):
    v = 0.0
    for a, b, c in tris:
        v += (a[0] * (b[1] * c[2] - c[1] * b[2])
              - b[0] * (a[1] * c[2] - c[1] * a[2])
              + c[0] * (a[1] * b[2] - b[1] * a[2])) / 6.0
    return v


def write_stl(path, shells):
    all_tris = []
    for tris in shells:
        tlist = list(tris)
        if volume(tlist) < 0:
            tlist = [(a, c, b) for a, b, c in tlist]
        all_tris.extend(tlist)
    with open(path, "wb") as f:
        f.write(b"phone stand cable pass-through".ljust(80, b" "))
        f.write(struct.pack("<I", len(all_tris)))
        for a, b, c in all_tris:
            u = (b[0] - a[0], b[1] - a[1], b[2] - a[2])
            v = (c[0] - a[0], c[1] - a[1], c[2] - a[2])
            n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
            l = math.sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2) or 1.0
            f.write(struct.pack("<3f", n[0] / l, n[1] / l, n[2] / l))
            for p in (a, b, c):
                f.write(struct.pack("<3f", *p))
            f.write(struct.pack("<H", 0))
    return len(all_tris)


if __name__ == "__main__":
    shells = [prism_tris(poly, y0, y1) for poly, y0, y1 in PIECES]
    n = write_stl("phone-stand-cable.stl", shells)
    total_vol = sum(abs(volume(tris)) for tris in shells)
    print(f"triangles: {n}")
    print(f"volume: {total_vol / 1000:.1f} cm3")
    print(f"bbox: {BASE_L:.0f} x {BASE_W:.0f} x {PLATE_TOP:.0f} mm")
