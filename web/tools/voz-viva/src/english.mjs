/* English diction: natural aligned words, with local phonetic fallback for custom text.
 * Word recordings: Kokoro-82M, hexgrad, Apache-2.0. Dictionary: CMU, see CMUDICT-LICENSE.txt.
 * Pitch and duration are imposed by the musical score in dsp.mjs, not by speech playback.
 */
import { readPronunciation } from './pronunciation.mjs';
const VOWELS=new Set(['AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW']);
const key=text=>String(text||'').toLowerCase().replace(/[’]/g,"'").replace(/-$/,'').trim();
export function phoneSyllables(phones){
 const nuclei=phones.map((p,i)=>VOWELS.has(p.replace(/\d/g,''))?i:-1).filter(i=>i>=0);
 return nuclei.map((n,i)=>{const start=i===0?0:Math.max(nuclei[i-1]+1,n-1),end=i===nuclei.length-1?phones.length:Math.max(n+1,nuclei[i+1]-1);return{onset:phones.slice(start,n),vowel:phones[n],coda:phones.slice(n+1,end)};});
}
const bucket=word=>word.charCodeAt(0)%8;
function bytes64(text){const s=atob(text||'');return Uint8Array.from(s,c=>c.charCodeAt(0));}
function decode(raw){
 const bytes=bytes64(raw.pcm),dv=new DataView(bytes.buffer);const data=new Float32Array(bytes.length/2);
 for(let i=0;i<data.length;i++)data[i]=dv.getInt16(i*2,true)/32768;
 const pb=bytes64(raw.pitch),pv=new DataView(pb.buffer),pitch=new Float32Array(pb.length/2);
 for(let i=0;i<pitch.length;i++)pitch[i]=pv.getUint16(i*2,true)/10;
 const mb=bytes64(raw.periods),mv=new DataView(mb.buffer),marks=mb.length?new Int32Array(mb.length/2+1):new Int32Array();
 if(marks.length){marks[0]=raw.marker;for(let i=1;i<marks.length;i++)marks[i]=marks[i-1]+mv.getUint16((i-1)*2,true);}
 return{source:'Kokoro-82M/'+raw.speaker+'/English-phone',data,pitch,marks,root:raw.root,rate:32000,pitchStep:.01};
}
function compose(parts,phones,voice,word,index){
 const names=[...parts.onset,parts.vowel,...parts.coda].map(p=>p.replace(/\d/g,''));
 const clips=names.map(p=>phones.get(p));if(clips.some(x=>!x))throw Error('English phone missing for '+word);
 const length=clips.reduce((sum,c)=>sum+c.data.length,0),data=new Float32Array(length),pitch=new Float32Array(Math.ceil(length/320)+2),marks=[];
 let offset=0,nucleus=0,tail=0;
 clips.forEach((clip,i)=>{
  const edge=Math.min(80,Math.floor(clip.data.length/5));data.set(clip.data,offset);
  for(let j=0;j<edge;j++){data[offset+j]*=j/edge;data[offset+clip.data.length-1-j]*=j/edge;}
  for(let j=0;j<clip.pitch.length;j++){const at=Math.round(offset/320)+j;if(at<pitch.length)pitch[at]=clip.pitch[j];}
  clip.marks.forEach(m=>{if(m>=0&&m<clip.data.length)marks.push(m+offset);});
  if(i===parts.onset.length){nucleus=offset;tail=offset+clip.data.length;}
  offset+=clip.data.length;
 });
 const vowel=clips[parts.onset.length],recording={source:'Kokoro-82M/'+voice+'/English-phonetic/'+word,data,pitch,marks:Int32Array.from(marks),root:vowel.root,rate:32000,pitchStep:.01};
 return{recording,index,vowelName:parts.vowel,start:0,vowel:nucleus,tail,end:length,hold:{recording,start:nucleus+Math.floor((tail-nucleus)*.25),end:nucleus+Math.floor((tail-nucleus)*.75)}};
}
export class EnglishDiction{
 constructor(fetcher,bankURL){this.fetcher=fetcher;this.bankURL=bankURL;this.manifest=null;this.loads=new Map();this.readers=new Map();this.fallback=new Map();this.dictionary=null;this.phoneBanks=new Map();this.approximations=new Set();}
 async json(path){const r=await this.fetcher(new URL(path,this.bankURL));if(!r.ok)throw Error('English diction file missing: '+path);return r.json();}
 async loadManifest(){this.manifest??=this.json('english-diction.json').catch(e=>{this.manifest=null;throw e;});return this.manifest;}
 async loadWords(voice,b){
  const id=voice+'/'+b;if(this.readers.has(id))return this.readers.get(id);
  if(!this.loads.has(id))this.loads.set(id,this.json('en/'+voice+'-'+b+'.json').then(d=>{
   if(d.version!==1||d.voice!==voice||!Array.isArray(d.utterances))throw Error('Incompatible English voice bank');
   const reader=readPronunciation({version:2,sampleRate:32000,pitchStep:.01,voices:{female:d.utterances}});this.readers.set(id,reader);return reader;
  }).catch(e=>{this.loads.delete(id);throw e;}));
  return this.loads.get(id);
 }
 async loadPhones(voice){
  if(!this.phoneBanks.has(voice))this.phoneBanks.set(voice,this.json('en/'+voice+'-phones.json').then(d=>new Map(Object.entries(d.phones).map(([p,r])=>[p,decode(r)]))).catch(e=>{this.phoneBanks.delete(voice);throw e;}));
  return this.phoneBanks.get(voice);
 }
 async prepare(project){
  const manifest=await this.loadManifest();const voice=project.voice;
  if(!manifest.speakers[voice])throw Error('English singer not available: '+voice);
  const words=[...new Set(project.notes.filter(n=>n.lyric.trim()).map(n=>key(n.lyricWord||n.lyric)))];
  const buckets=[...new Set(words.filter(w=>manifest.words[w]).map(bucket))];await Promise.all(buckets.map(b=>this.loadWords(voice,b)));
  const missing=words.filter(w=>!manifest.words[w]);
  if(missing.length){
   this.dictionary??=this.json('english-lexicon.json').catch(e=>{this.dictionary=null;throw e;});const dict=await this.dictionary;const phones=await this.loadPhones(voice);
   missing.forEach(w=>{
    const phonemes=dict.words[w];if(!phonemes)throw Error('English pronunciation unavailable for "'+w+'". Check spelling or use another word.');
    phoneSyllables(phonemes).forEach((s,i)=>this.fallback.set(voice+'/'+w+'#'+i,compose(s,phones,voice,w,i)));this.approximations.add(w);
   });
  }
 }
 get(voice,text){
  const k=key(text);if(!k)return undefined;const word=k.split('#')[0];
  const reader=this.readers.get(voice.id+'/'+bucket(word));
  return reader?.get({gender:'female',part:'s'},k,'')||this.fallback.get(voice.id+'/'+k)||this.fallback.get(voice.id+'/'+k+'#0');
 }
}
