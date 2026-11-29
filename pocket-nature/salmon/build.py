#!/usr/bin/env python3
"""Build the Redwood Creek salmon page: the Pocket Nature build, then the salmon add-on (salmon.js) joined to the
terrain engine and called from its visitor pass.

  python3 pocket-nature/salmon/build.py [--skill ~/.claude/skills/pocket-city] [--out public/salmon-3d.html]
"""
import argparse, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--skill', default=os.path.expanduser('~/.claude/skills/pocket-city'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'public', 'salmon-3d.html'))
    a = ap.parse_args()
    subprocess.run([sys.executable, os.path.join(a.skill, 'scripts', 'nature', 'build.py'),
                    '--scene', os.path.join(HERE, 'work', 'scene.json'),
                    '--city', os.path.join(HERE, 'city.json'), '--out', a.out], check=True)
    html = open(a.out, encoding='utf-8').read()
    hook = 'for(const B of V.boats){'
    assert html.count(hook) == 1, 'the boat loop in nature.js changed: update the salmon hook'
    html = html.replace(hook, 'drawSalmonRun(ctx,P2,t,hidden);' + hook)
    start = html.index('<script type="text/plain" id="nature">')
    end = html.index('\n</script>', start)
    addon = open(os.path.join(HERE, 'salmon.js'), encoding='utf-8').read().replace('</script', '<\\/script')
    html = html[:end] + '\n' + addon + html[end:]
    # an imaginary place: no coordinates, no map or elevation data to credit
    def swap(old, new, count=1):
        nonlocal html
        assert html.count(old) == count, (html.count(old), old[:60]); html = html.replace(old, new)
    import re
    html, k = re.subn(r'(<div class="coords"><svg.*?</svg>) [0-9.]+° [NS] &nbsp; [0-9.]+° [EW]</div>', r'\1 An imaginary place</div>', html, count=1)
    assert k == 1, 'the coordinates line changed'
    i = html.index("  '<dt>Elevation and map data</dt><dd>"); j = html.index("</dd>'+", i) + len("</dd>'+")
    html = html[:i] + ("  '<dt>The land</dt><dd>Salmon Creek is imaginary: the ground, water, woods, trails, animals and stop markers "
                       "were made for this page and laid out like the board on the Salmon tab. The salmon are drawn larger than life.</dd>'+") + html[j:]
    html, k = re.subn(r"document\.querySelector\('\.coords'\)\.lastChild\.textContent=[^;]*;", '', html, count=1)
    assert k == 1, 'the coordinates script changed'
    swap("document.querySelector('.foot > div:last-child').innerHTML=osm+(CITY.credits?' · '+",
         "document.querySelector('.foot > div:last-child').innerHTML=(CITY.credits?''+")
    # navigation: drag pans, right-drag or two fingers turn (navigation.js); the Pan toggle is no longer needed
    default_nav = open(os.path.join(a.skill, 'assets', 'nature', 'navigation.js'), encoding='utf-8').read()
    swap(default_nav, open(os.path.join(HERE, 'navigation.js'), encoding='utf-8').read())
    swap('<button class="tool" id="pan" aria-label="Pan" aria-pressed="false">Pan</button>', '')
    # the Birds toggle: the page sends its state with each frame, and the painter hands it to salmon.js
    swap('season,seq:++seq,generation};', 'season,birds:!!window.salmonBirds,salmon:window.salmonState,seq:++seq,generation};')
    swap('function renderFrame(m){', 'function renderFrame(m){SALMON_BIRDS=!!m.birds;SALMON_STATE=m.salmon||null;SALMON_HITS=null;SALMON_DRAG_AT=null;')
    # grab and drop: each frame reports where the animals were drawn and the ground under a dragged one (salmon.js)
    swap('return {boatCamera:m.followBoat?cm:null,angle:Math.atan2', 'return {salmonHits:SALMON_HITS,salmonDragAt:SALMON_DRAG_AT,boatCamera:m.followBoat?cm:null,angle:Math.atan2')
    swap('if(!d.ready)display(d,d.generation)', 'if(!d.ready){salmonFrame(d);display(d,d.generation)}')
    swap('const r=mainRenderer(m);display(', 'const r=mainRenderer(m);salmonFrame(r);display(')
    # the page chrome: no header or footer; time of year, legend and notes open from floating icons (chrome.html)
    swap('</body></html>', open(os.path.join(HERE, 'chrome.html'), encoding='utf-8').read() + '</body></html>')
    open(a.out, 'w', encoding='utf-8').write(html)
    print(f'Added salmon to {os.path.relpath(a.out, ROOT)} ({len(html) // 1024} KB)')


if __name__ == '__main__':
    main()
