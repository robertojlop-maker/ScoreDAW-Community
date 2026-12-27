/* Left hand. String zero is the lowest string in the ScoreDAW model.
   The generator and the left-hand panel share this physical feasibility test. */
(function(D){
 'use strict';
 const K=D.handKinematics,{contact,wire,place}=K,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const names=['','Índice','Medio','Anular','Meñique'];
 const valid=(n,t)=>Number.isInteger(n.string)&&t[n.string]!=null&&Number.isInteger(n.fret)&&n.fret>=0&&n.fret<=36&&t[n.string]+n.fret===n.pitch;

 // Every candidate is checked against the SAME joint solver used on screen.
 // Cache geometry by tuning width and string positions, never by note objects.
 const poses=new Map();
 function positions(notes,count=6){
  let key=count;
  const ff=[];
  let mask=0;
  for(const n of notes){
   if(n.string<0||n.string>=count||!Number.isInteger(n.string)||!Number.isInteger(n.fret)||n.fret<0||n.fret>36||mask&(1<<n.string))return [];
   mask|=1<<n.string;key+=(n.fret+1)*64**(n.string+1);
   if(n.fret)ff.push(n)
  }
  if(!ff.length)return [{groups:[],score:0}];
  const hit=poses.get(key);if(hit)return hit;
  ff.sort((a,b)=>a.fret-b.fret||a.string-b.string);
  const lowest=ff[0].fret,groups=[],out=[];
  function assign(i,used,cost){
   if(i===groups.length){
    const wrist=K.fit(groups,notes,count);
    if(!wrist)return;
    out.push({score:cost+wrist.score*.39,groups:groups.map(g=>({...g,x:wrist.points.find(q=>q.i===g.finger).x})),wrist});return
   }
   const g=groups[i],bar=g.hi-g.lo;
   for(let f=1;f<=4;f++){
    if(used&(1<<f))continue;
    // The index can hold a full or partial barre. Only permit a short,
    // flat ring barre as the second one. Never bridge with the little finger.
    if(bar&&f!==1&&(f!==3||bar>2||!i))continue;
    if(f===1&&g.fret!==lowest)continue;
    let extra=bar?(f===1?1.4+bar*.09:5.6):0;
    if(g.lo===0&&f===4)extra+=ff.length>1?10:1.7;
    if(g.lo===0&&f===3)extra+=1.1;
    if(g.fret===1&&f!==1)extra+=.8;
    if(g.lo===count-1&&f===1&&ff.length>1)extra+=.3;
    for(let j=0;j<i;j++){
      const h=groups[j],df=f-h.finger,dx=contact(g.fret)-contact(h.fret);
      if(dx>0&&df<0||dx===0&&df<0&&g.lo-h.hi<2||dx>(df===1?(h.finger===1?68:56):df===2?94:104)){extra=Infinity;break}
      if(dx===0&&df<0)extra+=6;
      if(dx===0&&Math.abs(df)>1)extra+=1.4;
      if(df===1&&dx>34)extra+=(dx-34)*.24;
      if(df===2&&dx>63)extra+=(dx-63)*.17;
      if(dx>86)extra+=(dx-86)*.24
    }
    if(!Number.isFinite(extra))continue;
    g.finger=f;assign(i+1,used|(1<<f),cost+extra)
   }
  }
  function split(i){
   if(i===ff.length){assign(0,0,0);return}
   if(groups.length===4)return;
   const n=ff[i];
   for(let j=i;j<ff.length&&ff[j].fret===n.fret;j++){
    const end=ff[j].string;
    if(j>i&&notes.some(k=>k.string>n.string&&k.string<end&&k.fret<n.fret))break;
    groups.push({fret:n.fret,lo:n.string,hi:end});split(j+1);groups.pop()
   }
  }
  if(contact(ff.at(-1).fret)-contact(lowest)<=104)split(0);
  out.sort((a,b)=>a.score-b.score);
  if(poses.size>8192)poses.clear();
  poses.set(key,out);
  return out
 }
 function fingers(notes,base,previous,held,slots,count){
  let answer=null;
  for(const pos of positions(notes,count)){
   let score=pos.score;
   for(const g of pos.groups){
    const f=g.finger,prev=previous.find(p=>p.finger===f);
    score+=Math.abs(g.fret-base-(f-1))*(pos.groups.length===1?2.2:1.1);
    if(prev)score+=.18*Math.min(6,Math.abs(g.fret-prev.fret)+Math.abs(g.lo-prev.lo));
    for(const k of held)if(k.fret===g.fret&&k.string>=g.lo&&k.string<=g.hi&&k.finger!==f)score+=80
   }
   if(!slots&&answer&&score>=answer.score)continue;
   const grip={score,groups:pos.groups.map(g=>({...g})),wrist:pos.wrist};
   if(slots)slots.push(grip);
   if(!answer||score<answer.score)answer=grip
  }
  return answer
 }
 function solve(source,tuning,prev={},hint=null){
  const home=hint??prev.base??1, notes=[],todo=[],occupied=new Set(),max=Math.max(24,window.CONFIG?.guitar?.frets||0);
  const sorted=source.slice().sort((a,b)=>b.start-a.start||b.pitch-a.pitch);
  let omitted=0,adjusted=false;
  for(const n of sorted){
    if(!Number.isInteger(n.pitch)){omitted++;continue}
    if(valid(n,tuning)&&!occupied.has(n.string)){
      occupied.add(n.string);notes.push({string:n.string,fret:n.fret,pitch:n.pitch,tech:n.tech||{},start:n.start,dur:n.dur})
    }else if(valid(n,tuning)&&notes.some(m=>m.string===n.string&&m.start>n.start+.0001)){
      // A later attack on the same written string releases the earlier one.
      continue
    }else todo.push(n)
  }
  let options=todo.map(n=>({n,at:tuning.map((v,s)=>({string:s,fret:n.pitch-v,pitch:n.pitch,tech:n.tech||{},start:n.start,dur:n.dur})).filter(k=>!occupied.has(k.string)&&k.fret>=0&&k.fret<=max)}))
   .sort((a,b)=>a.at.length-b.at.length);
  if(options.length>6){omitted+=options.length-6;options=options.slice(0,6)}
  let best=null,tries=0;
  function choose(i,miss){
    if(tries>160||best&&miss>best.missed)return;
    if(i<options.length){
      const o=options[i];
      for(const p of o.at){
       if(occupied.has(p.string))continue;
       occupied.add(p.string);notes.push(p);choose(i+1,miss);notes.pop();occupied.delete(p.string)
      }
      if(!best||best.missed>miss)choose(i+1,miss+1);
      return
    }
    tries++;
    const ff=notes.filter(x=>x.fret).map(x=>x.fret),lo=ff.length?Math.min(...ff):home,hi=ff.length?Math.max(...ff):home;
    const base=clamp(Math.round(home),Math.max(1,hi-3),Math.max(lo,hi-3,1));
    const held=(prev.notes||[]).filter(p=>p.finger&&notes.some(n=>n.start===p.start&&n.string===p.string&&n.fret===p.fret));
    const shape=fingers(notes,base,prev.groups||[],held,null,tuning.length);
    const score=miss*10000+(shape?shape.score:5000)+Math.abs(base-home)*1.32+(hi-lo)*.43;
    if(!best||best.score>score)best={base,score,missed:miss,groups:shape?.groups||[],wrist:shape?.wrist,stretch:!shape,notes:notes.slice()}
  }
  choose(0,0);
  const r=best;
  for(const n of r.notes){
    const g=r.groups.find(g=>g.fret===n.fret&&n.string>=g.lo&&n.string<=g.hi);
    n.finger=n.fret?(g?.finger||null):0
  }
  r.adjusted=!!todo.length;r.missed+=omitted;return r
 }
 // Index attacks and releases once, without scanning the whole song per frame.
 function index(raw,tune){
  const events=new Map(), starts=[], rows=[];
  function bucket(t){if(!events.has(t))events.set(t,{on:[],off:[]});return events.get(t)}
  for(const n of raw){
    if(!Number.isFinite(n.start)||!(n.dur>0)||!Number.isFinite(n.dur))continue;
    bucket(+n.start.toFixed(5)).on.push(n);bucket(+(n.start+n.dur).toFixed(5)).off.push(n)
  }
  const held=new Set(),times=[...events.keys()].sort((a,b)=>a-b);
  for(const t of times){
    const {on,off}=events.get(t);for(const n of off)held.delete(n);
    for(const n of on){
      if(valid(n,tune))for(const p of held)if(p.start<n.start&&valid(p,tune)&&p.string===n.string)held.delete(p);
      held.add(n)
    }
    if(on.length)starts.push(t);
    rows.push({time:t,source:[...held],attack:on.length>0})
  }
  return {rows,starts}
 }
 function before(arr,t,get=x=>x){
   let l=0,h=arr.length;
   while(l<h){const m=(l+h)>>1;if(get(arr[m])<=t+.00001)l=m+1;else h=m}
   return l-1
 }
 // Choose fingers over a complete passage so a sustained bass stays
 // anchored and scales can prepare the next note before it sounds.
 function planPassage(table,tune,tempo=120){
  const rows=table.rows;
  let layer=null,base=1,last=-Infinity;
  function finish(){
    if(!layer)return;
    let q=layer.reduce((a,b)=>a.cost<=b.cost?a:b);
    while(q){q.row.pose=q.state;q=q.link}
    layer=null
  }
  for(const r of rows){
    if(!r.attack)continue;
    const notes=r.source;
    if(notes.some(n=>!valid(n,tune))){finish();continue}
    const slots=positions(notes,tune.length);
    if(!slots.length){finish();continue}
    const frets=notes.filter(n=>n.fret).map(n=>n.fret);
    if(!frets.length)continue;
    base=frets.length>1?Math.min(...frets):clamp(base,Math.max(1,frets[0]-3),frets[0]);
    const sec=(r.time-last)*15/tempo;
    if(sec>1.6)finish();
    const budget=21+900*sec;
    const options=[];
    for(const grip of slots){
      const g=grip.groups,w=grip.wrist;
      const state={base,groups:g,wrist:w,adjusted:false,stretch:false,missed:0,score:grip.score,notes:notes.map(n=>{
        const group=g.find(v=>v.fret===n.fret&&n.string>=v.lo&&n.string<=v.hi);
        return {pitch:n.pitch,string:n.string,fret:n.fret,tech:n.tech||{},start:n.start,dur:n.dur,finger:group?.finger||0}
      })};
      let cost=Infinity,link=null,extra=grip.score;
      for(const f of g)extra+=Math.abs(f.fret-base-f.finger+1)*.6;
      if(layer)for(const before of layer){
        const old=before.state,dx=Math.abs(old.wrist.x-w.x),over=Math.max(0,dx-budget);
        let value=before.cost+extra+dx*.055+Math.abs(old.wrist.y-w.y)*.04+Math.abs(w.yaw-old.wrist.yaw)*2+over*over*.15;
        if(value>=cost)continue;
        let swap=false;
        for(const n of state.notes){
          if(!n.finger)continue;
          const h=old.notes.find(p=>p.string===n.string);
          if(!h)continue;
          if(h.start===n.start&&h.fret===n.fret&&h.finger!==n.finger){value+=500;swap=true}
          else if(h.finger===n.finger&&h.fret!==n.fret&&!n.tech.slide)value+=n.tech.h||n.tech.p?50:Math.max(0,4-sec*8)
        }
        if(value<cost){cost=value;link=before;state.substitution=swap;state.excess=over}
      }
      options.push({state,cost:layer?cost:extra,link,row:r})
    }
    layer=options;last=r.time
  }
  finish();
  let prev;
  for(const r of rows){
    if(!r.pose&&!r.attack&&prev&&r.source.length){
      const notes=prev.notes.filter(n=>r.source.some(x=>n.start===x.start&&n.string===x.string&&n.pitch===x.pitch));
      const groups=prev.groups.filter(g=>notes.some(n=>n.finger===g.finger));
      if(notes.length===r.source.length)r.pose={...prev,groups,notes,excess:0,substitution:false}
    }
    prev=r.pose
  }
  table.planned=true
 }
 function pose(table,i,tune){
  const empty={base:1,groups:[],notes:[],missed:0};
  if(i<0||!table.rows[i])return empty;
  if(!table.planned)planPassage(table,tune,table.tempo||D.store?.song?.tempo||120);
  const row=table.rows[i];if(row.pose)return row.pose;
  let prev=empty;
  // Bounded lookbehind also supports jumping to a bar in a long solo.
  let j=i;
  while(j>0&&i-j<12&&!table.rows[j-1].pose)j--;
  if(j>0)prev=table.rows[j-1].pose?.prior||table.rows[j-1].pose||empty;
  for(;j<=i;j++){
    const r=table.rows[j];
    if(r.pose){prev=r.pose;continue}
    if(!r.source.length){r.pose={...empty,base:prev.base,prior:prev};continue}
    let hint=prev.base;
    const ff=r.source.filter(n=>valid(n,tune)&&n.fret).map(n=>n.fret);
    if(ff.length===1){
     const near=[ff[0]];
     for(let z=j+1;z<table.rows.length&&z<=j+8;z++){
       const a=table.rows[z];if(a.time-r.time>10)break;
       if(!a.attack)continue;
       const next=a.source.filter(n=>valid(n,tune)&&n.fret).map(n=>n.fret);
       if(Math.max(...near,...next)-Math.min(...near,...next)>3)break;
       near.push(...next)
     }
     hint=clamp(hint,Math.max(1,Math.max(...near)-3),Math.min(...near));
     if(!prev.groups.length&&Math.min(...near)>hint+1)hint=Math.min(...near)-1
    }else if(ff.length>1)hint=Math.min(...ff);
    r.pose=solve(r.source,tune,prev,hint);
     // A released finger must not force the remaining fingers to change names.
    if(!r.attack&&prev.groups.length&&!r.pose.stretch){
      const rest=prev.groups.filter(g=>r.pose.notes.some(n=>g.fret===n.fret&&n.string>=g.lo&&n.string<=g.hi));
      if(r.pose.notes.every(n=>!n.fret||rest.some(g=>g.fret===n.fret&&n.string>=g.lo&&n.string<=g.hi))){
       r.pose.groups=rest;r.pose.wrist=prev.wrist;r.pose.base=prev.base;
       for(const n of r.pose.notes)if(n.fret)n.finger=rest.find(g=>g.fret===n.fret&&n.string>=g.lo&&n.string<=g.hi).finger
      }
    }
    prev=r.pose
  }
  return row.pose
 }
 // Some imported/generated tabs ask for incompatible simultaneous reaches.
 // Search alternate strings for the SAME pitches within a single hand span.
 function alternateExact(shape,tune){
  if(!shape.stretch||shape.missed)return shape;
  const pitches=shape.notes.slice().sort((a,b)=>a.pitch-b.pitch);
  let best=null;
  const max=Math.max(24,CONFIG.guitar.frets);
  for(let pos=1;pos<=max;pos++){
    const list=pitches.map(n=>tune.map((v,i)=>[i,n.pitch-v]).filter(([i,f])=>f===0||(f>=pos&&f<=pos+3&&f<=max)));
    if(list.some(x=>!x.length))continue;
    const chosen=[];
    function alloc(i,mask,edits){
      if(best&&edits*4>=best.cost)return;
      if(i===list.length){
        const next=solve(chosen,tune,{},pos);
        if(next.stretch||next.missed)return;
        const cost=edits*4+Math.abs(shape.base-pos)*.4+next.score*.35;
        if(!best||best.cost>cost)best={cost,next};
        return
      }
      for(const [s,f] of list[i]){
        if(mask&(1<<s))continue;
        chosen.push({...pitches[i],string:s,fret:f});
        alloc(i+1,mask|(1<<s),edits+(pitches[i].string!==s?1:0));chosen.pop()
      }
    }
    alloc(0,0,0)
  }
  return best?{...best.next,alternate:true}:shape
 }
 // When six independent voices cannot fit four fingers, keep bass and
 // melody and only omit doubled pitch classes, never a unique harmony note.
 function alternative(shape,tune){
  const exact=alternateExact(shape,tune);
  if(!exact.stretch||exact.missed)return exact;
  const sorted=shape.notes.slice().sort((a,b)=>a.pitch-b.pitch);
  let best=null;
  for(let drop=1;drop<=2&&drop<=sorted.length-2;drop++){
    for(let mask=2;mask<1<<(sorted.length-1);mask+=2){
      const subset=sorted.filter((n,i)=>!(mask&(1<<i)));
      if(sorted.length-subset.length!==drop||!sorted.every(n=>subset.some(q=>(n.pitch-q.pitch)%12===0)))continue;
      const next=alternateExact(solve(subset,tune),tune);
      if(!next.stretch&&!next.missed&&(!best||next.score<best.score))best={...next,reduced:drop}
    }
    if(best)return best
  }
  return exact
 }
 D.handPlan={wire,contact,place,planPassage,positions,valid,solve,index,before,pose,names,alternative}
})(window.SDAW);

