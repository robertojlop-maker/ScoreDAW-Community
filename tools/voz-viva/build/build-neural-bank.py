"""Prepare the approved neural singer's features. Build-time Python only."""
from pathlib import Path
import os,sys,json,base64,argparse,concurrent.futures,hashlib,wave,importlib.util
os.environ['OPENBLAS_NUM_THREADS']='1';os.environ['OMP_NUM_THREADS']='1'
SR=44100;HOP=512;NFFT=2048;FRAME=HOP/SR
def pack(out,name,doc):
 path=out/(name+'.json.js');path.parent.mkdir(parents=True,exist_ok=True)
 payload=json.dumps(doc,ensure_ascii=False,separators=(',',':'))
 text='VozVivaPacks.add('+json.dumps('neural/'+name+'.json.js')+','+json.dumps(payload,ensure_ascii=False)+',"text");\n'
 temporary=path.with_suffix('.tmp');temporary.write_text(text,encoding='utf-8');temporary.replace(path)
def voice_job(settings,voice):
 sys.path.insert(0,settings['runtime'])
 import pyworld as pw
 import numpy as np
 from scipy import signal,ndimage
 source=Path(settings['source']);out=Path(settings['out'])
 def hzmel(hz):return np.where(hz>=1000,15+np.log(np.maximum(hz,1)/1000)/(np.log(6.4)/27),hz/(200/3))
 def melhz(m):return np.where(m>=15,1000*np.exp((m-15)*(np.log(6.4)/27)),m*(200/3))
 points=melhz(np.linspace(hzmel(np.array(40.)),hzmel(np.array(16000.)),130));freq=np.fft.rfftfreq(NFFT,1/SR)
 filters=np.maximum(0,np.minimum((freq[None,:]-points[:-2,None])/(points[1:-1,None]-points[:-2,None]),(points[2:,None]-freq[None,:])/(points[2:,None]-points[1:-1,None])))
 filters*=2/(points[2:]-points[:-2])[:,None];window=signal.windows.hann(NFFT,sym=False)
 fallbacks=[]
 def features(raw,phone=None):
  x=np.frombuffer(base64.b64decode(raw['pcm']),dtype='<i2').astype(float)/32768;x=signal.resample_poly(x,441,320);duration=len(x)/SR
  work=np.pad(x,(0,max(0,HOP-len(x))))
  padded=np.pad(work,(768,768),mode='reflect');frames=np.lib.stride_tricks.sliding_window_view(padded,NFFT)[::HOP]
  magnitude=np.sqrt(np.abs(np.fft.rfft(frames*window,axis=1))**2+1e-9);mel=np.log(np.maximum(1e-5,magnitude@filters.T))
  padding=round(.08*SR);ax=np.pad(work,(padding,padding)).astype(np.float64)
  f0,ft=pw.harvest(ax,SR,f0_floor=65,f0_ceil=550,frame_period=FRAME*1000);f0=pw.stonemask(ax,f0,ft,SR)
  ap=pw.d4c(ax,f0,ft,SR,fft_size=2048)
  energy=np.sqrt(np.mean(np.lib.stride_tricks.sliding_window_view(np.pad(ax,(256,256)),512)[::HOP]**2,axis=1))[:len(ft)]
  valid=(f0>0)&(np.median(ap[:,3:36],axis=1)<.65)&(energy>energy.max()*.10)
  spans=[s[0] for s in ndimage.find_objects(ndimage.label(valid)[0]) if s[0].stop-s[0].start>=3]
  if not spans:
   valid=(f0>0)&(energy>energy.max()*.06);spans=[s[0] for s in ndimage.find_objects(ndimage.label(valid)[0]) if s[0].stop-s[0].start>=3]
  if spans:
   best=max(spans,key=lambda s:float(energy[s].sum()));lo=max(0,ft[best.start]-.08);hi=min(duration,ft[best.stop-1]-.08)
  else:
   lo=duration*.20;hi=duration*.72
   if phone is None:fallbacks.append(raw.get('word','?'))
  if phone and phone not in {'AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW'}:lo=0;hi=duration
  hi=min(max(lo+min(FRAME,duration),hi),duration)
  data={'frames':len(mel),'mel':base64.b64encode(np.clip(np.round(mel*2048),-32768,32767).astype('<i2').tobytes()).decode('ascii'),'voiced':base64.b64encode(valid.astype('u1').tobytes()).decode('ascii'),'lo':lo,'hi':hi,'duration':duration}
  if not phone:
   parts=[]
   for row in raw['syllables']:
    _,_,a,n,t,b,_=row;a/=32000;n/=32000;t/=32000;b/=32000
    if len(raw['syllables'])==1:parts.append({'start':0,'end':duration,'lo':lo,'hi':hi});continue
    indices=np.where(valid&(ft-.08>=a)&(ft-.08<min(b,duration)))[0]
    l=max(a,float(ft[indices[0]]-.08)) if len(indices) else max(a,n-.05)
    h=min(b,float(ft[indices[-1]]-.08)) if len(indices) else min(b,t)
    parts.append({'start':a,'end':min(b,duration),'lo':l,'hi':max(l+min(FRAME,max(.001,b-l)),h)})
   data['parts']=parts
  return data
 count=0
 for b in range(8):
  target=out/f'features/{voice}-{b}.json.js'
  if target.exists():print(voice+' bucket '+str(b)+' cached',flush=True);continue
  document=json.loads((source/'en'/f'{voice}-{b}.json').read_text(encoding='utf-8'));words={}
  for u in document['utterances']:
   words[u['word']]=features(u);count+=1
   if count%120==0:print(voice+' '+str(count)+' words',flush=True)
  pack(out,f'features/{voice}-{b}',{'version':1,'voice':voice,'sampleRate':SR,'hop':HOP,'bins':128,'scale':2048,'words':words})
 if not (out/f'features/{voice}-phones.json.js').exists():
  raw=json.loads((source/'en'/f'{voice}-phones.json').read_text(encoding='utf-8'));phones={p:features(u,p) for p,u in raw['phones'].items()}
  pack(out,f'features/{voice}-phones',{'version':1,'voice':voice,'phones':phones})
 # Measure real sung pitch and intensity from the unchanged VocalSet source.
 if not (out/f'expression/{voice}.json.js').exists():
  spec=importlib.util.spec_from_file_location('analysis',settings['analysis']);analysis=importlib.util.module_from_spec(spec);spec.loader.exec_module(analysis)
  index=json.loads((source/'index.json').read_text(encoding='utf-8'));cache={};expressions={}
  choices=[s for s in index['samples'] if s['voice']==voice and s['tech'] in ['straight','slow_piano','fast_piano'] and s['confidence']>.60 and s['frames']>=9500 and not s.get('texture')]
  for midi in range(34,89):
   ranked=sorted(choices,key=lambda s:abs(s['midi']-midi)+(s['tech']!='straight')*.7+abs(s['frames']/32000-.55)*.8);variants=[]
   for variant in range(3):
    for sample in ranked[variant:]+ranked[:variant]:
     if sample['path'] not in cache:
      with wave.open(str(source/sample['path']),'rb') as f:x=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(float)/32768
      cache[sample['path']]=analysis.pitch_tracks(x)
     times,pitch,rms=cache[sample['path']];cents=1200*np.log2(np.maximum(pitch,.001)/analysis.hz_of(round(sample['midi'])));valid=(pitch>65)&(abs(cents)<100)&(rms>np.max(rms)*.12)
     if np.count_nonzero(valid)<18:continue
     at=times[valid];cv=cents[valid];gv=rms[valid]/np.median(rms[valid]);grid=np.linspace(at[0],at[-1],48)
     cv=np.interp(grid,at,cv);gv=np.interp(grid,at,gv);broad=ndimage.gaussian_filter1d(cv,2.8);micro=ndimage.gaussian_filter1d(cv,1)-broad;center=np.median(broad[12:38])
     gesture=24*np.tanh((broad-center)/24)+np.clip(micro*.22,-3,3)+np.clip(center,-9,9);gain=np.clip(ndimage.gaussian_filter1d(gv,2),.75,1.22)
     variants.append({'source':sample['source'],'path':sample['path'],'offset':sample['offset'],'sourceTime':[float(at[0]),float(at[-1])],'cents':np.round(gesture,3).tolist(),'gain':np.round(gain,4).tolist()});break
    else:raise ValueError('No expression for '+voice+' '+str(midi))
   expressions[str(midi)]=variants
  pack(out,f'expression/{voice}',{'version':1,'voice':voice,'notes':expressions})
 print('READY '+voice+' neural features',flush=True)
 return {'voice':voice,'fallbackWords':fallbacks}
def main():
 p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--out',required=True);p.add_argument('--runtime',required=True);p.add_argument('--analysis',required=True);p.add_argument('--jobs',type=int,default=4);p.add_argument('--voices',default='f01,f02,f05,f08,m01,m02,m08,m11');args=p.parse_args();settings=vars(args)
 with concurrent.futures.ProcessPoolExecutor(max_workers=args.jobs) as pool:
  jobs=[pool.submit(voice_job,settings,v) for v in args.voices.split(',')];results=[f.result() for f in concurrent.futures.as_completed(jobs)]
 out=Path(args.out);pack(out,'features/index',{'version':1,'sampleRate':SR,'hop':HOP,'bins':128,'voices':args.voices.split(',')})
 (out.parent/'neural-bank-validation.json').write_text(json.dumps(results,indent=2),encoding='utf-8');print('ALL NEURAL VOICES READY',flush=True)
if __name__=='__main__':main()
