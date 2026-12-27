// D26 bridge: preserve generated lyrics, all note events and absolute positions. No network requests.
(function(D){
  'use strict';
  const lab=D.vocalLab={};
  lab.plan=(t,phrases)=>{
    if(!phrases?.length)throw Error('Write a melody before exporting to the vocal lab.');
    if(D.latin?.track(t))return D.latin.plan(t,phrases);
    const lines=phrases.map(ph=>({start:ph.startSec,end:ph.endSec,seed:ph.project.seed,...(ph.project.popTone?{popTone:ph.project.popTone}:{}),notes:ph.project.notes.map(n=>({...n}))}));
    if(!lines.some(l=>l.notes.some(n=>n.lyric||n.lyricWord)))throw Error('Enable lyrics on your lead vocal first.');
    if(phrases.some(ph=>ph.project.language!=='en'))throw Error('Choose English or Español latino for these lyrics.');
    return {format:'ScoreDAW-D24-1',labVersion:26,timeUnit:'seconds',sampleRate:44100,
      title:D.store.song.title,tempo:D.store.song.tempo,track:t.name,voice:D.vozViva.params(t),lines};
  };
  lab.exportPlan=(t,phrases)=>{
    try {
      const data=lab.plan(t,phrases),link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      link.download='Vocal.d26.json';document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      D.toast('Open Vocal.d26.json in the local D26 lab, then return the full WAV at bar 1.');
    } catch(err){D.toast(err.message)}
  };
  lab.read=async(t,file)=>{
    if(!D.store.song.tracks.includes(t)||!D.vozViva.isTrack(t))throw Error('Select the original vocal track again.');
    if(D.audio.playing)throw Error('Stop playback before importing the full vocal.');
    if(!file||!/[.]wav$/i.test(file.name))throw Error('Choose a WAV exported from bar 1.');
    return await D.liveRecording.importAudio(file,0,t);
  };
  lab.pick=t=>{
    const input=document.createElement('input');input.type='file';input.accept='.wav';
    input.onchange=async()=>{
      if(!input.files[0]||!confirm('Import the full WAV at bar 1 and mute the guide "'+t.name+'"? Your original notes and lyrics will be kept.'))return;
      try{await lab.read(t,input.files[0])}catch(err){D.toast(err.message)}
    };input.click();
  };
  lab.controls=(t,getPhrases)=>{
    const e=D.el;
    return e('details',{class:'d26-lab',style:{margin:'5px 0'}},[
      e('summary',{'data-help':'Exchange a full vocal with the D26 desktop laboratory.',style:{cursor:'pointer'}},'Vocal lab · D26'),
      e('p',{style:{fontSize:'12px',lineHeight:'1.4'}},'English lead · Render locally on the lab PC. Import the full WAV from bar 1 to keep it in sync.'),
      e('button',{class:'chip-btn',onclick:()=>lab.exportPlan(t,getPhrases())},'1 · Export notes + lyrics'),
      e('button',{class:'chip-btn',onclick:()=>lab.pick(t)},'2 · Import WAV + mute guide')
    ]);
  };
})(window.SDAW);
