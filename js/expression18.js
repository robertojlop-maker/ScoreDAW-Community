// Aggregate ratios only: offbeat, short, sustained, bend, palm mute, legato, chords.
// The existing composer owns the melody, stylistic constraints and signature forms.
(function(D){
 'use strict';
 const data={"@B.B. King": [0.429, 0.064, 0.407, 0.04, 0.025, 0.02, 0.235], "@Bon Jovi": [0.497, 0.088, 0.356, 0.009, 0.036, 0.01, 0.369], "@Carlos Santana": [0.625, 0.408, 0.182, 0.059, 0.0, 0.025, 0.239], "@Christmas": [0.455, 0.211, 0.315, 0.0, 0.0, 0.0, 0.241], "@Django Reinhardt": [0.581, 0.294, 0.249, 0.006, 0.0, 0.008, 0.334], "@Eddie Van Halen": [0.73, 0.708, 0.076, 0.016, 0.01, 0.083, 0.26], "@Eric Clapton": [0.549, 0.242, 0.198, 0.026, 0.0, 0.029, 0.22], "@Eric Johnson": [0.575, 0.185, 0.11, 0.004, 0.0, 0.003, 0.705], "@Extreme": [0.673, 0.535, 0.108, 0.008, 0.0, 0.044, 0.436], "@Gary Moore": [0.631, 0.486, 0.165, 0.046, 0.0, 0.02, 0.188], "@Guns N' Roses": [0.529, 0.329, 0.172, 0.007, 0.0, 0.01, 0.359], "@Iron Maiden": [0.476, 0.178, 0.211, 0.013, 0.0, 0.051, 0.374], "@Jimi Hendrix": [0.585, 0.476, 0.151, 0.006, 0.0, 0.048, 0.473], "@Joe Pass": [0.558, 0.182, 0.191, 0.0, 0.0, 0.006, 0.285], "@Joe Satriani": [0.623, 0.532, 0.071, 0.009, 0.0, 0.002, 0.48], "@John Petrucci": [0.651, 0.417, 0.048, 0.017, 0.007, 0.017, 0.042], "@Led Zeppelin": [0.639, 0.479, 0.136, 0.033, 0.0, 0.066, 0.384], "@Mark Knopfler": [0.49, 0.192, 0.091, 0.001, 0.0, 0.009, 0.368], "@Metal": [0.474, 0.086, 0.169, 0.003, 0.008, 0.0, 0.393], "@Metallica": [0.621, 0.451, 0.101, 0.007, 0.102, 0.044, 0.307], "@Ozzy Osbourne": [0.583, 0.218, 0.218, 0.01, 0.006, 0.066, 0.383], "@Paco de Lucía": [0.61, 0.486, 0.242, 0.0, 0.0, 0.008, 0.45], "@Queen": [0.502, 0.167, 0.28, 0.006, 0.019, 0.005, 0.589], "@Robert Johnson": [0.575, 0.185, 0.11, 0.004, 0.0, 0.003, 0.705], "@Santana": [0.625, 0.408, 0.182, 0.059, 0.0, 0.025, 0.239], "@Stevie Ray Vaughan": [0.517, 0.236, 0.265, 0.121, 0.0, 0.043, 0.257], "@The Beatles": [0.422, 0.0, 0.231, 0.0, 0.0, 0.002, 0.817], "@Van Halen": [0.73, 0.708, 0.076, 0.016, 0.01, 0.083, 0.26], "@Wes Montgomery": [0.453, 0.091, 0.39, 0.0, 0.0, 0.01, 0.487], "@Yngwie Malmsteen": [0.588, 0.378, 0.204, 0.011, 0.0, 0.016, 0.104], "Banjo": [0.254, 0.169, 0.631, 0.005, 0.001, 0.002, 0.715], "Blues_Jazz": [0.488, 0.159, 0.238, 0.016, 0.003, 0.012, 0.421], "Bossa_Salsa": [0.515, 0.183, 0.233, 0.0, 0.006, 0.007, 0.436], "Christian": [0.495, 0.222, 0.244, 0.002, 0.01, 0.011, 0.517], "Classic": [0.548, 0.361, 0.182, 0.0, 0.0, 0.022, 0.311], "Competitions": [0.567, 0.34, 0.146, 0.005, 0.018, 0.009, 0.389], "Compositions": [0.577, 0.385, 0.139, 0.004, 0.011, 0.012, 0.468], "Country_Folk": [0.476, 0.21, 0.201, 0.004, 0.002, 0.011, 0.513], "Exercises": [0.587, 0.462, 0.156, 0.005, 0.007, 0.065, 0.24], "Extreme": [0.577, 0.394, 0.166, 0.002, 0.029, 0.02, 0.355], "Flamenco": [0.592, 0.361, 0.153, 0.0, 0.0, 0.024, 0.323], "Fusion_Alternative": [0.553, 0.314, 0.145, 0.004, 0.013, 0.021, 0.623], "Hard_Heavy": [0.572, 0.353, 0.172, 0.008, 0.038, 0.025, 0.427], "Melodic_Metal": [0.561, 0.408, 0.205, 0.005, 0.035, 0.018, 0.363], "Musical_Comedy": [0.512, 0.209, 0.181, 0.007, 0.001, 0.003, 0.55], "Neo_Metal_Indus": [0.574, 0.357, 0.137, 0.003, 0.04, 0.01, 0.579], "Other": [0.507, 0.231, 0.225, 0.004, 0.003, 0.01, 0.526], "Picking": [0.446, 0.096, 0.24, 0.002, 0.01, 0.029, 0.364], "Pop_Rock": [0.536, 0.298, 0.188, 0.009, 0.005, 0.011, 0.542], "Progressive": [0.597, 0.427, 0.149, 0.006, 0.03, 0.022, 0.284], "Punk_Grunge": [0.548, 0.286, 0.124, 0.001, 0.016, 0.002, 0.768], "Rap_Hip_Hop": [0.584, 0.488, 0.192, 0.003, 0.003, 0.016, 0.314], "Reggae": [0.632, 0.279, 0.108, 0.005, 0.0, 0.007, 0.598], "Soul_Funk": [0.569, 0.426, 0.076, 0.003, 0.003, 0.006, 0.478], "TV_Movie_Games": [0.54, 0.385, 0.203, 0.005, 0.012, 0.008, 0.318], "Traditionnal": [0.411, 0.104, 0.35, 0.0, 0.004, 0.009, 0.406], "World_Music": [0.491, 0.224, 0.245, 0.001, 0.005, 0.007, 0.414]};
 const families=[
 [/^(Blues|Jazz|Joe Pass|Django|B.B.|Stevie|Albert|Robert Johnson|Biréli|Eric Clapton|Gary Moore|Joe Bonamassa)/,'Blues_Jazz'],
 [/^(Country|Eagles|Mark Knopfler)/,'Country_Folk'],[/^(Reggae|The Police)/,'Reggae'],
 [/^(Salsa|Bossa|Merengue|Bachata|Bolero|Latin|Cumbia|Santana)/,'Bossa_Salsa'],
 [/^(Funk|Michael Jackson|Bruno Mars)/,'Soul_Funk'],[/^(Classical|Symphonic)/,'Classic'],
 [/^(Paco)/,'Flamenco'],[/^(Reggaeton)/,'Rap_Hip_Hop'],[/^(John Petrucci|Steve Vai|Joe Satriani|Jeff Beck)/,'Progressive'],
 [/^(Metal|Iron Maiden|Ozzy|AC\/DC|Randy|Zakk|Yngwie|Paul Gilbert|Van Halen|Eddie Van Halen|Extreme)/,'Hard_Heavy']
 ];
 const group=g=>families.find(a=>a[0].test(g))?.[1]||'Pop_Rock';
 // Optional bridge and solo colours. Keep the opening progression and custom selections intact.
 const colors={
   Pop_Rock:['vi IV ii V','IV iv I V','i bVI iv V','bVI bIII iv V'],
   Hard_Heavy:['vi IV I V','I bVII IV I','i bVII bVI V','iv bVI bVII i'],
   Country_Folk:['IV I ii V','vi IV I V','bIII bVII iv i','iv i V i'],
   Soul_Funk:['ii7 V7 iii7 vi7','IVmaj7 iii7 ii7 V7','i7 iv7 bVII7 bIIImaj7','iv7 i7 iv7 V7'],
   Blues_Jazz:['iii7 VI7 ii7 V7','Imaj7 vi7 ii7 V7','iv7 bVII7 bIIImaj7 V7','i7 iv7 bVImaj7 V7'],
   Bossa_Salsa:['Imaj7 VI7 ii7 V7','IVmaj7 iii7 ii7 V7','i7 iv7 bVII7 bIIImaj7','iv7 bIIImaj7 bVImaj7 V7'],
   Reggae:['I ii vi V','IV V iii vi','i bVII iv i','iv i bVI bVII'],
   Rap_Hip_Hop:['vi IV iii V','I iii vi IV','i iv bVI bVII','i bIII bVII iv']
 };
 const api=D.expression18={};
 api.family=group;
 api.progressions=(style,g,mode)=>{
   const list=style.progs.filter(p=>p.m===mode&&p.use.split(' ').includes(g)), name=style.sourceGenre||Object.keys(D.STYLES).find(k=>D.STYLES[k]===style);
   if(!style.ref)D.phrasePalette.extend(list,name,group(name),g,mode,style);
   if(!name||!['bridge','solo'].includes(g)||style.classical||style.band||style.profile?.christmas||name==='Blues')return list;
   const variants=colors[group(name)];if(!variants)return list;
   for(const c of variants.slice(mode==='minor'?2:0,mode==='minor'?4:2)){
     if(!list.some(p=>p.c===c))list.push({n:'Contrast · '+c,c,m:mode,use:g});
   }
   return list;
 };
 api.shape=(song,opts,specs,st)=>{
   let seed=(opts.seed|0)^0x4d318;
   const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
   const genre=opts.genre, family=group(genre), hero=D.legends?.HEROES[opts.melody?.hero]?.name;
   let [off,short,long,bend,palm,legato,chords]=data['@'+hero]||data['@'+genre]||data[family]||data.Pop_Rock;
   const leadStats=D.phrasePalette.hero(opts);
   if(leadStats) {
     long=.6*long+.4*leadStats.long;legato=.6*legato+.4*leadStats.leg;
     bend=.6*bend+.4*leadStats.bend;
   }
   const beat=D.beatTicks(song),bar=D.barTicks(song), patterns=new Map(song.patterns.map(p=>[p.id,p]));
   const uses=new Map(),seen=new Set();
   for(const t of song.tracks)for(const c of t.clips)uses.set(c.patternId,(uses.get(c.patternId)||0)+1);
   const roleOf=new Map(specs.map(sp=>[sp.id,sp.role]));
   for(const t of song.tracks){
     const role=roleOf.get(t.styleTrack);
     if(['vocal','choir'].includes(role)||t.lyrics||t.params?.vv||/choir|vocal|singer/i.test(t.name))continue;
     const solo=role==='melody'||role==='horns', bass=role==='bass';
     for(const c of t.clips){
       const p=patterns.get(c.patternId);if(!p||seen.has(p))continue;
       seen.add(p);
       const sec=song.sections.find(x=>x.start*bar<=c.start&&c.start<(x.start+x.length)*bar);
       const rise=sec?((c.start/bar-sec.start)+.5)/sec.length:0;
       const arc=(/chorus|solo/i.test(sec?.type)?1.027:/verse|intro/i.test(sec?.type) ? .968 : 1)*(1+.045*Math.sin(Math.PI*rise));
       if(p.drum?.rows){
         for(const [row,steps] of Object.entries(p.drum.rows)){
           if(!/hh|ride|shaker|tamb|conga/i.test(row))continue;
           steps.forEach((v,i)=>{if(v>0&&v<=1)steps[i]=Math.min(1,v*arc*(i%beat===0?1.04:.88+off*.16)*(.97+.06*rand()));});
         }
         continue;
       }
       if(!p.notes?.length)continue;
       const line=p.notes.slice().sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
       const unique=uses.get(p.id)===1 && c.len===p.length;
       for(let i=0;i<line.length;i++){
         const n=line[i], prev=line[i-1], next=line[i+1], tech=n.tech||{};
         const last=!next||next.start>=n.start+n.dur+beat/2;
         const strong=n.start%beat===0, at=c.start+n.start;
         const accent=strong?1.025: .89+off*.18;
         if(n.vel>1)n.vel=Math.max(1,Math.min(127,Math.round(n.vel*arc*accent*(.975+rand()*.05)*(solo&&last?1.035:1))));
         if(st.jsTheme && t.styleTrack==='lead')continue;  // the phrase owns rests, accents and legato links
         if(st.classical||n.tie||next?.tie||Object.keys(tech).some(k=>tech[k])||prev?.start===n.start||next?.start===n.start)continue;
         if(solo&&t.type==='guitar'){
           const space=Math.min(p.length-n.start,(next?.start??p.length)-n.start);
           if(last && n.dur>=beat/2 && space>n.dur && rand()<.35+long)
             n.dur=Math.max(n.dur, Math.min(space,n.dur+beat/2));
           if(last&&n.dur>=beat&&opts.melody?.vibrato&&rand()<Math.min(.55,legato+4*bend+.1))
             n.tech={...tech,vib:true};
         }
         if(!solo&&t.type==='guitar'&&family==='Hard_Heavy'&&n.pitch<54&&n.dur<=beat/2&&rand()<Math.min(.45,palm*2))
           n.tech={...tech,pm:true};
         // Interior repeats only. Resolve by step into the next bass tone or answer the riff
         // on the same string, using only a pitch in the sounding chord.
         if(!unique||strong||!prev||!next||prev.pitch!==n.pitch||prev.start+prev.dur>n.start+.001||n.start+n.dur>next.start+.001)continue;
         if(!bass&&t.type!=='guitar')continue;
         if(rand()>(bass ? .35 : solo ? .24 : .12)*(1+short-chords*.4))continue;
         const mark=song.chords.findLast(x=>x.tick<=at),ch=mark&&D.parseChord(mark.name);
         if(!ch?.intervals)continue;
         const moves=[-2,2,-3,3,-4,4,-5,5].filter(d=>ch.intervals.some(v=>(v+ch.root-n.pitch-d)%12===0));
         if(bass)moves.sort((a,b)=>Math.abs(next.pitch-n.pitch-a)-Math.abs(next.pitch-n.pitch-b));
         for(const delta of moves){
           const pitch=n.pitch+delta;
           if(bass&&(pitch<28||pitch>55||Math.abs(pitch-next.pitch)>5))continue;
           if(!bass&&(!Number.isFinite(n.fret)||n.fret+delta<0||n.fret+delta>21||Math.abs(next.pitch-pitch)>7))continue;
           const pos=bass?D.autoFretBass(pitch):{string:n.string,fret:n.fret+delta};
           if(!pos||pos.fret<0)continue;
           Object.assign(n,{pitch,string:pos.string,fret:pos.fret});break;
         }
       }
     }
   }
 };
})(window.SDAW);
