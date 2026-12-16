#!/usr/bin/env python3
"""
Generateur de modele 3D humoristique "Olive Finger" pour impression FDM.

Forme monobloc combinant :
- une base arrondie type "poing" (fond plat pour l'adhesion),
- deux reliefs de phalanges pliees a l'avant,
- un doigt central courbe, legerement asymetrique,
- un renflement en forme d'olive a mi-hauteur.

Methode : champ implicite (unions adoucies) + surface nets + lissage
laplacien avec reprojection, maillage ferme et etanche, export STL binaire.
"""

import struct
import numpy as np

RES = 0.32  # mm, resolution de la grille

# ---------------------------------------------------------------- primitives


def sd_rounded_box(p, center, half, r):
    q = np.abs(p - center) - half
    outside = np.linalg.norm(np.maximum(q, 0.0), axis=-1)
    inside = np.minimum(np.max(q, axis=-1), 0.0)
    return outside + inside - r


def sd_segment(p, a, b):
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0.0, 1.0)[:, None]
    return np.linalg.norm(p - (a + t * ab), axis=-1)


def sd_capsule(p, a, b, r):
    return sd_segment(p, a, b) - r


def sd_ellipsoid(p, c, r):
    q = (p - c) / r
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1.0) / (k1 + 1e-12)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b * (1.0 - h) + a * h - k * h * (1.0 - h)


