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
    open(a.out, 'w', encoding='utf-8').write(html)
    print(f'Added salmon to {os.path.relpath(a.out, ROOT)} ({len(html) // 1024} KB)')


if __name__ == '__main__':
    main()
