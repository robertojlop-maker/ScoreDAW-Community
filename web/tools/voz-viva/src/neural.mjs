/* One neural singing stream with the approved, measured VocalSet expression.
 * Vocoder: Chiaki.C, NSF-HiFiGAN 2026.12.1, Apache-2.0; see neural-runtime/.
 * English diction: Kokoro-82M/hexgrad. Expression: VocalSet, CC BY 4.0.
 */
import { finish } from './dsp.mjs';
import { phoneSyllables } from './english.mjs';
const RATE=44100,HOP=512,STEP=HOP/RATE,BINS=128,LEAD=.17;
const weak=new Set('a an the and or but to of at for in on it as is was are were my your our their with from'.split(' '));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const interp=(values,x)=>{x=clamp(x,0,values.length-1);const i=Math.floor(x),j=Math.min(i+1,values.length-1);return values[i]+(values[j]-values[i])*(x-i);};
const bytes=text=>Uint8Array.fromBase64 ? Uint8Array.fromBase64(text) : Uint8Array.from(atob(text),c=>c.charCodeAt(0));
function gaussian(values,sigma){
 const radius=Math.floor(4*sigma+.5),weights=[];let sum=0;
 for(let k=-radius;k<=radius;k++){const v=Math.exp(-.5*(k/sigma)**2);weights.push(v);sum+=v;}
 const out=new Float64Array(values.length),reflect=i=>i<0?-i-1:i>=values.length?2*values.length-i-1:i;
 for(let i=0;i<values.length;i++){let v=0;for(let k=-radius;k<=radius;k++)v+=values[reflect(reflect(i+k))]*weights[k+radius];out[i]=v/sum;}return out;
}
function decodeFeature(raw){
 const binary=bytes(raw.mel),view=new DataView(binary.buffer),mel=new Float32Array(binary.length/2);
 for(let i=0;i<mel.length;i++)mel[i]=view.getInt16(i*2,true)/2048;
 if(mel.length!==raw.frames*BINS)throw Error('Incompatible sung-word features');
 return{...raw,mel,voiced:bytes(raw.voiced),voicedStart:raw.voicedStart??-.08};
}
// A long high vowel can expose a steady buzz at the vocoder frame rate.
// Average neighbouring pitch cycles, following the same F0 that drove inference.
// Only treat the interior of the marked sustain, keeping the consonants and release.
function cleanSustains(pcm,project,f0){
 const beat=60/project.tempo;
 for(const n of project.notes){
  if(!n.vocalClimax||n.length*beat<2||!n.lyric?.trim())continue;
  const first=Math.max(0,Math.round(n.beat*beat*RATE));
  const count=Math.min(pcm.length-first,Math.round(n.length*beat*RATE));
  if(count<RATE*2)continue;
  const src=pcm.subarray(first,first+count),period=new Float32Array(count);
  const target=440*2**((n.midi-69)/12);
  for(let i=0;i<count;i++){
   const hz=interp(f0,(first+i)/HOP);
   period[i]=RATE/(hz>target*.93 && hz<target*1.07 ? hz : target);
  }
  let prev=src.slice(),next=new Float32Array(count);
  for(let step=1;step<=16;step*=2){
   for(let i=0;i<count;i++){
    const delta=period[i]*step,k=delta|0,t=delta-k;
    if(i<=k||i+k+1>=count){next[i]=prev[i];continue;}
    const pair=(prev[i-k]+prev[i+k])*(1-t)+(prev[i-k-1]+prev[i+k+1])*t;
    next[i]=prev[i]*.5+pair*.25;
   }
   [prev,next]=[next,prev];
  }
  // Preserve the recorded dynamics. Smooth the correction over 100 ms, with a 6 dB ceiling.
  const half=Math.round(RATE*.05);
  let raw=0,filtered=0;
  for(let i=0;i<count;i++)next[i]=prev[i]*.82+src[i]*.18;
  const powers=new Float64Array(count+1);
  for(let i=0;i<count;i++)powers[i+1]=powers[i]+src[i]*src[i];
  for(let i=-half;i<count;i++){
   if(i+half<count)filtered+=next[i+half]*next[i+half];
   if(i<0)continue;
   if(i>=half)filtered-=next[i-half]*next[i-half];
   raw=powers[Math.min(count,i+half+1)]-powers[Math.max(0,i-half+1)];
   const gain=clamp(Math.sqrt(raw/Math.max(filtered,1e-12)),1,2);
   const w=clamp(Math.min(i/RATE-.12,(count-i)/RATE-.14)*6,0,1);
   src[i]+=(next[i]*gain-src[i])*w*w*(3-2*w);
  }
 }
}

