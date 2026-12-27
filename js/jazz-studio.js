/* Jazz Studio — original heads, complete choruses and playable solo guitar.
 * All material is composed at song creation. The player still uses live instruments.
 * No recording, lyric, score excerpt or model from the reference library is loaded.
 */
(function (D) {
  'use strict';
  const SG = D.songgen, jazz = D.STYLES.Jazz;
  if (!jazz || !SG) return;
  const J = D.jazzStudio = {};
  const roll = J.roll = (o, part) => D.autogen.util.makeRand(D.autogen.util.hash('jazz60|' + (o.seed || 1) + '|' + part));
  const types = {}, solo = 'solo', styles = {};
  const artists = {
    metheny:'Pat Metheny', meola:'Al Di Meola', joepass: 'Joe Pass', wes: 'Wes Montgomery', benson: 'George Benson',
    martino: 'Pat Martino', christian: 'Charlie Christian', django: 'Django Reinhardt'
  };
  J.artists = artists;
  // Each chair string describes an actual ensemble. + means a vocalist.
  // l = lead guitar, g = rhythm guitar, b = bass, d = kit, p = keys, s/t = horns.
  const ids = { l:'lead', g:'guitar', b:'bass', d:'drums', p:'piano', s:'sax', t:'trumpet' };
  function kind(id, name, form, pulse, tempo, swing, minor, heroes, chairs, detail, weight=2) {
    const j = { id, form, pulse, solo:chairs===solo, chairs:chairs===solo?['l']:chairs.split(' '),
      heroes:heroes.split(' '), minor, name };
    const range = [tempo[0], tempo[1], Math.round((tempo[0]+tempo[1])/2)];
    styles[id] = j;
    types[id] = { n:name, d:detail, w:weight, set:{ jazz:j, tempo:range, swing, grid:8,
      mode:minor>=.5?'minor':'major', structures:forms(j), ending:'jazz', desc:detail } };
  }
  function forms(j) {
    const blues=j.form==='blues', vamp=j.form==='modal', sung=j.id==='vocal';
    const head=blues?'Head:12':sung?'Verse:8 Chorus:8 Bridge:8 Chorus:8':
      vamp?'Head A:8 Head B:8':'Head A:8 Head A2:8 Bridge:8 Head A3:8';
    const mid=blues?12:vamp?16:16, full=blues?12:vamp?16:32;
    const reprise=blues?'Head out:12':sung?'Chorus:8':vamp?'Head out:8':'Head out:8';
    return {
      Short: 'Intro:2 '+(blues?'Head:12':sung?'Verse:8 Chorus:8':'Head A:8 Head B:8')+' Outro:4',
      Standard:'Intro:4 '+head+' Solo:'+mid+' '+reprise+' Outro:4',
      Extended:'Intro:4 '+head+' Solo 1:'+full+' Solo 2:'+full+' '+(blues?'':sung?'Bridge:8 ':'Bridge:8 ')+reprise+' Outro:8',
      'Trading fours':'Intro:4 '+head+' Solo 1:'+full+' Trading solo:'+full+' '+reprise+' Outro:4',
      'Head in · no intro':head+' Solo:'+full+' '+reprise+' Outro:4'
    };
  }
  kind('virtuoso','Solo · Virtuoso chord melody','standard','swing',[92,148],.70,.25,'joepass',solo,
    'One hollow body. Sing the theme in the top voice, answer in moving tenths, then let a single line carry the changes.',5);
  kind('walking','Solo · Fingerstyle walking bass','standard','walk',[96,148],.74,.31,'joepass',solo,
    'Four independent bass beats under a syncopated melody. Approach the next bass note chromatically, with shells and passing chords.',4);
  kind('ballad','Solo · After-hours ballad','ballad','ballad',[54,84],.25,.36,'joepass',solo,
    'Leave space between the melody and the bass. Follow the inner line down to a colourful final chord.',3);
  kind('soloBlues','Solo · Jazz blues in twelve','blues','shuffle',[88,148],.85,.24,'joepass',solo,
    'Answer the opening riff with thirds, diminished passing shapes and a ii–V turnaround on a single guitar.',4);
  kind('soloBossa','Solo · Bossa nova fingerstyle','latin','bossa',[96,138],0,.43,'joepass',solo,
    'Thumb on the low strings, syncopated chord answers and a lyrical upper voice. Nylon strings.',2);
  kind('soloBop','Solo · Bebop & shell chords','rhythm','bop',[132,184],.54,.16,'joepass',solo,
    'A short pickup opens into fast lines. Shells punctuate the guide tones and the bridge cycles through dominants.');
  kind('soloTwo','Solo · Two-beat & moving tenths','standard','two',[104,150],.74,.25,'joepass',solo,
    'Alternating bass notes and a second moving line frame the head. Lightly stride between the accents.');
  kind('soloNoir','Solo · Minor nocturne','ballad','noir',[64,98],.32,1,'joepass',solo,
    'Minor line clichés, half-diminished chords, contrary motion and a softly voiced minor sixth.');
  kind('trio','Swing · Guitar trio','standard','swing',[112,168],.76,.25,'joepass wes christian','lbd',
    'Guitar, upright bass and light ride. Move from chord melody into single lines and back.',5);
  kind('swing','Swing · Small group','standard','swing',[118,184],.78,.24,'joepass wes christian benson','lpbd lgbd lpbsd lgbtd',
    'A tuneful head with piano or rhythm guitar. Each soloist gets a turn before the head comes back.',5);
  kind('duo','Chamber · Guitar duet','standard','two',[84,146],.68,.28,'joepass christian wes','lg lb lp',
    'Two players trade fragments of the theme. A second guitar, piano or bass takes the other chair.');
  kind('supper','Ballad · Late set','ballad','ballad',[54,86],.27,.44,'wes joepass benson','lpbd lpsbd lbd lpbt',
    'Close harmony, a lyrical head, restrained drums and room for the soloist to breathe.',3);
  kind('blues','Jazz blues · Swinging twelve','blues','shuffle',[105,159],.88,.10,'joepass wes benson christian','lpbd lgbd lbd lpsbd lptbd',
    '12 complete bars. Quick change, diminished connector, VI dominant, ii–V and a turnaround. The guitar answers the head.',5);
  kind('minorBlues','Jazz blues · Minor & smoky','blues','noir',[68,108],.68,1,'wes joepass benson','lpbd lpsbd lbd lgbd',
    'Minor blues with a minor subdominant, half-diminished approach, a suspended breath and a dark resolution.',3);
  kind('bird','Jazz blues · Bebop changes','blues','bop',[152,216],.52,0,'martino joepass benson','lpbd lpsbd lptbd',
    'A chain of descending ii–Vs inside twelve bars. Horn accents and guitar lines describe the changing thirds and sevenths.',3);
  kind('rhythm','Swing · Rhythm changes','rhythm','swing',[134,198],.70,0,'christian joepass benson','lgbd lpbd lpstbd',
    'AABA with a dominant bridge, riff answers and four-bar handoffs.');
  kind('bebop','Bebop · Up-tempo quartet','standard','bop',[164,228],.47,.39,'joepass martino benson','lpbd lpsbd lptbd',
    'Eighth-note lines, chromatic enclosures and syncopated resolutions through ii–Vs.',3);
  kind('hardBop','Hard bop · Horn front line','standard','hard',[116,178],.66,.60,'wes martino benson','lpstbd lpsbd lgtbd',
    'Tenor or trumpet answers the lead. A walking rhythm section punctuates riffs and leaves space for the solos.',3);
  kind('cool','Cool jazz · West coast','standard','cool',[94,142],.52,.24,'wes joepass christian','lpsbd lptbd lgstbd lbd',
    'Relaxed counterpoint between horns and guitar over sparse, softly displaced chords.');
  kind('modal','Modal · Open spaces','modal','modal',[92,158],.51,.88,'martino wes benson','lpbd lpsbd lpstbd',
    'Long pedals, quartal colours and a shift of tonal centre give the motif space to unfold.',3);
  kind('gypsy','Gypsy swing · La pompe','gypsy','pompe',[142,214],.67,.74,'django','lgb lgsb lg',
    'Steel strings, pumping short chords, diminished arpeggios and melodic tremolo. Often played without drums.',3);
  kind('early','Early swing · Four to the bar','rhythm','four',[123,181],.8,.16,'christian django','lgbd lgtbd lgstbd',
    'Short amplified riffs, two-beat bass into four, light rhythm guitar and brass accents.');
  kind('soul','Soul jazz · Gospel & blues','blues','soul',[82,124],.46,.32,'benson wes','lpbd lpsbd lgpbd',
    'Blues inflections, a backbeat, warm keys and a call answered in octaves.',3);
  kind('bossa','Brazilian jazz · Bossa nova','latin','bossa',[96,150],0,.43,'joepass wes benson','lgbd lpbd lpsbd lgb',
    'A two-bar syncopated guitar or piano figure, soft bass anticipations and a clear melody.',3);
  kind('samba','Brazilian jazz · Samba','latin','samba',[150,202],0,.4,'benson joepass','lgbd lpsbd lgpbd',
    'Strong second beat, crisp offbeats and small rhythmic variations beneath the head.');
  kind('cuban','Afro-Cuban · Latin jazz','latin','clave',[108,174],0,.56,'benson martino','lpstbd lpbd lptbd',
    'A two-bar clave, anticipated bass, montuno and interlocking answers between guitar and horns.',3);
  kind('funk','Jazz funk · Pocket','funk','funk',[88,121],0,.62,'benson martino wes','lpbd lgsbd lgptbd',
    'A syncopated electric bass hook, ghost notes, clipped chords and bluesy guitar phrases.',3);
  kind('fusion','Fusion · Electric lines','modal','fusion',[108,169],0,.74,'martino benson','lpbd lgpbd lpsbd',
    'Electric textures, modal harmony, displaced accents and bursts of double time.');
  kind('smooth','Smooth jazz · Electric ballad','funk','smooth',[76,110],0,.39,'benson wes','lpsbd lpbd lgsbd',
    'A guitar or tenor sings a clear hook above electric keys and a relaxed bass figure.',3);
  kind('vocal','Vocal jazz · Standards club','standard','vocal',[72,128],.54,.34,'joepass wes benson','lpbd+ lgbd+ lb+ lp+ lpsbd+',
    'An editable female vocal sings the verses. Guitar and piano leave room for her phrases, then take the instrumental chorus.',3);

  kind('horizon','Contemporary · Singing guitar','modal','horizon',[86,148],0,.42,'metheny','lpbd lgbd lpsbd',
    'Open fourths, pedal bass, long legato guitar phrases and an acoustic or electric answer.',3);
  kind('mediterranean','Acoustic fusion · Latin accents','latin','med',[112,174],0,.76,'meola','lgbd lpbd lg',
    'A crisp acoustic lead develops small three-note sequences over syncopated bass and sharp ensemble accents.',2);
  kind('soloStride','Solo · Bass & offbeat shells','rhythm','stride',[90,140],.8,.19,'joepass',solo,
    'A low stride pulse answers compact three-note chords, with a swinging top line and passing diminished shapes.');
  kind('coolBlues','West coast · Guitar and horns','blues','cool',[104,148],.58,.14,'wes joepass christian','lgstbd lpstbd lpsbd',
    'A lyrical twelve-bar blues with a soft horn answer. Guitar, horns and piano take turns over the same changes.');

  const classic={ n:'Classic · Original arrangement', d:'The earlier ScoreDAW arrangement and its regular song controls.', w:.001 };
  const classicSolo={ n:'Classic · Chord melody', d:'The original one-guitar arranger, with three texture choices.', w:.001 };
  // Opt-in fallbacks keep the previous song engines available without drawing them at random.
  function register(name,hero,list) {
    const preset=D.STYLES[name], base=preset||jazz;
    const kinds={};
    for (const k of list) {
      const t=types[k];
      kinds[k]={...t, set:{...t.set, reference:null, jazz:{...t.set.jazz, artist:hero}}};
    }
    kinds.classic=classic;
    if (name==='Jazz') kinds.classicSolo=classicSolo;
    const st=D.STYLES[name]={...base, jazzMenu:true, types:kinds};
    if (hero) {
      st.band=hero; st.family=SG.BAND_FAMILY; st.guitarist=true;
      st.melody={...base.melody,heroes:[hero]};
      if (!preset) st.desc=artists[hero]+' · '+D.legends.HEROES[hero].tag+'.';
      if (!SG.GUITARISTS.includes(name)) SG.GUITARISTS.push(name);
    }
  }
  register('Jazz',null,['swing','trio','duo','supper','blues','minorBlues','bird','rhythm','bebop','hardBop','cool','modal',
    'gypsy','early','soul','bossa','samba','cuban','funk','fusion','smooth','vocal','horizon','mediterranean','coolBlues',
    'virtuoso','walking','ballad','soloBlues','soloBossa','soloBop','soloTwo','soloStride','soloNoir']);
  if (D.STYLES['Joe Pass']) register('Joe Pass','joepass',['virtuoso','walking','ballad','soloBlues','soloBop','soloTwo','soloStride','soloBossa','soloNoir','trio','duo','blues','bird','swing','bebop','supper']);
  for (const [hero,list] of Object.entries({
    metheny:['horizon','modal','fusion','supper','bossa','trio'],
    meola:['mediterranean','fusion','samba','cuban','duo'],
    wes:['swing','trio','supper','blues','minorBlues','hardBop','soul','bossa','smooth','modal'],
    benson:['soul','funk','smooth','blues','swing','bebop','hardBop','bossa','fusion','vocal'],
    martino:['bebop','hardBop','modal','bird','minorBlues','fusion','funk','cuban'],
    christian:['early','swing','rhythm','blues','trio','duo'],
    django:['gypsy','early','duo','swing','rhythm'],
    bireli:['gypsy','swing','bebop','fusion','duo']
  })) {
    const name=hero==='bireli'?'Biréli Lagrène':artists[hero];
    if (!D.legends.HEROES[hero]) continue;
    artists[hero]=name; register(name,hero,list);
  }
  // The reference-based gypsy settings are retained in Classic.
  D.vocals.CELLS.jazzClub={
    verse:[[[2,4],[6,2],[8,4],[12,2]],[[0,6],[6,2],[10,4]],[[2,2],[4,2],[6,4],[10,6]],
      [[0,2],[2,4],[6,2],[8,6]],[[4,2],[6,4],[10,2],[12,4]],[[0,4],[6,2],[8,4]]],
    chorus:[[[0,6],[6,2],[8,6]],[[2,4],[6,2],[8,8]],[[0,2],[2,4],[6,2],[8,4],[12,2]],[[0,6],[8,4]]]
  };
  const vocalFlavour={cells:'jazzClub',scoop:.17,melisma:.15,lift:3,choir:['harmony','oohs']};
  for (const n of ['Jazz',...Object.values(artists)]) if (D.STYLES[n]?.jazzMenu) D.vocals.FLAVOR[n]=vocalFlavour;
  J.isJazz = name=>!!D.STYLES[name]?.jazzMenu;
  J.eligible=(o,st)=>!!st?.jazz && !o.ref && !o.director?.enabled && !o.jazzFormat && ['entrance','changes','passage','closeStyle'].every(k=>!o[k]||o[k]==='auto'||o[k]==='original');
  J.decorate=function(st) {
    if (!st.jazz) return st;
    const j=st.jazz;
    const tracks=jazz.tracks.map(sp=>{
      if (/^(guitar|lead)$/.test(sp.id)) {
        const acoustic=j.pulse==='med'||j.artist==='meola'&&j.pulse!=='fusion'||j.pulse==='pompe'||(j.artist==='django'&&j.pulse!=='fusion');
        const nylon=j.id==='soloBossa'||(j.pulse==='bossa'&&sp.id==='guitar');
        if(acoustic||nylon)return {...sp,inst:nylon?'Classical Guitar - Nylon':'Acoustic Guitar - Steel',fx:'Room'};
      }
      if (['fusion','smooth','funk','soul'].includes(j.pulse)) {
        if (sp.id==='piano') return {...sp,inst:'Electric Piano',name:'Electric Piano'};
        if (sp.id==='bass') return {...sp,inst:'Electric Bass - Finger',name:'Electric Bass'};
      }
      return sp;
    });
    return {...st,tracks,melody:{...jazz.melody,heroes:j.artist?[j.artist]:j.heroes},vocal:vocalFlavour};
  };
  J.defaults=function(genre,seed,wanted,typed) {
    const st=J.decorate(typed), j=st.jazz, o={genre,seed};
    const R=roll(o,'cast|'+j.id), band=R.pick(j.chairs);
    const hero=j.artist||R.pick(j.heroes);
    const mode=R.next()<j.minor?'minor':'major', min=mode==='minor';
    const keys=j.solo||j.pulse==='pompe' ? min?[9,2,4,0,7,5]:[0,5,7,2,10,3,9] : min?[0,2,5,7,9,4]:[5,10,3,0,8,7,2];
    const tempo=Math.round(st.tempo[0]+(R.next()+R.next())*.5*(st.tempo[1]-st.tempo[0]));
    const active=[...band].map(c=>ids[c]);
    const tracks={};
    for (const sp of st.tracks) tracks[sp.id]={on:active.includes(sp.id),inst:sp.inst,play:sp.play||null,fx:sp.fx||'Room'};
    const sing=band.includes('+');
    return SG.withVocalDefaults({...o, songType:wanted&&wanted!=='auto'?st.type:'auto', jazzIdea:st.type,
      key:R.pick(keys),mode,tempo,structure:'Standard',complexity:1,density:1,progs:{},tracks,
      jazzTexture:j.pulse==='walk'?'walk':/ballad|noir/.test(j.pulse)?'space':'balanced',
      vocals:sing?'singer':'instrumental', voice:'female', choir:'none',realisticSinger:R.pick(['diva01j','power01c']),
      melody:{hero,complex:true,fast:true,triplets:true,modes:true,slides:true,harmonics:true,bends:['benson','django','bireli'].includes(hero),vibrato:true},
      extras:[],ending:'auto',leadPlan:{},entrance:'original',passage:'original',changes:'original',closeStyle:'original'});
  };
  J.chooseHero=function(o,id) {
    if (J.isJazz(o.genre) && (artists[id]||['off','auto','trad'].includes(id)))
      return {...o,melody:{...o.melody,hero:id}};
    const name=artists[id];
    if (name&&J.isJazz(name)) return SG.genrePreset(name,o.seed);
  };
  J.nextIdea=function(o) {
    const next=SG.genrePreset(o.genre,o.seed,o.songType);
    for(const k of ['structure','complexity','density','guitarEngine','ending'])if(o[k]!=null)next[k]=o[k];
    if(o.songType&&o.songType!=='auto'){
      for(const k of ['melody','vocals','realisticSinger','voice','choir','lyricsId','vocalArc','extras','jazzTexture','progs','leadPlan','director','backingStyle','backingCast'])
        if(o[k]!=null)next[k]=o[k];
      next.tracks=o.tracks;
    }
    return next;
  };

  // Chord shapes are functional, not tied to any particular key. A hyphen
  // gives two harmonic events per bar. The improvised chorus reuses the form.
  const tunes={
    major:{
      standard:[
        'Imaj9 VI7b9 ii9 V13 iii7-VI7 ii7-bII9 I69 iii7-VI7',
        'ii9 V13 Imaj7 IVmaj9 viiø III7b9 vi9 ii7-V7',
        'I69 #Io7 ii9 V7b9 Imaj7/III iv6 iii7-VI7 ii9-V13',
        'Imaj7-III7 vi9 v7-I7 IVmaj9 iv6-bVII9 iii7-VI7 ii7 V13',
        'Imaj9 Imaj7/VII vi7 VI7b9 ii9 iv6 I69/V V7sus4-V7'
      ],
      rhythm:[
        'I6-vi7 ii7-V9 iii7-VI7 ii9-V13 v7-I7 IV6-#ivo7 I/III-VI7 ii7-V7',
        'I69-VI7b9 ii9-V13 iii7-bIII7 ii7-bII7 I7-IV9 #ivo7 I69/V-VI7 ii7-V9'
      ],
      ballad:[
        'Imaj9 Imaj7/VII vi9 VI7b9 ii9 IVm6 I69/V ii7-V7sus4',
        'Imaj7 iii7-VI7 ii9 V13 v9 I7b9 IVmaj7 iv6-bVII9',
        'Imaj9 vi9 iv6 bVII13 Imaj7/III VI7b9 ii9 bII9#11'
      ],
      blues:[
        'I9 IV9 I7 v7-I7 IV9 #ivo7 I7/V III7-VI7b9 ii9 V13 I9-VI7 ii7-V7',
        'I7 IV7 I9 v7-I7 IV7 iv6-bVII7 I7/III VI7#9 ii7 V9 iii7-VI7 ii7-bII7',
        'I13 I9 I7 v7-I7 IV9 #ivo7 I7/V VI7b9 II9 ii7-V7 I9-IV9 I7-V7#9'
      ],
      bird:[
        'Imaj7 viiø-III7b9 vi7-II7 v7-I7 IVmaj7 iv7-bVII7 iii7-VI7 biii7-bVI7 ii7 V7b9 Imaj7-VI7 ii7-V7',
        'I69 viiø-III7 vi7-II7 v7-I7b9 IV9 #ivo7 iii7-VI7 biii7-bVI9 ii9 bII9#11 I6-vi7 ii7-V13'
      ],
      latin:[
        'Imaj9 bIIo7 ii9 V13 iii9-bIII7 ii9-V7 I69 ii7-V9',
        'I69 II9 ii9 V7b9 iii7 VI7b9 ii9 bII9#11',
        'Imaj9 v9-I13 IVmaj7 iv6 Imaj9/III VI7 ii9 V13'
      ],
      modal:['Imaj7#11 Imaj9 II9/I II9/I Imaj7#11 I69 IVmaj9/I Imaj9','I69 Imaj9 bVIImaj7/I bVIImaj9/I Imaj7#11 Imaj7#11 II9/I Imaj9'],
      funk:['I9 I13 IV9 IV9 I9 I13 bIII9 II9-bII9','Imaj9 vi9 ii9 V13 iii9 VI7#9 ii9 V7sus4-V9'],
      gypsy:['I6 #Io7 ii7 V7 I6 VI7b9 II7 V9','I69 I7 IV6 iv6 I6/V VI7 ii7-V7 I6-V7'],
      bridge:[
        'v7 I13 IVmaj9 iv6-bVII7 iii7 VI7b9 ii9 V7b9',
        'III7 III7b9 VI7 VI7b9 II9 II9#11 ii7 V13',
        'viiø III7b9 vi9 VI7#9 II9 bVI9 ii7 V7sus4-V7',
        'IVmaj7 IVm6 Imaj9/III III7b9 vi7 II9 ii9 bII9#11'
      ],
      intro:['Imaj9-vi7 ii9-V13 iii7-VI7b9 ii9-bII9','IVmaj9 iv6 iii7-VI7 ii7-V7','I69 VI7b9 ii9 V13','Imaj7/V iv6/V iii7/V ii7/V-V7'],
      outro:['Imaj7-VI7 ii7-V7 I69 Imaj9']
    },
    minor:{
      standard:[
        'i9 iv9 bVII13 bIIImaj9 bVImaj7 iiø V7b9 i6-V7',
        'im69 VIo7 iiø V7#9 i9-I7 iv9 iiø V7b9',
        'i9 i7/bVII iv9 bVII9 bIIImaj9 bVImaj7 iiø V7b9',
        'iiø V7b9 imMaj7 i6 iv9 bVII9 bIIImaj7 iiø-V7'
      ],
      rhythm:['i6-VI7 iiø-V7 i7-IV9 iv7-bVII7 bIIImaj7 bVImaj7 iiø V7b9'],
      ballad:['i9 imMaj7 i7 i6 iv9 bVImaj7 iiø V7b9','i9 iv9 bVII13 bIIImaj7 bVImaj9 iv6 iiø V7sus4-V7b9'],
      blues:[
        'i9 iv9 i9 vø-I7b9 iv9 ivo7 i7 i6 bVI9 V7#9 i7-VI7 iiø-V7b9',
        'i7 i9 i7 I7b9 iv7 iv6 i7 bIII7-VI7 iiø V7b9 im69 iiø-bII7',
        'i7 iv7 i7 vø-I7 iv9 iv6 i7 i6 iiø bII7 i7-bVI7 V7#9'
      ],
      latin:['im69 i7 iv9 bVII13 bIIImaj9 bVImaj9 iiø V7b9','i9 IV9 i9 VI7b9 iiø V7#9 i6 iiø-V7'],
      modal:['i9 i9 IV9/I IV9/I i7 i9 bVIImaj7/I i9','i7 i7 i9 i9 iv9 iv9 i9 i7'],
      funk:['i9 IV13 i9 IV9 i9 iv9 bVI9 V7#9','i7 i9 bIIImaj7 IV9 i9 i7 bVII9 V7sus4-V7'],
      gypsy:['i6 i6 iv6 iv6 iiø V7b9 i6 V7','i6 iv6 i6 I7b9 iv6 i6/V iiø V7b9'],
      bridge:['iv9 bVII9 bIIImaj7 bVImaj7 iv6 VI7b9 iiø V7#9','bVImaj7 bVII7 bIIImaj9 III7 iv9 bVI7 iiø V7b9'],
      intro:['i6-VI7 iiø-V7b9 i7-IV9 iiø-bII7','iv9 bVImaj7 iiø V7b9','i9 i6 iiø V7#9'],
      outro:['i9-VI7 iiø-V7 i6 im69']
    }
  };
  // I7 -> IV and VI7 -> ii retain their destinations. Alter only a
  // dominant resolving by fifth, never an arbitrary diatonic chord.
  function dress(seq,R,mild) {
    return seq.split(' ').map(s=>s.split('-').map(t=>{
      if (R.next()>(mild?.20:.39)) return t;
      return ({'V7':R.pick(['V9','V13','V7b9','bII7']),'VI7':'VI7b9','Imaj7':'Imaj9',
        'ii7':'ii9','I9':'I13','iv7':'iv9','i7':'i9','IV7':'IV9','bII7':'bII9#11'})[t]||t;
    }).join('-')).join(' ');
  }
  J.progressions=function(st,mode,chosen,seed,lens={}) {
    const j=st.jazz, bank=tunes[mode], R=roll({seed},'changes|'+j.id+'|'+mode);
    const form=(j.id==='bird'&&mode==='major')?'bird':j.form;
    const user=g=>chosen?.[g]&&chosen[g]!=='auto'?chosen[g]:null;
    const a=user('verse')||dress(R.pick(bank[form]||bank.standard),R,form==='modal');
    let bridge=R.pick(bank.bridge);
    if (form==='rhythm'&&mode==='major') bridge=bank.bridge[1];
    if (form==='modal') bridge=mode==='minor'?'bii9 bii9 bVIImaj7/bII bVIImaj7/bII bii9 bii9 i9 i9':'bIIImaj9 bIIImaj9 IV9/bIII IV9/bIII bIIImaj9 bIIImaj9 Imaj9 Imaj9';
    const b=user('bridge')||dress(bridge,R,true);
    const chorus=user('chorus')||a;
    const cycle=form==='blues'||form==='bird'?a:form==='modal'?a+' '+b:a+' '+a+' '+b+' '+a;
    const full=lens.solo||8;
    const tokens=(full===16&&form!=='modal'&&form!=='blues'&&form!=='bird'?a+' '+b:cycle).split(' ');
    const improv=Array.from({length:full},(_,i)=>tokens[i%tokens.length]).join(' ');
    return {verse:a,chorus,bridge:b,solo:user('solo')||improv,pre:b,
      intro:user('intro')||R.pick(bank.intro),outro:user('outro')||bank.outro[0]};
  };
  J.offers=function(st,g,mode) {
    const bank=tunes[mode], j=st.jazz;
    const keys=g==='intro'||g==='bridge'?[g]:j.form==='blues'?['blues','bird']:[j.form,'standard','rhythm','ballad','gypsy','latin','funk','modal'];
    const names={blues:'Jazz blues',bird:'Bebop blues',standard:'Standard',rhythm:'Rhythm changes',gypsy:'Gypsy',latin:'Latin',ballad:'Ballad',funk:'Electric',modal:'Modal',intro:'Pickup',bridge:'Bridge'};
    return [...new Set(keys)].flatMap(k=>(bank[k]||[]).map((c,i)=>({n:names[k]+' '+(i+1)+' · '+c,c,m:mode,use:g})));
  };
  J.changes=function(song,secs,o,st,progs,ending) {
    const chords=[], flats=SG.prefersFlats(o.key,o.mode);
    const last=secs.at(-1),j=st.jazz;
    const coda=ending?.bars||[o.mode==='minor'?'i':'I'];
    const finalChord=coda.at(-1);
    // A seven-bar tag cannot be truncated into a four-bar outro.
    if (last.type==='outro'&&last.length<coda.length) {
      const length=Math.ceil(coda.length/2)*2;
      song.bars+=length-last.length;
      last.length=length;song.sections.at(-1).length=length;
    }
    const push=(tick,token)=>{
      const name=SG.romanToName(token,o.key,flats);
      if(chords.at(-1)?.name!==name)chords.push({tick,name});
    };
    for(const sec of secs) {
      let group=SG.groupOf(sec.type);
      if (sec.name==='Head B'&&(!o.progs?.verse||o.progs.verse==='auto')) group='bridge';
      const src=progs[group].split(/\s+/);
      const automatic=!(o.progs?.[group]&&o.progs[group]!=='auto');
      for(let i=0;i<sec.length;i++) {
        let tok=src[i%src.length];
        const left=sec.length-i;
        if(sec.type==='outro') {
          if(left<=coda.length)tok=coda[coda.length-left];
          else if (left===coda.length+1)tok=o.mode==='minor'?'i9-VI7':'Imaj9-VI7';
          else tok=progs.verse.split(' ')[i%progs.verse.split(' ').length];
        }else if (automatic && ['Head A2','Head A3'].includes(sec.name) && left===1&&j.form!=='modal') {
          if(sec.name==='Head A2'){
            const bridge=progs.bridge.split(' ')[0].split('-')[0];
            tok=bridge.startsWith('III')?'viiø-III7':bridge.startsWith('iv')||bridge.startsWith('IV')?'v7-I13':tok;
          }else tok=o.mode==='minor'?'iiø-V7b9':'ii7-bII9';
        }
        const b=sec.start+i;
        tok.split('-').forEach((token,k)=>push(b*16+8*k,token));
      }
    }
    song.chords=chords;
    song.gen.jazz={version:1,style:j.id,artist:o.melody?.hero||j.artist||j.heroes[0],form:j.form,
      texture:j.solo?o.jazzTexture||'balanced':null,ending:finalChord};
  };
})(SDAW);
