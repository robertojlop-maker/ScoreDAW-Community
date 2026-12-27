/* Soft orchestral openings for newly generated ballads. Written to ordinary
   patterns, using the actual harmony (including slash basses and key changes).
   Only these openings request the gradual instrumental build. */
(function(D){
  'use strict';
  const B=16,strings='String Ensemble',piano='Grand Piano',flute='Orchestral Flute';
  const openings={
    cinemaRise:'Cinematic strings · slow rise',
    pianoStill:'Quiet grand · string echoes',
    floatingFlute:'Floating flute · chamber strings'
  };
  const is=k=>Object.hasOwn(openings,k);
  const hash=(o,salt)=>D.phrasing.hash(o.seed,salt);
  function pick(o){
    // Keep the old seed mapping for all the other ideas.
    if(hash(o,1728)%100>=32)return null;
    const bag=o.genre==='Romantic Soul Ballad'
      ?['pianoStill','pianoStill','cinemaRise','floatingFlute']
      :['cinemaRise','cinemaRise','pianoStill','floatingFlute'];
    return bag[hash(o,1729)%bag.length];
  }

  // Each gesture has an arrival, a breath and a related answer. Heights are
  // targets, not fixed pitches. Even the answer follows the current chord.
  const gestures=[
    [[0,6,0],[6,2,3],[8,6,7],[18,4,5],[22,2,2],[24,6,0]],
    [[0,8,0],[10,2,-3],[12,3,2],[16,8,7],[25,5,4]],
    [[0,4,0],[4,7,5],[12,3,4],[18,2,0],[20,4,2],[24,7,7]],
    [[0,10,0],[10,2,2],[12,4,5],[16,6,3],[24,6,-2]],
    [[0,4,0],[6,6,7],[12,2,5],[16,4,3],[20,8,0]],
    [[0,6,0],[8,5,-3],[14,2,-1],[16,7,4],[24,2,7],[26,4,5]]
  ];
  const mod=n=>(n%12+12)%12;
  function harmony(song,at){
    const c=D.parseChord(song.chords.findLast(x=>x.tick<=at)?.name||song.key)||
            {root:0,intervals:[0,4,7]};
    const pcs=[...new Set(c.intervals.map(n=>mod(c.root+n)))];
    return {pcs,bass:c.bass??c.root};
  }
  function nearest(pcs,aim,lo,hi,prev,avoid=[]){
    let best=Infinity,pitch;
    for(let p=lo;p<=hi;p++){
      if(!pcs.includes(mod(p)))continue;
      const d=Math.abs(p-(prev??p));
      const cost=Math.abs(p-aim)+.22*d+Math.max(0,d-7)*.85+
        (avoid.includes(mod(p))?4.3:0);
      if(cost<best){best=cost;pitch=p;}
    }
    return pitch;
  }
  function spans(song,at,end){
    const ticks=[at,...song.chords.filter(c=>c.tick>at&&c.tick<end).map(c=>c.tick),end];
    for(let i=at+B;i<end;i+=B)ticks.push(i);
    const events=[...new Set(ticks)].sort((a,b)=>a-b);
    return events.slice(0,-1).map((start,i)=>({start,len:events[i+1]-start,...harmony(song,start)}));
  }
  function phrase(song,track,name,at,len,compose){
    const part=D.makePattern('notes',name,len,track.color);
    const arco=D.ensemble.active(track);
    const last=new Map();
    function play(start,dur,pitch,vel,voice=0,join=false){
      if(pitch==null||start>=len||dur<=0)return;
      const before=last.get(voice);
      dur=Math.min(len-start,dur);
      if(join&&before&&before.pitch===pitch&&before.start+before.dur===start&&
        before.dur+dur<=24&&Math.abs(before.vel-vel)<8){
        before.dur+=dur;return;
      }
      const n={id:D.uid('n'),pitch,start,dur,vel:Math.round(vel),voice,tech:arco?{arco:true}:{}};
      part.notes.push(n);last.set(voice,n);
    }
    compose(play,spans(song,at,at+len));
    if(!part.notes.length)return;
    // The strings have the entire stage here. Build bow pressure toward
    // the downbeat, then return to a quiet backing articulation in the verse.
    if(arco&&at===0&&song.gen.balladScene?.kind==='cinemaRise')
      for(const n of part.notes)n.vel=openingVelocity(n.vel,n.start,len);
    part.notes.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
    song.patterns.push(part);D.store.placePattern(track,part,at,len);
  }
  function openingVelocity(v,start,len){
    return Math.min(116,Math.round(v*(1.42+.65*start/len)));
  }
  function theme(song,scene,play,changes,lo,energy,delay){
    let prev;
    const length=changes.at(-1).start+changes.at(-1).len;
    const home=lo+6+scene.register;
    for(let at=0;at<length;at+=2*B){
      const answer=at!==0, lift=answer?scene.lift:0;
      const cell=gestures[scene.cell];
      for(const [i,[tick,gate,shape]] of cell.entries()){
        const start=at+tick;
        if(start<delay)continue;
        if(start>=length)break;
        const last=i===cell.length-1||at+cell[i+1][0]>=length;
        const hint=answer&&last?scene.landing:shape+lift;
        const h=harmony(song,start);
        let pitch=nearest(h.pcs,home+hint,lo,lo+16,prev);
        if(prev===pitch&&!last&&Math.abs(hint)>1){
          const other=h.pcs.filter(p=>p!==mod(prev));
          pitch=nearest(other,home+hint+(hint>0?2:-2),lo,lo+16,prev)??pitch;
        }
        let dur=Math.min(gate,length-start);
        // Carry a common tone, but give the new chord room when it changes.
        const boundary=changes.find(c=>c.start>start&&c.start<start+dur&&!c.pcs.includes(mod(pitch)));
        if(boundary)dur=boundary.start-start;
        const vel=energy+8*Math.sin(Math.PI*start/length)+(shape>=5?4:0)-(last?6:0);
        play(start,dur,pitch,vel,0,lo>61);
        prev=pitch;
      }
    }
  }
  function open(song,o,secs,specs,player,kind){
    const end=secs[0].length*B,grand=kind==='pianoStill',wind=kind==='floatingFlute';
    const scene=song.gen.balladScene={kind,cell:hash(o,1730)%gestures.length,
      register:hash(o,1731)%4,lift:2+hash(o,1732)%4,landing:[-2,0,3,5][hash(o,1733)%4]};
    const stringTrack=player(song,specs,strings,'harmony',o);
    scene.strings=stringTrack.id;
    scene.openingId=song.sections[0].id;
    if(stringTrack.styleTrack.startsWith('ballad-')||!grand&&!wind)
      stringTrack.params.sectionPreset=wind?'chamber':grand?'warm':'cinema';
    const names=song.gen.balladOpening=[strings];
    const bowDelay=grand?Math.min(B+(hash(o,1734)%3)*2,end-B/2):0;
    const long=kind==='cinemaRise';
    if(grand||wind){
      const inst=grand?piano:flute;
      const t=player(song,specs,inst,grand?'harmony':'melody',o);
      names.push(inst);
      if(wind)scene.wind=t.id;
      phrase(song,t,grand?'Intro · quiet grand':'Intro · flute',0,end,(play,changes)=>{
        const wait=wind?Math.min([4,8,12,16][scene.register],end-B/2):0;
        if(wind){
          const voice=song.tracks.find(x=>x.styleTrack==='vox'),lead=song.tracks.find(x=>x.styleTrack==='lead');
          const line=D.phrasing.instrumentTheme(song,o,secs,secs[0],voice,lead,t,'flute',o.seed);
          for(const n of line.notes)if(n.start>=wait)play(n.start,n.dur,n.pitch,n.vel*.74);
          return;
        }
        theme(song,scene,play,changes,61,57,wait);
        let prev;
        for(const {start,len,bass,pcs} of changes){
          // Open left hand, separated from the high melody.
          const low=nearest([bass],44,37,51,prev);
          play(start,Math.max(1,len-2),low,49+8*start/end,2);
          const inner=nearest(pcs,55,Math.max(49,low+5),60,null,[bass]);
          if(inner!=null&&len>=6)play(start+(start===0||scene.cell%2?0:2),len-3,inner,44+7*start/end,1);
          prev=low;
        }
      });
    }
    phrase(song,stringTrack,long?'Intro · cinematic rise':grand?'Intro · string echoes':'Intro · chamber strings',0,end,(play,changes)=>{
      let bassPrev,innerPrev,topPrev;
      for(const {start,len,bass,pcs} of changes){
        const ratio=start/end,edge=start+len;
        const low=nearest([bass],long?43:47,36,53,bassPrev);
        const inner=nearest(pcs,54+3*ratio,Math.max(low+4,48),64,innerPrev,[bass]);
        const outer=nearest(pcs,62+4*ratio,Math.max(56,(inner??low)+3),long?65:70,topPrev,[bass,mod(inner)]);
        const v=(long?52:wind?43:35)+(long?11:8)*Math.sin(Math.PI*ratio);
        if(!grand)play(start,len,low,v-1,3,true);
        const from=Math.max(start,bowDelay,long?Math.min(8,end/4):0);
        if(from<edge)play(from,edge-from,inner,v-4,2,true);
        const topFrom=Math.max(from,long?Math.min(B,end/2):grand?bowDelay+4:4);
        if(topFrom<edge)play(topFrom,edge-topFrom,outer,v-6,1,true);
        bassPrev=low;innerPrev=inner;topPrev=outer;
      }
      if(long)theme(song,scene,play,changes,66,52,Math.min([16,12,8,16][scene.register],end-B/2));
    });
  }

  // A thread from the opening returns under the hook. Its new harmony and
  // slower rhythm let the lead own the high, sustained notes.
  function returnOfTheme(song,t,scene,at,len,full,sung){
    phrase(song,t,full?'Strings · final lift':'Strings · first lift',at,len,(play,changes)=>{
      let body,inner,top;
      const melody=gestures[scene.cell];
      for(const {start,len:gate,bass,pcs} of changes){
        const pos=start-at,r=pos/len,cycle=pos%(B*2);
        const shape=melody.findLast(n=>n[0]<=cycle)[2];
        body=nearest(pcs,51+r*3,46,57,body,[bass]);
        inner=nearest(pcs,61+r*2,Math.max(56,body+4),67,inner,[mod(body)]);
        const aim=64+scene.register+shape+(full?3:0);
        top=nearest(pcs,aim,Math.max(63,inner+3),77,top,[mod(body),mod(inner)]);
        const strength=(full?66:51)+12*Math.sin(Math.PI*r*.9)-(sung?6:0);
        if(full)play(pos,gate,body,strength-5,2,true);
        play(pos,gate,inner,strength-2,1,true);
        if(top!=null){
          const answer=cycle===0&&full&&gate>=12;
          const wait=answer?0:!full&&pos===0?Math.min(4,gate/2):0;
          play(pos+wait,answer?8:gate-wait,top,strength,0,true);
          if(answer){
            const second=nearest(pcs,aim+melody[Math.floor(melody.length/2)][2],
              Math.max(63,inner+3),77,top);
            if(second!=null)top=second;
            play(pos+8,gate-8,top,strength-3,0,true);
          }
        }
      }
    });
  }

  function build(song,o,secs){
    const scene=song.gen.balladScene;
    if(!scene||secs.length<2)return;
    const t=song.tracks.find(v=>v.id===scene.strings);
    const lead=song.tracks.find(v=>v.styleTrack==='vox');
    const peak=lead?.vocalArc?.peak?.tick;
    const refrain=secs.findLast(x=>x.type==='chorus'&&!x.coda);
    const climax=secs.find(x=>['bridge','chorus'].includes(x.type)&&
      peak>=x.start*B&&peak<(x.start+x.length)*B)||refrain;
    if(!climax)return;
    const first=secs.find(x=>x.type==='verse'),pre=secs.find(x=>x.type==='pre');
    scene.climax=climax.start+1;
    const dropped=new Set();
    const clear=(tr,at,len)=>{
      for(const c of tr.clips)if(c.start<at+len&&c.start+c.len>at)dropped.add(c.patternId);
      D.store.carve(tr,at,len);
    };
    const free=(tr,at,len)=>!tr.clips.some(c=>c.start<at+len&&c.start+c.len>at);
    const directed=x=>D.songgen.planActive({[x.type]:o.leadPlan?.[x.type]});
    if(first&&first.length>=4&&!directed(first)&&first.start===secs[0].length){
      // Let the harmony carry the first line before introducing the pulse.
      const foundation=song.tracks.filter(v=>['piano','aguitar'].includes(v.styleTrack))
        .flatMap(v=>D.store.trackNotes(v));
      const drums=song.tracks.find(v=>v.styleTrack==='drums');
      const bass=song.tracks.find(v=>v.styleTrack==='bass');
      const count=Math.min(Math.floor(first.length/2),2+hash(o,1735)%3);
      // Carry a quiet inner line over the bar line as the opening solo
      // recedes. Leave the bass register free when the rhythm section enters.
      const start=first.start*B;
      if(free(t,start,2*B)){
        phrase(song,t,'Strings · into the verse',start,2*B,(play,changes)=>{
          let held;
          for(const {start:at,len,bass,pcs} of changes){
            const pos=at-start;
            held=nearest(pcs,56-pos/10,49,62,held,[bass]);
            play(pos,pos+len>=2*B?len-2:len,held,39-pos/4,2,false);
            if(pos<B)play(pos,len,nearest(pcs,63,Math.max(59,held+3),70,null,[mod(held)]),32,1);
          }
        });
      }
      for(let b=0;b<count;b++){
        const at=(first.start+b)*B;
        if(!foundation.some(n=>n.start<at+B&&n.start+n.dur>at))continue;
        if(drums)clear(drums,at,B);
        if(bass&&b<(scene.kind==='cinemaRise'?2:1))clear(bass,at,B);
      }
    }
    // Write through unoccupied bars or the style's own sustained strings.
    // Preserve manual lead parts, alternative articulations and later fades.
    if(pre&&pre.start<climax.start&&!directed(pre)&&pre.length>=2){
      const at=(pre.start+pre.length-2)*B;
      if(free(t,at,2*B))returnOfTheme(song,t,scene,at,2*B,false,!!lead);
    }
    if(!directed(climax)){
      const at=climax.start*B,len=climax.length*B;
      if(free(t,at,len)||(t.styleTrack==='strings'&&t.play==='pad')){
        clear(t,at,len);
        returnOfTheme(song,t,scene,at,len,true,!!lead);
        scene.reprise=climax.start+1;
      }
    }
    if(dropped.size){
      for(const v of song.tracks)for(const c of v.clips)dropped.delete(c.patternId);
      song.patterns=song.patterns.filter(p=>!dropped.has(p.id));
    }
    // Existing section ramps preserve faders, automation and vocal balance.
    const levels=scene.levels={};
    for(const [i,x] of secs.entries()){
      const sec=song.sections[i];
      if(!sec||sec.start!==x.start||x.coda||directed(x)||x.start>=climax.start)continue;
      const r=x.start/climax.start;
      if(x.type==='verse')levels[sec.id]=x===first?-2.8:-2.3+1.2*r;
      if(x.type==='pre')levels[sec.id]=-2.5+1.6*r;
      if(x.type==='bridge')levels[sec.id]=-2.2;
      if(x.type==='chorus')levels[sec.id]=-1.9+1.25*r;
    }
  }
  function balance(song,t,role){
    const contour=song.gen?.balladScene?.levels;
    if(!contour||t.engine==='vozviva'||t.backing)return;
    const mix=t.mixLevel,scene=song.gen.balladScene,first=song.sections[0];
    if(first&&first.id===scene.openingId&&(t.id===scene.wind||t.id===scene.strings)){
      const wind=t.id===scene.wind;
      const change=wind?(mix.by==='measured'?-4:-10):scene.kind==='pianoStill'?-3:-2.5;
      mix.secDb??={};mix.secDb[first.id]=mix.roleDb+change;
    }
    if(!['drums','bass','band'].includes(role))return;
    for(const sec of song.sections){
      const delta=contour[sec.id];
      if(!Number.isFinite(delta))continue;
      mix.secDb??={};mix.secDb[sec.id]=mix.roleDb+delta;
    }
  }
  D.balladDynamics={openings,is,pick,open,build,balance,openingVelocity};
})(window.SDAW);
