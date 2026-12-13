// Integration tests run the compiled Windows EXE, not a Chrome replacement.
const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),build=path.join(root,'artifacts/ScoreDAW-Windows-x64-0.1.10/ScoreDAW.exe'),exe=fs.existsSync(build)?build:path.join(root,'ScoreDAW.exe'),profile=path.join(__dirname,'profiles/instruments-0.1.10');
const report={version:'0.1.10-preview.1',executable:exe,errors:[],failed:[],checks:{}},wait=ms=>new Promise(r=>setTimeout(r,ms));
let app,ws,serial=0,pending=new Map(),exited=false;
const save=()=>fs.writeFileSync(path.join(__dirname,'test-instruments-report-0.1.10.json'),JSON.stringify(report,null,2));
const cmd=(method,params={})=>new Promise((r,j)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);j(Error('Timed out: '+method));},180000);pending.set(id,{r,j,timer});ws.send(JSON.stringify({id,method,params}));});
const run=async expression=>{const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
async function launch(file){
 exited=false;app=spawn(exe,['--test-mode','--data-dir',profile,'--diagnostics-port','9327',...(file?[file]:[])],{cwd:path.dirname(exe),windowsHide:true,stdio:'ignore'});
 app.on('error',e=>report.launchError=String(e));app.on('exit',()=>exited=true);
 let tabs;
 for(let i=0;i<500;i++){try{tabs=await(await fetch('http://127.0.0.1:9327/json/list',{signal:AbortSignal.timeout(1000)})).json();if(tabs.some(t=>t.type==='page'&&t.url.startsWith('https://app.scoredaw/index.html')))break;}catch{}if(exited)throw Error('EXE closed during startup');await wait(200);}
 const tab=tabs?.find(t=>t.type==='page'&&t.url.startsWith('https://app.scoredaw/index.html'));if(!tab)throw Error('No native WebView2 application target');
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.j(Error(JSON.stringify(m.error))):p.r(m.result);}}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Network.responseReceived'&&m.params.response.status>=400&&!/favicon\.ico|\/sounds\/index\.js/.test(m.params.response.url))report.failed.push({url:m.params.response.url,status:m.params.response.status});};
 ws.onclose=()=>{for(const p of pending.values()){clearTimeout(p.timer);p.j(Error('Native window disconnected'));}pending.clear();};
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Network.setCacheDisabled',{cacheDisabled:true});await cmd('Emulation.setDeviceMetricsOverride',{width:1680,height:1050,deviceScaleFactor:1,mobile:false});
 for(let i=0;i<180;i++){if(await run('!!window.SDAW?.desktop?.info&&!!SDAW.app?.openProjectText'))break;await wait(150);}
 await run(`window.D=SDAW;localStorage.setItem('scoredaw.noWelcome','1');document.querySelectorAll('.modal-back,.welcome-overlay').forEach(e=>e.remove());`);
}
async function close(){if(ws?.readyState===1&&!exited){try{await run(`D.audio.stop();D.desktop.call('close')`);}catch{}}for(let i=0;i<100&&!exited;i++)await wait(100);ws?.close();if(!exited)app?.kill();await wait(300);}
async function check(name,expression){const value=await run(expression);report.checks[name]=value;save();console.log('PASS '+name);return value;}
(async()=>{try{
 await launch();
 const shot=async(name)=>{const r=await cmd('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:1680,height:1050,scale:.68}});fs.writeFileSync(path.join(__dirname,name+'.png'),Buffer.from(r.data,'base64'));};
 console.log(await check('families',`(()=>{
   const F=D.instrumentFamilies,s=D.store;
   D.library.tab='instruments';D.library.filter='';D.library.render();
   const list=F.list();if(list.length!==document.querySelectorAll('.family-item').length)throw Error('not all families');
   window.dragFamily=name=>{
    const src=document.querySelector('[data-family="'+name+'"]'), dst=document.querySelector('.arr-empty-drop');
    const dataTransfer=new DataTransfer(),n=s.song.tracks.length;
    src.dispatchEvent(new DragEvent('dragstart',{dataTransfer,bubbles:true}));
    dst.dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true,cancelable:true}));
    if(s.song.tracks.length!==n+1||!document.querySelector('.family-panel[open]'))throw Error('drag '+name);
    return s.selTrack();
   };
   window.choosePreset=i=>{let q=document.querySelector('dialog[open] .family-pick select');q.value=i;q.dispatchEvent(new Event('change',{bubbles:true}));};
   window.done=()=>document.querySelector('dialog[open]').close();
   window.a=dragFamily('Guitar');choosePreset(3);done();window.b=dragFamily('Guitar');choosePreset(1);
   if(a.instrument===b.instrument||a.params.rigS===b.params.rigS)throw Error('shared rig');
   return [list.map(f=>[f.name,f.options.length]),a.instrument,b.instrument,!!D.desktop.info.viva,!!document.querySelector('dialog[open] .family-vst')];
 })()`));
 await wait(380);await shot('familias-guitarra');
 console.log(await check('voices',`(()=>{
   done();window.c=dragFamily('Voices');choosePreset(1);done();window.d=dragFamily('Voices');choosePreset(3);
   const q=document.querySelector('dialog[open] .family-voice select');q.selectedIndex=1;q.dispatchEvent(new Event('change'));
   if(c.params.vv===d.params.vv||c.params.vv.voice===d.params.vv.voice||c.params.vv.vowel===d.params.vv.vowel)throw Error('shared voice: '+JSON.stringify([c.params.vv,d.params.vv]));
   return [c.instrument,d.instrument,d.params.vv.vowel];
 })()`));
 await wait(220);await shot('familias-voces');
 console.log(await check('roundtrip',`(async()=>{
   done();const s=D.store;const project=await D.samples.exportForSave(s.song);
   const recap=()=>s.song.tracks.slice(-4).map(t=>[t.id,t.instrument,t.params.rig,t.params.vv?.voice,t.params.vv?.vowel]);
   const pre=JSON.stringify(recap());
   await D.app.openProjectText(JSON.stringify({...s.song,embeddedSamples:project.list}),'families.sdaw.json');
   if(pre!==JSON.stringify(recap()))throw Error('project restore: '+pre+' / '+JSON.stringify(recap()));
   D.library.filter='les paul';D.library.render();if(!document.querySelector('[data-family=Guitar]'))throw Error('search');
   D.library.filter='';D.library.render();
   D.instrumentFamilies.open(s.song.tracks.at(-4).id);
   document.querySelector('dialog[open] .family-vst').click();
   return recap();
 })()`));
 await wait(1400);
 console.log(await check('native',`(async()=>{
   const t=D.store.song.tracks.at(-4);
   await D.desktop.collectStates();
   if(!t.plugin?._editor||!t.plugin.state)throw Error(JSON.stringify(t.plugin));
   return [t.plugin.name,t.plugin.state.length];
 })()`));
 await wait(1300);
 if(report.errors.length)throw Error(report.errors.join(';'));
 console.log('OK');
}catch(e){console.error(String(e).slice(0,550),report.errors.slice(0,2));process.exitCode=1;}finally{save();await close();}})();


