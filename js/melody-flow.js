/* ScoreDAW · Melody flow (2026-12-12)
 *
 * Roberto: "no me gusta que en la melodía se toquen tantas notas iguales consecutivas".
 * The generated melodies (the lead vocal and the lead melody instrument of the band styles) could
 * repeat the same pitch 5–8 times in a row. This pass runs once on a freshly generated song,
 * after all the parts and vocal arcs are written:
 *
 *   · at most CONFIG_MF.maxRun equal pitches follow each other (2 = a repeated pair is still allowed,
 *     a third equal note moves on);
 *   · a note that moves goes one step of the key's scale in the direction the phrase is going (towards
 *     the next different note); on a beat or a long note it prefers a tone of the chord that sounds;
 *   · notes with a guitar technique (bend, slide, vibrato…), chords (several notes at once) and the
 *     notes of riffs, bass, drums, pads and backing parts are never touched;
 *   · the guitar string / fret of a moved note is recalculated (SDAW.fixSongStrings).
 *
 * The classical chamber styles do the same inside their own melody writer (classical.js avoidRepeats).
 */
(function (SDAW) {
  'use strict';

  /* ================================================================ CONFIG == */
  const CONFIG_MF = {
    enabled: true,
    maxRun: 2,                                  // equal pitches allowed in a row (the 3rd moves)
    roles: ['vocal', 'melody'],                 // track roles of the band styles that carry the melody
    names: /^(lead vocal|lead melody)/i,        // …and tracks named like a melody (extras, older styles)
    keepTech: ['bend', 'slide', 'slideIn', 'slideOut', 'vib', 'vibrato', 'harm', 'ah', 'tap', 'trill', 'tremolo', 'rake'],
    shortBeats: 0.5                             // a note up to half a beat long between beats may take any scale step
  };

  const F = SDAW.melodyFlow = { CONFIG: CONFIG_MF };
  const pc = n => ((n % 12) + 12) % 12;

  /** the chord that sounds at a tick: its pitch classes (null when the song has no chords there) */
  function chordAt(song, tick) {
    let cur = null;
    for (const c of song.chords || []) { if (c.tick <= tick + 1e-6) cur = c; else break; }
    const ch = cur && SDAW.parseChord(cur.name);
    return ch && ch.intervals ? ch.intervals.map(i => pc(ch.root + i)) : null;
  }

  /** does this note carry a technique we must not re-pitch? */
  function hasTech(n) {
    const t = n.tech;
    if (!t) return false;
    return CONFIG_MF.keepTech.some(k => t[k]);
  }

  /**
   * Move the 3rd (and later) equal notes of a run.
   * notes: the notes of ONE pattern; at: the tick where the pattern starts in the song (for the chords).
   */
  F.fixNotes = function (song, notes, at, beat) {
    const scale = SDAW.scalePCs(song.key, song.scale === 'minor' ? 'Natural Minor' : 'Major');
    // single notes only, in time order (a chord in the line breaks the run)
    const byStart = new Map();
    notes.forEach(n => { const k = Math.round(n.start * 24); if (!byStart.has(k)) byStart.set(k, []); byStart.get(k).push(n); });
    const line = [...byStart.values()].sort((a, b) => a[0].start - b[0].start).map(g => g.length === 1 ? g[0] : null);
    let moved = 0, run = 1, dir = 1;
    for (let i = 1; i < line.length; i++) {
      const n = line[i], p = line[i - 1];
      if (!n || !p) { run = 1; continue; }
      if (n.pitch !== p.pitch) { dir = Math.sign(n.pitch - p.pitch); run = 1; continue; }
      run++;
      if (run <= CONFIG_MF.maxRun || hasTech(n) || n.tie) continue;
      // the direction of the phrase: towards the next different note, else on the way it was going
      let next = null;
      for (let j = i + 1; j < line.length && line[j]; j++) if (line[j].pitch !== n.pitch) { next = line[j].pitch; break; }
      if (next !== null) dir = Math.sign(next - n.pitch);
      const onBeat = Math.abs(n.start % beat) < 1e-6, long = n.dur >= beat;
      const chord = (onBeat || long) ? chordAt(song, at + n.start) : null;
      const fits = q => scale.includes(pc(q)) && (!chord || chord.includes(pc(q)));
      const step = d => { for (let q = n.pitch + d, k = 0; k < 7; q += d, k++) if (fits(q)) return q; return null; };
      const target = step(dir) ?? step(-dir);
      if (target === null) continue;
      n.pitch = target;
      if (n.string >= 0) { delete n.string; delete n.fret; }   // fixSongStrings finds its new place on the neck
      moved++;
      run = 1; dir = Math.sign(target - p.pitch) || dir;
    }
    return moved;
  };

  // Generated lines only. Keep an intentional pair occasionally, but break up
  // repeated syllables and alternating two-note loops. Never consume the style RNG.
  function shape(line, history, beat, lo, hi, harmony, phase, voice) {
    let moved = 0;
    const time = n => n.at ?? n.start;
    for (let i = 0; i < line.length; ++i) {
      const n = line[i], at = time(n), next = line[i+1], prev = history.at(-1);
      if (at === time(line[i-1] || {}) || (next && at === time(next))) { history.length = 0; continue; }
      const repeat = n.pitch === prev;
      const cycle = history.length >= 4 && n.pitch === history.at(-2) &&
        prev === history.at(-3) && n.pitch === history.at(-4);
      const end = !next || time(next) - at - n.dur > beat * .6;
      const protect = n.tie || hasTech(n) || n.orn || n.dbl || n.tech?.vocalClimax ||
        n.tech?.trem || n.dur >= 2 * beat || (end && n.dur >= beat && history.at(-2) !== prev);
      const accent = Math.abs(at / beat - Math.round(at / beat)) < .015 || n.dur >= beat;
      const pos = phase + i;
      const keepPair = next?.pitch !== prev && history.at(-2) !== prev && !cycle && (pos % 5 === 1 || end && pos % 2 === 0);
      if (!protect && (cycle || (repeat && !keepPair))) {
        const { chord, scale } = harmony(at);
        const tones = accent && chord?.length ? chord : scale;
        // Approach a different next note. With a flat template use a short rise
        // and fall. Prefer a fresh pitch over bouncing between the same two notes.
        const target = next?.pitch ?? prev;
        const dir = target !== n.pitch ? Math.sign(target-n.pitch) : (pos % 7 < 4 ? 1 : -1);
        let best = Infinity, choice = n.pitch;
        for (let q = Math.max(lo, n.pitch-5); q <= Math.min(hi, n.pitch+5); ++q) {
          if (q === n.pitch || q === prev || !tones.includes(pc(q))) continue;
          if (next && q === target && target !== prev && !repeat) continue;
          const cost = (q === target ? 5 : 0) + Math.abs(q-prev) + .55*Math.abs(q-target) +
            (Math.sign(q-n.pitch) === dir ? 0 : 2) + (history.includes(q) ? 3 : 0);
          if (cost < best) { best = cost; choice = q; }
        }
        if (choice !== n.pitch) { n.pitch = choice; moved++; }
      }
      if (voice && !protect && n.tech?.vocalEnergy != null) {
        // Light stress on the beat, release before a breath. Preserve the climax.
        const lift = end ? -.045 : accent ? .045 : prev < n.pitch ? .023 : -.018;
        n.tech.vocalEnergy = Math.max(.15, Math.min(1, n.tech.vocalEnergy + lift));
        n.vel = Math.max(35, Math.min(118, n.vel + Math.round(lift*90)));
      }
      history.push(n.pitch);
      if (history.length > 4) history.shift();
    }
    return moved;
  }

  // Score the full duration, including changes beneath a held vowel.
  // Keep short passing notes and the original contour between chord anchors.
  function contour(song,track,clip,line,origin,lo,hi,beat,memory){
    const units=new Map(track.lyrics.alignment.map(a=>[a.at,a]));
    const scale=SDAW.scalePCs(song.key,song.scale==='minor'?'Natural Minor':'Major');
    const seed=((song.gen?.seed||0)+Math.floor(origin/SDAW.barTicks(song)/4))>>>0;
    const kind=SDAW.autogen.sectionType(song.sections?.find(s=>s.start*SDAW.barTicks(song)===clip.start)?.name||'Verse');
    let pos=0,phrase=0,moves=0;
    const scoreLine=end=>{
      // Vary the approach and the landing. Keep the first hook recognizable.
      const section=song.sections?.find(s=>s.start*SDAW.barTicks(song)===clip.start);
      const hook=kind==='chorus'&&phrase===0;
      const key=units.get(clip.id+'|'+line[end].id+'|0')?.word||'';
      const color=Array.from(key).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,
        ((hook?song.gen.seed:seed)+phrase*997)>>>0);
      const blues=song.gen?.opts?.genre==='Blues';
      const previous=memory.at(-1), echo=hook&&memory.find(e=>e.hook&&e.key===key);
      const home=kind==='outro'||section===song.sections?.at(-1)&&end===line.length-1;
      const slope=(blues?[3,-2,1,-3,4,-4,0,2]:[2,-3,4,-1,0,3,-4,1,-2,5])[
        color%(blues?8:10)];
      const answer=previous&&Math.sign(previous.jump)===Math.sign(slope)&&!hook&&!home;
      const approach=echo?echo.jump:kind==='pre'?2+color%3:answer?-slope:slope;
      const dir=Math.sign(approach);
      const last=line[end],climb=last.tech?.vocalClimax;
      const first=pos;
      for(;pos<=end;pos++){
        const n=line[pos],at=origin+n.start,prev=pos>first?line[pos-1].pitch:null;
        if(n.tech?.vocalClimax)continue;
        const ending=pos===end, long=n.dur>=beat*.74;
        const cadence=ending||long||Math.abs(at/beat-Math.round(at/beat))<.01;
        const harmony=chordAt(song,at);
        if(!harmony?.length)continue;
        const chords=[{time:at,pcs:harmony}];
        for(const c of song.chords||[])if(c.tick>at+.001&&c.tick<at+n.dur-.001)
          chords.push({time:c.tick,pcs:chordAt(song,c.tick)||harmony});
        const motion=climb?1:dir;
        const goal=ending&&prev!=null?prev+(climb?3:approach):
          n.pitch+(climb?0:(pos===end-1?-motion:pos===first?0:Math.sin((pos-first)*1.4+phrase)*1.4));
        let best=Infinity,q=n.pitch;
        for(let pitch=lo;pitch<=hi;pitch++){
          const key=pc(pitch),onChord=harmony.includes(key);
          if(!onChord&&pitch!==n.pitch&&!scale.includes(key))continue;
          let cost=Math.abs(goal-pitch)+.32*Math.abs(n.pitch-pitch);
          if(!onChord)cost+=cadence?5:.12;
          if(prev!=null){
            const dist=Math.abs(prev-pitch);
            cost+=Math.max(0,dist-5)*2.1;
            if(dist===0)cost+=pos>first+1&&line[pos-2].pitch===prev?7:1.3;
            if(ending){
              if(motion&&Math.sign(pitch-prev)!==motion)cost+=2;
              if(!onChord)cost+=12;
              if(echo)cost+=Math.abs(echo.pitch-pitch)*.9;
              else if(previous){
                if(previous.pitch===pitch)cost+=home?1:5;
                if(previous.jump===pitch-prev)cost+=3;
                if(memory.at(-2)?.pitch===pitch&&previous.pitch===pitch)cost+=5;
              }
              if(home&&harmony[0]===key)cost-=3;
              if(dist>7)cost+=8;
            }
          }
          if(long||ending)for(let j=0;j<chords.length;j++){
            const {time,pcs}=chords[j],weight=((chords[j+1]?.time??at+n.dur)-time)/n.dur;
            if(!pcs.includes(key))cost+=weight*(pcs.some(p=>[1,11].includes(pc(p-key)))?10:5);
          }
          if(cost<best){best=cost;q=pitch}
        }
        if(n.pitch!==q){n.pitch=q;moves++}
        if(n._vocalArcApplied)n._vocalArcApplied.pitch=q;
      }
      if(end>first)memory.push({key,hook,pitch:last.pitch,jump:last.pitch-line[end-1].pitch});
      phrase++;
    };
    line.forEach((n,i)=>{if(units.get(clip.id+'|'+n.id+'|0')?.lineEnd||i===line.length-1)scoreLine(i)});
    return moves;
  }

  F.vocal = function(song, track, sections) {
    if (!CONFIG_MF.enabled || !track || track.styleTrack !== 'vox') return 0;
    const voice = SDAW.CONFIG_VV?.voices.find(v => v.id === track.params?.vv?.voice);
    const [lo,top] = SDAW.rockVoices?.current(track)?.range || voice?.range || [48,78];
    // 0.1.12 · a moved syllable never climbs above the climax note of the vocal arc (js/vocal-arc.js):
    // the highest sustained note of the song stays the highest one.
    const peak = track.vocalArc?.peak?.midi, hi = Number.isFinite(peak) ? Math.min(top, peak - 1) : top;
    const beat = SDAW.beatTicks(song), bar = SDAW.barTicks(song);
    const scale = SDAW.scalePCs(song.key, song.scale === 'minor' ? 'Natural Minor' : 'Major');
    const pats = new Map(song.patterns.map(p => [p.id,p])), seen = new Set();
    let moved = 0;
    const memory=[];
    for (const clip of [...track.clips].sort((a,b)=>a.start-b.start)) {
      const p = pats.get(clip.patternId);
      if (!p?.notes?.length || seen.has(p.id)) continue;
      if (sections && !sections.some(s => clip.start >= s.start*bar && clip.start+clip.len <= (s.start+s.length)*bar+.001)) continue;
      seen.add(p.id);
      const origin = clip.start - (clip.offsetTicks || 0);
      const line = p.notes.slice().sort((a,b) => a.start-b.start);
      moved += shape(line, [], beat, lo, hi, at => ({chord:chordAt(song, origin+at),scale}), Math.floor(origin/bar), true);
      if(track.lyrics?.alignment?.length && song.gen?.by==='songgen' && !SDAW.STYLES[song.style]?.classical)
        moved+=contour(song,track,clip,line,origin,lo,hi,beat,memory);
    }
    return moved;
  };

  // Carry the last pitches across consecutive bars only while this violin leads.
  const previous = new WeakMap();
  F.violin = function(track, notes, song, tick, length, c) {
    if (!CONFIG_MF.enabled || !['violin','soloviolin'].includes(track.styleTrack)) return;
    const old = previous.get(track);
    const history = old?.end === tick ? old.history : [];
    const line = notes.slice().sort((a,b) => a.at-b.at);
    shape(line, history, c.beat, c.lo, c.hi,
      at => ({chord:chordAt(song,tick+at) || c.pcs, scale:c.scalePcs}), Math.floor(tick/length), false);
    previous.set(track, {end:tick+length,history});
  };

  /** apply to the melody tracks of a generated band song; specs = the style's track specs used */
  F.apply = function (song, specs) {
    if (!CONFIG_MF.enabled || !song) return 0;
    const roleOf = {}; (specs || []).forEach(sp => { roleOf[sp.id] = sp.role; });
    const pats = new Map((song.patterns || []).map(p => [p.id, p]));
    const beat = SDAW.beatTicks(song);
    let moved = 0;
    (song.tracks || []).forEach(t => {
      if (t.type === 'drums') return;
      const role = roleOf[t.styleTrack];
      if (t.styleTrack === 'vox') { moved += F.vocal(song,t); return; }
      if (!CONFIG_MF.roles.includes(role) && !CONFIG_MF.names.test(t.name || '')) return;
      if (role === 'choir' || /backing/i.test(t.name || '')) return;
      const seen = new Set();
      (t.clips || []).forEach(c => {
        const p = pats.get(c.patternId);
        if (!p || !p.notes || seen.has(p.id)) return;    // a pattern shared by several clips is fixed once
        seen.add(p.id);
        moved += F.fixNotes(song, p.notes, c.start, beat);
      });
    });
    if (moved && SDAW.fixSongStrings) SDAW.fixSongStrings(song);
    return moved;
  };
})(window.SDAW);
