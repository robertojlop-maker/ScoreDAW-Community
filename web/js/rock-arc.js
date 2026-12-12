/* =============================================================================
 *  ROCK-ARC.JS — "Acoustic → electric" song type for the rock bands
 *  -----------------------------------------------------------------------------
 *  Roberto (2026-12-12): rock bands also made songs that start acoustic and, as the
 *  song grows, bring in distorted electric guitars for the climax, then go back to
 *  the acoustic guitar — that dynamic from soft to a stronger climax and back.
 *
 *  Every rock band of the pickers gets one more kind of song ("arc"):
 *    Intro / Verse ....... acoustic guitar (picked, then strummed), light drums and bass
 *    Pre-Chorus .......... the band builds: drums in full, the electric guitars half
 *    Chorus / Solo ....... distorted electric guitars in full: the climax
 *    Bridge .............. back to the acoustic guitar, soft
 *    Outro ............... acoustic again
 *  A band without an acoustic guitar gets one (only this kind of song turns it on).
 *  The band keeps its own progressions (those of its main kinds of song and of its
 *  ballads), riffs, singer, lead guitarist and sound. The type has a modest weight,
 *  so "Auto" picks it now and then, not every time.
 *
 *  Load order: after bands.js, artist-profiles.js, bands-classic.js and
 *  bands-groove.js; before songgen.js.
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ------------------------------------------------------------------ CONFIG -- */
  const CONFIG_ROCK_ARC = {
    enabled: true,
    // band id → weight of the arc type in "Auto" (the main kinds of song weigh 2–6)
    bands: {
      gnr: 2, bonjovi: 2, vanhalen: 1, queen: 1.5, boston: 2, thinlizzy: 1.5, beatles: 1.5, zztop: 1, ozzy: 1.5,
      extreme: 1.5, ironmaiden: 1.5, ledzeppelin: 2, metallica: 1.5, eagles: 2, journey: 2, acdc: 1, defleppard: 2,
      toto: 1.5, police: 1
    },
    tempoScale: 0.92,            // the arc songs sit a little slower than the band's usual tempo
    // section → level of each group of tracks (0 = silent, 0.5 = light, 1 = full)
    levels: {
      acoustic: 'intro:1 verse:1 pre:1 chorus:.5 bridge:1 solo:.5 outro:1',
      electric: 'intro:0 verse:0 pre:.5 chorus:1 bridge:0 solo:1 outro:0',
      drums: 'intro:0 verse:.5 pre:1 chorus:1 bridge:.5 solo:1 outro:0',
      bass: 'intro:0 verse:.5 pre:1 chorus:1 bridge:.5 solo:1 outro:.5',
      lead: 'intro:0 verse:0 pre:0 chorus:.5 bridge:.5 solo:1 outro:.5',
      harmony: 'intro:0 verse:.5 pre:1 chorus:1 bridge:.5 solo:1 outro:.5'
    }
  };
  SDAW.CONFIG_ROCK_ARC = CONFIG_ROCK_ARC;
  if (!CONFIG_ROCK_ARC.enabled || !SDAW.STYLES || !SDAW.BANDS) return;

  function IN(str) { const o = {}; (str || '').split(/\s+/).filter(Boolean).forEach(kv => { const [k, v] = kv.split(':'); o[k] = parseFloat(v); }); return o; }
  const isAcoustic = t => t.role !== 'drums' && /Acoustic Guitar|12-String/.test(t.inst || '');
  const ARC_ACOUSTIC = {
    mix: { intro: 'arp', verse: 'arp', pre: 'strum', chorus: 'strum', bridge: 'arp', solo: 'strum', outro: 'arp' },
    p: {
      arp: { intro: '0.2.3.4.3.2.3.2.', verse: '0.2.3.2.4.2.3.2.', bridge: '0.2.3.4.3.2.4.3.', outro: '0.2.3.4.3.2.3.2.' },
      strum: { pre: 'D...D.DU.UDUD.DU', chorus: 'D.DUD.DUD.DUD.DU', solo: 'D.DUD.DUD.DUD.DU' }
    }
  };

  Object.entries(CONFIG_ROCK_ARC.bands).forEach(([id, weight]) => {
    const name = SDAW.BANDS[id], st = name && SDAW.STYLES[name];
    if (!st || !st.tracks || (st.types && st.types.arc)) return;

    // 1. the acoustic guitar (add one when the band has none)
    let ac = st.tracks.find(isAcoustic);
    if (!ac) {
      ac = { id: 'arcAcoustic', name: 'Acoustic Guitar', role: 'strum', inst: 'Acoustic Guitar - Steel', alt: 'guitar', on: false,
        play: 'mix', plays: ['mix', 'strum', 'arp'], fx: 'Room', vol: 0.56, pan: -0.3, mix: ARC_ACOUSTIC.mix, p: ARC_ACOUSTIC.p };
      st.tracks.push(ac);
    }
    const electric = st.tracks.filter(t => t.role === 'strum' && t !== ac && !isAcoustic(t));

    // 2. a band without kinds of song gets its usual sound as the main kind (so "Auto" still picks it most)
    if (!st.types) st.types = { main: { n: 'Band sound', w: 4 } };
    const types = st.types;

    // 3. progressions: those of the main kinds of song and of the ballads / folk songs also serve the arc
    const maxW = Math.max(...Object.values(types).map(t => t.w || 1));
    const soft = /ballad|folk|acoustic|cowboy|country|epic|piano/;
    const main = Object.keys(types).filter(k => (types[k].w || 1) >= maxW || soft.test(k));
    (st.progs || []).forEach(p => { if (p.t && p.t.split(' ').some(t => main.includes(t))) p.t += ' arc'; });

    // 4. the kind of song
    const L = CONFIG_ROCK_ARC.levels, over = {};
    over[ac.id] = { on: true, vol: Math.max(ac.vol || 0.5, 0.58), in: IN(L.acoustic), play: 'mix',
      mix: ARC_ACOUSTIC.mix, p: Object.assign({}, ac.p || {}, { arp: Object.assign({}, ARC_ACOUSTIC.p.arp, (ac.p && ac.p.arp) || {}), strum: Object.assign({}, ARC_ACOUSTIC.p.strum, (ac.p && ac.p.strum) || {}) }) };
    electric.forEach(t => { over[t.id] = { in: IN(L.electric) }; });
    st.tracks.forEach(t => {
      if (over[t.id]) return;
      if (t.role === 'drums') over[t.id] = { in: IN(L.drums) };
      else if (t.role === 'bass') over[t.id] = { in: IN(L.bass) };
      else if (t.lead || t.leadOf) over[t.id] = { in: IN(L.lead) };
      else if (t.role === 'harmony') over[t.id] = { in: IN(L.harmony) };
    });
    const [lo, hi, mid] = st.tempo;
    types.arc = {
      n: 'Acoustic → electric — soft acoustic verses, distorted climax, back to acoustic', w: weight,
      d: 'The song starts on the acoustic guitar with the voice close; the band builds through the pre-chorus; distorted electric guitars carry the chorus and the solo to the climax; the bridge drops back to the acoustic guitar, and the song ends acoustic.',
      set: {
        tempo: [lo, hi, Math.max(lo, Math.round(mid * CONFIG_ROCK_ARC.tempoScale))],
        structures: {
          Short: 'Intro:4 Verse:8 Chorus:8 Bridge:4 Chorus:8 Outro:4',
          Standard: 'Intro:8 Verse:8 Pre-Chorus:4 Chorus:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Solo:8 Chorus:8 Outro:8',
          Extended: 'Intro:8 Verse:8 Verse:8 Pre-Chorus:4 Chorus:8 Bridge:8 Verse:8 Pre-Chorus:4 Chorus:8 Solo:16 Chorus:8 Outro:8'
        },
        leadPlan: { intro: 'rest', verse: 'rest', pre: 'rest', chorus: 'fills', bridge: 'melody', solo: 'solo', outro: 'melody' }
      },
      tracks: over
    };
  });
})(window.SDAW);
