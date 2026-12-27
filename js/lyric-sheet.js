/* ScoreDAW · Lyric Sheet (0.1.65)
 * ------------------------------------------------------------------------------------------------
 * Write your own English or Spanish lyrics part by part (Intro, Verse, Pre-Chorus, Chorus, Bridge, Instrumental,
 * Outro), choose who sings each part or each single line (lead singer, second singer, both singers,
 * choir, lead + choir…), keep the sheets in "My Library" and create a song that follows the sheet:
 *
 *   - the FORM of the song is the list of parts, in order (one song section per part);
 *   - every written line becomes one sung phrase (the melody is fitted to the words);
 *   - an empty part is instrumental; an empty Chorus repeats the words of the last chorus;
 *   - the singers follow the sheet: the duet engine (ballad-duet.js) gets the role of every line and
 *     the backing-vocal engine (backing-vocals.js) sings only the lines given to the choir.
 *
 * Generation hooks (all of them do nothing unless options.lyricSheet is set):
 *   songgen.js         LS.prepare · LS.form · LS.adjustPlan · LS.finale · LS.duetRole · LS.finish
 *   lyrics.js          LS.document · LS.afterLyrics          (inside SDAW.lyrics.generated)
 *   arrangement-flow   LS.entrance                            (no wordless vocal openings)
 *   backing-vocals.js  LS.backing                             (choir parts from the sheet)
 *
 * Storage: My Library lives in localStorage (CONFIG.storageKey). Every song created from a sheet
 * also keeps a copy of it in its recipe (song.gen.opts.lyricSheet), so the sheet can be reloaded
 * from the song even on another PC.
 * 0.1.68 · My Library can be saved to a file (⬇ Export) and loaded from a file (⬆ Import): a JSON
 * file { format: 'scoredaw-lyric-library', version: 1, sheets: [...] } that also opens in the web
 * (XAMPP) edition. Importing never deletes a sheet: new sheets are added, a sheet that is already in
 * My Library is replaced only when the file has a newer copy of it.
 * ------------------------------------------------------------------------------------------------ */
