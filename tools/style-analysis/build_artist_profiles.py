from pathlib import Path
import json
import sys
import build

ARTISTS = {
    'Extreme': ('extreme', 'Extreme', ['Rock', 'Funk'], 'nuno'),
    'Gilbert, Paul': ('paulgilbert', 'Paul Gilbert', ['Rock', 'Metal'], 'paulgilbert'),
    'Iron Maiden': ('ironmaiden', 'Iron Maiden', ['Metal', 'Rock'], 'adriansmith'),
    'Johnson, Eric': ('ericjohnson', 'Eric Johnson', ['Rock', 'Blues'], 'ericjohnson'),
    'Johnson, Robert': ('robertjohnson', 'Robert Johnson', ['Blues'], 'rjohnson'),
    'Lagrene, Bireli': ('bireli', 'Biréli Lagrène', ['Jazz'], 'bireli'),
    'Led Zeppelin': ('ledzeppelin', 'Led Zeppelin', ['Rock', 'Blues'], 'jimmypage'),
    'Metallica': ('metallica', 'Metallica', ['Metal', 'Rock'], 'kirkhammett'),
    'Paco De Lucia': ('pacodelucia', 'Paco de Lucía', ['Flamenco'], 'pacodelucia'),
    'Reinhardt, Django': ('django', 'Django Reinhardt', ['Jazz'], 'django'),
}

if __name__ == '__main__':
    raw, destination = map(Path, sys.argv[1:3])
    build.ART = ARTISTS
    build.SRC = str(raw)
    build.OUTJS = str(raw.parent / 'learned.js')
    build.OUTJSON = str(raw.parent / 'learned.json')
    build.main()
    artists = json.loads(Path(build.OUTJSON).read_text(encoding='utf-8'))['artists']
    payload = json.dumps(artists, separators=(',', ':'))
    destination.write_text("(function (SDAW) {\n  'use strict';\n  Object.assign(SDAW.styleData.artists, " + payload + ");\n})(window.SDAW);\n", encoding='utf-8')
