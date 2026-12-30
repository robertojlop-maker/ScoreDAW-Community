/* ScoreDAW lyrics: original English library, editable score underlay and note alignment.
 * Alignment belongs to a track/clip occurrence, so linked instrumental patterns are not rewritten.
 * Only the explicit Fit melody option changes vocal notes, in one undoable operation.
 */
(function(SDAW){
 'use strict';
 const L=SDAW.lyrics={},el=SDAW.el,wordRe=/[a-z]+(?:'[a-z]+)?/gi;
 const MAX_TEXT=18000,MAX_SYLLABLES=2400;
 const norm=s=>String(s||'').replace(/[’‘]/g,"'").toLowerCase();
 const library=()=>SDAW.LYRIC_LIBRARY||[];
 const hash=s=>Array.from(String(s)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
 const isVocal=t=>!!t&&(t.engine==='vozviva'||t.type==='vocal'||t.styleTrack==='vox'||/lead\s*(vocal|voice)|singer/i.test(t.name));
 L.isVocal=isVocal;
 L.key=n=>(n._clip?.id||n.clipId||'')+'|'+(n._ref?.id||n.id||'')+'|'+(n._iteration||0);
 L.pick=function(seed,genre,mode='auto',language='en'){
  if(language==='es-419')return SDAW.latin.pick(seed,genre,hash);
  const pool=library().filter(e=>mode==='alternate'?e.rhyme==='xAxA':mode==='pairs'?Number(e.id.slice(3))<=300:Number(e.id.slice(3))<=600);
  // Theme groups per genre (both collections): energetic, tender and party flavours.
  const tags=genre==='Blues'&&hash(seed||1)%6!==0?['heartbreak','journey','rain','memory','love','night','city','home']:/rock|metal|punk/i.test(genre||'')?['freedom','journey','hope','courage','city']:/ballad|bolero|soul/i.test(genre||'')?['love','heartbreak','peace','memory','rain']:/funk|disco|dance|salsa|merengue|reggaeton/i.test(genre||'')?['dance','love','night','celebration','music']:null;
  const list=tags?pool.filter(x=>tags.includes(x.theme)):pool;
  const hits=list.length?list:pool;
  return hits[(hash(seed||1)+17)%hits.length]||library()[0];
 };
 L.textOf=entry=>Object.entries(entry.sections).map(([name,lines])=>'['+({verse:'Verse 1',verse2:'Verse 2',chorus:'Chorus',bridge:'Bridge',pre:'Pre-Chorus',outro:'Outro'}[name]||name)+']\n'+lines.join('\n')).join('\n\n');
 L.parse=function(text){
  if(typeof text!=='string'||text.length>MAX_TEXT)throw Error('Keep the lyrics below '+MAX_TEXT+' characters.');
  const sections={verse:[]};let current='verse';
  text.replace(/\r/g,'').split('\n').forEach(line=>{
   const heading=line.trim().match(/^\[(.*?)\]$/);
   if(heading){const name=norm(heading[1]);current=/^bar \d+\b/.test(name)?'bar'+name.match(/\d+/)[0]:/chorus|coro/.test(name)?(/pre/.test(name)?'pre':'chorus'):/bridge|puente/.test(name)?'bridge':/outro|coda/.test(name)?'outro':/intro/.test(name)?'intro':/2/.test(name)?'verse2':'verse';sections[current]??=[];}
   else if(line.trim()){if(line.length>180)throw Error('Use shorter lyric lines (up to 180 characters).');sections[current].push(line.trim());}
  });
  if(!Object.values(sections).some(a=>a.length))throw Error('Enter some lyrics first.');
  return sections;
 };
 const VOWELS=new Set(['AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW']);
 let dictionary={...SDAW.alternatePhones},dictPending=null;
 L.ensureWords=async function(text,language='en'){
  if(language==='es-419'){
    const units=SDAW.latin.units(text);
    return {words:units.filter(u=>!u.index).length,phonetic:0,syllables:units.length};
  }
  const words=[...new Set((norm(text).match(wordRe)||[]))].filter(w=>!['verse','chorus','bridge','outro','intro','pre'].includes(w));
  const missing=words.filter(w=>!SDAW.ENGLISH_WORDS?.[w]);
  if(missing.some(w=>!dictionary?.[w])){
   dictPending??=SDAW.vozViva.fetchBankJSON('english-lexicon.json').then(d=>{dictionary=Object.assign({},dictionary||{},d.words);return dictionary;}).catch(e=>{dictPending=null;throw e;});await dictPending;
  }
  const unknown=missing.filter(w=>!dictionary?.[w]);if(unknown.length)throw Error('No English pronunciation for: '+unknown.slice(0,8).join(', ')+'. Check spelling or choose other words.');
  return {words:words.length,phonetic:missing.length};
 };
 // 0.1.65 · Lyric Sheet: read a loaded pronunciation, and add the ones a saved sheet carries.
 L.phones=w=>{const p=dictionary?.[norm(w)];return Array.isArray(p)?p.slice():null;};
 L.learn=pron=>{if(pron&&typeof pron==='object')dictionary=Object.assign({},dictionary||{},pron);};
 function labels(word,count){
  if(count===1)return[word];const groups=[...word.matchAll(/[aeiouy]+/g)];let cuts=[];
  for(let i=1;i<count;i++){let at=groups[i]?Math.max(groups[i-1].index+groups[i-1][0].length,groups[i].index-1):Math.round(word.length*i/count);if(['th','sh','ch','ph','wh','ck'].includes(word.slice(at-1,at+1)))at--;cuts.push(Math.max(1,Math.min(word.length-1,at)));}
  cuts=[0,...cuts,word.length];return cuts.slice(0,-1).map((at,i)=>word.slice(at,cuts[i+1])||'·');
 }
 /** 0.1.66 · A word as it is written in the lyric text: the normalized word with the capital letter of its
  *  first syllable ("I", "I'm", names, line starts). Used where the editor text is rebuilt from notes. */
 L.writtenWord=(word,firstText)=>word&&/^[A-Z]/.test(firstText||'')?word[0].toUpperCase()+word.slice(1):word;
 L.units=function(line,language='en'){
  if(language==='es-419')return SDAW.latin.units(line);
  const result=[];const words=String(line).replace(/[’‘]/g,"'").match(wordRe)||[];
  words.forEach((written,wi)=>{
   const word=norm(written),known=SDAW.ENGLISH_WORDS?.[word];let parts=known?.parts,keys=known?.units;
   if(!known){const phones=dictionary?.[word];if(!phones)throw Error('English pronunciation not loaded for "'+word+'".');const count=phones.filter(p=>VOWELS.has(p.replace(/\d/g,''))).length;parts=labels(word,count);keys=parts.map((_,i)=>word+'#'+i);}
   parts.forEach((text,i)=>result.push({text:(i===0&&/^[A-Z]/.test(written)?text[0].toUpperCase()+text.slice(1):text)+(i<parts.length-1?'-':''),word,key:keys[i],index:i,syllabic:parts.length===1?'single':i===0?'begin':i===parts.length-1?'end':'middle',lineEnd:wi===words.length-1&&i===parts.length-1}));
  });
  return result;
 };
 const alignmentCache=new WeakMap();
 L.decorate=function(track,note){
  if(!track?.lyrics)return note;let cached=alignmentCache.get(track);
  if(cached?.document!==track.lyrics){cached={document:track.lyrics,byKey:new Map((track.lyrics.alignment||[]).map(x=>[x.at,x]))};alignmentCache.set(track,cached);}
  const a=cached.byKey.get(L.key(note));
  if(a){note.lyric=a.text;note.lyricWord=a.word||'';note.lyricKey=a.key||'';note.lyricIndex=a.index||0;note.lyricSyllabic=a.syllabic||'single';note.lyricExtend=!!a.extend;note.lyricLineEnd=!!a.lineEnd;if(a.breakBefore)note.lyricBreakBefore=true;}
  return note;
 };
 function onsets(track){
  const notes=SDAW.store.trackNotes(track).filter(n=>!n.tie&&n.dur>0).sort((a,b)=>a.start-b.start||(a.voice||0)-(b.voice||0)||b.pitch-a.pitch);
  return notes.filter((n,i)=>!i||Math.abs(n.start-notes[i-1].start)>.001);
 }
 function sectionKind(section){return SDAW.autogen?.sectionType(section.name)||'verse';}
 function linesFor(doc,kind,occurrence){
  const s=doc.sections;if(kind==='verse'||kind==='part')return occurrence>0?(s.verse2||s.verse||s.chorus):(s.verse||s.chorus);
  return s[kind]||s.chorus||s.verse||Object.values(s)[0];
 }
 // Use the pronunciation units, so one vowel can be held without repeating the
 // onset or stretching the final consonant. Integer grid units keep words aligned.
 /* English syllable prominence from CMUdict, aligned to the ScoreDAW lexicon.
Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions
are met:

1. Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.
   The contents of this file are deemed to be source code.

2. Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in
   the documentation and/or other materials provided with the
   distribution.

This work was supported in part by funding from the Defense Advanced
Research Projects Agency, the Office of Naval Research and the National
Science Foundation of the United States of America, and by member
companies of the Carnegie Mellon Sphinx Speech Consortium. We acknowledge
the contributions of many volunteers to the expansion and improvement of
this dictionary.

THIS SOFTWARE IS PROVIDED BY CARNEGIE MELLON UNIVERSITY ``AS IS'' AND
ANY EXPRESSED OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO,
THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL CARNEGIE MELLON UNIVERSITY
NOR ITS EMPLOYEES BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
 const prominence={"about":"01","above":"01","across":"01","advance":"01","aflame":"01","after":"10","again":"01","against":"01","alive":"01","alone":"01","along":"01","already":"010","always":"12","among":"01","ancient":"10","anew":"01","another":"010","another's":"010","answer":"10","any":"10","anyone":"102","anything":"102","apart":"01","apples":"10","armor":"10","around":"01","arrive":"01","arrived":"01","arrows":"10","aside":"01","awake":"01","away":"01","beautiful":"100","became":"01","become":"01","before":"01","began":"01","begin":"01","begins":"01","begun":"01","behind":"01","being":"10","belonged":"01","beneath":"01","beside":"01","between":"01","beyond":"01","bigger":"10","blackbird":"10","borrowed":"12","branches":"10","broken":"10","burning":"10","buses":"10","buzzing":"10","calling":"10","candle":"10","cannot":"10","careful":"10","carried":"10","carry":"10","cedar":"10","ceiling":"10","choices":"10","choir":"10","circle":"10","circles":"10","city":"10","clever":"10","closer":"10","cloudless":"10","cloudy":"10","color":"10","colors":"10","comfort":"10","coming":"10","common":"10","compass":"10","complained":"01","corner":"10","couldn't":"10","crooked":"10","crossing":"10","crowded":"10","curtain":"10","dashboard":"12","daylight":"12","deadline":"12","decide":"21","desire":"010","different":"10","distant":"10","drifted":"10","drummer":"10","edges":"10","embrace":"01","empty":"10","endings":"10","enough":"01","erase":"01","escaped":"01","even":"10","evening":"10","every":"10","everybody":"1020","everyone":"102","everything":"102","excuses":"010","explain":"01","faces":"10","factory":"100","fallen":"10","falling":"10","farther":"10","feathers":"10","final":"10","finding":"10","finish":"10","fire":"10","flower":"10","flowers":"10","folded":"10","footsteps":"12","forever":"010","forget":"01","forgets":"01","garden":"10","gentle":"10","gentler":"10","golden":"10","goodbye":"21","greener":"10","guitar":"01","hadn't":"10","hanging":"10","happy":"10","harbor":"10","harmony":"100","heavy":"10","hello":"01","hidden":"10","higher":"10","holding":"10","honest":"10","hour":"10","hours":"10","hurry":"10","inside":"21","instead":"21","into":"10","ire":"10","isn't":"10","itself":"21","journey":"10","kettle":"10","kinder":"10","kindness":"10","kitchen":"10","lantern":"10","laughter":"10","linger":"10","listen":"10","little":"10","living":"10","lonely":"10","longer":"10","longest":"10","making":"10","many":"10","market":"10","maybe":"10","melody":"100","midnight":"12","moment":"10","morning":"10","moving":"10","music":"10","myself":"21","nearly":"10","neon":"10","never":"10","nothing":"10","ocean":"10","offered":"10","only":"10","open":"10","orchard":"10","our":"10","ours":"10","ourselves":"001","outside":"11","painted":"10","paper":"10","patient":"10","patiently":"100","perfect":"01","pictures":"10","pieces":"10","polished":"10","printed":"10","promise":"10","puddles":"10","questions":"10","quiet":"10","quieter":"100","rainy":"10","real":"10","recalled":"01","receives":"01","redraw":"01","refrain":"01","remain":"01","remake":"11","replace":"21","restless":"10","resumed":"01","return":"01","revive":"01","reward":"01","rhythm":"10","richest":"10","rising":"10","river":"10","rivers":"10","running":"10","rushing":"10","rusty":"10","sadness":"10","saturday":"100","seasons":"10","serene":"01","settle":"10","shadow":"12","shadows":"12","shaking":"10","shoreline":"12","shoulders":"10","shouldn't":"10","shyest":"10","silence":"10","silver":"10","simple":"10","singing":"10","skyline":"12","sleepless":"10","sleepy":"10","slower":"10","smaller":"10","smallest":"10","softer":"10","softest":"10","somebody":"120","someone":"12","something":"10","sorry":"10","springtime":"12","station":"10","steady":"10","stories":"10","story":"10","streetlight":"12","suitcase":"12","summer":"10","sunbeams":"12","sunlight":"12","sunrise":"12","sunset":"12","sunshine":"12","survive":"01","table":"10","tender":"10","they're":"10","thousand":"10","ticket":"10","tire":"10","tired":"10","today":"01","together":"010","tomorrow":"012","tonight":"01","toward":"01","towers":"10","travel":"10","treasure":"10","trial":"10","under":"10","unfinished":"010","unfold":"01","untied":"01","until":"01","untold":"01","upon":"01","upstream":"11","urgent":"10","valley":"10","voices":"10","waiting":"10","waking":"10","wander":"10","wanted":"10","wasn't":"10","water":"10","weekday":"12","welcome":"10","wider":"10","willing":"10","window":"10","windows":"10","winter":"10","wire":"10","withdrew":"01","within":"01","without":"01","wooden":"10","worries":"10","wouldn't":"10","yesterday":"102"};
 const lightWords=new Set('a an the and or but of to for from in on at by with as is am are was were be it that my your our his her than'.split(' '));
 // Rock library lines in 4/4. Plan the attacks of the whole line on the band's
 // clock. A short pickup can put the first stressed syllable on a beat. Swing
 // belongs to the audio engine and must not be added again to the written notes.
 const weakRock=new Set("i you he she we they me us them i'm i'll you're it's i've have has had do does can could would will should".split(' '));
 function rockAccent(u){
  const level=Number(u.stress??SDAW.ENGLISH_WORDS?.[u.word]?.stress?.[u.index]??prominence[u.word]?.[u.index]);
  if(u.stress===undefined&&(lightWords.has(u.word)||weakRock.has(u.word)))return 0;
  if(Number.isFinite(level))return level===2?1:level?2:0;
  return u.syllabic==='single'||u.index===0?2:0;
 }
 function rockLine(line,origin,span,kind,number,song){
  const count=line.length, room=Math.floor(origin+span+.001);
  const minSec=line[0]?.stress===undefined ? .125 : .16, step=15/song.tempo;
  const min=Math.ceil(minSec/step-.0001), first=Math.ceil((origin-.001)/2)*2;
  if(!count||first+count*min>room)return;
  const weights=line.map(rockAccent), chorus=kind==='chorus';
  const seed=hash([song.gen.seed,kind,number%2,weights.join('')].join('|'));
  const pace=Math.max(2.15,Math.min(3.35,1.96+song.tempo/138))+(chorus ? .23 : 0);
  const finish=weights.at(-1)?(chorus?7:5)+(seed%3):3;
  const budget=Math.min(room-first-Math.min(2,room-first-count*min),
    Math.max(count*min,(count-1)*pace+finish,Math.min(count*4.4,span*(chorus ? .78 : .66))));
  const sum=weights.slice(0,-1).reduce((s,w)=>s+(w?1.27:.72),0);
  const unit=Math.max(min,(budget-finish)/Math.max(sum,1));
  const tail=weights.findLastIndex(w=>w===2);
  const shift=t=>SDAW.audio?.swingShift?.(t,0)||0;
  let row=new Map();
  for(let t=first;t<=first+2;t+=2)
   row.set(t,{at:t,cost:t===first?0:weights[0]?3:.18});
  for(let i=0;i<count;i++){
   const next=new Map(), w=weights[i], last=i===count-1;
   const ideal=last?finish:i===tail&&tail<count-1?Math.max(unit*1.35,4):unit*(w?1.27:.72);
   for(const prev of row.values()){
    const t=prev.at, beat=t%4===0;
    const accent=beat?(w?0:.38):w===2?(i===tail?3.9:1.55):w ? .52 : 0;
    const max=Math.min(last?12:8,room-t-(count-1-i)*min);
    for(let d=min;d<=max;d++){
     const end=t+d;
     if(!last&&(d+shift(end)-shift(t))*step<minSec-.0001)continue;
     // Eighths carry the groove. Sixteenths are for short unstressed syllables
     // at slower tempos and dense lyrics, not a phase shift of the entire line.
     const subdivision=last?0:end%2?(weights[i+1]?3.5:1.5):0;
     const duration=(last ? .13 : .32)*(d-ideal)**2+(w&&d===1?2:0);
     const breath=last ? .18*(end-first-budget)**2+(end>room-1?1.1:0):0;
     const cost=prev.cost+accent+subdivision+duration+breath;
     if(!next.has(end)||next.get(end).cost>cost)next.set(end,{at:end,cost,prev});
    }
   }
   if(!next.size)return;
   row=next;
  }
  const points=[];
  for(let x=Array.from(row.values()).reduce((a,b)=>a.cost<=b.cost?a:b);x;x=x.prev)
    points.push(x.at-origin);
  return points.reverse();
 }
 function phraseRhythm(line,span,kind,number,song,generated,callPlan,reprise=false){
  const grid=6, size=Math.floor(span*grid+1e-6), spanish=line[0]?.stress!==undefined;
  if (spanish && generated && SDAW.bolero.enabled(song.gen?.opts) && !callPlan) { const points=SDAW.bolero.rhythm(line,span,kind,number,song); if(points)return points; }
  const basic=Math.ceil(.125*song.tempo/15*grid-1e-6);
  const min=spanish&&!callPlan?Math.max(basic,Math.min(Math.floor(size/line.length),Math.ceil(.19*song.tempo/15*grid-1e-6))):basic;
  if(min*line.length>size)throw Error('Too many syllables for this tempo. Shorten the lines or lower the tempo.');
  const seed=(Number(song.gen?.seed)||0)+number*5+line.length;
  const breath=Math.min(size-min*line.length,Math.round(Math.min(span*.13,[1.5,2,2.5,3][Math.abs(seed)%4])*grid));
  // Duration budget in six subdivisions per tick. Leave space for the band,
  // rather than stretching a short sentence across its whole slot.
  let space=size-breath, pickup=0;
  const genre=song.gen?.opts?.genre||song.style||'', family=SDAW.expression18?.family(genre);
  const sing=generated&&family!=='Classic';
  const vibe=genre+' '+(song.gen?.opts?.songType||'');
  const lyrical=/bolero|ballad|slow|bossa|balada/i.test(vibe);
  const shuffle=!lyrical&&(family==='Blues_Jazz'||/boogie|shuffle/i.test(vibe));
  const fastBlues=genre==='Blues'&&song.tempo>=130;
  const pace=fastBlues?1.88:lyrical?3.95:shuffle?(song.tempo<90?2.95:2.35):
   ({Soul_Funk:1.86,Rap_Hip_Hop:1.7,Hard_Heavy:2.1,Progressive:2.22,Bossa_Salsa:2.3,Reggae:2.48,Country_Folk:2.64,Flamenco:2.47})[family]||(/rock|punk|boogie/i.test(vibe)?2.13:2.57);
  const motif=hash([seed,kind,genre,line[0].word].join('|'));
  // Plan short releases, open vowels and delayed resolutions before quantization.
  // Blues still uses the allotted call window. The climax pass owns the long hold.
  const finish=hash([song.gen?.seed,kind,number,line.at(-1).word].join('|'))%6;
  const release=lyrical?[.86,1.14,.73,1.33,.98,1.18]:shuffle?[.6,1.1,.8,1.29,.72,1.06]:[.64,1.09,.75,1.35,.87,1.16];
  const stretch=release[finish];
  if(sing){
   const accent=kind==='chorus'?1.16:kind==='pre'?.91:1;
   const avg=pace*accent*(.93+(motif%5)*.04)*Math.max(.86,Math.min(1.16,Math.sqrt(song.tempo/114)));
   const target=(line.length-1)*avg+Math.max(avg,(lyrical?6:kind==='chorus'?5:2.7+(motif%3))*stretch);
   space=Math.min(space,Math.max(min*line.length,Math.round(target*2)*3));
   // Leave roughly two to four beats for a breath or a guitar answer.
   if(reprise&&span===48)
     space=Math.max(space,Math.round(size*(.68+(motif%4)*.04)));
   const offsets=shuffle?[0,0,4/3,8/3,4]:family==='Soul_Funk'?[0,1,2,3,6]:[0,0,1,2,4];
   pickup=Math.min(size-space-breath,Math.round(grid*offsets[(motif>>>5)%offsets.length]));
  }
  if(callPlan){
   space=Math.max(min*line.length,Math.round(callPlan.space*grid));
   pickup=Math.round(callPlan.pickup*grid);
  }
  const g=song.gen?.opts,profile=g&&!SDAW.STYLES[g.genre]?.classical&&SDAW.phrasePalette?.get(g,SDAW.expression18.family(g.genre))?.voice;
  const sustain=profile?.files>=12?Math.max(.94,Math.min(1.15,1+(profile.long-.25)*.4)):1;
  const weights=line.map((u,i)=>{
   const end=u.syllabic==='end'||u.syllabic==='single', light=spanish?u.stress===0&&u.syllabic==='single':lightWords.has(u.word);
   const vowel=/(?:ee|ea|ai|ay|ow|oa|oo|igh|ou|[aeiou]r|[aeiou][^aeiou]e$)/i.test(u.text);
   const stress=u.stress??SDAW.ENGLISH_WORDS?.[u.word]?.stress?.[u.index]??Number(prominence[u.word]?.[u.index]);
   if(sing){
    const pulse=[[1,.72,1.18,.91],[.83,1.21,.76,1.09],[1.12,.98,.72,1.22]][motif%3][i%4];
    const weak=light||stress===0;
    if(u.lineEnd)return sustain*(weak?1.05:stretch*(kind==='chorus'?2.38:1.42+(motif%4)*.24))*(vowel?1.08:1);
    return (weak?.58:stress===1?1.28:vowel?1.15:.95)*pulse;
   }
   const strong=stress===1||(!light&&(vowel||u.syllabic==='begin'));
   const length=light?.55:strong?1.35:end?1.06:.69;
   const pulse=[1.12,.84,1.24,.96,.82,1.08][Math.abs(seed+i)%6];
   if(u.lineEnd)return sustain*(kind==='chorus'?2.95:kind==='bridge'?2.6:2.15)*(vowel?1.17:1);
   return length*pulse*(end&&u.syllabic!=='single'&&vowel?1.18:1);
  });
  if(callPlan?.pulse)return SDAW.bluesSong.rhythm(weights,min,space,pickup,callPlan);
  // Favour ordinary and dotted values. Recalculate the remaining budget after
  // each onset, reserving the minimum singing time for every following syllable.
  const points=[0], values=(sing&&shuffle?[4/3,2,8/3,4,16/3,6,8]:[1,1.5,2,3,4,6,8,12,16]).map(x=>x*grid);
  let left=space,sum=weights.reduce((a,b)=>a+b,0);
  weights.forEach((w,i)=>{
   const rest=weights.length-i-1, max=left-rest*min, ideal=left*w/sum;
   const candidates=values.filter(v=>v>=min&&v<=max);
   const cost=v=>Math.abs(v-ideal)+(v===points.at(-1)-points.at(-2)?2:0);
   const length=!rest?left:candidates.length?candidates.reduce((a,b)=>cost(b)<cost(a)?b:a):min;
   left-=length;sum-=w;points.push(space-left);
  });
  return points.map(n=>(pickup+n)/grid);
 }
 function arrangeText(track,doc,fit,sections,generated=false){
  const store=SDAW.store,song=store.song,B=SDAW.barTicks(),original=onsets(track);
  if(!original.length)throw Error('Write or generate a vocal melody first, then apply lyrics.');
  if(fit&&track.clips.some(c=>c.kind==='audio'))throw Error('Fit melody works on note clips only. This track also contains audio.');
  const secs=sections||(song.sections?.length?song.sections:[{id:'whole',name:'Verse',start:0,length:song.bars}]);
  const plan=[];let verse=0,total=0;
  secs.forEach(section=>{
   const begin=section.start*B,end=(section.start+section.length)*B,notes=original.filter(n=>n.start>=begin-.001&&n.start<end-.001);
   if(!notes.length)return;
   const kind=sectionKind(section),specific=Object.keys(doc.sections).some(k=>/^bar\d+$/.test(k));
   if(!specific&&kind==='solo')return;
   let available=specific?(doc.sections['bar'+(section.start+1)]||[]):linesFor(doc,kind,/verse|part/.test(kind)?verse++:0)||[];
   if(generated&&song.gen?.bluesBand&&track.styleTrack==='vox'){
     if(doc.libraryId?.startsWith('en-')&&library().some(x=>x.id===doc.libraryId && ['mixed','xAxA'].includes(x.rhyme) && x.sections.verse?.join(' ')===doc.sections.verse?.join(' '))&&section.length===12&&available.length===4){
       // Three calls in twelve bars. Retain both rhyming lines and their resolution.
       available=[available[0],available[1],available[3]];
     }else available=SDAW.bluesSong.lyricLines(song,section,doc,available);
   }
   const limit=fit&&song.gen?.opts?.genre==="Blues"&&section.length===12?3:section.length>=8?4:section.length>=4?2:1;
   let delivery=fit&&generated&&!specific&&SDAW.cantoEs?.choose(doc,song,track,section,kind,available,verse);
   // Boston's long verses need a second vocal gesture in the last four bars.
   // Keep the printed lyric intact. The reprise uses the melody of its own bars.
   if(!delivery&&fit&&generated&&!specific&&track.styleTrack==='vox'&&kind==='verse'&&
      song.gen?.opts?.genre==='Boston'&&section.length===16&&doc.language==='en'&&doc.libraryId&&
      !song.gen.opts.lyricSheet&&!song.gen.opts.ref&&!song.gen.opts.director?.enabled&&available.length===4){
     const lines=available.concat(available.slice(-2));
     const spans=[3,3,3,3,2,2];
     const windows=spans.map((bars,i)=>({start:[0,3,6,9,12,14][i]*B,span:bars*B,reprise:true}));
     if(lines.every((l,i)=>L.units(l,doc.language).length*Math.ceil(.125*song.tempo/15*6)<=windows[i].span*6))
       delivery={lines,windows};
   }
   const chosen=delivery?.lines||(specific?available:available.slice(0,Math.min(limit,available.length)));
   if(!chosen.length)return;
   const units=chosen.map(line=>L.units(line,doc.language));total+=units.reduce((sum,u)=>sum+u.length,0);
   if(!fit&&notes.length<units.flat().length)throw Error(section.name+' has '+notes.length+' note onsets but the text needs '+units.flat().length+'. Enable "Fit vocal melody to words" or shorten the text.');
   plan.push({section,begin,end,notes,units,windows:delivery?.windows});
  });
  if(total>MAX_SYLLABLES)throw Error('Use fewer lyric syllables for this song.');
  if(!plan.length)throw Error('No sung section with notes was found.');
  return {plan,total};
 }
 L.apply=function(track,document,options={}){
  if(SDAW.liveRecording?.busy()||SDAW.store.rendering)throw Error('Finish recording or exporting first.');
  if(!track||track.type==='drums'||track.type==='audio')throw Error('Select a melodic vocal track.');
  const doc={version:1,language:'en',enabled:true,show:true,...document};doc.sections=doc.sections||L.parse(doc.text||'');doc.text=doc.text||L.textOf(doc);
  doc.language=SDAW.latin?.norm(doc.language)||'en';
  if(doc.language==='en'&&doc.pronunciations)dictionary=Object.assign({},dictionary||{},doc.pronunciations);
  doc.pronunciations=doc.language==='es-419'?{}:Object.fromEntries([...new Set(norm(Object.values(doc.sections).flat().join(' ')).match(wordRe)||[])].filter(w=>!SDAW.ENGLISH_WORDS?.[w]&&dictionary?.[w]).map(w=>[w,dictionary[w]]));
  const {plan,total}=arrangeText(track,doc,!!options.fit,options.sections,!!options.raw),s=SDAW.store;
  const perform=()=>{
   SDAW.latin?.assign(track,doc.language,s.song,!options.raw);
   const opts=s.song.gen?.opts;
   const rock=options.fit&&options.raw&&track.styleTrack==='vox'&&doc.libraryId&&opts&&
     SDAW.songgen.rockStyle(opts.genre)&&!opts.ref&&!opts.director?.enabled&&!opts.lyricSheet&&
     !s.song.gen.bluesBand&&!s.song.gen.jazz&&SDAW.barTicks(s.song)===16;
   const alignment=[];
   const turns=new Set(track.clips.filter(c=>c.vocalAside).map(c=>c.id));
   const previousAlignment=(track.lyrics?.alignment||[]).filter(x=>options.sections||turns.has(x.at.split('|')[0]));
   if(options.fit){
    const oldClips=track.clips.slice(),nextClips=[];
    plan.forEach(({section,begin,end,notes,units,windows})=>{
     const p=SDAW.makePattern('notes','Vocal · '+section.name,end-begin,track.color);const clip={id:SDAW.uid('clp'),kind:'pattern',patternId:p.id,start:begin,len:p.length};
     units.forEach((line,li)=>{
      const lineStart=windows?.[li]?.start??(end-begin)*li/units.length,span=windows?.[li]?.span??(end-begin)/units.length;
      // Keep the latter part of each four-bar line for the instrumental answer.
      const call=options.raw&&s.song.gen?.opts?.genre==='Blues'&&span===64;
      const windowTicks=call?Math.min(span,Math.max([32,36,40][(li+Math.abs(s.song.gen.seed||0))%3],line.length*Math.ceil(.125*s.song.tempo/15*6)/6+4)):span;
      const callPlan=call && track.styleTrack==='vox' && SDAW.bluesPhrasing.call(s.song,section,li,line);
      const clock=rock&&rockLine(line,begin+lineStart,span,sectionKind(section),li,s.song);
      const rhythm=clock||phraseRhythm(line,callPlan?span:windowTicks,sectionKind(section),li,s.song,options.raw&&track.styleTrack==="vox",callPlan,windows?.[li]?.reprise);
      line.forEach((u,i)=>{
       const pause=callPlan && i>=callPlan.split ? callPlan.pause : 0;
       const start=lineStart+rhythm[i]+pause,next=lineStart+rhythm[i+1]+pause;
       const template=notes.reduce((best,n)=>Math.abs(n.start-(begin+start))<Math.abs(best.start-(begin+start))?n:best,notes[0]);
       const voice=SDAW.CONFIG_VV?.voices.find(v=>v.id===track.params?.vv?.voice),range=SDAW.rockVoices?.current(track)?.range||voice?.range||[48,78];let pitch=template.pitch;
       while(pitch<range[0]&&pitch+12<=range[1])pitch+=12;while(pitch>range[1]&&pitch-12>=range[0])pitch-=12;pitch=Math.max(range[0],Math.min(range[1],pitch));
       // Match the score/MusicXML timing grid so an onset never rounds into a different bar.
       const quantizedStart=Math.round(start*6)/6,quantizedEnd=Math.round(next*6)/6;
       const n={id:SDAW.uid('n'),start:quantizedStart,dur:Math.max(1/6,quantizedEnd-quantizedStart),pitch,vel:template.vel||96,voice:0,tech:{}};
       // Separate the attack accent from note length. A weak syllable at the end
       // of a word can ring briefly without becoming the word's main stress.
       if(options.raw && track.styleTrack==='vox'){
         const accent=u.stress!==undefined?String(u.stress):prominence[u.word]?.[u.index];
         if(call){
           const arc=li===0?-5:li===1?1:7;
           n.vel+=arc+Math.round(5*Math.sin(Math.PI*i/line.length))+(u.lineEnd?2:0);
         }
         const trim=clock?[-8,2,7][rockAccent(u)]:u.stress===undefined&&lightWords.has(u.word)?-8:accent==='0'?-9:accent==='1'?7:accent==='2'?2:0;
         n.vel=Math.min(123,Math.max(35,n.vel+trim));
       }
       p.notes.push(n);alignment.push({...u,...(clock?{rockPulse:true}:{}),at:clip.id+'|'+n.id+'|0'});
      });
     });
     s.song.patterns.push(p);nextClips.push(clip);
    });
    // Clips outside the sung sections remain exactly as they were.
    let preserved=oldClips;
    plan.forEach(({begin,end})=>{preserved=preserved.flatMap(c=>{
      const finish=c.start+c.len;if(c.start>=end||finish<=begin)return[c];const keep=[];
      if(c.start<begin)keep.push({...c,len:begin-c.start});
      if(finish>end)keep.push({...c,id:SDAW.uid('clp'),start:end,len:finish-end,offsetTicks:(c.offsetTicks||0)+end-c.start});
      return keep;
    });});
    track.clips=preserved.concat(nextClips).sort((a,b)=>a.start-b.start);
   }else{
    plan.forEach(({notes,units})=>{
     const flat=units.flat();let previous=null;
     const starts=notes.map((n,i)=>n.lyric&&!n.lyricExtend?i:-1).filter(i=>i>=0);
     const retain=starts.length===flat.length&&Object.keys(doc.sections).some(k=>/^bar[0-9]+$/.test(k));
     const targets=new Map(flat.map((u,i)=>[retain?starts[i]:Math.floor(i*notes.length/flat.length),u]));
     notes.forEach((n,i)=>{const unit=targets.get(i);if(unit){previous=unit;alignment.push({...unit,at:L.key(n)});}else if(previous)alignment.push({at:L.key(n),text:'',extend:true,word:previous.word});});
    });
   }
   const keepIds=new Set(track.clips.map(c=>c.id));
   const replacementKeys=new Set(alignment.map(a=>a.at));
   const unchanged=previousAlignment.filter(a=>keepIds.has(a.at.split('|')[0])&&!replacementKeys.has(a.at));
   track.lyrics={...doc,alignment:unchanged.concat(alignment)};
   if(!options.raw&&track.styleTrack==='vox'&&s.song.gen){
     s.song.gen.lyrics={id:doc.libraryId||'custom',title:doc.title,language:doc.language,category:doc.category};
     if(s.song.gen.opts&&doc.libraryId){s.song.gen.opts.lyricsId=doc.libraryId;delete s.song.gen.opts.lyricSheet;}
   }
  };
  // Validate the full fitted result on a temporary song before one undoable mutation.
  if(options.fit){
   const originalSong=s.song,clone=SDAW.deepCopy(originalSong);s.song=clone;
   try{const originalTrack=track;track=clone.tracks.find(t=>t.id===originalTrack.id);perform();const replacement=track;track=originalTrack;s.song=originalSong;
    const apply=()=>{originalSong.patterns=clone.patterns;track.clips=replacement.clips;SDAW.latin?.assign(track,doc.language,originalSong,!options.raw);track.lyrics=replacement.lyrics;
      if(!options.raw&&track.styleTrack==='vox'&&originalSong.gen&&clone.gen){originalSong.gen.lyrics=clone.gen.lyrics;originalSong.gen.opts=clone.gen.opts;}};
    if(options.raw)apply();else s.mutate('Fit vocal melody and lyrics',apply);
   }finally{s.song=originalSong;}
  }else if(options.raw)perform();else s.mutate('Apply vocal lyrics',perform);
  return{syllables:total,sections:plan.length};
 };
 L.generated=function(song,opts){
  if(opts.lyricsId==='off')return;
  const track=song.tracks.find(t=>t.styleTrack==='vox');if(!track)return;
  // 0.1.65 · Your own words (Lyric Sheet): one block per sung section, then the sheet's own clean-up.
  if(opts.lyricSheet&&SDAW.lyricSheet){
   SDAW.lyricSheet.ensureTemplate(song,track,opts);
   L.apply(track,SDAW.lyricSheet.document(song,opts),{fit:true,raw:true,sections:SDAW.lyricSheet.sections(song,opts)});
   SDAW.lyricSheet.afterLyrics(song,track,opts);
   if(SDAW.vocalArc)SDAW.vocalArc.apply(song,track,opts.vocalArc||'natural');
   return;
  }
  const language=SDAW.latin?.language(opts)||'en';
  const entry=SDAW.latin?.byId(opts.lyricsId)||library().find(e=>e.id===opts.lyricsId)||L.pick(opts.seed,opts.genre,opts.lyricsId,language);if(!entry)return;
  L.apply(track,SDAW.latin?.doc(SDAW.cantoEs?.entry(entry,opts)||entry)||{libraryId:entry.id,title:entry.title,sections:SDAW.deepCopy(entry.sections),text:L.textOf(entry)},{fit:true,raw:true});
  song.gen.lyrics={id:entry.id,title:entry.title,language,category:SDAW.latin?.info(entry.id)?.category};
  if(SDAW.vocalArc)SDAW.vocalArc.apply(song,track,opts.vocalArc||'natural');
 };
 L.capture=function(track){
  if(track?.engine!=='vozviva'||!track.lyrics)return null;
  return new Map(SDAW.store.trackNotes(track).filter(n=>n.lyric||n.lyricExtend).map(n=>[n.start.toFixed(5)+'|'+n.id,{text:n.lyric||'',word:n.lyricWord,key:n.lyricKey,index:n.lyricIndex,syllabic:n.lyricSyllabic,extend:n.lyricExtend,lineEnd:n.lyricLineEnd,...(n.lyricBreakBefore?{breakBefore:true}:{})}]));
 };
 L.regenerated=function(track,opts={},sections){
  if(!track||track.engine!=='vozviva'||!SDAW.store.trackNotes(track).length||opts.lyricsId==='off')return;
  const language=SDAW.latin?.byId(opts.lyricsId)?.language||opts.lyricLanguage||(SDAW.latin?.track(track)?'es-419':'en');
  const changed=track.lyrics&&(track.lyrics.language||'en')!==language;
  if(changed&&sections){
    const bars=SDAW.barTicks(),outside=SDAW.store.trackNotes(track).some(n=>n.lyric&&!sections.some(s=>n.start>=s.start*bars-.001&&n.start<(s.start+s.length)*bars-.001));
    if(outside)throw Error('Change the language for the whole vocal track first. A partial edit keeps the language of the other bars.');
  }
  const entry=SDAW.latin?.byId(opts.lyricsId)||(!track.lyrics||changed||['alternate','pairs'].includes(opts.lyricsId)?L.pick(opts.seed,SDAW.store.song.style,opts.lyricsId,language):null);
  const doc=entry?SDAW.latin.doc(entry):track.lyrics;
  if(doc){
   if(changed||!track.lyrics)SDAW.latin?.assign(track,language,SDAW.store.song,true);
   L.apply(track,doc,{fit:true,raw:true,sections});
   if(entry&&track.styleTrack==='vox'&&SDAW.store.song.gen){
     const g=SDAW.store.song.gen;g.lyrics={id:entry.id,title:entry.title,language,category:doc.category};
     if(g.opts){g.opts.lyricsId=entry.id;delete g.opts.lyricSheet;}
   }
   if(!track.vocalArc&&SDAW.rockVoices?.current(track))track.vocalArc={version:1,mode:'natural',peak:null};
   if(SDAW.vocalArc&&track.vocalArc?.mode&&track.vocalArc.mode!=='off')SDAW.vocalArc.apply(SDAW.store.song,track,track.vocalArc.mode,{sections});
   SDAW.melodyFlow?.vocal(SDAW.store.song,track,sections);
   if(opts.lyricBefore&&sections){
    const B=SDAW.barTicks(),outside=SDAW.store.trackNotes(track).filter(n=>!sections.some(sec=>n.start>=sec.start*B-.001&&n.start<(sec.start+sec.length)*B-.001));
    const restored=outside.map(n=>{const a=opts.lyricBefore.get(n.start.toFixed(5)+'|'+n.id);return a?{...a,at:L.key(n)}:null;}).filter(Boolean),keys=new Set(restored.map(a=>a.at));
    track.lyrics={...track.lyrics,alignment:track.lyrics.alignment.filter(a=>!keys.has(a.at)).concat(restored)};
   }
  }
 };
 L.exportLyric=function(note){
  if(note.lyricExtend)return '<lyric number="1"><extend/></lyric>';
  if(!note.lyric)return '';
  const text=String(note.lyric).replace(/-$/,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  return '<lyric number="1"><syllabic>'+(note.lyricSyllabic||'single')+'</syllabic><text>'+text+'</text></lyric>';
 };
 function toggle(track,key,label){SDAW.store.mutate(label,()=>{track.lyrics={...track.lyrics,[key]:!track.lyrics[key]};});}
 L.inspectorRows=function(track){return[
  el('div',{class:'insp-row'},[el('span',{},SDAW.latin?.track(track)?'Letra · ES':'Lyrics · EN'),el('button',{class:'btn small',onclick:()=>L.open(track.id),'data-help':'Choose English or Spanish lyrics or edit your own text, then align it with the vocal melody.'},track.lyrics?'Edit lyrics…':'Add lyrics…')]),
  track.lyrics?el('div',{class:'insp-row'},[el('button',{class:'chip-btn'+(track.lyrics.enabled?' on':''),onclick:()=>toggle(track,'enabled','Toggle sung lyrics')},track.lyrics.enabled?'● Sing lyrics':'○ Vowels only'),el('button',{class:'chip-btn'+(track.lyrics.show?' on':''),onclick:()=>toggle(track,'show','Toggle score lyrics')},track.lyrics.show?'Lyrics shown':'Lyrics hidden')]):null
 ].filter(Boolean);};
 L.open=function(trackId){
  const s=SDAW.store,track=s.track(trackId||s.sel.trackId);if(!track||track.type==='drums'||track.type==='audio')return SDAW.toast('Select a vocal or melodic instrument track first.');
  let bank='all',lang=SDAW.latin.track(track)?'es-419':'en';
  const pool=()=>SDAW.latin.bank(lang);
  const chooseLanguage=SDAW.latin.select(lang,'Track lyric language',v=>setLanguage(v));
  function setLanguage(value){
    lang=chooseLanguage.value=value;group.hidden=lang==='es-419';
    bank=group.value='all';search=filter.value='';textarea.lang=lang;fill();
    message.textContent=lang==='es-419'?'Español latino · Se conserva tu texto. Escribe las cifras con palabras.':'English · Your text has been kept.';
  }
  const group=el('select',{'aria-label':'Rhyme pattern',onchange:e=>{bank=e.target.value;fill();}},[
    el('option',{value:'all'},'All English lyrics · 603'),
    el('option',{value:'alternate'},'Collection 2 · Lines 2 & 4 · 300'),
    el('option',{value:'pairs'},'Collection 1 · Mixed rhymes · 300')
  ]);
  const initial=track.lyrics?.libraryId||L.pick(s.song.gen?.seed||s.song.title,s.song.style,'auto',lang)?.id;let selected=initial,search='';
  const entry=pool().find(e=>e.id===selected);const body=el('div');const back=el('div',{class:'modal-back'},[el('div',{class:'modal live-recording-modal lyrics-modal',role:'dialog','aria-modal':'true','aria-label':'Vocal Lyrics'},[el('button',{class:'close','aria-label':'Close lyrics',onclick:()=>back.remove()},'×'),el('h2',{},'Lyrics · '+track.name),body])]);
  const filter=el('input',{type:'search',placeholder:'Find a title or theme…','aria-label':'Search lyric library',oninput:e=>{search=norm(e.target.value);fill();}}),select=el('select',{'aria-label':'Track lyric library','data-order':'keep',onchange:e=>{selected=e.target.value;}});
  function fill(){select.replaceChildren(...pool().filter(e=>(bank==='all'||(bank==='alternate'?e.rhyme==='xAxA':Number(e.id.slice(3))<=300))&&(e.title+' '+SDAW.latin.theme(e)).toLowerCase().includes(search)).sort((a,b)=>a.title.localeCompare(b.title,lang)).map(e=>el('option',{value:e.id,selected:e.id===selected?true:null},e.title+' · '+SDAW.latin.theme(e))));if(select.options.length&&!select.value)select.selectedIndex=0;selected=select.value;}
  group.hidden=lang==='es-419';fill();
  const textarea=el('textarea',{'aria-label':'Lyrics text',lang,rows:15,maxlength:MAX_TEXT,spellcheck:'true'});textarea.value=track.lyrics?.text||(entry?L.textOf(entry):'');
  const fit=el('input',{type:'checkbox',checked:track.lyrics?null:true});
  const message=el('p',{class:'live-recording-note',role:'status','aria-live':'polite'},track.lyrics?.noteEdits?'Individual words have been edited on the score. Applying this full text replaces those note edits.':'Choose a singing language or browse the catalog. Use section headings such as [Verse 1], [Chorus], [Verse 2] and [Bridge].');
  body.append(el('p',{class:'live-recording-note'},track.lyrics?.text?.startsWith('[Bar ')?'Editing this singer only. Keep the bar headings to give each verse and chorus its own words.':'Place words beneath the melody and let the selected singer sing them. Repeated choruses keep the same lyrics.'),el('label',{},['Singing language',chooseLanguage]),SDAW.lyricCatalog.button(id=>{setLanguage(SDAW.latin.fromId(id));selected=id;fill();textarea.value=L.textOf(pool().find(x=>x.id===id));message.textContent='Loaded lyrics. Apply when ready.'}),group,filter,select,el('button',{class:'btn',onclick:()=>{const e=pool().find(x=>x.id===selected);if(e){textarea.value=L.textOf(e);message.textContent='Loaded “'+e.title+'”. Apply when ready.';}}},'Load selected lyric'),textarea,
   el('label',{class:'ag-check-opt'},[fit,' Fit vocal melody to words']),el('p',{class:'live-recording-note'},'Fit changes only this vocal track: it keeps the melodic contour and adds syllable note onsets. Leave it off to keep every existing note. Changes can be undone.'),message);
  const apply=el('button',{class:'btn primary',onclick:async()=>{
   apply.disabled=true;message.textContent=lang==='es-419'?'Revisando la pronunciación…':'Checking English pronunciation…';
   try{const sections=L.parse(textarea.value),checked=await L.ensureWords(Object.values(sections).flat().join(' '),lang);const chosen=pool().find(e=>e.id===selected);const same=chosen&&textarea.value.trim()===L.textOf(chosen).trim();const result=L.apply(track,{language:lang,category:same?SDAW.latin.info(selected)?.category:undefined,libraryId:same?selected:null,title:same?chosen.title:'Custom lyrics',text:textarea.value,sections},{fit:fit.checked});
    SDAW.toast('Lyrics applied: '+result.syllables+' syllables · '+result.sections+' sections'+(checked.phonetic?' · '+checked.phonetic+' words use phonetic English.':''));back.remove();SDAW.app.showView('score');
   }catch(e){message.textContent=e.message;message.classList.add('lyrics-error');}finally{apply.disabled=false;}
  }},'Apply lyrics to track');
  body.append(apply,el('button',{class:'btn',onclick:()=>back.remove()},'Cancel'),el('a',{class:'btn',href:'docs/Vocal-Lyrics.html',target:'_blank',rel:'noopener'},'Visual guide / Guía'));
  if(track.lyrics)body.append(el('button',{class:'btn',onclick:()=>{s.mutate('Remove lyrics',()=>{delete track.lyrics;});back.remove();}},'Remove lyrics (keep notes)'));
  body.append(el('p',{class:'live-recording-note'},'New lyrics rhyme on lines 2 and 4. English pronunciation uses the singer’s dictionary. Unusual spellings may need correction.'));
  document.body.append(back);
 };
 L.editNote=function(track,note){
  if(!track.lyrics)return L.open(track.id);const s=SDAW.store,back=el('div',{class:'modal-back'}),input=el('input',{'aria-label':'Word for selected note',value:note.lyricWord||note.lyric||'',maxlength:48}),error=el('p',{role:'status'});
  const modal=el('div',{class:'modal live-recording-modal'},[el('button',{class:'close',onclick:()=>back.remove()},'×'),el('h2',{},'Word on this note'),input,el('p',{},'A word with several syllables uses the following note onsets. “_” extends the previous syllable; blank removes this word.'),error,el('button',{class:'btn primary',onclick:async()=>{
   try{const text=input.value.trim();if(text&&text!=='_')await L.ensureWords(text,track.lyrics.language);const notes=onsets(track),at=notes.findIndex(n=>L.key(n)===L.key(note));const units=text==='_'?[{text:'',extend:true}]:text?L.units(text,track.lyrics.language):[{text:''}];if(at<0||at+units.length>notes.length)throw Error('Not enough following notes for this word.');
    s.mutate('Edit lyric word',()=>{const byKey=new Map(track.lyrics.alignment.map(a=>[a.at,a]));units.forEach((u,i)=>byKey.set(L.key(notes[at+i]),{...u,at:L.key(notes[at+i])}));track.lyrics={...track.lyrics,alignment:[...byKey.values()],libraryId:null,noteEdits:true};});back.remove();
   }catch(e){error.textContent=e.message;}
  }},'Apply word')]);back.append(modal);document.body.append(back);input.focus();
 };
 const tools0=SDAW.notation.tools;
 if(tools0)SDAW.notation.tools=function(box){tools0.apply(this,arguments);const track=SDAW.store.selTrack();if(isVocal(track)||track?.lyrics)box.append(el('button',{class:'btn small',id:'btnVocalLyrics',onclick:()=>L.open(),'data-help':'Add or edit English or Spanish lyrics under the score.'},'♪ Lyrics'));};
})(window.SDAW);
