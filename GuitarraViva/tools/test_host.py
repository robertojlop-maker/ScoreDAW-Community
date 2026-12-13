import sys,ctypes as c,struct,re
from pathlib import Path
import numpy as np
from scipy.io import wavfile
host=c.CDLL(str(Path(sys.argv[1])/'ScoreDawEngine.dll'))
plug=str(Path(sys.argv[2]).resolve()).encode()
def state(t):
 n=host.sdaw_get_state(t,0,None,0)
 assert n>=92,n
 b=c.create_string_buffer(n)
 assert host.sdaw_get_state(t,0,b,n)==n
 return b.raw
def patch(t,n):
 b=bytearray(state(t))
 line=[r for r in (Path(__file__).resolve().parents[1]/'src/Instrument.h').read_text(encoding='utf8').splitlines() if re.match(r' \{\d,L"',r)][n]
 v=[int(x)*.01 for x in line.split('",')[1].split('}')[0].split(',')]
 assert len(v)==18
 for pos in re.finditer(b'1SVG',bytes(b)):
  struct.pack_into('<i21f',b,pos.start()+4,n,*v,n//8*.25,.5,0)
 assert host.sdaw_set_state(t,0,bytes(b),len(b))
 assert struct.unpack_from('<i',state(t),state(t).index(b'1SVG')+4)[0]==n
def render(t,n):
 events=sorted((j*.29+off,key,vel,0) for j,key in enumerate([40,47,52,56,59,64]) for off,vel in [(0,103),(.47,0)])
 time=(c.c_double*len(events))(*(a[0] for a in events))
 data=(c.c_int*(len(events)*3))(*(x for a in events for x in a[1:]))
 out=Path('test-%d.wav'%n).resolve()
 assert host.sdaw_render_track(t,time,data,len(events),c.c_double(2.6),c.c_wchar_p(str(out)))
 sr,s=wavfile.read(out)
 assert np.isfinite(s).all() and .02<abs(s).max()<=1 and s.shape==(124800,2)
 print(n,round(float(abs(s).max()),3),round(float(np.sqrt((s**2).mean())),3))
 return s
try:
 for t in [1,2]:
  flags=host.sdaw_load(t,0,plug,b'64D54AF2A7124162B134EA338705D7AA',b'VST3')
  print('load',t,flags);assert flags
 original=state(2)
 waves=[]
 for n in (0,8,16,24,32):
  patch(1,n);waves.append(render(1,n))
 assert original==state(2)
 patch(2,29);saved=state(2);host.sdaw_unload(2,0)
 assert host.sdaw_load(2,0,plug,b'',b'VST3')
 assert host.sdaw_set_state(2,0,saved,len(saved)) and state(2)==saved
 assert all(np.max(np.abs(a-b))>.01 for a,b in zip(waves,waves[1:]))
 wavfile.write('Demo.wav',48000,(np.concatenate(waves)*32767).astype(np.int16))
 print('independent tracks, recall and 5 stereo renders OK')
finally:
 for t in [1,2]:host.sdaw_unload(t,0)
