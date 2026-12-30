/* Musical vocal arc: restrained verse, build, one climax and release.
 * All words remain aligned. Original note values are retained for reversible changes.
 */
(function (D) {
  'use strict';
  const V = D.vocalArc = {};
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const copy = value => JSON.parse(JSON.stringify(value));
  const kind = section => section.type || D.autogen.sectionType(section.name) || 'verse';
  const modes = [['off','Original interpretation'],['natural','Natural build and release'],['dramatic','Dramatic climax']];
  // 0.1.12 · register arc of a rock singer (casting of js/rock-voices.js): where the verses sit in the range,
  // how much the pre-chorus climbs, how much higher later choruses sing, and the shortest climax hold (bars).
  const ROCK_ARC = { firstVerse: 0.29, laterVerse: 0.34, preClimb: 3, laterChorus: 1, peakLift: 2, minHoldBars: 1.25, dramaticHoldBars: 1.6, reserve: 1 };
  function nearest(target, pcs, lo, hi) {
    let best = clamp(Math.round(target),lo,hi), distance = Infinity;
    for (let pitch=lo;pitch<=hi;pitch++) if (pcs.includes((pitch%12+12)%12) && Math.abs(pitch-target)<distance) {best=pitch;distance=Math.abs(pitch-target);}
    return best;
  }
  function restore(note, remove) {
    const base=note._vocalArcBase, applied=note._vocalArcApplied;
    if (!base) return;
    // Preserve manual corrections made after the previous arc was applied.
    for (const key of ['pitch','vel','start','dur']) {
      if (applied && Number.isFinite(note[key]) && Math.abs(note[key]-applied[key])>1e-6) {base[key]+=note[key]-applied[key];if(key==='vel')base._hadVel=true;}
      note[key]=base[key];
    }
    if (note.tech) {delete note.tech.vocalEnergy;delete note.tech.vocalClimax;}
    if (remove) {
      if(base._hadVel===false)delete note.vel;
      if(base._hadTech===false&&note.tech&&!Object.keys(note.tech).length)delete note.tech;
      delete note._vocalArcBase;delete note._vocalArcApplied;
    }
  }
  function uniquePattern(song, track, clip) {
    let pattern=song.patterns.find(p=>p.id===clip.patternId);
    if (!pattern||pattern.kind!=='notes') return null;
    const uses=song.tracks.reduce((n,t)=>n+t.clips.filter(c=>c.patternId===pattern.id).length,0);
    if (uses>1) {pattern=copy(pattern);pattern.id=D.uid('pat');song.patterns.push(pattern);clip.patternId=pattern.id;}
    return pattern;
  }
  function holdLine(line, limit, seconds, tickSeconds) {
    if (line.length<2) return;
    const start=line[0].start, span=limit-start, breath=Math.min(2,span*.10), minimum=.125/tickSeconds;
    const last=line[line.length-1];
    const hold=Math.min(seconds/tickSeconds,span*.44,span-breath-minimum*(line.length-1));
    if (hold<=last.dur+.1 || hold<minimum) return;
    const room=span-breath-hold, weights=line.slice(0,-1).map(n=>Math.max(minimum,n.dur));
    let allocated=weights.map(w=>w/weights.reduce((a,b)=>a+b,0)*room);
    for(let pass=0;pass<line.length;pass++) {
      const small=allocated.map(v=>v<minimum), short=allocated.reduce((s,v,i)=>s+(small[i]?minimum-v:0),0);
      if(short<1e-8)break;
      const large=allocated.reduce((s,v,i)=>s+(!small[i]?v:0),0);
      allocated=allocated.map((v,i)=>small[i]?minimum:v-short*v/Math.max(large,1e-6));
    }
    let at=start;
    line.forEach((note,i)=>{const end=at+(i===line.length-1?hold:allocated[i]);note.start=Math.round(at*6)/6;note.dur=Math.max(1/6,Math.round(end*6)/6-note.start);at=end;});
  }
  // Reserve a strong line ending in one clip. Borrow a little space from earlier
  // syllables if the last line alone is too short. Never cross the next note or bar range.
  function rockEnding(list, line, limit, seconds, tickSeconds, dramatic) {
    const last=line.at(-1), k=list.indexOf(last);
    if(k<0)return;
    const grid=6, end=Math.floor(limit*grid+1e-5);
    const breath=Math.min(12,Math.max(2,Math.round(.11/tickSeconds*grid)));
    const span=end-breath-Math.round(list[0].start*grid);
    const minimum=Math.ceil(.135/tickSeconds*grid);
    // The dramatic option borrows more space but keeps a floor for intelligible syllables.
    const prior=list.slice(0,k);
    const wanted=Math.round(seconds/tickSeconds*grid);
    const normal=last.start-list[0].start;
    const floor=Math.max(k*minimum, Math.ceil(normal*(dramatic?.66:.78)*grid));
    const hold=Math.min(wanted,span-floor);
    if (hold<=last.dur*grid || hold<minimum) return;
    const original=Math.round(last.start*grid),at=Math.min(original,end-breath-hold);
    if(k && at<original) {
      const start=Math.round(list[0].start*grid), spare=at-start-minimum*k;
      const widths=prior.map((n,i)=>Math.max(0,Math.round((list[i+1].start-n.start)*grid)-minimum));
      const sum=widths.reduce((a,b)=>a+b,0);
      let x=start,acc=0;
      prior.forEach((n,i)=>{
        const gap=Math.max(0,Math.round((list[i+1].start-n.start-n.dur)*grid));
        acc+=widths[i];
        const y=start+minimum*(i+1)+Math.round(spare*(sum?acc/sum:(i+1)/k));
        n.start=x/grid;n.dur=Math.max(minimum,y-x-gap)/grid;x=y;
      });
    }
    last.start=at/grid;last.dur=hold/grid;
  }
  function rockPitch(last,clip,offset,analysis,lo,hi) {
    // Prefer a consonant sustained pitch through a chord change, close to the singer's ceiling.
    const start=clip.start+last.start-offset;
    const pcs=analysis.chordAt(start).pcs;
    let best=nearest(hi,pcs,lo,hi),score=-Infinity;
    for(let p=hi;p>=Math.max(lo,hi-4);p--) {
      if (!pcs.includes(p%12)) continue;
      let value=(p-hi)*.45;
      for(let a=0;a<last.dur;a+=2) {
        const harmony=analysis.chordAt(start+a).pcs;
        if (harmony.includes(p%12)) value+=2/last.dur;
      }
      if (value>score){score=value;best=p;}
    }
    return best;
  }

  V.apply = function(song, track, mode, options={}) {
    if (!modes.some(m=>m[0]===mode)) mode='off';
    if (!track?.lyrics || track.engine!=='vozviva') return null;
    const B=D.barTicks(song), tickSeconds=60/song.tempo/4, sourceSections=song.sections?.length?song.sections:[{id:'whole',name:'Verse',start:0,length:song.bars}];
    const sections=sourceSections.map((s,i)=>({...s,_index:i,_kind:kind(s)}));
    const occurrences=track.clips.flatMap(c=>{
      const p=song.patterns.find(p=>p.id===c.patternId),off=c.offsetTicks||0;
      return(p?.notes||[]).filter(n=>n.start>=off-.001&&n.start<off+c.len-.001).map(n=>({note:n,clip:c,abs:c.start+(n._vocalArcBase?.start??n.start)-off,key:c.id+'|'+n.id+'|0'}));
    }).sort((a,b)=>a.abs-b.abs);
    const sung=sections.filter(s=>!['intro','solo','outro'].includes(s._kind)&&occurrences.some(n=>n.abs>=s.start*B-.001&&n.abs<(s.start+s.length)*B-.001));
    const cast=D.rockVoices?.current(track),bridge=sung.filter(s=>s._kind==='bridge').at(-1);
    const climax=(cast?.bridge && bridge?.length>=4 && bridge) || sung.filter(s=>s._kind==='chorus').at(-1)||bridge||sung.at(-1);
    const voice=D.CONFIG_VV.voices.find(v=>v.id===track.params?.vv?.voice), range=cast?.range||D.vozViva.writingRange(voice,{
      genre:song.gen?.opts?.genre||song.style, seed:song.gen?.opts?.seed||song.gen?.seed, vocalArc:mode
    });
    const lo=range[0], hi=cast||range[1]<voice?.range?.[1]?range[1]:Math.min(88,range[1]+(mode==='dramatic'?2:0)), analysis=D.autogen.analyze(song,track.id);
    const aligned=new Map((track.lyrics.alignment||[]).map(a=>[a.at,a]));
    const climaxNotes=climax?occurrences.filter(n=>n.abs>=climax.start*B-.001&&n.abs<(climax.start+climax.length)*B-.001):[];
    const climaxLines=[];let line=[];
    climaxNotes.forEach((n,i)=>{line.push(n);if(aligned.get(n.key)?.lineEnd||i===climaxNotes.length-1){climaxLines.push(line);line=[];}});
    // Pick a single line across the section, even when it spans several clips.
    const hasRelease=climax && occurrences.some(n=>n.abs>=(climax.start+climax.length)*B-.001);
    const targetLine=climaxLines[Math.max(0,climaxLines.length-(cast&&hasRelease?1:2))]||[],targetKeys=new Set(targetLine.map(n=>n.key)),targetEnd=targetLine.at(-1)?.key;
    let peak=null;
    for(const clip of track.clips) {
      if(clip.kind!=='pattern')continue;
      if(options.sections&&!options.sections.some(s=>clip.start<(s.start+s.length)*B&&clip.start+clip.len>s.start*B))continue;
      const source=song.patterns.find(p=>p.id===clip.patternId);
      if(mode==='off'&&!source?.notes?.some(n=>n._vocalArcBase))continue;
      const pattern=uniquePattern(song,track,clip);if(!pattern)continue;
      const offset=clip.offsetTicks||0, notes=pattern.notes.filter(n=>n.start>=offset-.001&&n.start<offset+clip.len-.001).sort((a,b)=>a.start-b.start);
      const bySection=new Map();
      for(const note of notes) {
        const abs=clip.start+note.start-offset;
        if(options.sections&&!options.sections.some(s=>abs>=s.start*B-.001&&abs<(s.start+s.length)*B-.001))continue;
        restore(note,mode==='off');if(mode==='off')continue;
        if(!note._vocalArcBase)note._vocalArcBase={pitch:note.pitch,vel:note.vel??96,start:note.start,dur:note.dur,_hadVel:note.vel!==undefined,_hadTech:!!note.tech};
        const section=sections.find(s=>abs>=s.start*B-.001&&abs<(s.start+s.length)*B-.001)||sections[0];
        if(!bySection.has(section._index))bySection.set(section._index,{section,notes:[]});
        bySection.get(section._index).notes.push(note);
      }
      for(const {section,notes:list} of bySection.values()) {
        const isPeak=section._index===climax?._index;
        const peakLine=isPeak?list.filter(n=>targetKeys.has(clip.id+'|'+n.id+'|0')):[];
        const finale=peakLine.at(-1);
        // The guitarist owns the rest after this line. Shape a sustained
        // climax within its original vocal window, never from the entire verse.
        const trade=song.gen?.bluesDialogue?.starts?.includes(section.start) && track.styleTrack==='vox';
        const release=trade && finale ? finale.start+finale.dur : Infinity;
        const locked=finale&&aligned.get(clip.id+'|'+finale.id+'|0')?.rockPulse;
        const hasPeak=finale && clip.id+'|'+finale.id+'|0'===targetEnd;
        // 0.1.12 · the top notes of the range are kept for the climax: other rock sections stay below them
        let apex=cast?hi-ROCK_ARC.reserve:hi;
        // A long vowel is one note, including across the barline. Keep it inside
        // the clip and leave room for a breath and all the other words.
        const extended = hasPeak && (mode==='dramatic' || Math.abs(Number(song.gen?.seed)||0)%3===0);
        let stressed=null;
        if(hasPeak&&song.gen?.boleroHarmony&&track.styleTrack==='vox'&&D.latin?.esOnly(track.params?.vv?.voice)&&track.lyrics.language==='es-419'&&D.bolero.enabled(song.gen.opts)){
          const end=Math.min(list.find(n=>n.start>finale.start)?.start??Infinity,pattern.length,offset+clip.len,(section.start+section.length)*B-clip.start+offset);
          stressed=D.bolero.peakWord(peakLine,n=>aligned.get(clip.id+'|'+n.id+'|0'),extended?(mode==='dramatic'?3.85:2.5):1.38,end,tickSeconds);
        }
        if((cast || extended) && hasPeak && !stressed) {
          const after=list.find(n=>n.start>finale.start);
          const end=Math.min(after?.start??Infinity,pattern.length,offset+clip.len,(section.start+section.length)*B-clip.start+offset);
          const dramatic=mode==='dramatic';
          const bar=B*tickSeconds, usual=Math.max((cast?.hold || 1.4)*(dramatic?1.30:1), cast ? bar*(dramatic?ROCK_ARC.dramaticHoldBars:ROCK_ARC.minHoldBars) : 0);
          const sustain=extended?Math.max(usual,Math.min(6,B*tickSeconds*(dramatic?1.5:1.22))):usual;
          // Give the lead-in words space. Keep the occasional multi-bar climax.
          const length=voice?.id==='arena04f' && !dramatic && !extended ?
            Math.min(sustain,2.15+.33*(Math.abs(song.gen?.opts?.seed||0)%5)) : sustain;
          // A held climax may fill the breath, but never compress the preceding bars.
          if(locked)finale.dur=Math.max(finale.dur,Math.min(Math.round(length/tickSeconds),Math.floor(end-finale.start-1)));
          else rockEnding(trade ? peakLine : list,peakLine,Math.min(end,release),length,tickSeconds,dramatic);
          apex=rockPitch(finale,clip,offset,analysis,lo,hi);
        }
        const plainMean=cast ? list.reduce((sum,n)=>sum+(n._vocalArcBase?.pitch??n.pitch),0)/list.length : 0;
        // the first verse sits lowest; later verses a little higher; later choruses a little higher than the first
        const occurrence=sections.filter(s=>s._kind===section._kind&&s._index<=section._index).length;
        const verseShare=occurrence>1?ROCK_ARC.laterVerse:ROCK_ARC.firstVerse;
        const shift=cast && section._kind==='verse' ? Math.max(0,plainMean-(lo+verseShare*(hi-lo))) : 0;
        const later=cast && section._kind==='chorus' && occurrence>1 ? ROCK_ARC.laterChorus : 0;
        for(const note of list) {
          const base=note._vocalArcBase, abs=clip.start+note.start-offset, progress=clamp((abs/B-section.start)/section.length,0,1);
          let energy=section._kind==='chorus'?.64+.12*progress:section._kind==='pre'?.44+.24*progress:section._kind==='bridge'?.28+.30*progress:section._kind==='outro'?.34-.14*progress:.29+.12*progress;
          if(isPeak)energy=peakLine?.includes(note)?.82+.14*peakLine.indexOf(note)/Math.max(1,peakLine.length-1):progress>.73?.45:.63+.20*progress;
          energy=clamp(energy,.15,1);
          const pitchLift=isPeak&&energy>.8?(mode==='dramatic'?3:1.5):section._kind==='pre'?1:0;
          const chord=analysis.chordAt(abs), pcs=analysis.scale||chord.pcs;
          note.pitch=nearest(base.pitch+pitchLift,pcs,lo,hi);
          note.vel=clamp(Math.round(base.vel*(mode==='dramatic'?.57+.70*energy:.76+.40*energy)),36,120);
          if (cast) {
            const pos=peakLine.indexOf(note);
            const lift=pos<0?0:(pos+1)/peakLine.length;
            const duringBridge=section._kind==='bridge' && !isPeak;
            if(duringBridge)energy=.38+.39*progress;
            if(isPeak && pos<0) energy=abs>(targetLine.at(-1)?.abs??Infinity) ? .36 : .54+.25*progress;
            const raised=section._kind==='chorus'||duringBridge||isPeak;
            const ceil=Math.max(lo+3,apex-(pos>=0?1:raised?2:4));
            const climb=section._kind==='pre'?ROCK_ARC.preClimb*progress:0;
            const aim=base.pitch-shift+climb+later+(isPeak?ROCK_ARC.peakLift:0)+(duringBridge?3*progress:raised?1:0);
            const rise=apex-(mode==='dramatic'?9:7)*(1-lift)-1;
            const melody=pos>=0 ? rise+(aim-rise)*.24 : aim;
            const tones=Math.abs(abs%4)<.05 ? analysis.chordAt(abs).pcs : pcs;
            note.pitch=nearest(melody,tones,lo,ceil);
            note.vel=clamp(Math.round(base.vel*(.59+.60*energy)+(pos>=0?6:0)),40,114);
          }
          note.tech={...(note.tech||{}),vocalEnergy:energy};
        }
        if(peakLine.length&&clip.id+'|'+peakLine.at(-1).id+'|0'===targetEnd) {
          const last=stressed||peakLine.at(-1), after=list.find(n=>n.start>last.start), localEnd=Math.min(pattern.length,offset+clip.len), limit=after?after.start:localEnd;
          if(!locked && !stressed && !cast && !extended) holdLine(peakLine,Math.min(limit,release+2),mode==='dramatic'?1.85:1.30,tickSeconds);
          const abs=clip.start+last.start-offset, pcs=analysis.chordAt(abs).pcs;
          last.pitch=!stressed&&(cast||extended)?apex:nearest(mode==='dramatic'?hi:range[1]-1,pcs,lo,hi);
          last.vel=cast?(mode==='dramatic'?126:120):(mode==='dramatic'?118:108);
          last.tech={...(last.tech||{}),vocalEnergy:mode==='dramatic'?1:cast?.96:.88,vocalClimax:true};
          peak={tick:abs,bar:Math.floor(abs/B)+1,midi:last.pitch,seconds:last.dur*tickSeconds,section:section.name};
        }
        list.forEach(n=>n._vocalArcApplied={pitch:n.pitch,vel:n.vel,start:n.start,dur:n.dur});
      }
    }
    // A partial regeneration may not touch the peak. Keep its navigation intact.
    if(mode!=='off')for(const c of track.clips){const p=song.patterns.find(p=>p.id===c.patternId),off=c.offsetTicks||0;for(const n of p?.notes||[]){if(n.tech?.vocalClimax&&n.start>=off-.001&&n.start<off+c.len-.001){const tick=c.start+n.start-off;peak={tick,bar:Math.floor(tick/B)+1,midi:n.pitch,seconds:n.dur*tickSeconds,section:sections.find(s=>tick>=s.start*B&&tick<(s.start+s.length)*B)?.name||'Verse'};}}}
    track.vocalArc={version:1,mode,peak};
    return track.vocalArc;
  };
  V.set = function(track,mode) {
    if(D.liveRecording?.busy?.()||D.store.rendering)throw Error('Finish recording or exporting first.');
    const selected=D.store.sel.clipId;
    D.store.mutate('Shape vocal climax',()=>V.apply(D.store.song,track,mode));
    if(selected&&track.clips.some(c=>c.id===selected))D.store.selectClip(track.id,selected);else D.store.selectTrack(track.id);
  };
  V.rows = function(track) {
    if(!track.lyrics)return[];
    const el=D.el;
    const cast=D.rockVoices?.current(track);
    return[cast?.auto?el('div',{class:'st-note'},'Auto · '+D.rockVoices.describe(cast)):null,
      el('div',{class:'insp-row'},[el('span',{},'Vocal arc'),el('select',{'aria-label':'Vocal arc','data-help':'Shape this vocal score: a calm verse, a build, one sustained climax and a softer release. Original removes the arc. Ctrl+Z restores the previous score.',onchange:e=>{try{V.set(track,e.target.value);}catch(error){D.toast(error.message);}}},modes.map(([value,label])=>el('option',{value,selected:(track.vocalArc?.mode||'off')===value?true:null},label)))]),
      track.vocalArc?.peak?el('div',{class:'insp-row'},[el('span',{},'Climax · bar '+track.vocalArc.peak.bar),el('button',{class:'btn small',onclick:()=>{D.store.selectTrack(track.id);D.app.showView('score');D.app.cueSong(track.vocalArc.peak.tick);D.notation.scrollToTick(track.vocalArc.peak.tick);},'data-help':'Move the playhead to the sustained vocal climax. Press Play to audition it with the band.'},'Go to climax')]):null].filter(Boolean);
  };
})(window.SDAW);
