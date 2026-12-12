/* Vocal casting for new rock songs. The profiles describe the part, never an imitation
 * of a singer. Only existing local Voz Viva instruments are used. See REGISTROS-VOCALES.md. */
(function (D) {
  'use strict';
  const R = D.rockVoices = {};
  const SG = D.songgen, V = D.vocals;
  const eddie = 'Eddie Van Halen';
  // Both pickers store a style name. Keep the band's ID and its riffs, keys and song types.
  D.STYLES[eddie] = { ...D.STYLES['Van Halen'], melody: { ...D.STYLES['Van Halen'].melody, heroes:['vanhalen'] } };
  if (!SG.GUITARISTS.includes(eddie)) SG.GUITARISTS.push(eddie);
  // Instrumental presets keep their original startup. "With singer" is now available too.
  for (const name of ['Joe Satriani','Jimi Hendrix','Paul Gilbert','Eric Johnson','Metal','Latin Rock','Jeff Beck','Randy Rhoads','John Petrucci']) {
    if (D.STYLES[name] && !V.supports(name)) V.FLAVOR[name] = V.FLAVOR.Rock;
  }

  // [sung floor, upper target, sustain in seconds, weighted casting].
  // Keep a high tenor on high rock parts. Distribute the lower parts across the other men.
  const high = {m11:70,m02:30}, bright = {m11:45,m02:55}, mid = {m02:52,m11:23,m01:25};
  const low = {m01:61,m08:24,m02:15};
  const profiles = {
    vanhalen:    [55,71,3.7,high],      bonjovi:    [54,70,3.6,bright],
    boston:      [57,74,4.1,high],      extreme:    [54,70,3.5,bright],
    gnr:         [53,73,3.8,high],      ironmaiden: [56,73,4.0,high],
    ledzeppelin: [55,73,3.8,high],      metallica:  [49,66,2.9,{m01:35,m02:45,m11:20}],
    ozzy:        [56,72,3.6,high],      queen:      [54,72,4.2,high],
    beatles:     [52,68,2.6,mid],       thinlizzy:  [50,67,2.7,mid],
    zztop:       [48,65,2.5,low],       albertking: [48,65,2.5,low],
    bbking:      [52,68,2.9,mid],       berry:      [51,67,2.4,mid],
    clapton:     [50,65,2.7,mid],       ericjohnson:[52,67,2.7,mid],
    hendrix:     [49,65,2.6,low],       satriani:   [48,61,2.3,{m01:78,m08:22}],
    paulgilbert: [52,70,3.2,bright],    robertjohnson:[52,68,2.6,mid],
    santana:     [51,68,2.9,mid],       vai:        [54,70,3.5,bright],
    srv:         [51,68,2.8,mid],       malmsteen:  [57,73,4.0,high],
    // classic bands (bands-classic.js): the part's range and sustain, never an imitation of the singer
    eagles:      [50,68,3.0,mid],       journey:    [57,74,4.2,high],
    acdc:        [56,72,3.2,high],      defleppard: [55,72,3.8,high],
    toto:        [54,71,3.6,bright],    police:     [55,71,3.2,{m11:55,m02:45}],
    // pop-funk / retro soul (bands-groove.js)
    mj:          [57,74,3.2,{m11:75,m02:25}], brunomars: [55,72,3.4,{m11:55,m02:45}],
    // guitarist styles (guitarists.js): the part's range and sustain, never an imitation of a singer
    knopfler:    [47,63,2.2,low],       gilmour:    [50,66,3.2,mid],
    moore:       [52,68,3.2,mid],       beck:       [52,68,2.9,mid],
    rhoads:      [56,72,3.6,high],      blackmore:  [55,73,3.9,high],
    petrucci:    [55,72,3.8,high],      bonamassa:  [50,67,3.0,mid],
    mayer:       [50,66,2.8,{m02:60,m11:25,m01:15}], zakk: [50,67,3.2,{m01:40,m02:45,m11:15}],
    Rock:        [53,71,3.5,{m11:36,m02:32,m01:10,f05:8,f08:6,f01:4,f02:4}],
    Metal:       [54,72,3.9,{m11:52,m02:32,m01:6,f05:5,f08:5}],
    'Latin Rock':[52,69,3.0,{m11:35,m02:35,m01:15,f05:10,f08:5}]
  };
  const voice = id => D.CONFIG_VV.voices.find(v=>v.id===id);
  const note = pitch => D.NOTE_NAMES[pitch%12]+(Math.floor(pitch/12)-1);
  const valid = id => Object.prototype.hasOwnProperty.call(profiles,id);
  function key(o) {
    const band = D.STYLES[o.genre]?.band;
    if (valid(band)) return band;
    if (valid(o.ref)) return o.ref;
    if (!valid(o.genre)) return null;
    const hero = o.melody?.hero;
    const data = D.legends?.HEROES[hero]?.data;
    return valid(data) ? data : valid(hero) ? hero : o.genre;
  }
  R.supports = o => !!key(o);
  R.plan = function(o) {
    const style=key(o);
    if (!style || o.realisticSinger==='off') return null;
    const [floor,top,sustain,weights]=profiles[style], seed=o.seed||1;
    const {makeRand,hash}=D.autogen.util;
    const rng=makeRand(hash('rock vocal|'+style+'|'+seed));
    const auto=!o.realisticSinger||o.realisticSinger==='auto';
    const pick=rng.weighted(Object.entries(weights));
    const singer=voice(auto ? pick : o.realisticSinger);
    if (!singer) return null;
    const [min,max]=singer.range;
    // The chosen singer must have room to phrase. A manual soprano moves the part up.
    const upper=Math.min(max, singer.mode==='female' ? Math.max(top+6,min+12) : top);
    const lower=Math.max(min,Math.min(upper-11, floor+rng.int(-1,1)+(singer.mode==='female'?7:0)));
    return {style,seed,auto,voice:singer.id,range:[lower,upper],
      hold:+(sustain+rng.range(-.24,.36)).toFixed(2),bridge:rng.chance(.30)};
  };
  R.describe = cast => {
    const v=voice(cast.voice);
    return v.name+' · '+v.role+' · '+cast.range.map(note).join('–');
  };
  R.current = track => {
    const p=track?.params?.vv, c=p?.casting, v=voice(p?.voice);
    return c && v && c.voice===v.id && valid(c.style) && Number.isFinite(c.hold) &&
      Array.isArray(c.range) && c.range.length===2 && c.range.every(Number.isInteger) &&
      c.range[0]>=v.range[0] && c.range[1]<=v.range[1] && c.range[1]>c.range[0] ? c : null;
  };
  function recipe(song,style) {
    const genre=typeof style==='string'&&D.STYLES[style] ? style : song.style;
    return {...(genre===song.style ? song.gen?.opts : {}),genre};
  }
  R.pin = function(song,t) {
    const vv=t.params.vv;
    const cast=R.plan({...recipe(song),realisticSinger:vv.voice});
    if (cast) vv.casting=cast;
    else delete vv.casting;
  };
  R.trackMode = t => R.current(t)?.auto ? 'auto' : 'keep';
  R.trackPicker = function(t,style,choice,onPick) {
    if (t?.engine!=='vozviva'||!R.supports(recipe(D.store.song,style))) return null;
    const mode=choice||R.trackMode(t);
    const el=D.el;
    return el('select',{'aria-label':'Track singer','data-order':'keep',onchange:e=>onPick(e.target.value),
      'data-help':'Auto chooses a singer for a new full-track idea. Selected bars always keep the singer.'},
      [['auto','Auto · Match style'],['keep','Keep current singer']].map(([value,label])=>
        el('option',{value,selected:value===mode?true:null},label)));
  };
  // Called inside one undo step, before writing notes. Partial edits never recast the whole track.
  R.prepareTrack = function(song,t,opts,parts) {
    if (t?.engine!=='vozviva'||!parts.length||opts.lyricsId==='off') return null;
    const o=recipe(song,opts.style), prior=R.current(t);
    if (!R.supports(o)) return null;
    let end=0;
    for (const part of parts.slice().sort((a,b)=>a.start-b.start)) {
      if (part.start>end) break;
      end=Math.max(end,part.start+part.length);
    }
    if (end<song.bars) return prior;
    const mode=opts.singerPolicy||R.trackMode(t);
    const cast=R.plan({...o,seed:opts.seed||1,realisticSinger:mode==='auto'?'auto':t.params.vv.voice});
    if (!cast) return null;
    const item=D.vozViva.items.find(x=>x.params.vv.voice===cast.voice);
    if (!item) return null;
    t.params.vv={...t.params.vv,voice:cast.voice,casting:cast};
    if (mode==='auto') t.instrument=item.name;
    return cast;
  };
})(window.SDAW);
