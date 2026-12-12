"""Build local English diction for ScoreDAW. Offline build only; no server/model is needed during playback.

Requires numpy, scipy, onnxruntime and eSpeak NG. Supply existing Kokoro-82M
ONNX and voices-v1.0.bin files with --models. All output audio is resynthesized
to the score by Voz Viva; it is not played as an unpitched speech track.
"""
from argparse import ArgumentParser
from pathlib import Path
from base64 import b64encode
import sys,json,re,subprocess,hashlib,concurrent.futures,threading,urllib.request

VOWEL=re.compile(r'aɪ|aʊ|eɪ|oʊ|əʊ|ɔɪ|ɪə|ɛə|ʊə|[aeiouɑæɒɔəɛɜɚɪʊʌɝɨᵻ](?:ː)?')
VOICES={'f01':'af_heart','f02':'af_bella','f05':'af_nicole','f08':'af_sarah','m01':'am_michael','m02':'am_adam','m08':'am_fenrir','m11':'am_echo'}
PHONES={'AA':'ɑ','AE':'æ','AH':'ʌ','AO':'ɔː','AW':'aʊ','AY':'aɪ','EH':'ɛ','ER':'ɜɹ','EY':'eɪ','IH':'ɪ','IY':'iː','OW':'oʊ','OY':'ɔɪ','UH':'ʊ','UW':'uː','B':'b','CH':'tʃ','D':'d','DH':'ð','F':'f','G':'ɡ','HH':'h','JH':'dʒ','K':'k','L':'l','M':'m','N':'n','NG':'ŋ','P':'p','R':'ɹ','S':'s','SH':'ʃ','T':'t','TH':'θ','V':'v','W':'w','Y':'j','Z':'z','ZH':'ʒ'}
RATE=32000
def encoded(a):return b64encode(a.tobytes()).decode('ascii')
def write_json(path,obj):
 path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
def bucket(word):return ord(word[0])%8
def split_labels(word,count):
 if count<=1:return [word]
 # Orthographic labels only; actual pronunciation/timing comes from the aligned phonemes.
 vowels=list(re.finditer(r'[aeiouy]+',word))
 if len(vowels)>=count:
  cuts=[]
  for a,b in zip(vowels,vowels[1:]):
   c=max(a.end(),b.start()-1)
   if word[max(0,c-1):c+1] in ['th','sh','ch','ph','wh','ck']:c-=1
   cuts.append(max(a.end(),c))
  cuts=cuts[:count-1]
 else:cuts=[max(1,min(len(word)-1,round(len(word)*i/count))) for i in range(1,count)]
 cuts=[0,*cuts,len(word)]
 result=[word[a:b] for a,b in zip(cuts,cuts[1:])]
 return [x or '·' for x in result]
def segments(phonemes):
 nuclei=list(VOWEL.finditer(phonemes))
 if not nuclei:return []
 starts=[0]
 for a,b in zip(nuclei,nuclei[1:]):
  between=phonemes[a.end():b.start()]
  consonants=[i for i,c in enumerate(between) if c not in 'ˈˌː ']
  onset=a.end()+(consonants[-1] if consonants else len(between))
  if len(consonants)>1 and between[consonants[-2]:].replace('ˈ','').replace('ˌ','') in ['st','sp','sk','tɹ','dɹ','pɹ','kɹ','bɹ','ɡɹ','pl','bl','kl','ɡl','fl','θɹ','ʃɹ']:onset=a.end()+consonants[-2]
  starts.append(onset)
 ends=[*starts[1:],len(phonemes)]
 return [(start,m.start(),m.end(),end,m.group()) for start,m,end in zip(starts,nuclei,ends)]

