/* Live band: guide-tone comping, walking lines, kit orchestration and solos.
 * Pattern timing is written on the project's grid, with playback swing once.
 */
(function(D){
  'use strict';
  const J=D.jazzStudio, SG=D.songgen, {nearest,pc,clip}=J;
  const owned=new Set(['lead','guitar','piano','drums','bass','sax','trumpet']);
  J.writes=function(o,st,sp) {
    if (!J.eligible(o,st)||!owned.has(sp.id))return false;
    if(sp.id==='lead'&&(o.melody?.hero==='off'||SG.planActive(o.leadPlan)))return false;
    const play=o.tracks?.[sp.id]?.play;
    return !play||play===sp.play;
  };
  // Stable pair of guide tones, moving to the nearest inversion on each change.
  // The pianist may omit the root if covered by the bassist. The top extension
  // should stay under the solo whenever possible.
  function keys(c,ch,at,dur,vel) {
    const {state,j}=c;
    const col=ch.colours, candidates=[];
    const modal=j.form==='modal';
    const aim=modal?[50,55,60,65]:c.noBass?[40,50,55,62]:[50,54,59,64];
    const old=state.chord||aim;
    for(let n=c.noBass?34:44;n<=58;n++) {
      if(c.noBass?pc(n)!==ch.rootBass:!ch.guides.includes(pc(n)))continue;
      const v=[n];
      function add(p) {
        if(v.length>=3) {
          const pcs=v.map(pc);
          const top=v.at(-1);
          let cost=v.reduce((s,q,k)=>s+Math.abs(q-(old[k]??aim[k]))*.52+Math.abs(q-aim[k])*.35,0);
          cost+=ch.guides.filter(x=>!pcs.includes(x)).length*6;
          if(col.length&&!col.some(x=>pcs.includes(x)))cost+=c.final?15:6;
          if (v.length<4&&ch.pcs.length>=4)cost+=c.final?9:1.4;
          if(top>65&&!c.final)cost+=(top-65)*1.6;
          if(modal)for(let i=1;i<v.length;i++)cost+=Math.abs(v[i]-v[i-1]-5);
          candidates.push({v:v.slice(),cost});
          if(v.length===4)return;
        }
        for(let q=p+(p<44?7:3);q<=Math.min(71,p+(p<44?14:8));q++){
          if (!ch.pcs.includes(pc(q))||v.some(x=>pc(x)===pc(q)))continue;
          v.push(q);add(q);v.pop();
        }
      }
      add(n);
    }
    let shape=candidates.sort((a,b)=>a.cost-b.cost)[0]?.v;
    if(!shape){
      shape=[nearest(ch.pcs,48,43,53)];
      for(let k=1;k<3;k++)shape.push(nearest(ch.pcs,shape[k-1]+5,shape[k-1]+2,shape[k-1]+12));
    }
    state.chord=shape;
    return shape.map((pitch,i)=>({pitch,start:at,dur,vel:vel+(i===shape.length-1?4:-2),voice:0,tech:{}}));
  }
  function comp(c) {
    const {j,k,R,h,b,role,sec,final,state}=c;
    const guitar=c.track.type==='guitar', sparse=c.secondComp;
    const latin=/bossa|samba|med/.test(j.pulse);
    let slots;
    if(final)slots=[0];
    else if (j.pulse==='pompe'||j.pulse==='four')slots=[0,4,8,12];
    else if(j.pulse==='clave')slots=k%2?[0,2,6,10,12,14]:[0,3,6,8,10,14];
    else if(latin)slots=k%2?[2,6,8,14]:j.pulse==='samba'?[0,3,6,9,12,14]:[0,6,8,14];
    else if(/funk|soul|fusion/.test(j.pulse))slots=R.pick([[0,3,6,10,14],[2,6,9,12],[0,6,8,11,14],[0,5,7,10,12]]);
    else if(/noir|ballad|cool|smooth/.test(j.pulse))slots=R.pick([[0,8],[0,10],[2,8,14],[0,6,12]]);
    else if(j.pulse==='modal')slots=R.pick([[0,6,10],[2,8],[0,10,14],[2,6,12]]);
    else slots=R.pick([[0,6,10],[4,10],[2,8,14],[0,6,12],[2,6,10],[0,4,10,14],[0,10]]);
    if(!final&&sparse) {
      const main=role==='piano'?k%4<2:k%4>=2;
      if(!main)slots=R.chance(.5)?[]:[R.pick([2,10,14])];
    }
    if (!final&&sec.type==='outro'&&k===sec.length-2)slots=[0,6,8,12];
    if (!final&&c.noBass&&!slots.includes(0))slots.unshift(0);
    const out=[],events=[];
    for(let i=0;i<slots.length;i++) {
      const at=slots[i], change=at<8&&h(b*16+8)!==h(b*16);
      let ch=h(b*16+at),end=Math.min(slots[i+1]??16,change?8:16);
      if(!final&&at===14&&b<c.song.bars-2&&(!c.noBass||!guitar)&&R.chance(latin?.82:.45))ch=h((b+1)*16);
      const strong=at%4===0, chop=/pompe|four/.test(j.pulse);
      const vel=clip(Math.round((final?75:sparse?53:61)+R.int(-4,5)+(chop&&at%8===4?12:0)+(strong?0:4)),36,90);
      const dur=final?16:Math.min(end-at,chop?2:/ballad|noir|smooth/.test(j.pulse)?8:latin?3:2);
      if(guitar) {
        const p=nearest(ch.colours.length&&final?ch.colours:ch.pcs,state.high??63,58,70);
        state.high=p;
        const top={pitch:p,dur,vel,tech:chop?{stacc:true}:{}};
        let bass=c.noBass&&at%8===0?{pitch:nearest([ch.rootBass],46,40,55),dur,vel:vel-4,tech:top.tech}:null;
        events.push({ch,at,top,bass,fingers:final||chop?4:3,final});
      }else if(j.pulse==='clave'&&!final){
        const pitch=nearest(ch.pcs,[56,64,58,60,65,59][i%6],49,69);
        out.push({pitch,start:at,dur,vel,voice:0,tech:{}});
        if(i%2===0)out.push({pitch:pitch-12,start:at,dur,vel:vel-5,voice:0,tech:{}});
      }else out.push(...keys(c,ch,at,dur,vel));
    }
    return guitar?J.finger(events,state):out;
  }
  function kit(c) {
    const {j,R,k,b,sec,final}=c, rows={};
    D.DRUM_ROWS.forEach(r=>rows[r.id]=new Array(16).fill(0));
    const hit=(name,steps,level)=>{
      for (const i of steps)rows[name][i]=Math.max(rows[name][i],clip(level+R.range(-.039,.039),.06,.98));
    };
    if(final) {
      hit('kick',[0],.74);hit(/noir|ballad|cool/.test(j.pulse)?'ride':'crash',[0],.56);
      return rows;
    }
    const soft=/ballad|noir|cool|vocal/.test(j.pulse), latin=/bossa|samba|med/.test(j.pulse);
    const fill=k===sec.length-1, develop=sec.type==='solo',down=sec.type==='intro'&&k===0;
    if (latin) {
      hit('hhc',[0,2,4,6,8,10,12,14],.21); hit('hhc',[4,12],.4);
      hit('kick',j.pulse==='samba'?[0,6,8,14]:[0,8],.43);
      hit('snare',k%2?[4,8,14]:[0,6,12],.32);
      if(j.pulse==='samba'){hit('perc',[2,6,10,14],.27);hit('floor',[4,12],.34);}
    } else if(j.pulse==='clave'){
      hit('perc',b%2?[4,8]:[0,6,12],.62);
      hit('tom1',[2,7,10],.32);hit('tom2',[12,14],.45);
      hit('kick',[0,6,8,12],.52);hit('hhc',[4,12],.44);
      hit('bell',b%2?[0,3,6,8,12,14]:[0,4,6,10,12],.38);
    } else if(/funk|fusion|smooth|soul/.test(j.pulse)){
      const pocket=c.theme.pick%3;
      hit('kick',[[0,6,8,11],[0,3,6,10],[0,7,8,14]][pocket],.72);
      hit('snare',[4,12],.72);if(R.chance(.74))hit('snare',R.pick([[3,10],[7,15],[9,11]]),.22);
      hit('hhc',[0,2,4,6,8,10,12,14],.39);hit('hhc',[0,4,8,12],.55);
      if(k%2===1&&R.chance(.72)){rows.hhc[14]=0;hit('hho',[14],.43);}
      if(j.pulse==='funk'||j.pulse==='fusion')hit('hhc',[3,7,11],.21);
    }else{
      // Ride skip, foot hi-hat on 2 and 4. Leave holes for the soloist.
      hit('ride',[0,4,8,12],soft?.32:.49);
      hit('ride',soft?R.pick([[6],[14],[6,14]]):R.pick([[6,14],[6,14],[2,6,14],[6,10,14]]),soft?.21:.34);
      hit('hhc',[4,12],soft?.33:.48);
      hit('kick',down?[0]:soft?[0,8]:[0,4,8,12],soft?.21:.29);
      if(!down&&R.chance(soft?.44:.84))hit('snare',R.pick([[6],[10,14],[2,10],[4,10],[6,8,14],[2,12]]),soft?.24:.35);
      if(j.pulse==='shuffle'){hit('snare',[4,12],.47);hit('kick',[0,8],.5);}
      if(develop&&!soft&&k%4===2)hit('kick',R.pick([[6],[10],[14]]),.56);
    }
    if (develop && k===0&&!soft) hit('crash',[0],.39);
    if (fill && !soft && sec.type!=='outro') {
      const style=R.int(0,3);
      if(style===0){hit('snare',[10,12,14],.51);hit('kick',[14],.58);}
      if(style===1){hit('snare',[8,10],.47);hit('tom1',[12],.55);hit('floor',[14],.58);}
      if(style===2){hit('kick',[8,14],.60);hit('snare',[12,13],.54);}
      if(style===3){hit('snare',[10],.48);hit('floor',[12],.56);hit('bell',[14],.45);}
    }
    if (sec.type==='outro'&&k===sec.length-2) {
      for (const row of Object.values(rows))row.fill(0,13);
      hit('snare',[12],.48);
    }
    return rows;
  }

  function plan(song,o,j,secs,players) {
    const R=J.roll(o,'stage|'+j.id);
    const has=id=>players.includes(id);
    const horns=['sax','trumpet'].filter(has);
    const guitarist=has('lead')?'lead':has('guitar')?'guitar':null;
    const possible=[guitarist, ...horns, 'piano','bass'].filter((id,i,a)=>id&&has(id)&&a.indexOf(id)===i);
    const other=possible.filter(x=>x!==guitarist&&x!=='bass');
    const featured=!j.artist&&horns.length&&R.chance(j.id==='smooth'?.63:.18)?R.pick(horns):guitarist||possible[0];
    const order=[guitarist||featured,...other];
    if(other.length>1&&R.chance(.5))order.splice(1,other.length,...other.slice().reverse());
    if(has('guitar')&&has('lead')&&(!has('bass')||j.id==='duo'))order.push('guitar');
    if(has('bass')&&(R.chance(.25)||order.length===1&&has('drums')&&R.chance(.4)))order.push('bass');
    const turns=[...new Set(order)].filter(Boolean);
    let cursor=0;
    const bars=[];
    const intro=R.pick(['pickup','harmony','pickup','conversation']);
    for(const sec of secs){
      const trading=sec.name.includes('Trading');
      const block=trading?4:j.form==='blues'?12:8;
      for(let k=0;k<sec.length;k++) {
        const b=sec.start+k;
        let front=featured;
        if(sec.type==='solo'){
          if(k%block===0)cursor++;
          front=turns[(cursor-1)%turns.length];
        } else if(sec.type==='intro'&&!j.solo&&intro!=='pickup'&&k<2) {
          front=intro==='harmony'&&has('piano')?'piano':other[0]||featured;
        } else if(!j.solo&&/bridge|head b/i.test(sec.name)&&other.length) {
          front=k<4?(other.find(v=>v!==featured)||featured):featured;
        } else if(!j.solo&&/Head A2/.test(sec.name)&&horns.length&&horns[0]!==featured)front=horns[0];
        if(b===song.bars-1)front=guitarist||featured;
        const answer=horns.filter(v=>v!==front);
        const reply=answer.length?answer[Math.floor(b/4)%answer.length]:null;
        bars.push({sec,k,b,front,reply,final:b===song.bars-1});
      }
    }
    return {bars,turns,intro,featured};
  }
  function handle(c) {
    const {role,sec,k,j,final,front,reply}=c;
    const solo=sec.type==='solo';
    if(role==='drums')return kit(c);
    if(role===front) return J.lead(c,role,solo);
    if(role==='bass')return J.bass(c).map(n=>({pitch:n.pitch,start:n.at,dur:n.dur,vel:n.vel,tech:n.tech,voice:0}));
    if(role==='piano'||role==='guitar'||role==='lead'&&(!c.has('piano')&&!c.has('guitar')||k%4===1||final))return comp(c);
    if(role==='trumpet'||role==='sax'){
      if(final) {
        const h=c.h(c.b*16),pitch=nearest(h.pcs,role==='sax'?58:70,role==='sax'?50:63,role==='sax'?64:80);
        return [{pitch,start:0,dur:16,tech:{},vel:64,voice:0}];
      }
      if(c.busy?.length||solo&&k%8!==7)return [];
      if(role===reply&&k%4===3) {
        const ans=J.lead({...c,busy:[[0,7]]},role,false);
        if(ans.length)return ans;
        const h=c.h(c.b*16+8);
        return [{pitch:nearest(h.guides,role==='sax'?63:71,53,78),start:10,dur:4,tech:{},vel:74,voice:0}];
      }
      if(!solo&&['hard','bop','clave','four'].includes(j.pulse)&&k%4===0&&sec.type!=='intro')
        return J.lead({...c,harmony:true},role,false);
    }
    return [];
  }
  // Clean, neck-position rigs. The archtop response comes from the existing
  // DI banks. A saved project stores knob values, never a rendered guitar.
  J.tones=function() {
    const base={engine:'Real samples',sampleLib:GL.libValue('hollow','bng-black'),ampModel:'NAM · Roland JC-120',
      pickupSel:'Neck',gain:2,sampleStart:19,sampleFade:12,strumSpeed:9,sampleRelease:.048,sampleTone:-.83,
      highCut:2900,releaseTime:123,humanTime:3,humanVel:.09,eqLowMid:1.5,eqMid:-1,eqUpMid:-6,eqPres:-6,eqAir:-6,
      toneKnob:4.2,comp:.25,reverbType:'Room',reverbMix:.13,harshCut:.45,harshFreq:2650,lowCut:65,
      master:6,vibDepth:14,vibDelay:.30,sampleVelCurve:.62};
    return [['Velvet · fingerstyle',{}],['Thumb · octaves',{sampleStart:19,sampleFade:11,sampleTone:-.92,highCut:3100,eqMid:1.5}],
      ['Club · single lines',{sampleLib:'Built-in',sampleStart:11,sampleFade:6,highCut:4250,eqUpMid:-2.5,sampleTone:-.63}],
      ['Midnight · ballad',{reverbMix:.18,releaseTime:155,sampleFade:12,highCut:3150}]]
      .map(([name,diff],i)=>({id:'jazz60-'+i,name,group:'Jazz · Hollow body',diff:{...base,...diff}}));
  };
  J.arrange=function(song,o,st,secs,specs) {
    const j=st.jazz;
    if(!song.gen.jazz||!J.eligible(o,st))return;
    const gen=song.gen.jazz;
    const hero=gen.artist==='auto'||!gen.artist?J.roll(o,'player').pick(j.heroes):gen.artist;
    gen.artist=hero;
    const h=J.timeline(song), theme=J.theme(o,j,hero);
    const cast=specs.filter(sp=>J.writes(o,st,sp)).map(sp=>sp.id);
    const has=id=>song.tracks.some(t=>t.styleTrack===id);
    const {bars,intro,featured}=plan(song,o,j,secs,cast);
    const singer=song.tracks.find(t=>t.styleTrack==='vox');
    const sung=Array.from({length:song.bars},()=>[]);
    if(singer)for (const note of D.store.trackNotes(singer)) {
      const left=note.start-.5,right=note.start+note.dur+.5;
      for(let b=Math.max(0,Math.floor(left/16));b<=Math.min(song.bars-1,Math.floor(right/16));b++)
        sung[b].push([left-16*b,right-16*b]);
    }
    gen.featured=featured; gen.intro=intro;
    gen.turns=bars.filter(a=>a.sec.type==='solo'&&(!a.k||a.front!==bars[a.b-1]?.front))
      .map(a=>({bar:a.b+1,track:a.front}));
    gen.theme={pulse:theme.a,response:theme.b,contour:theme.normal};
    song.title=o.genre+' · '+j.name;
    const harmony=cast.filter(id=>id==='guitar'||id==='piano');
    const byId=new Map(song.tracks.map(t=>[t.styleTrack,t]));
    // Preserve a part explicitly assigned through the lead plan or a per-track
    // playing option. Instrument substitutions and all extra chairs remain editable.
    const removed=new Set();
    for (const role of cast) {
      const track=byId.get(role),state={};
      if(!track)continue;
      for(const cl of track.clips)removed.add(cl.patternId);
      track.clips=[];
      if(track.engine==='rig'&&track.params.rig==='hollow'&&!o.tracks?.[role]?.manualRig&&
         (!o.tracks?.[role]?.fx||o.tracks[role].fx==='Jazz Clean')){
        const p=J.tones()[/noir|ballad/.test(j.pulse)?3:hero==='wes'?1:j.solo||hero==='joepass'?0:2];
        if(hero==='metheny')Object.assign(p.diff,{chorusMix:.14,chorusDepth:.25,reverbMix:.19});
        D.guitarRig.setDiff(track,p.diff,'hollow');track.rigFx=p.name;
      }
      if(j.solo){track.pan=0;track.name=j.name;}
      const cache=new Map();
      let last;
      for(const a of bars){
        const {sec,b,k,front}=a;
        const busy=sung[b].length?sung[b]:null;
        const c={...a,song,o,j,h,theme,hero,track,state,last,role,has,R:J.roll(o,role+'|'+b),
          busy,noBass:!has('bass')||front==='bass',
          noComp:!harmony.some(x=>x!==front),secondComp:harmony.filter(v=>v!==front).length>1};
        const content=handle(c);
        const drums=role==='drums';
        if(!drums&&!content.length)continue;
        if(!drums){
          content.sort((a,b)=>a.start-b.start||a.pitch-b.pitch);
          last=content.at(-1).pitch;
          if(track.type==='bass'||track.type==='guitar'&&content.some(n=>n.fret==null))D.fixStrings(content,track.type);
        }
        const key=sec.name+'|'+JSON.stringify(content);
        let p=cache.get(key);
        if(!p){
          const label=sec.type==='solo'&&front===role?track.name+' · '+sec.name:sec.name;
          p=D.makePattern(drums?'drums':'notes',label+' · '+(k+1),16,song.sections.find(x=>x.start===sec.start)?.color||track.color);
          if(drums)p.drum.rows=content;
          else p.notes=content.map(n=>({...n,id:D.uid('n')}));
          song.patterns.push(p);
          cache.set(key,p);
        }
        track.clips.push({id:D.uid('clp'),kind:'pattern',patternId:p.id,start:b*16,len:16});
      }
    }
    const live=new Set(song.tracks.flatMap(t=>t.clips.map(c=>c.patternId)));
    song.patterns=song.patterns.filter(p=>!removed.has(p.id)||live.has(p.id));
  };
})(SDAW);
