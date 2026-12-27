/* ScoreDAW | basses recorded by Karoryfer Samples, CC0 (licenses/Bass-samples.md).
 * All musical decisions are made on the event index. No rewriting notes or
 * shifting the groove on disk. Real time, offline mix, stems and freeze share it.
 */
(function (D) {
  'use strict';
  const B = D.bass = {};
  const root = new URL('../assets/bass/', document.currentScript.src);
  const clamp = (n,a,b)=>Math.min(b,Math.max(a,n));
  const banks = new Map(), loading = new Map(), registered = new Map(), failures = new Set();
  const stats = { played:0, fallback:0, muted:0, connected:0, damped:0 };
  const counts = { finger:258, pick:128, upright:217, effects:117 };
  const sampleRate=24000;
  let decoder;
  const nativeBass = t => t?.engine==='bass' && !t.plugin && !t.sampler?.zones?.length;
  B.kind = t => /upright|double bass|baby bass|acoustic bass/i.test(t.instrument) ? 'upright' :
    /\bpick\b/i.test(t.instrument) ? 'pick' : 'finger';
  B.libraryKey = t => nativeBass(t)&&t.params?.bassModel!=='classic'?B.kind(t):null;
  B.stats=()=>({...stats,loaded:[...banks.keys()],failed:[...failures]});
  B.describe=t=>t.params?.bassModel==='classic'?'Original string model':({
    upright:'Acoustic upright · plucked strings, wood and muted notes',
    finger:'Hollow-body bass · fingerstyle, soft to firm',
    pick:'Solid-body bass · pick, defined attack'
  })[B.kind(t)];
  B.register=(key,rows)=>{
    if(Object.hasOwn(counts,key)&&rows.length===counts[key]) registered.set(key,rows);
  };
  async function decode(key) {
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL(key+'.js?v=43a',root);
      script.onload=()=>{script.remove();resolve()};
      script.onerror=()=>{script.remove();reject(Error('Missing bass recordings: '+key))};
      document.head.appendChild(script);
    });
    const rows=registered.get(key);
    if(!rows)throw Error('Incomplete bass recordings: '+key);
    registered.delete(key);
    // A single 24 kHz decoder avoids resampling every recording to 48/96 kHz
    // (or decoding them again) whenever a new offline context is created.
    decoder ||= new OfflineAudioContext(1,1,sampleRate);
    const map={};
    let index=0;
    async function worker(){
      while(index<rows.length){
        const row=rows[index++], [layer,note,cents,level,loop,length,encoded]=row;
        row.length=0;
        const slot=map[layer]||=(new Map());
        if(!slot.has(note))slot.set(note,[]);
        const take={note,cents,level,loop,length};
        // Reserve before awaiting so decoder completion order never changes RR.
        slot.get(note).push(take);
        const raw=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),v=>v.charCodeAt(0));
        const b=await decoder.decodeAudioData(raw.buffer);
        if(b.numberOfChannels!==1 || b.sampleRate!==sampleRate || Math.abs(b.length-length)>2)throw Error('Bass sample length mismatch');
        take.buffer=b;
      }
    }
    await Promise.all(Array.from({length:4},worker));
    banks.set(key,map);
  }
  function load(key) {
    if(banks.has(key)||failures.has(key))return;
    if(!loading.has(key)){
      const task=decode(key).catch(err=>{
        failures.add(key);
        console.warn(err);
        D.toast?.(key==='effects'?'Bass noises unavailable.':'Bass recordings unavailable. Using the original string model.');
      }).finally(()=>loading.delete(key));
      loading.set(key,task);
    }
    return loading.get(key);
  }
  B.preload = B.whenReady = t=>{
    const key=B.libraryKey(t); if(!key)return;
    const a=load(key), b=load('effects');
    if(a||b)return Promise.all([a,b]);
  };
  // Neighbouring notes drive articulation, independent of seeking, export and
  // playback order. Keep simultaneous notes (double stops) and explicit ties.
  B.phraseIndex=idx=>{
    const tracks=new Map();
    for(const k of Object.keys(idx)){
      for(const ev of idx[k]){
        if(!ev.note||!nativeBass(ev.track))continue;
        const key=ev.track.id+'|'+(ev.note.voice||0);
        if(!tracks.has(key))tracks.set(key,[]);
        tracks.get(key).push({at:+k+(ev.frac||0),ev});
      }
    }
    for(const phrase of tracks.values()){
      phrase.sort((a,b)=>a.at-b.at);
      const repeats=new Map();
      for(let i=0;i<phrase.length;i++){
        const {ev,at}=phrase[i],n=ev.note,p=phrase[i-1],q=phrase[i+1];
        const prev=p?.ev.note, next=q?.ev.note;
        const rr=repeats.get(n.pitch)||0;
        repeats.set(n.pitch,rr+1);
        const gap=p?at-p.at-(p.ev.dur||prev.dur):100;
        const single=(!p||at-p.at>.04)&&(!q||q.at-at>.04);
        const joined=single&&gap>=-.35&&gap<.47&&Math.abs(n.pitch-prev.pitch)<=5;
        const ahead=q?q.at-at:Infinity;
        const link=single&&next&&Math.abs(ahead-(ev.dur||n.dur))<.52;
        ev.bass={rr,joined,repeat:joined&&prev.pitch===n.pitch,interval:joined?n.pitch-prev.pitch:0,
          link,slur:!!(link&&(next.tech?.h||next.tech?.p||next.tech?.slide==='legato')),
          ahead,first:!p||gap>=1.5,accent:at%4<.04,short:(ev.dur||n.dur)<=1.15};
      }
    }
  };
  const audition=new WeakMap();
  function next(t){const n=audition.get(t)||0;audition.set(t,n+1);return n}
  function nearest(map,pitch,rr) {
    if(!map)return null;
    let best=Infinity,list;
    for(const [key,takes] of map){
      const d=Math.abs(key-pitch);
      if(d<best){best=d;list=takes}
    }
    return list?.[rr%list.length];
  }
  function layerFor(kind,v,tech,dur,legato,pitch){
    const force=legato?v*.72:tech.pm?v*.77:v;
    if(kind==='upright'){
      if(force<.34&&pitch>=29&&pitch<=49&&dur<1.5)return 'pluck';
      return force<.43?'1':force<.68?'2':force<.86?'3':'4';
    }
    if(kind==='pick')return force<.805?'f':'ff';
    if((tech.stacc||tech.pm)&&dur<.34&&v>.53&&!legato)return 'stac';
    return force<.42?'p':force<.63?'mp':force<.83?'mf':'f';
  }
  function touch(c,layer,pitch,rr,at,amp,len,input,keep) {
    const take=nearest(banks.get('effects')?.[layer],pitch,rr);
    if(!take||amp<.00025)return false;
    const s=c.createBufferSource(),g=c.createGain();
    s.buffer=take.buffer;
    s.playbackRate.value=2**(clamp(pitch-take.note,-4,4)/12);
    const out=at+len;
    g.gain.setValueAtTime(.00001,at);
    g.gain.linearRampToValueAtTime(amp*take.level,at+.002);
    g.gain.exponentialRampToValueAtTime(.00001,out);
    s.connect(g);g.connect(input);s.start(at);s.stop(out+.005);keep(s,out+.005);
    return true;
  }
  B.play=(c,t,pitch,at,duration,opts,input,keep,pitchTech)=>{
    const kind=B.libraryKey(t);
    if(!kind)return false;
    const bank=banks.get(kind);
    if(!bank){B.whenReady(t);stats.fallback++;return false}
    const p=t.params||{},T=t.technique||{},tech=opts.tech||{},f=opts.bass||{};
    const rr=f.rr??next(t),upright=kind==='upright',picked=kind==='pick';
    if(tech.strum&&opts.strumIndex!=null)at+=opts.strumIndex*.012;
    const tone=clamp(p.brightness??(upright ? .22:picked ? .6:.46),0,1);
    const dynamics=clamp(p.bassDynamics??.72,0,1);
    const player=clamp(p.bassFeel??.72,0,1);
    const noise=clamp(p.bassNoise??.37,0,1);
    const touchVel=clamp((opts.vel??100)/127,0,1);
    if(!touchVel)return true;
    const vel=clamp(touchVel*(1+player*((f.first ? .035:0)+(f.accent ? .021:0)+(f.repeat?-.024:0)+(f.short?-.037:0))),.006,1);
    const v=.75*Math.pow(vel/.75,.62+dynamics*.70);
    if(tech.mute){
      const layer=upright?'ghost':vel<.57?'ghost_p':'ghost_f';
      if(touch(c,layer,pitch,rr,at,.76*v,.215,input,keep)){stats.muted++;return true}
      return false;
    }
    const harmonic=tech.harm||tech.ah||tech.pinch;
    let actual=pitch+(harmonic?(tech.pinch?19:12):0);
    const connected=!!(tech.h||tech.p||tech.tap||tech.slide==='legato');
    const flow=f.joined&&f.interval!==0&&!tech.accent&&!tech.stacc&&!tech.pm;
    const legato=connected||!!(flow&&player>.3&&Math.abs(f.interval)<=2&&vel<.62);
    let dur=Math.max(.022,duration);
    if(tech.pm)dur=Math.min(dur,.28);
    if(f.slur&&!tech.stacc&&!tech.pm&&!tech.ring)dur=dur+player*.018;
    const layer=layerFor(kind,vel,tech,dur,legato,pitch);
    const take=nearest(bank[layer],actual,rr);
    if(!take){stats.fallback++;return false}
    const rate=2**((actual-take.note+take.cents/100)/12);
    const src=c.createBufferSource();
    src.buffer=take.buffer;
    if(take.loop){src.loop=true;src.loopStart=take.loop/sampleRate;src.loopEnd=take.length/sampleRate}
    pitchTech(src.playbackRate,rate,at,dur,tech,T,opts.prevPitch,pitch);
    // A legato transition starts in the vibrating body rather than repeating a hard attack.
    const onset=connected ? .043:legato ? .018:0;
    const attack=connected ? .021:legato ? .010:.0015;
    const base=take.level*v*(upright?1.17:1.04)*(connected ? .84:1)*(tech.ghost ? .8:1)*(harmonic ? .65:1);
    const gain=c.createGain(),lp=c.createBiquadFilter();
    lp.type='lowpass';lp.Q.value=-2;
    const colour=(picked?1.18:1)*(harmonic?1.4:1)*2**((T.attack??.6)-.6);
    const cutoff=clamp((700+8000*tone**1.48+2600*vel**2)*colour,480,10800);
    const dark=tech.pm ? .24:tech.ghost ? .40:legato ? .56:1;
    lp.frequency.setValueAtTime(Math.max(440,cutoff*dark),at);
    lp.frequency.exponentialRampToValueAtTime(Math.max(380,cutoff*dark*(.49+.18*tone)),at+Math.min(.26,dur*.82));
    const warm=clamp(p.bassWarmth??.62,0,1);
    const body=c.createBiquadFilter();
    body.type='peaking';body.frequency.value=upright?128:115;body.Q.value=.77;
    body.gain.value=(warm-.43)*8+((T.resonance??.7)-.7)*3;
    src.connect(lp);lp.connect(body);body.connect(gain);gain.connect(input);
    const release=tech.stacc||tech.pm ? .049:f.slur ? .068:f.link ? .083:upright ? .206:.146;
    const tail=at+dur;
    const sustain=clamp(((p.decay??.996)-.985)/.0145,0,1);
    const naturalDrop=tech.pm?14:(1-sustain)**2*3;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(base,at+attack);
    const held=take.loop?Math.max(.1,(take.loop/sampleRate-onset)/rate):dur;
    const envelope=dt=>Math.max(.00001,base*Math.exp(-naturalDrop*dt-Math.max(0,dt-held)*(upright?1.05:.55)));
    if(dur>held)gain.gain.exponentialRampToValueAtTime(envelope(held),at+held);
    gain.gain.exponentialRampToValueAtTime(envelope(dur),tail);
    gain.gain.exponentialRampToValueAtTime(.00001,tail+release);
    src.start(at,onset);src.stop(tail+release+.004);keep(src,tail+release+.004);
    // A string only clicks when it is actually damped, never over a slide or tied ring.
    if(!connected&&!tech.pm&&!tech.ghost&&!tech.ring&&!harmonic&&!f.slur&&dur>.115&&dur<2.5&&layer!=='stac'){
      const level=(upright ? .30:.19)*noise*v*(f.link ? .46:1)*Math.exp(-dur*.87);
      if(touch(c,upright?'mute':'rel',pitch,rr,tail,level,.155,input,keep))stats.damped++;
    }
    stats.played++;
    if(legato)stats.connected++;
    return true;
  };

  B.controls=t=>{
    const {el,store}=D,p=t.params;
    const model=el('select',{'aria-label':'Bass sound',onchange:e=>{
      store.mutate('Bass sound',()=>{p.bassModel=e.target.value});
      B.preload(t); refresh();
    }},[['recorded','Recorded bass'],['classic','Original string model']].map(([v,label])=>el('option',
        {value:v,selected:(p.bassModel||'recorded')===v},label)));
    const level=(name,k,init,help)=>{
      const display=el('output',{},Math.round(100*(p[k]??init))+'%');
      const control=el('input',{type:'range',min:0,max:100,step:1,value:Math.round(100*(p[k]??init)),
        'aria-label':name,oninput:e=>{display.textContent=e.target.value+'%'},
        onchange:e=>store.mutate('Bass · '+name,()=>{p[k]=Number(e.target.value)/100})});
      return el('label',{'data-help':help},[el('span',{},name),control,display]);
    };
    const rows=el('div',{class:'bass-sliders'},[
      level('Warmth','bassWarmth',.62,'Body resonance around the low notes'),
      level('Dynamics','bassDynamics',.72,'Contrast between soft and accented notes'),
      level('Phrasing','bassFeel',.72,'Subtle downbeats, connected runs and repeated attacks'),
      level('String noise','bassNoise',.37,'Real string release and damping sounds · 0% turns them off')
    ]);
    const description=el('div',{class:'bass-description'});
    function refresh(){rows.hidden=p.bassModel==='classic';description.textContent=B.describe(t)}
    refresh();
    return el('div',{class:'bass-controls'},[model,description,rows]);
  };
})(window.SDAW);
