(function(SDAW){
 'use strict';const {el,$}=SDAW,F=SDAW.trackFreeze={busy:false};
 F.freeze=async function(id,onProgress){
  if(SDAW.liveRecording.busy()||SDAW.store.rendering)throw Error('Finish recording, importing or exporting first.');
  const s=SDAW.store,song=s.song,t=s.track(id);if(!t||!t.clips.length)throw Error('Select a track containing music or audio.');if(t.frozen)throw Error('This track is already frozen.');if(t.plugin&&!SDAW.desktop?.on)throw Error('Open the Windows version to render this plugin track.');
  if(SDAW.d26?.is(t)){
   if(F.busy)throw Error('Finish the other freeze first.');
   F.busy=true;
   try{
    SDAW.app.pause();
    await SDAW.d26.beforeExport({trackIds:[id]});
    if(s.song!==song||s.track(id)!==t||!SDAW.d26.fresh(t))throw Error('The vocal changed. Freeze it again.');
   }finally{F.busy=false;}
  }
  const before=JSON.stringify(t),original=JSON.parse(before),ticks=s.songTicks(),tempo=song.tempo;
  F.busy=true;
  try{
   SDAW.app.pause();const rendered=await SDAW.audio.renderOffline({trackIds:[id],linear:true,dryMaster:true,tail:0,sampleRate:48000,onProgress});
   if(s.song!==song||JSON.stringify(s.track(id))!==before)throw Error('The project or track changed. Freeze it again.');
   const first=Math.round(.1*rendered.sampleRate),length=Math.min(rendered.length-first,Math.ceil(ticks*SDAW.audio.tickDur()*rendered.sampleRate));
   const buf=SDAW.audio.ctx.createBuffer(2,length,rendered.sampleRate);let peak=0;
   for(let ch=0;ch<2;ch++){const data=rendered.getChannelData(ch).subarray(first,first+length);buf.copyToChannel(data,ch);for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));}
   if(peak<1e-8)throw Error('The track rendered as silence. The original was kept. Check the instrument and its samples.');
   const scale=peak>.98?.98/peak:1,blob=SDAW.exporter.encodeWav(buf,24,scale);
   const sampleId=await SDAW.samples.importFile(new File([blob],t.name+' - frozen.wav',{type:'audio/wav'}));
   if(s.song!==song||JSON.stringify(s.track(id))!==before||song.tempo!==tempo)throw Error('The project changed before freeze finished. The original was kept.');
   let clip;s.mutate('Freeze track',()=>{
    t.frozen={original,tempo,timeSig:song.timeSig.slice(),sampleId};t.name=original.name+' ❄';t.type='audio';t.engine='audio';t.instrument='Frozen · '+original.instrument;t.params={};t.sampler=null;t.drumMap={};t.plugin=null;t.vol=Math.sqrt(1/1.2);t.pan=0;t.sendRev=0;t.sendDly=0;t.auto={};t.mixLevel=null;t.midiExpr={};t.recAudio=false;
    t.fx=JSON.parse(JSON.stringify(original.fx));Object.values(t.fx).forEach(fx=>{if(fx&&typeof fx==='object')fx.on=false;});
    t.clips=[];SDAW.registerSample(sampleId);clip=s.placeAudio(t,sampleId,0,ticks);clip.gain=1/scale;
   }, {internalTask:true});s.selectClip(t.id,clip.id);return t;
  }finally{F.busy=false;}
 };
 F.restore=function(id){if(SDAW.liveRecording.busy()||SDAW.store.rendering)throw Error('Finish recording or exporting first.');const s=SDAW.store,t=s.track(id);if(!t?.frozen)throw Error('Select a frozen track.');SDAW.app.pause();s.mutate('Unfreeze track',()=>{const at=s.song.tracks.findIndex(x=>x.id===id);s.song.tracks[at]=JSON.parse(JSON.stringify(t.frozen.original));SDAW.vozViva?.upgrade(s.song.tracks[at]);});s.selectTrack(id);SDAW.app.showView(s.track(id).type==='drums'?'pattern':s.track(id).type==='guitar'?'scoretab':'score');return s.track(id);};
 F.open=function(){const track=SDAW.store.selTrack();if(!track)return SDAW.toast('Select a track first.');const frozen=!!track.frozen,body=el('div');const close=()=>back.remove();const back=el('div',{class:'modal-back'},[el('div',{class:'modal live-recording-modal',role:'dialog','aria-modal':'true','aria-label':'Freeze Track'},[el('button',{class:'close',onclick:close,'aria-label':'Close Freeze Track'},'×'),el('h2',{},frozen?'Restore original track':'Freeze Track'),body])]);body.appendChild(el('p',{},track.name));body.appendChild(el('p',{class:'live-recording-note'},frozen?'Restore the original instrument, notes, effects and settings. Changes made to the frozen audio are replaced by the original. Ctrl+Z can undo this.':'Render this track into audio to reduce instrument processing during playback. The original instrument, notes and effects are stored inside the project so you can unfreeze it later. Volume, pan and effects are baked into the audio.'));if(frozen&&track.frozen.tempo!==SDAW.store.song.tempo)body.appendChild(el('p',{class:'live-recording-note'},'The tempo changed after freezing. Restore and freeze again to update the audio.'));const progress=el('p',{'aria-live':'polite'}),button=el('button',{class:'btn primary live-recording-start',onclick:async()=>{button.disabled=true;try{if(frozen)F.restore(track.id);else await F.freeze(track.id,p=>{progress.textContent='Rendering '+Math.round(p*100)+'%';});close();SDAW.toast(frozen?'Original track restored':'Track frozen · original saved in the project');}catch(e){SDAW.toast(e.message);button.disabled=false;}}},frozen?'Restore original':'❄ Freeze selected track');body.append(button,progress);back.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});$('#modalRoot').appendChild(back);back.querySelector('.modal').style.setProperty('--live-recording-scale',SDAW.app.scale||1);back.querySelector('.close').focus();};
})(window.SDAW);