export class NeuralSinger{
 constructor({fetcher,bankURL}){this.fetcher=fetcher;this.bankURL=new URL(bankURL,import.meta.url);this.cache=new Map();this.decoded=new Map();this.session=null;this.fallback=new Map();}
 async read(name,cache=true){
  if(cache&&this.cache.has(name))return this.cache.get(name);
  const work=(async()=>{const response=await this.fetcher(new URL('neural/'+name+'.json.js',this.bankURL));if(!response.ok)throw Error('Singing resource missing: '+name);
   let text=await response.text();if(text.startsWith('VozVivaPacks.add(')){const end=text.lastIndexOf(')');const entry=JSON.parse('['+text.slice(17,end)+']');text=entry[1];}
   return JSON.parse(text);})();
  if(cache)this.cache.set(name,work);try{return await work;}catch(e){this.cache.delete(name);throw e;}
 }
 async runtime(){
  if(this.session)return this.session;
  this.session=(async()=>{
   let ort=globalThis.ort;
   if(!ort)ort=await import(new URL('../../neural-runtime/ort.wasm.min.mjs',this.bankURL).href);
   const index=await this.read('model/index');
   const network=/^https?:$/.test(this.bankURL.protocol);
   let glueURL,wasmURL,model;
   if(network && index.runtimeModule && index.runtimeWasm){
    glueURL=new URL(index.runtimeModule,this.bankURL).href;wasmURL=new URL(index.runtimeWasm,this.bankURL).href;
   }else{
    const [glue,wasm]=await Promise.all([this.read('runtime/glue',false),this.read('runtime/wasm',false)]);
    glueURL=URL.createObjectURL(new Blob([glue.source],{type:'text/javascript'}));
    wasmURL=URL.createObjectURL(new Blob([bytes(wasm.base64)],{type:'application/wasm'}));
   }
   // A single session uses up to four threads in an isolated XAMPP page. File pages still use one thread per worker.
   // ScoreDAW copy (2026-12-12): one thread per session. With COOP/COEP (.htaccess) the threaded WASM backend
   // never finished initializing (timeout after 60 s, so Voz Viva stopped singing); ScoreDAW runs several
   // render workers in parallel instead.
   const threads=1;
   ort.env.wasm.numThreads=threads;ort.env.wasm.proxy=false;ort.env.wasm.initTimeout=60000;ort.env.wasm.wasmPaths={mjs:glueURL,wasm:wasmURL};
   if(network && index.binary){
    // Static hosts may only serve the original split packs.
    try {
     const response=await this.fetcher(new URL(index.binary,this.bankURL));
     if(response.ok)model=new Uint8Array(await response.arrayBuffer());
    } catch { /* load the identical verified packs below */ }
   }
   if(!model){
    model=new Uint8Array(index.bytes);let offset=0;
    for(const part of index.parts){const data=await this.read(part,false),chunk=bytes(data.base64);if(chunk.length!==data.bytes)throw Error('Incomplete singing model');model.set(chunk,offset);offset+=chunk.length;}
    if(offset!==model.length)throw Error('Incomplete singing model');
   }
   if(model.length!==index.bytes)throw Error('Incomplete singing model');
   if(globalThis.crypto?.subtle){const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',model));if([...digest].map(x=>x.toString(16).padStart(2,'0')).join('')!==index.sha256)throw Error('Singing model checksum mismatch');}
   const session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],graphOptimizationLevel:'all',executionMode:'sequential'});
   return{ort,session,glueURL,wasmURL};
  })().catch(e=>{this.session=null;throw e;});return this.session;
 }
 async word(voice,word,index=0){
  word=String(word).toLowerCase();const key=voice+'/'+word;
  if(!this.decoded.has(key)){
   const doc=await this.read('features/'+voice+'-'+(word.charCodeAt(0)%8));const raw=doc.words[word];
   if(raw)this.decoded.set(key,decodeFeature(raw));
  }
  if(this.decoded.has(key)){const data=this.decoded.get(key),part=data.parts?.[index];if(!part)throw Error('Syllable unavailable: '+word);return{data,...part,word};}
  return this.phonetic(voice,word,index);
 }
 async phonetic(voice,word,index){
  const id=voice+'/'+word+'#'+index;if(this.fallback.has(id))return this.fallback.get(id);
  this.lexicon??=this.fetcher(new URL('english-lexicon.json',this.bankURL)).then(r=>{if(!r.ok)throw Error('English dictionary is missing');return r.json();}).catch(e=>{this.lexicon=null;throw e;});
  const dict=await this.lexicon;
  const phones=dict.words[word];if(!phones)throw Error('English pronunciation unavailable: '+word);
  const syllable=phoneSyllables(phones)[index];if(!syllable)throw Error('English syllable unavailable: '+word);
  const bank=await this.read('features/'+voice+'-phones'),names=[...syllable.onset,syllable.vowel,...syllable.coda];
  const takes=names.map(p=>decodeFeature(bank.phones[p.replace(/\d/g,'')]));
  const frames=takes.reduce((n,t)=>n+t.frames,0),mel=new Float32Array(frames*BINS),voiced=new Uint8Array(frames);let cursor=0,lo=0,hi=0;
  takes.forEach((take,i)=>{mel.set(take.mel,cursor*BINS);for(let k=0;k<take.frames;k++)voiced[cursor+k]=interp(take.voiced,((k+.5)*STEP-take.voicedStart)/STEP)>.5?1:0;
   if(i===syllable.onset.length){lo=cursor*STEP;hi=(cursor+take.frames)*STEP;for(let k=0;k<take.frames;k++)voiced[cursor+k]=1;}cursor+=take.frames;});
  const data={frames,mel,voiced,voicedStart:STEP*.5,duration:frames*STEP};const unit={data,start:0,end:data.duration,lo,hi,word,approximate:true};this.fallback.set(id,unit);return unit;
 }
 async plan(project){
  const notes=project.notes.slice().sort((a,b)=>a.beat-b.beat||b.midi-a.midi),seconds=60/project.tempo;
  const performance=await this.read('expression/'+project.voice),groups=[];let previous=null;
  for(let i=0;i<notes.length;i++){
   const n=notes[i],start=n.beat*seconds,end=start+n.length*seconds;
   // A blank note following a syllable continues that syllable across the melody.
   if(!n.lyric.trim()&&previous&&start>=previous.start&&start-previous.end<.09){previous.end=Math.max(previous.end,end);previous.notes.push({n,index:i,start,end});continue;}
   let unit;
   if(n.lyric.trim())unit=await this.word(project.voice,n.lyricWord||n.lyric.replace(/-$/,''),n.lyricIndex||0);
   else{const vowel={a:'father',e:'day',i:'we',o:'go',u:'two'}[n.vowel]||'father';unit=await this.word(project.voice,vowel,0);}
   const group={start,end,unit,notes:[{n,index:i,start,end}]};groups.push(group);previous=group;
  }
  const end=Math.max(...notes.map(n=>(n.beat+n.length)*seconds)),frames=Math.ceil(end/STEP),mel=new Float32Array(frames*BINS),f0=new Float32Array(frames),expression=clamp(project.lyricExpression??100,0,100)/100;
  mel.fill(Math.log(1e-5));const sources=new Set(),warnings=new Set();
  for(const g of groups){
   const u=g.unit,d=u.data,duration=g.end-g.start,lead=Math.min(Math.max(0,u.lo-u.start),.095,duration*.27),tail=Math.min(Math.max(0,u.end-u.hi),.095,duration*.24);
   if(u.approximate)warnings.add('Phonetic English approximation: '+u.word);
   sources.add('Kokoro-82M/'+project.voice+'/'+u.word);
   let ni=0;
   for(let k=Math.max(0,Math.ceil(g.start/STEP-1e-9));k<frames&&k*STEP<g.end;k++){
    const time=k*STEP,age=time-g.start;
    while(ni+1<g.notes.length&&time>=g.notes[ni+1].start)ni++;
    const event=g.notes[ni],n=event.n,progress=clamp((time-event.start)/(event.end-event.start),0,1);
    const choices=performance.notes[String(n.midi)]||performance.notes['60'],curve=choices[event.index%3];sources.add('VocalSet/'+curve.source);
    let position;
    if(age<lead)position=u.start+(u.lo-u.start)*age/Math.max(lead,1e-6);
    else if(tail>0&&age>duration-tail)position=u.hi+(u.end-u.hi)*(age-duration+tail)/tail;
    else position=u.lo+(u.hi-u.lo)*clamp((age-lead)/Math.max(1e-6,duration-lead-tail),0,1);
    const frame=clamp(position/STEP-.5,0,d.frames-1),a=Math.floor(frame),b=Math.min(a+1,d.frames-1),fraction=frame-a;
    let cents=expression*(interp(curve.cents,progress*(curve.cents.length-1))-9*Math.exp(-(time-event.start)/.055));
    const final=event.index===notes.length-1,ageV=Math.max(0,time-event.start-(event.end-event.start)+.45);
    if(((final||n.vocalClimax)&&(event.end-event.start)>=1.15)||n.technique==='vibrato')cents+=(n.vocalClimax?7:4)*clamp(ageV/.12,0,1)*Math.sin(2*Math.PI*6.5*ageV);
    const voiced=interp(d.voiced,(position-d.voicedStart)/STEP)>.5,body=age>=lead&&age<=duration-tail;
    f0[k]=(voiced||body)?440*2**((n.midi-69)/12+cents/1200):0;
    const measured=interp(curve.gain,progress*(curve.gain.length-1)),contextual=weak.has(u.word)?.84:1;
    let envelope=(1+expression*(contextual-1))*(1+expression*.50*(measured-1));
    if(final)envelope*=1-expression*.17*Math.max(0,(progress-.68)/.32);
    const gain=(.30+n.velocity**1.38*.76)/(.30+.8**1.38*.76);const logGain=Math.log(Math.max(.1,envelope*gain));
    const color=n.vocalEnergy===null||n.vocalEnergy===undefined?0:(n.vocalEnergy-.5)*.60;
    for(let j=0;j<BINS;j++){
     const presence=(voiced||body)?color*Math.max(0,(j-38)/(BINS-38)):0;
     mel[k*BINS+j]=d.mel[a*BINS+j]*(1-fraction)+d.mel[b*BINS+j]*fraction+logGain+presence;
    }
   }
  }
  if(expression>0){
   for(const n of notes.slice(1)){const k=Math.round(n.beat*seconds/STEP);if(k>2&&k<frames-2&&f0[k-1]>0&&f0[k]>0){const a=mel.slice((k-2)*BINS,(k-1)*BINS),b=mel.slice((k+1)*BINS,(k+2)*BINS);for(let j=0;j<3;j++){let w=(j+1)/4;w=w*w*(3-2*w);for(let c=0;c<BINS;c++)mel[(k-1+j)*BINS+c]=a[c]*(1-w)+b[c]*w;}}}
  }
  const valid=[];for(let k=0;k<frames;k++)if(f0[k]>0)valid.push(k);
  if(!valid.length)throw Error('No voiced syllables found');
  const log=new Float64Array(frames);let at=0;
  for(let k=0;k<frames;k++){while(at+1<valid.length&&valid[at+1]<=k)at++;const a=valid[at],b=valid[Math.min(at+1,valid.length-1)],w=b===a?0:clamp((k-a)/(b-a),0,1);log[k]=Math.log(f0[a])*(1-w)+Math.log(f0[b])*w;}
  const smoothed=gaussian(log,.6+expression*1.1);for(let k=0;k<frames;k++)if(f0[k]>0)f0[k]=Math.exp(smoothed[k]);
  return{mel,f0,frames,end,sources:[...sources],warnings:[...warnings]};
 }
 async render(project,{sampleRate=44100,dryRoom=false,signal,onProgress}={}){
  onProgress?.(.03);const plan=await this.plan(project);signal?.throwIfAborted?.();onProgress?.(.18);
  let mono,output,feeds;
  if(typeof globalThis.VozVivaNativeRender==='function'){
   try{mono=await globalThis.VozVivaNativeRender(plan.mel,plan.f0,plan.frames);}
   catch(error){plan.warnings.push('Native inference unavailable; compatibility renderer used: '+error.message);}
  }
  if(!mono){
   const {ort,session}=await this.runtime();signal?.throwIfAborted?.();onProgress?.(.40);
   feeds={mel:new ort.Tensor('float32',plan.mel,[1,plan.frames,BINS]),f0:new ort.Tensor('float32',plan.f0,[1,plan.frames])};
   output=await session.run(feeds);mono=output.waveform.data;
  }
  signal?.throwIfAborted?.();
  cleanSustains(mono,project,plan.f0);
  let energy=0,peak=0;
  for(const x of mono){if(!Number.isFinite(x))throw Error('Invalid neural singing output');energy+=x*x;peak=Math.max(peak,Math.abs(x));}
  const rms=Math.sqrt(energy/mono.length);if(rms<1e-7)throw Error('The singer produced silence');
  const mean=project.notes.reduce((s,n)=>s+.30+n.velocity**1.38*.76,0)/project.notes.length;
  const gain=Math.min(.064*mean/rms,.9/Math.max(.001,peak)),rate=clamp(Math.round(sampleRate),22050,48000),control={...project.controls};if(dryRoom)control.roomMix=0;
  const tail=control.roomMix>0?control.roomSize*.82+control.preDelay/1000:.04;
  const channels=[new Float32Array(Math.ceil((LEAD+plan.end+tail)*rate)),new Float32Array(Math.ceil((LEAD+plan.end+tail)*rate))];
  const offset=Math.round(LEAD*rate),length=Math.min(channels[0].length-offset,Math.floor(mono.length*rate/RATE));
  for(let i=0;i<length;i++){const phase=i*RATE/rate,a=Math.floor(phase),b=Math.min(a+1,mono.length-1),fade=Math.min(1,i/(rate*.008),(length-1-i)/(rate*.008));const value=(mono[a]+(mono[b]-mono[a])*(phase-a))*gain*Math.max(0,fade)/Math.SQRT2;channels[0][offset+i]=value;channels[1][offset+i]=value;}
  const stats=finish(channels,control,rate);onProgress?.(1);
  for(const tensor of Object.values(output||{}))tensor.dispose?.();for(const tensor of Object.values(feeds||{}))tensor.dispose?.();
  return{channels,sampleRate:rate,duration:channels[0].length/rate,performanceEnd:LEAD+plan.end,stats,sources:plan.sources,warnings:plan.warnings,voices:[project.voice],credit:{title:'Neural sung English · Voz Viva',creators:'hexgrad; Chiaki.C; VocalSet authors',license:'Kokoro-82M and neural vocoder: Apache-2.0; measured VocalSet expression: CC BY 4.0',source:'https://huggingface.co/chiakic/chiaki-diffsinger',modifications:'English diction fitted to the score; sung pitch and intensity measured from VocalSet, softened and time-scaled. See FUENTES-Y-LICENCIAS.md.'}};
 }
}
