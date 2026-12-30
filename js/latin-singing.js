/* Local bilingual lyrics. The sung language belongs to a lyric document or track,
   never to the UI locale. Original ES06 syllabification lives in spanish-phones.js. */
(function(D){
 'use strict';
 const ES='es-419', singer='latino06', L=D.latin={ES,singer};
 L.norm=lang=>lang===ES||lang==='es'?ES:'en';
 L.fromId=id=>D.spanishLyrics?.some(e=>e.id===id)?ES:'en';
 L.language=o=>L.norm(o?.lyricSheet?.language || L.byId(o?.lyricsId)?.language || o?.lyricLanguage);
 L.es09=id=>id==='tropical04'||id==='tropical06'||id==='profunda02';
 L.pr10=(id,choice)=>id==='sonero10'||choice==='pr10'||choice==='pr10q';
 L.diction=(id,choice,change,disabled=false,song=false)=>{
   const active=L.pr10(id,choice)?(choice==='pr10q'?'pr10q':'pr10'):choice==='pr'&&!L.es09(id)?'pr':'mx';
   const ordinary=song?'Del cantante':({tropical04:'Natural · 04',tropical06:'Seca · 06',profunda02:'Suave · 02'})[id]||'Clara';
   const options=id==='sonero10'?[]:L.es09(id)||song?[['mx',ordinary]]:[['mx',ordinary],['pr','Ligada']];
   if(D.desktop?.info?.latin10||active.startsWith('pr10'))options.push(['pr10','Puerto Rico']);
   if(D.desktop?.info?.latin10Review||active==='pr10q')options.push(['pr10q','Puerto Rico · revisar tomas']);
   return D.el('select',{'aria-label':song?'Dicción de la canción':'Dicción en español','data-order':'keep',disabled,
     title:'Revisar tomas compara la claridad de las frases. Puede tardar más.',onchange:ev=>change(ev.target.value)},
     options.map(([value,label])=>D.el('option',{value,selected:value===active?true:null},label)));
 };
 L.esOnly=id=>id==='sonero10'||L.es09(id)||id===singer||id==='pablo08'||id==='jose08';
 L.track=t=>t?.lyrics?.language===ES||(!t?.lyrics?.language&&t?.lyricLanguage===ES)||L.esOnly(t?.params?.vv?.voice);
 L.can=(id,lang)=>lang===ES?id!=='m26':!L.esOnly(id);
 L.bank=lang=>lang===ES?D.spanishLyrics||[]:D.LYRIC_LIBRARY||[];
 L.byId=id=>L.bank(L.fromId(id)).find(e=>e.id===id);
 L.info=id=>D.lyricTopics?.assignments?.[id];
 L.theme=e=>e.language===ES?(D.lyricTopics?.categories?.find(c=>c.id===L.info(e.id)?.category)?.es||e.theme||e.genre||'Español'):e.theme;
 L.doc=entry=>({libraryId:entry.id,title:entry.title,language:L.norm(entry.language),category:L.info(entry.id)?.category,
   sections:D.deepCopy(entry.sections),text:D.lyrics.textOf(entry)});
 L.boleros=()=>L.bank(ES).filter(e=>e.genre?.toLowerCase()==='bolero'&&!e.montuno);
 L.pick=(seed,genre,hash)=>{
   const pool=L.bank(ES).filter(e=>!e.montuno&&L.info(e.id)?.category!=='christmas');
   const n=hash(String(seed||1)+'|'+genre+'|es-419');
   if(genre==='Bolero'){
     const songs=L.boleros();
     const mixed=Math.imul(n^(n>>>16),0x7feb352d);
     return songs[((mixed^(mixed>>>15))>>>0)%songs.length];
   }
   if(genre==='Salsa'){
     const salsa=L.bank(ES).filter(e=>e.montuno);
     // Mix neighboring numeric seeds before selecting a book.
     let x=n;
     x=Math.imul(x^(x>>>16),0x7feb352d);
     x=Math.imul(x^(x>>>15),0x846ca68b);
     if(salsa.length)return salsa[((x^(x>>>16))>>>0)%salsa.length];
   }
   const romantic=/bolero|ballad|soul/i.test(genre||'');
   const preferred=pool.filter(e=>/bolero/i.test(e.genre||'')||/love|romance|amor|memoria|nostalgia|pareja/i.test(e.theme||''));
   const list=romantic && preferred.length>3 && n%4!==0?preferred:pool;
   return list[(n>>>3)%list.length];
 };
 L.change=(o,lang,replace=true)=>{
   const es=lang===ES;
   o.lyricLanguage=es?ES:'en';
   if(replace){
     if(o.lyricSheet&&o.lyricsId==='sheet'){
       o.lyricSheet={...o.lyricSheet,language:o.lyricLanguage};
       delete o.lyricSheet.pronunciations;
     }else if(o.lyricsId!=='off')o.lyricsId='auto';
   }
   if(es && ((replace&&!L.esOnly(o.realisticSinger))||!o.realisticSinger||o.realisticSinger==='auto'||!L.can(o.realisticSinger,ES))){
     // Keep a deliberate Auto draw or the singer of a saved project. The new
     // Spanish bolero starts with the tropical tenor if the profile is installed.
     const initial=replace||o.realisticSinger!=='auto';
     o.realisticSinger=o.genre==='Salsa'&&D.d26?.hasSinger('sonero10')?'sonero10':o.genre==='Bolero'?(initial&&D.d26?.hasSinger('tropical04')?'tropical04':'auto'):singer;
     delete o.autoSinger;
   }
   if(!es)delete o.esDiction;
   if(!es&&L.esOnly(o.realisticSinger)){delete o.realisticSinger;delete o.autoSinger;}
   if(!L.can(o.duetSinger,o.lyricLanguage)||o.duetSinger===o.realisticSinger)delete o.duetSinger;
   return o;
 };
 L.assign=(t,lang,song,editor=false)=>{
   if(t.engine!=='vozviva')return;
   const v=D.vozViva;
   const id=t.params?.vv?.voice;
   const vv=lang===ES?(!id||!L.can(id,lang)||(editor&&!L.track(t))?singer:id):L.esOnly(id)?'soul01':id;
   if(vv&&vv!==id){
     const item=v.item(vv);
     t.params={...t.params,vv:{...v.params(t),voice:vv}};
     delete t.params.vv.casting;
     t.instrument=item.name;t.source=item.source;
   }
   t.lyricLanguage=lang;
   if(t.styleTrack==='vox'&&song?.gen?.opts){
     const o=song.gen.opts;
     o.lyricLanguage=lang;
     if(vv&&id!==vv){o.realisticSinger=vv;o.voice=v.singer(vv).mode;delete o.autoSinger;}
   }
   if(song?.gen?.duet&&vv&&id!==vv&&['vox','vox2'].includes(t.styleTrack)){
     song.gen.duet[t.styleTrack==='vox'?'lead':'partner']=vv;
     if(t.styleTrack==='vox2'&&song.gen.opts)song.gen.opts.duetSinger=vv;
   }
 };
 L.select=(lang,label,fn)=>D.el('select',{'aria-label':label,'data-order':'keep','data-lyric-language':'',onchange:e=>fn(e.target.value)},
   [['en','English'],[ES,'Español latino']].map(([value,name])=>D.el('option',{value,selected:lang===value?true:null},name)));
 L.units=line=>{
   const txt=String(line).normalize('NFC'), parts=globalThis.SpanishLyrics.scan(txt);
   const words=txt.match(/\p{L}+/gu)||[];
   let wi=-1;
   return parts.map((u,i)=>{
     if(!u.index)wi++;
     const text=!u.index&&/^\p{Lu}/u.test(words[wi])?u.text[0].toUpperCase()+u.text.slice(1):u.text;
     return {text:text+(['single','end'].includes(u.syllabic)?'':'-'),word:u.word,index:u.index,key:'es:'+u.word+'#'+u.index,
       syllabic:u.syllabic,lineEnd:i===parts.length-1,stress:u.stressed?1:0,...(u.breakBefore?{breakBefore:true}:{})};
   });
 };
 const round=x=>+x.toFixed(5);
 const sounds={oh:'o',ooh:'u',oo:'u',aah:'a',ah:'a',ahh:'a',eh:'e',ee:'i',uh:'u',mm:'u',mmm:'u',hmm:'u',yeah:'ya',yes:'sí'};
 function phone(n){
   const raw=(n.lyricWord||n.lyric||'').replace(/[-_]+$/,'').normalize('NFC').toLowerCase().trim();
   const word=(!n.lyricKey?.startsWith('es:')&&sounds[raw])||raw||(/^[aeiou]$/.test(n.vowel)?n.vowel:'a');
   const parts=globalThis.SpanishLyrics.scan(word);
   if(parts.length>1&&n.lyricIndex>=parts.length)throw Error('Revisa la sílaba de «'+word+'».');
   const u=parts[n.lyricIndex]||parts[0];
   if(n.breakBefore)u.breakBefore=true;
   return u;
 }
 // Build one immutable phoneme plan for the renderer, cache checks and audio scheduler.
 // Durations are expressed in seconds. Never quantize or change the user's MIDI notes.
 L.plan=(track,phrases)=>{
   const lines=phrases.map((p,i)=>{
     const start=round(p.startSec), src=p.project.notes;
     const nextStart=phrases[i+1]?.startSec??Infinity;
     const notes=[];
     for(const [j,n] of src.entries()){
       const prev=notes.at(-1);
       const room=(src[j+1]?.beat??(nextStart-start))-n.beat;
       if(room<=.020)throw Error('Usa una melodía por cantante. Separa las notas simultáneas en pistas distintas.');
       if(room<.05499)throw Error('Separa un poco las notas rápidas de la frase '+(i+1)+'.');
       const length=round(Math.min(n.length,room));
       const gap=prev?n.beat-prev.beat-prev.length:Infinity;
       const held=!!prev&&gap<=.0851&&(n.lyricExtend||(!n.lyric&&n.lyricWord===prev.lyricWord));
       let u=held?prev.es.units[0]:phone(n);
       if(held)prev.es.release=false;
       if(!held&&n.lyricExtend)u={...u,onset:[],index:0};
       notes.push({...n,length,lyricExtend:held,lyricWord:u.word,lyricIndex:u.index,
          lyric:held?'':n.lyric||u.text,es:{units:[u],stressed:u.stressed,release:true}});
     }
     const last=notes.at(-1);
     return {start,end:round(start+last.beat+last.length),seed:p.project.seed,notes,...(track.soneo?{soneo:true}:{})};
   });
   return {format:'ScoreDAW-ES06-1',language:ES,timeUnit:'seconds',sampleRate:24000,
           title:D.store.song.title,tempo:D.store.song.tempo,track:track.name,lines};
 };
})(window.SDAW);
