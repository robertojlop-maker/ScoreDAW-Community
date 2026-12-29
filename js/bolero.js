// Boleros. The head returns on the requinto. The last stressed vowel carries the release.
(function(D){
 'use strict';
 const B=D.bolero={},pc=n=>(n%12+12)%12, bound=(n,a,b)=>Math.min(b,Math.max(a,n));
 function hash(seed,kind){
   let h=seed^0x723db512;
   for(const c of kind)h=Math.imul(h^c.charCodeAt(0),16777619);
   h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
   return (h^(h>>>16))>>>0;
 }
 // A token takes one bar. A dash divides it into two equal halves.
 // Paired four-bar phrases allow a different reply to the same opening.
 const progressions=[];
 function pair(section,name,major,minor){
   for(const [m,c] of [['major',major],['minor',minor]]){
     progressions.push({n:name+' · '+c,m,use:section,c});
   }
 }
 pair('intro','Suspended pickup','Imaj7 vi7 ii7 V7sus4-V7','i9 bVImaj7 iiø V7sus4-V7b9');
 pair('intro','Half-step approach','I6 #Io7 ii7 V9','i iv6 bVI7 V7b9');
 pair('intro','Tonic pedal','Imaj7 IV/I I6 ii7-V7','i iv/I i6 iiø-V7');
 pair('intro','Start on the fourth','IVmaj7 iv6 I/III ii7-V7','iv7 bVII7 bIIImaj7 iiø-V7');
 pair('intro','Descending bass','I Imaj7/VII vi7 ii7-V9','i i7/bVII bVImaj7 V7');
 pair('intro','Late resolve','ii9 V13 iii7-VI7 ii7-V7','iiø V7b9 i7-bVImaj7 iiø-V7');
 pair('intro','Back to the dominant','iii7 VI7 ii9 V7b9','bVImaj7 iv6 iiø V7b9');
 pair('verse','First confession','I6 iii7-IVmaj7 I/V VI7 ii7 V9 Imaj7 ii7-V7','i i7/bVII bVImaj7 V7 iv7 iiø V7 i');
 pair('verse','Chain of fifths','Imaj7 IVmaj7 viiø III7 vi7 II7 ii7 V7','i7 iv7 bVII7 bIIImaj7 bVImaj7 iiø V7b9 i6');
 pair('verse','Borrowed fourth','Imaj7 I7 IVmaj7 iv6 I/III VI7 ii7 V7','i I7 iv iv6 i/V bVImaj7 iiø V7');
 pair('verse','Chromatic bass','Imaj7 #Io7 ii7 #iio7 I/III VI7 ii9 V7','i imMaj7/VII i7/bVII IV7/VI bVImaj7 iv6 iiø V7b9');
 pair('verse','Minor shadow','Imaj7 III7 vi7 IVmaj7 ii7 V7 I6 V7','i6 V7 i I7 iv bVImaj7 iiø-V7 i');
 pair('verse','Turn to the relative','I6 viiø-III7 vi7 vi7/V IVmaj7 iii7-VI7 ii7 V7b9','i7 bVII7 bIIImaj7 bVImaj7 iv7 iiø-V7 i V7');
 pair('verse','Two resolving phrases','Imaj9 vi7 ii7-V7 I6 IVmaj7 iv6 I/III ii7-V7','i9 iv7 iiø-V7 i bVImaj7 iv7 i/V V7');
 pair('verse','Delayed return','Imaj7 ii7 iii7 VI7 ii9 V7sus4-V7 I6 ii7-V7','i7 iv6 V7 bVImaj7 iv7 iiø V7sus4-V7 i');
 pair('verse','Descending thirds','Imaj7 V/VII vi7 iii7 IVmaj7 I/III ii7 V9','i V/VII i7/bVII IV/VI bVImaj7 i/V iv6 V7');
 pair('verse','Diminished approach','I6 #Io7 ii7 V7 iii7 VI7 ii7 V7','i #io7 iiø V7 i7 bVI7 V7b9 i6');
 pair('verse','Simple answer','I6 IVmaj7 ii7-V7 Imaj7','i6 iv7 iiø-V7 i');
 pair('verse','Falling colours','Imaj9 I7 IVmaj7 iv6','i9 i7/bVII bVImaj7 V7sus4-V7');
 pair('verse','Circle in four','I6 VI7 ii9 V7','i7 iv7 bVII7 bIIImaj7');
 pair('chorus','Lift on the fourth','IVmaj7 V7 iii7 vi7 ii7 V9 I6 I7','iv7 bVII7 bIIImaj7 bVImaj7 iiø V7 i I7');
 pair('chorus','Resolve twice','ii9 V13 Imaj7 VI7 ii7 V7b9 Imaj7 I6','iiø V7 i6 I7 iv7 iiø-V7 i9 i6');
 pair('chorus','Soft backdoor','IVmaj7 iv6 iii7 VI7 ii9 V7 I6 Imaj7','bVImaj7 bVII7 bIIImaj7 I7 iv7 V7b9 i i6');
 pair('chorus','Wide arc','Imaj7 I7 IVmaj9 iv6 I/V II7 ii7-V7 I6','i9 I7 iv7 bVII7 bIIImaj7 bVImaj7 iiø-V7 i');
 pair('chorus','Unexpected tonic','IVmaj7 V7 vi7 III7 vi7 II7 ii7-V7 Imaj9','iv7 V7 bVImaj7 bIIImaj7 iv7 bVI7 V7 i9');
 pair('chorus','Answer in minor','vi7 III7 vi7 I7 IVmaj7 iv6 ii7-V7 I6','bIIImaj7 bVII7 bIII6 bVImaj7 iv7 iiø V7b9 i');
 pair('chorus','Up the staircase','ii7 iii7 IVmaj7 #ivo7 I/V VI7 ii9-V7 Imaj7','iv7 i/V bVImaj7 bVII7 bIIImaj7 iv6 iiø-V7 i6');
 pair('chorus','Over the bass','IVmaj7 I/III ii7 V9 iii7 VI7 ii7-V7 I6','bVImaj7 i/V iv7 bIIImaj7 iiø V7 i6 i');
 pair('chorus','Gentle landing','ii9 V13 Imaj9 I6','iv6 iiø-V7 i9 i6');
 pair('chorus','Small cadence','IVmaj7 iv6 ii7-V7 I6','bVImaj7 iv7 iiø-V7 i');
 pair('pre bridge','A question','vi7 III7 vi7 I7','bIIImaj7 bVII7 bIIImaj7 I7');
 pair('pre bridge','Secondary dominant','iii7 VI7 ii7 V7b9','iv7 bVImaj7 iiø V7b9');
 pair('pre bridge','Climbing bass','ii7 iii7 IVmaj7 V7','iv i/V bVImaj7 V7');
 pair('pre bridge','An open ending','IVmaj7 iv6 I/III VI7','bVImaj7 bVII7 bIIImaj7 I7');
 pair('pre bridge','Turn to the fourth','Imaj7 v7-I7 IVmaj7 iv6','i7 v7-I7 iv7 iv6');
 pair('pre bridge','Circle back','vi7 II7 ii9 V7sus4-V7','bVImaj7 bIII/V iv6 V7sus4-V7');
 pair('solo','Round trip','I6 VI7 ii9 V7 iii7-VI7 ii7-V7 Imaj7 I7','i7 bVI7 iiø V7 i-I7 iv7 iiø-V7 i');
 pair('solo','Requinto over a pedal','I IV/I I6 VI7 ii7 V9 Imaj7 ii7-V7','i iv/I i6 I7 iv7 bVImaj7 iiø V7');
 pair('solo','Singing bass','I6 I7/bVII IV/VI iv6/bVI I/V VI7 ii7-V7 I6','i i7/bVII bVImaj7 i/V iv6 iiø V7b9 i');
 pair('solo','Into the chorus','IVmaj7 iv6 iii7 VI7 ii9 V7 I6 I7','iv7 bVII7 bIIImaj7 bVImaj7 iiø V7b9 i I7');
 pair('solo','A new reply','iii7 VI7 ii7 V7','bVImaj7 iv6 iiø V7');
 pair('solo','Four-bar turn','Imaj7 vi7 ii9-V7 I6','i9 bVImaj7 iv7-V7 i6');
 pair('outro','Tonic sixth','ii9 V13 Imaj7 I6','iiø V7b9 i9 i6');
 pair('outro','Plagal farewell','IVmaj7 iv6 I/V Imaj7','iv7 iv6 i/V i');
 pair('outro','One last suspension','ii7 V7sus4 V7 Imaj9','iiø V7sus4 V7b9 i9');
 pair('outro','Half step home','IVmaj7 iv6 bII7 I6','iv7 iiø bII7 i6');
 pair('outro','Bass resolves','I/III IVmaj7 ii7-V9 I6','i/bIII iv7 iiø-V7 i');
 pair('outro','A final turn','Imaj7 VI7 ii7-V7 I69','i6 bVI7 V7b9 i');
 B.offers=(g,mode)=>progressions.filter(p=>p.m===mode&&p.use.split(' ').includes(g));
 B.choose=function(mode,chosen,seed,lens={}){
   const result={},used=new Set();
   for(const group of ['verse','chorus','intro','pre','bridge','solo','outro']){
     if(chosen?.[group]&&chosen[group]!=='auto'){result[group]=chosen[group];used.add(result[group]);continue}
     const n=lens?.[group]||(['verse','chorus','solo'].includes(group)?8:4);
     let list=D.songgen.progsFor(D.STYLES.Bolero,group,mode);
     // Preserve the previous vocabulary, with no fixed favourite. Use a full arc when it fits.
     const hash0=hash(seed,mode+group),match=list.filter(p=>n%p.c.split(' ').length===0);
     if(match.length)list=match;
     const full=list.filter(p=>p.c.split(' ').length===n);
     if(full.length&&hash0%5!==0)list=full;
     const fresh=list.filter(p=>!used.has(p.c));if(fresh.length)list=fresh;
     const row=list[hash(seed,'choose'+mode+group)%list.length];
     result[group]=row.c;used.add(row.c);
   }
   return result;
 };
 // Natural syllable lengths, measured in seconds, converted to the same 1/6 tick grid as the score.
 // A short line leaves a breath for the requinto rather than stretching the article or pronoun.
 B.enabled=o=>o?.genre==='Bolero'&&!o.ref&&!o.director?.enabled&&!o.lyricSheet;
 const brief=new Set('de del se le les mi mis su sus a al ya y en por que los las la el un una unos unas para te o ni si me con tu tus lo'.split(' '));
 function unstressed(u){return brief.has((u.word||'').toLowerCase())}
 // Do this after the initial quantization. A grid snap must not shift the accent to a weak syllable.
 function wordPulse(line,widths,low,seconds){
   for(let a=0,b;a<line.length;a=b){
     b=a+1;
     while(b<line.length&&line[b].index>0)b++;
     if(b===a+1||unstressed(line[a]))continue;
     const j=line.slice(a,b).findIndex(u=>u.stress===1);
     if(j<0)continue;
     const s=a+j;
     for(let i=a;i<b;i++){
       if(i===s)continue;
       const unit=Math.round(.056*seconds);
       const take=Math.min(widths[i]-low[i],Math.ceil((widths[i]+unit-widths[s])/2));
       if(take>0){widths[i]-=take;widths[s]+=take}
       if(widths[i]>=widths[s]&&widths[s]<seconds*.42){
         const donor=[a-1,b].find(k=>line[k]&&!line[k].lineEnd&&unstressed(line[k])&&widths[k]>low[k]);
         if(donor!=null){const extra=Math.min(widths[donor]-low[donor],widths[i]+unit-widths[s]);widths[donor]-=extra;widths[s]+=extra}
       }
     }
   }
 }
 // On a Spanish word ending in a weak syllable, sustain its stressed nucleus and release
 // the remaining syllable briefly. Do not move the next phrase, clip or measure.
 B.peakWord=function(line,getUnit,seconds,available,tick){
   const units=line.map(getUnit),end=units.length-1;
   if(!line.length||units.some(u=>!u||u.extend))return null;
   let k=end;
   while(k>0&&end-k<2&&units[k].index&&!units[k].stress)k--;
   if(!units[k].stress||unstressed(units[k]))return null;
   const n=line[k],tail=line.slice(k+1),last=line[end];
   const slack=Math.floor((available-Math.min(.18/tick,1)-last.start-last.dur)*6+1e-5)/6;
   const more=Math.min(Math.max(0,slack),Math.max(0,Math.round((seconds/tick-n.dur)*6)/6));
   n.dur+=more;
   for(const note of tail)note.start+=more;
   return n;
 };
 B.rhythm=function(line,span,kind,row,song){
   const o=song.gen?.opts,caribe=o?.lyricLanguage==='es-419'&&D.latin?.pr10?.(o.realisticSinger,o.esDiction);
   const grid=6,budget=Math.floor(span*grid+1e-6),hz=song.tempo/15*grid;
   const seed=hash(song.gen.seed,kind+'|'+row),hook=kind==='chorus';
   const last=line.length-1;
   let heavy=line.findLastIndex(u=>u.stress);
   if(heavy<last-2||heavy<0)heavy=last;
   const tempo=bound(Math.sqrt(78/song.tempo),.86,1.12);
   const rubato=[1,.91,1.08,1.02,.96,1.07,.95][seed%7]*tempo*(hook?1.05:1);
   const beats=[[1,.94,1.06,.96],[1.16,.91,.92,1.07],[.9,1.12,1,.93],[.94,.91,1.12,1.06]][(seed>>>3)%4];
   const low=[],aim=[];
   for(const [i,u] of line.entries()){
     const ph=globalThis.SpanishLyrics.word(u.word)[u.index];
     const onset=ph?.onset?.length||0,close=ph?.coda?.length||0;
     const weak=unstressed(u)||!u.stress&&u.syllabic==='single';
     const consonant=ph?.onset?.[0];
     const attack=consonant==='x'||consonant==='r'?.044:consonant==='b'?.022:0;
     const difficult=.030*Math.max(0,onset-1)+.034*close+attack;
     let t=(.218+difficult+(weak?-.017:u.stress?.146:.002))*rubato*beats[i%4];
     // El acento también se expresa con intensidad. Reservar el sostén para la cadencia.
     if(caribe){
       const nextWord=line[i+1]&&!line[i+1].index;
       const motion=(weak?-.013:u.stress?.041:0)+(nextWord?.024:0);
       t=(.218+difficult+motion)*rubato*beats[i%4];
     }
     if(line[i+1]?.breakBefore)t+=.072;
     if(i===heavy){
       const normal=caribe?(heavy<last?.36:.45):heavy<last?.46:.71;
       t=Math.max(t,(normal+[.03,.14,.32,.44,.20,.06][(seed>>>5)%6]+(hook?.18:0))*tempo);
     }else if(i===last)t=Math.max(t,(caribe?.23+.035*((seed>>>7)%4):.32+.075*((seed>>>7)%4))*tempo);
     low.push(Math.ceil((.165+difficult+Math.min(1,onset)*.019)*hz-1e-6));
     aim.push(t*hz);
   }
   const sum=a=>a.reduce((tot,n)=>tot+n,0);
   if(sum(low)>budget)return null;
   const delay=[0,0,1,1.5,2,2,3,4][(seed>>>9)%8]*grid;
   const pickup=Math.min(delay,Math.max(0,budget-sum(low)-grid*2));
   const breath=Math.min(Math.max(0,budget-pickup-sum(low)),(1+seed%3)*grid);
   const goal=Math.min(budget-pickup-breath,Math.max(sum(low),Math.round(sum(aim)/3)*3));
   const widths=low.slice();
   for(let n=sum(low);n<goal;n++){
     let best=-Infinity,idx=0;
     for(let i=0;i<aim.length;i++){
       const score=(aim[i]-widths[i])/(.55*hz+aim[i]);
       if(score>best){best=score;idx=i}
     }
     widths[idx]++;
   }
   // Boundaries of accented words have a slight preference for an eighth or a triplet grid.
   const pts=[pickup];let cursor=pickup;
   for(let i=0;i<=last;i++){
     if(i<last){
       const group=line[i+1].stress?6:3;
       const delta=Math.round((cursor+widths[i])/group)*group-(cursor+widths[i]);
       if(widths[i]+delta>=low[i]&&widths[i+1]-delta>=low[i+1]){widths[i]+=delta;widths[i+1]-=delta}
     }
     cursor+=widths[i];pts.push(cursor);
   }
   wordPulse(line,widths,low,hz);
   for(let i=0;i<widths.length;i++)pts[i+1]=pts[i]+widths[i];
   return pts.map(x=>x/grid);
 };
 // Each contour describes an arch, not an absolute tune. Resolve strong syllables against
 // the actual chords, including substitutions, altered dominants and half-bar changes.
 const arcs=[
   [0,1,3,2,4,1,0,-2],[0,-1,0,3,5,4,2,0],[0,2,5,4,3,1,2,4],
   [1,0,-2,-1,2,3,2,0],[-2,0,1,0,3,5,3,1],[0,1,0,-2,0,3,4,2],
   [1,3,4,2,0,1,-1,-2],[0,0,2,1,4,3,6,4],[0,2,1,-2,-3,-1,2,0],
   [1,3,2,4,6,4,2,3],[0,-2,-1,0,3,1,-1,0],[0,1,3,1,-1,0,1,3]
 ];
 function singLine(row,ns,units,scope){
   const {seed,range,at,kind,home,peak,mode}=scope;
   const chorus=kind==='chorus',last=ns.length-1,bridge=kind==='bridge';
   let strong=units.findLastIndex(u=>u.stress);
   if(strong<Math.max(0,last-2))strong=last;
   const h=hash(seed,kind+':'+row);
   const arcId=hash(seed,kind+'|shape')%arcs.length;
   const wave=arcs[(arcId+(row%2===1?1+((h>>>4)%5):0))%arcs.length];
   const centre=home+((h>>>9)%4-2)+(chorus?3:bridge?2:0);
   const lift=peak?(mode==='dramatic'?4:2):0;
   const lo=range[0],hi=Math.min(range[1],home+(chorus?9:bridge?8:6)+lift);
   const flow=[];let paths=[{cost:0,notes:[],repeat:0}];
   for(let i=0;i<=last;i++){
     const n=ns[i],u=units[i],info=at(n.start+.04),tail=at(n.start+n.dur-.04);
     const accent=u.stress&&!unstressed(u),anchor=i===0||i===strong||i===last||accent||n.dur>=3.3||Math.abs(n.start%4)<.025;
     const end=i===last||i===strong;
     const sameWord=!!u.index;
     const f=i*7/Math.max(last,1),a=Math.floor(f);
     const shape=wave[a]+(wave[Math.min(7,a+1)]-wave[a])*(f-a);
     const reply=row%4===3?(h%4===1?1:-2):(h>>>13)%3-1;
     const target=bound(centre+shape*(chorus?1.21:1)+(end?reply:0)+lift*Math.sin(Math.PI*(i+.3)/(last+1))+(accent?.66:0)+(n._ref?.tech?.vocalClimax?1.28:0),lo,hi);
     const colors=D.maestro.colorTones(info.ch,info.scale);
     const crossing=tail.ch!==info.ch;
     const allowed=anchor?info.ch.core:info.scale;
     let best=[];
     for(let pitch=lo;pitch<=hi;pitch++){
       const degree=pc(pitch),chord=info.ch.core.includes(degree);
       if(!allowed.includes(degree)&&!(anchor&&!end&&info.ch.pcs.includes(degree)))continue;
       const dissonant=crossing&&!tail.ch.pcs.includes(degree);
       const arrival=info.ch.third===degree||info.ch.root===degree;
       const dest=Math.abs(target-pitch)*.84+(chord?0:colors.includes(degree)?.34:.64)+(end&&!arrival?.73:0)+
        (dissonant?4.8:0)+(!end&&pitch===info.ch.seventh?.17:0);
       for(const path of paths){
         const d=i?pitch-path.notes.at(-1):0,m=Math.abs(d),repeat=m===0?path.repeat+1:0;
         if(i&&repeat>2)continue;
         const prev=i>=2?path.notes.at(-1)-path.notes.at(-2):0;
         const motion=i?(m===0?(sameWord?.45:1.25)+repeat*.58:m===1?.05:m===2?.02:m===3?.36:m===4?.91:1.7+.92*(m-5)**2):0;
         const jump=sameWord&&m>=4?(m-3)*2.6:Math.abs(prev)>=4&&prev*d>0?1.45:0;
         const direction=i&&shape!==flow.at(-1)&&Math.sign(shape-flow.at(-1))!==Math.sign(d)?.62:0;
         const cost=path.cost+dest+motion+jump+direction;
         best.push({cost,notes:[...path.notes,pitch],repeat});
       }
     }
     if(!best.length)return null;
     best.sort((a,b)=>a.cost-b.cost);
     // Keep different destinations alive until the cost of each arrival is known.
     const seen=new Set();paths=[];
     for(const p of best){
       const key=p.notes.at(-1)*4+p.repeat;
       if(!seen.has(key)){seen.add(key);paths.push(p)}
       if(paths.length>=13)break;
     }
     flow.push(shape);
   }
   return paths[0].notes;
 }
 B.voice=function(song,o,secs,t){
   if(!B.enabled(o)||!t?.lyrics?.enabled||t.lyrics.language!=='es-419'||D.barTicks(song)!==16||o.lyricsId==='off')return;
   const id=t.params?.vv?.voice;
   if(!D.latin.esOnly(id))return;
   const range=D.CONFIG_VV?.voices.find(v=>v.id===id)?.range||[48,69];
   const home=bound(['jose08','profunda02'].includes(id)?56:['tropical04','tropical06'].includes(id)?61:58,range[0]+4,range[1]-5);
   const H=D.maestro.harmony(song,D.noteIndex(song.key),song.scale),lastChorus=secs.findLast(s=>s.type==='chorus');
   const sc=D.scalePCs(song.key,song.scale==='major'?'Major':'Natural Minor'),seed=song.gen.seed;
   const at=tick=>{
     const ch=H.at(tick),shift=song.gen.modulated&&lastChorus&&tick>=lastChorus.start*16?song.gen.modulated:0;
     return {ch,scale:D.maestro.localScale(shift?sc.map(p=>pc(p+shift)):sc,ch)};
   };
   const link=new Map(t.lyrics.alignment.map(u=>[u.at,u]));
   const ns=D.store.trackNotes(t).sort((a,b)=>a.start-b.start),lines=[];
   const used=new Set();
   let peak=null;
   for(const s of secs){
     const group=ns.filter(n=>n.start>=s.start*16-.001&&n.start<(s.start+s.length)*16-.001);
     let row=0,buf=[],units=[];
     for(const n of group){
       const u=link.get(D.lyrics.key(n));
       if(!u||u.extend||!n._ref||used.has(n._ref)){buf=[];units=[];continue}
       buf.push(n);units.push(u);
       if(!u.lineEnd)continue;
       const accent=buf.some(x=>x._ref.tech?.vocalClimax);
       const pitches=singLine(row,buf,units,{seed,range,home,at,kind:s.type,peak:accent,mode:o.vocalArc});
       if(pitches){
         for(const [i,nn] of buf.entries()){
           const v=nn._ref,peakNote=v.tech?.vocalClimax;
           v.pitch=pitches[i];used.add(v);
           if(v._vocalArcBase)v._vocalArcBase.pitch=v.pitch;
           if(v._vocalArcApplied)v._vocalArcApplied.pitch=v.pitch;
           if(peakNote)peak={tick:nn.start,bar:Math.floor(nn.start/16)+1,midi:v.pitch,seconds:v.dur*15/song.tempo,section:s.name};
         }
         lines.push([s.start,row,buf.length]);
       }
       row++;buf=[];units=[];
     }
   }
   if(peak&&t.vocalArc)t.vocalArc.peak=peak;
   if(lines.length)song.gen.boleroVocal={version:1,lines:lines.length};
 };
})(window.SDAW);