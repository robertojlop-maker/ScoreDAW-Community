"""Build ScoreDAW's solo viola from the University of Iowa MIS recordings."""
import concurrent.futures
import pathlib
import urllib.parse

from build_bowed_strings import fetch, encode, write_pack

SOURCE = 'https://theremin.music.uiowa.edu/sound files/MIS Pitches - 2014/Strings/Viola'
PC = ('C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B')


def sample(spec):
    art, string, root = spec
    sound = 'pizz' if art == 'pizz' else 'arco'
    name = f'{PC[root % 12]}{root // 12 - 1}'
    url = urllib.parse.quote(f'{SOURCE}/Viola.{sound}.ff.sul{string}.{name}.stereo.aif', safe=':/')
    raw = fetch(url)
    return [art, root, 1, 1, encode(raw)]


def main():
    # Keep each sampled note near the lower half of its own string.
    roots = [('C', 48), ('C', 51), ('C', 54), ('G', 55), ('G', 58), ('G', 61),
             ('D', 62), ('D', 65), ('D', 68), ('A', 69), ('A', 72), ('A', 75), ('A', 78), ('A', 81)]
    specs = [(art, string, root) for art in ('arco', 'pizz') for string, root in roots]
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        rows = list(pool.map(sample, specs))
    target = pathlib.Path('assets/bowed-strings')
    write_pack(target, 'solo-viola', rows)
    credits = target / 'CREDITS.txt'
    notice = ('\nSolo Viola: University of Iowa Electronic Music Studios, Musical Instrument Samples.\n'
              'Created by Lawrence Fritts and the EMS team. The project states that these recordings '
              'may be used without restrictions.\nhttps://theremin.music.uiowa.edu/mis.html\n'
              'https://theremin.music.uiowa.edu/MIS-Pitches-2012/MISViola2012.html\n')
    text = credits.read_text(encoding='utf-8')
    credits.write_text(text.split('\nSolo Viola:')[0] + notice, encoding='utf-8')


if __name__ == '__main__':
    main()

