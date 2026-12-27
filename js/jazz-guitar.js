/* Jazz fingerboard. Choose the thumb and melody together, then fill only
 * reachable strings. The same strings/frets are used in Score, Tab and Rig. */
(function(D) {
  'use strict';
  const J=D.jazzStudio, tuning=CONFIG.guitar.tuning, pc=n=>(n+120)%12;
  const costPitch=(a,b)=>Math.abs(a-b);
  const frets=Array.from({length:15},(_,i)=>{
    const pos=i+1;
    return tuning.map((base,string)=>[0,pos,pos+1,pos+2,pos+3].map(fret=>({fret,string,pitch:base+fret,pc:pc(base+fret)})));
  });
  const frames=frets.map((f,i)=>({pos:i+1,strings:f,bottom:f.slice(0,3).flat().filter(x=>x.pitch<=59),
    top:f.slice(2).flat().filter(x=>x.pitch>=54)}));
  const choices=new Map();
  function playable(ch,bass,top,octave) {
    const key=[ch.name,bass,top,octave?1:0].join('|');
    let pool=choices.get(key);
    if (pool) return pool;
    pool=[];
    for (const f of frames) {
      let low=null,high=null,cost=0;
      if (bass!=null) {
        let best=1e8;
        for (const n of f.bottom) {
          if (n.pc!==pc(bass)) continue;
          const v=costPitch(n.pitch,bass)*.69+(n.string===2&&n.pitch>54?1.3:0)+(n.fret===0?.18:0);
          if(v<best){low=n;best=v;}
        }
        if(!low)continue;
        cost+=best;
      }
      if (top!=null) {
        let best=1e8;
        for (const n of f.top) {
          if(low&&(low.string>=n.string || n.pitch<=low.pitch+4))continue;
          let v=costPitch(n.pitch,top)*2.4;
          if(v>0&&!ch.pcs.includes(n.pc))continue;
          if (octave) {
            const lo=f.strings[n.string-2]?.find(x=>x.pitch===n.pitch-12);
            if(!lo||low)continue;
          }
          v+=(n.string<3?1.1:0)+(n.fret===0?.16:0);
          if(v<best){high=n;best=v;}
        }
        if (!high)continue;
        cost+=best;
      }
      if(octave)low=f.strings[high.string-2].find(n=>n.pitch===high.pitch-12);
      pool.push({f,low,high,cost:cost+Math.abs(f.pos-5)*.035});
    }
    if (choices.size>3200) choices.clear();
    choices.set(key,pool);
    return pool;
  }
  // Minimise total changes of position over the phrase. A missed target is
  // more expensive than shifting the hand. Large jumps in fast figures cost more.
  function path(events,lastPos) {
    let previous=[{pos:lastPos,score:0}];
    for(const e of events) {
      let pool=playable(e.ch,e.bass?.pitch,e.top?.pitch,e.octave);
      if (!pool.length && e.octave) pool=playable(e.ch,null,e.top.pitch,false);
      if (!pool.length) throw new Error('Jazz guitar: no position for '+JSON.stringify([e.ch.name,e.top?.pitch,e.bass?.pitch]));
      const layer=[];
      for (const p of pool) {
        let best=1e8,parent;
        for (const prev of previous) {
          const d=Math.abs(prev.pos-p.f.pos);
          const shift=.24*d+Math.max(0,d-2)**2*(prev.e&&e.at-prev.e.at<=2?.23:.10);
          const v=prev.score+shift;
          if(v<best){best=v;parent=prev;}
        }
        const space=p.high?p.high.string-(p.low?.string??-1):0;
        const missing=Math.max(0,(e.fingers||1)-space);
        layer.push({score:best+p.cost+missing*.8,pos:p.f.pos,p,parent,e});
      }
      previous=layer;
    }
    let cursor=previous.reduce((a,b)=>a.score<b.score?a:b);
    const result=cursor.pos;
    while(cursor.e){cursor.e.place=cursor.p;cursor=cursor.parent;}
    return result;
  }
  function fill(e,held,prior) {
    const {low,high,f}=e.place, ch=e.ch;
    if(!high||e.octave||e.fingers<2)return [];
    const bass=low||held, start=bass?bass.string+1:0;
    const count=Math.min(e.fingers-1,bass?2:3);
    const options=[];
    for(let s=start;s<high.string;s++) {
      const row=f.strings[s].filter(x=>x.pitch>=Math.max(bass?bass.pitch+3:45,high.pitch-22)
        && x.pitch<=high.pitch-2 && x.pc!==high.pc&&x.pc!==bass?.pc&&ch.pcs.includes(x.pc));
      if(row.length)options.push(row);
    }
    let bestCost=0,best=[];
    const voicing=[];
    function extend(i,bottom) {
      if(voicing.length){
        let v=0;
        for(const n of voicing) {
          const interval=pc(n.pitch-ch.root);
          v-=ch.guides.includes(n.pc)?6.8:interval===0?(bass?1.1:4.7):interval===7?1.8:5.1;
          if(e.final&&ch.colours.includes(n.pc))v-=4;
          if(prior.length)v+=Math.min(8,...prior.map(q=>Math.abs(n.pitch-q)))*.23;
          if(n.fret===0)v+=.5;
        }
        if(v<bestCost){bestCost=v;best=voicing.slice();}
      }
      if(voicing.length===count)return;
      for(let s=i;s<options.length;s++) for(const n of options[s]){
        if(n.pitch<bottom+(bottom<51?4:2)||voicing.some(x=>x.pc===n.pc))continue;
        voicing.push(n);extend(s+1,n.pitch);voicing.pop();
      }
    }
    extend(0,bass?.pitch??39);return best;
  }
  // A new attack may interrupt a ringing note, never leave an impossible
  // stretch or two notes on a string in the resulting editable TAB.
  const canHold=(n,hand)=>!hand.some(k=>k.string===n.string||k.pitch===n.pitch||
    (k.fret&&n.fret&&Math.abs(k.fret-n.fret)>3))&&hand.length<4;
  J.finger=function(events,state) {
    if(!events.length)return [];
    state.pos=path(events,state.pos||5);
    const out=[];
    let ringing=[],prevTop;
    const hit=(e,n,src,voice,vel,tech={})=>{
      const note={pitch:n.pitch,fret:n.fret,string:n.string,voice,start:e.at,
        dur:src.dur,vel:Math.max(24,Math.min(121,Math.round(vel))),tech:{...tech}};
      if(src.tup)note.tup=3;
      out.push(note);return note;
    };
    for(const e of events) {
      const {low,high}=e.place;
      ringing=ringing.filter(n=>n.start+n.dur>e.at+.0001);
      const hand=[low,high].filter(Boolean);
      const held=ringing.find(n=>n.voice===1&&canHold(n,hand));
      const inner=fill(e,held,state.inner||[]);
      hand.push(...inner);
      for(const n of ringing){
        if (canHold(n,hand))hand.push(n);
        else n.dur=e.at-n.start;
      }
      const newNotes=[];
      if (low) {
        const src=e.bass||e.top;
        newNotes.push(hit(e,low,src,e.bass?1:0,e.bass?src.vel:src.vel-7,src.tech));
      }
      if(high) {
        const src=e.top;
        const top=hit(e,high,src,0,src.vel,src.tech);
        if(src.slur && prevTop && prevTop.string===top.string && prevTop.start+prevTop.dur>=top.start-.001 &&
            Math.abs(prevTop.pitch-top.pitch)<=3 && prevTop.pitch!==top.pitch)
          top.tech[prevTop.pitch<top.pitch?'h':'p']=true;
        prevTop=top;
        newNotes.push(top);
        if(inner.length) {
          state.inner=inner.map(x=>x.pitch);
          for (const n of inner)newNotes.push(hit(e,n,src,0,src.vel-(e.final?8:13),src.tech?.stacc?{stacc:true}:{}));
        }
      }
      if(newNotes.length>=3 && (e.final||e.top.dur>=3||e.top.tech?.stacc)){
        for(const n of newNotes)n.tech.strum='down';
      }
      ringing=ringing.filter(n=>n.start+n.dur>e.at+.0001).concat(newNotes);
    }
    return out;
  };
})(SDAW);
