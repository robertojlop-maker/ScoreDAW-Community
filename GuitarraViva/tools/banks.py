"""Build the portable sample bank once. Requires numpy, soundfile and scipy."""
from pathlib import Path
import json,io,struct,sys,math
import numpy as np
from scipy.signal import resample_poly
base=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(base/'deps'))
import soundfile as sf
src=Path(sys.argv[1])/'web/tools/guitar-lab/samples'
out=base/'assets';out.mkdir(exist_ok=True)
bank=bytearray()
meta=[]
lines=['# Guitarra Viva Studio · samples','', 'Derived from the credited ScoreDAW Guitar Lab libraries. Selected takes have been trimmed, mixed to mono, level matched, faded and resampled to 32 kHz.','']
for m,name in enumerate(['nylon-mic','martin-mic','fsbs-full','emily-di','bng-green']):
    a=json.loads((src/(name+'.json')).read_text(encoding='utf8'))
    data=(src/(name+'.bin')).read_bytes()
    lines.extend([a['name'],'',a['credit']+' · '+a['license'],'',a['source'],''])
    regs=[r for r in a['regions'] if r['trig']=='attack' and not r.get('art') and 36<=r['key']<=86 and (m!=4 or r['key']%2==0)]
    picks=set()
    for k in sorted(set(x['key'] for x in regs)):
        for vel in ([65,108] if m>=2 else [90]):
            r=min((r for r in regs if r['key']==k),key=lambda r:(max(r['lv']-vel,0,vel-r['hv']),r['rr']))
            if r['s'] in picks:continue
            picks.add(r['s'])
            e=a['samples'][r['s']]
            x,sr=sf.read(io.BytesIO(data[e['o']:e['o']+e['n']]),always_2d=True)
            x=x.mean(1);x=x-x.mean()
            first=np.flatnonzero(abs(x)>np.max(abs(x))*.024)
            if not len(first):raise ValueError(k)
            start=max(0,first[0]-int(.002*sr))
            x=x[start:start+int(sr*6.5)]
            g=math.gcd(32000,sr)
            x=resample_poly(x,32000//g,sr//g)
            x*=min(.92/np.max(abs(x)),.178/np.sqrt(np.mean(x[:6000]**2)))
            n=min(len(x)//4,7800)
            x[-n:]*=np.linspace(1,0,n)**2
            x[:22]*=np.linspace(0,1,22)
            meta.append((m,k,vel,round(r.get('tune',0)*100),len(bank)//2,len(x)))
            bank.extend(np.rint(x*32767).astype('<i2').tobytes())
    print(name,len(picks),flush=True)
(out/'notes.pcm').write_bytes(bank)
(out/'notes.h').write_text('static constexpr Sample samples[]={\n'+''.join('{'+','.join(map(str,row))+'},\n' for row in meta)+'};\n')
lines.extend(['CC BY 3.0 attribution and terms: https://creativecommons.org/licenses/by/3.0/','CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/'])
(out/'Credits.md').write_text('\n'.join(lines),encoding='utf8')
print(len(meta),len(bank))
