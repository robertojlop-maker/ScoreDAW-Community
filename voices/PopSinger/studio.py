"""Local Pop Singer P03 B worker. Only the native host selects paths and executable.
One request in, one uncompressed 24-bit dry vocal out. English lyrics never leave the PC.
"""
import sys, os, re, time, io, json, math, hashlib, contextlib, traceback
from pathlib import Path
HERE=Path(__file__).resolve().parent
D=Path(os.environ['SCORED_D26_ROOT'])
PRIVATE=D.parent/'Perfiles locales'/'PopSinger-P03B-v1'
DATA=Path(os.environ['SCORED_POP_DATA'])
PARAMS='b71d03483e53927da5b2bc25e58155e9e117b3d06f7252a383459f43b0dfff20'
LABEL='Pop Singer · P03 B'
SR=24000
sys.path[:0]=[str(HERE),str(D/'fuentes'/'python311')]
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',
                  TORCH_FORCE_WEIGHTS_ONLY_LOAD='1',PYTHONDONTWRITEBYTECODE='1',OMP_NUM_THREADS='3')
model=None
class InvalidPlan(Exception):pass

def send(state,message,percent=0,**extra):
    packet=dict(state=state,message=message,percent=int(percent),**extra)
    print(json.dumps(packet,allow_nan=False),flush=True,file=sys.__stdout__)

def sha(data):return hashlib.sha256(data).hexdigest()
def key(obj):
    return sha(json.dumps(obj,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode('utf-8'))
def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix('.writing-'+str(os.getpid()))
    tmp.write_bytes(data)
    tmp.replace(path)
def record(path,obj):write(path,json.dumps(obj,ensure_ascii=False,allow_nan=False,indent=1).encode('utf-8'))
def require(test,message):
    if not test:raise InvalidPlan(message)
def bounded(n,lo,hi,integer=False):
    require(type(n) in (int,float) and math.isfinite(n) and lo<=n<=hi and (not integer or int(n)==n),'Check note durations, pitch and start times.')
    return int(n) if integer else float(n)
def text(x):
    require(isinstance(x,str) and len(x)<=80 and all(ord(k)>=32 for k in x),'Check the English lyrics.')
    return x

def parse(req,profiles):
    require(isinstance(req,dict) and req.get('singer')=='p03b','Unexpected singer.')
    plan=req.get('plan')
    require(isinstance(plan,dict) and plan.get('format')=='ScoreDAW-D24-1' and plan.get('timeUnit')=='seconds','Invalid vocal plan.')
    ls=plan.get('lines')
    require(isinstance(ls,list) and 1<=len(ls)<=240,'Choose a lead with 1 to 240 phrases.')
    checks=req.get('checks',{})
    require(isinstance(checks,dict),'Invalid render settings.')
    take=bounded(req.get('take',0),0,10000,True)
    per=req.get('perLine',[take]*len(ls))
    require(isinstance(per,list) and len(per)==len(ls),'Check the take numbers.')
    mode=req.get('mode')
    require(mode in ['pop:auto',*['pop:'+k for k in profiles]],'Choose a Pop Singer performance.')
    result=[]
    prev=0
    for j,l in enumerate(ls):
        fail='Check the melody in phrase '+str(j+1)+'.'
        require(isinstance(l,dict),fail)
        start=bounded(l.get('start'),0,1200)
        end=bounded(l.get('end'),0,1200)
        require(start>=prev-.006 and .020<end-start<=18,'Overlapping or too long vocal phrases. Use one melody per track.')
        tone=l.get('popTone')
        require(tone in profiles and (mode=='pop:auto' or mode=='pop:'+tone),'Invalid phrase colour.')
        notes=l.get('notes')
        require(isinstance(notes,list) and 1<=len(notes)<=96,fail)
        clean=[]
        last=-1
        for n in notes:
            require(isinstance(n,dict),fail)
            b=bounded(n.get('beat'),0,18)
            length=bounded(n.get('length'),.021,18)
            require(b>last+.020 and b+length<=end-start+.14,fail)
            clean.append(dict(beat=round(b+profiles[tone]['pickup'],6),length=length,midi=bounded(n.get('midi'),34,88,True),
                lyric=text(n.get('lyric','')),lyricWord=text(n.get('lyricWord','')),lyricIndex=bounded(n.get('lyricIndex',0),0,48,True),
                vocalClimax=n.get('vocalClimax') is True))
            last=b
        require(abs(end-start-(last+clean[-1]['length']))<.14,fail)
        result.append(dict(start=start,end=end,notes=clean,tone=tone,take=bounded(per[j],0,10000,True)))
        prev=end
    require(any(n['lyric'].strip() or n['lyricWord'].strip() for l in result for n in l['notes']),'Add English lyrics or select a vowel.')
    return result,mode,take,checks

@contextlib.contextmanager
def gpu_lock():
    import msvcrt
    jobs=D/'intercambio'/'sesiones'
    jobs.mkdir(parents=True,exist_ok=True)
    with (jobs/'gpu.lock').open('a+b') as lock:
        if not lock.tell():lock.write(b'0');lock.flush()
        lock.seek(0);tic=time.monotonic()
        while True:
            try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1);break
            except OSError:
                require(time.monotonic()-tic<1800,'Another render is still active.')
                if int(time.monotonic()-tic)%8==0:send('work','Waiting for the other singer',2)
                time.sleep(1)
        try:yield
        finally:lock.seek(0);msvcrt.locking(lock.fileno(),msvcrt.LK_UNLCK,1)

