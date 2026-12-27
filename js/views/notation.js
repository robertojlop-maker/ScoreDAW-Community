/* =============================================================================
 *  NOTATION.JS — Score, Tab and Score+Tab views (Guitar Pro style)
 *  -----------------------------------------------------------------------------
 *  Rendered as SVG from the same notes as the Piano Roll and Arrange.
 *
 *  PALETTE (left of the score): voices 1-4, durations (whole … 32nd), dot,
 *  triplet, rest, tie, dynamics, hairpins, articulations, guitar techniques
 *  (hammer, pull, tap, 6 slide types, bends ¼ ½ full 1½ 2 + bend types,
 *  vibrato, harmonics…) and bar tools (repeats, alternate endings, double bar,
 *  segno, coda, Fine, D.C., D.S., text).
 *
 *  Mouse:  click = place the cursor / select the note under it
 *          drag on an empty area = select a group of notes (box)
 *          Shift = add to the selection
 *  Keys (click the score first):
 *     0..9      type a fret number on the cursor string (1 then 2 = 12)
 *     ← / →     move by the current duration (Ctrl = by bar)
 *     ↑ / ↓     selected notes up / down a semitone (Shift = octave); otherwise change string
 *     + / −     longer / shorter duration · .  dot · R  rest · L  tie
 *     H P T S B V X O K G   hammer, pull, tap, slide, bend, vibrato, dead, harmonic, palm mute, ghost
 *     Delete    delete selected notes
 *  Voices: notes of different voices live in the same bar with their own
 *  rhythms (voice 1 stems up, voice 2 stems down), like Guitar Pro.
 *  Score: guitar and bass are written one octave higher than they sound.
 * ============================================================================= */

