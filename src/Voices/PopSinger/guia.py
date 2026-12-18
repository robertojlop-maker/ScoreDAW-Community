"""English syllables and note-to-phoneme timing for Pop Singer P03 B."""
from pathlib import Path
import json,re,os
import numpy as np
D=Path(os.environ['SCORED_D26_ROOT']);lab=D.parent
cmu=lab/'Rock D - 26 - Voz rock'/'fuentes/python311/cmudict/data/cmudict.dict'
words={}
for l in cmu.read_text(encoding='utf-8').splitlines():
 row=l.partition('#')[0].split()
 if row:words.setdefault(row[0],row[1:])
fallback=json.loads((Path(os.environ['SCORED_WEB_ROOT'])/'tools/voz-viva/assets/voices/english-lexicon.json').read_bytes())['words']
weak={'to':'T AH0','the':'DH AH0','a':'AH0','of':'AH1 V','and':'AE1 N D','you':'Y UW1','for':'F AO1 R','once':'W AH1 N S','says':'S EH1 Z','woke':'W OW1 K','through':'TH R UW1','wind':'W IH1 N D','again':'AH0 G EH1 N','read':'R IY1 D'}
# ScoreDAW spellings outside the standalone CMU dictionary.
weak.update({'aah':'AA1','hummed':'HH AH1 M D','streetlight':'S T R IY1 T L AY2 T',
             'shyest':'SH AY1 AH0 S T','sunbeams':'S AH1 N B IY2 M Z'})
def clean(w):
 return str(w).lower().replace('’',"'").strip(' -.,?!;:…\"')
def pronounce(w):
 w=clean(w)
 if w in weak:return weak[w].split()
 if w in words:return words[w]
 if w in fallback:
  marked=False;ph=[]
  for q in fallback[w]:
   if q[0] in 'AEIOU':
    q+=('0' if marked else '1');marked=True
   ph.append(q)
  return ph
 raise ValueError('Falta pronunciación inglesa para '+repr(w))
def meta(seq):
 # rows: seconds, token or pre-encoded ARPABET, note, note type, [source word]
 n=round(sum(r[0] for r in seq)*1000)
 return dict(language='English',index=f'vocal_0_{n}',time=[0,n],duration=' '.join('%.6f'%x[0] for x in seq),
     phoneme=' '.join('<SP>' if k==1 else (w if w.startswith('en_') else 'en_'+'-'.join(pronounce(w))) for _,w,_,k in seq),
     note_pitch=' '.join(str(m) for _,_,m,_ in seq),note_type=' '.join(str(k) for _,_,_,k in seq))
def guide(n,lead=.32,end=.36,anticipate=0,gap=.085):
 if not n:raise ValueError('Sin notas')
 starts=[];rows=[];prev=''
 for i,x in enumerate(n):
  b=float(x['beat']);ln=float(x['length']);m=int(x['midi'])
  if not 0<=b<36 or not 0<ln<=20 or not 34<=m<=88:raise ValueError('Revisar duración o registro de la frase.')
  if i and b<=n[i-1]['beat']:raise ValueError('Se requiere una sola melodía vocal por pista')
  w=clean(x.get('lyricWord') or x.get('lyric') or '')
  # ScoreDAW preserves lyricWord across melismas, leaving the performed syllable empty.
  continuation=('lyric' in x and not clean(x['lyric'] or '')) or x.get('lyricIndex',0)>0
  k=3 if prev and (not w or w==prev and continuation) else 2
  if not w:w=prev or 'ah'
  p=pronounce(w);ns=next((j for j,s in enumerate(p) if s[-1].isdigit()),0)
  pre=anticipate*min(1,(.28+.43*ns) if k==2 else 0)
  if i:pre=min(pre,(b-n[i-1]['beat'])*.22)
  pre=min(pre,lead+b)
  starts.append(lead+b-pre);rows.append([ln,w,m,k]);prev=w
 seq=[]
 if starts[0]>.005:seq.append((starts[0],'<SP>',0,1))
 for i,(dur,w,m,k) in enumerate(rows):
  s=starts[i];e=lead+n[i]['beat']+dur
  nextt=starts[i+1] if i+1<len(starts) else e+end
  if nextt-e<gap and i+1<len(starts):e=nextt
  e=min(e,nextt)
  if e-s<.021:raise ValueError('Notas demasiado próximas para cantar')
  seq.append((e-s,w,m,k))
  if nextt-e>.005:seq.append((nextt-e,'<SP>',0,1))
 return meta(seq)
