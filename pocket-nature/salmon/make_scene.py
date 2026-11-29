#!/usr/bin/env python3
"""Make work/scene.json for the imaginary salmon creek (see layout.py), in the format the Pocket Nature terrain engine
reads (the same as the skill's terrain.py writes from real data): a height grid, land cover, water, trails and trees.

  python3 pocket-nature/salmon/make_scene.py      (needs numpy, scipy, Pillow and shapely)
"""
import base64, json, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.prepared import prep

import layout as L

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'work', 'scene.json')
SUN = [-.47, -.63, .91]


def main():
    half, n = L.HALF, L.GRID
    d = L.SIZE / (n - 1); pad = 8; NN = n + 2 * pad
    idx = np.arange(-pad, n + pad) * d - half
    X, Y = np.meshgrid(idx, idx)                                   # row j is y = idx[j], column i is x = idx[i]

    # ---- the waterway: distance to its centreline, and how far along it the nearest point is
    T = np.array(L.TRACK)
    tree = cKDTree(T[:, :2]); dist, k = tree.query(np.c_[X.ravel(), Y.ravel()])
    dist = dist.reshape(X.shape); S = T[k, 2].reshape(X.shape)
    lev = np.vectorize(L.level)(S); hw = np.vectorize(L.half_width)(S)
    coast = np.vectorize(L.coast)(Y)
    past_mouth = X < L.MOUTH_X                                      # west of the river mouths the track is only a guide

    # ---- shapes: the sea, the waterway, the lagoon
    SQ = box(-half, -half, half, half)
    big = box(idx[0], idx[0], idx[-1], idx[-1])
    ys = np.linspace(idx[0], idx[-1], 200)
    sea = Polygon([(idx[0] - 5, idx[0] - 5)] + [(L.coast(y), y) for y in ys] + [(idx[0] - 5, idx[-1] + 5)]).buffer(0)
    islet = Point(-218, -8).buffer(13, 12)
    sea = sea.difference(islet)
    pieces = []
    for (x0, y0, s0), (x1, y1, s1) in zip(L.TRACK[::3], L.TRACK[3::3]):
        pieces.append(LineString([(x0, y0), (x1, y1)]).buffer(L.half_width((s0 + s1) / 2), cap_style=1))
    river = unary_union(pieces)
    lx, ly, ax, ay = L.LAGOON
    lagoon = Polygon([(lx + ax * math.cos(t), ly + ay * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 64)[:-1]])
    # the mouths widen into the sea a little
    mouths = unary_union([LineString([(L.MOUTH_X + 4, y), (L.coast(y) - 10, y)]).buffer(r) for y, r in ((L.ROW, 9), (-L.ROW, 9))])
    water_u = unary_union([sea, river, lagoon, mouths]).buffer(0)

    def raster(shapes):
        im = Image.new('L', (NN, NN), 0); dr = ImageDraw.Draw(im)
        tp = lambda c: [((x - idx[0]) / d, (y - idx[0]) / d) for x, y in c]
        for g, v in shapes:
            for pg in getattr(g, 'geoms', [g]):
                if pg.is_empty or pg.geom_type != 'Polygon': continue
                dr.polygon(tp(pg.exterior.coords), fill=v)
                for h in pg.interiors: dr.polygon(tp(h.coords), fill=0)
        return np.asarray(im)

    sea_m = raster([(sea.intersection(big), 1)]) > 0
    lag_m = raster([(lagoon, 1)]) > 0
    wm_full = raster([(water_u.intersection(big), 1)]) > 0

    # ---- the land: banks rising from the water, a wooded hill in the middle, hills round the outside, a coastal slope
    e = np.maximum(0, dist - hw)
    bank = 1.8 + 4.2 * (1 - np.exp(-e / 7)) + .07 * e
    inside = (np.abs(Y) < L.ROW) & (X > L.MOUTH_X) & ((X < L.BEND[0]) | (np.hypot(X - L.BEND[0], Y) < L.ROW))
    hill = 40 * np.exp(-(((X - 40) / 95) ** 2 + (Y / 46) ** 2))
    outer = np.where(inside, 0, 1) * (26 * np.clip((np.abs(Y) - L.ROW - 25) / 110, 0, 1) ** 1.3 +
                                       30 * np.clip((X - 235) / 60, 0, 1) ** 1.2)
    lumps = (2.2 * np.sin(X / 23 + 1.3) * np.cos(Y / 29 - .4) + 1.4 * np.sin(X / 11 - Y / 17)) * np.clip(e / 25, 0, 1)
    # the land ends at low cliffs over the sea, about as high as the river mouths plus a few metres
    # far from the water the ground follows a blurred river profile, so the falls and the two rows' levels do not
    # leave straight steps running across the hills
    base = np.where(past_mouth, 0, lev); blur = ndimage.gaussian_filter(base, 12)
    near = np.exp(-e / 6)
    Z = near * base + (1 - near) * blur + bank + hill + outer + lumps
    Z = np.maximum(Z, L.MOUTH_LEVEL + 3.2 + 1.2 * np.sin(Y / 17) * np.clip((X - coast) / 20, 0, 1))
    islet_m = raster([(islet, 1)]) > 0
    Z = np.where(islet_m, 4 + 8 * np.clip(1 - np.hypot(X + 218, Y + 8) / 13, 0, 1) ** .6, Z)
    Z = ndimage.gaussian_filter(Z, .8)
    # water lies at its level: the sea at 0, the lagoon flat, the waterway at its profile (falls and cascade included)
    Z = np.where(wm_full, np.where(sea_m, 0.0, np.where(lag_m, L.level(L.S_LAGOON), lev)), np.maximum(Z, L.MOUTH_LEVEL + 1.5))
    Z[wm_full & past_mouth & ~sea_m] = L.MOUTH_LEVEL                # the mouths run level to the cliff edge, then fall to the sea
    cut = lambda A: A[pad:pad + n, pad:pad + n]
    inner = cut(Z); lo, hi = float(inner.min()), float(inner.max())

    # ---- cast shade
    sx, sy, sz = SUN; hl = math.hypot(sx, sy); ux, uy, tan = sx / hl, sy / hl, sz / hl
    JJ, II = np.meshgrid(np.arange(NN), np.arange(NN), indexing='ij'); dark = np.zeros((NN, NN), bool)
    for dd in np.arange(d * 1.2, (hi - lo) / tan + d, d * 1.1):
        zs = ndimage.map_coordinates(Z, [JJ + uy * dd / d, II + ux * dd / d], order=1, mode='nearest')
        dark |= zs > Z + dd * tan + .6 + dd * .03
    shadow = np.clip(ndimage.gaussian_filter(dark.astype(float), .9) * 255, 0, 255).astype(np.uint8)

    # ---- land cover: woods on the hills, a beach, gravel beds at the spawning and hatching stops, meadow elsewhere
    CLASSES = ['', 'wood', 'scrub', 'grass', 'scree', 'rock', 'sand', 'wetland', 'glacier']
    beach = Polygon([(L.coast(y) - 2, y) for y in ys] + [(L.coast(y) + 16 + 6 * math.sin(y / 13), y) for y in ys[::-1]]).buffer(0)
    hill_wood = Polygon([(40 + 120 * math.cos(t), 62 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 48)[:-1]])
    clearing = Point(30, 6).buffer(16)
    north_wood = Polygon([(-60, 150), (20, 140), (120, 152), (200, 135), (262, 140), (262, 262), (-60, 262)])
    south_wood = Polygon([(-40, -150), (60, -140), (150, -150), (230, -135), (262, -140), (262, -262), (-40, -262)])
    east_wood = Polygon([(244, -110), (262, -110), (262, 110), (244, 110), (236, 0)])
    wood = unary_union([hill_wood.difference(clearing), north_wood, south_wood, east_wood]).difference(water_u.buffer(5))
    scrub = unary_union([Point(-60, 170).buffer(30), Point(-55, -185).buffer(28), Point(205, 175).buffer(22)]).difference(water_u)
    gravel = unary_union([Point(*L.STOPS['eggs']).buffer(15), Point(*L.STOPS['hatch']).buffer(15)]).difference(river.buffer(-3.5))
    grass = big.difference(water_u)
    areas = {'grass': grass, 'scrub': scrub, 'wood': wood, 'sand': gravel}
    cov = raster([(areas[c].intersection(big), i) for i, c in enumerate(CLASSES) if c in areas])

    # ---- water on the grid (as terrain.py)
    water_c = water_u.intersection(SQ).buffer(0)
    wm = cut(wm_full)
    wd = np.clip(ndimage.distance_transform_edt(wm) * 8, 0, 255).astype(np.uint8)
    ld = np.clip(ndimage.distance_transform_edt(~wm) * 4, 0, 255).astype(np.uint8)
    wfrac = np.zeros((n - 1, n - 1), np.uint8); shore_pieces = []
    allin = wm[:-1, :-1] & wm[:-1, 1:] & wm[1:, :-1] & wm[1:, 1:]; anyin = wm[:-1, :-1] | wm[:-1, 1:] | wm[1:, :-1] | wm[1:, 1:]
    wfrac[allin] = 255; pw = prep(water_c)
    for j, i in zip(*np.nonzero(ndimage.binary_dilation(anyin) & ~ndimage.binary_erosion(allin))):
        x0, y0 = -half + i * d, -half + j * d; bx = box(x0, y0, x0 + d, y0 + d)
        if not pw.intersects(bx): wfrac[j, i] = 0; continue
        if pw.contains(bx): wfrac[j, i] = 255; continue
        g = water_c.intersection(bx); fr = g.area / (d * d)
        if fr < .03: wfrac[j, i] = 0; continue
        if fr > .97: wfrac[j, i] = 255; continue
        wfrac[j, i] = max(1, min(254, int(fr * 255)))
        for pg in getattr(g, 'geoms', [g]):
            if pg.geom_type == 'Polygon' and pg.area >= d * d * .01:
                shore_pieces.append([int(j * (n - 1) + i), [round(v, 1) for p in pg.exterior.coords[:-1] for v in p]])

    # ---- lines: the waterway's flow (downhill from the bend's top to each mouth), a few trails
    top = [p for p in L.TRACK if p[2] <= L.APEX][::-4]               # from the apex west to the top mouth
    bottom = [p for p in L.TRACK if p[2] >= L.APEX][::4]             # from the apex west to the bottom mouth
    flow = [[[round(x, 1), round(y, 1)] for x, y, _ in top], [[round(x, 1), round(y, 1)] for x, y, _ in bottom]]
    trails = [
        [(-88, 128), (-40, 122), (0, 118), (60, 121), (120, 120), (170, 124)],        # along the top river's north bank
        [(-86, -125), (-30, -130), (40, -132), (110, -124), (170, -124)],             # along the bottom river
        [(-82, 0), (-40, 10), (0, 8), (30, 6)],                                       # up the middle hill to the lookout
        [(-110, 160), (-112, 60), (-108, -40), (-110, -160)],                         # the beach path
    ]
    path = []
    for t in trails:
        g = LineString(t).difference(water_u.buffer(2))
        for part in getattr(g, 'geoms', [g]):
            if part.length > d: path.append([[round(x, 1), round(y, 1)] for x, y in part.coords])
    drape = {'flow': flow, 'path': path}

    # ---- trees in the woods (a few conifers on the outer hills), bushes on the banks come from the engine itself
    rng = np.random.default_rng(7); trees = []
    pwood = prep(wood.intersection(SQ)); conif = prep(unary_union([north_wood, south_wood, east_wood]))
    sp = 10.0                                                      # fewer, larger trees: plants are most of the drawing time
    for yy in np.arange(-half + sp / 2, half, sp):
        for xx in np.arange(-half + sp / 2, half, sp):
            x, y = xx + rng.uniform(-.42, .42) * sp, yy + rng.uniform(-.42, .42) * sp
            if pwood.contains(Point(x, y)):
                kind = 'conifer' if conif.contains(Point(x, y)) and rng.random() < .55 else 'wood'
                trees.append([round(x, 1), round(y, 1), kind, round(float(rng.uniform(1.15, 1.6)), 2)])
    # lone trees and shrubs on the meadow
    for _ in range(90):
        x, y = rng.uniform(-90, 255), rng.uniform(-255, 255)
        p = Point(x, y)
        if water_u.buffer(4).contains(p) or wood.contains(p) or any(LineString(t).distance(p) < 3 for t in trails): continue
        trees.append([round(x, 1), round(y, 1), 'shrub' if rng.random() < .7 else 'wood', round(float(rng.uniform(.6, 1.2)), 2)])

    points = [{'x': 30.0, 'y': 6.0, 'kind': 'viewpoint', 'name': 'Salmon Lookout', 'ele': '', 'id': 1},
              {'x': -112.0, 'y': 40.0, 'kind': 'viewpoint', 'name': 'Beach overlook', 'ele': '', 'id': 2}]

    b64 = lambda A: base64.b64encode(np.ascontiguousarray(A).tobytes()).decode()
    scene = {'meta': {'lat': 37.86, 'lon': -122.58, 'rotation': 0, 'size': L.SIZE, 'half': half, 'north': [0, 1, 0],
                      'low': round(lo, 1), 'high': round(hi, 1), 'grid': n, 'cell': round(d, 3), 'sun': SUN, 'classes': CLASSES,
                      'dem': {'source': 'an imaginary landscape made for this page', 'px': round(d, 2)}, 'sea': True, 'smooth': .8,
                      'added': ['imaginary'], 'shaped': [], 'osm_base': '', 'scatter': {}},
             'corners': [[half, -half], [half, half], [-half, half], [-half, -half]],
             'height': b64(np.round((inner - lo) * 10).astype('<u2')),
             'shadow': b64(cut(shadow)), 'cover': b64(cut(cov).astype(np.uint8)), 'wd': b64(wd), 'ld': b64(ld), 'wfrac': b64(wfrac),
             'shore': shore_pieces, 'lines': drape, 'trees': trees, 'points': points, 'buildings': []}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(scene, open(OUT, 'w'), separators=(',', ':'))
    print(f'elevation {lo:.1f}-{hi:.1f} m; water {wm.mean() * 100:.1f}%; {len(shore_pieces)} shoreline pieces; {len(trees)} plants; '
          f'saved {os.path.relpath(OUT)} ({os.path.getsize(OUT) // 1024} KB)')


if __name__ == '__main__':
    main()
