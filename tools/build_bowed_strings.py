"""Bundle CC0 bowed-string recordings as lazy-loaded, file://-compatible packs."""
import base64
import concurrent.futures
import json
import pathlib
import re
import subprocess
import urllib.parse
import urllib.request

import imageio_ffmpeg

REPOSITORY = 'sgossner/VSCO-2-CE'
FOLDERS = {'violin': ('Solo Violin', ('Arco Vib', 'spic', 'Pizz'), 55, 93),
           'viola': ('Viola Section', ('susvib', 'spic', 'pizz'), 48, 82),
           'violin-section': ('Violin Section', ('susVib', 'Spic', 'Pizz'), 55, 93)}
ARTS = ('arco', 'short', 'pizz')
NOTES = dict(zip('CDEFGAB', (0, 2, 4, 5, 7, 9, 11)))


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'ScoreDAW-SampleBuilder'})
    with urllib.request.urlopen(req, timeout=45) as stream:
        return stream.read()


def sample(entry):
    path, revision, art, root, layer, rr = entry
    raw = fetch(f'https://raw.githubusercontent.com/{REPOSITORY}/{revision}/' + urllib.parse.quote(path))
    return [art, root, layer, rr, encode(raw)]


def encode(raw):
    data = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-loglevel', 'error', '-i', 'pipe:0',
                           '-map_metadata', '-1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '72k', '-f', 'ogg', 'pipe:1'],
                          input=raw, capture_output=True, check=True).stdout
    return base64.b64encode(data).decode('ascii')


def write_pack(target, id_, rows):
    body = f'SDAW.bowed.register({json.dumps(id_)},' + json.dumps(rows, separators=(',', ':')) + ');\n'
    (target / f'{id_}.js').write_text(body, encoding='ascii')
    print(id_, len(rows), len(body), flush=True)


def main(ids):
    api = f'https://api.github.com/repos/{REPOSITORY}/git/trees/master?recursive=1'
    tree = json.loads(fetch(api))
    target = pathlib.Path('assets/bowed-strings')
    target.mkdir(parents=True, exist_ok=True)
    for id_ in ids or FOLDERS:
        folder, articulations, low, high = FOLDERS[id_]
        entries = []
        for item in tree['tree']:
            path = item['path']
            parts = path.split('/')
            if len(parts) != 4 or parts[:2] != ['Strings', folder] or parts[2] not in articulations:
                continue
            match = re.search(r'_([A-G])([#b]?)(\d)_(p|f|v[12])(?:_(?:rr)?(\d+))?\.wav$', parts[3], re.I)
            if not match:
                continue
            note, accidental, octave, layer, rr = match.groups()
            root = (int(octave) + 1) * 12 + NOTES[note.upper()] + (1 if accidental == '#' else -1 if accidental == 'b' else 0)
            if low <= root <= high:
                entries.append((path, tree['sha'], ARTS[articulations.index(parts[2])], root,
                                int(layer.lower() in ('f', 'v2')), int(rr or 1)))
        with concurrent.futures.ThreadPoolExecutor(8) as pool:
            rows = list(pool.map(sample, entries))
        if any(not any(r[0] == art for r in rows) for art in ARTS):
            raise ValueError(f'Missing articulation in {id_}')
        write_pack(target, id_, rows)
    credits = target / 'CREDITS.txt'
    existing = credits.read_text(encoding='utf-8') if credits.exists() else ''
    iowa = existing.partition('\nSolo Viola:')
    credits.write_text(
        'VS Chamber Orchestra 2 Community Edition, CC0 1.0.\n'
        'Recordings: Sam Gossner & Simon Dalzell. Sample cutting: Elan Hickler / Soundemote.\n'
        'Solo Violin, Violin Section and Viola Section, arco vibrato, spiccato and pizzicato.\n'
        f'https://github.com/{REPOSITORY}/tree/{tree["sha"]}/Strings\n'
        'Encoded as Opus for ScoreDAW.\n' + iowa[1] + iowa[2], encoding='utf-8')


if __name__ == '__main__':
    import sys
    main(sys.argv[1:])


