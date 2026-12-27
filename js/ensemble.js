/* The ensemble is a separate player for the original CC0 VSCO section recordings.
   Keep project pitches, note lengths, techniques and synth pads independent. */
(function(D) {
  'use strict';
  const E=D.ensemble={};
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const presets={
    warm:['Warm strings','Gentle bow changes and a mellow top for a vocal arrangement.',.68,.68,.61,.64],
    chamber:['Chamber strings','A smaller section with clearer attacks and less doubling.',.4,.36,.73,.14],
    concert:['Concert strings','Full, expressive bows and a wide range of dynamics.',.43,.51,.86,.80],
    cinema:['Cinematic strings','A broad section with gradual swells and long releases.',.57,.84,.90,1],
    classic:['Original synth','The original three-oscillator string sound.']
  };
  const fields=['stringWarmth','stringAttack','stringExpression','stringBlend'];
  const mode=t=>Object.hasOwn(presets,t.params?.sectionPreset)?t.params.sectionPreset:'warm';
  const amount=(t,index)=>clamp(t.params?.[fields[index]]??presets[mode(t)][index+2]?? .5,0,1);
  E.is=t=>t?.engine==='strings'&&!t.plugin&&!t.sampler?.zones?.length&&
    !/\bpad\b/i.test(t.instrument||'');
  E.active=t=>E.is(t)&&mode(t)!=='classic';
  E.describe=t=>mode(t)==='classic'?presets.classic[1]:presets[mode(t)][0]+' · Recorded violins, violas, cellos and double basses';
  const names=['contrabass','cello','viola','violin-section','violin'];
  const pan=[.27,.2,.04,-.22,-.29];
  const banks=new Map(),loads=new Map(),failed=new Set();
  const stats={played:0,fallback:0,missing:0,connected:0,held:0,arco:0,short:0,pizz:0,sources:0,bytes:0};
  E.stats=()=>({...stats,loaded:[...banks.keys()],failed:[...failed]});
  const sampleRate=24000;
  let decoder;
  // The Opus data is shared with the individual instruments. Trim silence once,
  // correct slow changes in level and blend into an earlier part of the same bow.
  function prepare(decoded,meta){
    const [,art,root,layer,rr,startMs,lengthMs,cents,level,curve]=meta;
    const offset=Math.round(startMs*sampleRate/1000);
    const length=Math.min(decoded.length-offset,Math.round(lengthMs*sampleRate/1000));
    if(length<32)throw Error('Invalid string recording');
    const buffer=decoder.createBuffer(decoded.numberOfChannels,length,sampleRate);
    const loop=art==='arco'?Math.round(length*.31):0;
    const fade=Math.min(Math.round(.34*sampleRate),loop);
    const stride=Math.round(sampleRate*.12);
    for(let k=0;k<buffer.numberOfChannels;k++){
      const src=decoded.getChannelData(k),out=buffer.getChannelData(k);
      out.set(src.subarray(offset,offset+length));
      if(!loop)continue;
      for(let i=0;i<length;i+=stride){
        const j=i/stride,from=curve[j]||1,change=((curve[j+1]||from)-from)/stride;
        const end=Math.min(length,i+stride);
        for(let s=i;s<end;s++)out[s]*=from+(s-i)*change;
      }
      // At the loop boundary the last sample and the next one are neighbours
      // of the original recording, including on the second channel.
      for(let i=0;i<fade;i++){
        const a=(i+1)*Math.PI/(2*fade);
        out[length-fade+i]=out[length-fade+i]*Math.cos(a)+out[loop-fade+i]*Math.sin(a);
      }
    }
    return {art,root,layer,rr,buffer,level,cents,loop:loop/sampleRate};
  }
  // Bound the number of simultaneous WebView decoders, including when
  // several string tracks ask for the same material in the same frame.
  const queue=[];
  let active=0;
  function next(){
    while(active<4&&queue.length){
      const item=queue.shift();active++;
      item.work().then(item.done,item.fail).finally(()=>{active--;next()});
    }
  }
  const submit=work=>new Promise((done,fail)=>{queue.push({work,done,fail});next()});
  // A song needs a small subset of the library. Select samples from the
  // complete metadata, never from whichever decodes happen to finish first.
  const catalog=names.map(name=>D.stringProfiles[name].map(meta=>({
    name,meta,art:meta[1],root:meta[2],layer:meta[3],rr:meta[4],sample:null
  })));
  const zones=new Map();
  function candidates(desk,art,pitch,layer){
    const key=[desk,art,pitch,layer].join('/');
    if(zones.has(key))return zones.get(key);
    let best=Infinity,choices=[];
    for(const rec of catalog[desk]){
      if(rec.art!==art)continue;
      const score=2*Math.abs(pitch-rec.root)+(layer===rec.layer?0:1);
      if(score<best){best=score;choices=[]}
      if(score===best)choices.push(rec);
    }
    zones.set(key,choices);
    return choices;
  }
  function load(rec){
    if(rec.sample||failed.has(rec.name))return;
    if(!loads.has(rec)){
      const {name,meta}=rec;
      const task=D.bowed.recordings(name).then(rows=>submit(async()=>{
        decoder ||= new OfflineAudioContext(2,1,sampleRate);
        const [i,art,root,layer,rr]=meta,row=rows[i];
        if(!row||row[0]!==art||row[1]!==root||row[2]!==layer||row[3]!==rr)throw Error('Recording profile mismatch');
        const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(row[4]):Uint8Array.from(atob(row[4]),ch=>ch.charCodeAt(0));
        const s=rec.sample=prepare(await decoder.decodeAudioData(bytes.buffer),meta);
        banks.set(name,true);
        stats.bytes+=s.buffer.length*s.buffer.numberOfChannels*4;
      })).catch(e=>{
        if(!failed.has(name)){
          failed.add(name);
          console.warn('String section unavailable',name,e);
          if(failed.size===1)D.toast?.('String recordings unavailable. Using the closest available sound.');
        }
      }).finally(()=>loads.delete(rec));
      loads.set(rec,task);
    }
    return loads.get(rec);
  }
  E.libraryKey=t=>E.active(t)?t.id:null;
  E.whenReady=(t,notes)=>{
    if(!E.active(t))return null;
    const song=D.store.song,td=15/(song?.tempo||120),needed=new Set(),checked=new Set();
    function check(n){
      const p=typeof n==='number'?n:n.pitch,tech=n.tech||{};
      const short=tech.stacc||tech.marcato||tech.trem||!tech.arco&&(n.seconds??n.dur*td)<.28;
      const arts=tech.pizz?['pizz']:short?['arco','short']:['arco'];
      for(const art of arts){
        const key=art+p;
        if(checked.has(key))continue;
        checked.add(key);
        // A note can be an inner part in one chord and a melody in the next.
        const ids=new Set([0,1,2].flatMap(rank=>desks(p,{rank,count:3})));
        for(const id of ids)if(id!=null)for(const layer of [0,1])
          for(const rec of candidates(id,art,p,layer))needed.add(rec);
      }
    }
    if(notes)notes.forEach(check);
    else{
      const clips=new Set((t.clips||[]).map(c=>c.patternId));
      const selected=D.audio?.patternMode&&D.store.selPattern()?.id;
      for(const p of song?.patterns||[])if(clips.has(p.id)||p.id===selected)
        for(const n of p.notes||[])check(n);
    }
    const jobs=Array.from(needed,load).filter(Boolean);
    return jobs.length?Promise.all(jobs):null;
  };
  E.preload=t=>E.whenReady(t)||Promise.resolve();
  // Plan the individual parts from the playback index only. A phrase can
  // cross clip boundaries. Neighbouring notes within a chord are not slurs.
  E.phraseIndex=index=>{
    const tracks=new Map();
    for(const [tick,events] of Object.entries(index))for(const ev of events){
      if(!ev.note||!E.active(ev.track))continue;
      const t=ev.track;
      if(!tracks.has(t))tracks.set(t,[]);
      tracks.get(t).push({at:Number(tick)+(ev.frac||0),p:ev.note.pitch,ev});
    }
    for(const events of tracks.values()){
      events.sort((a,b)=>a.at-b.at||a.p-b.p);
      const last=new Map(),repeat=new Map();
      for(let i=0;i<events.length;){
        let end=i+1;
        while(end<events.length&&events[end].at-events[i].at<.04)end++;
        const count=end-i;
        for(let j=i;j<end;j++){
          const {ev,p,at}=events[j],n=ev.note,tech=n.tech||{};
          const rank=j-i,part=(n.voice||0)+'/'+(count-rank);
          const prev=last.get(part),rr=repeat.get(p)||0;
          const info=ev.strings={rr,rank,count,seed:((Math.round(at*6)*83+p*67+rr*41)%251)/251};
          if(prev&&Math.abs(prev.end-at)<.9&&Math.abs(prev.pitch-p)<=7&&!prev.short&&
            !tech.pizz&&!tech.stacc&&!tech.accent&&!tech.marcato&&!tech.trem){
            info.join=true;prev.info.link=true;
            info.common=prev.pitch===p;
          }
          last.set(part,{end:at+(ev.dur||n.dur),pitch:p,info,short:tech.pizz||tech.stacc||tech.trem});
          repeat.set(p,rr+1);
        }
        i=end;
      }
    }
  };
  const previewCounts=new WeakMap();
  function take(id,art,pitch,layer,rr){
    const list=candidates(id,art,pitch,layer);
    const rec=list[rr%list.length];
    if(rec?.sample)return rec.sample;
    if(rec)load(rec);
    // A live edit may introduce a new pitch while the transport is running.
    // Stay acoustic until that recording arrives, even on the first pass.
    let nearest=null,cost=Infinity;
    for(const bank of catalog)for(const r of bank){
      if(!r.sample)continue;
      const distance=Math.abs(r.root-pitch)+(r.art!==art?32:0)+(r.name!==names[id]?3:0)+(r.layer!==layer?1:0);
      if(distance<cost){nearest=r.sample;cost=distance}
    }
    stats.missing++;
    return nearest;
  }
  // Darker lower desk for the bottom of a chord, singing violins above.
  function desks(p,f){
    if(p<37)return [0,1];
    if(p<49)return [1,p<39?0:null];
    if(p<55||p<=59&&f.rank===0&&f.count>1)return [1,2];
    if(p<57||p<65&&f.rank<f.count-1)return [2,p<57?1:3];
    if(p<=74)return [3,2];
    if(p<=76)return [3,null];
    return [4,p<81?3:null];
  }
  function addVoice(c,t,s,id,p,at,dur,opts,input,keep,pitchTech,settings,weight){
    const tech=opts.tech||{},f=opts.strings||{},v=settings.velocity;
    const sustained=s.art==='arco',pizz=s.art==='pizz';
    const {warm,attack,expression,level,seed,join,link}=settings;
    const source=c.createBufferSource(),volume=c.createGain(),tone=c.createBiquadFilter();
    source.buffer=s.buffer;
    if(s.loop){source.loop=true;source.loopStart=s.loop;source.loopEnd=s.buffer.duration}
    const rate=2**((p-s.root-s.cents/100)/12);
    // Small timing differences are bounded in seconds, never accumulated.
    const start=at+Math.min(.024,dur*.07)*expression*((seed+.23*id+.2*s.layer)%1);
    pitchTech(source.playbackRate,rate,start,dur,tech,t.technique||{},opts.prevPitch,p);
    const resume=opts.heldBow||f.common;
    const skip=sustained?(resume?s.loop*.8:join ? .26+seed*.35:Math.min(.23,dur*.12)*seed):0;
    const fade=sustained?Math.min(dur*.35,resume ? .065:join ? .075:
      (.035+.155*attack)*(tech.accent ? .4:1)*(1.18-.48*v)):.003;
    const release=sustained?(link ? .135+.055*attack:.18+.26*attack):pizz ? .15:.068;
    const gate=sustained?dur:Math.min(dur,pizz ? .73:.29,s.buffer.duration/rate*.93);
    const end=start+gate;
    const gain=s.level*level*weight*(sustained?1:pizz ? .86:1.03)*(1-.12*warm*clamp((p-65)/13,0,1));
    const G=volume.gain;
    G.setValueAtTime(0,start);
    G.linearRampToValueAtTime(gain*(sustained?1-.13*expression:1),start+Math.min(fade,gate*.3));
    if(sustained&&gate>.32){
      const crest=gate*(.41+.23*seed);
      G.linearRampToValueAtTime(gain*(1+expression*(.10+.08*seed)),start+crest);
      G.linearRampToValueAtTime(gain*(1-expression*(link ? .06:.22)),end);
    }else G.linearRampToValueAtTime(gain,end);
    G.linearRampToValueAtTime(gain*(link ? .31:.22),end+release*.52);
    G.linearRampToValueAtTime(0,end+release);
    // The sample carries the bow noise and natural pitch movement.
    tone.type='lowpass';tone.Q.value=-2;
    const hz=clamp((1800+8000*(1-warm)**1.52+1570*v)*settings.brightness*(tech.pm ? .48:1),800,11000);
    tone.frequency.setValueAtTime(hz,start);
    if(sustained)tone.frequency.linearRampToValueAtTime(hz*(1-.14*expression),end);
    const seat=c.createStereoPanner();
    seat.pan.value=pan[id];
    source.connect(tone).connect(volume).connect(seat).connect(input);
    source.onended=()=>{source.disconnect();tone.disconnect();volume.disconnect();seat.disconnect()};
    const stop=end+release+.01;
    source.start(start,skip);source.stop(stop);keep(source,stop);stats.sources++;
  }
  E.play=(c,t,p,at,duration,opts,input,keep,pitchTech)=>{
    if(!E.active(t))return false;
    const tech=opts.tech||{},f=opts.strings||{},dur=Math.max(.022,duration);
    const rr=f.rr??(previewCounts.get(t)||0);
    if(!opts.strings)previewCounts.set(t,rr+1);
    const seed=f.seed??((rr*71+p*23)%137)/137;
    const warm=amount(t,0),attack=amount(t,1),expression=amount(t,2),blend=amount(t,3);
    const raw=clamp((opts.vel??92)/127,0,1);
    if(raw===0)return true;
    const join=f.join||['continue','stop'].includes(tech.bowSlur);
    const link=f.link||['start','continue'].includes(tech.bowSlur);
    const art=tech.pizz?'pizz':tech.stacc||tech.marcato||(!tech.arco&&!opts.heldBow&&!join&&dur<.23)?'short':'arco';
    const [desk,second]=desks(p,f);
    const force=clamp(raw+(tech.accent ? .04:0)+(.5-warm)*.13,.01,1);
    const cross=clamp((force-.42)/.38,0,1);
    const layer=Number(force>=.62);
    const voices=[];
    function add(id,l,w){
      if(id==null||w<=.04)return;
      const s=take(id,art,p,l,rr);
      if(s&&!voices.some(v=>v.s===s))voices.push({id,s,w});
    }
    if(art==='arco'){
      add(desk,0,Math.cos(cross*Math.PI*.5));
      add(desk,1,Math.sin(cross*Math.PI*.5));
      add(second,layer,blend*(f.count>3 ? .54:.86));
    }else add(desk,layer,1);
    if(!voices.length){stats.fallback++;return false}
    const strength=.7*(raw/.7)**(.73+expression*.56);
    const level=1.125*strength*(1+expression*(seed-.5)*.065)*(f.count>4 ? .95:1);
    const settings={velocity:raw,level,seed,join,link,attack,warm,expression,
      brightness:clamp(((t.params?.cutoff??2200)/2200)**.75,.22,2)};
    const norm=Math.hypot(...voices.map(v=>v.w));
    for(const v of voices)addVoice(c,t,v.s,v.id,p,at,dur,opts,input,keep,pitchTech,settings,v.w/norm);
    stats.played++;stats[art]++;
    if(join)stats.connected++;
    if(opts.heldBow)stats.held++;
    return true;
  };
  E.controls=t=>{
    const {el,store}=D;
    const change=(title,fn)=>store.mutate(title,()=>{t.params ||= {};fn(t.params)});
    const choice=el('select',{'aria-label':'String ensemble sound','data-order':'keep',onchange:e=>{
      const next=e.target.value;
      change('String ensemble sound',p=>{
        p.sectionPreset=next;
        if(next!=='classic')for(const key of fields)delete p[key];
      });
      E.preload(t);refresh();
    }},Object.entries(presets).map(([id,[name]])=>el('option',{value:id,selected:mode(t)===id?true:null},name)));
    const hints=['Soften the upper harmonics of the bow','How gradually long notes begin and end',
      'Difference between soft notes, swells and accents','Blend neighbouring string sections on the same pitch'];
    const rows=el('div',{class:'ensemble-rows'}),description=el('div',{class:'ensemble-copy'});
    function refresh(){
      description.textContent=presets[mode(t)][1];
      rows.hidden=mode(t)==='classic';
      rows.replaceChildren(...['Warmth','Bow softness','Expression','Section blend'].map((name,k)=>{
        const value=Math.round(amount(t,k)*100),out=el('output',{},value+'%');
        const range=el('input',{type:'range','aria-label':name,min:0,max:100,step:1,value,
          oninput:e=>{out.textContent=e.target.value+'%'},
          onchange:e=>{out.textContent=e.target.value+'%';change('Strings · '+name,p=>{p[fields[k]]=Number(e.target.value)*.01})}});
        return el('label',{title:hints[k],'data-help':hints[k]},[el('span',{},name),range,out]);
      }));
    }
    refresh();
    const brightness=el('output',{},(t.params?.cutoff??2200)+' Hz');
    const cutoff=el('input',{type:'range',min:300,max:9000,step:10,value:t.params?.cutoff??2200,'aria-label':'Brightness',
      oninput:e=>{brightness.textContent=e.target.value+' Hz'},
      onchange:e=>change('String brightness',p=>{p.cutoff=Number(e.target.value)})});
    const filter=el('label',{class:'ensemble-filter',title:'Tone control shared with the original synth'},[el('span',{},'Brightness'),cutoff,brightness]);
    const listen=el('button',{type:'button',class:'btn small','data-help':'Preview this track with a short chord progression',onclick:()=>D.audio.previewEnsemble(t)},'▶ Hear strings');
    return el('div',{class:'ensemble-controls'},[el('div',{class:'ensemble-sound'},[choice,listen]),description,rows,filter]);
  };
})(window.SDAW);