(function (SDAW) {
  'use strict';
  const { $, el, svg } = SDAW;

  const nt = { mode: 'scoretab', typed: '', typedAt: 0, paletteOpen: true, pos: [] };
  SDAW.notation = nt;

  const STEP = 5;          // half of the staff line spacing (10)
  const TAB_SP = 13;       // tab line spacing
  const LEFT = 74;         // left margin (clef + time signature)
  const LETTER = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const VOICE_COLORS = ['#1d1d2e', '#2563eb', '#15803d', '#c2410c'];
  const BEND_LABEL = { 0.5: '¼', 1: '½', 2: 'full', 3: '1½', 4: '2' };
  const INK = '#1d1d2e', FAINT = '#9a9ab8', ACCENT = '#7b2ff0';

  function paletteW() { return nt.paletteOpen && !nt.printTarget ? 214 : 0; }

  function layout(track) {
    const nStr = track && track.type === 'bass' ? 4 : 6;
    const showScore = nt.mode !== 'tab'||!['guitar','bass'].includes(track?.type), showTab = nt.mode !== 'score' && track && (track.type === 'guitar' || track.type === 'bass');
    const CH = 26;
    const staffOff = CH + 36;
    const tabOff = showScore ? staffOff + 40 + 78 : CH + 56;
    const grandStaff = showScore && SDAW.isPianoTrack(track);
    const lowerStaffOff = staffOff + 92;
    const scoreBottomOff = (grandStaff ? lowerStaffOff : staffOff) + 40;
    const sysH = (showTab ? tabOff + (nStr - 1) * TAB_SP : scoreBottomOff + 30) + 40;
    return { nStr, showScore, showTab, CH, staffOff, tabOff, grandStaff, lowerStaffOff, scoreBottomOff, sysH };
  }
  const BT = () => SDAW.barTicks();               // ticks per bar (time signature)

  function tabLabel(note) {
    const tech = note.tech || {};
    const label = tech.mute ? 'x' : (tech.harm || tech.pinch || tech.aharm) ? '<' + note.fret + '>' : String(note.fret);
    return tech.ghost || note.tie ? '(' + label + ')' : label;
  }

  const FLAG_COUNT = { e: 1, s: 2, t: 3, u: 4 };
  const tabLabelWidth = label => label.length * 7.5 + 4;

  // Spacing is constrained independently by the score, each tab string and the
  // annotations above them. All voices still share the same rhythmic anchors.
  function layoutMeasures(L, song, groups, rests) {
    const B = BT();
    const columns = Array.from({ length: song.bars }, () => new Map());
    const marks = song.barMarks || {};
    function reserve(tick, lane, left, right) {
      const index = Math.floor(tick / B);
      const bar = columns[index];
      if (!bar) return;
      const offset = Math.round((tick - index * B) * 1000) / 1000;
      if (offset >= B) return;
      if (!bar.has(offset)) bar.set(offset, { tick: offset, ink: new Map() });
      const ink = bar.get(offset).ink;
      const previous = ink.get(lane) || { left: 0, right: 0 };
      ink.set(lane, { left: Math.max(left, previous.left), right: Math.max(right, previous.right) });
    }
    groups.forEach(group => {
      const symbol = symbolFor(Math.max(...group.notes.map(baseDur)));
      const flagged = !group.beam && Boolean(FLAG_COUNT[symbol.sym]);
      const lane = 'staff' + group.staff;
      group.notes.forEach(note => {
        const tech = note.tech || {};
        if (L.showLyrics && note.lyric) { headerMeasure.font='13px '+HEADER_FONT; const half = headerMeasure.measureText(String(note.lyric)).width/2 + 6; reserve(group.start, 'lyrics', half, half); }
        if (L.showScore) {
          const left = Math.max(SDAW.isBlack(note.pitch) ? 22 : tech.ghost ? 16 : 8, flagged && !group.stemUp ? 17 : 0);
          const right = Math.max(symbol.dot || tech.ghost ? 16 : 8, flagged && group.stemUp ? 17 : 0);
          reserve(group.start, lane, left, right);
        }
        if (L.showTab && note.string !== undefined) {
          const half = tabLabelWidth(tabLabel(note)) / 2;
          const slide = tech.slide;
          const left = Math.max(half, slide === 'inAbove' || slide === 'inBelow' ? 18 : 0);
          const right = Math.max(half, tech.bend ? 29 : 0, slide === 'outUp' || slide === 'outDown' ? 19 : 0);
          reserve(group.start, 'tab' + note.string, left, right);
          if (tech.bend) reserve(group.start, 'tabBend', 3, 32);
          if (tech.vib || tech.wvib) reserve(group.start, 'tabVibrato' + note.string, 0, 25);
        }
      });
      const top = group.notes[group.notes.length - 1];
      const tech = top.tech || {};
      if (L.showScore && (tech.vib || tech.wvib)) reserve(group.start, lane + 'vib', 5, 32);
      if (L.showScore && top.dyn) reserve(group.start, lane + 'dyn', 6, 21);
      if (L.showScore && tech.hair) reserve(group.start, lane + 'dyn', 0, 40);
      if (L.showTab && tech.strum && group.notes.length > 2) {
        for (let string = 0; string < L.nStr; string++) reserve(group.start, 'tab' + string, 17, 0);
      }
      if (L.showTab && (tech.ring || tech.pm || tech.harm || tech.pinch || tech.aharm || tech.tap || tech.trem)) {
        reserve(group.start, 'tabMark', 6, tech.ring ? 28 : 20);
      }
    });
    rests.forEach(r => { if (!r.centered) reserve(r.tick, 'staff' + r.staff, 8, 8); });
    song.chords.forEach(c => reserve(c.tick, 'chord', 0, c.name.length * 9 + 4));

    const bars = columns.map((byTick, index) => {
      if (!byTick.has(0)) byTick.set(0, { tick: 0, ink: new Map() });
      const anchors = [...byTick.values()].sort((a, b) => a.tick - b.tick);
      const edge = marks[index]?.rs ? 19 : 6;
      const endSpace = marks[index]?.re ? 20 : 9;
      const occupied = new Map();
      let previous = null, right = 0;
      anchors.forEach(anchor => {
        anchor.x = previous ? previous.x + Math.max(8, 10 * Math.sqrt(anchor.tick - previous.tick)) : 14;
        anchor.ink.forEach(({ left }, lane) => {
          anchor.x = Math.max(anchor.x, edge + left, (occupied.get(lane) ?? -Infinity) + left + 4);
        });
        anchor.ink.forEach((extent, lane) => {
          const end = anchor.x + extent.right;
          occupied.set(lane, end);
          right = Math.max(right, end);
        });
        previous = anchor;
      });
      const tail = 8 + 4 * Math.sqrt(B - previous.tick);
      const width = Math.ceil(Math.max(52, previous.x + tail + endSpace, right + endSpace));
      const lastAnchor = Math.max(previous.x + 1, width - endSpace);
      anchors.push({ tick: B, x: lastAnchor });
      return { index, width, anchors };
    });

    // Fit more short measures per line and pick breaks that leave comparable
    // amounts of white space. An oversized measure is kept intact.
    const available = (nt.printWidth || document.getElementById('editorBody')?.clientWidth || 1300) - paletteW() - LEFT - 64;
    const total = bars.reduce((sum, bar) => sum + bar.width, 0);
    const lineWidth = Math.max(300, ...bars.map(bar => bar.width), Math.min(available, total));
    const costs = new Array(bars.length + 1);
    const breaks = new Array(bars.length);
    costs[bars.length] = 0;
    for (let i = bars.length - 1; i >= 0; i--) {
      let width = 0;
      costs[i] = Infinity;
      for (let j = i; j < bars.length; j++) {
        width += bars[j].width;
        if (width > lineWidth) break;
        const unused = (lineWidth - width) / lineWidth;
        const cost = 1 + unused * unused * 3 + costs[j + 1];
        if (cost < costs[i]) {
          costs[i] = cost;
          breaks[i] = j + 1;
        }
      }
    }
    const rightEdge = LEFT + lineWidth;
    const systems = [];
    for (let from = 0; from < bars.length; from = breaks[from]) {
      const row = bars.slice(from, breaks[from]);
      const naturalWidth = row.reduce((sum, bar) => sum + bar.width, 0);
      const extra = lineWidth - naturalWidth;
      let x = LEFT;
      row.forEach((bar, index) => {
        const added = index === row.length - 1 ? rightEdge - x - bar.width : extra * bar.width / naturalWidth;
        const first = bar.anchors[0].x;
        const last = bar.anchors[bar.anchors.length - 1];
        // Leave the margins fixed, and bound the stretch between noteheads.
        const spread = Math.min(added, (last.x - first) * .4);
        bar.anchors.slice(0, -1).forEach(anchor => { anchor.x += spread * (anchor.x - first) / (last.x - first); });
        last.x += added;
        bar.line = systems.length;
        bar.x = x;
        bar.width += added;
        x += bar.width;
      });
      systems.push({ bars: row, end: rightEdge });
    }
    Object.assign(L, { bars, systems, width: Math.max(420, rightEdge + 24) });
  }

  function interpolate(anchors, value, from, to) {
    let i = 1;
    while (i < anchors.length - 1 && anchors[i][from] < value) i++;
    const a = anchors[i - 1], b = anchors[i];
    const fraction = SDAW.clamp((value - a[from]) / (b[from] - a[from]), 0, 1);
    return a[to] + (b[to] - a[to]) * fraction;
  }

  function tickBar(L, tick) {
    if (!L.bars?.length) return null;
    return L.bars[SDAW.clamp(Math.floor(tick / BT()), 0, L.bars.length - 1)];
  }
  function tickX(L, tick) {
    const bar = tickBar(L, tick);
    return bar ? bar.x + interpolate(bar.anchors, tick - bar.index * BT(), 'tick', 'x') : LEFT;
  }
  const lineOf = (L, tick) => tickBar(L, tick)?.line ?? 0;
  const stepOf = (p) => Math.floor(p / 12) * 7 + LETTER[p % 12];

  /** Drawable symbol for a written (base) duration */
  function symbolFor(d) {
    const table = [[16, 'w', 0], [12, 'h', 1], [8, 'h', 0], [6, 'q', 1], [4, 'q', 0], [3, 'e', 1], [2, 'e', 0], [1.5, 's', 1], [1, 's', 0], [0.75, 't', 1], [0.5, 't', 0], [0.375, 'u', 1], [0.25, 'u', 0]];
    for (const [t, sym, dot] of table) if (d >= t - 0.01) return { sym, dot };
    return { sym: 'u', dot: 0 };
  }
  const baseDur = (n) => n.tup ? n.dur * 1.5 : n.dur;
  function restsFor(start, len) {
    const out = []; let t = start; const end = start + len;
    while (end - t >= 0.99) { let v = 16; while (v > 1 && (t % v !== 0 || t + v > end + 0.01)) v /= 2; out.push([t, v]); t += v; }
    return out;
  }
  const REST_GLYPH = { 16: '𝄻', 8: '𝄼', 4: '𝄽', 2: '𝄾', 1: '𝄿' };

  const HEADER_FONT = 'Arial, sans-serif';
  const headerMeasure = document.createElement('canvas').getContext('2d');

  function headerLines(text, width, size, weight) {
    headerMeasure.font = weight + ' ' + size + 'px ' + HEADER_FONT;
    const fits = value => headerMeasure.measureText(value).width <= width;
    const lines = [];
    let line = '';
    for (const word of text.trim().split(/\s+/)) {
      if (line && fits(line + ' ' + word)) { line += ' ' + word; continue; }
      if (line) lines.push(line);
      line = '';
      for (const letter of word) {
        if (line && !fits(line + letter)) { lines.push(line); line = ''; }
        line += letter;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function scoreHeader(L, song, track, isGuitar) {
    const title = String(song.title || '').trim() || 'Untitled Song';
    const tuning = isGuitar ? (track.type === 'bass' ? 'E A D G' : 'E A D G B E') : '';
    const details = ['♩ = ' + song.tempo, song.key + ' ' + song.scale, tuning].filter(Boolean).join('   ·   ');
    const right = L.systems[0]?.end ?? L.width - 24;
    const x = (14 + right) / 2, width = right - 14 - 64;
    const items = [];
    let y = 60;
    function addLines(text, size, weight, spacing, fill, className) {
      for (const line of headerLines(text, width, size, weight)) {
        items.push({ x, y, line, size, weight, fill, className });
        y += spacing;
      }
    }
    addLines(title, 32, 700, 38, INK, 'score-song-title');
    y -= 11;
    addLines(track.name, 15, 700, 22, INK, 'score-track-title');
    addLines(details, 13, 400, 18, '#595974', 'score-metadata');
    return { items, systemTop: y + 14 };
  }

  let pad='snare';
  function drumNotes(t){
    const voices={kick:65,snare:72,hhc:79,hho:81,tom1:74,tom2:71,clap:69,perc:77,crash:84,floor:67,bell:83,ride:76},notes=[];
    for(const c of t.clips){
      const p=SDAW.store.pattern(c.patternId);if(p?.kind!=='drums')continue;
      for(let k=0;k<c.len;k++)for(const row of Object.keys(voices)){
        const vel=p.drum.rows[row]?.[(k+(c.offsetTicks||0))%p.length];if(!vel)continue;
        notes.push({id:c.id+'-'+k+'-'+row,row,pitch:voices[row],start:c.start+k,dur:1,vel,voice:0,tech:{mute:['hhc','hho','ride','crash','bell'].includes(row)}});
      }
    }
    notes.sort((a,b)=>a.start-b.start);
    let end=Infinity;
    for(let i=notes.length-1;i>=0;i--){
      const n=notes[i];if(notes[i+1]?.start>n.start)end=notes[i+1].start;
      n.dur=Math.min(4-n.start%4,end-n.start);
    }
    return notes;
  }
  /* ============================================================ RENDER == */
  // A click is a request to edit THIS occurrence. Let the transport
  // continue, but do not scroll the editor out from under the pointer.
  let editingTrack = null, lastMode = null;
  function followButton() {
    const b = document.getElementById('scoreFollow');
    if (b) b.style.display = editingTrack && SDAW.audio.playing ? '' : 'none';
  }
  function holdPage() {
    if (SDAW.audio.playing) { editingTrack = SDAW.store.sel.trackId; followButton(); }
  }
  function followAgain() {
    editingTrack = null; keepAt = 0; keepLine = null; followButton();
  }
  function resumeScore() {
    followAgain();
    nt.updatePlayhead(SDAW.audio.getTick());
  }
  // Keep the same system at the same vertical offset, including when a
  // wider fret label repacks measures or the ledger-line margins change.
  function saveViewport(t) {
    const L = nt.L, view = $('#view-notation'), zoom = SDAW.workspaces?.scale || 1;
    if (!t || nt.printTarget || !nt.svgEl?.isConnected || !L || !view?.clientHeight ||
        t.id !== nt.cursorTrackId || nt.mode !== lastMode || SDAW.workspaces?.zoom === 'full') return null;
    const at = SDAW.store.sel.cursor, left = view.scrollLeft, top = view.scrollTop;
    const row = L.systemTop + lineOf(L, at) * L.sysH;
    const y = row + (L.showTab ? L.tabOff : L.staffOff);
    const inView = row * zoom <= top + view.clientHeight && (row + L.sysH) * zoom >= top;
    return {view, at, left, top, x: tickX(L, at) * zoom, y: y * zoom, inView};
  }
  function restoreViewport(saved, L) {
    if (!saved) return;
    const {view, at, top, left, inView} = saved, zoom = SDAW.workspaces?.scale || 1;
    const y = L.systemTop + lineOf(L, at) * L.sysH + (L.showTab ? L.tabOff : L.staffOff);
    view.scrollTop = top + (inView ? y * zoom - saved.y : 0);
    view.scrollLeft = left + (inView && view.scrollWidth > view.clientWidth ? tickX(L, at) * zoom - saved.x : 0);
  }
  nt.render = function () {
    if (!nt.printTarget) renderPalette();
    const paper = nt.printTarget || $('#paper');
    const s = SDAW.store, song = s.song, t = s.selTrack();
    const saved = saveViewport(t);
    if (!nt.printTarget && editingTrack && t?.id !== editingTrack) followAgain();
    nt.pos = [];
    if (!t) { paper.replaceChildren(el('div', { class: 'empty-msg', style: { color: '#334' } }, 'Select a track.')); return; }
    const L = layout(t);
    const vnotes = t.type==='drums'?drumNotes(t):s.trackNotes(t);
    nt.vnotes = vnotes;
    const isGuitar = t.type === 'guitar' || t.type === 'bass';
    const avgP = vnotes.length ? vnotes.reduce((a, n) => a + n.pitch, 0) / vnotes.length : 60;
    const bassClef = !L.grandStaff && (t.type === 'bass' || (!isGuitar && avgP < 52));
    const written = (p) => isGuitar ? p + 12 : p;
    // Reserve space for ledger lines before packing the systems, including print.
    if(L.showScore){
      let high=0,low=0;
      for(const n of vnotes){
        const lower=L.grandStaff && SDAW.pianoStaffForPitch(n.pitch)===2;
        const d=(stepOf(written(n.pitch))-stepOf(lower||bassClef?43:64))*STEP;
        if(!lower)high=Math.max(high,d-40);
        if(lower||!L.grandStaff)low=Math.max(low,-d);
      }
      const topPad=Math.max(0,high-12), bottomPad=Math.max(0,low-(L.showTab?33:20));
      L.staffOff+=topPad; L.lowerStaffOff+=topPad; L.scoreBottomOff+=topPad;
      L.tabOff+=topPad+bottomPad; L.sysH+=topPad+bottomPad;
    }
    const staves = [{ offset: L.staffOff, bass: bassClef }];
    if (L.grandStaff) staves.push({ offset: L.lowerStaffOff, bass: true });
    L.showLyrics = !!(t.lyrics && t.lyrics.show !== false && vnotes.some(n => n.lyric || n.lyricExtend));
    if (L.showLyrics) {
      const lowest = Math.max(L.scoreBottomOff, ...vnotes.map(n => L.scoreBottomOff - (stepOf(written(n.pitch)) - (bassClef ? stepOf(43) : stepOf(64))) * STEP));
      L.lyricOffset = Math.max(L.showTab ? L.tabOff + (L.nStr - 1) * TAB_SP + 36 : L.scoreBottomOff + 64, lowest + 26);
      L.sysH = Math.max(L.sysH, L.lyricOffset + 36);
    }
    const marks = song.barMarks || {};
    const multiVoiceTrack = new Set(vnotes.map(n=>n.voice||0)).size > 1;

    const key = (st) => Math.round(st * 24);
    const groups = new Map();
    // every note gets a string; notes of one chord on different strings (SDAW.fixStrings, model.js)
    if(t.type!=='drums')SDAW.fixStrings(vnotes, t.type);
    // Split the drawing only. The editor and playback still refer to one original note.
    const pieces=[], B=BT();
    for(const n of vnotes){
      const end=Math.min(n.start+n.dur,song.bars*B);
      let at=n.start, part=0;
      while(at<end-.00001){
        const to=Math.min(end,(Math.floor(at/B)+1)*B);
        if(!(to>at))break;
        const piece={...n,start:at,dur:to-at};
        if(part++)Object.assign(piece,{tie:true,tech:{},lyric:'',lyricExtend:!!(n.lyric||n.lyricExtend),continuation:true});
        pieces.push(piece);at=to;
      }
      if(!part)pieces.push(n);
    }
    pieces.forEach(n => {
      const staff = L.grandStaff ? SDAW.pianoStaffForPitch(n.pitch) : 1;
      const voice = n.voice || 0;
      const k = key(n.start) + '|' + staff + '|' + voice;
      if (!groups.has(k)) groups.set(k, { notes: [], staff, voice });
      groups.get(k).notes.push(n);
    });
    const drawnParts=new Map();
    const glist = [...groups.values()];
    glist.forEach(g => {
      g.notes.sort((a, b) => a.pitch - b.pitch);
      g.start = g.notes[0].start;
    });
    glist.sort((a, b) => a.start - b.start || a.voice - b.voice);
    const groupsInBar = new Map();
    const barKey = (staff, bar) => staff + '|' + bar;
    const voiceKey = g => g.staff + '|' + g.voice;
    glist.forEach(g => {
      const k = barKey(g.staff, Math.floor(g.start / BT()));
      if (!groupsInBar.has(k)) groupsInBar.set(k, new Map());
      const voices = groupsInBar.get(k);
      if (!voices.has(g.voice)) voices.set(g.voice, []);
      voices.get(g.voice).push(g);
    });

    const rests = [];
    if (L.showScore) {
      staves.forEach(({ offset }, i) => {
        for (let b = 0; b < song.bars; b++) {
          const voices = groupsInBar.get(barKey(i + 1, b)) || new Map();
          const vlist = [...voices.keys()]; if (!vlist.length) vlist.push(0);
          vlist.forEach(v => {
            const bs = b * BT(), be = bs + BT(), multi = vlist.length > 1;
            let cur = bs; const gaps = [];
            (voices.get(v) || []).forEach(g => {
              if (g.start > cur + 0.01) gaps.push([cur, g.start - cur]);
              cur = Math.max(cur, Math.min(be, g.start + Math.max(...g.notes.map(n => n.dur))));
            });
            if (cur < be - 0.01) gaps.push([cur, be - cur]);
            const col = multi ? VOICE_COLORS[v] : INK;
            gaps.forEach(([gs, gl]) => {
              const full = gs - bs < 0.01 && gl >= BT() - 0.01;
              (full ? [[0, 16]] : restsFor(gs - bs, gl)).forEach(([rt, rv]) => {
                rests.push({ bar: b, tick: bs + rt, duration: rv, staff: i + 1, offset, col, centered: full && !multi, dy: multi ? (v % 2 ? 10 : -8) : 0 });
              });
            });
          });
        }
      });
    }

    glist.forEach(group => {
      const staff = staves[group.staff - 1];
      const average = group.notes.reduce((sum, note) => sum + stepOf(written(note.pitch)), 0) / group.notes.length;
      const multi = groupsInBar.get(barKey(group.staff, Math.floor(group.start / BT()))).size > 1;
      group.stemUp = multi ? group.voice % 2 === 0 : average < stepOf(staff.bass ? 43 : 64) + 4;
    });
    // Beam consecutive equal short values inside a beat. This avoids crowding
    // a fast run with individual flags and makes its beat boundaries visible.
    const beams = [];
    const meter = SDAW.timeSig(song);
    const beat = 16 / meter.den * (meter.den === 8 && meter.num > 3 && meter.num % 3 === 0 ? 3 : 1);
    if (L.showScore) groupsInBar.forEach(voices => voices.forEach(voiceGroups => {
      let run = [];
      function finish() {
        if (run.length > 1) {
          const up = run.filter(g => g.stemUp).length >= run.length / 2;
          run.forEach(g => { g.stemUp = up; g.beam = run; });
          beams.push(run);
        }
        run = [];
      }
      voiceGroups.forEach(g => {
        g.duration = Math.max(...g.notes.map(baseDur));
        const symbol = symbolFor(g.duration);
        if (!FLAG_COUNT[symbol.sym] || symbol.dot || g.notes.some(n => n.tup)) {
          finish();
          return;
        }
        const previous = run[run.length - 1];
        const offset = group => group.start % BT();
        if (previous && (previous.duration !== g.duration ||
          Math.floor((offset(previous) + .001) / beat) !== Math.floor((offset(g) + .001) / beat) ||
          Math.abs(g.start - previous.start - previous.duration) > .01)) finish();
        run.push(g);
      });
      finish();
    }));
    layoutMeasures(L, song, glist, rests);
    const lines = L.systems.length;
    const header = scoreHeader(L, song, t, isGuitar);
    L.systemTop = header.systemTop;
    const H = L.systemTop + lines * L.sysH + 4;
    const root = svg('svg', { width: L.width, height: H, viewBox: `0 0 ${L.width} ${H}` });
    const add = (n) => { root.appendChild(n); return n; };
    const T = (x, y, txt, a) => add(svg('text', Object.assign({ x, y, fill: INK, 'font-size': 12 }, a || {}), txt));
    header.items.forEach(item => T(item.x, item.y, item.line, {
      'font-family': HEADER_FONT, 'font-size': item.size, 'font-weight': item.weight,
      fill: item.fill, class: item.className, 'text-anchor': 'middle'
    }));

    /* ---------------------------------------------- staves and bars --- */
    for (let ln = 0; ln < lines; ln++) {
      const y0 = L.systemTop + ln * L.sysH;
      const staffTop = y0 + L.staffOff, staffBot = y0 + L.scoreBottomOff, tabTop = y0 + L.tabOff, tabBot = tabTop + (L.nStr - 1) * TAB_SP;
      const { bars, end: x1 } = L.systems[ln];
      const firstBar = bars[0].index, barsHere = bars.length;
      if (L.showScore) {
        staves.forEach(({ offset, bass }) => {
          const top = y0 + offset;
          for (let i = 0; i < 5; i++) add(svg('line', { x1: 14, y1: top + i * 10, x2: x1, y2: top + i * 10, stroke: INK, 'stroke-width': 1 }));
    if(t.type==='drums'){for(const x of [24,31])add(svg('rect',{x,y:top+8,width:4,height:24,fill:INK}));}else
          T(16, top + (bass ? 30 : 36), bass ? '𝄢' : '𝄞', { 'font-size': bass ? 34 : 44, class: 'music' });
          if (isGuitar) T(26, top + (bass ? 52 : 58), '8', { 'font-size': 9 });
          if (ln === 0) {
            T(52, top + 18, String(SDAW.timeSig(song).num), { 'font-size': 19, 'font-weight': 800, 'text-anchor': 'middle' });
            T(52, top + 38, String(SDAW.timeSig(song).den), { 'font-size': 19, 'font-weight': 800, 'text-anchor': 'middle' });
          }
        });
        if (L.grandStaff) {
          const middle = (staffTop + staffBot) / 2;
          add(svg('line', { x1: 14, y1: staffTop, x2: 14, y2: staffBot, stroke: INK }));
          add(svg('path', { d: `M12 ${staffTop} C1 ${staffTop + 13} 14 ${middle - 10} 3 ${middle} C14 ${middle + 10} 1 ${staffBot - 13} 12 ${staffBot}`, fill: 'none', stroke: INK, 'stroke-width': 1.6 }));
        }
      }
      if (L.showTab) {
        for (let i = 0; i < L.nStr; i++) add(svg('line', { x1: 14, y1: tabTop + i * TAB_SP, x2: x1, y2: tabTop + i * TAB_SP, stroke: '#6b6b80', 'stroke-width': 0.9 }));
        ['T', 'A', 'B'].forEach((c, i) => T(30, tabTop + 12 + i * ((L.nStr - 1) * TAB_SP - 8) / 2.2, c, { 'font-size': 15, 'font-weight': 800, 'text-anchor': 'middle' }));
      }
      const vline = (x, w) => {
        if (L.showScore) add(svg('line', { x1: x, y1: staffTop, x2: x, y2: staffBot, stroke: INK, 'stroke-width': w || 1 }));
        if (L.showTab) add(svg('line', { x1: x, y1: tabTop, x2: x, y2: tabBot, stroke: INK, 'stroke-width': w || 1 }));
      };
      const dots = (x) => {
        if (L.showScore) staves.forEach(({ offset }) => [15, 25].forEach(dy => add(svg('circle', { cx: x, cy: y0 + offset + dy, r: 2.2, fill: INK }))));
        if (L.showTab) [0.36, 0.64].forEach(f => add(svg('circle', { cx: x, cy: tabTop + (tabBot - tabTop) * f, r: 2.2, fill: INK })));
      };
      for (let b = 0; b <= barsHere; b++) {
        const x = bars[b]?.x ?? x1, barNo = firstBar + b;
        const barW = bars[b]?.width;
        const prevM = marks[barNo - 1] || {}, m = marks[barNo] || {};
        const isEnd = barNo === song.bars;
        if (b > 0 && prevM.re) { vline(x - 8, 1); vline(x - 2.5, 3.5); dots(x - 14); if ((prevM.re | 0) > 2) T(x - 6, (L.showScore ? staffTop : tabTop) - 8, '×' + prevM.re, { 'font-size': 11, 'font-weight': 700, 'text-anchor': 'end' }); }
        else if (b > 0 && prevM.dbl) { vline(x - 5, 1); vline(x, 1); }
        else if (isEnd) { vline(x - 6, 1); vline(x - 1.5, 3.5); }
        else vline(x, 1);
        if (b < barsHere) {
          if (m.rs) { vline(x + 2, 3.5); vline(x + 7.5, 1); dots(x + 13); }
          T(x + 3, (L.showScore ? staffTop : tabTop) - 6, String(barNo + 1), { 'font-size': 10, fill: FAINT });
          // alternate ending bracket
          if (m.end && m.end.length) {
            const by = y0 + L.CH + 14, bx = x + 2, bw = barW - 6;
            add(svg('path', { d: `M${bx} ${by + 14} V${by} H${bx + bw}`, fill: 'none', stroke: INK, 'stroke-width': 1.2 }));
            T(bx + 5, by + 12, m.end.join('., ') + '.', { 'font-size': 12, 'font-weight': 700 });
          }
          let mx = x + 4;
          if (m.end && m.end.length) mx += 34;
          const markTxt = (txt, a) => { T(mx, y0 + L.CH + 24, txt, Object.assign({ 'font-size': 13, 'font-weight': 700, 'font-style': 'italic' }, a || {})); mx += txt.length * 8 + 10; };
          if (m.segno) markTxt('𝄋', { 'font-size': 22, class: 'music', 'font-style': 'normal' });
          if (m.coda) markTxt('𝄌', { 'font-size': 22, class: 'music', 'font-style': 'normal' });
          if (m.text) markTxt(m.text);
          if (m.fine) T(x + barW - 6, staffBot + 34, 'Fine', { 'font-size': 13, 'font-weight': 700, 'font-style': 'italic', 'text-anchor': 'end' });
          if (m.tocoda) T(x + barW - 6, staffTop - 22, 'To Coda 𝄌', { 'font-size': 12, 'font-weight': 700, 'font-style': 'italic', 'text-anchor': 'end' });
          if (m.jump) T(x + barW - 6, staffBot + 34, m.jump, { 'font-size': 12, 'font-weight': 700, 'font-style': 'italic', 'text-anchor': 'end' });
          const sec = song.sections.find(sc => sc.start === barNo);
          if (sec) {
            add(svg('rect', { x: x + 2, y: y0 - 2, width: sec.name.length * 7.5 + 12, height: 17, rx: 4, fill: sec.color }));
            T(x + 8, y0 + 11, sec.name, { 'font-size': 11, 'font-weight': 700, fill: '#fff' });
          }
        }
      }
      song.chords.forEach(c => { if (lineOf(L, c.tick) === ln) T(tickX(L, c.tick), y0 + L.CH - 2, c.name, { 'font-size': 15, 'font-weight': 700 }); });
    }

    /* ----------------------------------------------------------- notes --- */
    const sel = new Set(nt.printTarget ? [] : s.sel.noteIds);
    rests.forEach(r => {
      const bar = L.bars[r.bar], staffTop = L.systemTop + bar.line * L.sysH + r.offset;
      const x = r.centered ? bar.x + bar.width / 2 : tickX(L, r.tick);
      const y = staffTop + r.dy + (r.duration === 16 ? 12 : r.duration === 8 ? 20 : 26);
      T(x, y, REST_GLYPH[r.duration], { 'font-size': 26, class: 'music', fill: r.col, 'text-anchor': 'middle' });
    });

    // previous note on the same voice (for slides, h/p, ties)
    const lastByVoice = new Map(), slurStarts = new Map();
    const tupletRuns = {};                // staff and voice -> [groups]
    function noteY(group, note) {
      const staff = staves[group.staff - 1];
      return L.systemTop + lineOf(L, group.start) * L.sysH + staff.offset + 40 -
        (stepOf(written(note.pitch)) - stepOf(staff.bass ? 43 : 64)) * STEP;
    }
    beams.forEach(run => {
      const up = run[0].stemUp;
      const ys = run.map(g => up ? Math.min(...g.notes.map(n => noteY(g, n))) : Math.max(...g.notes.map(n => noteY(g, n))));
      const beamY = up ? Math.min(...ys) - 31 : Math.max(...ys) + 31;
      run.forEach(g => { g.beamY = beamY; });
    });
    glist.forEach(g => {
      const ln = lineOf(L, g.start), y0 = L.systemTop + ln * L.sysH;
      const staff = staves[g.staff - 1];
      const staffTop = y0 + staff.offset, staffBot = staffTop + 40, tabTop = y0 + L.tabOff;
      const bottomStep = stepOf(staff.bass ? 43 : 64);
      const x = tickX(L, g.start);
      const n0 = g.notes[g.notes.length - 1];
      const dur = Math.max(...g.notes.map(baseDur));
      const sym = symbolFor(dur);
      const vcol = multiVoiceTrack ? VOICE_COLORS[g.voice] : INK;
      const vk = voiceKey(g);
      const prev = lastByVoice.get(vk);
      lastByVoice.set(vk, g);
      const tech = n0.tech || {};

      if (L.showScore) {
        const ys = g.notes.map(n => staffBot - (stepOf(written(n.pitch)) - bottomStep) * STEP);
        const up = g.stemUp;
        g.notes.forEach((n, i) => {
          const y = ys[i], step = stepOf(written(n.pitch)) - bottomStep;
          const col = sel.has(n.id) ? ACCENT : vcol;
          for (let k = -2; k >= step; k -= 2) add(svg('line', { x1: x - 10, y1: staffBot - k * STEP, x2: x + 10, y2: staffBot - k * STEP, stroke: INK }));
          for (let k = 10; k <= step; k += 2) add(svg('line', { x1: x - 10, y1: staffBot - k * STEP, x2: x + 10, y2: staffBot - k * STEP, stroke: INK }));
          if (SDAW.isBlack(n.pitch)) T(x - 17, y + 5, '♯', { 'font-size': 15, fill: col, 'text-anchor': 'middle' });
          const tn = n.tech || {};
          const hollow = sym.sym === 'w' || sym.sym === 'h';
          if (tn.mute) {
            add(svg('path', { d: `M${x - 5} ${y - 5} L${x + 5} ${y + 5} M${x + 5} ${y - 5} L${x - 5} ${y + 5}`, stroke: col, 'stroke-width': 2, 'data-note': n.id }));
          } else if (tn.harm || tn.pinch || tn.aharm) {
            add(svg('polygon', { points: `${x - 6},${y} ${x},${y - 5} ${x + 6},${y} ${x},${y + 5}`, fill: hollow ? '#fff' : col, stroke: col, 'stroke-width': 1.5, 'data-note': n.id }));
          } else {
            add(svg('ellipse', { cx: x, cy: y, rx: 6.2, ry: 4.4, transform: `rotate(-20 ${x} ${y})`, fill: hollow ? '#fff' : col, stroke: col, 'stroke-width': hollow ? 1.8 : 1, 'data-note': n.id }));
          }
          if (tn.ghost) { T(x - 11, y + 5, '(', { 'font-size': 15, fill: col, 'text-anchor': 'middle' }); T(x + 11, y + 5, ')', { 'font-size': 15, fill: col, 'text-anchor': 'middle' }); }
          if (sym.dot) add(svg('circle', { cx: x + 11, cy: y - (step % 2 === 0 ? 3 : 0), r: 1.8, fill: col }));
          nt.pos.push({ id: n.id, x, y, line: ln, start: n.start, voice: g.voice });
          const bowSlur = tn.bowSlur;
          if (bowSlur === 'start') slurStarts.set(vk, { x, y, line: ln });
          if (bowSlur === 'stop' && slurStarts.has(vk)) {
            const from = slurStarts.get(vk), by = y - 10;
            const slur = (a, ay, b, by) => {
              if (b <= a) return;
              const span = b - a, h = Math.min(24, 7 + span * .06);
              const curve = ['M', a, ay, 'C', a + span * .3, ay - h, b - span * .3, by - h, b, by].join(' ');
              add(svg('path', { class: 'bow-slur', d: curve, fill: 'none', stroke: col, 'stroke-width': 1.25 }));
            };
            if (from.line === ln) slur(from.x + 2, from.y - 10, x - 2, by);
            else {
              slur(from.x + 2, from.y - 10, L.systems[from.line].end - 2, from.y - 10);
              slur(L.systems[ln].bars[0].x + 2, by, x - 2, by);
            }
            slurStarts.delete(vk);
          }
          // tie arc to the previous same-pitch note
          if (n.tie && prev) {
            if(n.continuation && n._ref) {
              const prior=drawnParts.get(n._ref);
              if(prior && prior.start<g.start)drawTie(prior);
            } else drawTie(prev);
          }
          drawnParts.set(n._ref||n,g);
          function drawTie(prev) {
            const pn = prev.notes.find(q => q.pitch === n.pitch);
            if (pn) {
              const prevLine = lineOf(L, prev.start);
              const px = tickX(L, prev.start), cy = y + (up ? 9 : -9);
              const arc = (x1, x2, y1) => {
                if (x2 <= x1) return;
                add(svg('path', { d: `M${x1} ${y1} Q ${(x1 + x2) / 2} ${y1 + (up ? 9 : -9)} ${x2} ${y1}`, fill: 'none', stroke: col, 'stroke-width': 1.3 }));
              };
              if (prevLine === ln) arc(px + 4, x - 4, cy);
              else {
                arc(px + 4, L.systems[prevLine].end - 2, cy - (ln - prevLine) * L.sysH);
                arc(tickBar(L, g.start).x + 2, x - 4, cy);
              }
            }
          }
        });
        const col = g.notes.some(n => sel.has(n.id)) ? ACCENT : vcol;
        const sx = up ? x + 5.6 : x - 5.6;
        const yStart = up ? Math.max(...ys) : Math.min(...ys);
        const yEnd = g.beamY ?? (up ? Math.min(...ys) - 32 : Math.max(...ys) + 32);
        if (sym.sym !== 'w') {
          add(svg('line', { x1: sx, y1: yStart, x2: sx, y2: yEnd, stroke: col, 'stroke-width': 1.3 }));
          const flags = g.beam ? 0 : FLAG_COUNT[sym.sym] || 0;
          for (let f = 0; f < flags; f++) {
            const fy = yEnd + (up ? f * 7 : -f * 7);
            add(svg('path', { d: up ? `M${sx} ${fy} q 10 8 6 20` : `M${sx} ${fy} q 10 -8 6 -20`, fill: 'none', stroke: col, 'stroke-width': 2 }));
          }
          if (tech.trem) [0, 6].forEach(o => add(svg('line', { x1: sx - 5, y1: (yStart + yEnd) / 2 + o + 3, x2: sx + 5, y2: (yStart + yEnd) / 2 + o - 3, stroke: col, 'stroke-width': 2.2 })));
        }
        // articulations opposite the stem
        const farY = up ? Math.max(...ys) + 13 : Math.min(...ys) - 11;
        if (tech.stacc) add(svg('circle', { cx: x, cy: farY, r: 2, fill: col }));
        if (tech.accent) T(x, up ? farY + (tech.stacc ? 10 : 4) : farY - (tech.stacc ? 6 : 0), '>', { 'font-size': 15, 'font-weight': 700, fill: col, 'text-anchor': 'middle' });
        if ((tech.h || tech.p || tech.slide === 'legato') && prev && lineOf(L, prev.start) === ln) {
          const px = tickX(L, prev.start), yTop = Math.min(...ys) - 12;
          add(svg('path', { d: `M${px} ${yTop} Q ${(px + x) / 2} ${yTop - 12} ${x} ${yTop}`, fill: 'none', stroke: INK, 'stroke-width': 1.2 }));
        }
        if (tech.vib || tech.wvib) T(x - 4, staffTop - 12, tech.wvib ? '〰〰' : '∿∿∿', { 'font-size': tech.wvib ? 13 : 16 });
        const pd = prev && prev.notes[prev.notes.length - 1].dyn;
        if (n0.dyn && n0.dyn !== pd) T(x - 6, staffBot + 24, n0.dyn, { 'font-size': 15, 'font-weight': 800, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' });
        if (tech.hair) {
          const nxt = glist.find(q => voiceKey(q) === vk && q.start > g.start);
          const ex = nxt && lineOf(L, nxt.start) === ln ? tickX(L, nxt.start) - 6 : x + 40;
          const yh = staffBot + 20;
          add(svg('path', { d: tech.hair === '<' ? `M${ex} ${yh - 5} L${x} ${yh} L${ex} ${yh + 5}` : `M${x} ${yh - 5} L${ex} ${yh} L${x} ${yh + 5}`, fill: 'none', stroke: INK, 'stroke-width': 1.2 }));
        }
        // tuplet runs
        if (n0.tup) (tupletRuns[vk] = tupletRuns[vk] || []).push({ g, x, up, yEnd, ln });
      }

      if (L.showLyrics) {
        g.notes.forEach(note => {
          const y = y0 + L.lyricOffset;
          if (note.lyric) {
            T(x, y, note.lyric, { class: 'lyric-syllable', 'text-anchor': 'middle', 'font-size': 12, 'data-lyric-note': note.id });
            // svg helper returns the node through add(); keep editing separate from note entry.
            const node = root.lastChild;
            if (node && !nt.printTarget) { node.addEventListener('mousedown', e => e.stopPropagation()); node.addEventListener('dblclick', e => { e.stopPropagation(); SDAW.lyrics.editNote(t, note); }); }
          } else if (note.lyricExtend) add(svg('line', { x1: x - 4, x2: x + 11, y1: y + 3, y2: y + 3, class: 'lyric-extender' }));
        });
      }
      if (L.showTab) {
        const tabBot = tabTop + (L.nStr - 1) * TAB_SP;
        const above = tabTop - 16;
        let markRow = 0;
        const markAbove = (txt, a) => { T(x - 6, above - 2 - markRow * 13, txt, Object.assign({ 'font-size': 10, 'font-weight': 700 }, a || {})); markRow++; };
        // slide label: written ONCE per beat, above the tab staff (not on every string, over the numbers)
        let slideMark = null;
        g.notes.forEach(n => {
          if (n.string === undefined) return;
          const tn = n.tech || {};
          const sy = tabTop + (L.nStr - 1 - n.string) * TAB_SP;
          const label = tabLabel(n);
          const w = tabLabelWidth(label);
          add(svg('rect', { x: x - w / 2, y: sy - 7, width: w, height: 14, fill: '#fbfaff' }));
          T(x, sy + 4.5, label, { 'font-size': 13, 'font-weight': 600, fill: sel.has(n.id) ? ACCENT : (multiVoiceTrack ? VOICE_COLORS[g.voice] : INK), 'text-anchor': 'middle', 'data-note': n.id });
          if (sel.has(n.id)) add(svg('rect', { x: x - w / 2 - 2, y: sy - 9, width: w + 4, height: 18, rx: 4, fill: 'rgba(155,92,255,.18)', stroke: ACCENT }));
          if (!L.showScore) nt.pos.push({ id: n.id, x, y: sy, line: ln, start: n.start, voice: g.voice });
          else nt.pos.push({ id: n.id, x, y: sy, line: ln, start: n.start, voice: g.voice, tab: true });
          // bends
          if (tn.bend) {
            const lab = BEND_LABEL[tn.bend] || (tn.bend / 2 + '');
            const type = tn.bendType || 'up', top = above + 4;
            const arrow = (ax, ay) => add(svg('path', { d: `M${ax - 4} ${ay + 7} L${ax} ${ay} L${ax + 4} ${ay + 7}`, fill: INK }));
            if (type === 'up' || type === 'release') {
              add(svg('path', { d: `M${x + 6} ${sy} Q ${x + 18} ${sy} ${x + 18} ${top + 2}`, fill: 'none', stroke: INK, 'stroke-width': 1.2 }));
              arrow(x + 18, top); T(x + 18, top - 4, lab, { 'font-size': 11, 'text-anchor': 'middle' });
              if (type === 'release') add(svg('path', { d: `M${x + 18} ${top + 2} Q ${x + 30} ${top + 2} ${x + 30} ${sy - 6}`, fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '3 2' }));
            } else {
              add(svg('line', { x1: x + 10, y1: sy - 6, x2: x + 10, y2: top + 3, stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': type === 'prerelease' ? '3 2' : null }));
              arrow(x + 10, top); T(x + 10, top - 4, lab, { 'font-size': 11, 'text-anchor': 'middle' });
              if (type === 'prerelease') {
                add(svg('path', { d: `M${x + 10} ${top + 2} Q ${x + 24} ${top + 2} ${x + 24} ${sy - 8}`, fill: 'none', stroke: INK, 'stroke-width': 1.2 }));
                add(svg('path', { d: `M${x + 20} ${sy - 15} L${x + 24} ${sy - 8} L${x + 28} ${sy - 15}`, fill: INK }));
              }
            }
          }
          // slides
          const sl = tn.slide;
          if (sl) {
            if ((sl === true || sl === 'shift' || sl === 'legato') && prev && lineOf(L, prev.start) === ln) {
              const pn = prev.notes.find(q => q.string === n.string) || prev.notes[0];
              const px = tickX(L, prev.start), upSl = pn && pn.fret < n.fret;
              add(svg('line', { x1: px + 8, y1: sy + (upSl ? 4 : -4), x2: x - 8, y2: sy + (upSl ? -4 : 4), stroke: INK, 'stroke-width': 1.3 }));
              if (!slideMark || sl === 'legato') slideMark = { x: (px + x) / 2, txt: sl === 'legato' ? 'sl. (leg.)' : 'sl.' };
              if (sl === 'legato') add(svg('path', { d: `M${px} ${sy - 9} Q ${(px + x) / 2} ${sy - 22} ${x} ${sy - 9}`, fill: 'none', stroke: INK, 'stroke-width': 1 }));
            } else if (sl === 'inBelow') add(svg('line', { x1: x - 17, y1: sy + 5, x2: x - 8, y2: sy - 1, stroke: INK, 'stroke-width': 1.3 }));
            else if (sl === 'inAbove') add(svg('line', { x1: x - 17, y1: sy - 5, x2: x - 8, y2: sy + 1, stroke: INK, 'stroke-width': 1.3 }));
            else if (sl === 'outDown') add(svg('line', { x1: x + 8, y1: sy - 1, x2: x + 18, y2: sy + 6, stroke: INK, 'stroke-width': 1.3 }));
            else if (sl === 'outUp') add(svg('line', { x1: x + 8, y1: sy + 1, x2: x + 18, y2: sy - 6, stroke: INK, 'stroke-width': 1.3 }));
          }
          // hammer / pull / tap arcs
          if ((tn.h || tn.p) && prev && lineOf(L, prev.start) === ln) {
            const px = tickX(L, prev.start);
            add(svg('path', { d: `M${px} ${sy - 9} Q ${(px + x) / 2} ${sy - 20} ${x} ${sy - 9}`, fill: 'none', stroke: INK, 'stroke-width': 1.1 }));
            T((px + x) / 2, sy - 19, tn.h ? 'H' : 'P', { 'font-size': 11, 'font-weight': 700, 'text-anchor': 'middle' });
          }
          if (tn.vib || tn.wvib) T(x + 6, sy - 8, tn.wvib ? '〰' : '∿∿', { 'font-size': 13 });
        });
        if (tech.tap) markAbove('T');
        if (tech.pm) markAbove('P.M.');
        if (tech.harm) markAbove('N.H.');
        if (tech.pinch) markAbove('A.H.');
        if (tech.aharm) markAbove('T.H.');
        if (tech.ring) markAbove('let ring', { 'font-style': 'italic', 'font-weight': 400 });
        if (tech.trem) markAbove('≡', { 'font-size': 14 });
        if (tech.accent && !L.showScore) markAbove('>');
        if (slideMark) {
          // one row higher when an H / P label of this beat already sits just above the tab
          const hp = g.notes.some(n => n.tech && (n.tech.h || n.tech.p));
          T(slideMark.x, above - 2 - (markRow + (hp ? 1 : 0)) * 13, slideMark.txt, { 'font-size': 10, 'text-anchor': 'middle', 'font-style': 'italic' });
        }
        const strum = tech.strum;
        if (strum && g.notes.length > 2) {
          const yA = tabTop - 4, yB = tabBot + 4;
          add(svg('line', { x1: x - 13, y1: yA, x2: x - 13, y2: yB, stroke: '#666', 'stroke-width': 1 }));
          add(svg('path', { d: strum === 'down' ? `M${x - 16} ${yB - 5} L${x - 13} ${yB} L${x - 10} ${yB - 5}` : `M${x - 16} ${yA + 5} L${x - 13} ${yA} L${x - 10} ${yA + 5}`, fill: 'none', stroke: '#666', 'stroke-width': 1.2 }));
        }
      }
    });

    beams.forEach(run => {
      const first = run[0], last = run[run.length - 1];
      const up = first.stemUp, side = up ? 5.6 : -5.6;
      const left = tickX(L, first.start) + side, right = tickX(L, last.start) + side;
      const flags = FLAG_COUNT[symbolFor(first.duration).sym];
      for (let level = 0; level < flags; level++) {
        const y = first.beamY + (up ? 1 : -1) * level * 4.8;
        add(svg('line', { x1: left, x2: right, y1: y, y2: y, stroke: INK, 'stroke-width': 3 }));
      }
    });

    // tuplet brackets: groups of 3 consecutive triplet notes in the same voice
    Object.values(tupletRuns).forEach(run => {
      for (let i = 0; i + 2 < run.length; i += 3) {
        const a = run[i], c = run[i + 2];
        if (a.ln !== c.ln) continue;
        const yb = a.up ? Math.min(a.yEnd, c.yEnd) - 8 : Math.max(a.yEnd, c.yEnd) + 8;
        add(svg('path', { d: `M${a.x} ${yb + (a.up ? 5 : -5)} V${yb} H${c.x + 6} V${yb + (a.up ? 5 : -5)}`, fill: 'none', stroke: INK, 'stroke-width': 1 }));
        add(svg('rect', { x: (a.x + c.x) / 2 - 2, y: yb - 7, width: 12, height: 13, fill: '#fbfaff' }));
        T((a.x + c.x) / 2 + 4, yb + 4, '3', { 'font-size': 11, 'font-weight': 700, 'font-style': 'italic', 'text-anchor': 'middle' });
      }
    });

    /* ---------------------------------------------- cursor + playhead --- */
    if (nt.printTarget) { nt.L = L; paper.replaceChildren(root); return; }      // print: no cursor / playhead
    const cl = lineOf(L, s.sel.cursor), cy0 = L.systemTop + cl * L.sysH, cx = tickX(L, s.sel.cursor);
    const cTop = cy0 + (L.showScore ? L.staffOff - 14 : L.tabOff - 14);
    const cBot = cy0 + (L.showTab ? L.tabOff + (L.nStr - 1) * TAB_SP + 12 : L.scoreBottomOff + 14);
    const vc = VOICE_COLORS[s.sel.voice];
    nt.cursorEl = svg('rect', { x: cx - 9, y: cTop, width: 18, height: cBot - cTop, rx: 4, fill: s.sel.voice ? vc + '22' : 'rgba(255,190,40,.18)', stroke: s.sel.voice ? vc : 'rgba(230,160,0,.8)', 'stroke-width': 1 });
    add(nt.cursorEl);
    nt.cursorStrEl = null; nt.cursorTrackId = t.id;
    if (L.showTab) {
      const cs = SDAW.clamp(s.sel.cursorString, 0, L.nStr - 1);
      nt.cursorStrEl = svg('rect', { x: cx - 9, y: cy0 + L.tabOff + (L.nStr - 1 - cs) * TAB_SP - 7, width: 18, height: 14, rx: 3, fill: 'none', stroke: '#e0a000', 'stroke-width': 2 });
      add(nt.cursorStrEl);
    }
    nt.playheadEl = svg('line', { x1: 0, y1: 0, x2: 0, y2: 0, stroke: '#e00098', 'stroke-width': 3, opacity: 0, 'pointer-events': 'none', class: 'score-playhead' });
    add(nt.playheadEl);
    /* the playhead that moves is an HTML bar on its own layer ABOVE the score: moving a line inside the
     * big score SVG made the browser repaint and re-send the whole score every frame of playback */
    paper.style.position = 'relative';
    nt.playheadBar = el('div', { class: 'score-playhead-bar', style: { position: 'absolute', left: '0px', top: '0px', width: '3px', height: '0px',
      background: '#e00098', borderRadius: '1.5px', pointerEvents: 'none', willChange: 'transform', opacity: '0' } });
    nt.phOff = null;
    nt.selRect = svg('rect', { x: 0, y: 0, width: 0, height: 0, fill: 'rgba(155,92,255,.12)', stroke: ACCENT, 'stroke-dasharray': '4 3', opacity: 0 });
    add(nt.selRect);
    nt.L = L;
    // Keep the old SVG mounted during layout. A zero-height paper can
    // otherwise force Chromium to discard both scroll offsets.
    paper.replaceChildren(root, nt.playheadBar);
    lastMode = nt.mode;
    nt.svgEl = root;
    nt.phLast = {};
    SDAW.workspaces?.fit();
    restoreViewport(saved, L);
    nt.updatePlayhead(SDAW.audio.getTick());
  };

  /**
   * Only the cursor moved (click, arrows, a new note): move the cursor boxes of the score / tab
   * instead of drawing the whole score again. false = a full redraw is needed (other track, other view…).
   */
  nt.moveCursor = function () {
    if (!['score', 'tab', 'scoretab'].includes(SDAW.app.view) || nt.printTarget) return false;
    const s = SDAW.store, t = s.selTrack(), L = nt.L;
    if (!t || !L || !nt.cursorEl || !nt.cursorEl.isConnected || nt.cursorTrackId !== t.id) return false;
    const cl = lineOf(L, s.sel.cursor), cy0 = L.systemTop + cl * L.sysH, cx = tickX(L, s.sel.cursor);
    const cTop = cy0 + (L.showScore ? L.staffOff - 14 : L.tabOff - 14);
    const cBot = cy0 + (L.showTab ? L.tabOff + (L.nStr - 1) * TAB_SP + 12 : L.scoreBottomOff + 14);
    nt.cursorEl.setAttribute('x', cx - 9); nt.cursorEl.setAttribute('y', cTop); nt.cursorEl.setAttribute('height', cBot - cTop);
    if (nt.cursorStrEl && L.showTab) {
      const cs = SDAW.clamp(s.sel.cursorString, 0, L.nStr - 1);
      nt.cursorStrEl.setAttribute('x', cx - 9); nt.cursorStrEl.setAttribute('y', cy0 + L.tabOff + (L.nStr - 1 - cs) * TAB_SP - 7);
    }
    return true;
  };

  /**
   * Render a track for printing / PDF (no cursor, no selection, fixed width).
   * mode: 'score' | 'tab' | 'scoretab'. Returns { svg (markup), width, height, systemTop, sysH, lines }.
   */
  nt.renderForPrint = function (trackId, mode, width) {
    const s = SDAW.store, keep = { tid: s.sel.trackId, mode: nt.mode, L: nt.L, svgEl: nt.svgEl, pos: nt.pos, vnotes: nt.vnotes, ph: nt.playheadEl, sr: nt.selRect };
    const box = document.createElement('div');
    try {
      s.sel.trackId = trackId; nt.mode = mode; nt.printTarget = box; nt.printWidth = width || 1060;
      nt.render();
      const svgEl = box.querySelector('svg');
      if (!svgEl) return null;
      const L = nt.L, lines = L.systems.length;
      return { svg: svgEl.outerHTML, inner: svgEl.innerHTML, width: L.width, height: +svgEl.getAttribute('height'), sysH: L.sysH, systemTop: L.systemTop, lines };
    } finally {
      s.sel.trackId = keep.tid; nt.mode = keep.mode; nt.printTarget = null; nt.printWidth = null;
      nt.L = keep.L; nt.svgEl = keep.svgEl; nt.pos = keep.pos; nt.vnotes = keep.vnotes; nt.playheadEl = keep.ph; nt.selRect = keep.sr;
    }
  };

  /** Where the pattern looped by PAT mode sits in the song: the clip of the selected track under the
   *  cursor, else its first clip, else any track's first clip; without one, the bar of the cursor. */
  function patternPlace() {
    const s = SDAW.store, p = s.selPattern(), cursor = s.sel.cursor || 0;
    if (p) for (const t of [s.selTrack(), ...s.song.tracks]) {
      const clips = (t?.clips || []).filter(c => c.patternId === p.id);
      if (clips.length) return (clips.find(c => cursor >= c.start && cursor < c.start + c.len) || clips[0]).start;
    }
    return Math.floor(cursor / BT()) * BT();
  }
  nt.patternPlace = patternPlace;          // 0.1.67 · also used by the clock (app.js) and the track preview
  nt.updatePlayhead = function (tick) {
    if (!nt.playheadEl || !nt.L) return;
    const L = nt.L, last = nt.phLast || (nt.phLast = {});
    // the bar (HTML, own layer) moves with a transform: no repaint of the score. Only changes are written.
    const bar = nt.playheadBar && nt.playheadBar.isConnected ? nt.playheadBar : null;
    const ph = nt.playheadEl;
    const setOp = v => { if (last.op === v) return; last.op = v; if (bar) bar.style.opacity = String(v); else ph.setAttribute('opacity', v); };
    if (!SDAW.audio.playing && tick === 0) { setOp(0); return; }
    // PAT mode loops one pattern from its own start: draw the line where that pattern sits in the song.
    // 0.1.65 · the PAT button (not only the editor's mini transport) now gets the pattern's place too.
    if (SDAW.audio.patternMode) tick += (SDAW.app.patPreview ? SDAW.app.previewOffset : patternPlace());
    nt.phTick = tick;                       // last drawn position (diagnostics and tests)
    const ln = lineOf(L, tick), y0 = L.systemTop + ln * L.sysH;
    const x = tickX(L, Math.min(tick, SDAW.store.songTicks() - 0.01));
    const xr = Math.round(x * 10) / 10;
    const y1 = y0 + (L.showScore ? L.staffOff - 16 : L.tabOff - 16);
    const y2 = y0 + (L.showTab ? L.tabOff + (L.nStr - 1) * TAB_SP + 14 : L.scoreBottomOff + 16);
    if (bar) {
      // where the score SVG starts inside the paper = the paper's padding (read once per render)
      if (!nt.phOff) { const cs = getComputedStyle(bar.parentElement); nt.phOff = { x: parseFloat(cs.paddingLeft) || 0, y: parseFloat(cs.paddingTop) || 0 }; }
      if (xr !== last.x || y0 !== last.y0) {
        bar.style.transform = 'translate(' + (nt.phOff.x + xr - 1.5) + 'px,' + (nt.phOff.y + y1) + 'px)';
        if (y0 !== last.y0) bar.style.height = (y2 - y1) + 'px';
        last.x = xr; last.y0 = y0;
      }
    } else {
      if (xr !== last.x) { ph.setAttribute('x1', xr); ph.setAttribute('x2', xr); last.x = xr; }
      if (y0 !== last.y0) { ph.setAttribute('y1', y1); ph.setAttribute('y2', y2); last.y0 = y0; }
    }
    setOp(1);
    if (SDAW.audio.playing && !editingTrack) keepPlayheadVisible(x, y0, L);
  };

  /* reading positions forces a layout of the whole page: follow the playhead ~8 times a second
   * (at once when it moves to another line of music) instead of every frame */
  let keepAt = 0, keepLine = null;
  function keepPlayheadVisible(x, systemTop, L) {
    const now = performance.now();
    if (now - keepAt < 120 && systemTop === keepLine) return;
    keepAt = now; keepLine = systemTop;
    const view = $('#view-notation');
    const bounds = view.getBoundingClientRect(), paper = nt.svgEl.getBoundingClientRect();
    if (!paper.width || !view.clientHeight) return;
    const scale = paper.width / L.width, screenScale = bounds.width / view.offsetWidth;
    const left = bounds.left + paletteW() * screenScale, right = bounds.left + view.clientWidth * screenScale;
    const top = bounds.top, bottom = top + view.clientHeight * screenScale;
    const px = paper.left + x * scale;
    const staff = paper.top + (systemTop + (L.showScore ? L.staffOff : L.tabOff)) * scale;
    const staffEnd = staff + (L.grandStaff ? L.scoreBottomOff - L.staffOff : L.showScore ? 40 : (L.nStr - 1) * TAB_SP) * scale;
    const margin = 28 * scale;
    if (right - left > 2 * margin) {
      if (px < left + margin) view.scrollLeft -= (left + margin - px) / screenScale;
      else if (px > right - margin) view.scrollLeft += (px - right + margin) / screenScale;
    }
    const upper = paper.top + (systemTop + (L.showScore ? Math.max(0, L.staffOff - 52) : L.tabOff - 32)) * scale;
    if (upper < top + 4 * scale || staffEnd > bottom - 8 * scale) {
      const target = view.scrollTop + (upper - top) / screenScale - 10;
      view.scrollTop = Math.max(0, target);
    }
  };

  nt.scrollToTick = function (tick) {
    followAgain();
    const t = SDAW.store.selTrack(); if (!t) return;
    SDAW.store.setCursor(tick);
    const L = nt.L, view = $('#view-notation');
    if (L && view && SDAW.workspaces?.zoom!=='full') {
      const line = lineOf(L, tick);
      view.scrollTop = line ? (L.systemTop + line * L.sysH)*(SDAW.workspaces?.scale||1) - 10 : 0;
    }
  };

  /* ============================================================ MOUSE == */
  function svgPoint(e) {
    const r = nt.svgEl.getBoundingClientRect(), sc = r.width / nt.svgEl.width.baseVal.value;
    return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc };
  }

  function onDown(e) {
    const s = SDAW.store, t = s.selTrack();
    if (!t || !nt.svgEl || e.button !== 0) return;
    SDAW.app.focusZone = 'notation';
    holdPage(); nt.typed = ''; nt.typedAt = 0;
    const p0 = svgPoint(e);
    const target = e.target && e.target.getAttribute && e.target.getAttribute('data-note');
    if(t.type==='drums')return clickAt(p0,target,e);
    let moved = false;
    const mv = (ev) => {
      const p = svgPoint(ev);
      if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 6) return;
      if (target && !moved) return;            // drags starting on a note are clicks
      moved = true;
      const x = Math.min(p0.x, p.x), y = Math.min(p0.y, p.y);
      nt.selRect.setAttribute('x', x); nt.selRect.setAttribute('y', y);
      nt.selRect.setAttribute('width', Math.abs(p.x - p0.x)); nt.selRect.setAttribute('height', Math.abs(p.y - p0.y));
      nt.selRect.setAttribute('opacity', 1);
    };
    const up = (ev) => {
      window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up);
      if (moved) {
        const p = svgPoint(ev);
        const x1 = Math.min(p0.x, p.x), x2 = Math.max(p0.x, p.x), y1 = Math.min(p0.y, p.y), y2 = Math.max(p0.y, p.y);
        const ids = [...new Set(nt.pos.filter(q => q.x >= x1 && q.x <= x2 && q.y >= y1 && q.y <= y2).map(q => q.id))];
        nt.selRect.setAttribute('opacity', 0);
        const first = nt.pos.filter(q => ids.includes(q.id)).sort((a, b) => a.start - b.start)[0];
        if (first) s.sel.cursor = first.start;
        s.selectNotes(ids, ev.shiftKey);
        SDAW.toast(ids.length + ' note(s) selected — click a duration or a technique in the palette to change them');
        return;
      }
      clickAt(p0, target, ev);
    };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  }

  function clickAt(p, target, e) {
    const s = SDAW.store, t = s.selTrack(), L = nt.L;
    const ln = Math.floor((p.y - L.systemTop) / L.sysH);
    if (ln < 0) return;
    const y0 = L.systemTop + ln * L.sysH;
    const bar = L.systems[ln]?.bars.find(b => p.x >= b.x && p.x < b.x + b.width);
    if (!bar) return;
    const offset = interpolate(bar.anchors, p.x - bar.x, 'x', 'tick');
    const step = Math.min(1, s.curDur());
    const B = BT(), tick = bar.index * B + SDAW.clamp(Math.round(offset / step) * step, 0, B - step);
    let hitId = target;
    if (!hitId) {
      const near = nt.pos.filter(q => q.line === ln && Math.abs(q.x - p.x) < 9 && Math.abs(q.y - p.y) < 9);
      if (near.length) hitId = near[0].id;
    }
    if(t.type==='drums'){
      const hit=nt.vnotes.find(n=>n.id===hitId);
      const time=hit?.start??Math.round(tick),row=hit?.row||pad;
      const clip=s.clipAt(t,time);
      if(clip&&s.pattern(clip.patternId)?.kind!=='drums')return;
      s.mutate('Edit percussion',()=>{
        let c=clip;
        if(!c){
          const a=Math.max(time-time%B, ...t.clips.filter(q=>q.start+q.len<=time).map(q=>q.start+q.len));
          const len=Math.min(time-time%B+B,...t.clips.filter(q=>q.start>time).map(q=>q.start))-a;
          const pat=SDAW.makePattern('drums','Beat',len,t.color);s.song.patterns.push(pat);c=s.placePattern(t,pat,a,len);
        }
        const pat=s.pattern(c.patternId),i=(time-c.start+(c.offsetTicks||0))%pat.length;
        pat.drum.rows[row][i]=pat.drum.rows[row][i]?0:100;
      });
      s.setCursor(time);return;
    }
    if (L.showTab && p.y > y0 + L.tabOff - 10) s.sel.cursorString = SDAW.clamp(L.nStr - 1 - Math.round((p.y - (y0 + L.tabOff)) / TAB_SP), 0, L.nStr - 1);
    if (hitId) {
      // Linked patterns reuse note IDs. Choose the occurrence under the
      // pointer, even when two copies share the same line of the TAB.
      const hp = nt.pos.filter(q => q.id === hitId && q.line === ln)
        .sort((a,b) => Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0] ||
        nt.pos.find(q => q.id === hitId);
      const vn = (nt.vnotes || []).find(n => n.id === hitId && n.start === hp?.start) ||
        (nt.vnotes || []).find(n => n.id === hitId);
      if (vn && L.showTab && vn.string != null) s.sel.cursorString = vn.string;
      if (hp) s.sel.cursor = hp.start;
      if (vn && vn.voice !== undefined) s.sel.voice = vn.voice || 0;
      s.selectNotes([hitId], e.shiftKey);
      if (vn) SDAW.audio.previewNote(t, vn.pitch, { dur: 0.4, tech: vn.tech });
    } else {
      s.sel.noteIds = [];
      s.setCursor(tick);
    }
  }

  /* ========================================================= KEYBOARD == */
  nt.handleKey = function (e) {
    const s = SDAW.store, t = s.selTrack();
    if (!t || t.type === 'drums' || e.ctrlKey && !['ArrowLeft', 'ArrowRight'].includes(e.key)) return false;
    const L = nt.L || layout(t);
    const k = e.key;
    if (/^[0-9]$/.test(k) && L.showTab) {
      holdPage();
      const now = performance.now();
      nt.typed = (now - nt.typedAt < 700 && nt.typed.length === 1) ? nt.typed + k : k;
      nt.typedAt = now;
      const fret = Math.min(CONFIG.guitar.frets, parseInt(nt.typed, 10));
      const str = SDAW.clamp(s.sel.cursorString, 0, L.nStr - 1);
      const tuning = t.type === 'bass' ? SDAW.BASS_TUNING : CONFIG.guitar.tuning;
      const vOld = s.trackNotes(t).find(n => Math.abs(n.start - s.sel.cursor) < 0.01 && n.string === str && (n.voice || 0) === s.sel.voice);
      if (vOld) s.mutate('Fret', () => { vOld._ref.fret = fret; vOld._ref.string = str; vOld._ref.pitch = tuning[str] + fret; });
      else s.insertNote(tuning[str] + fret, { string: str, fret, keepCursor: true });
      const n = s.trackNotes(t).find(q => Math.abs(q.start - s.sel.cursor) < 0.01 && q.string === str);
      if (n) { s.selectNotes([n.id]); SDAW.audio.previewNote(t, n.pitch, { dur: 0.4 }); }
      return true;
    }
    if (k === 'ArrowRight' || k === 'ArrowLeft') {
      const step = e.ctrlKey ? BT() : s.curDur();
      s.sel.noteIds = [];
      s.setCursor(s.sel.cursor + (k === 'ArrowRight' ? step : -step));
      const here = s.trackNotes(t).filter(n => Math.abs(n.start - s.sel.cursor) < 0.01 && (n.voice || 0) === s.sel.voice);
      if (here.length) s.selectNotes(here.map(n => n.id));
      return true;
    }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      const d = k === 'ArrowUp' ? 1 : -1;
      if (s.sel.noteIds.length) { SDAW.transposeSelection(e.shiftKey ? d * 12 : d); const f = s.selNotes()[0]; if (f) SDAW.audio.previewNote(t, f.pitch, { dur: 0.3 }); }
      else { s.sel.cursorString = SDAW.clamp(s.sel.cursorString + d, 0, L.nStr - 1); SDAW.bus.emit('selection', { type: 'cursor' }); }
      return true;
    }
    if (k === '+' || k === '-' || k === 'Add' || k === 'Subtract') {
      const list = CONFIG.grid.durations.map(d => d.ticks);
      let i = list.indexOf(s.sel.duration); if (i < 0) i = 2;
      i = SDAW.clamp(i + (k === '+' || k === 'Add' ? -1 : 1), 0, list.length - 1);
      SDAW.input.setDuration(list[i]);
      return true;
    }
    if (k === 'Delete' || k === 'Backspace') {
      if (s.sel.noteIds.length) s.deleteSelectedNotes();
      else { const n = s.trackNotes(t).find(q => Math.abs(q.start - s.sel.cursor) < 0.01 && q.string === s.sel.cursorString); if (n) s.mutate('Delete', () => { n._pattern.notes = n._pattern.notes.filter(q => q !== n._ref); }); }
      return true;
    }
    if (k === '.') { toggleDot(); return true; }
    const low = k.toLowerCase();
    if (low === 'r' && !e.shiftKey) { insertRest(); return true; }
    if (low === 'l' && !e.shiftKey) { s.setNoteProp('tie', true); return true; }
    const techKey = { h: 'h', p: 'p', t: 'tap', s: 'slide', '/': 'slide', b: 'bend', v: 'vib', x: 'mute', o: 'harm', k: 'pm', g: 'ghost', a: 'accent' }[low];
    if (techKey && !e.shiftKey) { if (techKey === 'slide') setSlide('shift'); else s.setTechnique(techKey); return true; }
    return false;
  };

  /* ========================================================= ACTIONS === */
  function insertRest() {
    const s = SDAW.store, t = s.selTrack(); if (!t) return;
    const here = s.trackNotes(t).filter(n => Math.abs(n.start - s.sel.cursor) < 0.01 && (n.voice || 0) === s.sel.voice);
    if (here.length) s.mutate('Rest', () => here.forEach(n => { n._pattern.notes = n._pattern.notes.filter(q => q !== n._ref); }));
    s.setCursor(s.sel.cursor + s.curDur());
  }
  function toggleDot() {
    const s = SDAW.store, notes = s.selNotes();
    if (notes.length) {
      s.mutate('Dot', () => {
        const changes = new Map();
        notes.forEach(n => {
          const b = n.tup ? n.dur * 1.5 : n.dur;
          const dotted = [12, 6, 3, 1.5, 0.75].some(v => Math.abs(b - v) < 0.01);
          changes.set(n, dotted ? n.dur / 1.5 : n.dur * 1.5);
        });
        s.rippleDurations(changes);           // the next notes move with it
      });
    } else { s.sel.dot = !s.sel.dot; renderPalette(); }
  }
  function toggleTriplet() {
    const s = SDAW.store;
    if (s.selNotes().length) s.setNoteProp('tup', 3);
    else { s.sel.tuplet = !s.sel.tuplet; renderPalette(); }
  }
  /** Slides between two notes (shift / legato) go on the later note(s) */
  function setSlide(type) {
    const s = SDAW.store, notes = s.selNotes();
    if (!notes.length) return SDAW.toast('Select the note(s) first');
    if (type === 'shift' || type === 'legato') {
      const starts = [...new Set(notes.map(n => n.start))].sort((a, b) => a - b);
      const vn = (nt.vnotes || []);
      if (starts.length < 2) {
        // one note selected: slide from the note before it
        const n = notes[0];
        const prev = vn.filter(q => q._ref !== n && (q.voice || 0) === (n.voice || 0) && q.start < (vn.find(v => v._ref === n) || {}).start);
        if (!prev.length) return SDAW.toast('A slide goes between two notes: select both notes (drag a box around them)');
      }
      const first = starts[0];
      const later = starts.length > 1 ? notes.filter(n => n.start !== first) : notes;
      s.mutate('Slide', () => {
        const all = later.every(n => n.tech && n.tech.slide === type);
        later.forEach(n => { n.tech = n.tech || {}; if (all) delete n.tech.slide; else n.tech.slide = type; });
      });
      return;
    }
    s.setTechnique('slide', type);
  }
  function setBend(semis) {
    const s = SDAW.store, notes = s.selNotes();
    if (!notes.length) return SDAW.toast('Select the note(s) first');
    s.mutate('Bend', () => {
      const all = notes.every(n => n.tech && n.tech.bend === semis);
      notes.forEach(n => { n.tech = n.tech || {}; if (all) { delete n.tech.bend; delete n.tech.bendType; } else { n.tech.bend = semis; n.tech.bendType = n.tech.bendType || 'up'; } });
    });
  }
  function setBendType(type) {
    const s = SDAW.store, notes = s.selNotes();
    if (!notes.length) return SDAW.toast('Select the note(s) first');
    s.mutate('Bend type', () => notes.forEach(n => { n.tech = n.tech || {}; if (!n.tech.bend) n.tech.bend = 2; n.tech.bendType = type; }));
  }
  function setDyn(d) { SDAW.store.setNoteProp('dyn', d); }
  function moveToVoice(v) {
    const s = SDAW.store, notes = s.selNotes();
    if (!notes.length) return SDAW.toast('Select notes first');
    s.mutate('Voice', () => notes.forEach(n => { if (v) n.voice = v; else delete n.voice; }));
  }
  /** Bar tools act on the bar of the cursor (click in a bar first) */
  function targetBars() { return [Math.floor(SDAW.store.sel.cursor / BT())]; }
  function barTool(kind) {
    const s = SDAW.store, bars = targetBars().sort((a, b) => a - b);
    const first = bars[0], last = bars[bars.length - 1];
    if (kind === 'rs') return s.setBarMark(first, 'rs', !s.barMark(first).rs);
    if (kind === 're') {
      if (s.barMark(last).re) return s.setBarMark(last, 're', null);
      return SDAW.ask('How many times is it played? (2 = play twice)', '2', v => s.setBarMark(last, 're', Math.max(2, parseInt(v, 10) || 2)));
    }
    if (kind === 'end') {
      const cur = s.barMark(first).end;
      return SDAW.ask('Alternate ending number(s) for bar ' + (first + 1) + ' (e.g. 1  or  1,2 — empty to remove)', cur ? cur.join(',') : '1', v => {
        const list = v.split(/[ ,]+/).map(x => parseInt(x, 10)).filter(x => x > 0);
        bars.forEach(b => s.setBarMark(b, 'end', list.length ? list : null));
      });
    }
    if (kind === 'dbl') return s.setBarMark(last, 'dbl', !s.barMark(last).dbl);
    if (kind === 'segno') return s.setBarMark(first, 'segno', !s.barMark(first).segno);
    if (kind === 'coda') return s.setBarMark(first, 'coda', !s.barMark(first).coda);
    if (kind === 'fine') return s.setBarMark(last, 'fine', !s.barMark(last).fine);
    // D.C. / D.S. cycle through their forms on every click (and are PLAYED: audio.js unfoldBars)
    if (kind === 'dc' || kind === 'ds') {
      const forms = kind === 'dc' ? ['D.C. al Fine', 'D.C. al Coda', 'D.C.'] : ['D.S. al Coda', 'D.S. al Fine', 'D.S.'];
      const cur = s.barMark(last).jump, i = forms.indexOf(cur);
      const next = i < 0 ? forms[0] : (i < forms.length - 1 ? forms[i + 1] : null);
      if (next) SDAW.toast(next + ' on bar ' + (last + 1) + (next.includes('Fine') ? ' — mark the end with Fine' : next.includes('Coda') ? ' — mark "To Coda" and the Coda bar' : '') + ' · click again for the next form');
      return s.setBarMark(last, 'jump', next);
    }
    if (kind === 'tocoda') return s.setBarMark(last, 'tocoda', !s.barMark(last).tocoda);
    if (kind === 'text') return SDAW.ask('Text over bar ' + (first + 1), s.barMark(first).text || '', v => s.setBarMark(first, 'text', v));
    if (kind === 'clear') return s.mutate('Clear bar marks', song => bars.forEach(b => { if (song.barMarks) delete song.barMarks[b]; }));
  }

  /* ========================================================== PALETTE == */
  /**
   * Palette buttons: [symbol, help, action, isActive?]
   * Active state reflects the selected notes (or the next note settings).
   */
  function renderPalette() {
    if (SDAW.cancelRender) SDAW.cancelRender('npal');
    const box = $('#npal'); if (!box) return;
    box.classList.toggle('hidden', !nt.paletteOpen);
    if (!nt.paletteOpen) return;
    const s = SDAW.store, notes = s.selNotes();
    if(s.selTrack()?.type==='drums'){
      box.replaceChildren(el('h3',{},'Percussion'),el('p',{},'Choose a sound, then click the staff to add a hit or click a hit to remove it. Linked patterns update together.'));
      SDAW.DRUM_ROWS.forEach(r=>box.append(el('button',{class:'btn '+(r.id===pad?'primary':''),style:{display:'block',margin:'4px 0',width:'100%'},onclick:()=>{pad=r.id;renderPalette()}},r.name)));
      return;
    }
    const has = (fn) => notes.length > 0 && notes.every(fn);
    const T = (k, v) => has(n => n.tech && (v === undefined ? !!n.tech[k] : n.tech[k] === v));
    const btn = (sym, help, fn, on, cls) => el('button', { class: 'np-btn' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), 'data-help': help, onclick: fn }, sym);
    const sec = (title, buttons) => el('div', { class: 'np-sec' }, [el('div', { class: 'np-title' }, title), el('div', { class: 'np-grid' }, buttons)]);
    box.innerHTML = '';
    const nsel = notes.length;
    box.appendChild(el('div', { class: 'np-head' }, [el('b', {}, 'Palette'), el('span', {}, nsel ? nsel + ' selected' : 'next note')]));

    box.appendChild(sec('Voice', [0, 1, 2, 3].map(v => el('button', {
      class: 'np-btn voice' + (s.sel.voice === v ? ' on' : ''), style: { '--vc': VOICE_COLORS[v] },
      'data-help': 'Voice ' + (v + 1) + ': write notes with their own rhythm in the same bar (voice 1 stems up, voice 2 stems down). Shift+click = move the selected notes to this voice.',
      onclick: (e) => { if (e.shiftKey) moveToVoice(v); else { s.sel.voice = v; SDAW.bus.emit('selection', { type: 'voice' }); } }
    }, String(v + 1)))));

    const durs = [[16, '𝅝', 'Whole'], [8, '𝅗𝅥', 'Half'], [4, '♩', 'Quarter'], [2, '♪', 'Eighth'], [1, '𝅘𝅥𝅯', '16th'], [0.5, '𝅘𝅥𝅰', '32nd']];
    box.appendChild(sec('Duration', durs.map(([tk, sym, name]) => btn(sym, name + ' — click with notes selected to change their duration', () => SDAW.input.setDuration(tk), s.sel.duration === tk, 'music'))
      .concat([
        btn('•', 'Dotted (.) — on the selected notes or the next note', toggleDot, nsel ? has(n => [12, 6, 3, 1.5, 0.75].some(v => Math.abs((n.tup ? n.dur * 1.5 : n.dur) - v) < 0.01)) : s.sel.dot),
        btn('³', 'Triplet (3 in the time of 2)', toggleTriplet, nsel ? has(n => n.tup) : s.sel.tuplet),
        btn('𝄽', 'Rest (R): clears the cursor position and moves on', insertRest, false, 'music'),
        btn('⁀', 'Tie (L): joins the note to the previous note of the same pitch', () => s.setNoteProp('tie', true), has(n => n.tie)),
        btn('⇥', 'Shift next notes: when a duration changes, the following notes of the voice move with it (on) or stay where they are (off)', () => { s.sel.ripple = !s.sel.ripple; SDAW.toast(s.sel.ripple ? 'Duration changes shift the next notes' : 'Duration changes keep the next notes in place'); renderPalette(); }, s.sel.ripple)
      ])));

    box.appendChild(sec('Dynamics', ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'].map(d => btn(d, 'Dynamic ' + d + ' (sets the note volume)', () => setDyn(d), has(n => n.dyn === d), 'dyn'))
      .concat([btn('<', 'Crescendo (gets louder up to the next note)', () => s.setTechnique('hair', '<'), T('hair', '<')), btn('>', 'Decrescendo', () => s.setTechnique('hair', '>'), T('hair', '>'))])));

    box.appendChild(sec('Articulation', [
      btn('>', 'Accent (A)', () => s.setTechnique('accent'), T('accent')),
      btn('•̣', 'Staccato (short)', () => s.setTechnique('stacc'), T('stacc')),
      btn('( )', 'Ghost note (G): softer, in parentheses', () => s.setTechnique('ghost'), T('ghost')),
      btn('ring', 'Let ring', () => s.setTechnique('ring'), T('ring'), 'small'),
      btn('P.M.', 'Palm mute (K)', () => s.setTechnique('pm'), T('pm'), 'small'),
      btn('✕', 'Dead note (X)', () => s.setTechnique('mute'), T('mute')),
      btn('≡', 'Tremolo picking', () => s.setTechnique('trem'), T('trem')),
      btn('↓', 'Strum / pick stroke down', () => s.setTechnique('strum', 'down'), T('strum', 'down')),
      btn('↑', 'Strum / pick stroke up', () => s.setTechnique('strum', 'up'), T('strum', 'up'))
    ]));

    box.appendChild(sec('Guitar', [
      btn('H', 'Hammer-on (H)', () => s.setTechnique('h'), T('h')),
      btn('P', 'Pull-off (P)', () => s.setTechnique('p'), T('p')),
      btn('T', 'Tapping (T)', () => s.setTechnique('tap'), T('tap')),
      btn('∿', 'Vibrato (V)', () => s.setTechnique('vib'), T('vib')),
      btn('〰', 'Wide vibrato', () => s.setTechnique('wvib'), T('wvib')),
      btn('◇', 'Natural harmonic (O)', () => s.setTechnique('harm'), T('harm')),
      btn('A.H.', 'Artificial / pinch harmonic', () => s.setTechnique('pinch'), T('pinch'), 'small')
    ]));

    box.appendChild(sec('Slides', [
      btn('⟋', 'Shift slide between two notes (select both notes)', () => setSlide('shift'), T('slide', 'shift') || T('slide', true)),
      btn('⟋⁀', 'Legato slide between two notes (select both notes)', () => setSlide('legato'), T('slide', 'legato'), 'small'),
      btn('↗', 'Slide in from below', () => setSlide('inBelow'), T('slide', 'inBelow')),
      btn('↘', 'Slide in from above', () => setSlide('inAbove'), T('slide', 'inAbove')),
      btn('⤵', 'Slide out downwards', () => setSlide('outDown'), T('slide', 'outDown')),
      btn('⤴', 'Slide out upwards', () => setSlide('outUp'), T('slide', 'outUp'))
    ]));

    box.appendChild(sec('Bends', [[0.5, '¼'], [1, '½'], [2, 'full'], [3, '1½'], [4, '2']].map(([v, lab]) => btn(lab, 'Bend ' + lab + (v === 2 ? ' (1 tone)' : ''), () => setBend(v), T('bend', v), 'small'))
      .concat([
        btn('⤴', 'Bend up', () => setBendType('up'), T('bendType', 'up')),
        btn('⤴⤵', 'Bend and release', () => setBendType('release'), T('bendType', 'release'), 'small'),
        btn('↑', 'Pre-bend (bend before picking)', () => setBendType('pre'), T('bendType', 'pre')),
        btn('↧', 'Bend down (pre-bend and release)', () => setBendType('prerelease'), T('bendType', 'prerelease'))
      ])));

    const bm = s.barMark(targetBars()[0]);
    box.appendChild(sec('Bars (bar ' + (targetBars()[0] + 1) + ')', [
      btn('𝄆', 'Repeat start', () => barTool('rs'), bm.rs, 'music'),
      btn('𝄇', 'Repeat end (asks how many times)', () => barTool('re'), s.barMark(targetBars().slice(-1)[0]).re, 'music'),
      btn('1.', 'Alternate ending (1st, 2nd…)', () => barTool('end'), bm.end && bm.end.length),
      btn('‖', 'Double bar line', () => barTool('dbl'), s.barMark(targetBars().slice(-1)[0]).dbl),
      btn('𝄋', 'Segno', () => barTool('segno'), bm.segno, 'music'),
      btn('𝄌', 'Coda', () => barTool('coda'), bm.coda, 'music'),
      btn('Fine', 'Fine', () => barTool('fine'), s.barMark(targetBars().slice(-1)[0]).fine, 'small'),
      btn('→𝄌', '"To Coda": after the D.C. / D.S., the music jumps from here to the Coda bar', () => barTool('tocoda'), s.barMark(targetBars().slice(-1)[0]).tocoda, 'small'),
      btn('D.C.', 'D.C. al Fine', () => barTool('dc'), false, 'small'),
      btn('D.S.', 'D.S. al Coda', () => barTool('ds'), false, 'small'),
      btn('TXT', 'Text over the bar', () => barTool('text'), !!bm.text, 'small'),
      btn('⌫', 'Clear the marks of the bar(s)', () => barTool('clear'))
    ]));
    box.appendChild(el('div', { class: 'np-foot' }, 'Repeats and alternate endings are played. Drag a box over the score to select several notes.'));
  }

  /* ============================================================ TOOLS == */
  nt.tools = function (box) {
    const s = SDAW.store;
    box.appendChild(el('button', {id:'scoreFollow', class:'tool-btn labeled on',
      title:'Volver a seguir la reproducción sin cambiar la nota seleccionada',
      'data-help':'Follow playback again. You can keep editing while the music plays.',
      onclick:resumeScore}, '↪ Follow'));
    followButton();
    box.appendChild(el('button', {
      class: 'tool-btn labeled', 'data-help': 'Change the song title shown on the score and in exports',
      onclick: () => SDAW.app.renameSong()
    }, '✎ Edit title'));
    box.appendChild(el('button', { class: 'tool-btn labeled' + (nt.paletteOpen ? ' on' : ''), 'data-help': 'Show / hide the notation palette', onclick: () => { nt.paletteOpen = !nt.paletteOpen; nt.render(); SDAW.app.renderEditor(); } }, '🎼 Palette'));
    const pick = el('select', { class: 'track-pick', 'data-help': 'Track shown in the score / tab', 'aria-label':'Active track', onchange: e => { s.selectTrack(e.target.value); const t=s.selTrack(); SDAW.app.showView(t.type==='audio'?'wave':['guitar','bass'].includes(t.type)?SDAW.workspaces.notation:'score'); } },
      s.song.tracks.map(t => el('option', { value: t.id, selected: t.id === s.sel.trackId ? true : null }, (SDAW.TRACK_ICONS[t.type] || '') + ' ' + t.name)));
    box.appendChild(pick);
    // 0.1.67 · ▶ ❚❚ ■ of this track only: from the playback cursor to the end of the phrase (track-preview.js)
    if (SDAW.trackPreview) SDAW.trackPreview.tools(box);
    box.appendChild(el('button', { class: 'tool-btn labeled danger', 'data-help': 'Delete selected notes (Delete)', onclick: () => s.deleteSelectedNotes() }, '🗑 Delete'));
  };

  /** Drops on the score / tab / piano roll: progressions, or a new sound for the track */
  function dropOnEditor(p) {
    const t = SDAW.store.selTrack();
    if (p.kind === 'progression') return SDAW.insertProgressionAtCursor(p.genre);
    if (p.kind === 'rhythm') return SDAW.createGroove(p.genre);
    if (p.kind === 'finst') return SDAW.factory.applyInstrument(p.instId, t && t.type !== 'drums' ? t : null);
    if (p.kind === 'instrument') return SDAW.applyInstrument(p, t && t.id);
    if (p.kind === 'sample') return SDAW.sampleAsInstrument(p, t && t.id);
  }
  SDAW.dropOnEditor = dropOnEditor;

  nt.init = function () {
    const view = $('#view-notation');
    const pal = el('div', { class: 'npal', id: 'npal' });
    view.insertBefore(pal, view.firstChild);
    $('#paper').addEventListener('mousedown', onDown);
    const manual = e => { if (!e.target.closest?.('#npal')) holdPage(); };
    view.addEventListener('wheel', manual, { passive:true });
    view.addEventListener('touchstart', manual, { passive:true });
    view.addEventListener('pointerdown', manual);
    SDAW.bus.on('transport', e => { if (e?.playing !== undefined || e?.seek) followAgain(); });
    SDAW.bus.on('songLoaded', followAgain);
    $('#paper').setAttribute('data-help', 'Click = cursor / select a note · drag a box = select several notes · in the tab type fret numbers (0-9) · ←/→ move · palette on the left for durations, techniques and bars.');
    SDAW.makeDropTarget(view, 'progression rhythm finst instrument sample', p => dropOnEditor(p));
    SDAW.bus.on('selection', () => { if (['score', 'tab', 'scoretab'].includes(SDAW.app.view)) SDAW.renderSoon('npal', renderPalette); });
  };

})(window.SDAW);
