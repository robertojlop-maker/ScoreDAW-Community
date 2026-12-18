// Integration tests run the compiled Windows EXE, not a Chrome replacement.
const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const version=process.argv.includes('--before')?'0.1.30':'0.1.32', root=process.env.SCORED_ROOT||path.resolve(__dirname,'../..'), exe=fs.existsSync(path.join(root,"ScoreDAW.exe"))?path.join(root,"ScoreDAW.exe"):path.join(root,'artifacts','ScoreDAW-Windows-x64-'+version,'ScoreDAW.exe'),folder=process.env.SCORED_CHECK||path.join(root,'tests','profiles','blues-qa-'+version),profile=path.join(folder,'profile-'+process.pid);
fs.mkdirSync(folder,{recursive:true});
const port=String(23000+process.pid%24536);
const report={version:version,executable:exe,errors:[],failed:[],checks:{}},wait=ms=>new Promise(r=>setTimeout(r,ms));
let app,ws,serial=0,pending=new Map(),exited=false;
const save=()=>fs.writeFileSync(path.join(folder,'cycles32-'+version+'.json'),JSON.stringify(report,null,2));
const cmd=(method,params={})=>new Promise((r,j)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);j(Error('Timed out: '+method));},method==='Page.captureScreenshot'?7000:600000);pending.set(id,{r,j,timer});ws.send(JSON.stringify({id,method,params}));});
const run=async expression=>{const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
async function launch(file){
 exited=false;app=spawn(exe,['--test-mode','--data-dir',profile,'--diagnostics-port',port,...(file?[file]:[])],{cwd:path.dirname(exe),windowsHide:true,stdio:'ignore'});
 app.on('error',e=>report.launchError=String(e));app.on('exit',()=>exited=true);
 let tabs;
 for(let i=0;i<350;i++){try{tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(1000)})).json();if(tabs.some(t=>t.type==='page'&&t.url.startsWith('https://app.scoredaw/')))break;}catch(e){if(i%50===0)console.log("waiting",e.cause?.code||e.message)}if(i%40===0)console.log("tabs",tabs?.map(t=>t.url.slice(0,80)));if(exited)throw Error('EXE closed during startup');await wait(200);}
 const tab=tabs?.find(t=>t.type==='page'&&t.url.startsWith('https://app.scoredaw/'));if(!tab)throw Error('No native WebView2 application target');
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.j(Error(JSON.stringify(m.error))):p.r(m.result);}}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Network.responseReceived'&&m.params.response.status>=400&&!/favicon\.ico|\/sounds\/index\.js/.test(m.params.response.url))report.failed.push({url:m.params.response.url,status:m.params.response.status});};
 ws.onclose=()=>{for(const p of pending.values()){clearTimeout(p.timer);p.j(Error('Native window disconnected'));}pending.clear();};
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Network.setCacheDisabled',{cacheDisabled:true});await cmd('Emulation.setDeviceMetricsOverride',{width:1680,height:1050,deviceScaleFactor:1,mobile:false});
 for(let i=0;i<180;i++){if(await run('!!window.SDAW?.desktop?.info&&!!SDAW.app?.openProjectText'))break;await wait(150);}
 await run(`window.D=SDAW;localStorage.setItem('scoredaw.noWelcome','1');document.querySelectorAll('.modal-back,.welcome-overlay').forEach(e=>e.remove());`);
}
async function close(){if(ws?.readyState===1&&!exited){try{await run(`D.audio.stop();D.desktop.call('close')`);}catch{}}for(let i=0;i<100&&!exited;i++)await wait(100);ws?.close();if(!exited)app?.kill();await wait(300);}

const call=(f,...args)=>run('('+f.toString()+')(...'+JSON.stringify(args)+')');
function probe(i){
 const sg=D.songgen,s=D.store,old=s.song;
 try{
 const style=Object.keys(D.STYLES.Blues.types)[(i-1)%14];
 const o={...sg.defaults('Blues',i,style),lyricsId:'en-201',choir:'none',vocals:'singer',structure:i<=98?'Standard':i<=126?'Extended':'Short',realisticSinger:'m26'};
 const song=sg.createSong(o);s.song=song;
 const a=song.gen.bluesBand?.aside,vox=song.tracks.find(t=>t.styleTrack==='vox'),lead=song.tracks.find(t=>t.styleTrack==='lead');
 const ns=s.trackNotes(lead),vs=s.trackNotes(vox);
 const solos=song.sections.filter(j=>/solo/i.test(j.name));
 const empty=solos.flatMap(j=>Array.from({length:j.length},(_,b)=>j.start+b)).filter(b=>!ns.some(n=>n.start<(b+1)*16&&n.start+n.dur>b*16));
 const line=a&&D.vocalLab.plan(vox,D.vozViva.labPhrases(vox)).lines.find(l=>l.notes.some(n=>n.lyricWord===a.word.toLowerCase()));
 return {i,style,bars:song.bars,solos:solos.length,word:a?.word,tag:song.sections.at(-1).length,fail:D.validateProject(song)||(!song.gen.arrangement.cadence?'cadence':empty.length?'empty':a&&(!line||a.at%16!==14||!vs.find(n=>n.start===a.at&&n.lyric===a.word))?'aside':solos.some(j=>j.length!==12)?'length':D.noteIndex(song.key)!==D.parseChord(song.chords.at(-1).name).root?'tonic':null)};
 }finally{s.song=old}
}
async function tests(){
const rows=report.rows=[];
for(let i=1;i<=140;i++)rows.push(await call(probe,i));
const failed=rows.filter(x=>x.fail);
console.log(rows.slice(0,2),failed.length,failed.slice(0,2),[...new Set(rows.map(r=>r.word))],rows.filter(r=>r.word).length);
if(failed.length)throw Error("fail")
}
(async()=>{try{
 await launch(path.join(root,'tests','performance','empty.sdaw.json'));
 report.name=await run('[document.title,SDAW.desktop.info.version]');console.log(report.name);
 await tests();
 if(report.errors.length)throw Error(JSON.stringify(report.errors.slice(0,2)));
 report.passed=true;
}catch(e){report.error=e.stack;console.error(e);process.exitCode=1}finally{await close();save();}})();
