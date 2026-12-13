const {chromium}=require('playwright');
const fs=require('fs'), path=require('path'),{pathToFileURL}=require('url');
const phase=process.argv[2],base=process.argv[3],report={phase,errors:[],failed:[]};
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});try{
const p=await browser.newPage({viewport:{width:1600,height:970}});p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,125))});p.on('response',r=>{if(r.status()>=400)report.failed.push([r.status(),r.url()])});
await p.addInitScript(()=>localStorage.setItem('scoredaw.noWelcome','1'));
await p.goto(base.startsWith('http')?base:pathToFileURL(path.join(base,'index.html')).href,{timeout:95000});
await p.waitForFunction(()=>!!window.SDAW?.app?.loadSong);
report.metrics=await p.evaluate(async()=>{
 const D=window.SDAW,A=D.audio,s=D.store,wait=ms=>new Promise(r=>setTimeout(r,ms));
 document.querySelectorAll('.modal-back,.welcome-overlay').forEach(e=>e.remove());
 A.stop();const song=s.newSong();Object.assign(song,{title:'Continuity / test',tempo:120,bars:16,timeSig:[4,4],sections:[{id:'verse',name:'Verse',start:0,length:16}]});
 song.tracks=['Real Acoustic Guitar (Steel)','Grand Piano','Tenor Sax','Real Electric - Les Paul','Real Electric - Les Paul','Grand Piano'].map(name=>D.makeTrack(D.findInstrument(name)));
 song.patterns=[];D.app.loadSong(song);
 s.mutate('Test',()=>s.song.tracks.forEach((t,i)=>{
 const pat=D.makePattern('notes','Arpeggio',256,t.color);pat.notes=Array.from({length:128},(_,j)=>({id:D.uid('n'),start:j*2,dur:2.3,pitch:[48,55,60,64,67,64,60,55][j%8]+(i===2?12:0),vel:85,voice:1,tech:{}}));s.song.patterns.push(pat);s.placePattern(t,pat,0,256)}));
 A.init();await A.ctx.resume();const ctx=A.ctx;
 const probe='class Test extends AudioWorkletProcessor{constructor(){super();this.n=this.gap=this.max=this.peak=this.bad=0;}process(x){let a=x[0]?.[0];if(a){for(let i=0;i<a.length;i++){const v=Math.abs(a[i]);if(!Number.isFinite(v))this.bad++;if(v>.0001){this.peak=Math.max(this.peak,v);this.gap=0;}else if(this.peak>0)this.gap++;this.max=Math.max(this.gap,this.max);this.n++;}if(this.n%4096===0)this.port.postMessage([this.n,this.max,this.peak,this.bad]);}return true}}registerProcessor("test",Test)';
 await ctx.audioWorklet.addModule('data:text/javascript;charset=utf-8,'+encodeURIComponent(probe));let meter=new AudioWorkletNode(ctx,'test');A.masterAnalyser.connect(meter);meter.connect(ctx.destination);
 let audio=[0,0,0,0],first=null,frames=[],stamp=performance.now(),start=stamp;
 meter.port.onmessage=e=>{audio=e.data;if(!first&&audio[2]>.001)first=performance.now()-start};
 const timer=setInterval(()=>{const now=performance.now();frames.push(now-stamp);stamp=now},20);
 const before=ctx.playbackStats?.underrunDuration;
 await A.play(0);const log=[];
 for(let i=0;i<22;i++){await wait(1000);
 log.push([Math.round(ctx.currentTime*1000),Math.round(1000*(ctx.playbackStats?.underrunDuration-before)),Math.round(audio[0]/ctx.sampleRate*1000),Math.round(audio[1]*1000/ctx.sampleRate),D.rigPower?.protected??false,A.schedulerMisses||0]);
 if(i===5||i===10||i===15){s.selectTrack(s.song.tracks[i%6].id);D.app.showView('scoretab')}
 }
 let playing=A.playing;let after=ctx.playbackStats?.underrunDuration;
 const rigs=[D.guitarRig,D.pianoRig,D.windRig],state=()=>rigs.map((R,i)=>{const r=R.rigOf(s.song.tracks[i].id);return [!!r?.eng,r?.eng?.asleep??null,r?.err||'',r?.power?.sleeping??null]});
 let active=state();clearInterval(timer);meter.port.onmessage=null;meter.disconnect();A.stop();await wait(800);let resting=state();
 await A.play(0);await wait(1000);let awake=state(),audible=rigs.map((R,i)=>{const a=R.rigOf(s.song.tracks[i].id)?.eng?.n.analyser;if(!a)return 0;const buf=new Float32Array(a.fftSize);a.getFloatTimeDomainData(buf);return Math.max(...buf.map(Math.abs));});A.stop();
 return {log,instruments:s.song.tracks.map(t=>t.instrument),events:D.rigPower?.events,playing,firstMs:Math.round(first),frames:frames.length,worstFrame:Math.max(...frames),underrunMs:before!=null?(after-before)*1000:null,probeSeconds:audio[0]/ctx.sampleRate,gapMs:audio[1]*1000/ctx.sampleRate,peak:audio[2],invalid:audio[3],active,resting,awake,audible};
});console.log(phase,report.errors,report.metrics.log[1],report.metrics.log[21],report.metrics.firstMs,report.metrics.gapMs,report.metrics.instruments);}finally{fs.writeFileSync('bench-'+phase+'.json',JSON.stringify(report));await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
