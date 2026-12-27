/* Song-specific melodic writing for the instrumental Satriani style.
 * Beat positions use ScoreDAW's 16 steps per bar. All the events go through the
 * normal score, fingering, playback and export paths. No audio in the composer.
 */
(function (D) {
  'use strict';
  const JS = D.satriani = {};
  const pc = p => (p % 12 + 12) % 12;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const nearest = (notes, p) => notes.reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a);
  const around = (root, p) => root + 12 * Math.round((p - root) / 12);
  const tune = () => D.autogen.util;

  // Relative scale degrees, not transcriptions. The first four attacks define a
  // question. The rest either delays its resolution or leaves it open to reply.
  const contours = [
    [0,4,3,2,1,2,4], [2,1,2,7,6,4,2], [4,5,4,0,1,2,4],
    [0,2,1,4,5,7,4], [4,2,1,2,4,7,6], [2,4,5,4,2,1,0],
    [7,4,5,2,3,4,7], [0,1,4,7,5,4,2], [2,4,2,1,0,1,4],
    [4,7,6,4,5,4,2], [2,1,0,4,3,2,0], [0,4,5,7,4,2,1],
    [7,6,4,5,4,2,4], [4,1,2,0,4,5,7], [0,2,4,3,4,7,5]
  ];
  const pulses = {
    air: [[0,3,4,6,12,14],[2,4,5,6,10],[0,2,3,4,10,12],[0,6,7,8,11],[1,2,4,7,8,13],[0,2,5,6,8],[2,3,4,10,12,13]],
    push: [[0,2,3,6,8,10,14],[0,3,4,6,10,11,12],[0,1,2,6,7,8],[2,4,6,7,8,12,14],[0,2,4,5,6,9,12],[0,2,3,4,10,12,14]],
    pocket: [[0,3,5,6,10,12],[2,3,6,8,11,14],[0,1,3,6,8,11,13],[1,2,6,7,10,12],[0,2,5,7,8,10,14],[2,4,5,8,10,11,14]],
    shuffle: [[0,2,4,6,10,12],[2,4,6,8,12],[0,4,6,8,10,14],[0,2,6,8,12,14],[0,2,4,8,10,12,14]]
  };
  const feel = t => ({skyline:'air',ballad:'air',boogie:'shuffle',groove:'pocket',moonrise:'pocket'})[t] || 'push';
  function identity(seed, type) {
    const R = tune().makeRand(seed ^ tune().hash('hook.3|' + type));
    const family = feel(type);
    const shape = R.pick(contours).slice();
    const time = R.pick(pulses[family]).slice();
    const answer = R.pick(contours.filter(c => c[0] !== shape[0] && c[3] !== shape[3]));
    const reply = R.pick(pulses[family].filter(c => c.join() !== time.join()));
    // A dotted pickup, a repeated pitch or a displaced accent changes the
    // fingerprint of the hook. Keep it stable when the key or section changes.
    const detail=tune().makeRand(seed ^ tune().hash("JS.turn|" + type));
    if(detail.chance(.44)){
      const j=detail.pick([1,2,3]);
      if(shape[j+1]!==shape[j-1] && shape[j-1]!==shape[j-2])shape[j]=shape[j-1];
    }
    if(family!=="shuffle" && detail.chance(.54)){
      const j=detail.pick([1,2,3]);
      const shifts=[-1,1].filter(x=>time[j]+x>time[j-1] && time[j]+x<time[j+1]);
      if(shifts.length)time[j]+=detail.pick(shifts);
    }
    const pickup = R.pick(['lift','slide','fall','sing','sing','swipe']);
    const accent = time.slice(0,4).findIndex((x,i) => time[i+1] - x >= 4);
    return {family, shape, time, answer, reply, pickup, accent,
      register: R.pick([-3,0,2,4]), arch: R.pick([0,1,2,3]),
      echo: R.pick([2,3,4]), turn: R.pick([-1,1]), high: R.pick([4,7,9]),
      color: R.pick([0,-1,1]), response: R.pick([0,1,2]), opening: R.pick(['lead','lead','lead','rhythm','duet'])};
  }
  // The current chord wins at a landing. Passing tones use the mode of this
  // section. A borrowed chord may have a different third from the home scale.
  function harmony(S) {
    const {ctx,sec,key,minor} = S;
    const scales = ctx.style.melody?.scales || {};
    const selected = scales[sec.type] || scales.all;
    const name = ctx.mel?.modes===false ? null : (typeof selected === 'string' ? selected : selected?.[minor?'minor':'major']);
    const scale = D.SCALES[name] || D.SCALES[minor?'Natural Minor':'Major'];
    const mode = scale.map(x => pc(key+x));
    const chord = t => S.an.chordAt(sec.start*16+Math.floor(t));
    const pool = [];
    for(let p=S.lo; p<=S.hi; p++)if(mode.includes(pc(p)))pool.push(p);
    function tone(t, at) {
      const ch = chord(t);
      return nearest(ch.pcs.map(n=>around(n,at)).filter(p=>p>=S.lo && p<=S.hi).concat(
        [around(ch.root,clamp(at,S.lo+6,S.hi-6))]), at);
    }
    function degree(ch, i) {
      const d = ((i%7)+7)%7, oct = Math.floor(i/7)*12;
      const candidates = [[0],[2,1],[4,3],[5,6],[7,6,8],[9,8],[10,11]][d];
      let x = candidates.find(z=>ch.pcs.includes(pc(ch.root+z)));
      if(x===undefined)x=candidates.find(z=>mode.includes(pc(ch.root+z)));
      if(x===undefined) {
        const p = ch.root + candidates[0];
        x=nearest(mode.map(n=>around(n,p)),p)-ch.root;
      }
      return oct+x;
    }
    return {chord,tone,degree,pool,name};
  }

  JS.phrase = function (S, mode, isLast, tuning, frets) {
    const {sec,ctx,R} = S;
    const type = ctx.style.type, section=sec.type;
    const hook = ctx.themes.satriani || (ctx.themes.satriani = identity(ctx.opts.seed,type));
    const {family,shape,time,reply,answer,register,arch,high} = hook;
    const {chord,tone,degree,pool} = harmony(S);
    const solo=mode==='solo', chorus=section==='chorus', bridge=section==='bridge', riff=mode==='riff';
    const intro=section==='intro', airy=family==='air', heavy=family==='push', shuffle=family==='shuffle';
    const techniques=ctx.opts.techniques!==false;
    const bendable=techniques && S.bends;
    const complexity=ctx.opts.complexity ?? .5, density=ctx.opts.density ?? 1;
    const lean=complexity<.28 || density<.65;
    const limit=sec.length*16;
    const hand=clamp(65+(ctx.opts.register||0)*5,S.lo+7,S.hi-9);
    const base=clamp(hand+register+(intro?0:chorus?6:bridge?-4:solo?4:-2),S.lo+7,S.hi-6);
    const speed=ctx.mel?.fast!==false, tuplets=ctx.mel?.triplets!==false;
    const cleanRun=tuplets && (shuffle || S.tempo>130) ? 2/3 : speed && S.tempo<126 ? .5 : 1;
    const inflect=tune().makeRand(ctx.seed ^ tune().hash(section+"|touch|"+(sec.occ||0)));
    let lastSqueal=-160, lastBend=-20;

    function play(t,d,p,gesture,accent=0,fix) {
      if(t>=limit || d<.01)return;
      let tech = {}, pitch = Math.round(clamp(p,S.lo,S.hi));
      // Half-bar changes also matter in the middle of an ornament.
      if(!fix && d>=4 && t%4===0)pitch=tone(t,pitch);
      const prev = S.notes[S.notes.length-1];
      const joint = prev && Math.abs(prev.T+prev.d-t)<.02 && !prev.tech.bend && !prev.tech.pinch && !prev.tech.pm;
      const step=joint ? pitch-prev.pitch : 0;
      const long=d>=4;
      const seconds=15*d/S.tempo;
      if(techniques) {
        if(gesture==='mute')tech.pm=true;
        else if(gesture==='tap')tech.tap=true;
        else if(gesture==='pinch' && ctx.mel?.harmonics!==false && t-lastSqueal>=72 && pitch-19>=S.lo && long) {
          // The sampler voices a pinch at the third partial. Aim that partial
          // at the landing, rather than stacking an unrelated high fifth.
          pitch-=19; tech.pinch=true;tech.vib=true;lastSqueal=t;
        } else if(gesture==='bend' && bendable && long && t-lastBend>=8 && pitch>=S.lo+5) {
          const amt = pool.includes(pitch-2) || !pool.includes(pitch-1) ? 2 : 1;
          pitch-=amt;tech.bend=amt;tech.bendType='up';lastBend=t;
          if(seconds>.76)tech.vib=true;
        } else if(gesture==='release' && bendable && long && t-lastBend>=8) {
          tech.bend=pool.includes(pitch+2)?2:1; tech.bendType='release';lastBend=t;
        } else if(gesture==='slide' && seconds>.21)tech.slide='inBelow';
        else if(gesture==='fall' && seconds>.21)tech.slide='inAbove';
        else if(gesture==='dive')tech.slide='outDown';
        else if(gesture==='link' && step && seconds>.24 && Math.abs(step)<=5 && Math.abs(step)>=3 && ctx.mel?.slides!==false)tech.slide='legato';
        else if((gesture==='link'||gesture==='leg'||gesture==='pull') && step && (fix || Math.abs(step)<=5) && ctx.mel?.legato!==false)tech[step>0?'h':'p']=true;
        if(tech.slide && ctx.mel?.slides!==false)tech.slideTime=clamp(seconds*.19,.045,.095);
        if(seconds>.61 && !tech.pm && !tech.bend && !tech.pinch && gesture!=='still' && gesture!=='dive') {
          if(d>=6 && (solo||chorus) && R.chance(.32))tech.wvib=true;
          else tech.vib=true;
        }
      }
      S.emit(t, Math.min(limit-t,d),pitch,tech,{acc:accent,...fix});
    }

    function gestureRoom(j,gesture,duration,repeat){
      return !repeat && j>1 && (gesture==="leg" || gesture==="link") &&
        (duration>=2 || j===3) && inflect.chance(airy?.42:.31);
    }

    function sing(k,kind,shift=0) {
      const T=k*16;
      const question=kind==='call', lift=kind==='lift', close=kind==='close';
      const borrow=question||lift||kind==='fragment';
      let shapeA=borrow ? shape : answer, starts=borrow?time:reply;
      if(kind==='fragment') {
        starts=time.slice(0,3).map(x=>x-time[0]);starts.push(Math.max(starts[2]+2,10));
        shapeA=[shape[0],shape[1],shape[2],hook.high];
      } else if(close) {
        starts=R.pick([[0,2,3,4,8],[2,4,6,8],[0,3,4,6],[0,4,5,8]]);
        shapeA=R.pick([[4,2,1,2,0],[2,4,5,7,4],[7,6,4,2,0],[4,5,4,0,2]]);
      } else if(lift) {
        shapeA=[...shape.slice(0,4),shape[4]+hook.turn,high,7];
      } else if(!question && !riff) {
        if(R.chance(.48))starts=R.pick(pulses[family]);
        if(R.chance(.42))shapeA=R.pick(contours);
      }
      const count=lean ? 4 : Math.min(starts.length,
        (question && airy && arch%2===0) || (close && airy) ? 4 :
        (question||lift)&&!heavy||close ? 5 : starts.length);
      const leadIn=question && starts[0]===0;
      const echoIndex=!borrow && !close && !lean && inflect.chance(.52) ? inflect.pick([1,2]) : -1;
      const anchor=chord(T+starts[0]);
      const target=base+shift+(lift?3:0);
      const offsets=shapeA.slice(0,count).map(i=>degree(anchor,i));
      // Move the whole phrase if its range would cross a string limit.
      const bottom=Math.min(...offsets),top=Math.max(...offsets);
      let root=around(anchor.root,target-Math.round((bottom+top)/2));
      if(root+top>S.hi && root+bottom-12>=S.lo)root-=12;
      if(root+bottom<S.lo && root+top+12<=S.hi)root+=12;
      let last;
      for(let j=0;j<count;j++){
        const start=starts[j], at=T+start, final=j===count-1;
        let dur=(starts[j+1]??16)-start;
        if(final && count!==starts.length)dur=16-start;
        const ch=chord(at), same=anchor.root===ch.root;
        let p=same?root+offsets[j]:around(ch.root,last-degree(ch,shapeA[j]))+degree(ch,shapeA[j]);
        if(!same && last!=null)p=around(pc(p),last+clamp(offsets[j]-offsets[j-1],-5,5));
        while(p>S.hi)p-=12;
        while(p<S.lo)p+=12;
        if(final || dur>=4 || (j===0 && !borrow))p=tone(at,p);
        else if(!ch.pcs.includes(pc(p))&&!pool.includes(p))p=nearest(pool,p);
        const repeat=j>0 && !final && (j===echoIndex || shapeA[j]===shapeA[j-1]) &&
          (dur<4 || ch.pcs.includes(pc(last))) && (same || ch.pcs.includes(pc(last)));
        if(repeat)p=last;
        if(!repeat && j>0 && p===last) {
          const pool2=final||dur>=4?ch.pcs.map(n=>around(n,p)) : pool;
          const direction=offsets[j]>offsets[j-1]?1:-1;
          const options=pool2.filter(n=>n>=S.lo&&n<=S.hi&&n!==p);
          if(options.length)p=nearest(options,p+direction*2);
        }
        if(final && dur>=4 && (close || !question && !lift && R.chance(.62)))dur-=R.pick([1,2,2,3]);
        if(at< T+8 && at+dur>T+8 && !chord(T+8).pcs.includes(pc(p)) && chord(T+8).root!==ch.root)dur=T+8-at;
        let g=j===0?(borrow ? hook.pickup : R.pick(['slide','sing','pick','sing'])):'sing';
        if(g==='lift')g=dur>=3?'bend':'slide';
        if(g==='swipe')g='slide';
        if(j>0 && last!==p && Math.abs(p-last)<=5 && (dur<=2 || j<3))g=Math.abs(p-last)>2?'link':'leg';
        if(dur>=4 && (borrow&&j===hook.accent || (j>0 && R.chance(close ? .42 : .25))))g='bend';
        if(final && borrow && dur>=4 && hook.accent<0)g="bend";
        if(repeat)g=p<61&&(heavy||shuffle)?"mute":"pick";
        if(dur>=4 && final && close && !airy && R.chance(.36))g='release';
        if(dur<=2 && p<65 && (heavy||shuffle) && j>0 && j<4 && !question && R.chance(.55))g='mute';
        if((chorus||solo)&&lift&&j>=3&&p>=73&&dur>=4&&R.chance(.25))g="pinch";
        if(gestureRoom(j,g,dur,repeat))g="pick";
        // A quick turn into a sustained arrival, never an extra pickup on top of a beat.
        if(!lean && j===0 && (leadIn||lift||kind==='fragment') && hook.color && dur>=3 &&
          ctx.mel?.legato!==false && techniques && !['bend','pinch'].includes(g)) {
          const grace=nearest(pool,p+2*hook.color);
          const step=cleanRun===.5?.5:1;
          if(grace!==p && Math.abs(grace-p)<=4) {
            play(at,step,grace,'pick',-11);
            play(at+step,dur-step,p,'leg',4);
            last=p;continue;
          }
        }
        play(at,dur,p,g,(repeat?-8:j===0?5:dur>=3?6:R.pick([-7,-4,-2]))+(lift?2:0));
        last=p;
      }
    }

    // Develop two or three notes from the call into a sequence moving through
    // positions. The end is an arrival with time to bend, not a fixed scale tail.
    function rush(k,peak=false) {
      const T=k*16;
      const fast=S.tempo>134;
      const upward=peak||R.chance(.58);
      const span=peak ? R.pick([8,12]) : R.pick([6,8,8,12]);
      const tick=lean||!speed ? 1 : shuffle && tuplets ? 2/3 : fast ? R.pick([1,1,cleanRun]) : R.pick([.5,tuplets?2/3:1,cleanRun,1]);
      const count=Math.round(span/tick), dir=upward?1:-1;
      const turn=R.pick([[0,1,2,1],[0,2,1,3],[0,1,2],[0,1,0,2,1,3],[0,2,3,1,2,4],
        [0,1,2,2,1,2],[0,0,1,2],[0,2,1,2,2,3]]);
      const place=clamp(base+(peak?3:0)+(upward?-6:6),S.lo+3,S.hi-3);
      const a=pool.indexOf(nearest(pool,place));
      let prev;
      for(let j=0;j<count;j++){
        const q=j%turn.length;
        let idx=a+dir*(turn[q]+Math.floor(j/turn.length)*2);
        // Reflect the run off the fretboard edge rather than hammering a ceiling.
        const top=pool.length-1;
        idx=top-Math.abs((idx+top*2)%(top*2)-top);
        let p=pool[idx];
        if(p===prev && turn[q]!==turn[q-1])p=pool[idx===top?idx-1:idx+1];
        const pick=q===0 || p===prev || (j%3===0 && inflect.chance(.4));
        play(T+j*tick,tick,p,pick?"pick":"leg",q===0?4:pick?-1:-6,tick===2/3?{tup:true}:undefined);
        prev=p;
      }
      const reach=peak?Math.min(S.hi-1,base+8):prev+dir*2;
      play(T+span,16-span,tone(T+span,reach),peak&&R.chance(.32)?'pinch':upward?'bend':R.pick(['slide','dive','release','leg']),7);
    }

    // One hand holds a two-note cell while the tapping hand outlines the
    // current chord above it. Every pull-off is on the same physical string.
    function taps(k) {
      const T=k*16, at=chord(T);
      const pairs=[];
      for(let s=1;s<tuning.length;s++){
        const open=tuning[s];
        for(let lo of pool){
          if(lo-open<3 || lo-open>frets-8 || !at.pcs.includes(pc(lo)))continue;
          const mids=pool.filter(p=>p-lo>=2 && p-lo<=5);
          const highs=pool.filter(p=>p-lo>=7 && p-lo<=14 && p-open<=frets && at.pcs.includes(pc(p)));
          if(mids.length && highs.length)pairs.push({s,open,lo,mids,highs});
        }
      }
      if(!pairs.length || lean || !techniques || ctx.mel?.legato===false || ctx.mel?.tapping===false)return rush(k);
      const pair=R.pick(pairs.sort((x,y)=>Math.abs(x.lo-base+6)-Math.abs(y.lo-base+6)).slice(0,3));
      const {s,open,lo,mids,highs}=pair;
      const span=R.pick([8,12]);
      const tick=!speed?1:shuffle||S.tempo>136?cleanRun:R.pick([.5,cleanRun,1]);
      const motif=tick===2/3?[2,0,1]:R.pick([[2,1,0,1],[0,1,2,1]]);
      const cell=[lo,mids[0],highs[0]];
      for(let j=0;j<Math.round(span/tick);j++){
        if(j%motif.length===0) {
          cell[2]=highs[Math.floor(j/motif.length)%highs.length];
          if(j>=motif.length*2)cell[1]=mids[mids.length-1];
        }
        const choice=motif[j%motif.length],p=cell[choice];
        play(T+j*tick,tick,p,choice===2?'tap':'leg',choice===2?4:-6,
          {string:s,fret:p-open,tup:tick===2/3||undefined});
      }
      play(T+span,16-span,tone(T+span,cell[2]+2),'bend',7);
    }

    // Drop an octave, then leave a hole between a muted pedal and its high answer.
    function pedal(k) {
      const T=k*16;
      const n=chord(T), low=around(n.root,clamp(base-14,S.lo+6,S.hi-12));
      const beats=shuffle?[0,2,4,6]:R.pick([[0,2,3,6],[0,3,4,5,6],[0,1,2,4,6]]);
      const rise=R.pick([2,4,5]), chug=inflect.chance(.64);
      for(let j=0;j<beats.length;j++){
        const full=j%2 && !(chug && j===1);
        const p=full?low+degree(n,rise):low;
        play(T+beats[j],Math.min(1.5,(beats[j+1]??8)-beats[j]),p,full?"pick":"mute",j%2?1:-5);
      }
      const up=tone(T+8,base+3);
      play(T+8,2,nearest(pool,up-3),'slide',3);
      play(T+10,6,up,R.chance(.55)?'bend':'link',6);
    }

    // Hold the same physical string across the barline when the sounding
    // landing still belongs to the new chord. Leave air before the answer.
    function linger(T,d) {
      const last=S.notes.at(-1);
      if(d<1 || !last || last.d<4 || last.tech.pm || last.tech.slide==="outDown" ||
        Math.abs(last.T+last.d-T)>.01 || (last.d<6 && !inflect.chance(.55)))return false;
      const p=last.pitch+(last.tech.bendType==="up"?last.tech.bend:last.tech.pinch?19:0);
      if(!chord(T).pcs.includes(pc(p)) || !inflect.chance(airy||solo?.85:.53))return false;
      S.emit(T,d,last.pitch,{}, {tie:true});
      return true;
    }

    function breathe(k, end) {
      const T=k*16;
      const highNote=base+(bridge?-4:solo?6:3);
      const answerAt=R.pick([6,8,10]);
      const p=tone(T,highNote);
      const space=answerAt-(end?0:2);
      if(end||!linger(T,space))play(T,space,p,R.pick(["slide","release","sing","sing"]),1);
      const turnIn=!end && R.chance(.52);
      const target=tone(T+answerAt+(turnIn?2:0),end?around(S.key,base):highNote+hook.turn*4);
      if(turnIn) {
        const below=pool.filter(x=>x<target), above=pool.filter(x=>x>target);
        const turn=above.length>=2 && (below.length<2 || hook.turn>0) ? above : below.reverse();
        play(T+answerAt,1,turn[1]??p,'pick',-3);
        play(T+answerAt+1,1,turn[0]??p,'leg',-7);
        play(T+answerAt+2,14-answerAt,target,'leg',1);
      }else play(T+answerAt,16-answerAt,target,end?'sing':'bend',4);
    }

    // A short answer with a long arrival lets the previous leap linger.
    // Its neighbour notes always approach the target by step or third.
    function replyToCall(k, low=false) {
      const T=k*16;
      const source=S.notes.at(-1);
      const from=source ? source.pitch+(source.tech.bendType==='up'?source.tech.bend:source.tech.pinch?19:0) : base;
      const start=shuffle?2:hook.response===1?2:1;
      const targetTime=airy?R.pick([6,7,8]):R.pick([6,8,10]);
      const dest=tone(T+targetTime,clamp(from+(low?-6:hook.turn*4),base-6,base+6));
      const b=pool.filter(p=>p<dest).reverse(),u=pool.filter(p=>p>dest);
      const side=from>dest && u.length>=3 || b.length<3?u:b;
      const cadence=R.pick([[1,0,1,0],[2,1,0,1],[1,0,1,2,1,0],[2,1,0],[0,1,0],
        [1,1,0],[2,2,1,0],[0,0,1,0],[1,0,0,0]]);
      const tick=targetTime-start>=cadence.length?1:cleanRun;
      const count=Math.min(cadence.length,Math.floor((targetTime-start)/tick));
      const at=targetTime-count*tick;
      if(at>=3)linger(T,Math.floor(at)-1);
      for(let j=0;j<count;j++){
        const p=side[cadence[j]]??dest;
        const pick=j===0 || cadence[j]===cadence[j-1] || (j===2 && inflect.chance(.6));
        play(T+at+j*tick,tick,p,pick?"pick":"leg",j===0?4:pick?-3:-7,tick===2/3?{tup:true}:undefined);
      }
      play(T+targetTime,16-targetTime-(low?2:0),dest,hook.response===1?'leg':hook.response===2?'bend':'release',4);
    }

    function weave(k) {
      const T=k*16;
      // The upper voice answers on a different subdivision, while the bass
      // strings continue to ring. The contour, rests and accent are per song.
      const lattice=[
        [0,1,2,5,2,1,2,4], [0,1,4,2,1,2,5,2], [0,2,4,2,5,2,1,4],
        [0,1,5,2,4,2,1,2,5,2], [0,5,2,1,2,4,2,5,2], [0,4,2,1,5,2,4,2,1,2]
      ];
      const cells=hook.arch===2 && k%4===3 ? lattice[(hook.response+4)%6] :
        lattice[(hook.arch*3+hook.response)%6];
      const clocks={
        8:[[0,2,4,6,8,10,12,14],[0,2,3,6,8,10,12,13],[0,3,4,6,7,10,12,14]],
        9:[[0,2,4,5,7,8,10,12,14],[0,1,2,4,7,8,11,12,13],[0,2,3,6,8,10,12,14,15]],
        10:[[0,2,4,5,6,7,9,10,12,14],[0,2,3,5,6,7,8,10,12,14],[0,1,2,4,6,7,8,10,12,14]]
      };
      const clock=clocks[cells.length][pc(hook.shape[1]+hook.color)%3].slice();
      const cut=1+pc(hook.time[2]+hook.turn)%(clock.length-2);
      const off=clock[cut]+hook.turn;
      if(off>clock[cut-1] && off<clock[cut+1])clock[cut]=off;
      const notes=[];
      // Find a compact position with three chord tones reachable by the fretting hand.
      const pairs=[];
      const c=chord(T);
      for(let fret=2;fret<=11;fret++){
        const left=[];
        for(let s=0;s<6;s++){
          const open=tuning[s], candidates=[];
          for(let f=fret;f<=fret+3;f++)if(c.pcs.includes(pc(open+f)))candidates.push({s,f,p:open+f});
          if(candidates.length)left.push(candidates[0]);
        }
        if(left.length<3)continue;
        const bass=left.find(x=>x.p>=S.lo && x.s<=2 && pc(x.p)===c.root);
        if(!bass)continue;
        const others=left.filter(x=>x.s>bass.s && x.p>=bass.p+5);
        if(others.length<2)continue;
        const mid=others[0], highL=others[others.length-1];
        const taps=[];
        for(let f=highL.f+5;f<=Math.min(frets,highL.f+13);f++){
          const p=tuning[highL.s]+f;
          if(p>=S.lo && p<=S.hi && c.pcs.includes(pc(p)))taps.push({s:highL.s,f,p});
        }
        if(taps.length)pairs.push({bass,mid,highL,taps,score:Math.abs(fret-(5+hook.arch))});
      }
      if(!pairs.length){sing(k,k%2?'answer':'call');return}
      const {bass,mid,highL,taps}=pairs.sort((a,b)=>a.score-b.score)[0];
      const aim=base+hook.high+(k%4===2?hook.turn*3:0);
      const peak=taps.reduce((a,b)=>Math.abs(b.p-aim)<Math.abs(a.p-aim)?b:a);
      const hiB=taps.find(x=>x!==peak)||peak;
      const voices=[bass,mid,highL,highL,peak,hiB];
      for(let i=0;i<cells.length;i++){
        let v=cells[i];
        if(k%2===1 && v>=4)v=(v===5 ? 4 : 5);
        if(k%4===3 && i===cells.length-2 && v>=4)v=0;
        const n=voices[v];
        const prev=notes.at(-1);
        const gesture=v>=4?'tap':prev?.n.s===n.s && prev.n.p!==n.p?'pull':'pick';
        notes.push({n,gesture,at:clock[i]});
      }
      for(const {n,gesture,at} of notes){
        const stop=notes.find(z=>z.at>at&&z.n.s===n.s)?.at??16;
        play(T+at,Math.min(stop-at,at===0?8:4),n.p,gesture,gesture==='tap'?3:at===0?-3:-9,{string:n.s,fret:n.f});
      }
    }


    const paths=[
      ['call','answer','lift','close','fragment','breathe','answer','close'],
      ['call','answer','breathe','lift','call','pedal','fragment','close'],
      ['call','fragment','answer','breathe','lift','answer','call','close'],
      ['call','breathe','lift','answer','pedal','fragment','lift','close']
    ];
    const soloPath=R.pick([
      ['lift','rush','breathe','pedal','taps','fragment','rush','breathe'],
      ['fragment','pedal','rush','lift','breathe','rush','taps','close'],
      ['call','rush','taps','breathe','fragment','rush','lift','pedal']
    ]);
    const climax=Math.max(1,Math.floor(sec.length*(.62+.23*R.next())));
    for(let k=0;k<sec.length;k++) {
      const final=k===sec.length-1;
      let role;
      if(solo) {
        role=soloPath[k%8];
        if(k>=8 && k%4!==0 && R.chance(.48))role=R.pick(['taps','rush','lift','answer','pedal','fragment']);
        if(k===climax)role='peak';
        if(final)role=R.pick(['close','lift','breathe','rush']);
      } else if(riff) {
        role=k%2 ? (k%4===3?'close':(heavy||shuffle)?'pedal':'answer') : 'call';
      } else if(bridge) {
        role=R.pick(['breathe','fragment','answer','breathe','pedal']);
        if(final)role='lift';
      } else {
        const plan=(arch+(chorus?1:0)+Math.floor(k/8))%paths.length;
        role=paths[plan][k%8];
        if(chorus && k%4===0)role=k%8?'lift':'call';
        if(k===hook.echo && !chorus && sec.length>=4)role='lift';
        if(k>0 && !final && k%4!==0 && R.chance(lean?.12:.26))role=R.pick(heavy||shuffle?['fragment','rush','pedal']:['answer','fragment','breathe']);
        if(final && sec.length>2)role=R.chance(.45)&&!lean&&!airy?'rush':'close';
      }
      if(!solo && !riff && k===1 && intro)role="reply";
      if(!riff && !solo && intro && k===2 && !final && hook.echo!==2 && (role==="lift" || role==="call"))role=airy?"breathe":heavy?"pedal":"answer";
      if(!solo && !riff && !intro && k%4===1 && R.chance(.58))role='reply';
      if(airy && role==='pedal')role='reply';
      if(airy && role==='answer' && R.chance(.3))role='breathe';
      if(k>=4 && k%4===0 && !solo && !riff && R.chance(.44))role='fragment';
      if(lean && ['peak','rush','taps'].includes(role))role='fragment';
      if(final && isLast)role='end';
      if(intro && mode==='theme' && sec.length>=4 && k<(ctx.style.jsBandBars||0))continue;
      if(intro && mode==='theme' && k===ctx.style.jsBandBars && k>0)role='call';
      if(intro && mode==='theme' && k===ctx.style.jsBandBars+1 && !final)role='reply';
      if(type==='prism' && !lean && techniques && ctx.mel?.tapping!==false && mode==='theme' &&
        (intro||bridge||section==='outro'&&!final || section==='verse' && k%8>=4 && k%8<=5)) {
        weave(k);continue;
      }
      if(role==='end'||role==='breathe')breathe(k,role==='end');
      else if(role==='reply')replyToCall(k,k>1 && R.chance(.45));
      else if(role==='rush'||role==='peak')rush(k,role==='peak');
      else if(role==='taps')taps(k);
      else if(role==='pedal')pedal(k);
      else sing(k,role,role==='call'?0:Math.round(3*Math.sin(k*Math.PI/4))+R.int(-2,2));
    }
  };

  // Choose the harmony against the sounding landing, including the upper
  // partial of a pinch. A second guitarist starts the bend BELOW this target.
  JS.twin = function(n,ch,scale,lo,hi,octave) {
    const bend = n.tech?.bendType==='up' ? Number(n.tech.bend)||0 : 0;
    const target = n.pitch+(n.tech?.pinch ? 19 : bend);
    const choices=(octave?[12]:[3,4,8,9,5,12]).map(i=>target-i);
    const range=choices.filter(x=>x-bend>=lo && x-bend<=hi);
    const use=range.length ? range : choices;
    const p=use.find(x=>ch.pcs.includes(pc(x))) ?? use.find(x=>scale.includes(pc(x))) ?? use[0];
    return p-bend;
  };

  // Recheck the links of supporting guitars after all harmony, fingering and
  // groove changes. A repeated pattern can have a different predecessor each
  // time. Its first articulation has to be playable in every occurrence.
  JS.supportLinks = function(song) {
    const patterns=new Map(song.patterns.map(p=>[p.id,p]));
    for(const t of song.tracks){
      if(t.type!=='guitar' || !['rhythm','lead2','clean'].includes(t.styleTrack))continue;
      const voices=[];
      for(const clip of [...t.clips].sort((a,b)=>a.start-b.start)){
        const notes=patterns.get(clip.patternId)?.notes;
        if(!notes)continue;
        for(const n of notes) {
          const pos=clip.start+n.start-(clip.offsetTicks||0), x=n.tech;
          if(pos<clip.start || pos>=clip.start+clip.len)continue;
          const prev=voices[n.string];
          if(x && (x.p || x.h || x.slide==='legato')){
            const delta=prev ? n.pitch-prev.pitch : 0;
            const touch=prev && Math.abs(pos-prev.end)<.02 && delta && !prev.pinch;
            if(!touch || (x.h && delta<0) || (x.p && delta>0)){
              delete x.p; delete x.h;
              if(x.slide==='legato'){delete x.slide;delete x.slideTime}
            }
          }
          voices[n.string]={pitch:n.pitch, end:pos+n.dur, pinch:x?.pinch};
        }
      }
    }
  };

  // Additional progression families. Existing progressions, explicit choices,
  // section plans, meters and all other bands are left in place.
  const style=D.STYLES['Joe Satriani'];
  function changes(t,use,major,minor) {
    for(const [m,progs] of [['major',major],['minor',minor]])
      for(const c of progs.split('|'))style.progs.push({n:'JS · '+c,m,use,c,t});
  }
  // Sparse two-hand pieces in the reference set separate a repeating
  // middle-string figure from a moving upper voice. The outer voices here
  // come from the chosen progression and the same hook as the sung sections.
  style.types.prism={
    n:'Prism — two-hand tapping and suspended chords', w:1.5,
    d:'A clear, tapped introduction. Chord tones ring across strings before the band rises and a singing melody takes over.',
    set:{tempo:[92,136,114],swing:0,minor:.62,
      structures:{
        Short:'Intro:4 Verse:8 Chorus:8 Solo:8 Outro:4',
        Standard:'Intro:4 Verse:8 Chorus:8 Verse:8 Bridge:8 Solo:12 Chorus:8 Outro:8',
        Extended:'Intro:8 Verse:8 Chorus:8 Verse:16 Bridge:8 Solo:16 Chorus:8 Solo:8 Chorus:8 Outro:8'},
      melody:{heroes:['satriani'],scales:{always:true,all:{major:'Major',minor:'Natural Minor'},
        bridge:{major:'Lydian',minor:'Harmonic Minor'},solo:{major:'Lydian',minor:'Dorian'}}}},
    tracks:{
      keys:{on:false},clean:{on:false},lead2:{on:false},
      drums:{in:{intro:0,verse:1,chorus:1,bridge:0,solo:1,outro:0}},
      bass:{inst:'Electric Bass - Finger',in:{intro:0,verse:1,chorus:1,bridge:1,solo:1,outro:0}},
      rhythm:{on:true,in:{intro:0,verse:0,chorus:1,bridge:0,solo:1,outro:0},
        fx:'Clean + Chorus',riffs:{chorus:['0:O:8r 10:T:6r','0:O:12r 12:S:4'],solo:['0:T:8r 8:C:8r']}}
    }
  };
  changes('prism','intro verse','Iadd9 IV/I I II|I V/III vi IV|IV I ii V','i bIII IV iv|i bVI bVII i|i bVII bVI iv');
  changes('prism','chorus solo','IV V I vi|I II IV I|vi IV I V','bVI IV bIII bVII|i bIII bVII IV|bIII bVII i iv');
  changes('prism','bridge','ii IV vi V|I II I IV','iv bVI iv V7|bVI i bVII V7');
  changes('prism','outro','IV I II I|IV V IV I','iv bVI V7 i|bVI i bVII i');
  changes('skyline moonrise ballad','intro verse','Iadd9 IV/I Iadd9 V|vi IV I V|I V/III vi IV','i bVImaj7 bIII bVII|i iv7 bVI bVII|i bVII bVI iv');
  changes('skyline moonrise ballad','chorus solo','IV I vi V|vi V IV I|ii IV I V','bIII bVII iv i|bVI iv i bVII|iv bVI bVII i');
  changes('skyline moonrise ballad','bridge','vi iii IV V|ii vi IV V','iv7 i bVI V|bVI bVII bIII V');
  changes('rocker overdrive groove','intro verse solo','I I IV bVII|I IV bVII I|I II IV I','i i bVI bVII|i IV bVII i|i bIII IV bVII');
  changes('rocker overdrive groove','chorus bridge','bVII IV I I|IV bVII I V','bVI bIII bVII IV|bIII IV bVII i');
  changes('boogie','intro solo','I7 IV7 I7 V7|I7 I7 IV7 V7','i7 iv7 i7 V7|i i iv V7');
  changes('boogie','verse','I7 IV7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7','i7 i7 i7 i7 iv7 iv7 i7 i7 bVI V7 i7 V7');
  changes('boogie','chorus','IV7 I7 V7 I7','iv7 i7 V7 i7');
  changes('boogie rocker overdrive groove','outro','I bVII IV I|IV bVII IV I','i IV bVII i|bVI bVII IV i');
  changes('skyline ballad moonrise','outro','IV vi V I|vi IV V Iadd9','i bVI bVII i|bVI iv V i');

  // Give the band a rhythmic fingerprint related to the lead. Bass and kick
  // share a few accents, while leaving the intervening space to the guitar.
  JS.arrange = function(st,opts) {
    const hook=identity(opts.seed,st.type);
    const {family,time}=hook;
    const R=tune().makeRand(opts.seed^0x22d1);
    const tr=Object.fromEntries(st.tracks.map(t=>[t.id,t]));
    const {lead,bass,drums,rhythm,keys}=tr;
    const p=bass?.p?.style, kit=drums?.pat;
    const intro=family==='air', shuffle=family==='shuffle', pocket=family==='pocket';
    const hit=time.filter(t=>t>1 && t<8).at(-1) || 6;
    const late=time.filter(t=>t>9 && t<14)[0] || 12;
    if(lead) {
      lead.in={...lead.in,intro:1};
      lead.range=[intro?49:st.type==='prism'?40:45,84];
    }
    const pattern=(...onsets)=>Array.from({length:16},(_,i)=>onsets.includes(i)?(i%8?'x':'X'):'.').join('');
    st.jsTheme=true;
    st.jsBandBars=0;
    if(st.type==='prism' && p && kit){
      p.verse=R.pick(['0:R:8 10:5:2 12:3:4','0:R:6 8:8:4 14:A:2']);
      p.bridge='0:R:16';p.solo='0:R:4 6:5:2 8:8:4 12:5:2 14:A:2';
      kit.verse={kick:pattern(0,6,10),snare:pattern(8),hhc:pattern(0,2,4,6,8,10,12,14)};
      return st;
    }
    if(!p || !kit)return st;
    if(intro) {
      const floating=R.chance(.46);
      bass.in={...bass.in,intro:floating?0:1};
      if(keys)keys.in={...keys.in,intro:floating||R.chance(.42)?1:0};
      p.intro=R.pick(['0:R:10 12:5:4','0:R:8 8:8:4 12:5:2 14:A:2','0:R:16']);
      if(!floating){
        drums.in={...drums.in,intro:1};
        kit.intro={kick:pattern(0,8,late),snare:pattern(8),hhc:pattern(0,4,8,12)};
      }
      p.bridge=R.pick(['0:R:10 10:5:3 13:A:3','0:R:8 8:3:4 12:5:4','0:R:16']);
    } else if(shuffle) {
      p.intro=R.pick([p.intro,'0:R:4 4:3:2 6:5:2 8:6:2 10:b7:2 12:6:2 14:5:2']);
      kit.intro={...kit.intro,kick:pattern(0,hit,8,14)};
    } else {
      p.intro='0:R:'+hit+' '+hit+':5:'+(8-hit)+' 8:8:'+(late-8)+' '+late+':5:'+(14-late)+' 14:A:2';
      kit.intro={kick:pattern(0,hit,8,late),snare:pattern(4,12),hhc:pattern(0,2,4,6,8,10,12,14)};
      if(pocket) {
        p.verse=R.pick([p.verse,'0:R:3 3:8:1 6:5:2 8:R:3 11:3:2 14:A:2','0:R:2 3:5:1 4:8:3 8:R:2 10:5:3 13:A:3']);
      } else if(rhythm?.riffs) {
        rhythm.riffs.intro=['0:C:2a '+hit+':c:1p 8:O:2a '+late+':c:1p 14:C:2a',
          '0:c:2p 2:c:2p 4:C:2a 6:c:2p 8:c:2p 10:c:2p 12:O:4r'];
      }
    }
    if(kit.solo && !intro && R.chance(.56))kit.solo.kick=pattern(0,hit,8,late,14);
    const rhythmOn=opts.tracks?.rhythm?.on && (opts.tracks.rhythm.play||rhythm?.play)==='bandriff';
    if(!intro && rhythmOn && rhythm?.riffs) {
      // Follow the attack pattern of the motif on the bottom strings, then
      // answer it in octaves. Use only chord / scale tones and rests.
      const beatList=[...new Set([0,...time])].sort((a,b)=>a-b);
      const strike=(turn=false)=>beatList.map((b,j)=>{
        const strong=j===0||j===hook.accent||b===8;
        const value=strong ? (turn?'O':'C') : j%2?'0':turn?'7':'c';
        const length=Math.min((beatList[j+1]??16)-b,strong?4:2);
        return b+':'+value+':'+length+(strong?'a':j%2?'p':'.');
      }).join(' ');
      if(hook.opening==='rhythm' || hook.opening==='duet') {
        rhythm.in={...rhythm.in,intro:1};
        rhythm.riffs.intro=[strike()+' | '+strike(true)];
        if(hook.opening==='rhythm' && !opts.director?.enabled && opts.leadPlan?.intro==='melody')
          st.jsBandBars=R.pick([1,2]);
      }
    }
    return st;
  };
})(window.SDAW);
