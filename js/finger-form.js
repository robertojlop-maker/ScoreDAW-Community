/* ScoreDAW · concert plans. A fresh harmonic path and two related themes
   per idea, with separate random streams for form, harmony and performance. */
(function(D){
'use strict';
const F=D.fingerstyle, pc=n=>(n%12+12)%12;
F.pc=pc;
const scales={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dor:[0,2,3,5,7,9,10],
 mix:[0,2,4,5,7,9,10],fri:[0,1,3,5,7,8,10]};
F.scale=o=>scales[o.scale]||scales[o.mode]||scales.major;
// Relative to the active diatonic collection. ! = applied dominant,
// ^ = major, - = minor, s = suspension, / = harmonic acceleration.
const vocab={
 tonal:'1 5 6 3 4 1 2/5! 1|1 3 4 2 6 4 5s/5! 1|1 4 2 5! 3 6 4/5! 1',
 song:'1 3 4 1 6 2 5! 1|1 6 2 5! 4 2 5s/5! 1|1 5 4 6 3 4 2/5! 1',
 circle:'1 4 7 3 6 2 5! 1|1 6 2 5! 3 6 2/5! 1|1 3! 6 2! 5 1 4/5! 1',
 jazz:'1 6! 2 5! 3 6! 2/5! 1|2 5! 1 4 3 6! 2/b2! 1|1 1! 4 4- 3/6! 2 5! 1',
 jazzblues:'1! 4! 1! 1! 4! #4o 1 6! 2 5! 1/6! 2/5!|1! 4! 1! 5-/1! 4! #4o 1 3/6! 2 b2! 1/6! 2/5!',
 rio:'1 6! 2 5! 3 6! 2/5! 1|1 #1o 2 5! 4 4- 3/6! 2/5!|1 1! 4 b7! 3 6! 2/5! 1',
 blues:'1 4 1 1! 4 4 1 1 5! 4 1 5!|1 1 1 1 4 4 1 6! 2 5! 1 4/5!|1 4 1 1 4 #4o 1 1 5! 4 1/4 1/5!',
 folk:'1 4 1 5 6 4 5 1|1 5 4 1 6 3 4/5 1|1 1 4 6 1 2 5 1',
 modal:'1 7^ 1 4 1 3 7^ 1|1 4 1 7^ 4 1 7^ 1|1 1 3 7^ 4 4 1/7^ 1',
 rag:'1 3! 6! 2! 5! 1 2!/5! 1|1 #1o 2 5! 1/6! 2! 5! 1|1 1! 4 #4o 1 6! 2!/5! 1',
 bolero:'1 6 2 5! 1 4 2/5! 1|1 4 7! 3 6 2 5! 1|1 3! 6 2! 4 4- 1/5! 1',
 island:'1 1! 4 4- 1 2! 5! 1|1 4 1 5! 4 1 5! 1',
 screen:'1 5 6 4 1 3 4/5 1|1 3 6 4 2 4- 5s/5! 1|1 4 6 5 3 6 4/5 1',
 latin:'1 4 5! 1 3 6 2/5! 1|1 7 6 5! 4 1 5! 1|1 1! 4 4 2 5! 1/5! 1',
 pop:'1 5 6 4 1 3 4/5 1|6 4 1 5 6 2 4/5 1|1 4 6 5 3 4 5 1',
 rock:'1 7^ 4 1 6 4 5 1|1 3 4 7^ 1 4 7^ 1|1 5 6 4 1 7^ 4 1',
 andalus:'1^ 2^ 4- 3^ 4- 3^ 2^ 1^|1^ 2^ 1^ 4- 6^ 3^ 2^ 1^',
 iberia:'1 5! 5! 1 4 1 5! 1|1 1! 4 1 2! 5! 5! 1',
 chromatic:'1 #1o 2 5! 4 #4o 5! 1|1 3! 6 b5o 4 4- 5! 1|1 1! 4 #4o 1 2! 5! 1',
 gospel:'1 1! 4 1 6 2 5! 1|1 3! 6 1! 4 4- 1/5! 1',
 clave:'1 4 5! 1 1! 4 2/5! 1|1 4 7! 3 6 2 5! 1|1 2 5! 1 6 2 5! 1',
 gypsy:'1 4 2 5! 1 6! 2/5! 1|1 1! 4 #4o 1 2! 5! 1'
};
const rich=new Set(['jazz','jazzblues','rio','bolero','gypsy','gospel','clave']);
const name=(root,q)=>D.FLAT_NAMES[pc(root)]+q;
function degree(o,p,symbol,r){
 const [_,alt,d,suffix]=/^([b#]?)([1-7])([!^so-]?)$/.exec(symbol);
 const sc=F.scale(o),i=+d-1,root=o.key+sc[i]+(alt==='b'?-1:alt?1:0);
 const third=pc(sc[(i+2)%7]-sc[i]), fifth=pc(sc[(i+4)%7]-sc[i]);
 let q=third===3?fifth===6?'dim':'m':'';
 const tint=o.route==='color'||(o.route!=='plain'&&rich.has(p.harmony));
 if(p.harmony==='blues'&&!suffix&&[0,3].includes(i))q=o.mode==='minor'?'m7':'7';
 else if(suffix)q={'!':'7','^':'','-':'m','o':'dim7',s:'sus4'}[suffix];
 else if(tint)q=q==='dim'?'m7b5':q==='m'?r.pick(['m7','m7','m9','m6'].slice(0,i===0?4:3)):i===4?'7':r.pick(['maj7','6','maj9']);
 else if(o.route!=='plain'&&q===''&&['screen','pop','island','folk'].includes(p.harmony)&&r.chance(.26))q='add9';
 if(tint&&q==='7'&&r.chance(.33))q=i===4&&o.mode==='minor'?'7b9':r.pick(['9','13']);
 return name(root,q);
}
function fixed(o,symbol){
 const [,alt,roman,quality]=/^([b#]?)([ivIV]+):(.*)$/.exec(symbol);
 const i=['I','II','III','IV','V','VI','VII'].indexOf(roman.toUpperCase());
 return name(o.key+scales.major[i]+(alt==='b'?-1:alt?1:0),quality);
}
function path(o,p,r,kind,n){
 let pool=vocab[p.harmony].split('|');
 let s=r.pick(pool).split(' ');
 if(kind==='B'||kind==='S'){
  if(!/blues|andalus|modal/.test(p.harmony))s=r.pick(o.mode==='major'?
   ['6 3 4 1 2 6 2! 5!','4 4- 3 6 2 2! 5s 5!','2 5! 3 6! 4 1 2/5! 5!']:
   ['4 7! 3 6 2 5! 1 5!','6 7 3 3 4 2 5s 5!','3 7 6 4 1 4 2/5! 5!']).split(' ');
  else if(p.harmony==='modal')s='4 1 3 7^ 4 7^ 1 7^'.split(' ');
 }
 const home=p.harmony==='andalus'?'1^':'1',dom=p.harmony==='andalus'?'2^':p.harmony==='modal'?'7^':'5!';
 if(kind==='I')s=r.pick([[home,'4',home,dom],['4','3','2',dom],[home,'6','4',dom],[home,dom,home,dom]]).slice(-n);
 if(kind==='C'){
  let cad=o.ending==='auto'?r.pick(['home','amen','suspend']):o.ending;
  s=(p.harmony==='andalus'&&o.ending==='auto'?['4-','3^',dom,home]:p.harmony==='modal'&&o.ending==='auto'?['1','4',dom,home]:
     cad==='amen'?['2','5!','4','1']:cad==='suspend'?['4','5s','5!','1']:['6','2','5!',home]).slice(-n);
 }
 return Array.from({length:n},(_,b)=>{
   let sym=s[b%s.length];
   if(o.mode==='major'&&!o.scale&&['modal','rock'].includes(p.harmony))sym=sym.replace(/7\^/g,'b7^');
   if(p.harmony==='blues'&&o.mode==='minor'&&sym==='1!')sym='1';
   if(o.mode==='major'&&!o.scale&&['clave','latin','bolero'].includes(p.harmony)&&sym==='7')sym='b7^';
   if(b===n-1&&kind==='R')sym=home;
   if(b===n-1&&kind==='C')return [name(o.key,o.mode==='minor'&&home==='1'?'m':'')];
   if(kind!=='C'&&kind!=='I'&&b%4===2&&o.route!=='plain'&&!sym.includes('/')&&
     !['modal','andalus','blues'].includes(p.harmony)&&r.chance(o.route==='color'?.72:.32)){
     const next=+s[(b+1)%s.length].match(/[1-7]/)[0];
     return [degree(o,p,sym,r),name(o.key+F.scale(o)[next-1]+7,'7')];
   }
   return sym.split('/').map(x=>degree(o,p,x,r));
 });
}
function arrangePlan(o,p,r,sheet){
 const count=sheet?.bars.length||(/blues/.test(p.harmony)?12:8);
 const intro=o.intro==='auto'?r.pick(['echo','bass','cascade','rubato']):o.intro;
 const plan=[];
 const add=(kind,n,label,type)=>plan.push({kind,length:n,name:label,type});
 if(intro==='none'&&sheet?.pickup.length)add('I',1,'Anacrusa','intro');
 if(intro!=='none')add('I',p.art==='compas'?4:r.pick([2,4,4]),'Intro','intro');
 add('A',count,'Tema A','verse');
 const set=o.structure==='Miniature'?['B','R']:o.structure==='Suite'?r.pick([['V','B','S','D','R'],['B','V','D','S','R']]):
 r.pick([['V','B','R'],['B','S','R'],['B','V','R'],['D','B','S','R'],['S','B','R'],['V','D','S','R'],['B','D','V','R']]);
 for(const x of set){
  const [n,label,type]={
   V:[count,'Variación','verse'],B:[o.structure==='Miniature'?4:r.pick([8,8,12]),'Puente · B','bridge'],
   S:[p.harmony.includes('blues')?12:8,'Solo','solo'],D:[4,'Interludio','bridge'],
   R:[sheet?count:o.structure==='Miniature'?4:count,'Reexposición','chorus']
  }[x];
  add(x,n,label,type);
 }
 add('C',p.art==='compas'?4:r.pick([2,4,4]),'Coda','outro');
 let bars=0;
 for(const sec of plan){sec.start=bars;bars+=sec.length}
 const peak=plan.filter(s=>['S','B','R','V'].includes(s.kind)&&s.start>=bars*.48);
 const high=r.pick(peak.length?peak:plan.filter(s=>s.kind==='R'));
 const climax=high.start+Math.max(1,high.length-r.int(2,Math.min(4,high.length-1)));
 return {intro,sections:plan,bars,climax};
}
F.plan=function(o){
 const p=F.byId[o.songType],rand=scope=>F.random(o.seed,p.id+'|'+scope);
 const r=rand('form'),sheetId=o.source==='sheet'&&p.tunes?(p.tunes.includes(o.tune)?o.tune:r.pick(p.tunes)):null;
 const sheet=D.fingerLibrary.sheets[sheetId],plan=arrangePlan(o,p,r,sheet);
 const ts=o.meter.split('/').map(Number),B=ts[0]*16/ts[1];
 const emotion=o.emotion==='auto'?r.pick(['lyric','fire','yearning','bright']):o.emotion;
 const movement=o.movement==='auto'?r.pick(['answer','invert','sequence','mirror']):o.movement;
 let ca,changes=[],rows=[];
 const transpose=sheet?sheetOffset(sheet,o):0;
 for(const sec of plan.sections){
  const k=sec.kind, bar=sec.start,n=sec.length,locked=sheet&&'AVR'.includes(k);
  const mod=k==='B'&&!o.scale&&o.contrast!=='stay'&&(o.contrast==='change'||r.chance(.46));
  const local=mod?{...o,key:pc(o.key+(o.mode==='major'?9:3)),mode:o.mode==='major'?'minor':'major'}:o;
  const h=rand('harmony'+k);
  const grid=locked?sheet.changes.map(arr=>arr.map(x=>fixed(o,x))):ca&&'VR'.includes(k)&&!sheet?
   Array.from({length:n},(_,i)=>ca[i%ca.length].slice()):path(local,p,h,k,n);
  if(k==='A')ca=grid;
  for(let i=0;i<n;i++){
    if(!locked&&i===n-1&&k==='R')grid[i]=[name(o.key,o.scale==='fri'?'':o.mode==='minor'?'m':'')];
    if(!locked&&i===n-1&&mod)grid[i]=[name(o.key+7,'7')];
    if(!locked&&k==='V'&&i%4===2&&o.route!=='plain'&&p.harmony!=='andalus'){
      grid[i]=[grid[i][0],name(D.parseChord(grid[(i+1)%n][0]).root+7,'7')];
    }
    const b=bar+i;
    const row={b,i,k,n,local,grid:grid[i],mel:locked?sheet.bars[i]:null,transpose};
    if(i===0&&locked&&sheet.pickup.length&&b>0)rows[b-1].pickup=sheet.pickup;
    rows.push(row);
    grid[i].forEach((name,j)=>changes.push({tick:b*B+Math.round(j*B/grid[i].length),name}));
  }
 }
 return {...plan,changes,rows,p,sheetId,emotion,movement,ts,B,o,rand};
};
function sheetOffset(sheet,o){
 const notes=sheet.bars.flat().concat(sheet.pickup).filter(x=>x[0]!=null).map(x=>x[0]);
 const min=Math.min(...notes),max=Math.max(...notes);
 const cost=n=>12*Math.max(0,52-n-min)+20*Math.max(0,max+n-64-o.cap)+Math.abs((min+max)/2+n-67);
 return [36,48,60,72].map(n=>n+o.key).sort((a,b)=>cost(a)-cost(b))[0];
}
})(SDAW);
