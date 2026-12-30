// Instrumental statements and variations of the current song's own refrain.
(function(D){
 'use strict';
 const B=16, hash=(s,k)=>D.phrasing.hash(s,k);
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const pc=p=>(p%12+12)%12;
 const ranges={guitar:[55,83],sax:[52,75],flute:[63,88],violin:[60,86],piano:[58,85],cello:[46,67],brass:[57,78],keys:[58,80],reed:[55,77],synth:[57,81],strings:[55,78]};
 const note=(start,dur,pitch,vel,voice=0)=>({id:D.uid('n'),start,dur,pitch,vel:clamp(Math.round(vel),30,116),voice,tech:{}});
 // Find a singable two-bar cell. Prefer the refrain which preceded the break.
 // Work with copies of the sounding notes so linked patterns and lyric alignment stay intact.
 function theme(song,secs,sec,voice,lead,h,refrain=false){
   const partner=song.tracks.find(t=>t.styleTrack==='vox2');
   for(const t of [voice,partner,lead]){
     if(!t)continue;
     const ns=D.store.trackNotes(t).filter(n=>!n.tie&&n.dur>=.5)
       .sort((a,b)=>a.start-b.start||b.pitch-a.pitch);
     for(const part of ['chorus','verse','bridge','intro']){
       let best;
       for(const s of secs.filter(s=>s.type===part&&!s.coda)){
         const end=(s.start+s.length)*B;
         for(let bar=s.start;bar<s.start+s.length;bar+=2){
           const begin=bar*B;
           const line=ns.filter(n=>n.start>=begin&&n.start<Math.min(end,begin+2*B));
           const cells=[];
           for(const n of line){
             const at=Math.round(n.start-begin);
             if(at>=2*B||cells.at(-1)?.at===at)continue;
             cells.push({at,p:n.pitch+(refrain&&n.tech?.bend?Number(n.tech.bend)||0:0),d:n.dur});
             if(refrain&&n.lyricLineEnd&&cells.length>=4&&at>=12)break;
           }
           if(cells.length<3||!cells.some(n=>n.p!==cells[0].p))continue;
           const distinct=new Set(cells.map(n=>n.p)).size;
           const focus=refrain?((bar===s.start?3:0)+(cells[0].at<=3?4:0)+(cells.at(-1).at>=16?4:0)-Math.max(0,cells.length-10)):0;
           const score=focus+3*Math.min(4,distinct)+Math.min(6,cells.length)+(bar===s.start?3:0)
             +(cells[0].at<5?2:0)+(cells.at(-1).at>=B?2:0);
           if(!best||score>best.score)best={bar,score,cells,source:t.styleTrack};
         }
       }
       if(best)return best;
     }
   }
   // If there is no vocal or lead material outside this solo, build the subject on its harmony.
   const cells=D.phrasing.line(song,sec.start*B,2,h,58,76,76,'lead')
     .map(n=>({at:n.start-sec.start*B,p:n.pitch,d:n.dur}));
   return {cells,source:'harmony',bar:sec.start};
 }
 // Retain the rhythm and contour when the accompaniment under the hook changes.
 // Choose the complete path, so an isolated chord cannot force a jump into the next bar.
 function fit(events,lo,hi,at){
   let previous=[],lastAim;
   for(const e of events){
     const {ch,scale}=at(e.tick),strong=e.held||e.len>=4||e.tick%B===0;
     const pool=strong?ch.pcs:scale;
     const row=[];
     for(let p=lo;p<=hi;p++){
       if(!pool.includes(pc(p)))continue;
       const own=Math.abs(p-e.aim)*(e.theme?1.4:.8)+(strong&&!ch.core.includes(pc(p))?1.4:0);
       let parent=null,score=previous.length?Infinity:own;
       for(const x of previous){
         const step=p-x.p,want=clamp(e.aim-lastAim,-7,7);
         // A returning theme keeps the direction and size of its intervals.
         const contour=e.echo?1.35*Math.abs(step-want)+(step*want<0?6:step===0&&!want?-2.9:0):0;
         const cost=x.score+own+contour+.72*Math.abs(step-want)+Math.max(0,Math.abs(step)-6)*2.2+
           (step===0?(want||e.turn?4.5:2.9):step*want<0?2.4:0);
         if(cost<score){score=cost;parent=x}
       }
       row.push({e,p,score,parent});
     }
     previous=row;lastAim=e.aim;
   }
   for(let x=previous.reduce((a,b)=>b.score<a.score?b:a);x;x=x.parent)x.e.pitch=x.p;
 }
 // A repeated pitch can carry two syllables. When the same contour moves
 // to an instrument, connect the weaker attack with a neighbour instead.
 function connect(events,at,lo,hi){
   for(let j=1;j<events.length;j++){
     const e=events[j],prev=events[j-1];
     if(e.pitch!==prev.pitch||prev.tick+prev.len!==e.tick||e.run||prev.run)continue;
     const light=e.held||e.len>prev.len||e.tick%B===0?j-1:j;
     const x=events[light];
     if(x.held||x.tick%B===0)continue;
     const {ch,scale}=at(x.tick),a=events[light-1]?.pitch,b=events[light+1]?.pitch;
     const pool=x.len>=4?ch.pcs:scale;
     const dir=(b??x.pitch)-(a??x.pitch)<0?1:-1;
     for(const step of [dir,-dir,2*dir,-2*dir,3*dir,-3*dir,4*dir,-4*dir]){
       const p=x.pitch+step;
       if(p===a||p===b||p<lo||p>hi||!pool.includes(pc(p)))continue;
       if((a!=null&&Math.abs(p-a)>6)||(b!=null&&Math.abs(p-b)>6))continue;
       x.pitch=p;x.vel-=6;break;
     }
   }
 }
 // A fast passage is built backwards from its destination. The final pitch belongs to the
 // chord at the landing. Its scale changes on the exact tick of each passing harmony.
 function flourish(land,at,lo,hi,r,soul,quick){
   const rising=land.pitch>lo+12,sign=rising?1:-1;
   const patterns=soul?
     [[-4,-2,-1,-2,-3,-2,-1],[-3,-1,-2,-1,1,2,1],[-4,-3,-2,-1,1,2,1,-1],[-2,-3,-4,-3,-2,-1,1]]:
     [[-5,-4,-3,-2,-1],[-3,-4,-3,-2,-1,1],[-5,-4,-3,-2,-1,1,2,1],[-4,-3,-2,-1,-2,-1]];
   const path=patterns[r%patterns.length];
   const count=path.length;
   const size=count-quick/2;
   const run=[];
   let tick=land.tick-size,prev;
   for(const [i,step] of path.entries()){
     const scale=at(tick).scale,pool=[];
     for(let p=lo;p<=hi;p++)if(scale.includes(pc(p)))pool.push(p);
     const root=D.maestro.nearest(land.pitch,scale,lo,hi);
     const ix=pool.indexOf(root);
     const idx=clamp(ix+sign*step,0,pool.length-1);
     let pitch=pool[idx];
     if(prev===pitch||i===count-1&&pitch===land.pitch){
       pitch=pool.filter(p=>p!==prev&&p!==land.pitch).sort((a,b)=>Math.abs(a-pitch)-Math.abs(b-pitch))[0];
     }
     const len=i>=count-quick?.5:1;
     run.push({tick,len,pitch,run:true,vel:land.vel-17+14*i/count});
     tick+=len;prev=pitch;
   }
   return run;
 }
 function articulate(notes,t,kind,h,o,at,start){
   const extra=[];
   if(t.type==='guitar')D.fixStrings(notes,'guitar');
   for(const [i,n] of notes.entries()){
     const prev=notes[i-1],r=hash(h,300+i),held=n.dur>=5;
     if(held&&!['piano','keys','synth','reed'].includes(kind)&&o.melody?.vibrato!==false&&(r%3!==1||n.vel>=92))n.tech.vib=true;
     if(t.type==='guitar'){
       if(!prev)continue;
       const diff=n.pitch-prev.pitch,gap=n.start-prev.start-prev.dur;
       const linked=gap<.01&&diff!==0&&Math.abs(diff)<=3;
       if(linked&&prev.dur<=1&&n.dur<=2&&i%3!==0){
         const fret=prev.fret+diff;
         if(fret>0&&fret<=Math.min(CONFIG.guitar.frets,/nylon|classical/i.test(t.instrument)?18:22)&&prev.fret>0){
           n.string=prev.string;n.fret=fret;
           n.tech[diff>0?'h':'p']=true;
         }
       }else if(held&&!/nylon|classical/i.test(t.instrument)&&diff>=1&&diff<=5&&n.fret>=3&&o.melody?.bends&&r%3===0){
         const d=diff===1?1:2;
         n.fret-=d;n.pitch-=d;n.tech.bend=d;n.tech.bendType='up';
       }else if(held&&linked&&n.string===prev.string&&o.melody?.slides!==false){
         n.tech.slide='legato';n.tech.slideInterval=diff;n.tech.slideTime=.09;
       }
     }else if(['piano','keys','reed'].includes(kind)&&held&&n.pitch>62&&(i===0||r%3!==2)){
       // A quiet sixth or third below the melody leaves space for bass and accompaniment.
       const ch=at(start+n.start).ch;
       const d=[9,8,4,3,7].find(d=>ch.pcs.includes(pc(n.pitch-d)));
       if(d&&ch.pcs.includes(pc(n.pitch)))extra.push(note(n.start,n.dur,n.pitch-d,n.vel-23,1));
     }else if(['sax','brass'].includes(kind)&&held&&r%4===0&&o.melody?.slides!==false)n.tech.slide='inBelow';
   }
   return notes.concat(extra).sort((x,y)=>x.start-y.start||x.voice-y.voice);
 }
 const pulse=[[0,4,7,10],[0,3,6,8,10],[1,4,6,9,12],[0,6,8,11],[2,4,7,8,12],[0,3,4,6,10,12]];
 const swing=[[0,3,5,7,10],[0,3,6,7,10,14],[1,4,7,9,11],[0,4,6,9,10,13],[2,5,6,8,11],[0,3,7,8,10]];
 const bolero=[[0,3,6,8,11,14],[0,4,6,9,10,12],[0,3,4,6,10],[1,3,6,8,12,14],[0,2,5,6,8,12],[0,6,8,10,11,13]];
 const offbeat=[[0,3,6,10,12],[2,4,6,9,12,14],[0,3,4,7,10,14],[0,2,6,9,12],[0,4,6,10,14],[2,3,6,7,10,12]];
 const drive=[[0,2,4,6,10,12],[0,4,6,8,9,12],[0,2,3,6,8,10,14],[0,3,4,8,12],[0,4,7,8,11,14],[0,2,6,8,10,12]];
 // Preserve the actual onsets of the quotation. Insert a neighbour or a passing
 // tone into long vowels, rather than speeding the whole refrain up.
 function decorate(beats,min,r){
   const added=new Set();
   while(beats.length<min){
     const cuts=beats.slice(0,-1).map((x,i)=>({x,width:beats[i+1]-x})).sort((a,b)=>b.width-a.width);
     const cut=cuts[0];
     if(!cut||cut.width<3){
       const tail=beats.at(-1);
       if(tail>10||beats.length>=4&&tail>=7)break;
       added.add(tail+3);beats.push(tail+3);continue;
     }
     const pos=cut.x+cut.width-((r&1)||cut.width<=4?1:2);
     added.add(pos);beats.push(pos);beats.sort((x,y)=>x-y);
   }
   return added;
 }
 // A nylon-guitar answer includes a lower voice on selected accents. Search
 // actual strings, leaving the melody, slurs and the player's position intact.
 function doubles(notes,t,at,start,h,full){
   const extra=[],tuning=CONFIG.guitar.tuning;
   const lastFret=/nylon|classical/i.test(t.instrument)?18:CONFIG.guitar.frets;
   let next=0;
   for(const [i,n] of notes.entries()){
     if(n.start<next||n.dur<(full?3:1)||n.tech.h||n.tech.p||n.tech.slide||n.tech.bend)continue;
     const ch=at(start+n.start).ch;
     if(!ch.pcs.includes(pc(n.pitch)))continue;
     const r=hash(h,i+81),tones=[n];
     const triple=n.pitch>=65&&n.dur>=2&&(full?r%4===0:r%2===0);
     const target=triple?3:2;
     for(let j=n.string-1;j>=0&&j>=n.string-3&&tones.length<target;j--){
       const choices=[];
       for(let f=Math.max(0,n.fret-4);f<=Math.min(lastFret,n.fret+4);f++){
         const p=tuning[j]+f,d=n.pitch-p;
         if(!ch.pcs.includes(pc(p))||p<48||p>tones.at(-1).pitch-3||tones.some(x=>pc(x.pitch)===pc(p)))continue;
         if(tones.some(x=>f&&x.fret&&Math.abs(x.fret-f)>3))continue;
         choices.push({p,f,cost:Math.abs(f-n.fret)+([3,4,8,9].includes(d)?0:4)});
       }
       const pick=choices.sort((a,b)=>a.cost-b.cost)[0];
       if(!pick)continue;
       const x=note(n.start,n.dur,pick.p,n.vel-(tones.length===1?14:20),1);
       x.string=j;x.fret=pick.f;tones.push(x);extra.push(x);
     }
     if(tones.length>1)next=n.start+(full?9+(r%12):8);
   }
   return notes.concat(extra).sort((a,b)=>a.start-b.start||b.pitch-a.pitch);
 }
 function harmony(song,secs){
   const H=D.maestro.harmony(song,D.noteIndex(song.key),song.scale);
   const scale=D.scalePCs(song.key,song.scale==='minor'?'Natural Minor':'Major');
   const shift=song.gen?.modulated||0,lastHook=secs.findLast(s=>s.type==='chorus');
   return tick=>{
     const ch=H.at(tick),moved=shift&&lastHook&&tick>=lastHook.start*B;
     return {ch,scale:D.maestro.localScale(moved?scale.map(p=>pc(p+shift)):scale,ch)};
   };
 }
 function family(t){
   const s=t.instrument;
   return t.type==='guitar'?'guitar':/sax/i.test(s)?'sax':/flute|piccolo/i.test(s)?'flute':
     /violin|fiddle/i.test(s)?'violin':/cello/i.test(s)?'cello':/strings?|viola/i.test(s)?'strings':
     /trumpet|brass|trombone|horn/i.test(s)?'brass':/piano|rhodes/i.test(s)?'piano':
     /accordion|melodica|harmonica|clarinet/i.test(s)?'reed':/organ|vibraphone|harp/i.test(s)?'keys':'synth';
 }
 const P=D.phrasing;
 P.family=family;
 // One subject per generated lead. Take a two-bar phrase from this song
 // before changing any clips. Keep its anacrusis, accents and cadence.
 P.guitarSubject=function(song,secs,lead){
   const vocal=song.tracks.find(t=>t.styleTrack==='vox');
   const motif=theme(song,secs,secs[0],vocal,lead,hash(song.gen.seed,41),true);
   const cells=[];
   for(const n of motif.cells){
     // Thin a run to the accented line. Burst notes remain in the player's solo.
     if(n.at>=31||n.at<0)continue;
     const last=cells.at(-1),separation=motif.cells.length>12?3:2;
     if(last&&n.at-last.at<separation){
       if(n.at%4===0&&last.at%4&&last.at!==motif.cells[0].at)cells[cells.length-1]=n;
     }else cells.push(n);
   }
   if(cells.length<3||cells[0].at>7||cells.at(-1).at<10||new Set(cells.map(n=>n.p)).size<2)return;
   return {...motif,cells};
 };
 P.guitarStatement=function(song,o,secs,sec,t,subject,answer){
   const start=sec.start*B,at=harmony(song,secs),h=hash(o.seed,sec.start+71);
   const cells=subject.cells,solo=sec.type==='solo';
   const nylon=/nylon|classical/i.test(t.instrument);
   const lo=nylon?56:53,hi=nylon?79:83;
   const move=at(start+cells[0].at).ch.root-at(subject.bar*B+cells[0].at).ch.root;
   const mean=cells.reduce((sum,n)=>sum+n.p,0)/cells.length;
   const higher=secs.some(s=>s.type==='solo'&&s.start+Math.min(s.length,4)<=sec.start);
   const center=solo?(answer?73:higher?72:68):sec.type==='intro'?65:68;
   const transpose=move+12*Math.round((center-mean-move)/12);
   const events=cells.map((c,i)=>{
     const tick=start+c.at,span=(cells[i+1]?.at??2*B)-c.at,last=i===cells.length-1;
     const len=last?Math.min(span-1,Math.max(4,Math.min(10,Math.round(c.d)+2))):
       span>6?Math.min(span-1,Math.max(4,Math.round(c.d))):span;
     let aim=c.p+transpose;
     if(answer&&last){
       const target=at(tick).ch.core,shared=target.filter(p=>at(start+2*B).ch.pcs.includes(p));
       aim=D.maestro.nearest(aim,shared.length?shared:target,lo,hi);
     }
     const vel=(solo?89:sec.type==='intro'?77:84)+(c.at%4===0?5:0)+
       Math.round(7*Math.sin(Math.PI*i/cells.length))-(last?5:0);
     return {tick,len,aim:clamp(aim,lo,hi),held:i===0||last,theme:true,echo:true,vel};
   });
   fit(events,lo,hi,at);
   const line=events.map(e=>note(e.tick-start,e.len,e.pitch,e.vel));
   let notes=articulate(line,t,'guitar',h,o,at,start);
   if(o.genre==='Country'||o.genre==='Chuck Berry'){
     notes=doubles(notes,t,at,start,h,true);
     for(const n of notes)if(n.voice)n.vel-=6;
   }
   return notes;
 };
 P.instrumentTheme=function(song,o,secs,sec,voice,lead,t,kind,seed,ordinal=0,calls=[]){
   const h=hash(seed,sec.start+41),soul=o.genre==='Romantic Soul Ballad',romance=o.genre==='Bolero';
   const opening=sec.type==='intro',solo=sec.type==='solo',wind=['sax','flute','brass','reed'].includes(kind);
   const start=sec.start*B,bars=sec.length;
   const nylon=kind==='guitar'&&/nylon|classical/i.test(t.instrument);
   const [lo,hi]=nylon?[59,80]:ranges[kind],base=(lo+hi)/2;
   const at=harmony(song,secs);
   const motif=theme(song,secs,sec,voice,lead,h);
   const source=motif.cells,mean=source.reduce((s,n)=>s+n.p,0)/source.length;
   const origin=12*Math.round((base-mean-2)/12);
   const peak=bars<=2?0:clamp(Math.round(bars*(.50+((h>>>7)%4)*.06)),1,bars-2);
   const flights=new Set();
   const canRun=o.melody?.fast!==false;
   if(canRun&&(solo||romance&&opening&&bars>=4))flights.add(peak);
   if(canRun&&solo&&bars>=8&&(!romance||h%2))flights.add(Math.max(2,peak-3));
   if(canRun&&solo&&bars>=11)flights.add(bars-2);
   const groove=romance?bolero:soul?swing:/latin|reggae|bossa|funk|bachata|cumbia|salsa|merengue/i.test(o.genre)?offbeat:
     /rock|metal|country/i.test(o.genre)?drive:pulse;
   const events=[],landings=[];
   const count=source.length;
   for(let b=0;b<bars;b++){
     const tick=start+b*B,r=hash(h,b+13),last=b===bars-1;
     const arc=1-Math.abs(b-peak)/(b<=peak?peak||1:bars-peak);
     const volume=(opening?65:72)+arc*(solo?24:15)+(ordinal?3:0)+(soul?1:0)-(nylon?(solo?21:10):0);
     const register=clamp(base-5+arc*(solo?10:6)+(ordinal?2:0),lo+5,hi-4);
     const quote=b<2||b>=Math.max(3,bars-2);
     const cell=source.filter(n=>Math.floor(n.at/B)===(b%2));
     const flight=flights.has(b);
     const shape=cell.length>=2&&cell[0].at%B<6?cell.map(n=>n.at%B):null;
     // Statement, response, development and return. Preserve the singer's
     // pickup in the middle; leave a full resolution before the voice re-enters.
     const replay=quote&&shape&&(!solo||b!==1)&&!(b>=2&&b%2===1);
     let beats=replay?shape:[...groove[r%groove.length]];
     if(!flight&&beats[0]>1){
       const shift=beats[0]-b%2;
       beats=beats.map(x=>x-shift);
     }
     if(!flight&&beats.at(-1)<8)beats.push(10+(r%3));
     if(last&&!flight){
       const finish=[7,8,10,10,12][(h>>>12)%5];
       beats=[...beats.filter(x=>x<finish-1),finish];
       if(beats.length===1)beats.unshift(0);
     }
     if(flight)beats=[0,kind==='flute'||(r&1)?10:12];
     const turns=flight?new Set():decorate(beats,romance?5:4,r);
     const invert=b>=2&&!quote&&((h>>>6)+b)%4===0;
     let j=0;
     for(const [i,pos] of beats.entries()){
       const land=flight&&i===1,final=last&&i===beats.length-1;
       const span=(beats[i+1]??B)-pos;
       const release=i===beats.length-1&&!flight&&!last&&((b&1)||wind)?Math.min(span-1,1+r%2):0;
       const len=span-release,turn=turns.has(pos);
       const ref=cell[j]||source[(b*2+j)%count];
       const offset=clamp(ref.p-mean,-7,7);
       let aim=quote&&b<2?ref.p+origin:register+(invert?-1:1)*offset;
       if(solo&&b===1)aim=register+offset*.75;
       if(turn){
         const old=events.at(-1).aim,dir=Math.sign(aim-old);
         aim=old+(Math.abs(aim-old)>=4?dir*2:((r+i)%2?2:-2));
       }
       else j++;
       if(land)aim=b===peak?(opening?base+5:hi-3):register+2;
       if(flight&&!land)aim=(events.at(-1)?.aim??base)+2;
       if(final){
         const next=at(tick+B).ch,home=at(tick+pos).ch;
         const shared=home.core.filter(p=>next.core.includes(p));
         const target=events.at(-1)?.aim??base;
         aim=D.maestro.nearest(clamp(target+(r%2?2:-3),lo+4,hi-5),
           shared.length&&r%3?shared:home.core,lo,hi);
       }
       const e={tick:tick+pos,len,aim:clamp(aim,lo,hi),held:land||final,theme:quote,turn,
         vel:volume+(land?8:final?-6:turn?-10:i===0?3:(r+i*5)%9-5)};
       events.push(e);
       if(land)landings.push(e);
     }
   }
   fit(events,lo,hi,at);
   for(const e of landings){
     const quick=song.tempo>=108||opening?0:song.tempo<83&&!wind?4:2;
     const run=flourish(e,at,lo,hi,hash(h,e.tick),soul,quick);
     const before=events[events.indexOf(e)-1];
     before.len=run[0].tick-before.tick;
     if(Math.abs(before.pitch-run[0].pitch)>6)
       before.pitch=D.maestro.nearest((before.pitch+2*run[0].pitch)/3,at(before.tick).ch.core,lo,hi);
     events.push(...run);
   }
   // Only answer automatic, wordless calls in their rests. Leave the manual voice mode untouched.
   events.sort((x,y)=>x.tick-y.tick);
   connect(events,at,lo,hi);
   const pitches=[];
   for(const e of events){
     let x=e.tick,end=e.tick+e.len;
     for(const c of calls){
       const a=c.start-1,z=c.start+c.length+1;
       if(x<a)end=Math.min(end,a);
       else if(x<z)x=z;
     }
     if(end-x<.5||calls.length&&end-x<1&&!e.run)continue;
     const pitch=x===e.tick?e.pitch:D.maestro.nearest(e.pitch,at(x).ch.core,lo,hi);
     pitches.push(note(x-start,end-x,pitch,e.vel-(calls.length?10:0)));
   }
   let notes=articulate(pitches,t,kind,h,o,at,start);
   if(kind==='guitar'&&(romance||/bachata|country/i.test(o.genre))){
     notes=doubles(notes,t,at,start,h,true);
     // Keep the accent on the top voice without stacking full-strength plucks.
     for(let i=0;i<notes.length;){
       let j=i+1;
       while(j<notes.length&&notes[j].start===notes[i].start)j++;
       if(j>i+1)for(let n=i;n<j;n++)notes[n].vel=Math.max(30,notes[n].vel-(j-i===3?10:5));
       i=j;
     }
   }
   return {notes,themeBar:motif.bar+1,themeSource:motif.source};
 };
 // Echo the last sung interval into an actual vocal rest. Both singers of
 // a duet contribute to the silence mask. No vocal clips are moved.
 P.replies=function(song,o,secs,sec,track,vocals){
   const a=sec.start*B,z=a+B*sec.length,at=harmony(song,secs),gaps=[];
   const h=hash(o.seed,sec.start+712),latin=/bolero|bachata|latin/i.test(o.genre);
   let cursor=a,tail=[];
   for(const v of [...vocals,{start:z,dur:0}]){
     const from=Math.ceil((cursor+.25)*2)/2,until=Math.floor((v.start-.25)*2)/2;
     if(until-from>=2&&tail.length){
       const weight=Math.min(10,until-from)+((cursor-a)%32>18?1.5:0)+hash(h,gaps.length)%4;
       gaps.push({from,until,weight,tail:tail.slice(-4)});
     }
     cursor=Math.max(cursor,v.start+v.dur);
     tail.push(v);
   }
   const selected=[],cap=Math.max(1,Math.ceil(sec.length/4)+(h%3===0?1:0));
   for(const g of gaps.sort((u,v)=>v.weight-u.weight)){
     if(selected.length>=cap)break;
     if(selected.every(x=>Math.abs(x.from-g.from)>=B*1.55))selected.push(g);
   }
   const out=[];
   for(const [i,g] of selected.sort((u,v)=>u.from-v.from).entries()){
     const r=hash(h,i),len=Math.min(g.until-g.from,latin?11:9);
     const from=g.from+(g.until-g.from>14&&r%2?Math.floor((g.until-g.from-len)/2):0);
     const rhythm=len<3?[0,1]:len<5?[0,1,2]:len<7?[0,1,2,4]:
       (r%3===0?[0,2,3,4,6]:r%3===1?[0,1,3,5]:[0,2,4,5,6]);
     const last=g.tail.at(-1).pitch,degree=last-(g.tail.at(-2)?.pitch??last);
     const dir=degree?Math.sign(degree):r%2?1:-1;
     const start=last+12*Math.round(((latin?69:68)-last)/12);
     const shape=[[0,2,5,4,2],[0,3,2,-2,0],[0,-2,2,5,3],[0,2,0,-3,-5]][(r>>>4)%4];
     const events=rhythm.map((pos,j)=>({tick:from+pos,len:(rhythm[j+1]??len)-pos,
       held:j===0||j===rhythm.length-1,aim:start+dir*shape[j],vel:76+((r+j*7)%8)-(j===0?0:5)}));
     fit(events,57,79,at);
     const line=events.map(e=>note(e.tick-a,e.len,e.pitch,e.vel));
     const notes=articulate(line,track,'guitar',r,o,at,a);
     out.push(...(len<4||latin||r%3!==1?doubles(notes,track,at,a,r,false):notes));
   }
   return out;
 };
})(window.SDAW);