def pcm(y):
    import soundfile as sf
    f=io.BytesIO()
    sf.write(f,y,SR,format='WAV',subtype='PCM_24')
    return f.getvalue()
def read(blob):
    import soundfile as sf
    import numpy as np
    y,s=sf.read(io.BytesIO(blob),dtype='float64')
    require(y.ndim==1 and s==SR and len(y)<=20*SR and np.isfinite(y).all() and np.max(abs(y))<1,'Invalid cached vocal.')
    return y

def hit(p,k):
    try:
        info=json.loads(p.with_suffix('.json').read_bytes())
        if info['key']!=k or p.stat().st_size>100000000:return
        blob=p.read_bytes()
        if sha(blob)==info['sha']:return blob,info
    except (ValueError,TypeError,KeyError,OSError):pass
def keep(p,k,blob,**props):
    write(p,blob)
    record(p.with_suffix('.json'),dict(key=k,sha=sha(blob),**props))

def place(mix,y,begin,line,prev,following):
    # P03 has 320 ms before the first note. Never time-stretch the word or
    # pitch-correct it twice. Short breaths get a single handoff, not a chorus.
    import numpy as np
    left=max(0,begin)
    right=min(len(mix),begin+len(y))
    if prev is not None and line['start']-prev['end']<.67:
        left=max(left,round(.5*(prev['end']+line['start'])*SR))
    if following is not None and following['start']-line['end']<.67:
        right=min(right,round(.5*(following['start']+line['end'])*SR))
    require(right>left,'The phrase has no audible duration.')
    index=left-begin
    x=y[index:index+right-left].copy()
    edge=min(len(x)//4,int(.004*SR))
    if edge:
        ramp=.5-.5*np.cos(np.linspace(0,np.pi,edge))
        if index>0:x[:edge]*=ramp
        if right<begin+len(y):x[-edge:]*=ramp[::-1]
    mix[left:right]=x

def perform(req,job,started):
    global model
    b=(PRIVATE/'profile.json').read_bytes()
    require(sha(b)==PARAMS,'The approved Pop Singer profile is missing or has been changed.')
    data=json.loads(b)
    lines,mode,take,checks=parse(req,data['profiles'])
    # Preparation and the edited score have separate hashes. Moving clips
    # reuses each dry take, but places it again at its new score position.
    rev=key([PARAMS,*[sha((HERE/k).read_bytes()) for k in ('studio.py','guia.py','voz.py','pop_singer.py')]])
    master=key([rev,mode,lines,take])
    cache=DATA/'cache'
    dest=job/'voz.wav'
    useMaster=checks.get('reuse') is not False
    record(job/'request.json',dict(singer='p03b',mode=mode,phrases=len(lines),revision=rev))
    if useMaster:
        try:
            mark=json.loads((cache/'masters'/(master+'.json')).read_bytes())
            prior=mark['ticket']
            if re.fullmatch('[0-9a-f]{32}',prior):
                src=DATA/'sessions'/prior
                info=json.loads((src/'resultado.json').read_bytes())
                if info['master']==master and (src/'voz.wav').stat().st_size<=100000000:
                    wav=(src/'voz.wav').read_bytes()
                    if sha(wav)==info['hash']:
                        write(dest,wav)
                        return dict(info,generated=0,reused=len(lines),masterHit=True,elapsed=round(time.monotonic()-started,3))
        except (OSError,ValueError,TypeError,KeyError):pass
    import numpy as np
    import soundfile as sf
    from guia import guide
    for i,line in enumerate(lines):
        try:guide(line['notes'])
        except ValueError as e:
            word=str(e).partition('para ')[2][:58]
            raise InvalidPlan('Check phrase '+str(i+1)+('. Unknown English word '+word if word else '. Review syllable timing.')) from e
    share=checks.get('repeat') is not False
    generated=0
    detail=[]
    # Bound RAM by keeping one dry stem and one phrase in memory. Repeated
    # words use the same interpretation only within the same musical context.
    mix=np.zeros(round((lines[-1]['end']+.40)*SR),dtype='float64')
    with contextlib.ExitStack() as stack:
        locked=False
        for i,line in enumerate(lines):
            tone=line['tone'];num=line['take']
            sig=key([rev,tone,line['notes'],num,None if share and not num else i])
            path=cache/sig[:2]/(sig+'.wav')
            saved=hit(path,sig)
            if not saved:
                if not locked:
                    stack.enter_context(gpu_lock())
                    locked=True
                    saved=hit(path,sig)
                if not saved:
                    if model is None:
                        send('work','Loading Pop Singer locally',5)
                        from pop_singer import CantantePop
                        model=CantantePop(PRIVATE,data)
                    send('work','Singing · '+str(i+1)+' / '+str(len(lines)),9+83*i/len(lines))
                    blob=pcm(model.cantar(line['notes'],tone,num))
                    keep(path,sig,blob)
                    generated+=1
            if saved:blob=saved[0]
            y=read(blob)
            start=round((line['start']-.32-data['profiles'][tone]['pickup'])*SR)
            place(mix,y,start,line,lines[i-1] if i else None,lines[i+1] if i+1<len(lines) else None)
            detail.append(dict(tone=tone,take=num,hash=sha(blob),frame=start,length=len(y),cached=bool(saved)))
            send('work','Phrases ready · '+str(i+1)+' / '+str(len(lines)),9+83*(i+1)/len(lines))
    send('work','Checking the uncompressed vocal',96)
    require(np.max(abs(mix))>.0001 and np.isfinite(mix).all() and np.max(abs(mix))<1,'Silent or invalid Pop Singer take.')
    final=pcm(mix)
    require(len(final)<100000000,'The vocal is too long for a single track.')
    write(dest,final)
    require(sha(dest.read_bytes())==sha(final),'Could not verify the Pop Singer WAV.')
    return dict(engine='PopSinger-P03B-v1',version=rev,master=master,masterHit=False,hash=sha(final),
          bytes=len(final),seconds=len(mix)/SR,sampleRate=SR,bits=24,score=key(lines),mode=mode,take=take,
          phrases=len(lines),generated=generated,reused=len(lines)-generated,perLine=[l['take'] for l in lines],
          notes=sum(len(l['notes']) for l in lines),picks=[l['tone'] for l in lines],review=[],
          detail=detail,elapsed=round(time.monotonic()-started,3))

def run(ticket,payload):
    started=time.monotonic()
    require(re.fullmatch('[0-9a-f]{32}',ticket),'Invalid session.')
    require(0<len(payload)<=4*1024*1024,'Invalid vocal plan size.')
    job=DATA/'sessions'/ticket
    job.mkdir(exist_ok=False,parents=True)
    send('work','Checking the lead and lyrics',1)
    with (job/'engine.log').open('a',encoding='utf-8') as fp, contextlib.redirect_stdout(fp), contextlib.redirect_stderr(fp):
        try:
            req=json.loads(payload)
            report=perform(req,job,started)
            record(job/'resultado.json',report)
            if req.get('checks',{}).get('reuse') is not False:
                record(DATA/'cache'/'masters'/(report['master']+'.json'),dict(ticket=ticket))
        except Exception:
            traceback.print_exc(file=fp)
            raise
    send('ready',LABEL+' ready',100,result=report)

if __name__=='__main__':
    try:
        if sys.argv[1:]==['--loop']:
            for packet in sys.stdin.buffer:
                t,source=packet.split(b' ',1)
                run(t.decode('ascii'),source)
        else:
            run(sys.argv[1],sys.stdin.buffer.read(4*1024*1024+1))
    except InvalidPlan as exc:send('error',str(exc))
    except Exception as exc:
        message='Pop Singer could not finish. Check the local GPU and the Pop Singer session log.'
        if 'CUDA' in str(exc):message='Pop Singer needs a compatible NVIDIA GPU and enough free video memory.'
        send('error',message)
