#!/usr/bin/env python3
"""Write city.json for the imaginary salmon creek: the page's look, its six stops, and the salmon (routes, leaps,
redds and nests drawn by salmon.js), all placed from layout.py.

  python3 pocket-nature/salmon/make_city.py
"""
import json, math, os

import layout as L

HERE = os.path.dirname(os.path.abspath(__file__))
r1 = lambda v: round(v, 1)
pts = lambda p: [[r1(x), r1(y)] for x, y in p]
def along(s0, s1, step=4):
    return [(x, y) for x, y, s in L.TRACK if s0 <= s <= s1][::step]
def at(s): x, y, _ = L.point_at(s); return x, y
def heading(s): return round(L.point_at(s)[2])

NPS_LRC = 'https://home.nps.gov/goga/learn/nature/lower-redwood-creek.htm'
NOAA = 'https://www.fisheries.noaa.gov/species/coho-salmon'
NPS_FRY = 'https://home.nps.gov/articles/000/sfanblog_the-fry-and-the-flow.htm'

STAGES = [
    ('bay', '1 · Into the bay', 'silver turns to red', 'Grown salmon gather in the bay and wait for winter rain to open the river mouth. Their silver sides turn red.'),
    ('river', '2 · Up the river', 'following the scent home', 'They swim upstream and leap the falls, and they stop eating on the way. The bear watches.'),
    ('eggs', '3 · Laying eggs', 'then feeding the forest', 'Females dig nests called redds in the gravel and lay their eggs; the parents die after spawning.'),
    ('hatch', '4 · Hatching', 'living off the yolk', 'The eggs hatch after six or seven weeks, and the alevins stay in the gravel living off their yolk sacs.'),
    ('sea', '5 · Off to sea', 'hiding under logs', 'Young salmon spend a year in the creek and lagoon, then lose their parr marks and head for the sea.'),
    ('ocean', '6 · Ocean life', 'krill makes them pink', 'They feed in the ocean for about a year and a half on small fish, then turn for home.'),
]

# ---- the salmon
mouth_top = (L.coast(L.ROW) - 12, L.ROW)
mouth_bottom = (L.coast(-L.ROW) - 12, -L.ROW)
ocean_c = L.STOPS['ocean']; bay_c = L.STOPS['bay']
sea_leg = [(ocean_c[0] + 10, ocean_c[1] + 30), (-176, -40), (-180, 20), (-176, 70), (bay_c[0] + 4, bay_c[1] - 4), mouth_top]
adult = sea_leg + along(0, L.S_EGGS - 14)
sea_len = sum(math.dist(a, b) for a, b in zip(sea_leg, sea_leg[1:]))
adult_len = sea_len + L.S_EGGS
smolt = along(L.S_HATCH + 45, L.LENGTH) + [mouth_bottom, (-150, -104), (ocean_c[0] - 20, ocean_c[1] - 6)]
ring = lambda cx, cy, rx, ry, k=10: [(cx + rx * math.cos(a / k * math.tau), cy + ry * math.sin(a / k * math.tau)) for a in range(k)]
lagoon_ring = ring(L.LAGOON[0], L.LAGOON[1], L.LAGOON[2] * .6, L.LAGOON[3] * .5)

