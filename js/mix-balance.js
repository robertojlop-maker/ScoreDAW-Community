/* =============================================================================
 *  MIX-BALANCE.JS — equal loudness for every instrument at the 60 % fader
 *  -----------------------------------------------------------------------------
 *  What it does
 *    • Every track has a LEVEL TRIM (track.mixLevel) that sits AFTER the fader:
 *         … pedals → fader (vol, automation) → LEVEL TRIM → pan → master
 *      The trim makes every instrument sound equally loud when its fader is at
 *      60 % (0.1.14; 80 % in 0.1.13). New songs start with every fader at 60 %,
 *      the lead guitar at 80 % (louder) and the bass at 50 % (softer): see
 *      CONFIG_MIX.faders. The fader, its automation (fades) and the dynamics of the notes
 *      still act on top of it, exactly as before.
 *    • ROLES: the instrument that carries the melody sounds a little above the
 *      band. The singer is +3 dB over the music; a lead instrument is +1 dB while
 *      the singer sings (its fills stay under the voice), +3 dB when it plays the
 *      melody, and +4.5 dB in its solo, so in a guitar solo the guitar is the
 *      loudest thing of the song. The level glides into each section (1 beat).
 *    • Two ways to get the trim:
 *        1. plan()    — new songs from the generator: a calibration table of the
 *                       loudness of each instrument (measured on many generated
 *                       songs with the analyzer below), instant.
 *        2. balance() — "⚖ Balance levels" in the Mixer: renders the song offline
 *                       once (like an export), measures each track alone
 *                       (K-weighted, gated loudness, ITU-R BS.1770 style) and sets
 *                       the exact trims of THIS song.
 *    • Tracks with no trim (old projects) sound exactly as before (gain 1).
 *
 *  Data saved with the project (per track):
 *    track.mixLevel = { trim: dB, role: 'vocal'|'melody'|'choir'|'drums'|'bass'|'band',
 *                       roleDb: dB (the role level; also for sections without their own level),
 *                       secDb: { sectionId: dB } | null   (a lead: its level in each section),
 *                       lufs: measured loudness at the 60 % fader | null, by: 'table' | 'measured' | 'none' }
 *    The section levels follow the sections by id: inserting bars, moving sections or changing the
 *    time signature keeps each level on its section.
 *
 *  Load order: after audio.js and model.js, before songgen.js (index.html).
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG -- */
  const CONFIG_MIX = {
    enabled: true,
    fader: 0.60,              // the fader where every instrument sounds equally loud (0.1.14: 60 %; 0.1.13: 80 %)
    // default fader of new / balanced tracks by kind (Rober, 14-dic-2026): everything at 60 %, the lead guitar
    // at 80 % (it sounds louder than the band), the bass at 50 % (softer)
    faders: { singer: 0.70, leadGuitar: 0.80, bass: 0.50 },
    targetLufs: -21,          // loudness of every instrument alone at the 60 % fader (before the roles), track output before the master
    tableFader: 0.80,         // the fader at which the calibration table below was measured
    trimLimit: 18,            // the trim never goes beyond ±18 dB
    orchestralLimit: 9,       // classical / symphonic songs of the generator: ±9 dB (a glockenspiel or the timpani
                              // keep their place in the orchestra instead of sounding like the violins)
    // role levels in dB over the band (the band = drums, bass, chords, strums, arpeggios, horns, choir)
    roles: {
      band: 0, drums: 0, bass: 0,
      choir: 1,               // backing vocals: a little over the band, under the lead singer
      vocal: 3,               // the lead singer: a little above the music, the whole song
      leadFill: 1,            // a lead instrument while the singer sings (fills between phrases)
      melody: 3,              // a lead instrument that carries the melody (intros, instrumental themes)
      solo: 4.5               // a lead instrument in its solo: the loudest thing of that moment
    },
    singsWhen: 0.12,          // a section "is sung" when the singer covers this share of it
    playsWhen: 0.18,          // a lead instrument "plays" a section when it covers this share of it
    soloName: /solo|instrumental|break|interlude/i,   // section names that mean "instrumental feature"
    rampBeats: 1,             // the level glides over this many beats before a section starts
    measure: {
      block: 0.1,             // loudness segments of 100 ms (gating blocks are 4 of them = 400 ms)
      absoluteGate: -70,      // LUFS
      relativeGate: -10,      // LU under the ungated loudness
      minSeconds: 1.2,        // less audible material than this: the track is not measured
      tail: 0.6               // seconds rendered after the end of the song
    },
    // CALIBRATION: loudness (LUFS) of each instrument alone at the 80 % fader (tableFader), without automation and
    // without trim — the median of generated songs measured with balance() (see the log of 0.1.13).
    // Keys, from the most precise to the most general (role = vocal, melody, band, drums, bass, choir):
    //   'instrument|preset|role' → 'instrument|preset' → 'instrument|role' → 'instrument' → 'engine:type' → 'type'
    reference: {
      // Reference levels measured with the JS double cut and the JS02 live amp chain.
      "JS Double Cut HH|JS02 A · Round pick": -14.1,
      "JS Double Cut HH|JS02 B · Velvet": -16.3,
      "JS Double Cut HH|JS02 C · Singing highs": -14.5,
      "JS Double Cut HH|JS02 D · Soft dynamics": -13.7,
      "JS Double Cut HH|JS02 E · Long bloom": -16.6,
      "JS Double Cut HH|JS Rhythm": -22.2,
      "JS Double Cut HH|JS Harmony": -18.5,
      "808 Bass": -25.6,
      "808 Bass|bass": -25.6,
      "808 Kit": -20.5,
      "808 Kit|drums": -20.5,
      "Accordion": -26.0,
      "Accordion|melody": -26.0,
      "Acoustic Kit": -20.1,
      "Acoustic Kit|drums": -20.1,
      "Alto Sax": -17.2,
      "Alto Sax|band": -16.6,
      "Alto Sax|melody": -17.8,
      "Bassoon": -26.4,
      "Bassoon|band": -26.4,
      "Bong\u00f3": -19.1,
      "Bong\u00f3|drums": -19.1,
      "Cello Section": -21.2,
      "Cello Section|band": -21.2,
      "Clarinet": -29.5,
      "Clarinet|band": -29.5,
      "Claves": -23.6,
      "Claves|drums": -23.6,
      "Clavinet": -12.7,
      "Clavinet|band": -12.7,
      "Concert Harp": -29.0,
      "Concert Harp|band": -29.0,
      "Congas": -19,
      "Congas|drums": -19,
      "Contrabass": -35.5,
      "Contrabass|band": -35.5,
      "Electric Bass - Finger": -17.1,
      "Electric Bass - Finger|bass": -17.1,
      "Electric Bass - Pick": -15.5,
      "Electric Bass - Pick|bass": -15.5,
      "Electric Piano": -25.6,
      "Electric Piano|band": -25.6,
      "Fiddle": -28.9,
      "Fiddle|band": -30.4,
      "Fiddle|melody": -27.5,
      "Flute": -25.7,
      "Flute|melody": -25.7,
      "French Horn": -29.6,
      "French Horn|band": -29.6,
      "Glockenspiel": -47.4,
      "Glockenspiel|band": -47.4,
      "Grand Piano": -22.8,
      "Grand Piano|band": -22.8,
      "G\u00fcira": -28.9,
      "G\u00fcira|drums": -28.9,
      "G\u00fciro": -25.7,
      "G\u00fciro|drums": -25.7,
      "Maracas": -33.9,
      "Maracas|drums": -33.9,
      "Melodica": -26.8,
      "Melodica|melody": -26.8,
      "Oboe": -34.8,
      "Oboe|band": -34.8,
      "Orchestral Flute": -26.8,
      "Orchestral Flute|band": -26.8,
      "Orchestral Percussion": -26.0,
      "Orchestral Percussion|band": -26.0,
      "Orchestral Trombone": -41.3,
      "Orchestral Trombone|band": -41.3,
      "Orchestral Trumpet": -37.4,
      "Orchestral Trumpet|band": -37.4,
      "Organ": -14.8,
      "Organ|band": -14.8,
      "Pluck": -34.3,
      "Pluck|band": -34.3,
      "Real Acoustic Guitar (Steel)": -15.9,
      "Real Acoustic Guitar (Steel)|Room": -15.9,
      "Real Acoustic Guitar (Steel)|Room|band": -15.3,
      "Real Acoustic Guitar (Steel)|Room|melody": -24.5,
      "Real Acoustic Guitar (Steel)|band": -15.3,
      "Real Acoustic Guitar (Steel)|melody": -24.5,
      "Real Classical Guitar (Nylon)": -18.8,
      "Real Classical Guitar (Nylon)|Room": -18.8,
      "Real Classical Guitar (Nylon)|Room|band": -18.6,
      "Real Classical Guitar (Nylon)|Room|melody": -27.1,
      "Real Classical Guitar (Nylon)|band": -18.6,
      "Real Classical Guitar (Nylon)|melody": -27.1,
      "Real Electric - Hollow Body": -29.9,
      "Real Electric - Hollow Body|Jazz Clean": -29.9,
      "Real Electric - Hollow Body|Jazz Clean|melody": -29.9,
      "Real Electric - Hollow Body|melody": -29.9,
      "Real Electric - Les Paul": -19.0,
      "Real Electric - Les Paul|Brown Sound (Plexi)": -11.7,
      "Real Electric - Les Paul|Brown Sound (Plexi)|band": -11.7,
      "Real Electric - Les Paul|Brown Sound Lead": -14.1,
      "Real Electric - Les Paul|Brown Sound Lead|melody": -14.1,
      "Real Electric - Les Paul|Crunch (TS-808 + Plexi)": -17.8,
      "Real Electric - Les Paul|Crunch (TS-808 + Plexi)|band": -17.8,
      "Real Electric - Les Paul|Lead (TS + Delay)": -20.8,
      "Real Electric - Les Paul|Lead (TS + Delay)|melody": -20.8,
      "Real Electric - Les Paul|Metal (MT-2)": -12.1,
      "Real Electric - Les Paul|Metal (MT-2)|band": -12.1,
      "Real Electric - Les Paul|Rock Distortion (DS-1)": -17.5,
      "Real Electric - Les Paul|Rock Distortion (DS-1)|band": -17.5,
      "Real Electric - Les Paul|band": -17.6,
      "Real Electric - Les Paul|melody": -20.7,
      "Real Electric - Stratocaster": -13.8,
      "Real Electric - Stratocaster|Ballad Hall": -18.9,
      "Real Electric - Stratocaster|Ballad Hall|melody": -18.9,
      "Real Electric - Stratocaster|Blues Overdrive (BD-2)": -6.5,
      "Real Electric - Stratocaster|Blues Overdrive (BD-2)|band": -6.3,
      "Real Electric - Stratocaster|Blues Overdrive (BD-2)|melody": -6.9,
      "Real Electric - Stratocaster|Clean + Chorus": -13.5,
      "Real Electric - Stratocaster|Clean + Chorus|band": -12.7,
      "Real Electric - Stratocaster|Clean + Chorus|melody": -16.7,
      "Real Electric - Stratocaster|Country Twang": -12.7,
      "Real Electric - Stratocaster|Country Twang|melody": -12.7,
      "Real Electric - Stratocaster|Funk (Comp + Clean)": -13.8,
      "Real Electric - Stratocaster|Funk (Comp + Clean)|band": -13.8,
      "Real Electric - Stratocaster|Lead Clean (Delay)": -18.1,
      "Real Electric - Stratocaster|Lead Clean (Delay)|melody": -18.1,
      "Real Electric - Stratocaster|Reggae Skank (Spring)": -20.6,
      "Real Electric - Stratocaster|Reggae Skank (Spring)|band": -20.6,
      "Real Electric - Stratocaster|band": -13.2,
      "Real Electric - Stratocaster|melody": -17.4,
      "Saw Lead": -21.4,
      "Saw Lead|melody": -21.4,
      "Shaker": -31.2,
      "Shaker|drums": -31.2,
      "Soft Pad": -25.2,
      "Soft Pad|band": -25.2,
      "String Ensemble": -14.7,
      "String Ensemble|band": -14.7,
      "Synthesizer - Analog Pad": -22.7,
      "Synthesizer - Analog Pad|band": -22.7,
      "Synthesizer - Bass": -23.8,
      "Synthesizer - Bass|bass": -23.8,
      "Synthesizer - Warm Poly": -23.1,
      "Synthesizer - Warm Poly|band": -23.1,
      "Tambora": -17.2,
      "Tambora|drums": -17.2,
      "Tenor Sax": -22.4,
      "Tenor Sax|melody": -22.4,
      "Timbales": -22.6,
      "Timbales|drums": -22.6,
      "Timpani": -35.7,
      "Timpani|band": -35.7,
      "Trombone": -20.7,
      "Trombone|melody": -20.7,
      "Trumpet": -20.1,
      "Trumpet|band": -19.4,
      "Trumpet|melody": -21.8,
      "Upright Bass": -15.7,
      "Upright Bass|bass": -15.7,
      "Upright Piano": -15.3,
      "Upright Piano|band": -15.3,
      "Viola Section": -27.0,
      "Viola Section|band": -27.0,
      "Violin Section": -28.5,
      "Violin Section|band": -31.9,
      "Violin Section|melody": -25.1,
      "Voz Viva": -18.5,
      "Voz Viva|vocal": -18.5,
      "bass": -16.8,
      "bass:bass": -16.7,
      "bowed:keys": -47.4,
      "bowed:strings": -29.5,
      "drums": -20.4,
      "drums:drums": -20.4,
      "gen:bass": -25.6,
      "gen:keys": -12.7,
      "gen:strings": -27.5,
      "gen:synth": -25.4,
      "guitar": -17.6,
      "harp:keys": -29.0,
      "keys": -21.6,
      "keys:keys": -15.3,
      "pianorig:bass": -23.8,
      "pianorig:keys": -21.6,
      "pianorig:strings": -22.7,
      "pianorig:synth": -23.1,
      "rig:guitar": -17.6,
      "strings": -27.0,
      "strings:strings": -14.7,
      "synth": -21.7,
      "synth:synth": -21.4,
      "vocal": -18.5,
      "vozviva:vocal": -18.5,
      "windrig:synth": -21.3
    }
  };
  SDAW.CONFIG_MIX = CONFIG_MIX;

  const MB = SDAW.mixBalance = { CONFIG: CONFIG_MIX };
  const dbToGain = db => Math.pow(10, db / 20);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const isPlugin = t => !!(SDAW.desktop && SDAW.desktop.isPluginTrack && SDAW.desktop.isPluginTrack(t));

  /* ------------------------------------------------------------ the trim -- */
  /** Gain of the level trim of a track at `tick` (tick null = the role level without sections). */
  // The two editable soloists exchange the tune. Keep level changes downstream
  // of the faders so automation and the dry vocal recordings remain intact.
  function duetPart(song,t) {
    if (!song?.gen?.duet?.roles?.length) return 0;
    if (t.engine==='vozviva') return t.styleTrack==='vox'?1:t.styleTrack==='vox2'?2:0;
    return /^bv\d+$/.test(t.styleTrack) && t.mixLevel?.role==='choir'?3:0;
  }
  function duetDb(t,tick) {
    const song=SDAW.store?.song, part=duetPart(song,t);
    if (!part) return 0;
    const measured=t.mixLevel.by==='measured';
    if (part===3) return t.backing?0:measured?-4:-7;
    // Measured at 60% on the two reference duets. Diva already has a source lift.
    const voice=t.params?.vv?.voice;
    let db=measured?0:voice==='power01c'?5:voice==='diva01j'?0:voice==='soul01'?4.75:3;
    if(t.mixLevel.legacyDuet)db+=1.07;
    if(tick==null)return db;
    const roles=song.gen.duet.roles;
    let lo=0,hi=roles.length;
    while(lo<hi){const m=(lo+hi)>>>1;if(roles[m].start<=tick)lo=m+1;else hi=m}
    const attenuation=r=>!r||r.melody===part||r.response==='solo'?0:r.response==='melisma'?-4:-2.6;
    const current=attenuation(roles[lo-1]),next=roles[lo];
    // Smooth the handover over the last two sixteenths of the phrase.
    const fade=next?clamp(1-(next.start-tick)/2,0,1):0;
    return db+current+(attenuation(next)-current)*fade;
  }
  MB.restoreDuet=function(song){
    if(!song.gen?.duet?.roles?.length)return;
    const lead=song.tracks.find(t=>duetPart(song,t)===1);
    const partner=song.tracks.find(t=>duetPart(song,t)===2);
    // Old generated songs skipped the partner. Respect measured or cleared mixes.
    if(!partner || partner.mixLevel || lead?.mixLevel?.by!=='table')return;
    partner.mixLevel={...lead.mixLevel,secDb:null,legacyDuet:Math.abs(partner.vol-.564)<.0001};
  };
  MB.gainAt = function (t, tick) {
    const L = t && t.mixLevel;
    if (!CONFIG_MIX.enabled || !L || isPlugin(t)) return 1;
    let db = (+L.trim || 0) + duetDb(t,tick);
    const pts = tick !== null && tick !== undefined ? MB.points(t) : null;
    db += pts ? SDAW.autoValue(pts, tick) : (+L.roleDb || 0);
    return dbToGain(clamp(db, -CONFIG_MIX.trimLimit - 6, CONFIG_MIX.trimLimit + 6) + (+L.focusDb || 0));
  };
  /** Does the trim change along the song (section roles)? */
  MB.moving = t => !!(CONFIG_MIX.enabled && t && t.mixLevel && (t.mixLevel.secDb || (t.engine==='vozviva' && duetPart(SDAW.store?.song,t))) && !isPlugin(t));

  /**
   * Role level points of a lead along the song [{ t: tick, v: dB }], from its section levels and the
   * sections as they are now. The level glides during the beat (rampBeats) before a section starts.
   * Cached per track until the sections or the levels change.
   */
  const pointCache = new WeakMap();
  MB.points = function (t) {
    const L = t && t.mixLevel, song = SDAW.store && SDAW.store.song;
    if (!L || !L.secDb || !song || !song.sections || !song.sections.length) return null;
    const B = SDAW.barTicks(song), sig = B + '|' + song.sections.map(x => x.id + ':' + x.start + ':' + x.length).join(',') + '|' + JSON.stringify(L.secDb) + '|' + L.roleDb;
    const hit = pointCache.get(t);
    if (hit && hit.sig === sig) return hit.pts;
    const levels = song.sections.slice().sort((a, b) => a.start - b.start)
      .map(x => ({ start: x.start * B, db: L.secDb[x.id] !== undefined ? L.secDb[x.id] : (+L.roleDb || 0) }));
    const pts = pointsFrom(levels, song);
    pointCache.set(t, { sig, pts });
    return pts;
  };
  /** Total level of a track in dB (trim + role), for the mixer readout. */
  MB.levelDb = function (t) {
    const L = t && t.mixLevel; if (!L) return null;
    return (+L.trim || 0) + (+L.roleDb || 0) + duetDb(t,null) + (+L.focusDb || 0);
  };

  /* ------------------------------------------------------------- roles -- */
  /** Role of a track: from the style specs of the generator when known, otherwise from the track. */
  MB.roleOf = function (t, spec) {
    const r = spec && spec.role;
    if (r === 'vocal') return 'vocal';
    if (r === 'choir') return 'choir';
    if (r === 'drums' || t.type === 'drums') return 'drums';
    if (r === 'bass') return 'bass';
    if (r === 'melody' || (spec && (spec.lead || spec.leadOf))) return 'melody';   // leadOf: the harmony of a lead (twin guitars)
    if (r) return 'band';
    // a project without style specs (old songs, user tracks)
    if (t.engine === 'vozviva') return /choir|backing|harmony|coro/i.test(t.name + ' ' + (t.styleTrack || '')) ? 'choir' : 'vocal';
    if (/\bbass\b|bajo/i.test(t.name + ' ' + t.instrument) && t.type !== 'drums') return 'bass';
    if (/lead|solo|melod/i.test(t.name + ' ' + (t.styleTrack || ''))) return 'melody';
    return 'band';
  };

  /** Share (0..1) of the ticks a..b covered by the notes of a track. */
  function coverage(song, t, a, b) {
    if (!(b > a)) return 0;
    const S = SDAW.store, prev = S.song;
    S.song = song;
    let spans;
    try { spans = S.trackNotes(t).filter(n => n.start < b && n.start + n.dur > a).map(n => [Math.max(a, n.start), Math.min(b, n.start + n.dur)]); }
    finally { S.song = prev; }
    if (!spans.length) {
      // audio clips / drum patterns: the clips that touch the range
      const len = t.clips.reduce((s, c) => s + Math.max(0, Math.min(b, c.start + c.len) - Math.max(a, c.start)), 0);
      return t.type === 'drums' || t.type === 'audio' ? clamp(len / (b - a), 0, 1) : 0;
    }
    spans.sort((x, y) => x[0] - y[0]);
    let covered = 0, s0 = spans[0][0], e0 = spans[0][1];
    for (let i = 1; i < spans.length; i++) {
      if (spans[i][0] <= e0 + 2) e0 = Math.max(e0, spans[i][1]);   // gaps under 2 ticks (a 32nd) are legato
      else { covered += e0 - s0; s0 = spans[i][0]; e0 = spans[i][1]; }
    }
    covered += e0 - s0;
    return clamp(covered / (b - a), 0, 1);
  }

  /** The role level (dB) of every lead in every section: [{ id, start, end, db }] per track id. */
  MB.sectionLevels = function (song, roles) {
    const R = CONFIG_MIX.roles, B = SDAW.barTicks(song), out = {};
    const secs = (song.sections || []).map(s => ({ id: s.id, name: s.name || '', a: s.start * B, b: (s.start + s.length) * B }));
    const voices = song.tracks.filter(t => roles[t.id] === 'vocal' && !t.mute);
    secs.forEach(sec => {
      sec.sung = voices.some(v => coverage(song, v, sec.a, sec.b) >= CONFIG_MIX.singsWhen);
      sec.soloName = CONFIG_MIX.soloName.test(sec.name);
    });
    song.tracks.forEach(t => {
      const role = roles[t.id];
      if (role !== 'melody') { out[t.id] = null; return; }
      out[t.id] = secs.map(sec => {
        const plays = coverage(song, t, sec.a, sec.b) >= CONFIG_MIX.playsWhen;
        let db = R.melody;
        if (sec.sung) db = R.leadFill;                       // under the singer
        else if (plays && sec.soloName) db = R.solo;         // its solo
        return { id: sec.id, start: sec.a, end: sec.b, db };
      });
    });
    return out;
  };

  /** Automation points (dB) from section levels: the level glides during the beat before a section. */
  function pointsFrom(levels, song) {
    if (!levels || levels.length < 2) return null;
    const ramp = Math.max(1, Math.round(CONFIG_MIX.rampBeats * SDAW.beatTicks(song)));
    const pts = [{ t: 0, v: levels[0].db }];
    for (let i = 1; i < levels.length; i++) {
      if (levels[i].db === levels[i - 1].db) continue;
      const at = levels[i].start;
      pts.push({ t: Math.max(pts[pts.length - 1].t, at - ramp), v: levels[i - 1].db }, { t: at, v: levels[i].db });
    }
    return pts.length > 1 ? pts : null;
  }

  /* -------------------------------------------------------- calibration -- */
  /** Calibration keys of a track, most precise first (the same instrument is louder as a rhythm part). */
  MB.keysOf = function (t, role) {
    const inst = String(t.instrument || '').replace(/^Voz Viva · .*/, 'Voz Viva');
    const preset = t.rigFx || '';
    role = role || (t.mixLevel && t.mixLevel.role) || MB.roleOf(t, null);
    return [inst + '|' + preset + '|' + role, inst + '|' + preset, inst + '|' + role, inst, (t.engine || '') + ':' + (t.type || ''), String(t.type || '')];
  };
  /** Expected loudness (LUFS at 80 %) of a track from the calibration table, or null. */
  MB.reference = function (t, role) {
    const ref = CONFIG_MIX.reference;
    for (const k of MB.keysOf(t, role)) if (ref[k] !== undefined) return ref[k];
    return null;
  };

  /** gain of a fader position in dB (ScoreDAW's fader is quadratic: gain = vol² × 1.2) */
  const faderDb = v => 20 * Math.log10(Math.max(1e-6, v * v * 1.2));
  /** Is this track a lead guitar? (a lead / its harmony, played by a guitar) */
  MB.isLeadGuitar = function (t, role) {
    if ((role || (t.mixLevel && t.mixLevel.role)) !== 'melody') return false;
    return t.type === 'guitar' || /guitar|gtr|les paul|strat|telecaster|hollow body|requinto/i.test((t.instrument || '') + ' ' + (t.name || ''));
  };
  /** Default fader of a track: vocals 70 %, lead guitar 80 %, bass 50 %, others 60 %. */
  MB.defaultFader = function (t, role) {
    role = role || (t.mixLevel && t.mixLevel.role) || MB.roleOf(t, null);
    if (role==='vocal'||role==='choir') return CONFIG_MIX.faders.singer;
    if (MB.isLeadGuitar(t, role)) return CONFIG_MIX.faders.leadGuitar;
    if (role === 'bass') return CONFIG_MIX.faders.bass;
    return CONFIG_MIX.fader;
  };
  /** Trim of a track from its loudness `lufs` measured with the fader at `atFader` (equal loudness at CONFIG_MIX.fader). */
  function trimFor(lufs, atFader, limit) {
    if (lufs === null || lufs === undefined) return 0;
    const t = CONFIG_MIX.targetLufs - lufs + faderDb(atFader) - faderDb(CONFIG_MIX.fader);
    return Math.round(clamp(t, -limit, limit) * 10) / 10;
  }
  /** Fader to its default position: the automation (fades) keeps its shape, scaled to the new fader. */
  function faderTo(t, v) {
    const old = +t.vol;
    if (t.auto && t.auto.vol && t.auto.vol.length && old > 0.001) {
      const k = v / old;
      t.auto.vol.forEach(p => { p.v = clamp(Math.round(p.v * k * 1000) / 1000, 0, 1); });
    }
    t.vol = v;
  }

  /** Role, role level and section points of every track (keeps the trims). */
  // Store the new calibration only when composing or explicitly balancing.
  // An opened mix without focusDb keeps its old gain, including its fades.
  function foreground(song,t,role){
    const m=t.mixLevel;
    const voice=faderDb(1)-faderDb(CONFIG_MIX.faders.singer);
    if(role==='vocal')return voice;
    if(role==='choir'){
      if(!t.backing)return voice;
      // Keep the existing per-singer colour and group-size compensation.
      // Dry vocal takes in the reference mixes were 8–10 dB behind the lead.
      const family=song.gen?.backing?.family;
      const lift=m.by==='measured'?5.7:family==='blues'?9.7:family==='funk'?7.55:8.25;
      const intro=song.sections[0],part=song.gen?.backing?.entrance;
      if(intro&&part&&m.secDb){
        // The opening used to need its own large solo boost.
        m.secDb[intro.id]=m.roleDb+(part==='choirOnly'?-2:part==='choirBand'?0:-.5);
      }
      return voice+lift;
    }
    if(SDAW.ensemble?.is(t)||t.instrument==='String Ensemble')
      return faderDb(.30)-faderDb(.60);
    if(MB.isLeadGuitar(t,role)){
      for(const sec of song.sections){
        if(!CONFIG_MIX.soloName.test(sec.name))continue;
        m.secDb??={};m.secDb[sec.id]=(m.secDb[sec.id]??m.roleDb)+2;
      }
      return 3;
    }
    return 0;
  }

  function applyRoles(song, roles) {
    const levels = MB.sectionLevels(song, roles), R = CONFIG_MIX.roles;
    song.tracks.forEach(t => {
      if (!t.mixLevel) return;
      const role = roles[t.id];
      t.mixLevel.role = role;
      t.mixLevel.roleDb = role === 'melody' ? R.melody : (R[role] !== undefined ? R[role] : 0);
      if(t.backing&&role==='choir')t.mixLevel.roleDb=SDAW.backingVocals.level(song,t,t.mixLevel.by==='measured');
      t.mixLevel.secDb=t.backing&&role==='choir'?SDAW.backingVocals.levels(song,t):null;
      const lv = role === 'melody' ? (levels[t.id] || []) : [];
      if (lv.length && lv.every(x => x.db === lv[0].db)) t.mixLevel.roleDb = lv[0].db;     // one level for the whole song
      else if (lv.length) { t.mixLevel.secDb = {}; lv.forEach(x => { t.mixLevel.secDb[x.id] = x.db; }); }
      t.mixLevel.focusDb=foreground(song,t,role);
      if(song.gen?.balladScene) SDAW.balladDynamics.balance(song,t,role);
      if(song.gen?.prelude?.track===t.id && t.type==='guitar' && song.sections[0]){
        const m=t.mixLevel,id=song.sections[0].id;
        m.secDb??={};
        m.secDb[id]=(m.secDb[id]??m.roleDb)-(role==='melody'?5:1.5);
      }
      if(song.gen?.salsaBand)SDAW.salsaBand?.balance(song,t);
      delete t.mixLevel.pts;
    });
  }

  /**
   * NEW SONGS (songgen.js): faders at 60 % (lead guitar 80 %, bass 50 %), trims from the calibration table,
   * roles from the style.
   * `specs` are the style tracks of the generator (role, lead). Called at the very end of the
   * generation: the arrangement fades already written are scaled to the new fader (faderTo).
   */
  MB.plan = function (song, specs, opts) {
    if (!CONFIG_MIX.enabled || !song || !song.tracks.length) return song;
    const roles = {}, limit = (opts && opts.limit) || CONFIG_MIX.trimLimit;
    song.tracks.forEach(t => {
      const spec = (specs || []).find(s => s.id === t.styleTrack);
      roles[t.id] = MB.roleOf(t, spec);
      faderTo(t, MB.defaultFader(t, roles[t.id]));
      if (isPlugin(t)) { t.mixLevel = null; return; }
      const ref = MB.reference(t, roles[t.id]);
      t.mixLevel = { trim: trimFor(ref, CONFIG_MIX.tableFader, limit),
        role: roles[t.id], roleDb: 0, secDb: null, lufs: null, by: ref === null ? 'none' : 'table' };
    });
    applyRoles(song, roles);
    return song;
  };

  /* ------------------------------------------------------------ analyzer -- */
  /** Gated loudness (LUFS) of 100 ms segment powers p[from..to): BS.1770 400 ms blocks, 75 % overlap. */
  MB.gated = function (p, from, to) {
    const M = CONFIG_MIX.measure, L = x => -0.691 + 10 * Math.log10(x + 1e-20);
    from = Math.max(0, from | 0); to = Math.min(p.length, to === undefined ? p.length : to | 0);
    const blocks = [];
    for (let i = from; i + 4 <= to; i++) blocks.push((p[i] + p[i + 1] + p[i + 2] + p[i + 3]) / 4);
    const abs = blocks.filter(b => L(b) > M.absoluteGate);
    if (abs.length * M.block < M.minSeconds) return null;
    const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) + M.relativeGate;
    const g = abs.filter(b => L(b) > rel);
    return Math.round(L(g.reduce((a, b) => a + b, 0) / g.length) * 100) / 100;
  };

  /**
   * Measure every track alone (one offline render of the whole song, like an export): each chain gets
   * a K-weighting filter and two analysers (L / R) after its pan; every 100 ms of the render the energy
   * of the last 100 ms is read. The faders are set to 60 % (CONFIG_MIX.fader), the volume automation and the trims are
   * left out (they are what this measurement is for). Returns { id: { lufs, sections:[lufs…] } }.
   * opts.asIs: measure the tracks as they are mixed now (faders, fades and trims included) — used by the
   * tests to check the result of a balance.
   */
  MB.measure = async function (opts) {
    opts = opts || {};
    const A = SDAW.audio, S = SDAW.store, song = S.song, M = CONFIG_MIX.measure;
    const ids = (opts.trackIds || song.tracks.filter(t => !t.mute && t.clips.length && !isPlugin(t)).map(t => t.id));
    if (!ids.length) return {};
    const taps = {}, seg = {};
    let sr = 44100, block = 0;
    const buf = await A.renderOffline({
      trackIds: ids, linear: true, tail: M.tail, sampleRate: opts.sampleRate,
      onProgress: opts.onProgress,
      prepareSong: copy => copy.tracks.forEach(t => {
        if (opts.asIs || !ids.includes(t.id)) return;
        t.vol = CONFIG_MIX.fader; if (t.auto) delete t.auto.vol; t.mixLevel = null;
      }),
      onGraph: (oc, chains) => {
        sr = oc.sampleRate; block = Math.round(M.block * sr);
        ids.forEach(id => {
          const ch = chains[id]; if (!ch) return;
          // K-weighting (BS.1770): a +4 dB high shelf near 1.7 kHz and a high-pass near 38 Hz
          const shelf = oc.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 1682; shelf.gain.value = 4;
          const hp = oc.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; hp.Q.value = -6;
          const split = oc.createChannelSplitter(2);
          const an = [oc.createAnalyser(), oc.createAnalyser()];
          an.forEach(a => { a.fftSize = 8192; });
          ch.pan.connect(shelf); shelf.connect(hp); hp.connect(split);
          split.connect(an[0], 0); split.connect(an[1], 1);
          taps[id] = an; seg[id] = [];
        });
        // read the analysers every 100 ms (between the 3-second windows of the scheduler: +50 ms)
        const data = new Float32Array(8192), total = oc.length / sr;
        for (let k = 0, t = M.block * 1.5; t < total - 0.01; k++, t = M.block * (1.5 + k)) {
          oc.suspend(t).then(() => {
            try {
              ids.forEach(id => {
                const an = taps[id]; if (!an) return;
                let p = 0;
                an.forEach(a => {
                  a.getFloatTimeDomainData(data);
                  let s = 0; for (let i = 8192 - block; i < 8192; i++) s += data[i] * data[i];
                  p += s / block;
                });
                seg[id].push(p);
              });
            } finally { oc.resume(); }
          }).catch(() => { /* a suspend on a scheduler boundary: that segment is skipped */ });
        }
      }
    });
    void buf;
    // segment k is read at 0.15 + 0.1·k s of render time and holds the 100 ms before it; the song starts
    // at 0.1 s of the render, so segment k is centred on second 0.1·k of the song
    const B = SDAW.barTicks(song), td = A.tickDur(), segOf = sec => Math.round(sec / M.block);
    const secs = (song.sections || []).map(s => [segOf(s.start * B * td), segOf((s.start + s.length) * B * td)]);
    const out = {};
    ids.forEach(id => {
      const p = seg[id] || [];
      out[id] = { lufs: MB.gated(p), sections: secs.map(([a, b]) => MB.gated(p, a, b)), seconds: p.length * M.block };
    });
    return out;
  };

  /**
   * "⚖ Balance levels": measure this song and set the faders (vocals 70 %, lead guitar 80 %, bass 50 %, others 60 %), the trims
   * of each track and the roles.
   * One undo step. Tracks that could not be measured keep the calibration table (or no trim).
   */
  MB.balance = async function (opts) {
    opts = opts || {};
    const S = SDAW.store, song = S.song;
    if (S.rendering) throw new Error('Wait for the render or export to finish.');
    const result = await MB.measure({ onProgress: opts.onProgress });
    if (S.song !== song) throw new Error('The project changed while it was being measured. Balance it again.');
    S.mutate('Balance levels', () => {
      const roles = {};
      song.tracks.forEach(t => {
        // generated songs keep the role their style gave them; other tracks are recognised by name / engine
        roles[t.id] = (t.mixLevel && t.mixLevel.role) || MB.roleOf(t, null);
        if (isPlugin(t)) return;
        const m = result[t.id];
        faderTo(t, MB.defaultFader(t, roles[t.id]));
        const measured = m && m.lufs !== null, ref = measured ? m.lufs : MB.reference(t, roles[t.id]);
        t.mixLevel = { trim: trimFor(ref, measured ? CONFIG_MIX.fader : CONFIG_MIX.tableFader, CONFIG_MIX.trimLimit),
          // A fresh measurement already includes the calibrated Diva source.
          ...(measured && t.params?.vv?.voice==='diva01j' ? {divaLevel:1} : {}),
          role: roles[t.id], roleDb: 0, secDb: null, lufs: m ? m.lufs : null, by: m && m.lufs !== null ? 'measured' : (ref === null ? 'none' : 'table') };
      });
      applyRoles(song, roles);
    });
    song.tracks.forEach(t => SDAW.audio.updateTrack(t));
    return result;
  };

  /** Remove the trims (the mix sounds like before ScoreDAW 0.1.13). */
  MB.clear = function () {
    const S = SDAW.store;
    S.mutate('Clear level balance', () => { S.song.tracks.forEach(t => { t.mixLevel = null; }); });
    S.song.tracks.forEach(t => SDAW.audio.updateTrack(t));
  };

  /** Mixer button: progress dialog around balance(). */
  MB.open = async function () {
    const { el } = SDAW;
    if (MB.busy) return;
    if (SDAW.trackFreeze?.busy || SDAW.guidedExport?.busy || SDAW.store.rendering) return SDAW.toast('Wait for rendering or export to finish.');
    // inline styles: the dialog needs no stylesheet of its own
    const bar = el('i', { style: { display: 'block', height: '100%', width: '0%', background: 'var(--accent, #2bdc7a)', borderRadius: '5px', transition: 'width .2s' } });
    const text = el('div', { class: 'mb-text', style: { marginTop: '8px', fontSize: '13px', opacity: '.8' } }, 'Measuring every instrument alone…');
    const back = el('div', { class: 'modal-back' }, [el('div', { class: 'modal mb-modal', role: 'dialog', 'aria-modal': 'true' }, [
      el('h2', { style: { marginTop: 0 } }, '⚖ Balance levels'),
      el('p', {}, 'Balance puts vocals at 70%, lead guitar at 80%, bass at 50% and other tracks at 60%. The choir follows the lead, guitar solos step forward and ensemble strings sit lower. Undo restores your previous mix.'),
      el('div', { class: 'mb-bar', style: { height: '10px', borderRadius: '5px', background: 'rgba(255,255,255,.12)', overflow: 'hidden' } }, [bar]), text])]);
    document.querySelector('#modalRoot').appendChild(back);
    MB.busy = true;
    try {
      SDAW.app && SDAW.app.pause && SDAW.app.pause();
      const res = await MB.balance({ onProgress: p => { bar.style.width = Math.round(p * 100) + '%'; } });
      const n = Object.values(res).filter(r => r.lufs !== null).length;
      SDAW.toast('⚖ Levels balanced: ' + n + ' track' + (n === 1 ? '' : 's') + ' measured, vocals 70%, lead guitar 80%, bass 50%, other tracks 60%. Undo restores your mix.');
    } catch (err) {
      SDAW.toast('Balance levels: ' + (err && err.message || err));
    } finally { MB.busy = false; back.remove(); }
  };
})(window.SDAW);
