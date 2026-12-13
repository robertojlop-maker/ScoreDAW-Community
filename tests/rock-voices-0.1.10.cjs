const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),build=path.join(root,'artifacts/ScoreDAW-Windows-x64-0.1.10/ScoreDAW.exe'),exe=fs.existsSync(build)?build:path.join(root,'ScoreDAW.exe'),folder=path.join(root,'tests'),report={version:'0.1.10-preview.1',checks:{},errors:[]};
const wait=ms=>new Promise(r=>setTimeout(r,ms));let app,ws,serial=0,pending=new Map(),exited=false;
const demo=process.argv.includes('--demo'),save=()=>fs.writeFileSync(path.join(folder,'rock-voices-report-0.1.10.json'),JSON.stringify(report,null,2));
const cmd=(method,params={})=>new Promise((r,j)=>{const id=++serial,timer=setTimeout(()=>{pending.delete(id);j(Error('Timeout '+method));},150000);pending.set(id,{r,j,timer});ws.send(JSON.stringify({id,method,params}));});
const run=async expression=>{const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
const check=async(name,expression)=>{const value=await run(expression);report.checks[name]=value;save();console.log('PASS '+name+' '+JSON.stringify(value));return value;};
(async()=>{try{
 const startup=path.join(folder,'performance/empty.sdaw.json');
 app=spawn(exe,['--test-mode','--data-dir',path.join(folder,'profiles/vocal-arc-0.1.10'),'--diagnostics-port','9285',startup],{cwd:path.dirname(exe),windowsHide:true,stdio:'ignore'});app.on('error',e=>report.launchError=String(e));app.on('exit',()=>exited=true);
 let tabs;for(let i=0;i<400;i++){try{tabs=await(await fetch('http://127.0.0.1:9285/json/list',{signal:AbortSignal.timeout(1000)})).json();if(tabs.some(t=>t.url.startsWith('https://app.scoredaw/index.html')))break;}catch{}if(exited)throw Error('EXE exited');await wait(200);}
 const tab=tabs?.find(t=>t.url.startsWith('https://app.scoredaw/index.html'));if(!tab)throw Error('Missing native target');
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.j(Error(JSON.stringify(m.error))):p.r(m.result);}}if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};ws.onclose=()=>{for(const p of pending.values()){clearTimeout(p.timer);p.j(Error('Window closed'));}pending.clear();};
 await cmd('Runtime.enable');for(let i=0;i<150;i++){if(await run('!!window.SDAW?.desktop?.info&&!!SDAW.vocalArc'))break;await wait(150);}

 await run(`window.D=SDAW;document.querySelectorAll('.modal-back,.welcome-overlay').forEach(x=>x.remove());CONFIG.audio.masterVolume=0;`);
 const engine=await run('D.desktop.info.nativeSinging');
 if(!engine)throw Error('Missing native singing engine');
 const catalog=await run('('+fs.readFileSync(path.join(folder,'catalog-0.1.10.js'),'utf8')+')()');
 report.catalog=catalog;save();console.log('Catalog',catalog.band.length,catalog.guitarist.length,catalog.generated.length,catalog.fail);
 if(catalog.fail.length)throw Error('Catalog validation');
 const exchange=await run('('+fs.readFileSync(path.join(folder,'exchange-0.1.10.js'),'utf8')+')()');
 report.exchange=exchange;save();console.log('Exchange',exchange);
 if(!exchange.passed)throw Error('Exchange failed');
 const concert=await run('('+fs.readFileSync(path.join(folder,'concert-0.1.10.js'),'utf8')+')()');
 report.concert=concert;save();console.log('Concerts',concert.ok,concert.fail,concert.audio);
 if(concert.fail.length||concert.ok!==60||concert.audio.length!==4)throw Error('Concert validation');
 const fn=fs.readFileSync(path.join(folder,'rock-check.js'),'utf8');
 const results=await run('('+fn+')(true)');
 report.checks={native:engine,...results};
 report.passed=!report.errors.length;save();
 if(!report.passed)throw Error('Unexpected runtime errors');
 console.log('PASS Windows 0.1.10',results.styles.length,'styles',results.example,results.render);
}catch(e){report.error=String(e);report.stack=e.stack;save();console.error(e);process.exitCode=1;}finally{if(ws?.readyState===1){try{await run('D.audio.stop();D.desktop.call("close")');}catch{}}for(let i=0;i<100&&!exited;i++)await wait(100);ws?.close();if(!exited)app?.kill();save();}})();
function assertNode(v,m){if(!v)throw Error(m);}