def field(p):
    """Champ implicite : < 0 a l'interieur. p : (N,3) en mm, z vers le haut."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]

    # Base "poing", fond plat a z = 0
    base = sd_rounded_box(p, np.array([0.0, 0.0, 10.5]),
                          np.array([8.5, 6.5, 7.0]), 3.5)

    # Phalanges pliees (deux bourrelets horizontaux a l'avant)
    kn1 = sd_capsule(p, np.array([-5.0, 8.4, 8.5]), np.array([4.5, 8.4, 8.5]), 3.0)
    kn2 = sd_capsule(p, np.array([-4.5, 8.0, 14.5]), np.array([4.0, 8.0, 14.5]), 2.7)

    # Doigt leve, legerement courbe et asymetrique
    s1 = sd_capsule(p, np.array([0.8, 0.0, 16.0]), np.array([0.1, 0.3, 34.0]), 8.8)
    s2 = sd_capsule(p, np.array([0.1, 0.3, 34.0]), np.array([-1.1, 0.7, 50.0]), 8.3)
    s3 = sd_capsule(p, np.array([-1.1, 0.7, 50.0]), np.array([-1.5, 0.9, 72.5]), 7.3)

    # Renflement "olive" a mi-hauteur
    olive = sd_ellipsoid(p, np.array([-0.5, 0.5, 41.0]), np.array([9.0, 8.4, 12.5]))

    hand = smin(smin(base, kn1, 2.0), kn2, 2.0)
    finger = smin(smin(smin(s1, s2, 4.0), s3, 4.0), olive, 5.0)
    return smin(hand, finger, 3.0)


# ---------------------------------------------------------------- surface nets

CORNERS = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1),
           (1, 1, 0), (1, 0, 1), (0, 1, 1), (1, 1, 1)]

EDGES = [((0, 0, 0), (1, 0, 0)), ((0, 1, 0), (1, 1, 0)),
         ((0, 0, 1), (1, 0, 1)), ((0, 1, 1), (1, 1, 1)),
         ((0, 0, 0), (0, 1, 0)), ((1, 0, 0), (1, 1, 0)),
         ((0, 0, 1), (0, 1, 1)), ((1, 0, 1), (1, 1, 1)),
         ((0, 0, 0), (0, 0, 1)), ((1, 0, 0), (1, 0, 1)),
         ((0, 1, 0), (0, 1, 1)), ((1, 1, 0), (1, 1, 1))]


def surface_nets(f, gx, gy, gz):
    nx, ny, nz = len(gx), len(gy), len(gz)
    X, Y, Z = nx - 1, ny - 1, nz - 1

    fc = [f[a:a + X, b:b + Y, c:c + Z] for (a, b, c) in CORNERS]
    coord = []
    for (a, b, c) in CORNERS:
        cx = gx[a:a + X][:, None, None]
        cy = gy[b:b + Y][None, :, None]
        cz = gz[c:c + Z][None, None, :]
        coord.append(np.broadcast_arrays(cx, cy, cz))

    vsum = np.zeros((X, Y, Z, 3), dtype=np.float64)
    vcnt = np.zeros((X, Y, Z), dtype=np.int32)

    for (o1, o2) in EDGES:
        f1, f2 = fc[CORNERS.index(o1)], fc[CORNERS.index(o2)]
        cross = (f1 < 0) != (f2 < 0)
        if not cross.any():
            continue
        t = np.where(cross, f1 / np.where(cross, f1 - f2, 1.0), 0.0)
        p1x, p1y, p1z = coord[CORNERS.index(o1)]
        p2x, p2y, p2z = coord[CORNERS.index(o2)]
        d = np.where(cross, 1.0, 0.0)
        vsum[..., 0] += np.where(cross, p1x + t * (p2x - p1x) * d, 0.0)
        vsum[..., 1] += np.where(cross, p1y + t * (p2y - p1y) * d, 0.0)
        vsum[..., 2] += np.where(cross, p1z + t * (p2z - p1z) * d, 0.0)
        vcnt += cross

    active = vcnt > 0
    verts = np.full((X, Y, Z, 3), np.nan)
    verts[active] = vsum[active] / vcnt[active][:, None]

    vid = -np.ones((X, Y, Z), dtype=np.int64)
    vid[active] = np.arange(active.sum())
    V = verts[active]

    quads = []
    for axis in range(3):
        sl_lo = [slice(None)] * 3
        sl_hi = [slice(None)] * 3
        sl_lo[axis], sl_hi[axis] = slice(0, -1), slice(1, None)
        cross = (f[tuple(sl_lo)] < 0) != (f[tuple(sl_hi)] < 0)
        idx = np.nonzero(cross)
        i, j, k = idx
        if axis == 0:
            cells = [(i, j, k), (i, j - 1, k), (i, j - 1, k - 1), (i, j, k - 1)]
        elif axis == 1:
            cells = [(i, j, k), (i - 1, j, k), (i - 1, j, k - 1), (i, j, k - 1)]
        else:
            cells = [(i, j, k), (i - 1, j, k), (i - 1, j - 1, k), (i, j - 1, k)]
        q = np.stack([vid[c] for c in cells], axis=1)
        assert (q >= 0).all(), "surface atteint le bord de la grille"
        quads.append(q)

    return V.astype(np.float64), np.concatenate(quads, axis=0)


# ---------------------------------------------------------------- post-process


def field_grad(p, h=0.2):
    g = np.zeros_like(p)
    for i in range(3):
        off = np.zeros(3)
        off[i] = h
        g[:, i] = (field(p + off) - field(p - off)) / (2 * h)
    return g


def project(V):
    for _ in range(3):
        g = field_grad(V)
        gn = np.maximum(np.sum(g * g, axis=1), 1e-9)
        V = V - (field(V) / gn)[:, None] * g
    return V


def smooth(V, Q, iters=4, lam=0.45):
    E = np.concatenate([Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]],
                        Q[:, [3, 0]], Q[:, [0, 2]]], axis=0)
    Eu = np.concatenate([E, E[:, ::-1]], axis=0)
    n = len(V)
    for _ in range(iters):
        S = np.zeros_like(V)
        np.add.at(S, Eu[:, 0], V[Eu[:, 1]])
        cnt = np.bincount(Eu[:, 0], minlength=n).astype(np.float64)
        avg = S / np.maximum(cnt, 1)[:, None]
        V = V + lam * (avg - V)
        V = project(V)
    return V


def quads_to_tris(V, Q):
    T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]], axis=0)
    n1 = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    g = field_grad(V[T].mean(axis=1))
    flip = np.sum(n1 * g, axis=1) < 0
    T[flip] = T[flip][:, [0, 2, 1]]
    return T


def check_watertight(T):
    n = T.max() + 1
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]], axis=0)
    Er = E[:, ::-1]
    key = lambda e: e[:, 0].astype(np.int64) * n + e[:, 1]
    return np.array_equal(np.sort(key(E)), np.sort(key(Er)))


def write_stl(path, V, T):
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    nl = np.linalg.norm(n, axis=1, keepdims=True)
    n = n / np.maximum(nl, 1e-12)
    rec = np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('attr', '<u2')])
    data = np.zeros(len(T), dtype=rec)
    data['n'] = n.astype(np.float32)
    data['v'] = V[T].astype(np.float32)
    with open(path, 'wb') as fh:
        fh.write(b'olive finger - humor 3d print - mm units'.ljust(80, b' '))
        fh.write(struct.pack('<I', len(T)))
        fh.write(data.tobytes())


# ---------------------------------------------------------------- main

def main():
    lo = np.array([-15.0, -14.0, -3.0])
    hi = np.array([15.0, 14.0, 83.0])
    gx = np.arange(lo[0], hi[0] + RES, RES)
    gy = np.arange(lo[1], hi[1] + RES, RES)
    gz = np.arange(lo[2], hi[2] + RES, RES)
    X, Y, Z = np.meshgrid(gx, gy, gz, indexing='ij')
    P = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)

    print('evaluation du champ...')
    f = field(P).reshape(len(gx), len(gy), len(gz)).astype(np.float64)

    print('surface nets...')
    V, Q = surface_nets(f, gx, gy, gz)
    print(f'  {len(V)} sommets, {len(Q)} quads')

    print('lissage + reprojection...')
    V = smooth(V, Q)

    T = quads_to_tris(V, Q)
    print(f'  {len(T)} triangles')

    assert check_watertight(T), 'maillage non etanche'
    print('etancheite : OK (chaque arete partagee par exactement 2 triangles, orientation coherente)')

    write_stl('/workspace/olive-finger.stl', V, T)

    lo_v, hi_v = V.min(axis=0), V.max(axis=0)
    dims = hi_v - lo_v
    tri = V[T]
    vol = np.abs(np.einsum('ij,ij->i', tri[:, 0],
                           np.cross(tri[:, 1], tri[:, 2]))).sum() / 6.0
    print(f'dimensions : {dims[0]:.1f} x {dims[1]:.1f} x {dims[2]:.1f} mm (l x p x h)')
    print(f'volume     : {vol / 1000:.1f} cm3  (~{vol / 1000 * 1.24:.0f} g de PLA)')
    print(f'z min      : {lo_v[2]:.3f} mm (fond plat)')
    print('STL : /workspace/olive-finger.stl')


if __name__ == '__main__':
    main()