ALL, WINTER, SPRING, DRY = 'cycle', 'winter', 'spring', 'dry'
salmon = {
    'minPixels': 11,
    'routes': [
        {'id': 'run', 'mode': 'run', 'path': pts(adult), 'count': 22, 'speed': 2.4, 'spread': 5, 'size': 1.3, 'gap': 50,
         'from': '#c9d3d8', 'to': '#d4473b', 'turn': [(sea_len - 70) / adult_len, (sea_len + 30) / adult_len], 'depth': .45, 'spots': True,
         'seasons': {ALL: 1, WINTER: 1, SPRING: .1, DRY: 0}},
        {'id': 'bay', 'mode': 'loop', 'path': pts(ring(bay_c[0] - 4, bay_c[1] + 4, 20, 12)), 'count': 7, 'speed': 1.2, 'spread': 6,
         'size': 1.3, 'from': '#c98a80', 'depth': .5, 'wander': 1.5, 'seasons': {ALL: 1, WINTER: 1, SPRING: .3, DRY: 0}},
        {'id': 'ocean', 'mode': 'loop', 'path': pts(ring(ocean_c[0] - 6, ocean_c[1] - 4, 36, 22)), 'count': 12, 'speed': 2.6,
         'spread': 12, 'size': 1.3, 'from': '#c6d1d8', 'back': '#2f5d73', 'spots': True, 'depth': .8, 'wander': 2.5, 'seasons': {'*': 1}},
        {'id': 'krill', 'mode': 'loop', 'path': pts(ring(ocean_c[0] + 18, ocean_c[1] + 12, 16, 9, 8)), 'count': 34, 'speed': 1.6,
         'spread': 8, 'size': .3, 'from': '#f08a74', 'depth': .4, 'wander': 1, 'beat': 9, 'krill': True,
         'seasons': {'*': 1}},
        {'id': 'smolts', 'mode': 'run', 'path': pts(smolt), 'count': 26, 'speed': 1.7, 'spread': 4, 'size': .6, 'gap': 30,
         'from': '#c8c09c', 'to': '#d9e1e4', 'turn': [.6, .85], 'parr': True, 'minScale': .6, 'beat': 10,
         'seasons': {ALL: 1, SPRING: 1, WINTER: .2, DRY: 0}},
        {'id': 'lagoon', 'mode': 'loop', 'path': pts(lagoon_ring), 'count': 12, 'speed': .8, 'spread': 10, 'size': .45,
         'from': '#bdb48f', 'parr': True, 'minScale': .55, 'beat': 9, 'wander': 2, 'seasons': {ALL: 1, DRY: 1, SPRING: .6, WINTER: .5}},
    ],
    'leaps': [dict(x=r1(at(L.FALLS_S + dx)[0]), y=r1(at(L.FALLS_S + dx)[1] + dy), a=0, every=4 + k * 1.3, h=2.2, reach=7, size=1.3,
                   seasons={ALL: 1, WINTER: 1, SPRING: 0, DRY: 0})
              for k, (dx, dy) in enumerate(((0, -3), (0, 2.5), (0, 0)))] + [
        # the little falls where the top river drops into the bay: the run jumps it on the way in
        dict(x=r1(L.coast(L.ROW) + 1), y=r1(L.ROW + dy), a=0, every=3.5 + k, h=1.6, reach=7, size=1.3, seasons={ALL: 1, WINTER: 1, SPRING: 0, DRY: 0})
        for k, dy in enumerate((-3, 3))],
    'redds': [dict(x=r1(at(s)[0]), y=r1(at(s)[1] + dy), a=heading(s), seasons={ALL: 1, WINTER: 1, SPRING: 0, DRY: 0})
              for s, dy in ((L.S_EGGS - 16, 3), (L.S_EGGS + 2, -3.5), (L.S_EGGS + 20, 2))],
    'nests': [dict(x=r1(at(s)[0]), y=r1(at(s)[1] + dy), r=4, eggs=14, alevins=5, fry=8, fryReach=11,
                   eggSeasons={ALL: 1, WINTER: 1, SPRING: 0, DRY: 0}, alevinSeasons={ALL: 1, WINTER: .6, SPRING: .5, DRY: 0},
                   frySeasons={ALL: 1, SPRING: 1, DRY: .6, WINTER: 0})
              for s, dy in ((L.S_HATCH - 10, 3), (L.S_HATCH + 8, -3))],
    # a bear on the bank by the falls, and markers at the stops: buoys on the water, signposts on land
    'bears': [{'x': r1(at(L.FALLS_S)[0] + 6), 'y': r1(L.ROW + 15), 'face': -90, 'seasons': {ALL: 1, WINTER: 1, SPRING: 0, DRY: 0}}],
    'markers': [
        {'n': 1, 'kind': 'buoy', 'x': r1(bay_c[0] - 4), 'y': r1(bay_c[1] + 22)},
        {'n': 2, 'kind': 'sign', 'x': r1(at(L.FALLS_S)[0] - 30), 'y': r1(L.ROW + 16)},
        {'n': 3, 'kind': 'sign', 'x': r1(at(L.S_EGGS)[0] - 12), 'y': r1(L.ROW + 19)},
        {'n': 4, 'kind': 'sign', 'x': r1(at(L.S_HATCH)[0] - 26), 'y': r1(-L.ROW - 19)},
        {'n': 5, 'kind': 'sign', 'x': r1(L.LAGOON[0] + 10), 'y': r1(-L.ROW - L.LAGOON[3] - 8)},
        {'n': 6, 'kind': 'buoy', 'x': r1(ocean_c[0] + 8), 'y': r1(ocean_c[1] - 30)},
    ],
    # hunters: a bald eagle over the river and gulls over the bay and the sea, each diving now and then at a target on
    # the water (where the salmon swim), and a heron wading at the lagoon
    'birds': [
        {'kind': 'eagle', 'x': 20, 'y': L.ROW + 6, 'r': 42, 'alt': 30, 'speed': 9, 'every': 11, 'chance': .75, 'flap': 3,
         'targets': [[r1(x), r1(y)] for x, y in along(30, 230, 25)]},
        {'kind': 'gull', 'x': bay_c[0], 'y': bay_c[1], 'r': 28, 'alt': 16, 'speed': 10, 'every': 8, 'chance': .6, 'flap': 6,
         'targets': pts(ring(bay_c[0] - 4, bay_c[1] + 4, 20, 12, 6))},
        {'kind': 'gull', 'x': ocean_c[0] + 10, 'y': ocean_c[1], 'r': 40, 'alt': 20, 'speed': 11, 'every': 9, 'chance': .6, 'flap': 6,
         'targets': pts(ring(ocean_c[0] - 6, ocean_c[1] - 4, 36, 22, 6))},
        {'kind': 'gull', 'x': -170, 'y': 0, 'r': 55, 'alt': 26, 'speed': 12, 'every': 13, 'chance': .5, 'flap': 6,
         'targets': pts([(-178, -40), (-180, 20), (-176, 70)])},
    ],
    'herons': [{'x': r1(L.LAGOON[0] - 30), 'y': r1(L.LAGOON[1] + 15), 'face': -1, 'every': 8}],
    'logs': [{'x': r1(L.LAGOON[0] - 22), 'y': r1(L.LAGOON[1] + 10), 'a': 20, 'len': 14}, {'x': r1(L.LAGOON[0] + 25), 'y': r1(L.LAGOON[1] - 8), 'a': -35, 'len': 10}],
}

