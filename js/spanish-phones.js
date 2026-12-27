/* Laboratorio de dicción ES01. Mismo módulo sin DOM en Node, navegador y WebView2.
   Las unidades españolas se mantienen separadas del adaptador de SoulX. */
(function(scope) {
'use strict';
const plain=c=>c.normalize('NFD').replace(/\p{M}/gu,'');
const vowel=c=>/^[aeiouáéíóúü]$/.test(c);
const pair=/^(?:[bcfgp]l|[bcdfgpt]r|tl)$/;
const weak=new Set('a al de del el la las los en con sin por mi mis me te tu tus su sus se le les lo nos un y o que si ni'.split(' '));
const acc=c=>/[áéíóú]/.test(c);
const closed=c=>'iuü'.includes(c);
function word(raw){
 const w=raw.toLowerCase().normalize('NFC');
 if(!/^[a-záéíóúüñ]+$/.test(w))throw Error('Revisar la palabra '+raw);
 const t=[];
 for(let i=0;i<w.length;i++){
  const two=w.slice(i,i+2), next=w[i+2];
  let c=w[i],sp=c;
  if(['ch','ll','rr'].includes(two)){sp=c=two;i++}
  else if(['qu','gu'].includes(two)&&/^[eiéí]$/.test(next)){sp=two;c=c==='q'?'k':'g';i++}
  else if(c==='y'&&i===w.length-1)c='i';
  else if(c==='c')c=/^[eiéí]$/.test(w[i+1])?'s':'k';
  else if(c==='g'&&/^[eiéí]$/.test(w[i+1]))c='j';
  else if(c==='r'&&(!i||/[nls]/.test(w[i-1])))c='rr';
  else if(c==='z')c='s';
  else if(c==='v')c='b';
  else if(c==='ll')c='y';
  t.push({sp,c});
 }
 // Un núcleo por sílaba. Una i/u tónica junto a a/e/o marca hiato.
 const nuclei=[];
 for(let i=0;i<t.length;i++){
  const c=t[i].c;
  if(!vowel(c))continue;
  const last=nuclei.at(-1), prev=last&&t[last.at(-1)].c;
  const near=last&&t.slice(last.at(-1)+1,i).every(x=>x.c==='h');
  const two=near&&last.length===1&&plain(c)!==plain(prev)&&(closed(prev)||closed(c));
  const three=near&&last.length===2&&closed(t[last[0]].c)&&!closed(prev)&&closed(c);
  if(two||three)last.push(i);else nuclei.push([i]);
 }
 if(!nuclei.length)throw Error('Falta una vocal en '+w);
 const cuts=[0];
 for(let j=1;j<nuclei.length;j++){
  const start=nuclei[j-1].at(-1)+1,end=nuclei[j][0];
  const consonants=t.slice(start,end).map(x=>x.sp).join('');
  cuts.push(end-(end-start>=2&&pair.test(consonants.slice(-2))?2:Math.min(1,end-start)));
 }
 cuts.push(t.length);
 let tonic=nuclei.findIndex(ix=>ix.some(i=>acc(t[i].c)));
 if(tonic<0)tonic=Math.max(0,nuclei.length-(/[aeiouns]$/.test(w)?2:1));
 return nuclei.map((ix,index)=>{
  const onset=t.slice(cuts[index],ix[0]),coda=t.slice(ix.at(-1)+1,cuts[index+1]);
  const phone=x=>({ll:'y',r:'ɾ',rr:'r',j:'x',ñ:'ɲ',x:'ks',h:''}[x.c]??x.c);
  const consonants=xs=>xs.map(phone).filter(Boolean);
  let center=ix.find(i=>acc(t[i].c))??ix.find(i=>!closed(t[i].c))??ix.at(-1);
  const glide=i=>plain(t[i].c)==='i'?'j':'w';
  const before=ix.filter(i=>i<center).map(glide),after=ix.filter(i=>i>center).map(glide);
  return {word:w,index,text:t.slice(cuts[index],cuts[index+1]).map(x=>x.sp).join(''),
   stressed:index===tonic&&!weak.has(w),onset:[...consonants(onset),...before],nucleus:plain(t[center].c),
   coda:[...after,...consonants(coda)],syllabic:nuclei.length===1?'single':!index?'begin':index===nuclei.length-1?'end':'middle'};
 });
}
function scan(line){
 const txt=line.normalize('NFC');
 if(/[^\p{L}\s.,…¡!¿?—–:;«»"‘’'()-]/u.test(txt))throw Error('Escribe las cifras y símbolos con palabras');
 const parts=[];let end=0;
 for(const m of txt.matchAll(/\p{L}+/gu)){
  const units=word(m[0]);
  units[0].breakBefore=/[,.;:!?…—\n]/.test(txt.slice(end,m.index));
  parts.push(...units);end=m.index+m[0].length;
 }
 if(!parts.length)throw Error('Escribe una frase');
 return parts;
}
function group(line,links=[]){
 const all=scan(line),out=[];
 const fused=new Set(links);
 if(fused.size!==links.length||links.some(i=>!Number.isInteger(i)||i<1||i>=all.length))throw Error('Sinalefa fuera de la frase');
 all.forEach((s,i)=>{
  if(!fused.has(i)){out.push([s]);return}
  const a=all[i-1];
  if(s.breakBefore||s.index!==0||a.coda.length||s.onset.length||out.at(-1).length>1)throw Error('Sinalefa imposible en '+s.text);
  out.at(-1).push(s)
 });
 return out;
}
// La selección explícita de sinalefas y prolongaciones evita perder texto o modificar el MIDI.
function align(line,notes,{links=[],holds=[]}={}){
 const parts=group(line,links),ext=new Set(holds);
 if(ext.size!==holds.length||holds.some(i=>!Number.isInteger(i)||i<=0||i>=notes.length))throw Error('Melisma fuera de la frase');
 if(notes.length!==parts.length+ext.size)throw Error('Se necesitan '+(parts.length+ext.size)+' notas y hay '+notes.length);
 let j=-1;
 return notes.map((n,i)=>{
  const held=ext.has(i),prev=notes[i-1];
  if(!Number.isFinite(n.beat)||!Number.isFinite(n.length)||n.beat<0||n.length<.08||n.length>20||!Number.isInteger(n.midi)||n.midi<34||n.midi>88||n.beat+n.length>36||
     (prev&&prev.beat+prev.length>n.beat+.0001))throw Error('Duración, solapamiento o tesitura en la nota '+(i+1));
  if(held&&n.beat-prev.beat-prev.length>.085)throw Error('Respiración en medio de un melisma');
  if(!held)j++;
  const units=parts[j], u=units.at(-1);
  return {...n,lyric:held?'':units.map(s=>s.text).join('‿'),lyricWord:units.map(s=>s.word).join(' '),lyricIndex:u.index,
    lyricSyllabic:u.syllabic,lyricExtend:held,lineEnd:i===notes.length-1,es:{units,stressed:units.some(s=>s.stressed),release:!ext.has(i+1)}};
 });
}
const api={word,scan,group,align};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else scope.SpanishLyrics=api;
})(globalThis);