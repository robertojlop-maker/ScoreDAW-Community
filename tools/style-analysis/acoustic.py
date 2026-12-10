from pathlib import Path
import sys,json,collections,statistics
root=Path('C:/Proyects/Cloude/MyDAW')
out=root/'outputs/acoustic-analysis'
sys.path.insert(0,str(root/'tools/style-analysis'))
import build
songs=[]
for p in (out/'json').glob('*.json'):
    s=json.loads(p.read_text())
    if not s['file'].startswith('Guitarra acustica/'):
        s['file']='Guitarra acustica/'+s['file']
        p.write_text(json.dumps(s))
    songs.append(s)
build.ART={'Guitarra acustica':('acoustic','Acoustic Guitar',['Rock'],'harrison')}
build.SRC=str(out/'json')
build.OUTJS=str(out/'learned.js')
build.OUTJSON=str(out/'learned.json')
build.songid=lambda path: Path(path).stem.lower()
build.main()
report={'songs':len(songs),'tempos':[min(s['tempo'] for s in songs),statistics.median(s['tempo'] for s in songs),max(s['tempo'] for s in songs)],'files':[{'file':s['file'],'tempo':s['tempo'],'bars':len(s['measures']),'tracks':[{'name':t['name'],'role':t['role'],'program':t['prog']} for t in s['tracks']]} for s in songs]}
(out/'report.json').write_text(json.dumps(report,indent=2))
