from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import json,sys

sys.path.insert(0, str(Path(__file__).parent))
import extract

def analyze(path):
    try:
        return extract.one(str(path))
    except Exception as error:
        return {'file': str(path), 'err': str(error)}

if __name__ == '__main__':
    source, output = map(Path, sys.argv[1:3])
    output.mkdir(parents=True, exist_ok=True)
    paths = sorted(p for p in source.rglob('*') if p.is_file() and p.suffix.lower() in {'.gp3','.gp4','.gp5','.gtp'})
    failures = []
    with ProcessPoolExecutor(max_workers=4) as pool:
        for i, (path, result) in enumerate(zip(paths, pool.map(analyze, paths, chunksize=4))):
            if 'err' in result:
                failures.append(result)
                continue
            result['file'] = path.relative_to(source).as_posix()
            (output/f'{i:04}.json').write_text(json.dumps(result, separators=(',', ':'), default=str), encoding='utf-8')
    (output.parent/'failures.json').write_text(json.dumps(failures,indent=2),encoding='utf-8')
    print(f'{len(paths)-len(failures)}/{len(paths)} parsed')