(function (D) {
  'use strict';

  /* ============================================================================ CONFIG ==== */
  const CONFIG = {
    storageKey: 'scoredaw.lyricSheets.v1',   // My Library (localStorage)
    maxSheets: 200,                          // sheets kept in My Library
    fileFormat: 'scoredaw-lyric-library',    // 0.1.68 · My Library file (⬇ Export / ⬆ Import)
    fileVersion: 1,
    maxImportBytes: 8 * 1024 * 1024,         // a library file larger than this is refused
    maxParts: 24,                            // parts per sheet
    maxLinesPerPart: 16,                     // sung lines per part
    maxLineChars: 180,                       // same limit as the track Lyrics window (lyrics.js)
    maxTitleChars: 80,
    maxBars: 400,                            // whole song
    barTicks: 16,                            // generated sung songs are in 4/4 (16 ticks per bar)
    barsPerLine: 2,                          // Auto length: bars for each sung line (more if it is long)
    comfort: 2.2,                            // Auto length: each syllable gets 2.2 × the shortest note
    breathTicks: 3,                          // Auto length: room to breathe after each line (ticks)
    defaultBars: { intro: 4, solo: 8, outro: 4, verse: 4, pre: 4, chorus: 4, bridge: 4 },
    lengthChoices: [2, 4, 6, 8, 10, 12, 16, 24, 32],
    longLine: 16,                            // syllables: a line this long shows a warning
    unsupportedGenres: ['Blues'],            // Blues keeps its own 12-bar call & response lyrics
    // A choir line where the choir sings the words in harmony: energy per section type (0–1)
    choirEnergy: { chorus: .62, bridge: .55, pre: .5, verse: .45, intro: .45, outro: .5 },
    blankForm: [['intro', ''], ['verse', 'lead'], ['chorus', 'lead'], ['verse', 'lead'], ['chorus', 'lead'],
      ['bridge', 'lead'], ['chorus', 'lead'], ['outro', '']]
  };

  /* Part types: [id, label shown in the window]. The id is also the song-section type. */
  const TYPES = [['intro', 'Intro'], ['verse', 'Verse'], ['pre', 'Pre-Chorus'], ['chorus', 'Chorus'],
    ['bridge', 'Bridge'], ['solo', 'Instrumental'], ['outro', 'Outro']];
  const TYPE_LABEL = Object.fromEntries(TYPES);
  /* Who sings: [id, label]. ROLE tells the engines what each choice means. */
  const ROLES = [['lead', 'Lead singer'], ['second', 'Second singer'], ['both', 'Both singers'],
    ['choir', 'Choir only'], ['leadChoir', 'Lead + choir (words)'], ['leadOohs', 'Lead + choir (oohs)'],
    ['all', 'Everyone']];
  const ROLE_LABEL = Object.fromEntries(ROLES);
  const ROLE = {
    lead: { lead: true },
    second: { second: true },
    both: { lead: true, second: true },
    choir: { choir: 'words', melody: true },     // the choir carries the tune, the lead rests
    leadChoir: { lead: true, choir: 'words' },
    leadOohs: { lead: true, choir: 'oohs' },
    all: { lead: true, second: true, choir: 'words' }
  };
  // Wordless openings would add voices the sheet does not ask for (arrangement-flow.js entrances).
  const VOCAL_OPENINGS = ['voice', 'trio', 'choirOnly', 'leadChoir', 'choirBand'];

  const LS = D.lyricSheet = { CONFIG, TYPES, ROLES };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wordRe = /[a-z]+(?:'[a-z]+)?/gi;
  const norm = s => String(s || '').replace(/[’‘]/g, "'").toLowerCase();
  const isType = t => Object.hasOwn(TYPE_LABEL, t);
  const isRole = r => Object.hasOwn(ROLE_LABEL, r);

  /* ===================================================================== SHEET DATA ==== */
  /** A new, empty sheet (blank form or no parts) */
  LS.blank = function (withForm = true, language = 'en') {
    return {
      version: 1, language: D.latin?.norm(language)||'en', id: newId(), title: 'My song',
      parts: withForm ? CONFIG.blankForm.map(([type, singer]) => part(type, singer || 'lead')) : [part('verse', 'lead')]
    };
  };
  function part(type, singer = 'lead', text = '') {
    return { type, singer, text, bars: 'auto', perLine: false, lineRoles: [] };
  }
  function newId() { return 'ls-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }

  /** Clean any sheet (from the window, a project file or My Library): valid values and limits only */
  LS.clean = function (raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const parts = (Array.isArray(src.parts) ? src.parts : []).slice(0, CONFIG.maxParts).map(p => {
      const q = p && typeof p === 'object' ? p : {};
      const lines = String(q.text || '').replace(/\r/g, '').split('\n').slice(0, CONFIG.maxLinesPerPart * 3);
      const bars = q.bars === 'auto' || q.bars === undefined ? 'auto' : clamp(Math.round(+q.bars) || 4, 1, 64);
      return {
        type: isType(q.type) ? q.type : 'verse',
        singer: isRole(q.singer) ? q.singer : 'lead',
        text: lines.map(l => l.slice(0, CONFIG.maxLineChars)).join('\n'),
        bars,
        perLine: !!q.perLine,
        lineRoles: (Array.isArray(q.lineRoles) ? q.lineRoles : []).slice(0, CONFIG.maxLinesPerPart).map(r => isRole(r) ? r : null)
      };
    });
    const pron = {};
    if (D.latin?.norm(src.language)!=='es-419'&&src.pronunciations && typeof src.pronunciations === 'object') {
      for (const [w, ph] of Object.entries(src.pronunciations).slice(0, 2000)) {
        if (/^[a-z]+(?:'[a-z]+)?$/.test(w) && Array.isArray(ph) && ph.length && ph.length < 40 && ph.every(x => /^[A-Z]{1,3}[0-2]?$/.test(x))) pron[w] = ph.slice();
      }
    }
    return {
      version: 1, language: D.latin?.norm(src.language)||'en',
      id: typeof src.id === 'string' && /^[a-z0-9-]{3,40}$/i.test(src.id) ? src.id : newId(),
      title: String(src.title || 'My song').replace(/\s+/g, ' ').trim().slice(0, CONFIG.maxTitleChars) || 'My song',
      parts,
      ...(Object.keys(pron).length ? { pronunciations: pron } : {}),
      ...(Number.isFinite(src.updated) ? { updated: src.updated } : {})
    };
  };

  /** The written lines of a part (blank lines removed) */
  const linesOf = text => String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  const wordsOf = line => (norm(line).match(wordRe) || []);

  /** Syllables of a line: ScoreDAW lexicon, then the stored pronunciations, then a spelling guess */
  function syllables(line, pron, language='en') {
    if(language==='es-419')return D.latin.units(line).length;
    let n = 0;
    for (const w of wordsOf(line)) {
      const known = D.ENGLISH_WORDS?.[w];
      if (known?.parts) { n += known.parts.length; continue; }
      const ph = pron?.[w] || D.lyrics?.phones?.(w);
      if (ph) { n += Math.max(1, ph.filter(p => /\d/.test(p)).length); continue; }
      const groups = (w.replace(/e$/, '').match(/[aeiouy]+/g) || []).length;
      n += Math.max(1, groups);
    }
    return n;
  }
  LS.syllables = syllables;

  /** Section name for the n-th part of a type: Verse 1, Verse 2, Chorus, Bridge 2… */
  function nameFor(type, count) {
    count[type] = (count[type] || 0) + 1;
    const n = count[type], base = TYPE_LABEL[type];
    if (type === 'verse') return 'Verse ' + n;
    return type === 'chorus' || n === 1 ? base : base + ' ' + n;
  }
  /** Shortest sung syllable at a tempo, in ticks (the same rule as phraseRhythm in lyrics.js) */
  const minUnits = tempo => Math.ceil(.125 * tempo / 15 * 6 - 1e-6);   // in sixths of a tick

  /**
   * The song plan of a sheet at a tempo:
   *   parts [{type, name, start, length, lines:[{text, role, syllables}], repeat, sung}]
   *   bars, needs {lead, second, choir}, issues [text] (errors that stop the song), notes [text]
   *   byPart {partIndex: [text]} (the same issues and notes, for the card of each part)
   */
  LS.plan = function (raw, opts = {}) {
    const sheet = LS.clean(raw), tempo = clamp(+opts.tempo || 100, 40, 240);
    const parts = [], issues = [], notes = [], byPart = {}, count = {}, needs = { lead: false, second: false, choir: false };
    const issue = (i, text, list = issues) => { list.push(text); (byPart[i] ??= []).push(text); };
    const min = sheet.language==='es-419'?Math.ceil(.19*tempo/15*6-1e-6):minUnits(tempo), minTicks = min / 6;
    let lastChorus = null, start = 0;
    sheet.parts.forEach((p, i) => {
      let lines = p.type === 'solo' ? [] : linesOf(p.text).map((text, j) => ({ text, role: (p.perLine && p.lineRoles[j]) || p.singer }));
      let repeat = false;
      if (lines.length > CONFIG.maxLinesPerPart) { issue(i, 'Part ' + (i + 1) + ': use up to ' + CONFIG.maxLinesPerPart + ' lines.'); lines = lines.slice(0, CONFIG.maxLinesPerPart); }
      if (!lines.length && p.type === 'chorus' && lastChorus) { lines = lastChorus.map(l => ({ ...l })); repeat = true; }
      if (p.type === 'chorus' && lines.length && !repeat) lastChorus = lines;
      lines.forEach(l => {
        try { l.syllables = syllables(l.text,sheet.pronunciations,sheet.language); }
        catch(err){l.syllables=0;issue(i,'Part '+(i+1)+' · '+err.message);}
        const R = ROLE[l.role];
        if (R.lead) needs.lead = true;
        if (R.second) needs.second = true;
        if (R.choir) needs.choir = true;
      });
      const name = nameFor(p.type, count);
      let length;
      if (lines.length) {
        // Auto: two bars per line, more when the longest line needs room at this tempo.
        const need = Math.max(...lines.map(l => l.syllables * minTicks * CONFIG.comfort + CONFIG.breathTicks));
        const perLine = Math.max(CONFIG.barsPerLine, Math.ceil(need / CONFIG.barTicks));
        length = p.bars === 'auto' ? lines.length * perLine : p.bars;
        const span = length * CONFIG.barTicks / lines.length;
        lines.forEach((l, j) => {
          if (!l.syllables) issue(i, name + ', line ' + (j + 1) + ' has no singable syllables.');
          else if (min * l.syllables > Math.floor(span * 6 + 1e-6))
            issue(i, name + ', line ' + (j + 1) + ': ' + l.syllables + ' syllables do not fit in ' + length + ' bars at ' + tempo + ' BPM. Choose Auto length, more bars or a shorter line.');
          else if (l.syllables >= CONFIG.longLine) issue(i, name + ', line ' + (j + 1) + ' is long (' + l.syllables + ' syllables).', notes);
        });
      } else {
        length = p.bars === 'auto' ? (CONFIG.defaultBars[p.type] || 4) : p.bars;
        if (p.type === 'chorus' && !linesOf(p.text).length && !lastChorus) issue(i, name + ' is empty and there is no earlier chorus to repeat: it will be instrumental.', notes);
      }
      parts.push({ index: i, type: p.type, name, start, length, lines, repeat, sung: lines.length > 0 });
      start += length;
    });
    if (!parts.length) issues.push('Add at least one part.');
    else if (!parts.some(p => p.sung)) issues.push('Write the words of at least one part.');
    if (start > CONFIG.maxBars) issues.push('The song is ' + start + ' bars long. Keep it under ' + CONFIG.maxBars + ' bars.');
    return { sheet, parts, bars: start, tempo, needs, issues, notes, byPart };
  };

  /** Seconds of a plan */
  const seconds = plan => plan.bars * 4 * 60 / plan.tempo;
  const clock = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

  /* ====================================================================== MY LIBRARY ==== */
  function readLibrary() {
    try {
      const list = JSON.parse(localStorage.getItem(CONFIG.storageKey) || '[]');
      return Array.isArray(list) ? list.map(LS.clean) : [];
    } catch (e) { return []; }
  }
  function writeLibrary(list) {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(list.slice(0, CONFIG.maxSheets))); return true; }
    catch (e) { D.toast?.('My Library could not be saved: ' + (e.message || e)); return false; }
  }
  /** Saved sheets, newest first */
  LS.library = () => readLibrary().sort((a, b) => (b.updated || 0) - (a.updated || 0));
  /** Save (or update) a sheet in My Library. Returns the stored copy or null */
  LS.save = function (sheet) {
    const copy = { ...LS.clean(sheet), updated: Date.now() };
    const list = readLibrary().filter(x => x.id !== copy.id);
    if (list.length >= CONFIG.maxSheets) { D.toast?.('My Library is full (' + CONFIG.maxSheets + ' sheets). Delete one first.'); return null; }
    list.unshift(copy);
    return writeLibrary(list) ? copy : null;
  };
  LS.remove = id => writeLibrary(readLibrary().filter(x => x.id !== id));
  LS.inLibrary = id => readLibrary().some(x => x.id === id);

  /** 0.1.68 · My Library as the text of a file (all sheets, newest first) */
  LS.exportLibraryText = function () {
    const sheets = LS.library();
    return JSON.stringify({ format: CONFIG.fileFormat, version: CONFIG.fileVersion, app: 'ScoreDAW', exported: new Date().toISOString(), count: sheets.length, sheets }, null, 1);
  };
  /**
   * 0.1.68 · Add the sheets of a library file (text) to My Library.
   * Accepts a My Library file, a plain list of sheets or one single sheet.
   * A sheet already in My Library (same id) is replaced only if the file's copy is newer; otherwise it is skipped.
   * Returns { added, updated, skipped, full, total } or throws an Error with a clear message.
   */
  LS.importLibraryText = function (text) {
    if (String(text || '').length > CONFIG.maxImportBytes) throw Error('This file is too large for a lyric library.');
    let data;
    try { data = JSON.parse(String(text || '').replace(/^\uFEFF/, '')); } catch (e) { throw Error('This file is not a ScoreDAW lyric library (it is not valid JSON).'); }
    const raw = Array.isArray(data) ? data : Array.isArray(data?.sheets) ? data.sheets : data && Array.isArray(data.parts) ? [data] : null;
    if (!raw) throw Error('This file is not a ScoreDAW lyric library (no sheets found).');
    if (data?.format && data.format !== CONFIG.fileFormat) throw Error('This file is not a ScoreDAW lyric library.');
    const list = readLibrary(), result = { added: 0, updated: 0, skipped: 0, full: 0, total: raw.length };
    for (const item of raw) {
      if (!item || typeof item !== 'object' || !Array.isArray(item.parts)) { result.skipped++; continue; }
      const sheet = LS.clean(item);
      if (!sheet.parts.some(p => p.text.trim())) { result.skipped++; continue; }      // nothing written
      if (!Number.isFinite(sheet.updated)) sheet.updated = Date.now();
      const at = list.findIndex(x => x.id === sheet.id);
      if (at >= 0) {
        if ((sheet.updated || 0) > (list[at].updated || 0)) { list[at] = sheet; result.updated++; } else result.skipped++;
      } else if (list.length >= CONFIG.maxSheets) result.full++;
      else { list.push(sheet); result.added++; }
    }
    if ((result.added || result.updated) && !writeLibrary(list)) throw Error('My Library could not be saved.');
    return result;
  };
  /** 0.1.68 · Save My Library to a file (the normal "Save as" window in Windows, the download folder in a browser) */
  LS.exportLibrary = function () {
    const count = LS.library().length;
    if (!count) return { count: 0 };
    const blob = new Blob([LS.exportLibraryText()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ScoreDAW My Library ' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return { count };
  };

  /** A sheet from one of the 600 ScoreDAW lyrics (verse, chorus, verse 2, bridge) */
  LS.fromLibraryLyric = function (entry) {
    const s = entry?.sections || {}, text = k => (s[k] || []).join('\n');
    const parts = [part('intro', 'lead')];
    if (s.verse) parts.push(part('verse', 'lead', text('verse')));
    if (s.pre) parts.push(part('pre', 'lead', text('pre')));
    if (s.chorus) parts.push(part('chorus', 'lead', text('chorus')));
    if (s.verse2) parts.push(part('verse', 'lead', text('verse2')));
    if (s.pre) parts.push(part('pre', 'lead', text('pre')));
    if (s.chorus) parts.push(part('chorus', 'lead'));
    if (s.bridge) parts.push(part('bridge', 'lead', text('bridge')));
    if (s.chorus) parts.push(part('chorus', 'lead'));
    parts.push(part('outro', 'lead'));
    return { version: 1, language:D.latin?.norm(entry?.language)||'en', id: newId(), title: entry?.title || 'My song', parts };
  };

  /* ===================================================================== GENERATION ==== */
  /** Styles that can use a sheet: sung styles of the song generator, except Blues */
  LS.supports = o => !!(o && o.vocals === 'singer' && !CONFIG.unsupportedGenres.includes(o.genre) && D.vocals?.supports?.(o.genre));
  LS.active = o => !!(o && o.lyricSheet && LS.supports(o));

  /**
   * Options before a song is composed (songgen.createSong). Without a usable sheet the options go on
   * without it. The choir is added only when some line needs it, and removed when none does.
   */
  LS.prepare = function (opts) {
    if (!opts?.lyricSheet) return opts;
    if (!LS.supports(opts)) {
      const o = { ...opts }; delete o.lyricSheet;
      if (o.lyricsId === 'sheet') o.lyricsId = 'auto';
      return o;
    }
    const plan = LS.plan(opts.lyricSheet, opts);
    if (plan.issues.length) throw Error('Lyric Sheet · ' + plan.issues[0]);
    const choir = plan.needs.choir ? (opts.choir === 'none' || opts.choir === undefined ? '2' : opts.choir) : 'none';
    return { ...opts, lyricSheet: plan.sheet, lyricLanguage:plan.sheet.language, lyricsId: 'sheet', choir };
  };
  /** Song form from the sheet: one section per part, in order */
  LS.form = function (opts) {
    return LS.plan(opts.lyricSheet, opts).parts.map(p => ({ name: p.name, type: p.type, length: p.length, start: p.start, sheetPart: p.index }));
  };
  /** The lead singer is written where the sheet has words (also in an Intro), never in Instrumental parts */
  LS.adjustPlan = function (plan, opts) {
    if (!plan?.singer || !opts.lyricSheet) return;
    const sung = new Set(LS.plan(opts.lyricSheet, opts).parts.filter(p => p.sung).map(p => p.type));
    plan.singer.in = { ...(plan.singer.in || {}), intro: sung.has('intro') ? 1 : 0, solo: 0 };
    if (sung.has('outro')) delete plan.singer.in.outro;
  };
  /** Entrance of the arrangement: no wordless vocal opening; a sung Intro keeps the written intro */
  LS.entrance = function (o, entrance) {
    if (!o.lyricSheet) return entrance;
    const introSung = LS.plan(o.lyricSheet, o).parts[0]?.sung;
    return introSung || VOCAL_OPENINGS.includes(entrance) ? 'original' : entrance;
  };
  /** Ending: the closes that erase or rewrite the voices (sing, reply, music, solo, hit, fade) are kept
   *  only for an instrumental last part; a sung last part keeps its words to the end. */
  LS.finale = function (o, finale) {
    if (!o.lyricSheet) return finale;
    const last = LS.plan(o.lyricSheet, o).parts.at(-1);
    if (!last?.sung) return ['sing', 'reply'].includes(finale) ? 'music' : finale;
    return 'original';
  };
  /** Bridge arrangement (arrangement-flow.js): a sung bridge never becomes an instrumental passage */
  LS.bridge = function (o, sec, kind) {
    if (!o.lyricSheet) return kind;
    const p = LS.plan(o.lyricSheet, o).parts.find(x => x.start === sec.start);
    return p?.sung ? (kind === 'pulse' ? 'thin' : kind === 'answer' ? 'original' : kind) : kind;
  };

  /** Lyrics document for SDAW.lyrics.apply: one block of lines per sung section ([Bar N · Name]) */
  LS.document = function (song, opts) {
    const plan = LS.plan(opts.lyricSheet, { ...opts, tempo: song.tempo });
    const sections = {}, blocks = [];
    for (const p of plan.parts) {
      if (!p.sung) continue;
      sections['bar' + (p.start + 1)] = p.lines.map(l => l.text);
      blocks.push('[Bar ' + (p.start + 1) + ' · ' + p.name + ']\n' + p.lines.map(l => l.text).join('\n'));
    }
    return { libraryId: null, language:plan.sheet.language, sheetId: plan.sheet.id, title: plan.sheet.title, sections, text: blocks.join('\n\n'),
      ...(plan.sheet.pronunciations ? { pronunciations: plan.sheet.pronunciations } : {}) };
  };

  /**
   * The song sections exactly as the sheet sets them, for SDAW.lyrics.apply. The generator may add a
   * bar for the last chord to ring (sustainEnding); the words keep the length the sheet gives them.
   */
  LS.sections = function (song, opts) {
    return LS.plan(opts.lyricSheet, { ...opts, tempo: song.tempo }).parts.map((p, i) => ({ id: song.sections?.[i]?.id || 'ls' + i, name: p.name, start: p.start, length: p.length }));
  };
  /**
   * Every sung part needs a few notes of the lead melody to fit the words to. An arrangement can leave a
   * part without them (for example an instrumental passage). Then a plain line of chord tones is written,
   * one per beat, so the words of that part are always sung in the harmony of the song.
   */
  LS.ensureTemplate = function (song, track, opts) {
    const plan = LS.plan(opts.lyricSheet, { ...opts, tempo: song.tempo }), B = D.barTicks(song), S = D.store;
    const voice = D.CONFIG_VV?.voices?.find(v => v.id === track.params?.vv?.voice);
    const range = D.rockVoices?.current?.(track)?.range || voice?.range || [50, 72];
    const lo = range[0] + 3, hi = range[1] - 4, center = Math.round((lo + hi) / 2);
    const notes = S.trackNotes(track), written = [];
    for (const p of plan.parts) {
      if (!p.sung) continue;
      const a = p.start * B, b = a + p.length * B;
      if (notes.some(n => n.start >= a - .001 && n.start < b - .001)) continue;
      const pat = D.makePattern('notes', 'Vocal · ' + p.name, b - a, track.color);
      let prev = center;
      for (let t = 0, i = 0; t < b - a; t += 4, i++) {
        const mark = song.chords.findLast(c => c.tick <= a + t + .001), ch = mark && D.parseChord(mark.name);
        const pcs = ch?.intervals?.length ? ch.intervals.map(x => ((x + ch.root) % 12 + 12) % 12) : [0, 4, 7];
        const target = center + Math.round(3 * Math.sin(i * .9));
        let best = prev, cost = Infinity;
        for (let q = lo; q <= hi; q++) if (pcs.includes(((q % 12) + 12) % 12)) { const c = Math.abs(q - target) + .5 * Math.abs(q - prev); if (c < cost) { cost = c; best = q; } }
        prev = best;
        pat.notes.push({ id: D.uid('n'), start: t, dur: 4, pitch: best, vel: 92, voice: 0, tech: {} });
      }
      song.patterns.push(pat);
      S.placePattern(track, pat, a, b - a);
      written.push(p.name);
    }
    return written;
  };

  /**
   * After the words are fitted to the lead melody: remove the melody of instrumental parts and
   * keep the time slot and singer of every written line in the song recipe (song.gen.lyricSheet).
   */
  LS.afterLyrics = function (song, track, opts) {
    const plan = LS.plan(opts.lyricSheet, { ...opts, tempo: song.tempo }), B = D.barTicks(song), S = D.store;
    for (const p of plan.parts) if (!p.sung) S.carve(track, p.start * B, p.length * B);
    if (track.lyrics?.alignment) {
      const keep = new Set(track.clips.map(c => c.id));
      track.lyrics = { ...track.lyrics, alignment: track.lyrics.alignment.filter(a => keep.has(String(a.at).split('|')[0])) };
    }
    const lines = [];
    for (const p of plan.parts) {
      const span = p.length * B / (p.lines.length || 1);
      p.lines.forEach((l, j) => lines.push({ start: p.start * B + j * span, end: p.start * B + (j + 1) * span, role: l.role, part: p.index, line: j }));
    }
    song.gen.lyricSheet = { version: 1, language:plan.sheet.language, id: plan.sheet.id, title: plan.sheet.title, lines, choir: [] };
    song.gen.lyrics = { id: 'sheet', title: plan.sheet.title, language: plan.sheet.language };
  };

  const slotAt = (lines, tick) => lines.find(s => tick >= s.start - .5 && tick < s.end - .001) || null;
  /** Role of each line for the duet engine: 'first' (lead) · 'second' · 'both' */
  LS.duetRole = function (song, opts) {
    const info = song.gen?.lyricSheet;
    if (!opts?.lyricSheet || !info) return null;
    return tick => {
      const R = ROLE[slotAt(info.lines, tick)?.role] || ROLE.lead;
      return R.second ? (R.lead ? 'both' : 'second') : 'first';
    };
  };

  /**
   * Choir parts from the sheet (called by backing-vocals.js instead of its automatic arrangement).
   *   ctx   the backing-vocal context (all sung notes with their syllables, chords, minimum beat…)
   *   cast  the backing singers [{t, id, center, lo, hi, lane, events}]
   * Returns the hits to voice. A "Choir only" line also gives the tune to one choir singer.
   */
  LS.backing = function (song, ctx, cast, secs, tools) {
    const info = song.gen?.lyricSheet;
    if (!info || !cast.length) return null;
    const hits = [], sung = new Set();
    info.lines.forEach((s, index) => {
      const R = ROLE[s.role];
      if (!R?.choir) return;
      const notes = ctx.all.filter(n => n.main && n.start >= s.start - .001 && n.start < s.end - .001);
      const sec = secs.findLast(x => x.start * ctx.bar <= s.start + .001);
      if (!notes.length || !sec) return;
      const kind = R.choir === 'oohs' ? 'bed' : 'harmony';
      const energy = clamp((CONFIG.choirEnergy[sec.type] || .5) + (s.role === 'all' ? .08 : 0) - (kind === 'bed' ? .08 : 0), .3, .9);
      let active = cast.slice();
      if (R.melody) {
        const singer = melodySinger(cast, notes);
        melodyEvents(singer, notes, sec, index, s.end, energy);
        active = cast.filter(x => x !== singer);
        sung.add(index);
      }
      const cells = kind === 'bed' ? vowelCells(notes, s, ctx, tools) : wordCells(notes, s, ctx);
      if (active.length && cells.length) { hits.push({ cells, kind, sec, active, energy, index, essential: true }); sung.add(index); }
    });
    info.choir = [...sung];
    return hits;
  };
  /** The choir singer whose range holds the tune with the least octave moving */
  function melodySinger(cast, notes) {
    const lo = Math.min(...notes.map(n => n.pitch)), hi = Math.max(...notes.map(n => n.pitch)), mid = (lo + hi) / 2;
    return cast.slice().sort((a, b) => Math.abs(shiftFor(a, mid) + mid - a.center) - Math.abs(shiftFor(b, mid) + mid - b.center) || a.lane - b.lane)[0];
  }
  function shiftFor(slot, mid) {
    let k = 0;
    while (mid + k < slot.center - 6) k += 12;
    while (mid + k > slot.center + 6) k -= 12;
    return k;
  }
  /** The tune of a "Choir only" line, with its words, for one choir singer */
  function melodyEvents(slot, notes, sec, index, limit, energy) {
    const range = D.vozViva.singer(slot.id).range, mid = (Math.min(...notes.map(n => n.pitch)) + Math.max(...notes.map(n => n.pitch))) / 2;
    const shift = shiftFor(slot, mid);
    notes.forEach((n, i) => {
      const dur = Math.min(n.dur, (notes[i + 1]?.start ?? limit) - n.start);
      if (dur <= 0) return;
      let pitch = n.pitch + shift;
      while (pitch < range[0]) pitch += 12;
      while (pitch > range[1]) pitch -= 12;
      slot.events.push({ start: n.start, dur, pitch, vel: clamp(Math.round(n.vel || 90), 40, 118), tech: { vocalEnergy: +energy.toFixed(3) },
        unit: { ...n.unit, lineEnd: i === notes.length - 1 }, sec, kind: 'harmony', group: index });
    });
  }
  /** Words of a line for harmony voices. A word with a syllable too quick for a choir is left out whole. */
  function wordCells(notes, s, ctx) {
    const words = [], min = ctx.minBeat, cells = [];
    for (const n of notes) {
      const u = n.unit;
      if (!u.word) continue;                          // an unlabeled ornament: the choir holds the word
      if (!u.extend && !u.index) words.push([n]);
      else if (words.length) words.at(-1).push(n);
    }
    const usable = w => w.every((n, i) => n.dur >= min * .76 && (!i || n.start - w[i - 1].start >= min));
    let last = -Infinity;
    for (const w of words) {
      if (!usable(w) || w[0].start - last < min - .001) continue;
      for (const n of w) { cells.push({ start: n.start, dur: n.dur, lead: n.pitch, unit: { ...n.unit } }); last = n.start; }
    }
    cells.forEach((c, i) => {
      const next = cells[i + 1];
      c.dur = Math.min(c.dur, (next?.start ?? s.end) - c.start);
      c.unit.lineEnd = !next;
    });
    return cells.filter(c => c.dur > 0);
  }
  /** One held "ooh" under the whole line (the engine splits it where the chords change) */
  function vowelCells(notes, s, ctx, tools) {
    const a = notes[0].start, b = Math.min(s.end, Math.max(...notes.map(n => n.start + n.dur)));
    if (b - a < ctx.minBeat) return [];
    const unit = tools.vowelUnit('ooh');
    unit.lineEnd = true;
    return [{ start: a, dur: b - a, unit, turn: 0 }];
  }

  /**
   * Last step: on "Choir only" lines that the choir really sings the lead rests, and the lead's lyric
   * text keeps only what the lead sings.
   */
  LS.finish = function (song, opts) {
    const info = song.gen?.lyricSheet;
    if (!opts?.lyricSheet || !info) return;
    const vox = song.tracks.find(t => t.styleTrack === 'vox');
    if (!vox) return;
    const sung = new Set(info.choir || []);
    const ranges = info.lines.filter((s, i) => s.role === 'choir' && sung.has(i));
    if (!ranges.length) return;
    const S = D.store, gone = new Set();
    for (const n of S.trackNotes(vox)) {
      if (!ranges.some(r => n.start >= r.start - .001 && n.start < r.end - .001)) continue;
      const p = n._pattern;
      if (!p || S.patternUses(p.id) > 1) continue;
      const at = p.notes.indexOf(n._ref);
      if (at >= 0) { p.notes.splice(at, 1); gone.add(D.lyrics.key(n)); }
    }
    if (vox.lyrics) {
      vox.lyrics = { ...vox.lyrics, alignment: (vox.lyrics.alignment || []).filter(a => !gone.has(a.at)) };
      rebuildText(song, vox);
    }
  };
  /** The lyric text of a track from its notes ([Bar N · Section] blocks), like the duet engine writes it */
  function rebuildText(song, t) {
    const B = D.barTicks(song), notes = D.store.trackNotes(t), sections = {}, blocks = [];
    for (const sec of song.sections || []) {
      const a = sec.start * B, b = a + sec.length * B, words = [], rows = [];
      for (const n of notes) {
        if (n.start < a - .001 || n.start >= b - .001) continue;
        if (n.lyric && !n.lyricExtend && !n.lyricIndex && n.lyricWord) words.push(D.lyrics.writtenWord(n.lyricWord, n.lyric));   // 0.1.66 · keeps "I" and capitals
        if (n.lyricLineEnd && words.length) rows.push(words.splice(0).join(' '));
      }
      if (words.length) rows.push(words.join(' '));
      if (rows.length) { sections['bar' + (sec.start + 1)] = rows; blocks.push('[Bar ' + (sec.start + 1) + ' · ' + sec.name + ']\n' + rows.join('\n')); }
    }
    t.lyrics = { ...t.lyrics, libraryId: null, sections, text: blocks.join('\n\n') };
  }

  /** Before "Generate": check the words once more and keep their pronunciations in the sheet */
  LS.ready = async function (o) {
    if (!LS.active(o)) return;
    const sheet = LS.clean(o.lyricSheet), plan = LS.plan(sheet, o);
    if (plan.issues.length) throw Error(plan.issues[0]);
    const text = plan.parts.flatMap(p => p.lines.map(l => l.text)).join(' ');
    if (sheet.pronunciations) D.lyrics.learn?.(sheet.pronunciations);
    await D.lyrics.ensureWords(text,sheet.language);
    o.lyricSheet = withPronunciations(sheet, text);
  };
  function withPronunciations(sheet, text) {
    if(sheet.language==='es-419'){const out={...sheet};delete out.pronunciations;return out;}
    const pron = {};
    for (const w of new Set(wordsOf(text))) {
      if (D.ENGLISH_WORDS?.[w]) continue;
      const ph = D.lyrics.phones?.(w) || sheet.pronunciations?.[w];
      if (ph) pron[w] = ph.slice();
    }
    const out = { ...sheet };
    if (Object.keys(pron).length) out.pronunciations = pron; else delete out.pronunciations;
    return out;
  }

  /* ========================================================================= WINDOW ==== */
  /**
   * The Lyric Sheet window.
   *   init.sheet    sheet to edit (a copy is edited)
   *   init.tempo    tempo of the song being created (length and fit checks)
   *   init.onUse    called with the finished sheet ("Use for this song")
   *   init.onClose  called when the window closes without using the sheet
   */
  LS.open = function (init = {}) {
    const el = D.el;
    let sheet = LS.clean(init.sheet || LS.blank(true,init.language));
    let savedJson = JSON.stringify(LS.clean(sheet));      // to know whether there are unsaved changes
    let confirmLoad = null, used = false;
    const tempo = clamp(+init.tempo || 100, 40, 240);
    const root = document.getElementById('modalRoot') || document.body;

    const title = el('input', { type: 'text', class: 'ls-title', maxlength: CONFIG.maxTitleChars, 'aria-label': 'Song title', placeholder: 'Song title',
      oninput: e => { sheet.title = e.target.value; refreshStatus(); } });
    title.value = sheet.title;
    const language=D.latin.select(sheet.language,'Lyric Sheet language',lang=>{
      sheet.language=lang;
      if(lang==='es-419')delete sheet.pronunciations;
      list.querySelectorAll('textarea').forEach(a=>a.lang=lang);
      refreshStatus();
      say(lang==='es-419'?'Español latino · Conserva las tildes y escribe las cifras con palabras.':'English · Your words are preserved.');
    });
    const source = el('select', { class: 'ls-source', 'aria-label': 'Start from', 'data-order': 'keep', onchange: () => { confirmLoad = null; loadBtn.textContent = 'Load'; } });
    const loadBtn = el('button', { class: 'btn', type: 'button', onclick: () => load() }, 'Load');
    const list = el('div', { class: 'ls-parts' });
    const status = el('div', { class: 'ls-status', role: 'status', 'aria-live': 'polite' });
    const addType = el('select', { 'aria-label': 'Type of the new part', 'data-order': 'keep' }, TYPES.map(([v, l]) => el('option', { value: v }, l)));
    const delBtn = el('button', { class: 'btn', type: 'button', onclick: () => removeFromLibrary() }, 'Delete from My Library');
    // 0.1.68 · My Library to / from a file
    const importInput = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => importLibrary() });
    const exportLibBtn = el('button', { class: 'btn small ls-libbtn', type: 'button', 'data-help': 'Save all the sheets of My Library in one file (to keep a copy or move them to another PC or the web edition)', onclick: () => exportLibrary() }, '⬇ Export library');
    const importLibBtn = el('button', { class: 'btn small ls-libbtn', type: 'button', 'data-help': 'Add the sheets of a My Library file. Nothing is deleted; a sheet you already have is replaced only by a newer copy.', onclick: () => importInput.click() }, '⬆ Import library');
    const useBtn = el('button', { class: 'btn primary', type: 'button', onclick: () => use() }, init.onUse ? '✓ Use for this song' : '✓ Done');

    const close = () => {
      back.remove();
      document.removeEventListener('keydown', onKey, true);
      if (!used) init.onClose?.();
    };
    const onKey = e => { if (e.key === 'Escape' && document.body.contains(back)) { e.stopPropagation(); e.preventDefault(); close(); } };
    const back = el('div', { class: 'modal-back ls-back' }, [
      el('div', { class: 'modal ls-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Lyric Sheet' }, [
        el('button', { class: 'close', type: 'button', 'aria-label': 'Close the Lyric Sheet', onclick: close }, '×'),
        el('h2', {}, '📝 Lyric Sheet'),
        el('p', { class: 'ls-intro' }, 'Write the words of each part in order. One line of text = one sung line. Choose who sings each part — or each line. ' +
          'Empty parts are instrumental. A blank Chorus repeats the previous chorus. The singing language is saved with this sheet.'),
        el('div', { class: 'ls-top' }, [
          el('label', { class: 'ls-field ls-field-title' }, [el('span', {}, 'Title'), title]),
          el('label',{class:'ls-field ls-language'},[el('span',{},'Singing language'),language]),
          el('label', { class: 'ls-field ls-field-source' }, [el('span', {}, 'Start from'), source]), loadBtn, D.lyricCatalog.button(id=>{source.value='lib:'+id;load();}),
          el('div', { class: 'ls-libtools', role: 'group', 'aria-label': 'My Library file' }, [el('span', {}, 'My Library file'), el('div', { class: 'ls-libtools-row' }, [exportLibBtn, importLibBtn]), importInput])
        ]),
        list,
        el('div', { class: 'ls-add' }, [el('span', {}, 'Add a part:'), addType,
          el('button', { class: 'btn', type: 'button', onclick: () => { if (sheet.parts.length >= CONFIG.maxParts) return say('Up to ' + CONFIG.maxParts + ' parts.', true);
            const t = addType.value; sheet.parts.push(part(t, t === 'solo' ? 'lead' : (sheet.parts.at(-1)?.singer || 'lead'))); renderParts(); list.lastElementChild?.querySelector('textarea')?.focus(); } }, '+ Add')]),
        status,
        el('div', { class: 'ls-foot' }, [
          el('button', { class: 'btn', type: 'button', 'data-help': 'Check that every word has a pronunciation in the selected language', onclick: () => check() }, 'Check words'),
          el('button', { class: 'btn', type: 'button', 'data-help': 'Keep this sheet in My Library to use it again', onclick: () => saveToLibrary() }, '💾 Save to My Library'),
          delBtn,
          el('span', { class: 'spacer' }),
          el('button', { class: 'btn', type: 'button', onclick: close }, 'Cancel'),
          useBtn
        ])
      ])
    ]);

    /* ---- "Start from" choices ---- */
    function fillSources() {
      const lib = LS.library(), songSheet = D.store?.song?.gen?.opts?.lyricSheet;
      const groups = [el('option', { value: '' }, 'Choose…'),
        el('optgroup', { label: 'New' }, [el('option', { value: 'blank' }, 'Blank song · Intro, Verse, Chorus, Verse, Chorus, Bridge, Chorus, Outro'),
          el('option', { value: 'empty' }, 'Empty sheet · one verse')])];
      if (songSheet) groups.push(el('optgroup', { label: 'This song' }, [el('option', { value: 'song' }, 'The sheet used to create this song · ' + LS.clean(songSheet).title)]));
      groups.push(el('optgroup', { label: 'My Library · ' + lib.length }, lib.length ? lib.map(s => el('option', { value: 'my:' + s.id }, (s.language==='es-419'?'ES · ':'EN · ')+s.title + ' · ' + s.parts.length + ' parts')) :
        [el('option', { value: '', disabled: true }, 'No saved sheets yet')]));
      for(const [lang,label]of [['en','English'],['es-419','Español latino']]){
        const lyrics=D.latin.bank(lang).slice().sort((a,b)=>a.title.localeCompare(b.title,lang));
        groups.push(el('optgroup',{label:label+' · '+lyrics.length},lyrics.map(e=>el('option',{value:'lib:'+e.id},e.title+' · '+D.latin.theme(e)))));
      }
      source.replaceChildren(...groups);
    }
    function load() {
      const v = source.value;
      if (!v) return say('Choose what to start from, then press Load.', true);
      const dirty = JSON.stringify(LS.clean(sheet)) !== savedJson && sheet.parts.some(p => p.text.trim());
      if (dirty && confirmLoad !== v) { confirmLoad = v; loadBtn.textContent = 'Replace?'; return say('This replaces the words you wrote and did not save. Press “Replace?” to continue.', true); }
      confirmLoad = null; loadBtn.textContent = 'Load';
      let next = null;
      if (v === 'blank') next = LS.blank(true,sheet.language);
      else if (v === 'empty') next = LS.blank(false,sheet.language);
      else if (v === 'song') next = LS.clean(D.store.song.gen.opts.lyricSheet);
      else if (v.startsWith('my:')) next = LS.library().find(s => s.id === v.slice(3));
      else if (v.startsWith('lib:')) next = LS.fromLibraryLyric(D.latin.byId(v.slice(4)));
      if (!next) return say('That sheet is no longer available.', true);
      sheet = LS.clean(next);language.value=sheet.language;
      savedJson = v.startsWith('my:') ? JSON.stringify(LS.clean(sheet)) : '';
      title.value = sheet.title;
      renderParts();
      say('Loaded “' + sheet.title + '”.');
    }

    /* ---- parts ---- */
    let infoRefreshers = [];
    function renderParts() {
      const count = {}, plan = LS.plan(sheet, { tempo });
      infoRefreshers = [];
      list.replaceChildren(...sheet.parts.map((p, i) => card(p, i, nameFor(p.type, count), plan.parts[i])));
      refreshStatus(plan);
    }
    /** A change in one part can change others (an empty Chorus repeats the last chorus): refresh all cards */
    function refreshAllInfo(plan) { plan = plan || LS.plan(sheet, { tempo }); infoRefreshers.forEach(f => f(plan)); refreshStatus(plan); }
    function move(i, d) {
      const j = i + d;
      if (j < 0 || j >= sheet.parts.length) return;
      [sheet.parts[i], sheet.parts[j]] = [sheet.parts[j], sheet.parts[i]];
      renderParts();
    }
    function card(p, i, name, planned) {
      const instrumental = p.type === 'solo';
      const roleSelect = (value, onchange, label, first) => el('select', { 'aria-label': label, 'data-order': 'keep', onchange: e => onchange(e.target.value) },
        [...(first ? [el('option', { value: '', selected: !value ? true : null }, first)] : []),
          ...ROLES.map(([v, l]) => el('option', { value: v, selected: value === v ? true : null }, l))]);
      const lengthSelect = el('select', { 'aria-label': name + ' length', 'data-order': 'keep', onchange: e => { p.bars = e.target.value === 'auto' ? 'auto' : +e.target.value; refreshCard(); } },
        [el('option', { value: 'auto', selected: p.bars === 'auto' ? true : null }, 'Auto length'),
          ...[...new Set([...CONFIG.lengthChoices, ...(p.bars !== 'auto' ? [p.bars] : [])])].sort((a, b) => a - b)
            .map(n => el('option', { value: n, selected: p.bars === n ? true : null }, n + ' bars'))]);
      const area = el('textarea', { class: 'ls-text', lang: sheet.language, rows: Math.max(2, Math.min(10, linesOf(p.text).length + 1)), spellcheck: 'true', 'aria-label': name + ' words',
        placeholder: instrumental ? 'Instrumental — no words' : p.type === 'chorus' ? 'Words of the chorus (leave empty to repeat the last chorus)' : 'One line of words per sung line',
        disabled: instrumental ? true : null,
        oninput: e => { p.text = e.target.value; area.rows = Math.max(2, Math.min(10, linesOf(p.text).length + 1)); refreshCard(); } });
      area.value = p.text;
      const info = el('div', { class: 'ls-info' });
      const perLineBox = el('div', { class: 'ls-lines' });
      const perLine = el('input', { type: 'checkbox', checked: p.perLine ? true : null, disabled: instrumental ? true : null,
        onchange: e => { p.perLine = e.target.checked; refreshCard(); } });
      const node = el('div', { class: 'ls-part', 'data-type': p.type }, [
        el('div', { class: 'ls-head' }, [
          el('span', { class: 'ls-num' }, String(i + 1)),
          el('select', { 'aria-label': 'Type of part ' + (i + 1), 'data-order': 'keep', onchange: e => { p.type = e.target.value; renderParts(); } },
            TYPES.map(([v, l]) => el('option', { value: v, selected: p.type === v ? true : null }, l))),
          el('b', { class: 'ls-name' }, name),
          instrumental ? el('span', { class: 'ls-sung-by ls-muted' }, 'No singing') :
            el('label', { class: 'ls-sung-by' }, [el('span', {}, 'Sung by'), roleSelect(p.singer, v => { p.singer = v; refreshCard(); }, name + ' sung by')]),
          lengthSelect,
          el('span', { class: 'spacer' }),
          el('button', { class: 'icon-btn ls-icon', type: 'button', title: 'Move up', 'aria-label': 'Move ' + name + ' up', disabled: i === 0 ? true : null, onclick: () => move(i, -1) }, '↑'),
          el('button', { class: 'icon-btn ls-icon', type: 'button', title: 'Move down', 'aria-label': 'Move ' + name + ' down', disabled: i === sheet.parts.length - 1 ? true : null, onclick: () => move(i, 1) }, '↓'),
          el('button', { class: 'icon-btn ls-icon', type: 'button', title: 'Duplicate', 'aria-label': 'Duplicate ' + name, onclick: () => {
            if (sheet.parts.length >= CONFIG.maxParts) return say('Up to ' + CONFIG.maxParts + ' parts.', true);
            sheet.parts.splice(i + 1, 0, JSON.parse(JSON.stringify(p))); renderParts(); } }, '⧉'),
          el('button', { class: 'icon-btn ls-icon ls-del', type: 'button', title: 'Delete this part', 'aria-label': 'Delete ' + name, onclick: () => { sheet.parts.splice(i, 1); renderParts(); } }, '✕')
        ]),
        area,
        instrumental ? null : el('label', { class: 'ag-check-opt ls-perline' }, [perLine, ' Different singers on some lines']),
        perLineBox,
        info
      ]);
      function refreshCard() {
        const plan = LS.plan(sheet, { tempo }), lines = linesOf(p.text);
        // Line rows: one singer per written line ("Same as the part" = the part's singer)
        if (p.perLine && !instrumental && lines.length) {
          p.lineRoles.length = Math.min(lines.length, CONFIG.maxLinesPerPart);
          perLineBox.replaceChildren(...lines.slice(0, CONFIG.maxLinesPerPart).map((text, j) => el('div', { class: 'ls-line' }, [
            el('span', { class: 'ls-line-n' }, String(j + 1)),
            el('span', { class: 'ls-line-text', title: text }, text),
            roleSelect(p.lineRoles[j] || '', v => { p.lineRoles[j] = v || null; refreshAllInfo(); }, 'Line ' + (j + 1) + ' sung by', 'Same as the part (' + ROLE_LABEL[p.singer] + ')')
          ])));
        } else perLineBox.replaceChildren(p.perLine && !instrumental ? el('div', { class: 'ls-muted' }, 'Write the lines first, then choose a singer for each one.') : '');
        refreshAllInfo(plan);
      }
      function refreshInfo(plan) {
        const pp = plan.parts[i];
        const parts = [];
        if (!pp) { info.replaceChildren(); return; }
        if (pp.repeat) parts.push('Repeats the last chorus · ' + pp.lines.length + ' lines');
        else if (pp.sung) {
          const syl = pp.lines.map(l => l.syllables);
          parts.push(pp.lines.length + (pp.lines.length === 1 ? ' line' : ' lines') + ' · ' + Math.min(...syl) + (Math.max(...syl) !== Math.min(...syl) ? '–' + Math.max(...syl) : '') + ' syllables per line');
        } else parts.push(instrumental || !linesOf(p.text).length ? 'Instrumental' : '');
        parts.push(pp.length + ' bars');
        const voices = [...new Set(pp.lines.map(l => ROLE_LABEL[l.role]))];
        if (voices.length) parts.push(voices.join(' / '));
        const warn = plan.byPart[i] || [];
        info.replaceChildren(el('span', {}, parts.filter(Boolean).join(' · ')), ...warn.map(w => el('span', { class: 'ls-warn' }, '⚠ ' + w.replace(pp.name + ', ', ''))));
      }
      infoRefreshers.push(refreshInfo);
      refreshCard();
      return node;
    }

    /* ---- status, checks, saving ---- */
    function say(text, warn) { status.textContent = text; status.classList.toggle('ls-error', !!warn); }
    function refreshStatus(plan) {
      plan = plan || LS.plan(sheet, { tempo });
      const lines = plan.parts.reduce((n, p) => n + p.lines.length, 0);
      const voices = [plan.needs.lead && 'Lead', plan.needs.second && 'Second singer', plan.needs.choir && 'Choir'].filter(Boolean).join(' · ');
      say(plan.parts.length + ' parts · ' + lines + ' sung lines · ' + plan.bars + ' bars · about ' + clock(seconds(plan)) + ' at ' + tempo + ' BPM' +
        (voices ? ' · ' + voices : '') + (plan.issues.length ? ' · ⚠ ' + plan.issues[0] : ''), plan.issues.length > 0);
      delBtn.style.display = LS.inLibrary(sheet.id) ? '' : 'none';
    }
    async function check() {
      const plan = LS.plan(sheet, { tempo }), text = plan.parts.flatMap(p => p.lines.map(l => l.text)).join(' ');
      if (!text.trim()) return say('Write some words first.', true);
      say(sheet.language==='es-419'?'Revisando las sílabas…':'Checking English pronunciation…');
      try {
        if (sheet.pronunciations) D.lyrics.learn?.(sheet.pronunciations);
        const r = await D.lyrics.ensureWords(text,sheet.language);
        sheet = withPronunciations(sheet, text);
        say('All ' + r.words + ' words can be sung' + (r.phonetic ? ' · ' + r.phonetic + ' use the phonetic dictionary' : '') + '.');
        return true;
      } catch (e) { say(e.message || String(e), true); return false; }
    }
    async function saveToLibrary() {
      sheet.title = title.value;
      if (!sheet.parts.some(p => p.text.trim())) return say('Write some words before saving.', true);
      if (!(await check())) return;
      const stored = LS.save(sheet);
      if (!stored) return;
      sheet = LS.clean(stored); savedJson = JSON.stringify(LS.clean(sheet));
      fillSources(); refreshStatus();
      say('Saved in My Library as “' + sheet.title + '”.');
    }
    function exportLibrary() {
      const r = LS.exportLibrary();
      say(r.count ? 'My Library exported · ' + r.count + (r.count === 1 ? ' sheet' : ' sheets') + '. Choose where to save the file.' : 'My Library is empty. Save a sheet first.', !r.count);
    }
    async function importLibrary() {
      const file = importInput.files && importInput.files[0];
      importInput.value = '';
      if (!file) return;
      try {
        const r = LS.importLibraryText(await file.text());
        fillSources(); refreshStatus();
        const bits = [r.added + ' added', r.updated ? r.updated + ' updated' : '', r.skipped ? r.skipped + ' already up to date or empty' : '', r.full ? r.full + ' not added (My Library is full)' : ''].filter(Boolean);
        say('Imported “' + file.name + '” · ' + bits.join(' · ') + '. Choose them in “Start from”.', !!r.full);
      } catch (e) { say(e.message || String(e), true); }
    }
    function removeFromLibrary() {
      if (!LS.inLibrary(sheet.id)) return;
      if (delBtn.dataset.confirm !== '1') { delBtn.dataset.confirm = '1'; delBtn.textContent = 'Delete? Press again'; return say('Press “Delete?” again to remove “' + sheet.title + '” from My Library. The words stay in this window.', true); }
      delete delBtn.dataset.confirm; delBtn.textContent = 'Delete from My Library';
      LS.remove(sheet.id); savedJson = '';
      fillSources(); refreshStatus();
      say('Removed from My Library. The words are still here.');
    }
    async function use() {
      sheet.title = title.value;
      const plan = LS.plan(sheet, { tempo });
      if (plan.issues.length) return say(plan.issues[0], true);
      useBtn.disabled = true;
      try {
        if (!(await check())) return;
        used = true;
        const done = LS.clean(sheet);
        back.remove();
        document.removeEventListener('keydown', onKey, true);
        init.onUse?.(done);
      } finally { useBtn.disabled = false; }
    }

    fillSources();
    renderParts();
    root.appendChild(back);
    document.addEventListener('keydown', onKey, true);
    title.focus();
    return { close, get sheet() { return LS.clean(sheet); } };
  };

  /* ===================================================================== CREATE SONG ==== */
  /** Open the window from Create Song; the chosen sheet goes into the options */
  LS.pick = function (o, render) {
    LS.open({ sheet: o.lyricSheet || null, tempo: o.tempo, language:D.latin.language(o),
      onUse: sheet => { D.latin.change(o,sheet.language,D.latin.language(o)!==sheet.language); o.lyricSheet = sheet; o.lyricsId = 'sheet'; render(); },
      onClose: () => render() });
  };
  /**
   * Rows under the lyrics choice in the Singer step: what the sheet holds, Edit / Stop using it,
   * and the second voice when some line needs it.
   */
  LS.rows = function (parent, o, leadId, row, render) {
    if (o.lyricsId !== 'sheet') return;
    const el = D.el;
    if (!o.lyricSheet || !LS.supports(o)) {
      parent.appendChild(el('div', { class: 'st-note ls-warn' }, 'No Lyric Sheet chosen for this style. Pick “My own lyrics · Lyric Sheet…” again or choose another lyric.'));
      return;
    }
    const plan = LS.plan(o.lyricSheet, o), lines = plan.parts.reduce((n, p) => n + p.lines.length, 0);
    const voices = [plan.needs.lead && 'Lead singer', plan.needs.second && 'Second singer', plan.needs.choir && 'Choir'].filter(Boolean).join(' · ');
    parent.appendChild(el('div', { class: 'ls-summary' }, [
      el('div', { class: 'ls-summary-head' }, [el('strong', {}, '📝 ' + plan.sheet.title),
        el('span', {}, plan.parts.length + ' parts · ' + lines + ' sung lines · ' + plan.bars + ' bars · about ' + clock(seconds(plan)))]),
      el('div', { class: 'sg-form' }, plan.parts.map(p => el('span', { style: { '--sc': D.autogen?.CONFIG?.sectionColors?.[p.type] || '' } }, p.name + ' ' + p.length))),
      el('div', { class: 'st-note' }, 'Voices: ' + (voices || '—') + '. The form, the words and who sings each line come from the sheet.'),
      plan.issues.length ? el('div', { class: 'st-note ls-warn' }, '⚠ ' + plan.issues[0]) : null,
      el('div', { class: 'ls-summary-buttons' }, [
        el('button', { class: 'btn small', type: 'button', onclick: () => LS.pick(o, render) }, '✎ Edit the sheet…'),
        el('button', { class: 'btn small', type: 'button', onclick: () => { delete o.lyricSheet; o.lyricsId = 'auto'; render(); } }, 'Stop using it')
      ])
    ]));
    if (plan.needs.second) {
      const V = D.vozViva, second = o.duetSinger = D.balladDuet.partner(leadId, o.duetSinger,plan.sheet.language);
      const pick = V.singerSelect(second, v => { o.duetSinger = v; render(); }, 'Second singer',null,plan.sheet.language);
      for (const opt of pick.options) if (opt.value === leadId) opt.disabled = true;
      parent.appendChild(row('Second singer', pick));
      parent.appendChild(V.guide(second));
      parent.appendChild(el('div', { class: 'st-note' }, 'The second singer has an editable track. On “Both singers” lines the lead sings the tune and the second singer a harmony.'));
    }
    if (plan.needs.choir) parent.appendChild(el('div', { class: 'st-note' },
      'Choir lines use the backing singers below' + (o.choir === 'none' ? ' — “No backing vocals” is replaced by 2 singers for those lines.' : '.') + ' On “Choir only” lines one backing singer carries the tune.'));
  };
  /** Form step: a note instead of the Form choice */
  LS.formNote = o => D.el('div', { class: 'st-note' }, 'Form: from your Lyric Sheet “' + LS.clean(o.lyricSheet).title + '” (Singer step).');

  // Tools menu-free entry: the window can also be opened on its own to manage My Library.
  LS.openLibrary = () => LS.open({ tempo: D.store?.song?.tempo || 100 });
})(window.SDAW);
