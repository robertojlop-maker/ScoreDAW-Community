/* Original two-bar calls and answers. The head, pickup, bridge, trading
 * choruses, bass and release all read the same harmonic timeline. */
(function(D) {
  'use strict';
  const J=D.jazzStudio;
  const mod=J.pc=n=>((n%12)+12)%12, clip=J.clip=(x,a,b)=>Math.min(b,Math.max(a,x));
  const unique=a=>[...new Set(a)];
  const nearest=J.nearest=(pcs,goal,lo,hi,avoid=-1)=>{
    let value=lo, best=1e6;
    for (let pitch=lo;pitch<=hi;pitch++) if(pcs.includes(mod(pitch))) {
      const cost=Math.abs(goal-pitch)+(pitch===avoid?2.6:0);
      if(cost<best){value=pitch;best=cost;}
    }
    return value;
  };
  const ups=(a,root)=>unique(a.map(x=>mod(x+root)));
  function harmony(c) {
    const h=D.parseChord(c.name);
    const pcs=ups(h.intervals,h.root), iv=h.intervals.map(mod);
    const dim=h.type==='dim7'||h.type==='dim', half=h.type==='m7b5',
      min=iv.includes(3)&&!dim&&!half, dom=iv.includes(4)&&iv.includes(10);
    const notes=dim?[0,2,3,5,6,8,9,11]:half?[0,1,3,5,6,8,10]:
      min?[0,2,3,5,7,9,iv.includes(11)?11:10]:
      dom?(h.type==='7b9'||h.type==='7#9'?[0,1,3,4,6,7,9,10]:[0,2,4,iv.includes(6)?6:5,7,9,10]):
      [0,2,4,iv.includes(6)?6:5,7,9,iv.includes(10)?10:11];
    const guides=ups(iv.filter(x=>[3,4,9,10,11].includes(x)),h.root);
    const colours=ups(h.intervals.filter(n=>n>11||n===9),h.root);
    return {...h,tick:c.tick,pcs,dim,half,min,dom,scale:ups(notes,h.root),
      guides:guides.length?guides:pcs,colours,rootBass:h.bass??h.root};
  }
  J.timeline=song=>{
    const chords=song.chords.map(harmony);
    let idx=0;
    const map=Array.from({length:2*song.bars},(_,i)=>{
      while(idx+1<chords.length&&chords[idx+1].tick<=i*8)idx++;
      return chords[idx];
    });
    return tick=>map[clip(Math.floor((tick+.00001)/8),0,map.length-1)];
  };
  // Answer the rhythm with an altered ending. No transcribed sequences.
  const pulses={
    lyric:[[0,6,8,10],[2,4,6,10],[0,4,10,12],[0,6,12,14],[0,2,6,8,12],[2,6,8,14],[0,4,6,10,14],[0,8,10,12]],
    riff:[[0,2,6,10,12],[2,4,6,10,14],[0,3,6,8,12],[0,4,6,10,12,14],[0,2,4,8,10,14],[2,6,8,10,12]],
    latin:[[0,3,6,10,12],[2,4,7,10,14],[0,6,8,11,14],[0,3,7,8,12],[2,6,9,12,14],[0,4,7,10,12]],
    pulse:[[0,3,6,7,10,14],[0,2,5,6,10,13],[2,3,6,8,11,14],[0,6,7,10,14],[0,3,7,10,12]],
    space:[[0,6,10],[2,6,12],[0,4,6,12],[0,8,14],[0,6,8,12],[2,4,8,10]],
    release:[[0,4,6,8],[0,2,6,10],[2,6,8],[0,6],[0,2,4,8,10],[0,4,10],[2,4,6,8],[0,2,8]],
    bop:[[0,2,4,6,8,10,12,14],[2,4,6,8,10,12,14],[0,2,4,8,10,12,14],[0,2,6,8,10,12,14],
      [2,4,6,8,10,12],[0,2,4,6,8,12,14],[0,4,6,8,10,14],[0,2,4,6,10,12,14]]
  };
  const contours=[
    [0,3,2,5,4,1,-1,0],[0,1,4,3,2,5,4,2],[0,-2,-1,3,1,2,0,-1],[0,0,3,2,4,5,4,2],
    [0,3,5,4,2,1,3,0],[0,1,2,-1,0,-3,1,0],[0,-1,2,4,6,5,3,2],[0,4,3,1,2,3,0,-1],
    [0,2,4,6,5,2,3,1],[0,-3,-1,0,3,2,5,3],[0,2,1,2,4,1,0,-2],[0,-1,-3,1,0,3,2,0]
  ];
  J.theme=function(o,j,hero) {
    const R=J.roll(o,'head|'+j.id+'|'+hero);
    const set=/clave|bossa|samba|med/.test(j.pulse)?'latin':/funk|fusion/.test(j.pulse)?'pulse':
      /noir|cool|ballad|smooth|modal/.test(j.pulse)?'space':/four|soul|shuffle|pompe/.test(j.pulse)||hero==='christian'?'riff':'lyric';
    const normal=R.pick(contours),other=R.pick(contours.filter(c=>c!==normal));
    const a=R.pick(pulses[set]),b=R.pick(pulses.release),m=R.pick(pulses[set].filter(p=>p!==a));
    return {set,a,b,m,normal,other,register:R.int(-2,2),pick:R.int(0,3),lift:R.pick([2,3,4,5]),fall:R.pick([2,3,4])};
  };
  // Changes in pitch class follow the chord, while phrase direction and
  // rhythm survive new keys, different voicings and a different solo chair.
  function phrase(c,role,improv) {
    const {theme:t,j,sec,k,o,R,hero}=c;
    const intro=sec.type==='intro',end=sec.type==='outro',bridge=/bridge|head b/i.test(sec.name);
    const answer=k%2===1, stop=k%4===3||k===sec.length-1;
    const blues=j.form==='blues', repeat=blues?k%4<2&&k<8:k%8<2;
    const spare=o.jazzTexture==='space'&&j.solo;
    const relaxed=/ballad|noir/.test(j.pulse);
    const rapid=/bop|hard|pompe/.test(j.pulse)||hero==='martino'||hero==='meola';
    let slots=(answer?t.b:repeat?t.a:t.m).slice();
    if (improv) {
      const scales=o.melody?.complex!==false&&o.melody?.fast!==false;
      const run=scales&&!stop&&R.chance(clip((rapid?.92:relaxed?.53:.77)*(o.density??1),.14,.98));
      slots=R.pick(pulses[run?'bop':answer?'release':t.set]).slice();
      if(run && c.song.tempo<=158 && (hero==='benson'||hero==='martino'||hero==='meola'||hero==='bireli'||R.chance(.25)) &&
          !j.solo && R.chance(.50*(o.complexity??1))) {
        const begin=R.pick([0,4,8]);
        slots=[...slots.filter(s=>s<begin||s>=begin+4),begin,begin+1,begin+2,begin+3].sort((a,b)=>a-b);
      } else if (scales && o.melody?.triplets!==false && c.song.tempo<=192 && (!stop||relaxed) && R.chance(.30)) {
        const at=R.pick([0,4,8]);
        slots=slots.filter(s=>s<at||s>=at+4).concat([at,at+4/3,at+8/3]).sort((a,b)=>a-b);
      }
    }
    if(!improv&&blues&&k>=8&&k<11)slots=R.pick(pulses[k===10?'release':'riff']).slice();
    if(!improv&&stop&&slots.length>3)slots=slots.slice(0,3);
    if(!improv&&sec.name==='Head A2'&&k%4===2&&slots[0]===0&&!slots.includes(2))slots[0]=2;
    if(!improv&&!intro&&!end&&k%8>=4&&(!blues||k>=8)){
      if(k%8===4)slots=t.m.slice();
      if(k%8===5)slots=R.pick(pulses[t.set]).slice();
      if(k%8===6)slots=R.pick(pulses.release).slice();
    }
    if(intro) {
      if(k===0)slots=R.pick([[0,6,10],[0,8,12],[2,6,8,12],[0,4,6],[0,6,12]]);
      if(k===sec.length-1) slots=R.pick([[0,6,10,12,14],[0,4,8,12],[0,6,8,12,14],[0,8,10,12]]);
    }
    if(end)slots=k===sec.length-2?[0,4,8,10,12]:answer?[0,4,8]:[0,6,8,14];
    if(!improv&&((o.density??1)<.7||spare)&&slots.length>3)slots.splice(-2,1);
    if(!improv&&o.density>1.1&&!stop&&slots.length<6&&!slots.includes(14))slots.push(14);
    const dir=improv?R.pick([1,-1,1]):bridge?-1:1;
    const shape=improv?R.pick(contours):bridge||(!repeat&&k%4>=2)||(!blues&&k%8===4)?t.other:t.normal;
    const [lo,hi,mid]=({bass:[35,57,43],piano:[59,87,70],sax:[51,78,64],trumpet:[58,82,69],guitar:[58,79,65]})[role]||
      (j.solo?[60,78,65]:[56,82,66]);
    const start=mid+t.register-(hero==='joepass'?2:0)+(answer?t.lift-2:0)+(bridge?4:0)+(sec.name==='Head A3'?3:0)+(!blues&&k%8>=4?t.lift:0);
    const base=c.h(c.b*16);
    let centre=nearest(base.pcs,start,lo+2,hi-2);
    if(improv)centre=nearest(base.guides,clip((c.last??centre)+R.pick([-4,-1,1,4]),lo+3,hi-3),lo,hi);
    const result=[];
    let prev=improv?c.last:null;
    for(let i=0;i<slots.length;i++) {
      const at=slots[i], until=slots[i+1]??16, h=c.h(c.b*16+at);
      const last=i===slots.length-1;
      const onBeat=at%4===0, strong=i===0||at===8||last||until-at>=4;
      const direction=answer?shape[(i+3)%shape.length]-shape[3]:shape[i];
      let goal=centre+dir*direction*1.75;
      if(stop&&last)goal=mid+(k%8===7?-1:1);
      let pool=strong?h.pcs:h.scale;
      if(improv && (hero==='django'||hero==='bireli'||hero==='christian')&&i<4)
        pool=h.pcs;
      if(improv&&hero==='martino'&&h.dom&&!strong)pool=ups([7,9,10,0,2,4,5],h.root);
      if (improv&&onBeat&&role!=='bass'&&R.chance(.58)) pool=h.guides;
      if(blues&&!strong&&i%2===1&&R.chance(.55)) pool=ups([0,3,5,6,7,10],o.key);
      if (prev!=null&&Math.abs(goal-prev)>(improv?7:8))goal=prev+Math.sign(goal-prev)*R.pick([4,5,7]);
      let pitch=nearest(pool,goal,lo,hi,prev);
      if(prev!=null&&pitch===prev&&i>1&&result.at(-2)?.pitch===pitch)
        pitch=nearest(h.pcs,goal+(prev>mid?-3:3),lo,hi,prev);
      if(!improv&&i>0&&pitch===prev&&hero!=='christian')pitch=nearest(pool,prev+(prev>mid?-2:2),lo,hi,prev);
      const trip=slots.some(v=>v%1&&Math.floor(v/4)===Math.floor(at/4));
      let dur=until-at;
      if(trip)dur=4/3;
      if(last&&!trip&&stop&&dur>3)dur=Math.max(2,dur-(end?2:R.pick([2,4])));
      if(last&&!trip&&!stop&&dur>4&&R.chance(.5))dur-=2;
      const vel=clip(Math.round((improv?92:85)+(strong?4:0)+(onBeat?0:3)+R.int(-5,5)+
        (intro?-6:bridge?4:0)+(i>0&&i<slots.length-1?2:0)+(last&&stop?-6:0)),45,110);
      result.push({pitch,at,dur,vel,tech:{},...(trip?{tup:3}:{})});
      prev=pitch;
    }
    // An enclosure must arrive on its target. Never leave a chromatic
    // approach exposed on a held note or on the end of an answer.
    const n=result.length;
    if((improv||j.pulse==='bop')&&n>=4&&o.melody?.complex!==false) {
      const points=result.map((v,i)=>i).filter(i=>i>=2&&result[i].at%4===0&&result[i-1].dur<=2&&result[i-2].dur<=2);
      if(points.length&&R.chance(hero==='joepass'||hero==='martino'?.87:.55)) {
        const i=R.pick(points),q=result[i],h=c.h(c.b*16+q.at);
        q.pitch=nearest(h.guides,q.pitch,lo+2,hi-2);
        const up=nearest(h.scale,q.pitch+2,q.pitch+1,Math.min(hi,q.pitch+3));
        const envelope=R.chance(.62)?[up,q.pitch-1]:[q.pitch-1,up];
        result[i-2].pitch=envelope[0];result[i-1].pitch=envelope[1];
      }
    }
    if(improv&&n>=3&&['django','bireli'].includes(hero)&&k%4===2) {
      const h=c.h(c.b*16);
      const arp=h.dom?ups([1,4,7,10],h.root):h.pcs;
      let p=nearest(arp,mid-6,lo,hi);
      for(const note of result.slice(0,4)){note.pitch=p;p=nearest(arp,p+4,lo,hi,p);}
    }

    // A singing upper line continues between the chord shapes. Split a long
    // onset into a sustained attack and a pickup aiming at the next upper note.
    // Reserve the final bar of an answer for breathing.
    if((hero==='joepass'||j.solo)&&!improv&&o.melody?.complex!==false){
      const connected=[];
      const freq=clip((spare?.57:j.pulse==='walk'?.46:.76)*(o.density??1),.12,.93);
      for(let i=0;i<result.length;i++) {
        const n=result[i],next=result[i+1];
        connected.push(n);
        const gap=next?next.at-n.at:16-n.at;
        if(!next&&(stop||sec.type==='outro'))continue;
        if(n.tup||gap<4||gap%2||n.dur<4||!R.chance(freq))continue;
        const target=next?.pitch??nearest(c.h((c.b+1)*16).guides,mid+1,lo,hi);
        const direction=target>=n.pitch?1:-1;
        const end=n.at+gap;
        const usePair=gap>=6&&R.chance(.57);
        const h=c.h(c.b*16+end-2);
        let pitch=target-direction;
        if (end%4||!R.chance(.52))pitch=nearest(h.scale,target-direction*2,lo,hi,target);
        if (pitch===n.pitch)pitch=nearest(h.scale,target+direction*2,lo,hi,target);
        n.dur=gap-(usePair?4:2);
        if(usePair){
          const approach=nearest(h.scale,(pitch+n.pitch)/2,lo,hi,pitch);
          connected.push({at:end-4,pitch:approach===n.pitch?nearest(h.pcs,n.pitch+direction*3,lo,hi,n.pitch):approach,
            dur:2,vel:n.vel-10,tech:{}});
        }
        connected.push({at:end-2,pitch:clip(pitch,lo,hi),dur:2,vel:n.vel-6,tech:{}});
      }
      return connected;
    }
    if (hero==='metheny'&&role==='lead'){
      for(let i=1;i<result.length;i++) {
        const q=result[i],prev=result[i-1];
        if(i===1&&k%2===0)q.pitch=nearest(c.h(c.b*16+q.at).pcs,prev.pitch+(prev.pitch<69?7:-7),lo,hi);
        if(Math.abs(q.pitch-prev.pitch)<=3)q.slur=true;
      }
    }
    if(hero==='meola'&&role==='lead'){
      result.forEach((q,i)=>{if(q.dur<=2&&i%3!==0&&q.pitch<68)q.tech.pm=true;if(i%3===0)q.vel+=6;});
    }
    return result;
  }

  // The bass anticipates the actual next chord, including slash basses and
  // changes on beat three. Each approach resolves on the very next attack.
  J.bass=function(c,thumb=false) {
    const {b,k,R,j,o,sec,h,last,final}=c, now=b*16, g=h(now),at=t=>h(now+t);
    const lo=thumb?40:29,hi=thumb?55:49,mid=thumb?47:37;
    const home=(a,aim)=>nearest([a.rootBass],aim,lo,hi);
    const a=home(g,last==null?mid:(mid*2+last)/3);
    const line=[];
    function add(at,pitch,dur,vel=74,tech={}) {
      line.push({at,pitch,dur,vel:vel+R.int(-3,3),tech});
    }
    if(final){add(0,a,16,thumb?73:85);return line;}
    const walking=thumb?o.jazzTexture==='walk':
      !['stride','two','ballad','bossa','clave','samba','funk','fusion','smooth','soul','noir','modal'].includes(j.pulse);
    const picked=thumb&&o.jazzTexture==='walk';
    const ending=sec.type==='outro';
    const feel=thumb?71:82;
    const jump=(p,cs,shift)=>nearest(cs,p+shift,lo,hi,p);
    const fifth=jump(a,ups([g.half||g.dim?6:7],g.root),a>mid?-5:6);
    const change=at(8)!==g, m=at(8), dest=home(at(16),mid);
    const chromatic=(dest,old)=>{
      const side=dest>old?-1:dest<old?1:R.pick([1,-1]);
      let v=dest+side;
      if(v===old||v<lo||v>hi)v=dest-side;
      if(v<lo||v>hi)v=dest+side;
      return clip(v,lo,hi);
    };
    const third=jump(a,g.guides,a<mid?4:-4);
    const target=change?home(m,(mid+a)/2):j.pulse==='stride'?fifth:R.pick([fifth,third,fifth]);
    const lineWalk=walking && (!thumb||picked||(!ending&&k%4!==3&&R.chance(.40)));
    const dry=!thumb && /funk|soul|fusion|smooth/.test(j.pulse);
    if(!picked && /bossa|samba|clave/.test(j.pulse)){
      const latin=j.pulse==='clave';
      if(latin) {
        // Tie the last anticipation through the next downbeat when possible.
        if(k===0)add(0,a,5,feel);
        add(6,target,5,feel-3);
        add(12,dest,4,feel);
      } else {
        add(0,a,6,feel);add(8,target,6,feel-3);
        if(!thumb&&R.chance(j.pulse==='samba'?.8:.32)) add(14,chromatic(dest,target),2,feel-12);
      }
    } else if(dry) {
      const attack=c.theme.pick%3, fast=j.pulse!=='smooth';
      const timings=fast?[[0,3,6,8,11,14],[0,5,6,10,12,15],[0,3,7,8,12,14]][attack]:[0,6,8,14];
      const notes=fast?[a,a,fifth,change?target:a+12,change?jump(target,m.pcs,4):third,chromatic(dest,target)]:
        [a,fifth,target,chromatic(dest,target)];
      for(let i=0;i<timings.length;i++){
        const t=timings[i], gap=(timings[i+1]??16)-t;
        if ((sec.type==='intro'||j.pulse==='soul')&&gap===1&&k%2===0)continue;
        add(t,notes[i],Math.min(gap,fast?3:5),t===0?91:gap===1?60:79);
      }
    } else if(lineWalk||(!thumb&&sec.type==='solo'&&['two','noir','ballad'].includes(j.pulse))){
      const second=change&&R.chance(.53)?chromatic(target,a):nearest(unique([...g.guides,...g.scale]),(target+a)/2,lo,hi,a);
      add(0,a,4,feel+2);
      add(4,second===target?third:second,4,feel-5);
      add(8,target,4,feel);
      const lastPitch=R.chance(.72)?chromatic(dest,target):jump(target,m.guides,Math.sign(dest-target)*3);
      if (!thumb && R.chance(.11) && c.song.tempo<170){
        add(12,nearest(m.pcs,lastPitch+3,lo,hi),2,feel-10);add(14,lastPitch,2,feel-5);
      } else add(12,lastPitch,4,feel-5);
    } else {
      const space=thumb&&o.jazzTexture==='space';
      add(0,a,space?8:6,feel);
      if(change||!space||k%2===0)add(8,target,!space&&k%2?4:8,feel-4);
      if(!space&&k%2&&j.pulse!=='stride')add(12,chromatic(dest,target),4,feel-9);
    }
    return line.sort((a,b)=>a.at-b.at);
  };
  // Build an upper chord at the end of a phrase, then let the bass walk on
  // while the melody breathes. A diminished pickup resolves by semitone.
  function approach(next) {
    const root=mod(next.root-1);
    return {name:'passing:'+root,root,pcs:ups([0,3,6,9],root),guides:ups([3,6,9],root),colours:[],dim:true};
  }
  J.lead=function(c,role,improv=false) {
    const {o,j,hero,R,sec,k,b,h,final}=c, g=h(b*16);
    const guitar=(role==='lead'||role==='guitar')&&c.track.type==='guitar';
    const ending=sec.type==='outro';
    let line;
    if (final) {
      const pitch=nearest(g.colours.length?g.colours:g.pcs,role==='bass'?43:role==='sax'?65:71,role==='bass'?34:60,role==='bass'?54:77);
      line=[{at:0,pitch,dur:16,vel:86,tech:{}}];
    } else line=phrase(c,role,improv);
    if (c.busy&&!final) {
      line=line.filter(x=>!c.busy.some(v=>v[0]<x.at+x.dur&&v[1]>x.at));
      if(line.length>3)line=line.slice(-3);
      for (const n of line)n.vel-=12;
    }
    if (c.harmony&&!final) {
      for (const n of line) {
        const h0=h(b*16+n.at);
        n.pitch=nearest(h0.pcs,n.pitch-(role==='sax'?4:-4),role==='sax'?50:58,role==='sax'?76:82,n.pitch);
        n.vel-=14;
      }
    }
    const thumb=j.solo;
    const bass=thumb?J.bass({...c,R:J.roll(o,'thumb|'+b),last:c.state.thumb},true):[];
    if (bass.length)c.state.thumb=bass.at(-1).pitch;
    const melody=new Map(line.map(n=>[n.at,n]));
    const low=new Map(bass.map(n=>[n.at,n]));
    if(thumb&&j.pulse==='stride'&&!final){
      for(const at of [4,12])if(!melody.has(at)){
        const prev=line.findLast(n=>n.at<at),nxt=line.find(n=>n.at>at);
        if(prev&&prev.at+prev.dur>at)prev.dur=at-prev.at;
        const pitch=nearest(h(b*16+at).guides,prev?.pitch??65,59,74);
        melody.set(at,{pitch,dur:Math.min(2,(nxt?.at??16)-at),vel:76,tech:{stacc:true}});
      }
    }
    const points=[...new Set([...melody.keys(),...low.keys()])].sort((a,b)=>a-b);
    const events=[];
    for (let i=0;i<points.length;i++) {
      const at=points[i],top=melody.get(at),bass=low.get(at);
      let ch=h(b*16+at), fingers=1, octave=false;
      if(top) {
        const anchor=top.dur>=4||at%8===0, accent=top.dur>=2&&at%4===2;
        if(!final) {
          if(guitar&&o.melody?.slides!==false&&top.dur>=2&&at===line[0].at&&R.chance(.16))
            top.tech.slide='inBelow';
          if(o.melody?.vibrato!==false&&top.dur>=5&&R.chance(.35)&&role!=='piano'&&role!=='bass')top.tech.vib=true;
          if (guitar&&top.dur<=2&&i>0&&R.chance(hero==='martino'?.5:.23))top.slur=true;
          if (guitar&&o.melody?.bends&&top.dur>=3&&(j.form==='blues'||hero==='benson'||hero==='django')&&R.chance(.15))top.tech.bend=.5;
          if (accent&&R.chance(.15)) top.tech.stacc=true;
        }
        if (guitar) {
          const sweet=anchor&&ch.pcs.includes(mod(top.pitch));
          if(final)fingers=thumb?3:4;
          else if (thumb) {
            const walking=o.jazzTexture==='walk', spare=o.jazzTexture==='space';
            const full=(improv?.38:.82)*(spare?.72:1);
            if(sweet&&(i===0||R.chance(full))||accent&&ch.pcs.includes(mod(top.pitch))&&R.chance(walking?.42:.22))fingers=R.chance(.80)?3:2;
            if(j.pulse==='stride'&&at%8===4)fingers=3;
            if(j.pulse==='two'&&at%8===0&&bass&&R.chance(.53)){
              top.pitch=nearest(ch.guides,bass.pitch+15,58,77);fingers=1;
            }
            if(at===14&&!ending&&k%4===1&&R.chance(.65)&&!top.tup) {
              const pass=approach(h((b+1)*16));
              top.pitch=nearest(pass.pcs,top.pitch,59,78);
              ch=pass;fingers=3;
            }
          }else if(hero==='wes'){
            if(improv&&k>=sec.length*.67&&sweet)fingers=4;
            else if((improv?k>=sec.length*.30:/Head out|Head A2/.test(sec.name))&&top.pitch>=60)octave=true;
          }else if(hero==='benson'&&k%4===2&&top.pitch>=62&&!top.slur&&!top.tup)octave=true;
          else if(hero==='joepass'&&sweet&&(!improv||top.dur>=4)&&R.chance(c.noComp?.89:.42))fingers=3;
          else if(sweet&&c.noComp&&!improv&&R.chance(.48))fingers=3;
          if(octave||fingers>1) {delete top.tech.bend;delete top.tech.slide;delete top.slur;}
        }
      }
      events.push({ch,at,bass,top,fingers,octave,final});
    }
    if(guitar)return J.finger(events,c.state);
    const notes=[];
    for(const e of events) {
      if(!e.top)continue;
      const n=e.top;
      notes.push({pitch:n.pitch,vel:n.vel,start:n.at,dur:n.dur,voice:0,tech:n.tech,...(n.tup?{tup:3}:{})});
      if(role==='piano'&&(n.at%8===0||e.final)&&n.dur>=2) {
        const ch=e.ch;
        const p=nearest(ch.guides,n.pitch-12,45,n.pitch-5);
        const q=nearest(ch.pcs,p-5,38,p-3,p);
        for(const w of [p,q])notes.push({pitch:w,start:n.at,dur:n.dur,vel:n.vel-19,tech:{},voice:1});
      }
    }
    return notes;
  };
})(SDAW);
