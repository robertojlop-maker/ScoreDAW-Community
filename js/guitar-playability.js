/* Post-arrangement guitar fingering. The actual notes stored in the score,
   the TAB, the audio engine and the left-hand guide must describe one take.
   Never runs on load/import. Planning is read-only until apply() is called. */
(function(D){
'use strict';
const P=D.handPlan,K=D.handKinematics,epsilon=.00001;
const tick=x=>+x.toFixed(5),pc=x=>(x%12+12)%12;
const cfg=()=>({tune:CONFIG.guitar.tuning,limit:CONFIG.guitar.frets||22});
function collect(song,track,select){
 const map=new Map(song.patterns.map(p=>[p.id,p])),events=new Map(),refs=new Map();
 for(const clip of track.clips){
  const p=map.get(clip.patternId),L=p?.length;
  if(clip.kind!=='pattern'||p?.kind!=='notes'||!L)continue;
  const offset=(clip.offsetTicks||0)%L,entries=[];
  for(const src of p.notes){
   if(!(src.start<L)||!(src.dur>0)||!Number.isFinite(src.pitch))continue;
   for(let r=((src.start-offset)%L+L)%L;r<clip.len-epsilon;r+=L){
    const start=tick(clip.start+r);
    const n={src,local:r,origin:clip.start,end:Math.min(clip.start+clip.len,start+L-src.start),start,pitch:src.pitch,dur:src.dur,string:src.string,fret:src.fret,
      tech:src.tech||{},tie:src.tie,voice:src.voice,editable:!select||!!select(start,clip,p)};
    entries.push(n);
    if(!events.has(start))events.set(start,[]);
    events.get(start).push(n)
   }
  }
  if(!refs.has(p))refs.set(p,[]);
  refs.get(p).push({clip,entries})
 }
 const timeline=[...events].sort((a,b)=>a[0]-b[0]).map(([at,list])=>({at,notes:list.sort((a,b)=>a.pitch-b.pitch)}));
 return {timeline,refs}
}
function finger(grip,n){
 return n.fret?grip?.groups.find(g=>g.fret===n.fret&&n.string>=g.lo&&n.string<=g.hi)?.finger:0
}
// Allow the left hand to move while an open string rings. Distances are
// in mm, measured from the last fretted attack, at the actual tempo.
function quality(notes,ctx){
 const variants=P.positions(notes,ctx.tune.length);
 let best=null;
 for(const grip of variants){
  const w=grip.wrist,last=ctx.last;
  const dx=w&&last?Math.abs(w.x-last.x):0;
  const over=Math.max(0,dx-ctx.travel);
  let score=grip.score*.24+over*over*.18+dx*.014;
  if(last&&w)score+=Math.abs(last.y-w.y)*.025+Math.abs(last.yaw-w.yaw)*.55;
  for(const h of notes){
   if(!h.fret)continue;
   const f=finger(grip,h);
   if(h.start<ctx.at-epsilon&&h.finger&&f!==h.finger)score+=38;
   if(h.link){
    if(h.link.string!==h.string)score+=28;
    else if((h.tech.h||h.tech.p)&&f===h.link.finger)score+=7
   }
   if(h.tech?.bend&&f===4)score+=.6
  }
  if(w&&ctx.future){
    const pre=Math.max(0,Math.abs(w.x-ctx.future.x)-ctx.future.travel);
    score+=Math.min(27,pre*.28)
  }
  if(!best||score<best.score)best={grip,score,over}
 }
 return best
}
function options(n,ctx,octaves,low,high){
 const a=[];
 for(let s=0;s<ctx.tune.length;s++){
  const from=ctx.tune[s],to=from+ctx.limit;
  for(let p=n.pitch+(octaves?12*Math.ceil((from-n.pitch)/12):0);p<=to;p+=12){
   if(!octaves&&p!==n.pitch)break;
   if(p<from||p<low||p>high)continue;
   const f=p-from;
   const price=(s!==n.string?2.5:0)+Math.abs(n.pitch-p)*.69+
     (f===0&&(n.tech.bend||n.tech.h||n.tech.slide==='inBelow')?16:0)+(n.tie&&n.link?.string!==s?32:0);
   a.push({string:s,fret:f,pitch:p,price})
  }
 }
 return a.sort((a,b)=>a.price-b.price||a.fret-b.fret)
}
function route(fresh,held,ctx,mode=0){
 const all=held.concat(fresh),count=ctx.tune.length;
 if(all.length>count)return null;
 const ok=all.every(n=>P.valid(n,ctx.tune)&&n.fret<=ctx.limit)&&new Set(all.map(n=>n.string)).size===all.length;
 let answer=null;
 if(ok&&!mode){
   const first=quality(all,ctx);
   if(first){
     answer={...first,notes:fresh};
     if(first.over===0&&first.score<6&&!fresh.some(n=>n.link&&n.link.string!==n.string||!n.fret&&(n.tech.bend||n.tech.h||n.tech.slide==='inBelow')))return answer
   }
 }
 const low=fresh[0].pitch,high=fresh.at(-1).pitch;
 const list=fresh.map((n,j)=>{
   const invert=!!mode&&j>0&&j+1<fresh.length&&!n.tie;
   return {n,a:options(n,ctx,invert,invert?low+1:low,invert?high-1:high)}
 }).sort((a,b)=>a.a.length-b.a.length);
 if(list.some(x=>!x.a.length))return answer;
 let mask=0,lo=Infinity,hi=0;
 for(const h of held){
  if(mask&(1<<h.string)||!P.valid(h,ctx.tune))return null;
  mask|=1<<h.string;
  if(h.fret){lo=Math.min(lo,h.fret);hi=Math.max(hi,h.fret)}
 }
 const batch=[];let visited=0;
 function assign(i,m,l,h,cost){
  if(visited>420||answer&&cost>answer.score)return;
  if(i===list.length){
    visited++;
    const q=quality(held.concat(batch),ctx);
    if(q&&(!answer||cost+q.score<answer.score))answer={...q,score:q.score+cost,notes:batch.map(x=>({...x}))};
    return
  }
  const {n,a}=list[i];
  for(const p of a){
   if(m&(1<<p.string))continue;
   const lower=p.fret?Math.min(l,p.fret):l,upper=Math.max(h,p.fret);
   if(upper-lower>3&&K.contact(upper)-K.contact(lower)>104)continue;
   if(mode&&batch.some(b=>b.pitch===p.pitch&&b.owner.pitch!==n.pitch))continue;
   batch.push({...n,owner:n,string:p.string,fret:p.fret,pitch:p.pitch});
   assign(i+1,m|(1<<p.string),lower,upper,cost+p.price);
   batch.pop()
  }
 }
 assign(0,mask,lo,hi,0);
 return answer
}

// Work from the outside voices inwards. First keep the exact registers.
// Then allow a different inversion of an inner voice or omit a unison /
// octave doubling. Never discard an independent chord tone in this search.
function voicing(fresh,held,ctx){
 const full=route(fresh,held,ctx);
 if(full)return full;
 let best=fresh.length>2?route(fresh,held,ctx,1):null;
 if(fresh.length<3)return best;
 const reduce=(ns,dropped,from)=>{
  if(dropped.length>3||dropped.length&&best?.score<dropped.length*15)return;
  for(let i=from;i<ns.length-1;i++){
   const n=ns[i];
   if(n.tie||!ns.some((x,j)=>i!==j&&pc(x.pitch)===pc(n.pitch)))continue;
   const next=ns.slice();next.splice(i,1);
   const omit=dropped.concat(n);
   const q=route(next,held,ctx)||route(next,held,ctx,1);
   if(q){
    const cost=q.score+omit.length*15;
    if(!best||cost<best.score)best={...q,score:cost,dropped:omit}
   }else reduce(next,omit,i)
  }
 };
 reduce(fresh,[],1);
 return best
}
function choose(fresh,held,ctx){
 // Keep ringing notes on their original strings whenever possible.
 const exact=route(fresh,held,ctx);
 if(exact)return exact;
 const loose=held.filter(n=>n.editable).sort((a,b)=>{
   const priority=h=>fresh.some(n=>n.pitch===h.pitch)?0:h.voice===1?2:1;
   return priority(a)-priority(b)||a.start+a.dur-b.start-b.dur
 });
 let best=null;
 if(held.length)best=voicing(fresh,held,ctx);
 // Re-articulation of the same pitch, or a new position that requires
 // lifting one finger. Keep the attacks intact and shorten only the tail.
 for(let k=1;k<=loose.length;k++){
   const released=loose.slice(0,k),keep=held.filter(n=>!released.includes(n));
   const q=voicing(fresh,keep,ctx);if(!q)continue;
   const score=q.score+released.reduce((v,h)=>v+(fresh.some(n=>n.pitch===h.pitch)?1:(h.voice===1?19:8)),0);
   if(!best||score<best.score)best={...q,score,released};
   if(best.score<=k*8)break
 }
 return held.length?best:voicing(fresh,held,ctx)
}
function applyChoice(q,held,ctx){
 for(const n of q.released||[])n.dur=tick(ctx.at-n.start);
 for(const n of q.dropped||[])n.omit=true;
 const ringing=held.filter(n=>!q.released?.includes(n)),added=[];
 for(const p of q.notes){
   const n=p.owner||p;
   n.pitch=p.pitch;n.string=p.string;n.fret=p.fret;
   added.push(n)
 }
 const active=ringing.concat(added);
 for(const n of active)n.finger=finger(q.grip,n);
 if(q.grip.wrist){ctx.last=q.grip.wrist;ctx.lastTime=ctx.at}
 return active
}
function technique(n){
 const t=n.tech;
 if(!t)return;
 if(t.h||t.p||t.slide==='legato'||n.tie){
   const b=n.link,ok=b&&!b.omit&&b.string===n.string&&b.start+b.dur>=n.start-.03;
   const slur=ok&&((t.h&&n.fret>b.fret)||(t.p&&n.fret<b.fret))&&Math.abs(n.fret-b.fret)<=5;
   if((t.h||t.p)&&!slur){n.tech={...t};delete n.tech.h;delete n.tech.p}
   if(t.slide==='legato'&&(!ok||!n.fret||!b.fret)){n.tech={...n.tech};delete n.tech.slide}
   if(n.tie&&(!ok||b.pitch!==n.pitch))n.tie=false
 }
 if(!n.fret&&(n.tech.bend||n.tech.slide==='inBelow')){
    n.tech={...n.tech};delete n.tech.bend;delete n.tech.bendType;
    if(n.tech.slide==='inBelow')delete n.tech.slide
 }
}
// Extremely dense input (more independent attacks than strings, for
// example). Carry the same pitches through an articulated broken chord.
// The lowest and highest notes remain on the beat together if feasible.
function breakChord(fresh,held,ctx,until){
 const pending=fresh.slice(),packs=[],fixed=held.filter(n=>!n.editable);
 while(pending.length){
   let batch=[pending.pop()];
   let q=route(batch,fixed,ctx);
   if(!q)return null;
   for(let j=0;j<pending.length;){
     const test=batch.concat(pending[j]).sort((a,b)=>a.pitch-b.pitch),cand=route(test,fixed,ctx);
     if(cand){batch=test;q=cand;pending.splice(j,1)}else j++
   }
   packs.push(q)
 }
 const gap=Math.min(2,until-ctx.at,...fresh.map(n=>n.dur));
 if(!(gap>epsilon))return null;
 const step=gap/packs.length,at=ctx.at;
 let active=held;
 for(let j=0;j<packs.length;j++){
   ctx.at=tick(at+j*step);
   const q=packs[j];q.released=active.filter(n=>n.editable);
   for(const p of q.notes){
     const n=p.owner||p;
     n.dur=tick(n.dur+at-ctx.at);n.start=ctx.at
   }
   active=applyChoice(q,active,ctx)
 }
 return active
}
function arrange(song,timeline){
 const tempo=song.tempo||120,ctx={...cfg(),lastTime:-Infinity};
 let active=[],previous=[],blocked=0,rolls=0;
 for(let j=0;j<timeline.length;j++){
   const {at,notes}=timeline[j];
   active=active.filter(n=>n.start+n.dur>at+epsilon);
   // Decimal triplets sometimes overrun the next attack by 0.001 ticks.
   // Snap only that numerical tail, not intentional polyphony.
   for(const n of active)if(n.editable&&n.start+n.dur-at<=.0011)n.dur=tick(at-n.start);
   active=active.filter(n=>n.start+n.dur>at+epsilon);
   const fresh=notes.filter(n=>n.editable),locked=notes.filter(n=>!n.editable);
   active.push(...locked);
   if(!fresh.length){
    const pos=P.positions(active,ctx.tune.length)[0];
    if(pos?.wrist){ctx.last=pos.wrist;ctx.lastTime=at}
    previous=notes;continue
   }
   for(const n of fresh){
     n.pitch=Math.round(n.pitch);
     while(n.pitch<ctx.tune[0])n.pitch+=12;
     while(n.pitch>ctx.tune.at(-1)+ctx.limit)n.pitch-=12;
     if(n.tech.h||n.tech.p||n.tie||n.tech.slide==='legato'){
       const from=previous.filter(p=>!p.omit&&(p.voice||0)===(n.voice||0)&&p.start+p.dur>=at-.03);
       n.link=from.find(p=>n.tie?p.pitch===n.pitch:p.string===n.string)||from.at(-1)
     }
   }
   fresh.sort((a,b)=>a.pitch-b.pitch);
   ctx.at=at;ctx.travel=21+Math.max(0,at-ctx.lastTime)*15/tempo*900;
   const next=timeline[j+1],nextFrets=next?.notes.filter(n=>n.fret>0)||[];
   ctx.future=nextFrets.length?{x:K.contact(Math.min(...nextFrets.map(n=>n.fret)))+17,
     travel:49+(next.at-at)*15/tempo*900}:null;
   const q=choose(fresh,active,ctx);
   if(q)active=applyChoice(q,active,ctx);
   else {
     const until=Math.min(next?.at??Infinity,...fresh.map(n=>n.end));
     const roll=breakChord(fresh,active,ctx,until);
     if(!roll){blocked++;active.push(...fresh)}
     else{active=roll;rolls++}
   }

   previous=fresh
 }
 return {blocked,rolls,shifts:refine(timeline,tempo,ctx)}
}
// Solve both sides of a quick run together. A one-note greedy move can
// trade an impossible change for the same jump one sixteenth later.
function quickRun(rows,k,tempo,ctx){
 let a=k-1,b=k;
 const independent=r=>r&&r.source.length<=4&&r.source.every(n=>n.editable&&n.start===r.time&&!n.tie)
   && !rows[r.idx+1]?.source.some(n=>r.source.includes(n));
 while(a>0&&k-a<5&&independent(rows[a-1])&&independent(rows[a]))a--;
 while(b+1<rows.length&&b-k<4&&independent(rows[b+1])&&independent(rows[b]))b++;
 a=Math.max(0,a-1);b=Math.min(rows.length-1,b+1);
 const jump=(x,y,i)=>Math.max(0,Math.abs(x-y)-21-(rows[i].time-rows[i-1].time)*15/tempo*900)**2;
 let layer=null,before=0;
 for(let i=a;i<=b;i++){
   const r=rows[i],ns=r.source,opts=[];
   if(i>a)before+=jump(rows[i-1].pose.wrist.x,r.pose.wrist.x,i);
   const vary=(i>a||a===0)&&(i<b||b===rows.length-1)&&independent(r);
   if(!vary)opts.push({x:r.pose.wrist.x,price:0});
   else{
    const used=[];
    function seek(j,mask,price){
     if(j<ns.length){
       const n=ns[j];
       for(const p of options(n,ctx,false,n.pitch,n.pitch)){
         if(mask&(1<<p.string))continue;
         used.push(p);seek(j+1,mask|(1<<p.string),price+p.price);used.pop()
       }
       return
     }
     for(const g of P.positions(used,ctx.tune.length)){
       if(g.wrist)opts.push({x:g.wrist.x,price:price+g.score*.12,tab:used.slice()})
     }
    }
    seek(0,0,0)
   }
   if(!opts.length)return false;
   for(const opt of opts){
    opt.score=Infinity;
    if(!layer){opt.score=opt.price;opt.loss=0;continue}
    for(const old of layer){
     const d=jump(old.x,opt.x,i),score=old.score+d*100+opt.price;
     if(score<opt.score){opt.score=score;opt.loss=old.loss+d;opt.prev=old}
    }
   }
   layer=opts
 }
 let pick=layer.reduce((a,b)=>a.score<b.score?a:b);
 if(pick.loss>=before-.00001)return false;
 let changed=false;
 for(let i=b;i>=a;i--,pick=pick.prev){
   if(pick.tab)pick.tab.forEach((p,j)=>{
     const n=rows[i].source[j];if(p.string!==n.string){n.string=p.string;n.fret=p.fret;changed=true}
   })
 }
 return changed
}
// Recheck consecutive positions using the exact grips that the panel
// will show. For a fast shift, either side of the change may have a
// better string. A tied or still-ringing sound must never teleport.
function refine(timeline,tempo,ctx){
 const raw=timeline.flatMap(row=>row.notes.filter(n=>!n.omit));
 let issues=0;
 for(let pass=0;pass<4;pass++){
   const table=P.index(raw.filter(n=>!n.omit),ctx.tune);
   P.planPassage(table,ctx.tune,tempo);
   const rows=table.rows.filter(r=>r.attack&&r.pose?.wrist);
   const budget=(r,s)=>21+900*(s.time-r.time)*15/tempo;
   rows.forEach((r,i)=>r.idx=i);
   let changed=0;issues=0;
   for(let k=1;k<rows.length;k++){
    const a=rows[k-1],b=rows[k],pose=b.pose;
    if(pose.substitution){
      for(const n of b.source){
        if(n.start>=b.time||!n.editable||!n.fret||n.tie||!a.source.includes(n))continue;
        if(finger(a.pose,n)!==finger(pose,n)){
          n.dur=tick(b.time-n.start);changed++
        }
      }
      continue
    }
    if(!(pose.excess>.001))continue;
    issues++;
    if(quickRun(rows,k,tempo,ctx)){changed++;k+=5;continue}
    let best=null;
    for(const idx of [k-1,k]){
      const row=rows[idx],left=rows[idx-1],right=rows[idx+1],start=row.time;
      const cost=x=>[left,right].reduce((sum,r)=>{
        if(!r)return sum;
        const d=Math.abs(x-r.pose.wrist.x);
        return sum+Math.max(0,d-(r===left?budget(r,row):budget(row,r)))**2*10+d*.02
      },0);
      const before=cost(row.pose.wrist.x);
      const later=rows[idx+1];
      for(const n of row.source){
        if(!n.editable||n.start!==start||n.tie||later?.source.includes(n))continue;
        const other=row.source.filter(q=>q!==n);
        for(const v of options(n,ctx,false,n.pitch,n.pitch)){
          if(v.string===n.string||other.some(u=>u.string===v.string))continue;
          const candidate=other.concat({...n,...v});
          for(const g of P.positions(candidate,ctx.tune.length)){
            if(!g.wrist)continue;
            if(other.some(h=>h.start<start&&finger(g,h)!==finger(row.pose,h)))continue;
            const gain=before-cost(g.wrist.x);
            if(gain>.1&&(!best||gain>best.gain))best={n,v,gain}
          }
        }
      }
    }
    if(!best&&pass<3){
      // For a leap to a full strum, release a redundant doubling and
      // retain both outer voices. Permit adjacent open strings to ring.
      for(const r of [b,a]){
        if(r.source.length<3||!r.source.every(n=>n.editable&&n.start===r.time&&!n.tie))continue;
        const ns=r.source.slice().sort((x,y)=>x.pitch-y.pitch);
        const last=r===b?a.pose.wrist:b.pose.wrist;
        const model={...ctx,at:r.time,last,travel:budget(a,b),future:null};
        for(const omit of ns.slice(1,-1)){
          if(!ns.some(q=>q!==omit&&pc(q.pitch)===pc(omit.pitch)))continue;
          const newGrip=route(ns.filter(q=>q!==omit),[],model);
          if(newGrip&&!newGrip.over){
            omit.omit=true;applyChoice(newGrip,[],model);changed++;break
          }
        }
        if(ns.some(n=>n.omit))break
      }
    }
    if(best){
      best.n.string=best.v.string;best.n.fret=best.v.fret;changed++;k++
    }
   }
   if(!changed)break
 }
 for(const n of raw)if(n.editable)technique(n);
 return issues
}

// Coalesce identical changes back into linked patterns. Fork only when
// another occurrence (or a track not being edited) needs different music.
function changes(n){
 const a=n.src,d={};
 if(!n.editable)return null;
 if(n.omit)return {omit:true};
 for(const k of ['pitch','string','fret','dur','tie','tech'])if(n[k]!==a[k]&&(k!=='tech'||JSON.stringify(a.tech||{})!==JSON.stringify(n.tech)))d[k]=n[k];
 const dt=tick(n.start-n.local-n.origin);
 if(Math.abs(dt)>epsilon)d.start=tick(a.start+dt);
 return Object.keys(d).length?d:null
}
function plan(song,track,select){
 const report={track:track?.name,attacks:0,notes:0,changed:0,moved:0,octaves:0,duplicates:0,released:0,ornaments:0,rolled:0,blocked:0};
 if(track?.type!=='guitar')return {report,apply(){}};
 const {timeline,refs}=collect(song,track,select);
 report.attacks=timeline.length;
 const r=arrange(song,timeline);
 report.shifts=r.shifts;report.blocked=r.blocked;report.rolled=r.rolls;
 const jobs=[];
 for(const [p,uses] of refs){
   const sets=new Map();
   for(const {clip,entries} of uses){
     const seen=new Map(),edits=new Map();
     let split=false;
     for(const n of entries){
       const diff=changes(n),sig=JSON.stringify(diff);
       report.notes++;
       if(seen.has(n.src)&&seen.get(n.src)!==sig)split=true;
       seen.set(n.src,sig);
       if(!diff)continue;
       edits.set(n.src,diff);report.changed++;
       if(diff.omit)report.duplicates++;
       if(diff.pitch!=null)report.octaves++;
       if(diff.fret!=null||diff.string!=null)report.moved++;
       if(diff.dur!=null)report.released++;
       if(diff.tech||diff.tie!=null)report.ornaments++
     }
     const key=split?clip:JSON.stringify([...edits].map(([n,d])=>[n.id,d]));
     if(!sets.has(key))sets.set(key,{clips:[],edits,entries,split});
     sets.get(key).clips.push(clip)
   }
   const other=song.tracks.some(t=>t!==track&&t.clips.some(c=>c.patternId===p.id));
   const shared=other||sets.has('[]');
   const batches=[...sets.values()].sort((a,b)=>+a.split-+b.split||b.clips.length-a.clips.length);
   for(const [j,b] of batches.entries()){
     if(!b.edits.size)continue;
     jobs.push({p,...b,clone:shared||j!==0||b.split})
   }
 }
 function apply(){
   if(report.blocked)return false;
   // Build every revision before touching the original (shared source).
   const ready=jobs.map(({p,clips,edits,entries,split,clone})=>{
     let notes;
     if(split){
       notes=entries.filter(n=>!n.omit).map(n=>({...n.src,...changes(n),start:tick(n.start-clips[0].start)}))
     }else{
       notes=p.notes.filter(x=>!edits.get(x)?.omit).map(x=>edits.has(x)?{...x,...edits.get(x)}:x)
     }
     notes.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
     if(!clone)return ()=>{p.notes=notes};
     const copy=D.deepCopy(p);copy.id=D.uid('pat');
     if(split)copy.length=clips[0].len;
     copy.notes=notes.map(n=>({...D.deepCopy(n),id:D.uid('n')}));
     return ()=>{
       song.patterns.push(copy);
       for(const c of clips){
         c.patternId=copy.id;
         if(split)c.offsetTicks=0
       }
       const s=D.store;
       if(s?.song===song&&s.sel.trackId===track.id&&s.sel.patternId===p.id&&clips.some(c=>s.sel.clipId===c.id||s.sel.cursor>=c.start&&s.sel.cursor<c.start+c.len))s.sel.patternId=copy.id
     }
   });
   for(const write of ready)write();
   return true
 }
 return {report,apply}
}
function repair(song,t,select){
 if(t?.type!=='guitar')return;
 const p=plan(song,t,select);
 if(!p.apply())D.toast?.('Hay notas sostenidas fuera de la selección. Revisa la pista completa desde Mano.');
 return p.report
}
function finish(song){
 for(const track of song.tracks)if(track.type==='guitar')repair(song,track);
 return song
}
function parts(song,t,sections,B){
 return repair(song,t,at=>sections.some(sec=>at>=sec.start*B-epsilon&&at<(sec.start+sec.length)*B-epsilon))
}
D.guitarPlay={plan,repair,finish,parts}
})(window.SDAW);