def cam(stop, zoom, yaw=-80, pitch=50, dz=0):
    x, y = L.STOPS[stop]
    return {'x': round(x), 'y': round(y), 'z': round(L.level(L.S_EGGS) if stop == 'eggs' else L.level(L.S_HATCH) if stop == 'hatch' else 6 if stop == 'river' else 1) + dz,
            'yaw': yaw, 'pitch': pitch, 'zoom': zoom}

city = {
    'name': 'Salmon Creek',
    'title': 'Salmon Creek · the salmon life cycle',
    'region': 'An imaginary Pacific creek',
    'place': 'Six stops, round and round',
    'timezone': 'America/Los_Angeles',
    'seasonLabel': 'Time of year',
    'palette': {
        'water': '#3aa6b0', 'shallow': '#a6e0d2', 'deep': '#1d6f8c', 'foam': '#f3fbf7', 'waterInk': '#2a6a74',
        'fallsBody': '#d6efea', 'fallsWhite': '#ffffff', 'churn': '#eef6f3',
        'scrub': '#8fb35c', 'grass': '#b4d26f', 'wood': '#4f8f4a', 'path': '#f1e2bd', 'road': '#d6c9ad',
        'shadow': '#4e5a72', 'light': '#fff3d2', 'snow': '#ffffff',
    },
    'terrain': {
        'ground': ['#a3c766', '#b6d273', '#c9da84', '#ddd9a0'],
        'rock': ['#8e8678', '#aaa08c', '#c4b9a2', '#dbd1ba'],
        'facet': 0, 'bedAlpha': 0.0, 'crackAlpha': 0.0, 'stipple': 0.3, 'deepAt': 4, 'castShade': 0.55,
        'shoreSlope': 0.25, 'shoreReach': 6, 'pathWidth': 1.6, 'reflect': 0.5, 'calmStreaks': True,
        'riparian': {'colour': '#7fae55', 'reach': 12, 'mix': 0.5},
        'treeColours': ['#3f8a4c', '#4f9a4e', '#68a94f', '#3b7f58', '#86b552', '#57a05a'],
        'fallsAt': 0.5, 'fallsDrop': 2.5, 'foamReach': 10, 'mistSpacing': 6,
    },
    'plants': {
        'shrub': {'h': 1.4, 'r': 1.3, 'cols': ['#79a84f', '#6b9c49', '#8fbb5c']},
        'conifer': {'cols': ['#2f6f4f', '#367a52', '#2b6447']},
    },
    'labels': {
        'kinds': [], 'named': True, 'hide': [],
        'extra': [{'x': round(L.STOPS[i][0]), 'y': round(L.STOPS[i][1] + (26 if L.STOPS[i][1] > 0 else -30)), 'name': label, 'kind': 'place'}
                  for i, label, _, _ in STAGES] + [{'x': -215, 'y': 210, 'name': 'Pacific Ocean', 'kind': 'place'}],
    },
    'salmon': salmon,
    'cameras': {
        'iso': {'x': 10, 'y': 0, 'z': 6, 'yaw': -80, 'pitch': 38, 'zoom': .47},
        'rimReveal': {'x': 0, 'y': 0, 'z': 6, 'yaw': -68, 'pitch': 46, 'zoom': .46},
        'bird': {'x': 0, 'y': 0, 'z': 6, 'yaw': -90, 'pitch': 72, 'zoom': .38},
    },
    'views': [{'id': i, 'label': label, 'camera': cam(i, {'bay': 1.3, 'river': 1.6, 'eggs': 2.0, 'hatch': 2.4, 'sea': 1.5, 'ocean': 1.3}[i])}
              for i, label, _, _ in STAGES],
    'legend': [
        {'name': 'The falls', 'source': 'Imaginary', 'icon': 'water', 'camera': cam('river', 3)},
        {'name': 'Spawning gravel', 'source': 'Imaginary', 'icon': 'landmark', 'camera': cam('eggs', 3.5)},
        {'name': 'The lagoon', 'source': 'Imaginary', 'icon': 'water', 'camera': cam('sea', 2.2)},
        {'name': 'Salmon Lookout', 'source': 'Imaginary', 'icon': 'trees', 'camera': {'x': 30, 'y': 6, 'z': 30, 'yaw': -80, 'pitch': 36, 'zoom': 1.6}},
    ],
    'notes': [
        {'title': 'Six stops, round and round',
         'text': ' '.join(f'{label}: {story}' for _, label, _, story in STAGES),
         'links': [{'label': 'NOAA Fisheries: coho salmon', 'url': NOAA}, {'label': 'NPS: Lower Redwood Creek', 'url': NPS_LRC}]},
        {'title': 'What is made up',
         'text': 'Salmon Creek is an imaginary place, laid out like the board on the Salmon tab: one square with the six stops spread evenly round it. '
                 'The ground, water, plants, bear, birds, buoys and signs are illustrative, and the salmon are drawn larger than life so they show from afar. '
                 'All six stages are shown at once on "Whole life cycle"; the other settings show what a real coho creek holds at that time of year.',
         'links': [{'label': 'NPS: the fry and the flow', 'url': NPS_FRY}]},
    ],
    'credits': [{'label': 'Salmon facts: NOAA Fisheries and the National Park Service', 'url': NOAA}],
    'maxZoom': 30,
    'defaultSeason': ALL,
    'seasons': [
        {'id': ALL, 'label': 'Whole life cycle', 'icon': 'summer', 'warm': .2,
         'note': {'text': 'Coho spend about a year and a half feeding in the ocean before returning to spawn.', 'source': 'NOAA Fisheries', 'url': NOAA}},
        {'id': WINTER, 'label': 'Winter run (Dec–Feb)', 'icon': 'winter', 'wet': True, 'wx': 'rain', 'cool': .45, 'flow': 1.6, 'crowd': .3,
         'water': '#5b9a93',
         'clouds': {'count': 6, 'size': 120, 'width': .5, 'height': 90, 'speed': 6, 'wind': [1, .4], 'colour': '#f1f3f6', 'shade': '#a2aabb', 'dark': .4},
         'note': {'text': 'In Redwood Creek, floods from winter rains breach the sandbar at the mouth, and the salmon start upstream.', 'source': 'National Park Service', 'url': NPS_LRC}},
        {'id': SPRING, 'label': 'Spring (Mar–May)', 'icon': 'spring', 'blossoms': True, 'warm': .3, 'crowd': .8,
         'note': {'text': 'Coho fry were found emerging from the gravel of Redwood Creek on March 12, 2025.', 'source': 'National Park Service', 'url': NPS_FRY}},
        {'id': DRY, 'label': 'Dry season (Jun–Nov)', 'icon': 'autumn', 'warm': .7, 'crowd': 1, 'water': '#4f9c94', 'flow': .6,
         'bushColours': [['#9a8f52', '#b3a660', '#cdbd76'], ['#7f8a50', '#9da462', '#bcbf7a']],
         'note': {'text': 'In summer, young coho need deep, cool, well-aerated pools in the creek.', 'source': 'National Park Service', 'url': NPS_LRC}},
    ],
    'months': [WINTER, WINTER, SPRING, SPRING, SPRING, DRY, DRY, DRY, DRY, DRY, DRY, WINTER],
}
json.dump(city, open(os.path.join(HERE, 'city.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('wrote city.json')
