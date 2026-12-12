(function (SDAW) {
  'use strict';
  const {el,$}=SDAW, E=SDAW.audioClipEditor={};
  E.apply=function(id,values){
    if(SDAW.liveRecording.busy()||SDAW.store.rendering)throw Error('Finish recording or exporting first.');
    const s=SDAW.store,f=s.findClip(id);if(!f||f.clip.kind!=='audio')throw Error('Select an audio clip.');
    const b=SDAW.samples.buffer(f.clip.sampleId);if(!b)throw Error('Wait for the audio file to load.');
    const v={start:Number(values.start),len:Number(values.len),offset:Number(values.offset),gain:Number(values.gain),fadeIn:Number(values.fadeIn),fadeOut:Number(values.fadeOut),reverse:!!values.reverse};
    if(!Object.values(v).every(x=>typeof x==='boolean'||Number.isFinite(x))||v.start<0||!Number.isInteger(v.start)||v.len<1||!Number.isInteger(v.len)||v.offset<0||v.offset>=b.duration||v.len*SDAW.audio.tickDur()>b.duration-v.offset+SDAW.audio.tickDur()||v.gain<0||v.gain>4||v.fadeIn<0||v.fadeOut<0||v.fadeIn+v.fadeOut>v.len)throw Error('Check position, length, source offset, gain and fades. Fades must fit inside the clip.');
    SDAW.app.pause();s.mutate('Edit audio clip',()=>{f.track.clips=f.track.clips.filter(c=>c.id!==id);s.carve(f.track,v.start,v.len);Object.assign(f.clip,v,{offsetTicks:0});f.track.clips.push(f.clip);f.track.clips.sort((a,b)=>a.start-b.start);});
    s.selectClip(f.track.id,id);return f.clip;
  };
  E.open=function(id){
    if(SDAW.liveRecording.busy()||SDAW.store.rendering)return SDAW.toast('Finish recording or exporting first.');
    const s=SDAW.store,f=s.findClip(id||s.sel.clipId);if(!f||f.clip.kind!=='audio')return SDAW.toast('Select an audio clip in the arrangement first.');
    const c=f.clip,buffer=SDAW.samples.buffer(c.sampleId);if(!buffer)return SDAW.toast('Wait for the audio file to load.');
    const td=SDAW.audio.tickDur(),beat=SDAW.beatTicks(),bar=SDAW.barTicks(),inputs={};
    const body=el('div'),close=()=>back.remove();
    const back=el('div',{class:'modal-back',onmousedown:e=>{if(e.target===back)close();}},[el('div',{class:'modal live-recording-modal',role:'dialog','aria-modal':'true','aria-label':'Edit Audio Clip'},[
      el('button',{class:'close',onclick:close,'aria-label':'Close audio editor'},'×'),el('h2',{},'Edit Audio Clip'),body])]);
    body.appendChild(el('p',{class:'live-recording-note'},f.track.name+' · Changes affect this clip. The original audio file is kept.'));
    const canvas=el('canvas',{width:500,height:100,style:{width:'100%',height:'100px'}});body.appendChild(canvas);
    const row=(key,label,value,min,max,step)=>{const input=inputs[key]=el('input',{type:'number',value,min,max,step,'aria-label':label});body.appendChild(el('label',{class:'live-recording-row'},[el('span',{},label),input]));};
    row('bar','Position · bar',Math.floor(c.start/bar)+1,1,100000,1);
    row('beat','Position · beat',((c.start%bar)/beat)+1,1,SDAW.timeSig().num,1/beat);
    row('offset','Source start · seconds',(c.offset||0)+(c.offsetTicks||0)*td,0,buffer.duration,.001);
    row('length','Length · beats',c.len/beat,1/beat,buffer.duration/(td*beat),1/beat);
    row('gain','Volume · dB',c.gain===0?-80:20*Math.log10(c.gain??1),-80,12,.5);
    row('fadeIn','Fade in · beats',(c.fadeIn||0)/beat,0,c.len/beat,1/beat);
    row('fadeOut','Fade out · beats',(c.fadeOut||0)/beat,0,c.len/beat,1/beat);
    const reverse=el('input',{type:'checkbox',checked:c.reverse?true:null});body.appendChild(el('label',{},[reverse,' Reverse this clip']));
    body.appendChild(el('p',{class:'live-recording-note'},'To trim the left edge, increase Source start and reduce Length. Position controls where the clip begins in the song. Applying can replace overlapping clips on this track. Ctrl+Z restores the previous arrangement.'));
    body.appendChild(el('button',{class:'btn primary live-recording-start',onclick:()=>{try{E.apply(c.id,{start:Math.round((+inputs.bar.value-1)*bar+(+inputs.beat.value-1)*beat),len:Math.round(+inputs.length.value*beat),offset:+inputs.offset.value,gain:+inputs.gain.value<=-80?0:10**(+inputs.gain.value/20),fadeIn:+inputs.fadeIn.value*beat,fadeOut:+inputs.fadeOut.value*beat,reverse:reverse.checked});close();}catch(e){SDAW.toast(e.message);}}},'Apply changes'));
    const split=el('button',{class:'btn',disabled:s.sel.cursor<=c.start||s.sel.cursor>=c.start+c.len?true:null,onclick:()=>{s.splitClip(c.id,s.sel.cursor);close();}},'Split at the playhead');body.appendChild(split);
    back.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});$('#modalRoot').appendChild(back);back.querySelector('.modal').style.setProperty('--live-recording-scale',SDAW.app.scale||1);back.querySelector('.close').focus();
    const g=canvas.getContext('2d'),peaks=SDAW.samples.peaks(c.sampleId);g.fillStyle='#111827';g.fillRect(0,0,500,100);g.strokeStyle='#36c9bf';g.beginPath();for(let x=0;x<500;x++){const second=(c.offset||0)+(c.offsetTicks||0)*td+x/500*c.len*td;const i=Math.floor(second/buffer.duration*peaks.length);const h=(peaks[i]||0)*45;g.moveTo(x,50-h);g.lineTo(x,50+h);}g.stroke();
  };
})(window.SDAW);