def main():
 parser=ArgumentParser(description=__doc__);parser.add_argument('--models',type=Path,required=True);parser.add_argument('--vocabulary',type=Path,required=True);parser.add_argument('--output',type=Path,required=True);parser.add_argument('--cache',type=Path,required=True);parser.add_argument('--runtime',type=Path);parser.add_argument('--espeak',default='espeak-ng');parser.add_argument('--jobs',type=int,default=2);parser.add_argument('--only');args=parser.parse_args()
 if args.runtime:sys.path.insert(0,str(args.runtime))
 import numpy as np
 import onnxruntime as ort
 from scipy import signal
 import english_analysis as analysis
 args.cache.mkdir(parents=True,exist_ok=True);args.output.mkdir(parents=True,exist_ok=True)
 vocabulary=json.loads(args.vocabulary.read_text(encoding='utf-8'))
 phones_file=args.cache/'phonemes.json'
 pronunciation=json.loads(phones_file.read_text(encoding='utf-8')) if phones_file.exists() else {}
 for word in vocabulary:
  if word not in pronunciation:
   p=subprocess.check_output([args.espeak,'-q','--ipa=3','-v','en-us',word],encoding='utf-8',creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)).strip()
   p=p.replace('\u200d','').replace('\u200c','').replace('ɐ','ə').replace('ɾ','t')
   p=re.sub(r'\s+',' ',p).strip();pronunciation[word]=p
 write_json(phones_file,pronunciation)
 options=ort.SessionOptions();options.intra_op_num_threads=2;options.inter_op_num_threads=1
 session=ort.InferenceSession(str(args.models/'kokoro-v1.0.onnx'),sess_options=options,providers=['CPUExecutionProvider'])
 config=json.loads(session.get_modelmeta().custom_metadata_map['kokoro_config']);vocab=config['vocab'];hop=int(2*np.prod(config['istftnet']['upsample_rates'])*config['istftnet']['gen_istft_hop_size'])
 for word,p in list(pronunciation.items()):
  p=p.replace('g','ɡ').replace('n̩','ən').replace('l̩','əl').replace('m̩','əm').replace('̩','');pronunciation[word]=p
  unknown=set(p)-set(vocab)
  if unknown:
   raise ValueError('Unsupported phonemes in '+word+': '+repr(unknown))
  if not segments(p):raise ValueError('No vowel in '+word+' '+p)
 words={w:{'parts':split_labels(w,len(segments(pronunciation[w]))),'units':[w if len(segments(pronunciation[w]))==1 else w+'#'+str(i) for i in range(len(segments(pronunciation[w])))],'bucket':bucket(w)} for w in vocabulary}
 normalized={w.lower():{**v,'units':[u.lower() for u in v['units']]} for w,v in words.items()}
 manifest={'version':1,'sampleRate':RATE,'pitchStep':.01,'source':'Kokoro-82M/hexgrad','license':'Apache-2.0','speakers':VOICES,'words':normalized,'phoneticFallback':'english-lexicon.json'}
 write_json(args.output/'english-diction.json',manifest)
 js=args.output.parents[3]/'js'/'english-words.js'
 js.parent.mkdir(parents=True,exist_ok=True);js.write_text('/* English diction metadata. Audio loads only for the selected singer/words. */\n(function(SDAW){"use strict";SDAW.ENGLISH_WORDS='+json.dumps(normalized,ensure_ascii=False,separators=(',',':'))+';})(window.SDAW);\n',encoding='utf-8')
 # Full CMU dictionary supplies pronunciations for edited/custom English text.
 cmu=args.cache/'cmudict.dict';license_file=args.output/'CMUDICT-LICENSE.txt'
 for local,url in [(cmu,'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict'),(license_file,'https://raw.githubusercontent.com/cmusphinx/cmudict/master/LICENSE')]:
  if not local.exists():local.write_bytes(urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'ScoreDAW English diction builder'}),timeout=60).read())
 lexicon={}
 for line in cmu.read_text(encoding='utf-8').splitlines():
  fields=line.split()
  if not fields:continue
  word=fields[0]
  if not re.fullmatch(r"[a-z]+(?:'[a-z]+)?",word) or word in lexicon:continue
  values=[re.sub(r'\d','',x) for x in fields[1:] if not x.startswith('#')]
  if values and all(x in PHONES for x in values):lexicon[word]=values
 write_json(args.output/'english-lexicon.json',{'version':1,'source':'CMU Pronouncing Dictionary','licenseFile':'CMUDICT-LICENSE.txt','words':lexicon})
 # NPZ archives share a seek cursor and cannot be indexed concurrently.
 # Materialise voice arrays before starting parallel inference jobs.
 with np.load(args.models/'voices-v1.0.bin',allow_pickle=False) as archive:
  styles={speaker:archive[speaker].copy() for speaker in VOICES.values()}
 batches=[];batch=[];length=0
 for w in vocabulary:
  if length+len(pronunciation[w])+2>260 and batch:batches.append(batch);batch=[];length=0
  batch.append(w);length+=len(pronunciation[w])+2
 if batch:batches.append(batch)
 print(json.dumps({'words':len(words),'syllables':sum(len(x['parts']) for x in words.values()),'voices':len(VOICES),'batchesPerVoice':len(batches),'fallbackDictionaryWords':len(lexicon)}),flush=True)

 def render(text,speaker):
  ids=[vocab[c] for c in text if c in vocab]
  wave,duration=session.run(None,{'input_ids':np.array([[0,*ids,0]],dtype=np.int64),'style':styles[speaker][min(len(ids)-1,509)],'speed':np.array([.78],dtype=np.float32)})
  if len(duration)!=len(text)+2:raise ValueError('Duration alignment mismatch: '+repr(set(text)-set(vocab)))
  return wave,np.rint(np.cumsum(duration)*hop*RATE/24000).astype(int)

 def recording(wave,start,end,bounds,syllables,speaker):
  left=max(0,start-round(.006*RATE));right=min(len(wave),end+round(.006*RATE));pcm=wave[left:right].astype(np.float64)
  if len(pcm)<800:raise ValueError('Diction recording too short')
  pcm=signal.sosfiltfilt(signal.butter(2,58,fs=RATE,btype='highpass',output='sos'),pcm)
  times,pitch,rms=analysis.pitch_tracks(pcm)
  reliable=(pitch>65)&(pitch<550)&(rms>max(.0005,float(np.max(rms))*.09))
  root=float(np.median(pitch[reliable])) if reliable.any() else 140.
  pitch=np.where((pitch>root*.50)&(pitch<root*1.9)&(rms>max(.0003,float(np.max(rms))*.025)),pitch,0)
  level=float(np.percentile(rms[reliable],65)) if reliable.any() else float(np.sqrt(np.mean(pcm**2)))
  pcm*=min(.15/max(level,.004),.82/max(float(np.max(abs(pcm))),.01),8)
  marker,periods,_=analysis.pitch_marks(pcm,times,pitch,0,float(analysis.midi_of(root)))
  result={'speaker':speaker,'pcm':encoded(np.clip(np.round(pcm*32767),-32768,32767).astype('<i2')),'marker':marker,'periods':periods,'pitch':encoded(np.round(pitch*10).astype('<u2')),'root':round(root,3),'syllables':[]}
  for key,vowel,s,n,t,e in syllables:
   s=max(0,int(bounds[s]-left));n=max(s,min(len(pcm)-2,int(bounds[n]-left)));t=max(n+1,min(len(pcm)-1,int(bounds[t]-left)));e=max(t,min(len(pcm),int(bounds[e]-left)))
   stable=(pitch>0)&(times>=(n/RATE))&(times<=(t/RATE))&(rms>=max(.0005,level*.20))
   spans=[(a,b) for a,b in analysis.span_ranges(stable) if b-a>=2]
   hold=None
   if spans:
    a,b=max(spans,key=lambda x:x[1]-x[0]);ha=max(n,round((times[a]+.001)*RATE));hb=min(t,round((times[b-1]+.004)*RATE))
    if hb>ha+24:hold=[ha,hb,1.0]
   result['syllables'].append([key,vowel,s,n,t,e,hold])
  return result

 lock=threading.Lock();progress={}
 def build_voice(item):
  voice,speaker=item;utterances=[]
  for bi,items in enumerate(batches):
   cache=args.cache/(voice+'-'+str(bi)+'.json');signature=hashlib.sha256(json.dumps([3,speaker,[(w,pronunciation[w]) for w in items]]).encode()).hexdigest()
   data=json.loads(cache.read_text(encoding='utf-8')) if cache.exists() else None
   if not data or data.get('signature')!=signature:
    text='';spans=[]
    for w in items:
     if text:text+=', '
     at=len(text);p=pronunciation[w];text+=p
     spans.append((w,at,len(text)))
    # Extra neutral words prevent the final dictionary word receiving sentence-final fading.
    text+=', ə nˈuː dˈeɪ.'
    wave24,bounds=render(text,speaker);wave=signal.resample_poly(wave24,4,3)
    takes=[]
    for w,start,end in spans:
     ss=segments(pronunciation[w]);syllables=[(words[w]['units'][i],vowel,start+s,start+n,start+t,start+e) for i,(s,n,t,e,vowel) in enumerate(ss)]
     take=recording(wave,int(bounds[start]),int(bounds[end]),bounds,syllables,speaker);take['word']=w;takes.append(take)
    data={'signature':signature,'utterances':takes};write_json(cache,data)
   utterances.extend(data['utterances'])
   with lock:
    progress[voice]=bi+1;write_json(args.cache/'progress.json',{'total':len(batches)*8,'completed':sum(progress.values()),'voices':progress})
   if bi%5==0:print(voice+' '+str(bi+1)+'/'+str(len(batches)),flush=True)
  for u in utterances:
   u['word']=u['word'].lower()
   for row in u['syllables']:row[0]=row[0].lower()
  for b in range(8):write_json(args.output/'en'/(voice+'-'+str(b)+'.json'),{'version':1,'sampleRate':RATE,'pitchStep':.01,'voice':voice,'utterances':[u for u in utterances if bucket(u['word'])==b]})
  # Isolated phones are used only when a custom word is absent from the natural-word bank.
  pcache=args.cache/(voice+'-phones.json')
  if pcache.exists():phone_data=json.loads(pcache.read_text(encoding='utf-8'))
  else:
   phone_data={};text='';spans=[]
   for name,ipa in PHONES.items():
    if text:text+=', '
    at=len(text);vowel=bool(VOWEL.match(ipa));part=('ˈ'+ipa) if vowel else ipa+'ˈɑ';text+=part
    spans.append((name,at,at+len(part),vowel,len(ipa)))
   text+=', ə nˈuː dˈeɪ.';wave24,bounds=render(text,speaker);wave=signal.resample_poly(wave24,4,3)
   for name,at,end,isvowel,plen in spans:
    r=recording(wave,int(bounds[at]),int(bounds[end]),bounds,[(name,PHONES[name],at,at+(1 if isvowel else plen+1),end,end)],speaker)
    # Remove the carrier vowel from consonants, keeping only the consonant articulation.
    if not isvowel:
     data=np.frombuffer(__import__('base64').b64decode(r['pcm']),dtype='<i2');limit=max(128,min(len(data),int(bounds[at+plen]-bounds[at])+round(.004*RATE)))
     r['pcm']=encoded(data[:limit]);r['pitch']=encoded(np.zeros(int(np.ceil(limit/RATE/.01))+2,dtype='<u2'));r['marker']=0;r['periods']='';r['syllables']=[]
    phone_data[name]=r
   write_json(pcache,phone_data)
  write_json(args.output/'en'/(voice+'-phones.json'),{'version':1,'sampleRate':RATE,'pitchStep':.01,'phones':phone_data})
  print('READY '+voice,flush=True)
  return voice
 selected=[item for item in VOICES.items() if not args.only or item[0] in args.only.split(',')]
 with concurrent.futures.ThreadPoolExecutor(max_workers=max(1,args.jobs)) as pool:
  futures={pool.submit(build_voice,item):item[0] for item in selected}
  for future in concurrent.futures.as_completed(futures):
   try:future.result()
   except Exception as e:print('FAILED '+futures[future]+': '+type(e).__name__+' '+str(e)[:200],flush=True);raise
 print('ENGLISH DICTION COMPLETE',flush=True)
if __name__=='__main__':main()
