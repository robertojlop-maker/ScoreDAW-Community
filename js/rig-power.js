/* Real-time only. Offline renders always use the full signal path. */
(function(D){
  'use strict';
  const P=D.rigPower={protected:false, events:[], pressure:0};
  let run=-1, last=0, lost=0, strikes=0, lastDelay=0;
  // During realtime playback anticipate a layer of backing voices over a full band.
  // Re-evaluate after each seek or start, never during offline export or pattern audition.
  P.startRun=function(from){
    const a=D.audio,ts=D.store.song.tracks,solo=ts.some(t=>t.solo);
    P.dense=false;
    if(!a.playing||a.patternMode||a.offline||(D.settings?.data?.ampPlayback||'auto')!=='auto')return;
    const audible=ts.filter(t=>(a.audition?a.audition.ids.has(t.id):!t.mute&&(!solo||t.solo))&&t.clips?.some(c=>c.start+c.len>from));   // 0.1.67 · track preview
    if(audible.length<7||!audible.some(t=>t.engine==='vozviva')||!audible.some(t=>t.engine==='rig'))return;
    const bar=D.barTicks(D.store.song);
    const windows=new Map();
    for(const t of audible)for(const c of t.clips){
      if(c.start+c.len<=from)continue;
      for(let k=Math.floor(Math.max(from,c.start)/bar);k<Math.min(Math.floor(from/bar)+512,Math.ceil((c.start+c.len)/bar));k++){
        const w=windows.get(k)||new Set();windows.set(k,w);w.add(t);
        if(w.size>=7&&[...w].some(t=>t.engine==='vozviva')&&[...w].some(t=>t.engine==='rig')){
          P.dense=true;return;
        }
      }
    }
  };
  P.monitor=function(){
    const a=D.audio, c=a?.ctx, now=performance.now();
    if(!a?.playing || a.offline || c?.state!=='running')return;
    if(a.runId===run && now-last<240)return;
    const total=c.playbackStats?.underrunDuration || 0;
    const delayed=a.schedulerMisses||0;
    if(a.runId!==run){
      run=a.runId; strikes=0;
      // Reuse a proven fallback on another heavy run in this session.
      
      if(P.dense){
        P.events.push({run,at:c.currentTime,reason:'dense-vocal-arrangement'});
        if(P.events.length>40)P.events.shift();
        D.toast?.('Dense arrangement · lighter amps for playback. Export keeps full quality.');
      }
      P.protected=P.dense||P.pressure>0 && D.store.song.tracks.filter(t=>!t.mute&&t.clips?.length&&['rig','pianorig','windrig'].includes(String(t.engine).toLowerCase())).length>=4; lost=total;lastDelay=delayed;last=now;return;
    }
    const delta=Math.max(0,total-lost);
    strikes=delta>=.008||delayed>lastDelay?strikes+1:Math.max(0,strikes-1);
    lost=total;lastDelay=delayed;last=now;
    const mode=D.settings?.data?.ampPlayback||'auto';
    if(mode==='auto'&&!P.protected&&(delta>=.035||strikes>=2)){
      P.protected=true;P.pressure++;
      P.events.push({run,at:c.currentTime,gapMs:Math.round(delta*1000),misses:delayed});
      if(P.events.length>40)P.events.shift();
      D.toast?.('Playback protection active · lighter amps, reduced oversampling and earlier idle release. Export keeps full quality.');
    }
  };
  P.light=()=>!!(D.audio?.playing&&!D.audio.offline&&P.protected&&(D.settings?.data?.ampPlayback||'auto')==='auto');
  function edge(engine,key,a,b,enabled){
    if(!a||!b)return;
    const map=engine.power.links,old=map.get(key);
    if(old?.timer)clearTimeout(old.timer);
    const link={connected:old?.connected??true};
    map.set(key,link);
    if(enabled&&!link.connected){a.connect(b);link.connected=true;}
    if(!enabled&&link.connected){
      // Wait until the 20 ms gain smoothing has settled. Rapid preset changes cancel this.
      link.timer=setTimeout(()=>{
        if(engine.power.dead || map.get(key)!==link)return;
        try{a.disconnect(b);link.connected=false;}catch(_){}
      },145);
    }
  }
  P.attach=(r,kind)=>{
    if(r.offline)return;
    const e=r.eng,n=e.n;
    const q=r.power=e.power={kind,sleeping:false,dead:false,links:new Map(),held:new Set(),manualPedal:false,quietSince:0,level:new Float32Array(512),wakes:0,sleeps:0};
    q.route=(s,model,mode,nam)=>{
      const gate=(k,a,b,on)=>edge(e,k,a,b,!!on);
      if(kind==='guitar'){
        gate('amp',n.sh2,n.tLow,!nam);
        gate('cabinet',n.elOut,n.fxIn,model.cat==='electric');
        // Hollow instruments and fallback harmonics both need the acoustic path.
        gate('acoustic',n.acOut,n.fxIn,model.cat==='acoustic');
        gate('piezo',n.pzOut,n.fxIn,model.cat==='acoustic'&&s.piezoBlend>0);
        gate('hollow',n.hollowSend,n.ampIn,model.hollow&&s.bodyMix>0);
        gate('body',n.bodyHigh,n.bdConv,(model.cat==='acoustic'||model.hollow)&&s.bodyDiff>0);
        gate('reverb',n.rv,n.sum,s.reverbMix>0);
      }else{
        gate('reverb',n.revWet,n.sum,s.reverbMix>0);
        gate('echo',n.dlyWet,n.sum,s.delayMix>0);
        gate('echoRoom',n.dlyWet,n.rev,s.delayMix>0&&s.reverbMix>0);
        if(kind==='piano'){
          gate('resonance',n.resGain,n.phOut,model.model==='piano'&&s.symRes>0);
          gate('compressor',n.compWet,n.fx,s.comp>0);
          gate('soundboard',n.sbGain,n.src,model.model==='piano'&&s.soundboard>0&&mode!=='samples'&&(mode!=='layered'||s.layerMix>0));
        }else{
          gate('drive',n.drvWet,n.drvSum,s.drive>0);
          gate('compressor',n.compWet,n.pos,s.comp>0);
          gate('room',n.pos,n.room,s.room>0);
        }
      }
    };
    q.sleep=()=>{
      if(q.sleeping||q.dead)return;
      if(kind==='piano')e.node.port.postMessage({type:'sleep'});
      n.analyser.disconnect(r.out);q.sleeping=true;q.sleeps++;
    };
    q.wake=()=>{
      if(!q.sleeping||q.dead)return;
      if(kind==='piano')e.node.port.postMessage({type:'wake'});
      n.analyser.connect(r.out);q.sleeping=false;q.wakes++;q.quietSince=0;
    };
    q.dispose=()=>{q.dead=true;for(const l of q.links.values())clearTimeout(l.timer);q.links.clear();};
    q.reset=()=>{q.held.clear();q.manualPedal=false;r.lastNote=r.ctx.currentTime;q.quietSince=0;};
    // Only the playback graph has a power manager. The worklet and
    // samplers continue to receive every event. No change to the saved preset.
    const shapers=[n.sh1,n.sh2,n.sat,n.drv].filter(Boolean).map(node=>[node,node.oversample]);
    let reduced=false;
    q.tick=now=>{
      P.monitor();
      const protect=P.light() && !r.demo && !r.id.startsWith('__');
      if(protect!==reduced && !q.dead){
        for(const [node,quality] of shapers) node.oversample=protect?'none':quality;
        reduced=protect;
      }
      if(q.sleeping||q.dead||r.demo||r.queue.length||r.pend.length||q.held.size||q.manualPedal)return;
      const wait=P.light()?2.25:(CONFIG.guitarRig?.idleSleepSec||5);
      if(now-r.lastNote<wait||now-(q.checked||0)<.18)return;
      q.checked=now;
      n.analyser.getFloatTimeDomainData(q.level);
      if(q.level.some(v=>Math.abs(v)>.00018)){q.quietSince=0;return;}
      if(!q.quietSince){q.quietSince=now;return;}
      if(now-q.quietSince<.32)return;
      if(kind==='guitar')e.sleep();
      else q.sleep();
    };
  };
})(window.SDAW);
