/* ScoreDAW · Local singers. One offline render per lead, one embedded PCM master.
 * No guide, pitch shifter, vibrato oscillator or second synth in the D26 path.
 * The renderer is private to this PC. A project carries audio, never a URL or command. */
(function(D){
 'use strict';
 const api=D.d26={}, engine='m26', version=1, A=()=>D.audio, S=()=>D.store;
 const native=()=>!!(D.desktop?.call&&D.desktop?.info?.d26);
 const local=['localhost','127.0.0.1'].includes(location.hostname)||location.protocol==='file:';
 const key='scoredaw.d26.session.v1';
 const selectedPhrase=new Map();
 let link=null,alive=false,job=null,preview=null,starting=0,playRequest=null;
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 if(local){
   try{
     const m=location.hash.match(/^#d26=(\d{4,5})\.([A-Za-z0-9_-]{43})$/);
     if(m){
       link={port:Number(m[1]),token:m[2]};
       try{sessionStorage.setItem(key,JSON.stringify(link))}catch{}
       try{history.replaceState(history.state,'',location.href.split('#')[0])}catch{}
     }else link=JSON.parse(sessionStorage.getItem(key)||'null');
     if(!Number.isInteger(link?.port)||link.port<1024||link.port>65535||!/^[a-zA-Z0-9_-]{43}$/.test(link.token))link=null;
   }catch{}
 }
 async function send(action,data={}){
   if(native())return D.desktop.call('d26'+action[0].toUpperCase()+action.slice(1),data);
   if(!link)throw Error('Open “Abrir ScoreDAW Web con D26.cmd” on the lab PC, or use ScoreDAW for Windows.');
   const sound=action==='audio';
   let res;
   try{
     res=await fetch('http://127.0.0.1:'+link.port+'/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-ScoreDAW':link.token},
       body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
       signal:AbortSignal.timeout(sound?9000:10000)});
   }catch{
     alive=false;throw Error('Local D26 session unavailable. Reopen ScoreDAW Web with the D26 launcher.');
   }
   if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||'Local D26 connection failed.');
   return sound?res.arrayBuffer():res.json();
 }
 api.available=()=>native()||alive;
 api.check=async()=>{
   if(native())return true;
   if(!link)return false;
   try{alive=(await send('hello')).version===26}catch{alive=false}
   return alive;
 };
 if(link)api.check().then(()=>{if(S()?.song?.tracks&&D.inspector&&api.is(S()?.selTrack?.()))D.inspector.render()});
 const pop=t=>t?.params?.vv?.voice==='p03b';
 const nameOf=t=>D.vozViva.singer(t?.params?.vv?.voice).name;
 api.is=t=>t?.engine==='vozviva' && (t.params?.vv?.voice===engine||pop(t));
 api.activeSinger=()=>job?nameOf(job.t):'';
 api.stopPreview=()=>stopPreview();
 api.hasSinger=id=>id==='p03b'?!!(native()&&D.desktop.info.popSinger):api.available();
 api.dry=t=>api.is(t)&&t.params.vv.d26Fx!==true;
 api.cast=opts=>opts?.vocals!=='instrumental';
 const modeOf=t=>pop(t)?'pop:'+D.vozViva.popMode(t.params.vv):['studio','rock','quick'].includes(t.params.vv.d26Mode)?t.params.vv.d26Mode:'studio';
 const tracks=()=>S()?.song?.tracks||[];
 const valid=(t,id)=>!!(id&&t&&(t.d26?.singer||engine)===t.params?.vv?.voice&&t.d26?.sampleId===id&&t.d26?.version===version&&S().song.samples?.some(s=>s.id===id));
 // Compare all phonemes, note values, performance dynamics and absolute times. Ignore mixing controls.
 function fingerprint(lines){
   const body=JSON.stringify(lines.map(l=>[Math.round(l.start*1e5),Math.round(l.end*1e5),
     ...(l.popTone?[l.popTone,l.notes.map(n=>!!n.vocalClimax)]:[]),
     l.notes.map(n=>[n.midi,n.beat,n.length,n.velocity,n.lyric,n.lyricWord,n.lyricIndex,n.vocalEnergy??null])]));
   let a=0x811c9dc5,b=0x9e3779b9;
   for(let i=0;i<body.length;i++){const c=body.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}
   return [version,body.length,a>>>0,b>>>0].join('.');
 }
 function capture(t){
   if(!api.is(t)||!tracks().includes(t))throw Error('Choose a singer on a lead track first.');
   if(t.params.vv.concertChoir)throw Error('Use one melody per singer. Keep ensemble parts on choir tracks.');
   if(t.lyrics?.enabled&&t.lyrics.language!=='en')throw Error('Choose English lyrics on the lead track.');
   const phrases=D.vozViva.labPhrases(t);
   const plan=D.vocalLab.plan(t,phrases);
   if(!plan.lines.some(l=>l.notes.some(n=>n.lyric?.trim())))throw Error('Add words to the lead melody first.');
   if(plan.lines.some(l=>l.notes.some((n,i,ns)=>i>0&&n.beat<=ns[i-1].beat+.020)))throw Error('Use a single lead melody. Separate simultaneous notes into two vocal tracks.');
   return {plan,fingerprint:fingerprint(plan.lines),mode:modeOf(t)};
 }
 api.capture=capture;
 const matches=(t,cap)=>valid(t,t.d26?.sampleId)&&t.d26.score===cap.fingerprint&&t.d26.mode===cap.mode;
 api.fresh=t=>{try{return matches(t,capture(t))}catch{return false}};
 const buffer=t=>valid(t,t.d26?.sampleId)?D.samples.buffer(t.d26.sampleId):null;
 async function load(t){
   if(buffer(t))return buffer(t);
   const p=D.samples.pending[t.d26?.sampleId];if(p)await p.catch(()=>{});
   return buffer(t);
 }
 const same=(t,cap)=>{try{const now=capture(t);return now.fingerprint===cap.fingerprint&&cap.mode===now.mode}catch{return false}};
 const errorCancelled=()=>new DOMException('Vocal render cancelled. Previous take kept.','AbortError');
 function showError(e){if(e?.name!=='AbortError')D.toast(e.message||String(e))}
 function panelProgress(){
   const el=document.getElementById('d26-render');
   if(!job){el?.remove();return}
   const box=el||D.el('div',{id:'d26-render',role:'status','aria-live':'polite'},[
     D.el('div',{class:'d26-row'},[D.el('strong',{},nameOf(job.t)),D.el('b',{class:'d26-num'}),D.el('button',{class:'chip-btn',onclick:()=>api.cancel()},'Cancel')]),
     D.el('div',{class:'d26-line'}),D.el('progress',{max:100,value:0}),D.el('small',{},'Local render · Notes and lyrics stay editable')
   ]);
   const dlg=document.querySelector('dialog.family-panel[open]'),parent=dlg||document.body;
   if(box.parentNode!==parent)parent.appendChild(box);
   box.querySelector('.d26-num').textContent=job.percent+'%';
   box.querySelector('.d26-line').textContent=job.message;
   box.querySelector('progress').value=job.percent;
   box.querySelector('button').disabled=!!job.cancel;
   document.querySelectorAll('.d26-panel').forEach(node=>{
     if(node.dataset.track===job.t.id){
       node.querySelector('.d26-status').textContent=job.percent+'% · '+job.message;
       const b=node.querySelector('.d26-sing');if(b){b.disabled=true;b.textContent='Singing…'}
     }
   });
 }
 function progress(j,msg,pct){
   if(job!==j||j.cancel)return;
   j.message=msg;j.percent=Math.max(0,Math.min(100,Math.round(pct||0)));panelProgress();
 }
 api.cancel=()=>{
   const j=job;if(!j||j.cancel)return false;
   j.cancel=true;j.message='Cancelling…';panelProgress();
   if(j.id)send('cancel',{id:j.id}).catch(()=>{});
   return true;
 };
 api.busy=()=>!!job;
 function checkJob(j){
   if(j.cancel||job!==j||S().song!==j.song||!tracks().includes(j.t))throw errorCancelled();
 }
 async function render(j){
   const {t,cap,request}=j;checkJob(j);
   if(pop(t)&&!api.hasSinger('p03b'))throw Error('Pop Singer · P03 B needs its local Windows profile for new takes. Prepared projects can still play.');
   if(!api.available()&&!(await api.check()))throw Error('Use ScoreDAW for Windows or start “Abrir ScoreDAW Web con D26.cmd” on the lab PC to render a new vocal.');
   const id=(await send('start',request)).id;
   j.id=id;
   if(j.cancel){await send('cancel',{id}).catch(()=>{});throw errorCancelled()}
   let state;
   for(;;){
     checkJob(j);
     state=await send('status',{id});checkJob(j);
     if(state.state==='ready')break;
     if(state.state==='cancelled')throw errorCancelled();
     if(state.state!=='work')throw Error(state.message||'Local singer stopped.');
     progress(j,state.message,state.percent);
     await sleep(350);
   }
   if(!same(t,cap))throw Error('The melody or lyrics changed. Render the updated vocal part.');
   progress(j,'Verifying the uncompressed vocal',98);
   let pcm;
   if(native()){
     const url=new URL(state.url);
     if(url.origin!=='https://render.scoredaw'||url.pathname!=='/d26-'+id+'.wav')throw Error('Invalid local audio response.');
     const r=await fetch(url,{cache:'no-store',redirect:'error'});if(!r.ok)throw Error('Could not read local vocal audio.');
     pcm=await r.arrayBuffer();
   }else{
     const n=state.result.bytes;
     if(!Number.isSafeInteger(n)||n<44||n>100000000)throw Error('Invalid vocal file size.');
     const dest=new Uint8Array(n);
     let cursor=0;
     const partWorker=async()=>{while(cursor<n){
       const offset=cursor;cursor+=524288;
       const expected=Math.min(524288,n-offset);
       for(let attempt=0;attempt<4;attempt++){
         checkJob(j);
         try{
           const part=await send('audio',{id,offset});
           if(part.byteLength!==expected)throw Error('Missing part of the vocal audio.');
           dest.set(new Uint8Array(part),offset);alive=true;break;
         }catch(err){
           if(attempt>=3)throw err;
           await sleep(180*2**attempt);
         }
       }
     }};
     await Promise.all([partWorker(),partWorker(),partWorker()]);pcm=dest.buffer;
   }
   checkJob(j);
   const v=state.result,hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pcm)),x=>x.toString(16).padStart(2,'0')).join('');
   if(pcm.byteLength!==v.bytes||v.hash!==hash||v.sampleRate!==24000||v.bits!==24)throw Error('Incomplete vocal audio. Previous take kept.');
   const name=nameOf(t)+' · '+(t.name||'Lead')+'.wav';
   const sample=await D.samples.importFile(new File([pcm],name,{type:'audio/wav'}),name);
   const buf=D.samples.buffer(sample);
   if(!buf||Math.abs(buf.duration-v.seconds)>.002||buf.numberOfChannels!==1)throw Error('Vocal duration or channel mismatch.');
   checkJob(j);
   if(S().rendering||!same(t,cap))throw Error('The part changed. Sing again to update it.');
   const old=t.d26?.sampleId;
   S().mutate(nameOf(t)+' · sing lead',song=>{
     const sm=D.samples.addToSong(sample);sm.d26Master=true;
     t.d26={version,singer:t.params.vv.voice,score:cap.fingerprint,sampleId:sample,sha256:hash,duration:v.seconds,
       perLine:v.perLine||request.perLine,lineKeys:cap.plan.lines.map(lineSound),
       mode:cap.mode,take:request.take,phrases:v.phrases,generated:v.generated,reused:v.reused,
       notes:v.notes,review:v.review,picks:v.picks,first:cap.plan.lines[0].start};
     // Undo keeps the old DB blob. Save embeds only the active master unless another track uses it.
     if(old&&old!==sample&&!JSON.stringify({...song,samples:[]}).includes(JSON.stringify(old))){
       song.samples=song.samples.filter(x=>x.id!==old||!x.d26Master);
     }
   },{internalTask:true});
   if(t.d26?.sampleId!==sample)throw Error('The vocal could not be attached. Try again.');
   progress(j,nameOf(t)+' ready',100);return t.d26;
 }

 // A phrase take must survive an edit, including a shift of the entire vocal.
 const lineSound=line=>fingerprint([{...line,start:0,end:line.end-line.start}]);
 function takePlan(t,cap,again,phrase){
   const prev=t.d26,lines=cap.plan.lines;
   const safe=v=>Number.isInteger(v)&&v>=0&&v<=10000?v:0;
   const prior=prev?.mode===cap.mode?prev:null;
   const numbers=lines.map((line,i)=>{
     if(!prior)return 0;
     const saved=prior.lineKeys?.[i];
     if(saved&&saved!==lineSound(line))return 0;
     return safe(prior.perLine?.[i]??prior.take);
   });
   const target=phrase!==null?phrase:-1;
   if(target!==-1&&(!Number.isInteger(target)||target<0||target>=lines.length||!matches(t,cap)))throw Error('Update this vocal before changing a phrase.');
   const take=again?Math.max(0,...numbers)+1:Math.max(0,...numbers);
   if(take>10000)throw Error('The take limit was reached. Save this project first.');
   if(again&&target===-1)numbers.fill(take);
   else if(again)numbers[target]=take;
   return {singer:t.params.vv.voice,plan:cap.plan,mode:cap.mode,take,perLine:numbers,checks:D.settings.voiceOptions()};
 }
 async function sing(t,again=false,internal=false,phrase=null){
   if(!internal&&(A().playing||A().offline||D.liveRecording?.session))throw Error('Stop transport before recording a new vocal take.');
   if(job){
     if(job.t===t&&!again)return job.promise;
     throw Error('Finish or cancel the other vocal render first.');
   }
   const cap=capture(t);
   if(!again&&matches(t,cap)&&(await load(t)))return t.d26;
   if(!same(t,cap))throw errorCancelled();
   const j={t,cap,request:takePlan(t,cap,again,phrase),song:S().song,message:'Starting local renderer',percent:0};
   job=j;panelProgress();stopPreview();
   j.promise=render(j).catch(e=>{
     if(j.id&&!j.cancel)send('cancel',{id:j.id}).catch(()=>{});
     throw e;
   }).finally(()=>{
     if(job===j)job=null;
     panelProgress();if(!S().rendering&&D.inspector)D.inspector.render();
     document.querySelector('dialog.family-panel[open]')?.dispatchEvent(new Event('d26refresh'));
   });
   return j.promise;
 }
 api.sing=sing;
 // Only explicit song creation. Never start a render on restore, file open or undo.
 api.afterGeneration=async song=>{
   if(!native()||!D.settings.voiceOptions().early||song!==S().song)return;
   if(job){try{await job.promise}catch{}}
   if(song!==S().song||job||A().playing||A().offline||S().rendering||D.liveRecording?.busy())return;
   const t=active({}).find(v=>v.styleTrack==='vox'&&v.lyrics?.enabled&&!api.fresh(v));
   if(!t||!api.hasSinger(t.params.vv.voice))return;
   try{await sing(t)}catch(e){if(S().song===song)showError(e)}
 };
 function active(opts){
   const ts=tracks(),solo=ts.some(t=>t.solo);
   let match=null;
   if(opts?.pattern){
     const pattern=S().selPattern();
     match=pattern&&ts.find(t=>t.clips?.some(c=>c.patternId===pattern.id));
     if(!match)return [];
   }
   return ts.filter(t=>api.is(t)&&(!match||match===t)&&t.clips?.some(c=>c.kind==='pattern')&&
     (opts?.trackIds?opts.trackIds.includes(t.id):!t.mute&&(!solo||t.solo))&&S().trackNotes(t).length);
 }
 const playbackTracks=opts=>active(opts).filter(t=>api.fresh(t)||api.hasSinger(t.params.vv.voice)||(!pop(t)&&link));
 async function prepare(opts={},aborted=()=>false){
   const original=S().song,selected=opts.playbackOnly?playbackTracks(opts):active(opts);
   for(const t of selected){
     if(aborted()||original!==S().song)throw errorCancelled();
     if(job){
       const current=job;await current.promise;
       if(aborted()||original!==S().song)throw errorCancelled();
     }
     if(!api.fresh(t)||!(await load(t)))await sing(t,false,true);
     if(!api.fresh(t)||!buffer(t))throw Error('The vocal could not be prepared. Check the lyrics.');
   }
   if(aborted()||original!==S().song)throw errorCancelled();
 }
 api.beforeExport=opts=>prepare(opts||{});
 api.beforeRecording=()=>prepare();
 api.deferPlay=(from,popts)=>{
   const a=A(),opts={pattern:a.patternMode,playbackOnly:true},v=playbackTracks(opts);
   if(!v.length||(!job&&v.every(t=>api.fresh(t)&&buffer(t))))return false;
   if(D.liveRecording?.session){D.toast('Prepare the vocal before recording.');return false}
   const id=++starting;
   playRequest=id;a.preparing=true;a.prepStarted=performance.now();
   D.bus.emit('transport',{playing:false,preparing:true});
   Promise.all([prepare(opts,()=>playRequest!==id),a.resumeOutput()]).then(()=>{
     if(playRequest!==id||!a.preparing)return;
     a.preparing=false;playRequest=null;
     a.play(from,popts);
   }).catch(e=>{
     if(playRequest!==id)return;
     a.preparing=false;playRequest=null;D.bus.emit('transport',{playing:false});showError(e);
   });
   return true;
 };
 api.stopWaiting=()=>{if(playRequest!==null){playRequest=null;api.cancel()}stopPreview()};
 // Transport & offline render share a single source. Seeking never retriggers an attack or duplicates a syllable.
 const current=new WeakMap();
 function patternOrigin(t){
   const pat=S().selPattern();
   if(!pat)return null;
   const m=t.clips.filter(c=>c.patternId===pat.id);
   const clip=m.find(c=>c.id===S().sel.clipId)||m[0];
   if(!clip)return null;
   return {length:pat.length,start:clip.start,offset:clip.offsetTicks||0};
 }
 api.onTick=(st,t,plan,jump,tick,at,td,stop)=>{
   const a=A(),c=a.ctx,key=t.id;
   const pattern=a.patternMode?patternOrigin(t):null;
   if(a.patternMode&&!pattern){if(st.playing[key]?.length)stop(st,key,at);return}
   let pos=tick;
   if(pattern)pos=pattern.start+((tick-pattern.offset)%pattern.length+pattern.length)%pattern.length;
   if(jump||pattern&&tick>0&&pos===pattern.start)stop(st,key,at);
   let known=current.get(plan);
   if(!known||known.sample!==t.d26?.sampleId||known.mode!==modeOf(t)||known.singer!==t.params.vv.voice){
     const ok=valid(t,t.d26?.sampleId)&&t.d26.mode===modeOf(t)&&(a.patternMode?api.fresh(t):
       t.d26.score===fingerprint(plan.phrases.map(p=>({start:p.startSec,end:p.endSec,popTone:p.project.popTone,notes:p.project.notes}))));
     known={ok,singer:t.params.vv.voice,mode:modeOf(t),sample:t.d26?.sampleId};current.set(plan,known);
   }
   if(!known.ok){
     if(st.playing[key]?.length)stop(st,key,at);
     if(!a.offline&&!st.warned26&&!t.mute&&plan.phrases.length){
       st.warned26=true;D.toast(api.hasSinger(t.params.vv.voice)?'The vocal changed. Stop and play again to sing the updated part.':'Playing accompaniment. Render the new vocal in Windows or open a saved performance from File.');
     }
     return;
   }
   const uid='d26:'+t.d26.sampleId;
   if(st.playing[key]?.some(p=>p.id===uid&&p.end>at))return;
   if(st.playing[key]?.length)stop(st,key,at);
   const b=buffer(t);if(!b)return;
   const begin=Math.max(c.currentTime,at),offset=Math.max(0,pos*td+begin-at);
   if(offset>=b.duration-.0001)return;
   const src=c.createBufferSource(),g=c.createGain();
   src.buffer=b;src.connect(g);g.connect(a.getChain(t).input);
   if(offset>.001){g.gain.setValueAtTime(0,begin);g.gain.linearRampToValueAtTime(1,begin+.004)}
   src.start(begin,offset);
   const end=begin+b.duration-offset;
   a.keep(src,end);st.playing[key]=[{id:uid,src,g,end,startSec:0,endSec:b.duration}];
 };
 function stopPreview(){
   if(preview)try{preview.stop()}catch{}
   preview=null;
 }
 api.preview=async(t,pitch=null,phrase=0)=>{
   if(A().playing||A().preparing||A().offline)return;
   if(preview){stopPreview();return}
   A().init();await A().resumeOutput();
   let b=null,at=0,seconds=7;
   if(api.is(t)&&tracks().includes(t)&&api.fresh(t)){
     b=await load(t);
     const l=capture(t).plan.lines;
     const i=Math.max(0,Math.min(l.length-1,phrase)),line=l[i];
     at=Math.max(0,line.start-.12,l[i-1]?.end||0);
     seconds=Math.max(.02,Math.min(b?.duration||Infinity,line.end+.28,l[i+1]?.start??Infinity)-at);
     if(pitch!==null){
       const part=l.find(x=>x.notes.some(n=>n.midi===pitch));
       const n=part?.notes.find(n=>n.midi===pitch);
       if(n){at=Math.max(0,part.start+n.beat-.02);seconds=Math.min(1.2,n.length+.025)}
       else return;
     }
   }
   if(!b){
     if(pitch!==null)return;
     if(tracks().includes(t)&&S().trackNotes(t).length){
       await sing(t);
       return api.preview(t);
     }
     if(pop(t)){
       const r=location.protocol==='file:'?new Response(Uint8Array.from(atob(await fileDemo('popSample')),c=>c.charCodeAt(0))):await fetch('audio/pop-p03b.wav?v=1');
       if(!r.ok)throw Error('Pop Singer example unavailable.');
       b=await A().ctx.decodeAudioData(await r.arrayBuffer());seconds=b.duration;
     }else{
       if(!D.d26Demo)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/d26-demo.js?v=m26a';s.onload=ok;s.onerror=()=>no(Error('D26 example unavailable.'));document.head.appendChild(s)});
       const ab=Uint8Array.from(atob(D.d26Demo),v=>v.charCodeAt(0)).buffer;
       b=await A().ctx.decodeAudioData(ab);seconds=b.duration;
     }
   }
   if(!b||A().playing||A().offline||A().preparing)return;
   const ctx=A().ctx,src=ctx.createBufferSource(),g=ctx.createGain(),now=ctx.currentTime;
   stopPreview();preview=src;src.buffer=b;src.connect(g);g.connect(A().master);
   g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.72,now+.005);
   g.gain.setValueAtTime(.72,now+Math.max(.006,seconds-.018));g.gain.linearRampToValueAtTime(0,now+seconds);
   src.onended=()=>{if(preview===src)preview=null};
   src.start(now,at,seconds);
 };
 api.listen=(t,p)=>api.preview(t,p).catch(showError);
 D.bus?.on('songLoaded',song=>{
   selectedPhrase.clear();api.stopWaiting();api.cancel();
   // The supplied listening projects open at the lead. Never change a user's default track.
   if(song?.d26Showcase!==1)return;
   delete song.d26Showcase;
   queueMicrotask(()=>{
     if(S().song!==song)return;
     const t=song.tracks.find(tr=>api.is(tr)&&tr.d26?.sampleId);
     if(!t)return;
     document.querySelector('.welcome-head')?.closest('.modal-back')?.remove();
     S().selectTrack(t.id);
     D.app.showView('score');D.inspector.render();
     D.notation?.scrollToTick?.(0);
   });
 });
 D.bus?.on('transport',ev=>{if(ev?.playing)stopPreview()});
 D.bus?.on('change',()=>{if(job&&(!tracks().includes(job.t)||!api.is(job.t)))api.cancel()});

 // Load the complete demonstration only when requested. The WAV is embedded
 // so the File menu works offline, even without the lab on this computer.
 let openingExample=false;
 async function fileDemo(key){
   if(!api[key])await new Promise((resolve,reject)=>{
     const node=document.createElement('script');
     node.src='js/'+key+'.js?v=032';
     node.onload=()=>{node.remove();resolve()};
     node.onerror=()=>{node.remove();reject(Error('Demo unavailable'))};
     document.head.appendChild(node);
   });
   return api[key];
 }
 api.example=(id='m26')=>{
   const isPop=id==='p03b';
   const title=isPop?'Pop Singer · P03 B · A cappella':'Every Day With You · Rock Singer · D26';
   const blocked=()=>A().playing||A().preparing||A().offline||S().rendering||job||
     D.liveRecording?.busy()||D.recorder?.take||D.recStudio?.rec||D.recorder?.failedTake||D.app.recording;
   if(openingExample)return;
   if(blocked())return D.toast('Finish playback, recording or rendering before opening a vocal demo.');
   const song=S().song;
   D.confirm(title,
     (isPop?'Open the four approved P03 B phrases with an editable score and lyrics?':'Open the demo with the full band, editable score and recorded D26 vocal?')+
       '\n\nIt will replace your current song. Save any changes first.',
     'Open demo',async()=>{
       if(openingExample||blocked()||S().song!==song)return;
       openingExample=true;
       try{
         const text=isPop&&location.protocol==='file:'?await fileDemo('popScore'):isPop?await fetch('audio/pop-studio.sdaw.json?v=1',{redirect:'error'}).then(r=>{
           if(!r.ok)throw Error('Cannot find the Pop Singer example in this installation.');
           return r.text();
         }):await new Promise((resolve,reject)=>{
           const script=document.createElement('script');
           script.src='js/d26-song.js?v=9abe3288beeb';
           script.onload=()=>{
             script.remove();
             const score=api.exampleText;delete api.exampleText;
             if(typeof score==='string')resolve(score);else reject(Error('Missing D26 demo data.'));
           };
           script.onerror=()=>{script.remove();reject(Error('Cannot find the D26 demo in this installation.'))};
           document.head.appendChild(script);
         });
         if(blocked()||S().song!==song)throw Error('The active project changed. Open the demo again when ready.');
         await D.app.openProjectText(text,title+'.sdaw.json');
       }catch(err){showError(err)}
       finally{openingExample=false}
     });
 };
 const show=async(t,retry=false,phrase=null)=>{
   try{
     const meta=await sing(t,retry,false,phrase);
     D.toast(phrase!==null?'Phrase '+(phrase+1)+' updated · Listen or undo to return to the previous take.':nameOf(t)+' ready · '+meta.phrases+(meta.phrases===1?' phrase':' phrases')+'. Press Play or Listen.');
   }catch(e){showError(e)}
 };
 api.panel=t=>{
   const e=D.el,ready=api.fresh(t),here=api.hasSinger(t.params.vv.voice),missing=!S().trackNotes(t).length,busy=job?.t===t;
   const mode=modeOf(t);
   const lines=ready?capture(t).plan.lines:[];
   const index=()=>Math.min(selectedPhrase.get(t.id)||0,Math.max(0,lines.length-1));
   const label=(l,i)=>{
     const text=l.notes.filter(n=>n.lyric&&!n.lyricIndex).map(n=>n.lyricWord||n.lyric).join(' ');
     const sec=Math.floor(l.start);
     return (i+1)+' · '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+' · '+(text||'Vowel').slice(0,45)+(text.length>45?'…':'');
   };
   const choosePhrase=ev=>{
     selectedPhrase.set(t.id,Number(ev.target.value));stopPreview();
     document.querySelectorAll('.d26-panel').forEach(p=>{
       if(p.dataset.track===t.id){const el=p.querySelector('.d26-phrases');if(el)el.value=String(index())}
     });
   };
   const set=(k,v)=>{
     S().mutate(nameOf(t)+' · settings',()=>{t.params.vv[k]=v});
     document.querySelector('dialog.family-panel[open]')?.dispatchEvent(new Event('d26refresh'));
   };
   const status=busy?job.message:ready?t.d26.phrases+(t.d26.phrases===1?' phrase':' phrases')+' · ready to play':missing?'Write a melody, then add English lyrics below.':!here?'New takes need the local Windows profile. Saved performances play here.':t.d26?'The singer, notes or lyrics changed. Sing again.':'Play prepares your voice locally. Allow a few minutes.';
   return e('section',{class:'d26-panel','data-track':t.id,'aria-label':nameOf(t)+' vocal performance'},[
     e('div',{class:'d26-row'},[e('strong',{},nameOf(t)),e('span',{class:'d26-flag'+(ready?' ready':'')},ready?'READY':busy?'WORKING':here?'LOCAL GPU':'PLAYBACK')]),
     e('p',{class:'d26-status'},status),
     !here&&!ready&&!missing?e('button',{class:'chip-btn d26-backing',onclick:()=>{
       S().mutate('Mute unprepared vocals',()=>{for(const tr of tracks())if(api.is(tr)&&!api.fresh(tr)){tr.mute=true;tr.solo=false}});
       D.toast('Unprepared vocals muted. Press Play for the backing. Undo to restore.');
     }},'Mute unprepared vocals'):null,
     pop(t)?e('select',{'aria-label':'Pop Singer performance','data-order':'keep',disabled:busy,onchange:ev=>set('popTone',ev.target.value)},
       D.vozViva.popColours.map(([v,label])=>e('option',{value:v,selected:mode==='pop:'+v?true:null},label))):
     e('select',{'aria-label':'D26 performance',disabled:busy,onchange:ev=>set('d26Mode',ev.target.value)},[
       ['studio','Studio · D26 original'],['rock','Rock · more grit'],['quick','Quick · one take']
     ].map(([v,label])=>e('option',{value:v,selected:mode===v},label))),
     ready?e('label',{class:'d26-phrase-title'},'Listen to a phrase'):null,
     ready?e('select',{class:'d26-phrases','aria-label':'Vocal phrase','data-order':'keep',disabled:busy,onchange:choosePhrase},
       lines.map((l,i)=>e('option',{value:String(i),selected:i===index()?true:null},label(l,i)))):null,
     e('div',{class:'d26-row'},[
       e('button',{class:'chip-btn d26-sing',disabled:busy||(!ready&&missing),onclick:()=>ready?api.preview(t,null,index()).catch(showError):show(t)},ready?'▶ Listen':!t.lyrics?.enabled?'Sing vowels':'Sing my lyrics'),
       ready&&here?e('button',{class:'chip-btn d26-redo','data-help':'Sing only the selected phrase again. Undo restores the old take.',disabled:busy,onclick:()=>show(t,true,index())},'Redo phrase'):null
     ]),
     ready&&here?e('button',{class:'chip-btn d26-full','data-help':'Replace the entire vocal performance. Undo restores this take.',disabled:busy,onclick:()=>show(t,true)},'New take · full song'):null,
     e('label',{class:'d26-routing'},[e('input',{type:'checkbox',checked:!api.dry(t),onchange:ev=>set('d26Fx',ev.target.checked)}),'Use track FX & sends']),
     e('small',{},api.dry(t)?'Dry lab sound · no added effects':'Pedals and sends active'),
     ready&&t.d26.review?.length?e('small',{class:'d26-listen-for'},'Check by ear · '+t.d26.review.join(', ')):null,
     e('details',{},[e('summary',{},'How it works'),
       e('p',{},pop(t)?'Automatic follows the register, section and intensity of each phrase. Pick one colour to use it throughout this track. Each new phrase uses one full-quality pass.':'Studio compares pitch and English diction across several takes. Rock favours grain. Quick uses one pass. New renders may take a few minutes. Only changed phrases are rebuilt.'),
       e('p',{},'Save the project to carry the WAV to any computer. Lyrics and notes stay editable.'),

       e('button',{class:'chip-btn',onclick:()=>D.vocalLab.exportPlan(t,D.vozViva.labPhrases(t))},'Export vocal plan')
     ])
   ]);
 };
 const css=document.createElement('style');
 css.textContent=[
 '.d26-panel,#d26-render{--mint:#74edcf;color:#edecff;font-size:12px;background:linear-gradient(130deg,#172339,#18152f 96%);border:1px solid #374566;border-radius:10px;padding:11px;line-height:1.35;box-sizing:border-box;text-align:left;min-width:0}',
 '.d26-panel{margin:7px 0}.d26-panel p,#d26-render .d26-line{color:#c9cde9;margin:7px 0;overflow-wrap:anywhere;white-space:normal}.d26-panel select{width:100%;max-width:100%;min-width:0;min-height:28px;font-size:12px;margin-bottom:7px}',
 '.d26-panel .d26-full{width:100%;display:block;margin-top:5px;text-align:center}.d26-panel .d26-phrase-title{display:block;color:#c9cde9;margin:1px 0 4px;font-weight:500;font-size:11px}.d26-panel .d26-phrases{font-variant-numeric:tabular-nums;text-overflow:ellipsis}.d26-panel .d26-listen-for{overflow-wrap:anywhere}',
 '.d26-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.d26-row strong{font-weight:700;font-size:14px;margin-right:auto}.d26-flag{font-size:10px;letter-spacing:.06em;color:#c5bbff;font-weight:650}.d26-flag.ready,#d26-render b{color:var(--mint)}',
 '.d26-panel small,#d26-render small{display:block;color:#b0b6d1;font-size:11px;line-height:1.4;margin-top:3px}.d26-panel .chip-btn,#d26-render .chip-btn{cursor:pointer;padding:5px 8px;min-height:28px;font-size:12px;line-height:1.3;max-width:100%}',
 'body .d26-panel button.chip-btn.d26-sing{justify-content:center;flex:1;font-weight:700;background:#74edcf;border:1px solid #96f5da;color:#102830}body .d26-panel .chip-btn.d26-sing:hover,body button.chip-btn.d26-switch:hover{background:#a4ffe1;color:#102830}.d26-panel .chip-btn:disabled{opacity:.57;cursor:wait}',
 '.family-panel .d26-panel label.d26-routing input{min-width:14px;width:14px}.family-panel .d26-panel p{letter-spacing:0}.family-panel .d26-panel{margin-top:0}dialog.family-panel #d26-render{position:static;width:auto;margin:5px 0;box-shadow:none}',
 '.d26-panel label.d26-routing{display:flex;gap:6px;align-items:center;font-weight:500;font-size:12px;margin-top:9px;cursor:pointer;color:#edecff}.d26-routing input{margin:0;accent-color:var(--mint);width:14px;height:14px}.d26-panel summary{margin-top:8px;cursor:pointer;color:#b7b9ed}.d26-panel details button{margin:3px 0}.d26-panel .d26-listen-for{color:#ffe3a6}',
 '#d26-render{position:fixed;z-index:2147483600;bottom:44px;right:18px;width:min(325px,calc(100vw - 36px));box-shadow:0 10px 38px #0008;border-color:#53607f;padding:13px 16px}#d26-render progress{width:100%;accent-color:var(--mint);height:10px}#d26-render .d26-num{font-variant-numeric:tabular-nums;font-size:15px}'
 ].join('\n');
 document.head.appendChild(css);
})(window.SDAW);
