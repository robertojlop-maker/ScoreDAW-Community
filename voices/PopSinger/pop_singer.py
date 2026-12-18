"""Frozen DSP for Pop Singer P03 B. The lab and the score share this signal path.
Source and PCM checks are tracked in the project provenance. Local materials only.
"""
import hashlib,io,json
import numpy as np
from scipy import signal
import soundfile as sf
import pyloudnorm as pyln
from guia import guide,clean
S=SR=24000
meter=pyln.Meter(S)

def colorear(y,cuerpo,presencia,aire,ataque):
 y=y.copy()
 # Respuesta amplia, sin desplazar formantes. 0 dB conserva la señal.
 assert max(abs(cuerpo),abs(presencia),abs(aire))<=3.0 and abs(ataque)<=1.6
 for hz,q,db in [(670,.75,cuerpo),(3020,1.10,presencia),(7680,.89,aire)]:
  if abs(db)<.01:continue
  A=10**(db/40);w=2*np.pi*hz/S;alpha=np.sin(w)/(2*q);w2=-2*np.cos(w)
  y=signal.lfilter([1+alpha*A,w2,1-alpha*A],[1+alpha/A,w2,1-alpha/A],y)
 if ataque:
  envs=[]
  for dt in [.008,.064]:
   a=np.exp(-1/(S*dt));envs.append(signal.lfilter([1-a],[1,-a],y*y))
  diff=10*np.log10((envs[0]+.00015)/(envs[1]+.00015))
  dyn=np.clip((diff-.4)/5.5,0,1)*ataque
  a=np.exp(-1/(S*.007))
  y*=10**(signal.lfilter([1-a],[1,-a],dyn)/20)
 return y
def pico(y):return float(20*np.log10(np.max(abs(signal.resample_poly(y,4,1)))+1e-10))
def nivel(y,db):
 return y*10**((db-meter.integrated_loudness(y))/20)
def recorte(y,ns):
 # Fuera de la partitura hay dos márgenes D26 de 320 y 360 ms. Conservar las consonantes.
 t=np.arange(len(y))/S;end=ns[-1]['beat']+ns[-1]['length']+.32
 return y*np.sin(np.pi*.5*np.clip((t-.075)/.103,0.,1.))**2*np.sin(np.pi*.5*np.clip((end+.303-t)/.155,0.,1.))**2

def acabado(y,rms=.105):
 y=signal.sosfilt(signal.butter(2,78,'highpass',fs=SR,output='sos'),y)
 y[:2400]*=np.linspace(0,1,2400);y[-3800:]*=np.linspace(1,0,3800)
 y*=min(.89/max(abs(y)),rms/np.std(y))
 return y

def guia_ligada(ns,pre,gap,articulacion):
    # Un melisma sin letra se mantiene. Ligar sólo las sílabas marcadas
    # de una misma palabra, respetando su inicio, altura y la pausa final.
    if articulacion not in ('ligada','ataque','abierta'):raise ValueError(articulacion)
    lista=[dict(n) for n in ns]
    for a,b in zip(lista,lista[1:]):
        if not clean(a.get('lyricWord') or '') or not clean(b.get('lyric') or ''):continue
        if not (a.get('lyricWord')==b.get('lyricWord') and b.get('lyricIndex',0)>a.get('lyricIndex',0)):continue
        d=b['beat']-a['beat']
        if 0 < d-a['length'] <=.106:a['length']=d
    seq=guide(lista,anticipate=pre,gap=gap)
    if articulacion=='ligada':return seq
    ph=seq['phoneme'].split()
    tp=seq['note_type'].split()
    ix=[i for i,t in enumerate(tp) if t!='1']
    assert len(ix)==len(lista)
    # Dividir únicamente la primera sílaba átona seguida de un núcleo
    # acentuado. No cortar diptongos, consonantes o palabras monosílabas.
    for j,(i,q) in enumerate(zip(ix,ix[1:])):
        a,b=lista[j:j+2]
        if q!=i+1 or tp[i]!='2' or tp[q]!='3' or ph[i]!=ph[q]:continue
        if b.get('lyricIndex')!=1 or not clean(b.get('lyric') or ''):continue
        if j+2<len(ix) and tp[ix[j+2]]=='3':continue
        parts=ph[i].removeprefix('en_').split('-')
        if parts[0]!='AH0' or sum(x[-1].isdigit() for x in parts)!=2:continue
        ph[i]='en_AH0' if articulacion=='ataque' else 'en_AH1'
        ph[q]='en_'+'-'.join(parts[1:]);tp[q]='2'
    seq.update(phoneme=' '.join(ph),note_type=' '.join(tp))
    return seq

def preparar(x,ns,config,db):
    """Una sola toma. Acentos de amplitud suaves dentro de las vocales, nunca sobre la ese final."""
    y=colorear(recorte(x,ns),*config['tinte'])
    fuerza=float(config.get('fuerza',0))
    if fuerza:
        t=np.arange(len(y))/S-.32
        dur=float(ns[-1]['beat']+ns[-1]['length'])
        # Un gesto continuo por frase. Mantener el ataque natural y relajar la salida.
        fin=ns[-1]['beat']+.61*ns[-1]['length']
        if dur<=.06:raise ValueError('La frase es demasiado corta')
        curva=np.interp(t,[0,.24*dur,.67*dur,max(.68*dur,fin),dur],[-.48,-.16,.21,.26,-.58])
        for n in ns:
            d=n['length']
            if d<.27:continue
            emph=1.0 if n.get('vocalClimax') else .28
            rel=np.clip((t-n['beat']-.028)/(d-.028),0,1)
            curva+=np.sin(np.pi*rel)**2*emph
        y*=10**(np.clip(fuerza*curva,-2.0,2.4)/20)
    if db is not None:y=nivel(y,db)
    return y*10**(min(0.,-1.15-pico(y))/20)

class CantantePop:
    def __init__(self,private,base):
        from voz import Cantante
        self.net=Cantante()
        self.private=private
        self.data=base
        self.loaded={}

    def prompt(self,name):
        if name not in self.loaded:
            if name not in ('solo','solo+moon','drive+solo'):raise ValueError('Unknown local profile')
            path=self.private/(name+'.npz')
            blob=path.read_bytes()
            if hashlib.sha256(blob).hexdigest()!=self.data['references'][name]:
                raise ValueError('Unverified local profile')
            with np.load(io.BytesIO(blob),allow_pickle=False) as data:
                self.loaded[name]=self.net.prompt(json.loads(data['meta'].item()),data['signal'])
        return self.loaded[name]

    def cantar(self,notes,tone,take=0):
        recipe=self.data['profiles'][tone]
        params=dict(recipe['cfg'])
        art=params.pop('articulacion','base')
        pre=params.pop('pre',.042)
        gap=params.pop('gap',.048)
        # Take zero always uses the lab seed. A requested retake changes only the performance.
        if take:params['seed']=(params['seed']+2654435761*take)&0xffffffff
        seq=guide(notes,anticipate=pre,gap=gap) if art=='base' else guia_ligada(notes,pre,gap,art)
        value=acabado(self.net.sing(self.prompt(recipe['profile']),seq,control='score',**params))
        # Reproduce the PCM24 boundary of the blind audition, then the same colour and gain.
        mem=io.BytesIO()
        sf.write(mem,value,S,subtype='PCM_24',format='WAV')
        mem.seek(0)
        y=preparar(sf.read(mem,dtype='float64')[0],notes,recipe,-20.7)
        if np.max(abs(y))>=1 or not np.all(np.isfinite(y)):raise ValueError('Bad vocal audio')
        return y
