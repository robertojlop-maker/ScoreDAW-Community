(function(SDAW){
 'use strict';const {el,$}=SDAW,G=SDAW.guidedExport={busy:false};
 G.presets={share:{label:'Share or listen',description:'MP3 · 256 kbps · a smaller file for listening and sharing.',format:'mp3',kbps:256,sampleRate:44100,bits:16,normalize:true,stems:false},archive:{label:'High quality mix',description:'WAV · 24 bit / 48 kHz · keep a high quality copy of the full mix.',format:'wav',sampleRate:48000,bits:24,normalize:false,stems:false},stems:{label:'Separate tracks',description:'ZIP with aligned 24-bit WAV files · continue mixing in another program.',format:'wav',sampleRate:48000,bits:24,normalize:false,stems:true,manifest:true}};
 G.run=async function(preset,name,progress){
  if(SDAW.liveRecording.busy()||SDAW.store.rendering)throw Error('Finish the current recording, import or export first.');
  const o=G.presets[preset];if(!o)throw Error('Choose an export purpose.');
  if(!SDAW.store.song.tracks.some(t=>!t.mute&&t.clips.length))throw Error('There are no unmuted tracks containing music or audio.');
  const fileName=String(name||SDAW.store.song.title||'ScoreDAW').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim().replace(/[. ]+$/,'').slice(0,120)||'ScoreDAW';
  G.busy=true;try{return await SDAW.exporter.exportAudio({...o,fileName},progress);}finally{G.busy=false;}
 };
 G.open=function(){
  if(SDAW.liveRecording.busy()||SDAW.store.rendering)return SDAW.toast('Finish the current recording or export first.');
  let choice=localStorage.getItem('scoredaw.exportPurpose')||'share';if(!G.presets[choice])choice='share';let stage=1;
  const body=el('div'),close=()=>{if(G.busy)return SDAW.toast('Export in progress. Wait for it to finish.');back.remove();};
  const back=el('div',{class:'modal-back'},[el('div',{class:'modal live-recording-modal',role:'dialog','aria-modal':'true','aria-label':'Guided Export'},[el('button',{class:'close',onclick:close,'aria-label':'Close Guided Export'},'×'),el('h2',{},'Export your song'),body])]);
  function render(){body.replaceChildren();if(stage===1){body.appendChild(el('p',{},'1 · What do you want to make?'));Object.entries(G.presets).forEach(([id,p])=>body.appendChild(el('button',{class:'btn export-purpose'+(id===choice?' primary':''),'aria-pressed':String(id===choice),onclick:()=>{choice=id;render();}},[el('strong',{},p.label),el('span',{},p.description)])));body.appendChild(el('button',{class:'btn primary live-recording-start',onclick:()=>{stage=2;render();}},'Next · review export'));body.appendChild(el('button',{class:'btn',onclick:()=>{close();SDAW.exporter.open();}},'Advanced export · MIDI, MusicXML, print and more'));return;}
   const preset=G.presets[choice],name=el('input',{type:'text',value:SDAW.store.song.title||'ScoreDAW','aria-label':'Export file name'});
   body.appendChild(el('p',{},'2 · Review and export'));body.appendChild(el('h3',{},preset.label));body.appendChild(el('p',{class:'live-recording-note'},preset.description));body.appendChild(el('label',{class:'live-recording-row'},[el('span',{},'File name'),name]));
   const tracks=SDAW.store.song.tracks.filter(t=>!t.mute&&t.clips.length);body.appendChild(el('p',{},tracks.length+' unmuted track(s) · '+SDAW.store.song.tempo+' BPM · '+SDAW.timeSig().num+'/'+SDAW.timeSig().den));body.appendChild(el('p',{class:'live-recording-note'},preset.stems?'Each file starts at the beginning of the song and includes that track’s effects and effect tails. Muted takes are excluded. Overall mix normalization is off to keep track balance.':'The mix follows the current mute and solo settings and includes effects. '+(preset.normalize?'The final peak is normalized to −1 dB.':'Normalization is off to preserve your mix level.')));
   const progress=el('p',{'aria-live':'polite'}),button=el('button',{class:'btn primary live-recording-start',onclick:async()=>{button.disabled=true;localStorage.setItem('scoredaw.exportPurpose',choice);try{const result=await G.run(choice,name.value,(text,p)=>{progress.textContent=text+' '+Math.round(p*100)+'%';});close();SDAW.toast(result.count?result.count+' aligned tracks exported in a ZIP':'Mix exported · '+(result.size/1048576).toFixed(1)+' MB');}catch(e){progress.textContent=e.message;button.disabled=false;}}},preset.stems?'Export separate tracks · ZIP':'Export mix · '+preset.format.toUpperCase());body.append(button,progress,el('button',{class:'btn',onclick:()=>{if(G.busy)return;stage=1;render();}},'Back'));
  }
  back.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});$('#modalRoot').appendChild(back);render();back.querySelector('.modal').style.setProperty('--live-recording-scale',SDAW.app.scale||1);back.querySelector('.close').focus();
 };
})(window.SDAW);
