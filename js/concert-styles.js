/* ScoreDAW • Concert repertoire. Uses the standard harmony, form, pattern and instrument editors. */
(function(D){
  'use strict';
  const S=D.symphonic, chars=S.CONFIG.characters;
  function sym(id,base,n,d,params,voice) {
    const c=chars[id]={...chars[base],...params,n};
    S.style.types[id]={n,d,w:1,set:{mode:c.minor>.5?'minor':'major',tempo:c.tempo,
      profile:{symphonic:true,character:id,name:n,lead:'auto',interaction:'solo',concertVoice:voice},
      structures:S.forms}};
  }
  sym('belcanto','romantic','Opera · Bel canto','A legato Rock Singer · D26 aria with turns, breaths and a decorated reprise.',{tempo:[52,104,74],meters:[['4/4',2],['6/8',1]],presets:[['strings-winds',2],['romantic',1]],
    leads:['oboe','clarinet','violin'],styles:['lyrical','expressive'],forms:[['Standard',3],['Arch',1]]},'aria');
  sym('zarzuela','spanish','Spanish theatre · Zarzuela','A dance pulse, a copla and answering vocal line over Spanish harmonies.',{
    tempo:[84,152,112],presets:[['spanish',1]],meters:[['6/8',2],['3/4',1]],forms:[['Rondo',2],['Standard',1]],
    harmony:['spanish','classical'],leads:['guitar','clarinet','oboe','trumpet']},'duet');
  sym('ballet','waltz','Dance · Romantic ballet','A dance in three with harp, woodwind and string variations.',{
    tempo:[88,160,126],minor:.4,meters:[['3/4',1]],presets:[['romantic',3],['strings-harp',2]],
    leads:['flute','violin','oboe','clarinet'],styles:['lyrical','virtuoso'],forms:[['Waltz',3],['Arch',1]],
    tex:{...chars.waltz.tex,strings:['pizz','arpeggio','sustain'],winds:['staccato','arpeggio','sustain']}});
  sym('celloconcerto','pianoconcerto','Concerto · Cello and orchestra','Solo cello with orchestral responses and a cadenza.',{
    tempo:[56,132,84],soloist:'cello',soloStyle:'virtuoso',leads:['cello'],big:['violin','horn','oboe'],
    presets:[['chamber',3],['romantic',2]],forms:[['Concerto',1]],meters:[['4/4',2],['3/4',1]],
    arcs:[{intro:'tutti',verse:'solo',pre:'chamber',chorus:'tutti',bridge:'solo',solo:'cadenza',outro:'climax'}]});
  sym('choral','handel','Choral · Sacred chorus','Four written choral parts, alternating chorale and antiphonal responses.',{
    tempo:[60,112,86],presets:[['baroque',1]],meters:[['4/4',1]],forms:[['Standard',1]],minor:.2},'satb');
  sym('requiem','dark','Sacred · Requiem','Four-part SATB ensemble with staggered entrances, low strings and a quiet closing prayer.',{
    tempo:[48,90,64],minor:1,presets:[['baroque',1],['romantic',1]],meters:[['4/4',1]],forms:[['Standard',1]],
    leads:['cello','horn','oboe'],emotions:[['character',1]],styles:['lyrical','simple'],
    arcs:[{intro:'calm',verse:'strings',pre:'build',chorus:'climax',bridge:'calm',solo:'chamber',outro:'calm'}]},'requiem');

  const H=D.classical.helpers, pc=p=>(p%12+12)%12;
  function degrees(scale,root,lo,hi) {
    const tones=[];
    for(let p=lo;p<=hi;p++)if(scale.includes(pc(p)))tones.push(p);
    const index=tones.indexOf(H.nearest(root,scale,lo,hi));
    return i=>tones[Math.max(0,Math.min(tones.length-1,index+i))];
  }
  function note(at,dur,pitch,vel,voice=1,tech={}){return {at,dur,pitch,vel,voice,tech};}

  // A subject, dominant answer and countersubject enter one bar apart.
  // The development inverts the theme. The last return uses overlapping entries.
  function fugue(song,opts,sections,tracks,read,B){
    const theme=opts.seed%2?[0,2,1,0,4,3,2]:[0,1,2,4,3,1,2];
    const scale=H.barScale(opts.mode,opts.key,[]);
    sections.forEach((s,si)=>{
      for(let b=0;b<s.length;b++) {
        const tick=(s.start+b)*B,ch=read(tick),pcs=ch.intervals.map(v=>pc(v+ch.root));
        tracks.forEach((t,i)=>{
          if(si===0 && b<i)return;
          const lo=[60,55,48,36][i],hi=lo+23,base=H.nearest(lo+8,[opts.key],lo,hi);
          const answer=i%2===1,inv=s.type==='bridge',stretto=s.type==='chorus';
          const subject=(b%tracks.length===(inv?tracks.length-1-i:i)) || (stretto&&b===0);
          const n=[],dur=B/8;
          if(s.type==='outro'&&b===s.length-1)n.push(note(0,B,H.nearest(base,[pcs[[0,2,1,0][i]]??pcs[0]],lo,hi),68));
          else if(subject){
            const deg=degrees(scale,H.nearest(base,[pc(opts.key+(answer?7:0))],lo+4,hi-5),lo,hi);
            const offset=stretto&&b===0?i*dur:0;
            theme.forEach((v,j)=>{
              const at=offset+[0,2,3,4,5,6,7][j]*dur;
              if(at<B)n.push(note(at,j?dur:2*dur,deg(inv?-v:v),j?87:97));
            });
          }else{
            const dir=(i+b)%2?-1:1;
            for(let j=0;j<4;j++){
              const pitch=H.nearest(base+dir*(3-2*j),j%2?scale:pcs,lo,hi);
              n.push(note(j*2*dur,2*dur,pitch,63+j%2*6));
            }
          }
          H.assignPart(t,n,song,s,b,B);
        });
      }
    });
  }
  // Replace just the generated bars of the featured instrument. Additional
  // instruments and their manual settings still use the chamber arranger.
  function chamber(song,opts,style,sections) {
    const id=style.type, B=D.barTicks(song), read=H.chordReader(song,opts);
    const ids={fugue:['violin','violin2','viola','cello'],latinGuitar:['guitar'],virtuosoPiano:['piano']}[id];
    if(!ids)return;
    const tracks=ids.map(id=>song.tracks.find(t=>t.styleTrack===id)).filter(Boolean);
    if(!tracks.length)return;
    const discard=new Set(tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
    song.patterns=song.patterns.filter(p=>!discard.has(p.id));
    tracks.forEach(t=>t.clips=[]);
    if(id==='fugue')return fugue(song,opts,sections,tracks,read,B);
    const guitar=id==='latinGuitar', t=tracks[0];
    sections.forEach(s=>{
      for(let b=0;b<s.length;b++){
        const ch=read((s.start+b)*B),pcs=ch.intervals.map(v=>pc(v+ch.root));
        const end=s.type==='outro'&&b===s.length-1, n=[];
        if(guitar){
          // Alternating bass and syncopated upper strings, shifting 6/8 against 3/4.
          const shape=H.guitarShape(ch,5);
          const pluck=(at,dur,idx,vel)=>{const q=shape[Math.min(idx,shape.length-1)];n.push({...note(at,dur,q.pitch,vel,idx===0?2:1),...q});};
          if(end)shape.forEach((_,i)=>pluck(0,B,i,75));
          else {
            const index=(b+opts.seed)%2?[0,3,2,4,1,3]:[0,4,2,1,3,4];
            index.forEach((v,j)=>pluck(j*B/6,B/6,v,j%3===0?88:66));
            if(b%2)pluck(B/2,B/3,0,78);
            H.letRing(n,B);
          }
        }else{
          const root=H.nearest(42,[ch.root],31,53);
          const bass=degrees(pcs,root,30,65), treble=degrees(pcs,72,59,94);
          const rapid=['bridge','solo','chorus'].includes(s.type);
          if(end){[root,root+12,treble(-1),treble(0),treble(1)].forEach((p,j)=>n.push(note(0,B,p,80,j<2?2:1)));}
          else {
            const left=[0,2,4,5,6,4,3,2];
            left.forEach((v,j)=>n.push(note(j*B/8,B/8,bass(v),j%4?58:76,2)));
            const figure=rapid?[0,1,2,3,4,3,1,2,3,4,5,4,3,2,1,0]:[1,2,3,1,0,2];
            let at=0;
            figure.forEach((v,j)=>{
              const dur=rapid?B/16:B*[3,1,2,1,3,2][j]/12;
              const p=treble(v+(b%3)-2);
              n.push(note(at,dur,p,80+Math.round(17*Math.sin(Math.PI*at/B))));
              if(rapid&&j%4===0&&p>=72)n.push(note(at,dur,p-12,70));
              at+=dur;
            });
          }
        }
        H.assignPart(t,n,song,s,b,B);
      }
    });
    D.fixSongStrings(song);
  }

  function voices(song,opts,style,sections){
    const kind=style.profile.concertVoice;
    if(!kind||opts.chamber?.concertVoice==='off')return;
    const choir=kind==='requiem'||kind==='satb', duet=kind==='duet';
    const B=D.barTicks(song),read=H.chordReader(song,opts);
    song.tracks.forEach(t=>t.vol*=choir?.62:.55);
    // Keep the existing polyphonic ensemble as a pad. Each solo line is a D26 part.
    for(const v of (duet?['call','response']:[choir?'choir':'aria'])){
      const vowel=kind==='requiem'?'o':'a';
      const item=choir?D.vozViva.choirItem(vowel):D.vozViva.items[0];
      const label=choir?'SATB Choir':duet?(v==='call'?'Rock Singer · D26 · Copla':'Rock Singer · D26 · Response'):'Rock Singer · D26 · Aria';
      const t=D.makeTrack(item,label);
      t.styleTrack='concert-'+v;t.vol=choir?.75:.84;t.pan=duet?(v==='call'?-.12:.12):0;
      if(!choir)t.params.vv={...t.params.vv,vowel};
      song.tracks.push(t);
      sections.forEach(s=>{
        if(s.type==='intro'||s.type==='solo'||(s.type==='outro'&&!choir))return;
        for(let b=0;b<s.length;b++){
          if(duet && s.type!=='chorus' && (b%4<2)!==(v==='call'))continue;
          const ch=read((s.start+b)*B),pcs=ch.intervals.map(x=>pc(x+ch.root)).slice(0,3),n=[];
          const swell=s.type==='chorus'?96:s.type==='outro'?54:76;
          if(choir){
            const low=kind==='requiem'&&b%4===0&&s.type==='verse';
            const voices=[0,1,2,0].map((d,j)=>H.nearest([71,64,56,46][j],[pcs[d%pcs.length]],...[ [65,77],[58,70],[50,62],[40,52] ][j]));
            for(let j=1;j<4;j++)if(voices[j]>=voices[j-1])voices[j]-=12;
            voices.forEach((pitch,j)=>{
              const onset=low?(3-j)*B/8:0;
              const split=kind==='satb'&&s.type!=='outro'&&b%2===1;
              const pause=b%2===1?Math.min(2,B/6):.5;
              n.push(note(onset,(split?B/2:B)-onset-pause,pitch,swell-j*3,j+1));
              if(split)n.push(note(B/2,B/2-pause, H.nearest(pitch+(j%2?2:-2),pcs,pitch-4,pitch+4),swell-9,j+1));
            });
          }else{
            const lo=v==='call'?51:61,hi=v==='call'?68:v==='response'?75:76;
            const target=H.nearest(lo+7+(s.type==='chorus'?4:0)+b%3,pcs,lo,hi);
            const pitch=degrees(H.barScale(opts.mode,opts.key,pcs),target,lo,hi);
            const fig=b%4===3?[[0,0,10]]:duet?[[0,0,3],[3,1,1],[4,2,2],[6,0,4],[10,-1,1]]:
              [[0,0,5],[5,1,1],[6,2,1],[7,1,1],[8,0,3]];
            fig.forEach(([a,d,len])=>n.push(note(B*a/12,B*len/12,pitch(d),swell+(a?0:6))));
          }
          H.assignPart(t,n,song,s,b,B);
        }
      });
    }
  }
  D.concert={chamber,voices};
})(window.SDAW);
