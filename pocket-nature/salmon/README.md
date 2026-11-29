# Salmon Creek (the Salmon 3D tab)

An imaginary creek drawn with the Pocket Nature engine from the `pocket-city` skill, laid out like the Salmon tab's
board: six stops spread evenly over one square, with salmon swimming through them in order.

```
1 Into the bay    2 Up the river    3 Laying eggs
6 Ocean life      5 Off to sea      4 Hatching
```

The built page is `public/salmon-3d.html`; `src/salmon/SalmonNature.tsx` embeds it in an iframe.

## Files

- `layout.py`: where everything is: the stops, the waterway's centreline, its water levels (the falls, the cascade and
  the little waterfalls onto the sea) and widths, the coastline.
- `make_scene.py`: writes `work/scene.json` (the height grid, water, land cover, trails and trees) in the format the
  engine reads. Needs numpy, scipy, Pillow and shapely.
- `make_city.py`: writes `city.json` (colours, seasons with sourced notes, cameras for each stop, labels, and the
  salmon config).
- `salmon.js`: the salmon add-on: swimming routes, leaps, spawning pairs, eggs, alevins and fry, the bear, krill, the hunting birds (eagle, gulls, heron; off until the Birds icon turns them on), the logs,
  and the numbered buoys and signposts.
- `chrome.html`: the page chrome: no header or footer; time of year, map legend and field notes open as popovers from
  floating icons at the top left.
- `navigation.js`: drag or one finger pans; right-drag, Shift-drag or two fingers turn about the view centre. Pressing on
  an animal picks it up: a salmon dropped on land is gone, one dropped in water swims back; birds, the bear and the
  heron return to their places.
- `build.py`: runs the skill's Pocket Nature build, then joins `salmon.js` to the engine, swaps in `navigation.js`, and removes the real-place
  text (coordinates, map credits).

## Rebuild

```bash
python3 pocket-nature/salmon/make_scene.py
```

```bash
python3 pocket-nature/salmon/make_city.py
```

```bash
python3 pocket-nature/salmon/build.py
```

`build.py` expects the skill at `~/.claude/skills/pocket-city` (pass `--skill` otherwise).
