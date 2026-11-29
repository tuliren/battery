"""The imaginary salmon creek: one square, six stops laid out like the Salmon tab's board.

    1 Into the bay    2 Up the river    3 Laying eggs
    6 Ocean life      5 Off to sea      4 Hatching

The sea runs down the west side of the square (stops 1 and 6). A stadium-shaped waterway joins the rest: the top
river climbs east from the bay to the spawning gravel, a mountain stream bends round the east end, and the bottom river
runs back west through the lagoon to the sea. Plot metres: x east, y north, the centre of the square at 0, 0.
"""
import math

SIZE = 520.0
HALF = SIZE / 2
GRID = 240

COLUMNS = (-165.0, 0.0, 150.0)
ROW = 100.0                                      # the rivers run along y = +ROW and y = -ROW
MOUTH_X = -100.0                                 # where both rivers meet the sea
BEND = (150.0, 0.0)                              # centre of the east bend; its radius is ROW

STOPS = {
    'bay': (COLUMNS[0], ROW + 8),
    'river': (COLUMNS[1], ROW),
    'eggs': (COLUMNS[2], ROW),
    'hatch': (COLUMNS[2], -ROW),
    'sea': (COLUMNS[1], -ROW),
    'ocean': (COLUMNS[0], -ROW - 10),
}
LAGOON = (COLUMNS[1], -ROW, 46.0, 24.0)          # centre x, y and half-axes of the lagoon at stop 5
MOUTH_LEVEL = 4.0                                # both rivers end in a little waterfall onto the sea
FALLS_S = 100.0                                  # the falls at stop 2, metres along the waterway from the top mouth
CASCADE_S = 640.0                                # a small cascade on the bottom river


def track(step=1.0):
    """the waterway's centreline from the top mouth, east along the top, round the bend, west along the bottom:
    [(x, y, s)] with s the distance along it"""
    pts = []
    top = BEND[0] - MOUTH_X
    n = int(top / step)
    for i in range(n + 1): pts.append((MOUTH_X + i * step, ROW))
    arc = math.pi * ROW; m = int(arc / step)
    for i in range(1, m + 1):
        a = math.pi / 2 - math.pi * i / m
        pts.append((BEND[0] + ROW * math.cos(a), BEND[1] + ROW * math.sin(a)))
    for i in range(1, n + 1): pts.append((BEND[0] - i * step, -ROW))
    out, s = [], 0.0
    for i, (x, y) in enumerate(pts):
        if i: s += math.dist(pts[i - 1], (x, y))
        out.append((x, y, s))
    return out


LENGTH = 2 * (BEND[0] - MOUTH_X) + math.pi * ROW
APEX = LENGTH / 2
S_EGGS = BEND[0] - MOUTH_X                       # stop 3: the top river's head, where the bend begins
S_HATCH = LENGTH - S_EGGS                        # stop 4
S_LAGOON = LENGTH - (LAGOON[0] - MOUTH_X)        # stop 5


def level(s):
    """the water's surface (metres above the sea) at a distance s along the waterway"""
    def ramp(a, b, za, zb, x): return za + (zb - za) * min(1, max(0, (x - a) / (b - a)))
    if s <= FALLS_S: return ramp(0, FALLS_S, MOUTH_LEVEL, 6.0, s)
    if s <= S_EGGS: return ramp(FALLS_S, S_EGGS, 11.0, 13.0, s)
    if s <= APEX: return ramp(S_EGGS, APEX, 13.0, 16.0, s)
    if s <= S_HATCH: return ramp(APEX, S_HATCH, 16.0, 13.0, s)
    if s <= CASCADE_S: return ramp(S_HATCH, CASCADE_S, 13.0, 11.0, s)
    if s <= S_LAGOON - LAGOON[2]: return ramp(CASCADE_S, S_LAGOON - LAGOON[2], 6.5, MOUTH_LEVEL + .2, s)
    if s <= S_LAGOON + LAGOON[2]: return MOUTH_LEVEL + .2
    return ramp(S_LAGOON + LAGOON[2], LENGTH, MOUTH_LEVEL + .2, MOUTH_LEVEL, s)


def half_width(s):
    """half the waterway's width: wide at the gravel beds, narrower round the bend"""
    if abs(s - S_EGGS) < 30 or abs(s - S_HATCH) < 30: return 9.0
    if S_EGGS < s < S_HATCH: return 6.0
    return 7.0


def coast(y):
    """x of the shoreline at a given y: a cove for the bay at the top, open water below"""
    cove = 28 * math.exp(-((y - 108) / 48) ** 2)
    return MOUTH_X + 6 * math.sin(y / 31) - cove + (30 if y > 175 else 0) * min(1, (y - 175) / 30)


def point_at(s):
    """(x, y, heading in degrees downstream-to-upstream along the waterway's direction of travel) at s"""
    pts = TRACK
    i = min(len(pts) - 2, max(0, int(s)))
    (x0, y0, _), (x1, y1, _) = pts[i], pts[i + 1]
    return x0, y0, math.degrees(math.atan2(y1 - y0, x1 - x0))


TRACK = track()
