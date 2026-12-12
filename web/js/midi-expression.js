(function(SDAW){
 'use strict';
 const {el,$}=SDAW,M=SDAW.midiExpression={};
 const kinds={bend:{name:'Pitch bend · semitones',min:-2,max:2,step:.05},mod:{name:'Modulation',min:0,max:127,step:1},sustain:{name:'Sustain pedal',min:0,max:127,step:127}};
 M.value=(points,tick,step=false)=>{if(!points?.length||tick<points[0].t)return 0;let p=points[0];for(let i=1;i<points.length;i++){const n=points[i];if(n.t>tick)return step?p.v:p.v+(n.v-p.v)*(tick-p.t)/(n.t-p.t);p=n;}return p.v;};
 M.set=function(trackId,kind,points){
  if(SDAW.liveRecording.busy()||SDAW.store.rendering)throw Error('Finish recording or exporting first.');
  const track=SDAW.store.track(trackId),config=kinds[kind];if(!track||track.type==='audio'||track.type==='drums'||!config)throw Error('Select a melodic track.');
  const clean=points.map(p=>({t:+p.t,v:+p.v})).sort((a,b)=>a.t-b.t);
  if(clean.length>10000||clean.some(p=>!Number.isFinite(p.t)||!Number.isFinite(p.v)||p.t<0||p.t>SDAW.store.songTicks()||p.v<config.min||p.v>config.max))throw Error('Expression points are outside the allowed range.');
  const unique=[];clean.forEach(p=>{if(unique.length&&unique[unique.length-1].t===p.t)unique[unique.length-1]=p;else unique.push(p);});
  SDAW.app.pause();SDAW.store.mutate('Edit MIDI '+kind,()=>{track.midiExpr=track.midiExpr||{};track.midiExpr[kind]=unique;});
 };
 M.duration=function(track,note,at,fallback){
  const points=track.midiExpr?.sustain;if(!points)return fallback;
  const key=Number.isFinite(note.keyDur)?note.keyDur:fallback,off=at+key;
  if(M.value(points,off,true)<64)return key;
  const next=points.find(p=>p.t>=off&&p.v<64);return Math.max(key,(next?next.t:SDAW.store.songTicks())-at);
 };
 // Capture the sources produced synchronously by each built-in instrument.
 // Additive detune signals retain existing instrument tuning and articulations.
 M.play=function(track,time,dur,opts,play){
  const curves=track.midiExpr;if(!curves||(!curves.bend?.length&&!curves.mod?.length)||!Number.isFinite(opts?.tick))return play();
  const a=SDAW.audio,ctx=a.ctx,nodes=[],methods={};
  for(const key of ['createBufferSource','createOscillator']){methods[key]=ctx[key];ctx[key]=function(...args){const n=methods[key].apply(ctx,args);nodes.push(n);return n;};}
  let result;try{result=play();}finally{for(const key of Object.keys(methods))ctx[key]=methods[key];}
  const tick=opts.tick,td=a.tickDur(),end=time+dur+2;
  const sources=nodes.filter(n=>n.detune&&(!n.frequency||n.frequency.value>12));if(!sources.length)return result;
  const ramp=(param,points,factor)=>{param.setValueAtTime(M.value(points,tick)*factor,time);for(const p of points||[]){const at=time+(p.t-tick)*td;if(at>time&&at<end)param.linearRampToValueAtTime(p.v*factor,at);}param.linearRampToValueAtTime(M.value(points,tick+(end-time)/td)*factor,end);};
  if(curves.bend?.length){const control=ctx.createConstantSource();ramp(control.offset,curves.bend,100);sources.forEach(n=>control.connect(n.detune));control.start(time);control.stop(end);a.keep(control,end);}
  if(curves.mod?.length){const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=5.5;ramp(depth.gain,curves.mod,20/127);lfo.connect(depth);sources.forEach(n=>depth.connect(n.detune));lfo.start(time);lfo.stop(end);a.keep(lfo,end);}
  return result;
 };
 M.open=function(){
  if(SDAW.liveRecording.busy()||SDAW.store.rendering)return SDAW.toast('Finish recording or exporting first.');
  const track=SDAW.store.selTrack();if(!track||track.type==='audio'||track.type==='drums')return SDAW.toast('Select a melodic instrument track first.');
  let kind='bend',selected=-1,points=[],song=SDAW.store.song;
  const body=el('div'),close=()=>back.remove();
  const back=el('div',{class:'modal-back'},[el('div',{class:'modal live-recording-modal',role:'dialog','aria-modal':'true','aria-label':'MIDI Expression'},[el('button',{class:'close',onclick:close,'aria-label':'Close MIDI Expression'},'×'),el('h2',{},'MIDI Expression · '+track.name),body])]);
  function load(){points=(track.midiExpr?.[kind]||[]).map(p=>({...p}));selected=-1;render();}
  function render(){
   body.replaceChildren();const cfg=kinds[kind];
   body.appendChild(el('select',{'aria-label':'Expression curve',onchange:e=>{kind=e.target.value;load();}},Object.entries(kinds).map(([key,c])=>el('option',{value:key,selected:key===kind?true:null},c.name))));
   body.appendChild(el('p',{class:'live-recording-note'},'Click the curve to add a point. Drag a point to adjust it. Pitch bend and modulation use smooth curves; the pedal switches on and off. Apply saves one undoable edit.'));
   const canvas=el('canvas',{width:500,height:160,style:{width:'100%',height:'160px',background:'#111827',touchAction:'none'},tabindex:0,'aria-label':'Expression curve canvas'});body.appendChild(canvas);
   const length=SDAW.store.songTicks(),g=canvas.getContext('2d');
   const xy=p=>[p.t/length*480+10,150-(p.v-cfg.min)/(cfg.max-cfg.min)*140];
   function draw(){g.clearRect(0,0,500,160);g.strokeStyle='#526079';g.beginPath();g.moveTo(10,xy({t:0,v:0})[1]);g.lineTo(490,xy({t:0,v:0})[1]);g.stroke();g.strokeStyle='#36c9bf';g.beginPath();for(let x=0;x<=480;x++){const v=M.value(points,x/480*length,kind==='sustain'),y=xy({t:0,v})[1];if(x)g.lineTo(10+x,y);else g.moveTo(10+x,y);}g.stroke();points.forEach((p,i)=>{const [x,y]=xy(p);g.fillStyle=i===selected?'#fde68a':'#60a5fa';g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();});}
   let drag=-1;const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width*500,(e.clientY-r.top)/r.height*160];};
   canvas.onpointerdown=e=>{const [x,y]=pos(e);drag=points.findIndex(p=>{const a=xy(p);return Math.hypot(x-a[0],y-a[1])<12;});if(drag<0){points.push({t:SDAW.clamp(Math.round((x-10)/480*length),0,length),v:kind==='sustain'?(y<80?127:0):SDAW.clamp(cfg.min+(150-y)/140*(cfg.max-cfg.min),cfg.min,cfg.max)});drag=points.length-1;}selected=drag;canvas.setPointerCapture(e.pointerId);draw();};
   canvas.onpointermove=e=>{if(drag<0)return;const [x,y]=pos(e);points[drag]={t:SDAW.clamp(Math.round((x-10)/480*length),0,length),v:kind==='sustain'?(y<80?127:0):SDAW.clamp(cfg.min+(150-y)/140*(cfg.max-cfg.min),cfg.min,cfg.max)};draw();};
   canvas.onpointerup=()=>{const current=points[drag];drag=-1;points.sort((a,b)=>a.t-b.t);selected=points.indexOf(current);render();};draw();
   if(selected>=0&&points[selected]){const point=points[selected];body.appendChild(el('p',{},'Selected point · bar '+SDAW.barText(point.t)+' · '+point.v.toFixed(2)));body.appendChild(el('button',{class:'btn',onclick:()=>{points.splice(selected,1);selected=-1;render();}},'Delete selected point'));}
   body.appendChild(el('button',{class:'btn',onclick:()=>{points=[];selected=-1;render();}},'Clear this curve'));
   body.appendChild(el('button',{class:'btn primary live-recording-start',onclick:()=>{try{if(SDAW.store.song!==song)throw Error('The project changed. Open the expression editor again.');M.set(track.id,kind,points);close();}catch(e){SDAW.toast(e.message);}}},'Apply curve'));
   body.appendChild(el('p',{class:'live-recording-note'},'Curves follow positions in this track. Modulation adds a subtle 5.5 Hz vibrato. Live input and imported MIDI retain supported controllers. External plugin expression and MIDI hardware output require their own controller support.'));
  }
  back.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});$('#modalRoot').appendChild(back);load();back.querySelector('.modal').style.setProperty('--live-recording-scale',SDAW.app.scale||1);back.querySelector('.close').focus();
 };
})(window.SDAW);
