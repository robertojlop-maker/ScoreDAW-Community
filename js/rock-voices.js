/* ScoreDAW · The vocal part follows the style and the selected singer's range. */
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

  // Lower limit, high target and sustained-note duration in seconds.
  const profiles = {
    vanhalen:    [50,74,3.9],      bonjovi:    [50,73,3.8],
    boston:      [51,76,4.3],      extreme:    [50,73,3.7],
    gnr:         [48,76,4.0],      ironmaiden: [51,76,4.2],
    ledzeppelin: [50,76,4.0],      metallica:  [46,69,3.1],
    ozzy:        [51,74,3.8],      queen:      [49,76,4.4],
    beatles:     [48,71,2.8],       thinlizzy:  [47,70,2.9],
    zztop:       [45,67,2.6],       albertking: [45,67,2.6],
    bbking:      [47,71,3.1],       berry:      [47,70,2.6],
    clapton:     [46,69,2.9],       ericjohnson:[48,71,2.9],
    hendrix:     [45,68,2.8],       satriani:   [48,61,2.3],
    paulgilbert: [49,74,3.4],    robertjohnson:[47,69,2.7],
    santana:     [47,71,3.1],       vai:        [50,74,3.7],
    srv:         [47,70,3.0],       malmsteen:  [51,76,4.2],
    // classic bands (bands-classic.js): the part's range and sustain, never an imitation of the singer
    eagles:      [47,71,3.2],       journey:    [51,76,4.4],
    acdc:        [50,76,3.4],      defleppard: [50,75,4.0],
    toto:        [50,74,3.8],    police:     [50,74,3.4],
    // pop-funk / retro soul (bands-groove.js)
    mj:          [55,74,3.2], brunomars: [53,72,3.4],
    // guitarist styles (guitarists.js): the part's range and sustain, never an imitation of a singer
    knopfler:    [45,66,2.4],       gilmour:    [46,70,3.4],
    moore:       [48,72,3.4],       beck:       [48,71,3.1],
    rhoads:      [51,75,3.8],      blackmore:  [50,76,4.1],
    petrucci:    [50,75,4.0],      bonamassa:  [46,70,3.2],
    mayer:       [47,70,3.0], zakk: [47,71,3.4],
    Rock:        [49,74,3.7],
    Metal:       [50,75,4.1],
    'Latin Rock':[48,72,3.2]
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
  R.defaultSinger=()=>D.CONFIG_VV.voices[0].id;
  R.plan = function(o) {
    const style=key(o);
    if(!style)return null;
    const [floor,top,sustain]=profiles[style],seed=o.seed||1;
    const {makeRand,hash}=D.autogen.util,rng=makeRand(hash('rock vocal|'+style+'|'+seed));
    rng.next(); // Reserved draw. Older scores and the lab use the following draws for the same melody.
    const singer=voice(o.realisticSinger)||voice(R.defaultSinger());
    const [min,max]=D.vozViva.writingRange(singer,o);
    const upper=Math.min(max,top),lower=Math.max(min,Math.min(upper-12,floor+rng.int(-1,1)));
    return {style,seed,auto:true,voice:singer.id,range:[lower,upper],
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
  // A partial edit preserves the track's singer and prior musical profile.
  R.trackMode=()=> 'keep';
  R.trackPicker=()=>null;
  R.prepareTrack=(song,t,opts,parts)=>{
    if(!D.d26.is(t)||!parts.length||opts.lyricsId==='off')return null;
    const o=recipe(song,opts.style),prior=R.current(t);
    if(!R.supports(o))return null;
    let end=0;
    for(const part of parts.slice().sort((a,b)=>a.start-b.start)){
      if(part.start>end)break;
      end=Math.max(end,part.start+part.length);
    }
    if(end<song.bars)return prior;
    const cast=R.plan({...o,realisticSinger:t.params.vv.voice,seed:opts.seed||1});
    if(cast)t.params.vv.casting=cast;
    return cast;
  };
})(window.SDAW);
