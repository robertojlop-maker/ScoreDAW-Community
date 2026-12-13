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
 L.pick=function(seed,genre){
  // Theme groups per genre (300 songs, 20 themes): energetic, tender and party flavours.
  const tags=/rock|metal|punk/i.test(genre||'')?['freedom','journey','hope','courage','city']:/ballad|bolero|soul/i.test(genre||'')?['love','heartbreak','peace','memory','rain']:/funk|disco|dance|salsa|merengue|reggaeton/i.test(genre||'')?['dance','love','night','celebration','music']:null;
  const list=tags?library().filter(x=>tags.includes(x.theme)):library();return list[(hash(seed||1)+17)%list.length]||library()[0];
 };
 L.textOf=entry=>Object.entries(entry.sections).map(([name,lines])=>'['+({verse:'Verse 1',verse2:'Verse 2',chorus:'Chorus',bridge:'Bridge',pre:'Pre-Chorus',outro:'Outro'}[name]||name)+']\n'+lines.join('\n')).join('\n\n');
 L.parse=function(text){
  if(typeof text!=='string'||text.length>MAX_TEXT)throw Error('Keep the lyrics below '+MAX_TEXT+' characters.');
  const sections={verse:[]};let current='verse';
  text.replace(/\r/g,'').split('\n').forEach(line=>{
   const heading=line.trim().match(/^\[(.*?)\]$/);
   if(heading){const name=norm(heading[1]);current=/chorus|coro/.test(name)?(/pre/.test(name)?'pre':'chorus'):/bridge|puente/.test(name)?'bridge':/outro|coda/.test(name)?'outro':/intro/.test(name)?'intro':/2/.test(name)?'verse2':'verse';sections[current]??=[];}
   else if(line.trim()){if(line.length>180)throw Error('Use shorter lyric lines (up to 180 characters).');sections[current].push(line.trim());}
  });
  if(!Object.values(sections).some(a=>a.length))throw Error('Enter some English lyrics first.');
  return sections;
 };
 const VOWELS=new Set(['AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW']);
 let dictionary=null,dictPending=null;
 L.ensureWords=async function(text){
  const words=[...new Set((norm(text).match(wordRe)||[]))].filter(w=>!['verse','chorus','bridge','outro','intro','pre'].includes(w));
  const missing=words.filter(w=>!SDAW.ENGLISH_WORDS?.[w]);
  if(missing.some(w=>!dictionary?.[w])){
   dictPending??=SDAW.vozViva.fetchBankJSON('english-lexicon.json').then(d=>{dictionary=Object.assign({},dictionary||{},d.words);return dictionary;}).catch(e=>{dictPending=null;throw e;});await dictPending;
  }
  const unknown=missing.filter(w=>!dictionary?.[w]);if(unknown.length)throw Error('No English pronunciation for: '+unknown.slice(0,8).join(', ')+'. Check spelling or choose other words.');
  return {words:words.length,phonetic:missing.length};
 };
 function labels(word,count){
  if(count===1)return[word];const groups=[...word.matchAll(/[aeiouy]+/g)];let cuts=[];
  for(let i=1;i<count;i++){let at=groups[i]?Math.max(groups[i-1].index+groups[i-1][0].length,groups[i].index-1):Math.round(word.length*i/count);if(['th','sh','ch','ph','wh','ck'].includes(word.slice(at-1,at+1)))at--;cuts.push(Math.max(1,Math.min(word.length-1,at)));}
  cuts=[0,...cuts,word.length];return cuts.slice(0,-1).map((at,i)=>word.slice(at,cuts[i+1])||'·');
 }
 L.units=function(line){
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
  if(a){note.lyric=a.text;note.lyricWord=a.word||'';note.lyricKey=a.key||'';note.lyricIndex=a.index||0;note.lyricSyllabic=a.syllabic||'single';note.lyricExtend=!!a.extend;note.lyricLineEnd=!!a.lineEnd;}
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
 const lightWords=new Set('a an the and or but of to for from in on at by with as is am are was were be it that my your our his her than'.split(' '));
 function phraseRhythm(line,span,kind,number,song){
  const grid=6, size=Math.floor(span*grid+1e-6), min=Math.ceil(.125*song.tempo/15*grid-1e-6);
  if(min*line.length>size)throw Error('Too many syllables for this tempo. Shorten the lines or lower the tempo.');
  const seed=(Number(song.gen?.seed)||0)+number*5+line.length;
  const breath=Math.min(size-min*line.length,Math.round(Math.min(span*.13,[1.5,2,2.5,3][Math.abs(seed)%4])*grid));
  const space=size-breath;
  const g=song.gen?.opts,profile=g&&!SDAW.STYLES[g.genre]?.classical&&SDAW.phrasePalette?.get(g,SDAW.expression18.family(g.genre))?.voice;
  const sustain=profile?.files>=12?Math.max(.94,Math.min(1.15,1+(profile.long-.25)*.4)):1;
  const weights=line.map((u,i)=>{
   const end=u.syllabic==='end'||u.syllabic==='single', light=lightWords.has(u.word);
   const vowel=/(?:ee|ea|ai|ay|ow|oa|oo|igh|ou|[aeiou]r|[aeiou][^aeiou]e$)/i.test(u.text);
   const stress=SDAW.ENGLISH_WORDS?.[u.word]?.stress?.[u.index];
   const strong=stress===1||(!light&&(vowel||u.syllabic==='begin'));
   const length=light?.55:strong?1.35:end?1.06:.69;
   const pulse=[1.12,.84,1.24,.96,.82,1.08][Math.abs(seed+i)%6];
   if(u.lineEnd)return sustain*(kind==='chorus'?2.95:kind==='bridge'?2.6:2.15)*(vowel?1.17:1);
   return length*pulse*(end&&u.syllabic!=='single'&&vowel?1.18:1);
  });
  // Favour ordinary and dotted values. Recalculate the remaining budget after
  // each onset, reserving the minimum singing time for every following syllable.
  const points=[0], values=[1,1.5,2,3,4,6,8,12,16].map(x=>x*grid);
  let left=space,sum=weights.reduce((a,b)=>a+b,0);
  weights.forEach((w,i)=>{
   const rest=weights.length-i-1, max=left-rest*min, ideal=left*w/sum;
   const candidates=values.filter(v=>v>=min&&v<=max);
   const cost=v=>Math.abs(v-ideal)+(v===points.at(-1)-points.at(-2)?2:0);
   const length=!rest?left:candidates.length?candidates.reduce((a,b)=>cost(b)<cost(a)?b:a):min;
   left-=length;sum-=w;points.push(space-left);
  });
  return points.map(n=>n/grid);
 }
 function arrangeText(track,doc,fit,sections){
  const store=SDAW.store,song=store.song,B=SDAW.barTicks(),original=onsets(track);
  if(!original.length)throw Error('Write or generate a vocal melody first, then apply lyrics.');
  if(fit&&track.clips.some(c=>c.kind==='audio'))throw Error('Fit melody works on note clips only. This track also contains audio.');
  const secs=sections||(song.sections?.length?song.sections:[{id:'whole',name:'Verse',start:0,length:song.bars}]);
  const plan=[];let verse=0,total=0;
  secs.forEach(section=>{
   const begin=section.start*B,end=(section.start+section.length)*B,notes=original.filter(n=>n.start>=begin-.001&&n.start<end-.001);
   if(!notes.length)return;
   const kind=sectionKind(section);if(kind==='solo')return;
   const available=linesFor(doc,kind,/verse|part/.test(kind)?verse++:0)||[];
   const limit=section.length>=8?4:section.length>=4?2:1;
   const chosen=available.slice(0,Math.min(limit,available.length));
   if(!chosen.length)return;
   const units=chosen.map(line=>L.units(line));total+=units.reduce((sum,u)=>sum+u.length,0);
   if(!fit&&notes.length<units.flat().length)throw Error(section.name+' has '+notes.length+' note onsets but the text needs '+units.flat().length+'. Enable "Fit vocal melody to words" or shorten the text.');
   plan.push({section,begin,end,notes,units});
  });
  if(total>MAX_SYLLABLES)throw Error('Use fewer lyric syllables for this song.');
  if(!plan.length)throw Error('No sung section with notes was found.');
  return {plan,total};
 }
 L.apply=function(track,document,options={}){
  if(SDAW.liveRecording?.busy()||SDAW.store.rendering)throw Error('Finish recording or exporting first.');
  if(!track||track.type==='drums'||track.type==='audio')throw Error('Select a melodic vocal track.');
  const doc={version:1,language:'en',enabled:true,show:true,...document};doc.sections=doc.sections||L.parse(doc.text||'');doc.text=doc.text||L.textOf(doc);
  if(doc.pronunciations)dictionary=Object.assign({},dictionary||{},doc.pronunciations);
  doc.pronunciations=Object.fromEntries([...new Set(norm(Object.values(doc.sections).flat().join(' ')).match(wordRe)||[])].filter(w=>!SDAW.ENGLISH_WORDS?.[w]&&dictionary?.[w]).map(w=>[w,dictionary[w]]));
  const {plan,total}=arrangeText(track,doc,!!options.fit,options.sections),s=SDAW.store,B=SDAW.barTicks();
  const perform=()=>{
   const alignment=[];
   const previousAlignment=options.sections?(track.lyrics?.alignment||[]):[];
   if(options.fit){
    const oldClips=track.clips.slice(),nextClips=[];
    plan.forEach(({section,begin,end,notes,units})=>{
     const p=SDAW.makePattern('notes','Vocal · '+section.name,end-begin,track.color);const clip={id:SDAW.uid('clp'),kind:'pattern',patternId:p.id,start:begin,len:p.length};
     units.forEach((line,li)=>{
      const lineStart=(end-begin)*li/units.length,span=(end-begin)/units.length;
      const rhythm=phraseRhythm(line,span,sectionKind(section),li,s.song);
      line.forEach((u,i)=>{
       const start=lineStart+rhythm[i],next=lineStart+rhythm[i+1];
       const template=notes.reduce((best,n)=>Math.abs(n.start-(begin+start))<Math.abs(best.start-(begin+start))?n:best,notes[0]);
       const voice=SDAW.CONFIG_VV?.voices.find(v=>v.id===track.params?.vv?.voice),range=SDAW.rockVoices?.current(track)?.range||voice?.range||[48,78];let pitch=template.pitch;
       while(pitch<range[0]&&pitch+12<=range[1])pitch+=12;while(pitch>range[1]&&pitch-12>=range[0])pitch-=12;pitch=Math.max(range[0],Math.min(range[1],pitch));
       // Match the score/MusicXML timing grid so an onset never rounds into a different bar.
       const quantizedStart=Math.round(start*6)/6,quantizedEnd=Math.round(next*6)/6;
       const n={id:SDAW.uid('n'),start:quantizedStart,dur:Math.max(1/6,quantizedEnd-quantizedStart),pitch,vel:template.vel||96,voice:0,tech:{}};
       p.notes.push(n);alignment.push({...u,at:clip.id+'|'+n.id+'|0'});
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
     const targets=new Map(flat.map((u,i)=>[Math.floor(i*notes.length/flat.length),u]));
     notes.forEach((n,i)=>{const unit=targets.get(i);if(unit){previous=unit;alignment.push({...unit,at:L.key(n)});}else if(previous)alignment.push({at:L.key(n),text:'',extend:true,word:previous.word});});
    });
   }
   const keepIds=new Set(track.clips.map(c=>c.id));
   const replacementKeys=new Set(alignment.map(a=>a.at));
   const unchanged=previousAlignment.filter(a=>keepIds.has(a.at.split('|')[0])&&!replacementKeys.has(a.at));
   track.lyrics={...doc,alignment:unchanged.concat(alignment)};
  };
  // Validate the full fitted result on a temporary song before one undoable mutation.
  if(options.fit){
   const originalSong=s.song,clone=SDAW.deepCopy(originalSong);s.song=clone;
   try{const originalTrack=track;track=clone.tracks.find(t=>t.id===originalTrack.id);perform();const replacement=track;track=originalTrack;s.song=originalSong;
    const apply=()=>{originalSong.patterns=clone.patterns;track.clips=replacement.clips;track.lyrics=replacement.lyrics;};
    if(options.raw)apply();else s.mutate('Fit vocal melody and lyrics',apply);
   }finally{s.song=originalSong;}
  }else if(options.raw)perform();else s.mutate('Apply vocal lyrics',perform);
  return{syllables:total,sections:plan.length};
 };
 L.generated=function(song,opts){
  if(!opts.realisticSinger||opts.realisticSinger==='off')return;
  const track=song.tracks.find(t=>t.styleTrack==='vox');if(!track)return;
  const entry=library().find(e=>e.id===opts.lyricsId)||L.pick(opts.seed,opts.genre);if(!entry)return;
  L.apply(track,{libraryId:entry.id,title:entry.title,sections:SDAW.deepCopy(entry.sections),text:L.textOf(entry)},{fit:true,raw:true});
  song.gen.lyrics={id:entry.id,title:entry.title,language:'en'};
  if(SDAW.vocalArc)SDAW.vocalArc.apply(song,track,opts.vocalArc||'natural');
 };
 L.capture=function(track){
  if(track?.engine!=='vozviva'||!track.lyrics)return null;
  return new Map(SDAW.store.trackNotes(track).filter(n=>n.lyric||n.lyricExtend).map(n=>[n.start.toFixed(5)+'|'+n.id,{text:n.lyric||'',word:n.lyricWord,key:n.lyricKey,index:n.lyricIndex,syllabic:n.lyricSyllabic,extend:n.lyricExtend,lineEnd:n.lyricLineEnd}]));
 };
 L.regenerated=function(track,opts={},sections){
  if(!track||track.engine!=='vozviva'||!SDAW.store.trackNotes(track).length||opts.lyricsId==='off')return;
  const entry=library().find(e=>e.id===opts.lyricsId)||(!track.lyrics?L.pick(opts.seed,SDAW.store.song.style):null);
  const doc=entry?{libraryId:entry.id,title:entry.title,sections:SDAW.deepCopy(entry.sections),text:L.textOf(entry)}:track.lyrics;
  if(doc){
   L.apply(track,doc,{fit:true,raw:true,sections});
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
  el('div',{class:'insp-row'},[el('span',{},'English lyrics'),el('button',{class:'btn small',onclick:()=>L.open(track.id),'data-help':'Choose one of 100 original lyrics or edit your own text, then align it with the vocal melody.'},track.lyrics?'Edit lyrics…':'Add lyrics…')]),
  track.lyrics?el('div',{class:'insp-row'},[el('button',{class:'chip-btn'+(track.lyrics.enabled?' on':''),onclick:()=>toggle(track,'enabled','Toggle sung lyrics')},track.lyrics.enabled?'● Sing lyrics':'○ Vowels only'),el('button',{class:'chip-btn'+(track.lyrics.show?' on':''),onclick:()=>toggle(track,'show','Toggle score lyrics')},track.lyrics.show?'Lyrics shown':'Lyrics hidden')]):null
 ].filter(Boolean);};
 L.open=function(trackId){
  const s=SDAW.store,track=s.track(trackId||s.sel.trackId);if(!track||track.type==='drums'||track.type==='audio')return SDAW.toast('Select a vocal or melodic instrument track first.');
  const initial=track.lyrics?.libraryId||L.pick(s.song.gen?.seed||s.song.title,s.song.style)?.id;let selected=initial,search='';
  const entry=library().find(e=>e.id===selected);const body=el('div');const back=el('div',{class:'modal-back'},[el('div',{class:'modal live-recording-modal lyrics-modal',role:'dialog','aria-modal':'true','aria-label':'Vocal Lyrics'},[el('button',{class:'close','aria-label':'Close lyrics',onclick:()=>back.remove()},'×'),el('h2',{},'Lyrics · '+track.name),body])]);
  const filter=el('input',{type:'search',placeholder:'Find a title or theme…','aria-label':'Search lyric library',oninput:e=>{search=norm(e.target.value);fill();}}),select=el('select',{'aria-label':'English lyric library','data-order':'keep',onchange:e=>{selected=e.target.value;}});
  function fill(){select.replaceChildren(...library().filter(e=>(e.title+' '+e.theme).toLowerCase().includes(search)).sort((a,b)=>a.title.localeCompare(b.title,'en')).map(e=>el('option',{value:e.id,selected:e.id===selected?true:null},e.title+' · '+e.theme)));if(select.options.length&&!select.value)select.selectedIndex=0;selected=select.value;}
  fill();
  const textarea=el('textarea',{'aria-label':'Lyrics text',rows:15,maxlength:MAX_TEXT,spellcheck:'true'});textarea.value=track.lyrics?.text||(entry?L.textOf(entry):'');
  const fit=el('input',{type:'checkbox',checked:track.lyrics?null:true});
  const message=el('p',{class:'live-recording-note',role:'status','aria-live':'polite'},track.lyrics?.noteEdits?'Individual words have been edited on the score. Applying this full text replaces those note edits.':'Original English lyrics · 100 songs. Use section headings such as [Verse 1], [Chorus], [Verse 2] and [Bridge].');
  body.append(el('p',{class:'live-recording-note'},'Place words beneath the melody and let Voz Viva sing them. Repeated choruses keep the same lyrics.'),filter,select,el('button',{class:'btn',onclick:()=>{const e=library().find(x=>x.id===selected);if(e){textarea.value=L.textOf(e);message.textContent='Loaded “'+e.title+'”. Apply when ready.';}}},'Load selected lyric'),textarea,
   el('label',{class:'ag-check-opt'},[fit,' Fit vocal melody to words']),el('p',{class:'live-recording-note'},'Fit changes only this vocal track: it keeps the melodic contour and adds syllable note onsets. Leave it off to keep every existing note. Changes can be undone.'),message);
  const apply=el('button',{class:'btn primary',onclick:async()=>{
   apply.disabled=true;message.textContent='Checking English pronunciation…';
   try{const sections=L.parse(textarea.value),checked=await L.ensureWords(Object.values(sections).flat().join(' '));const chosen=library().find(e=>e.id===selected);const same=chosen&&textarea.value.trim()===L.textOf(chosen).trim();const result=L.apply(track,{libraryId:same?selected:null,title:same?chosen.title:'Custom lyrics',text:textarea.value,sections},{fit:fit.checked});
    SDAW.toast('Lyrics applied: '+result.syllables+' syllables · '+result.sections+' sections'+(checked.phonetic?' · '+checked.phonetic+' words use phonetic English.':''));back.remove();SDAW.app.showView('score');
   }catch(e){message.textContent=e.message;message.classList.add('lyrics-error');}finally{apply.disabled=false;}
  }},'Apply lyrics to track');
  body.append(apply,el('button',{class:'btn',onclick:()=>back.remove()},'Cancel'),el('a',{class:'btn',href:'docs/Vocal-Lyrics.html',target:'_blank',rel:'noopener'},'Visual guide / Guía'));
  if(track.lyrics)body.append(el('button',{class:'btn',onclick:()=>{s.mutate('Remove lyrics',()=>{delete track.lyrics;});back.remove();}},'Remove lyrics (keep notes)'));
  body.append(el('p',{class:'live-recording-note'},'All 100 library lyrics have recorded English diction. Other dictionary words use a phonetic approximation; unusual spellings may need correction.'));
  document.body.append(back);
 };
 L.editNote=function(track,note){
  if(!track.lyrics)return L.open(track.id);const s=SDAW.store,back=el('div',{class:'modal-back'}),input=el('input',{'aria-label':'Word for selected note',value:note.lyricWord||note.lyric||'',maxlength:48}),error=el('p',{role:'status'});
  const modal=el('div',{class:'modal live-recording-modal'},[el('button',{class:'close',onclick:()=>back.remove()},'×'),el('h2',{},'Word on this note'),input,el('p',{},'A word with several syllables uses the following note onsets. “_” extends the previous syllable; blank removes this word.'),error,el('button',{class:'btn primary',onclick:async()=>{
   try{const text=input.value.trim();if(text&&text!=='_')await L.ensureWords(text);const notes=onsets(track),at=notes.findIndex(n=>L.key(n)===L.key(note));const units=text==='_'?[{text:'',extend:true}]:text?L.units(text):[{text:''}];if(at<0||at+units.length>notes.length)throw Error('Not enough following notes for this word.');
    s.mutate('Edit lyric word',()=>{const byKey=new Map(track.lyrics.alignment.map(a=>[a.at,a]));units.forEach((u,i)=>byKey.set(L.key(notes[at+i]),{...u,at:L.key(notes[at+i])}));track.lyrics={...track.lyrics,alignment:[...byKey.values()],libraryId:null,noteEdits:true};});back.remove();
   }catch(e){error.textContent=e.message;}
  }},'Apply word')]);back.append(modal);document.body.append(back);input.focus();
 };
 const tools0=SDAW.notation.tools;
 if(tools0)SDAW.notation.tools=function(box){tools0.apply(this,arguments);const track=SDAW.store.selTrack();if(isVocal(track)||track?.lyrics)box.append(el('button',{class:'btn small',id:'btnVocalLyrics',onclick:()=>L.open(),'data-help':'Add or edit English lyrics under the score. 100 original lyrics are included.'},'♪ Lyrics'));};
})(window.SDAW);
