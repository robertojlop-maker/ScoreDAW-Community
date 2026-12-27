// Guided Export (Song bar → "Export"): make an audio file of the song in two steps.
//   1 · Choose what to make (MP3 to share, WAV high quality mix, or separate tracks in a ZIP)
//   2 · Review the file name and details, then export
// 0.1.61: clearer layout — each purpose is a card with its format and what it is good for, a step
// indicator, a summary of the song, the file extension next to the name and a progress bar.
// The export itself (G.presets, G.run, G.busy and the saved choice) is unchanged.
// 0.1.68: step 2 has a "Level" choice for the mix (MP3 / WAV): Peak −1 dB (as before), Streaming −14 LUFS,
// Apple Music −16 LUFS (both with a true-peak limiter at −1 dBTP, loudness.js) or the mix level.
// The default of each purpose is what it always was (MP3 = peak −1 dB, WAV = mix level); the last
// choice of each purpose is remembered.
(function (SDAW) {
  'use strict';
  const { el, $ } = SDAW, G = SDAW.guidedExport = { busy: false };

  /* ------------------------------------------------------------ CONFIG --- */
  // What each purpose exports. G.run uses these values; daw-exchange.js calls G.run('stems', …).
  G.presets = {
    share: { label: 'Share or listen', description: 'MP3 · 256 kbps · a smaller file for listening and sharing.', format: 'mp3', kbps: 256, sampleRate: 44100, bits: 16, normalize: true, stems: false },
    archive: { label: 'High quality mix', description: 'WAV · 24 bit / 48 kHz · keep a high quality copy of the full mix.', format: 'wav', sampleRate: 48000, bits: 24, normalize: false, stems: false },
    stems: { label: 'Separate tracks', description: 'ZIP with aligned 24-bit WAV files · continue mixing in another program.', format: 'wav', sampleRate: 48000, bits: 24, normalize: false, stems: true, manifest: true }
  };
  // How each purpose is shown (only the look of the dialog; it does not change the export).
  G.cards = {
    share: { icon: '🎧', badge: 'MP3 · 256 kbps · 44.1 kHz', best: 'Best for listening on a phone, sending in a message or uploading to the web.', ext: '.mp3' },
    archive: { icon: '💿', badge: 'WAV · 24-bit · 48 kHz', best: 'Best for mastering, burning a CD or keeping a lossless copy.', ext: '.wav' },
    stems: { icon: '🎚', badge: 'ZIP · one WAV per track', best: 'Best for mixing in FL Studio, Cubase, Ableton Live or another DAW.', ext: '.zip' }
  };
  const STORE_KEY = 'scoredaw.exportPurpose';   // the last purpose used (opens selected next time)
  const LEVEL_KEY = 'scoredaw.exportLevel.';     // 0.1.68 · + purpose: the last Level chosen for it
  const levelFor = id => { let v = null; try { v = localStorage.getItem(LEVEL_KEY + id); } catch (e) { /* no storage */ }
    const L = SDAW.loudness; return L && L.LEVELS.some(x => x.id === v) ? v : (L ? L.levelOf(G.presets[id]) : null); };

  /* ---------------------------------------------------------------- RUN --- */
  G.run = async function (preset, name, progress, level) {
    if (SDAW.liveRecording.busy() || SDAW.store.rendering) throw Error('Finish the current recording, import or export first.');
    const o = G.presets[preset];
    if (!o) throw Error('Choose an export purpose.');
    if (!SDAW.store.song.tracks.some(t => !t.mute && t.clips.length)) throw Error('There are no unmuted tracks containing music or audio.');
    const fileName = String(name || SDAW.store.song.title || 'ScoreDAW').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim().replace(/[. ]+$/, '').slice(0, 120) || 'ScoreDAW';
    G.busy = true;
    // 0.1.68 · level (optional): 'peak' | 'lufs14' | 'lufs16' | 'off' — without it the purpose's own setting is used
    const lv = level && !o.stems && SDAW.loudness ? SDAW.loudness.levelOptions(level) : {};
    try { return await SDAW.exporter.exportAudio({ ...o, ...lv, fileName }, progress); }
    finally { G.busy = false; }
  };

  /* ------------------------------------------------------------- DIALOG --- */
  G.open = function () {
    if (SDAW.liveRecording.busy() || SDAW.store.rendering) return SDAW.toast('Finish the current recording or export first.');
    let choice = localStorage.getItem(STORE_KEY) || 'share';
    if (!G.presets[choice]) choice = 'share';
    let stage = 1;
    const body = el('div', { class: 'gx-body' });
    const steps = el('ol', { class: 'gx-steps', 'aria-label': 'Export steps' });
    const close = () => { if (G.busy) return SDAW.toast('Export in progress. Wait for it to finish.'); back.remove(); };
    const back = el('div', { class: 'modal-back' }, [el('div', { class: 'modal live-recording-modal gx-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Guided Export' }, [
      el('button', { class: 'close', onclick: close, 'aria-label': 'Close Guided Export' }, '×'),
      el('h2', {}, 'Export your song'),
      el('p', { class: 'gx-lead' }, 'Make an audio file of the whole song in two steps.'),
      steps,
      body
    ])]);

    // the step indicator: 1 · Choose  →  2 · Review & export
    function renderSteps() {
      steps.replaceChildren(...[['1', 'Choose what to make'], ['2', 'Review & export']].map(([n, t], i) => el('li', {
        class: (i + 1 === stage ? 'active' : '') + (i + 1 < stage ? ' done' : ''), 'aria-current': i + 1 === stage ? 'step' : null
      }, [el('span', { class: 'gx-num' }, i + 1 < stage ? '✓' : n), el('span', {}, t)])));
    }

    function render() {
      renderSteps();
      body.replaceChildren();
      /* ---- step 1: one card per purpose ---- */
      if (stage === 1) {
        body.appendChild(el('h3', { class: 'gx-q' }, 'What do you want to make?'));
        const list = el('div', { class: 'gx-cards', role: 'radiogroup', 'aria-label': 'Export purpose' });
        Object.entries(G.presets).forEach(([id, p]) => {
          const c = G.cards[id] || {};
          list.appendChild(el('button', {
            type: 'button', class: 'gx-card' + (id === choice ? ' selected' : ''), role: 'radio', 'aria-checked': String(id === choice), 'data-purpose': id,
            onclick: () => { choice = id; render(); list.querySelector('.gx-card.selected')?.focus(); },
            ondblclick: () => { choice = id; stage = 2; render(); }
          }, [
            el('span', { class: 'gx-icon', 'aria-hidden': 'true' }, c.icon || '♪'),
            el('span', { class: 'gx-text' }, [
              el('strong', {}, p.label),
              el('span', { class: 'gx-badge' }, c.badge || p.format.toUpperCase()),
              el('span', { class: 'gx-desc' }, p.description),
              c.best ? el('span', { class: 'gx-best' }, c.best) : null
            ]),
            el('span', { class: 'gx-radio', 'aria-hidden': 'true' })
          ]));
        });
        body.appendChild(list);
        body.appendChild(el('div', { class: 'gx-actions' }, [
          el('span', { class: 'spacer' }),
          el('button', { class: 'btn primary gx-next', onclick: () => { stage = 2; render(); } }, 'Next · review →')
        ]));
        // the classic export (MIDI, MusicXML, print…) stays one click away
        body.appendChild(el('div', { class: 'gx-sep' }, 'Need notes instead of audio?'));
        body.appendChild(el('button', { type: 'button', class: 'gx-alt', onclick: () => { close(); SDAW.exporter.open(); } }, [
          el('span', { class: 'gx-icon', 'aria-hidden': 'true' }, '🎼'),
          el('span', { class: 'gx-text' }, [el('strong', {}, 'Editable notes & sheet music'), el('span', { class: 'gx-desc' }, 'MIDI, MusicXML, Guitar Pro, Cubase, Ableton Live, print · opens the full Export window')]),
          el('span', { class: 'gx-arrow', 'aria-hidden': 'true' }, '→')
        ]));
        return;
      }

      /* ---- step 2: review and export ---- */
      const preset = G.presets[choice], c = G.cards[choice] || {};
      let level = preset.stems ? null : levelFor(choice);
      const levelInfo = () => { const lv = SDAW.loudness?.LEVELS.find(x => x.id === level); return lv ? lv : null; };
      const name = el('input', { type: 'text', value: SDAW.store.song.title || 'ScoreDAW', 'aria-label': 'Export file name', spellcheck: 'false' });
      const backBtn = el('button', { class: 'btn', onclick: () => { if (G.busy) return; stage = 1; render(); } }, '← Back');
      body.appendChild(el('div', { class: 'gx-picked' }, [
        el('span', { class: 'gx-icon', 'aria-hidden': 'true' }, c.icon || '♪'),
        el('div', { class: 'gx-text' }, [el('strong', {}, preset.label), el('span', { class: 'gx-badge' }, c.badge || preset.format.toUpperCase()), el('span', { class: 'gx-desc' }, preset.description)]),
        el('button', { class: 'btn small', onclick: () => { if (G.busy) return; stage = 1; render(); } }, 'Change')
      ]));
      body.appendChild(el('label', { class: 'gx-field' }, [el('span', {}, 'File name'), el('span', { class: 'gx-name' }, [name, el('span', { class: 'gx-ext' }, c.ext || '.' + preset.format)])]));

      const tracks = SDAW.store.song.tracks.filter(t => !t.mute && t.clips.length);
      const ts = SDAW.timeSig();
      const quality = preset.format === 'mp3' ? preset.kbps + ' kbps · ' + (preset.sampleRate / 1000) + ' kHz' : preset.bits + '-bit · ' + (preset.sampleRate / 1000) + ' kHz';
      const levelText = () => preset.stems ? 'Track balance kept' : levelInfo() ? levelInfo().short : (preset.normalize ? 'Normalized to −1 dB' : 'Your mix level');
      const levelDd = el('dd', {}, levelText());
      body.appendChild(el('dl', { class: 'gx-facts' }, [
        ['Tracks', tracks.length + ' unmuted'], ['Tempo', SDAW.store.song.tempo + ' BPM'], ['Time signature', ts.num + '/' + ts.den], ['Quality', quality]
      ].map(([k, v]) => el('div', {}, [el('dt', {}, k), el('dd', {}, v)])).concat([el('div', {}, [el('dt', {}, 'Level'), levelDd])])));
      // 0.1.68 · Level of the mix: one button per choice (the loudness of the file you get)
      const noteText = () => preset.stems
        ? 'Each file starts at the beginning of the song and includes that track’s effects and effect tails. Muted takes are excluded. Overall mix normalization is off to keep track balance.'
        : 'The mix follows the current mute and solo settings and includes effects. ' + ({
          peak: 'The loudest point is set to −1 dB.',
          lufs14: 'The song is set to −14 LUFS, the level of Spotify and YouTube. A limiter keeps every peak under −1 dBTP, so the file never clips, even after MP3 encoding.',
          lufs16: 'The song is set to −16 LUFS, the level of Apple Music and podcasts. A limiter keeps every peak under −1 dBTP.',
          off: 'Normalization is off to preserve your mix level.'
        }[level] || (preset.normalize ? 'The final peak is normalized to −1 dB.' : 'Normalization is off to preserve your mix level.'));
      const note = el('p', { class: 'live-recording-note gx-note' }, noteText());
      if (level && SDAW.loudness) {
        const levels = el('div', { class: 'gx-levels', role: 'radiogroup', 'aria-label': 'Level of the mix' });
        const paint = () => levels.querySelectorAll('button').forEach(b => { const on = b.dataset.level === level; b.classList.toggle('selected', on); b.setAttribute('aria-checked', String(on)); });
        SDAW.loudness.LEVELS.forEach(lv => levels.appendChild(el('button', { type: 'button', class: 'gx-level', role: 'radio', 'data-level': lv.id, title: lv.label,
          onclick: () => { if (G.busy) return; level = lv.id; paint(); levelDd.textContent = levelText(); note.textContent = noteText(); } }, lv.short)));
        paint();
        body.appendChild(el('div', { class: 'gx-field gx-level-field' }, [el('span', {}, 'Level'), levels]));
      }
      body.appendChild(note);

      const bar = el('div', { class: 'gx-bar', hidden: true }, [el('span')]);
      const progress = el('p', { class: 'gx-progress', 'aria-live': 'polite' }, tracks.length ? '' : 'There are no unmuted tracks containing music or audio.');
      const button = el('button', { class: 'btn primary gx-go', onclick: async () => {
        button.disabled = true; backBtn.disabled = true;
        localStorage.setItem(STORE_KEY, choice);
        if (level) { try { localStorage.setItem(LEVEL_KEY + choice, level); } catch (e) { /* no storage */ } }
        bar.hidden = false; bar.firstChild.style.width = '0%';
        try {
          const result = await G.run(choice, name.value, (text, p) => {
            progress.textContent = text + ' ' + Math.round(p * 100) + '%';
            bar.firstChild.style.width = Math.round(p * 100) + '%';
          }, level);
          close();
          SDAW.toast(result.count ? result.count + ' aligned tracks exported in a ZIP' : 'Mix exported · ' + (result.size / 1048576).toFixed(1) + ' MB' + (SDAW.exporter.loudnessText ? SDAW.exporter.loudnessText(result) : ''));
        } catch (e) {
          progress.textContent = e.message;
          button.disabled = false; backBtn.disabled = false; bar.hidden = true;
        }
      } }, preset.stems ? 'Export separate tracks · ZIP' : 'Export mix · ' + preset.format.toUpperCase());
      body.append(bar, progress, el('div', { class: 'gx-actions' }, [backBtn, el('span', { class: 'spacer' }), button]));
    }

    back.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    $('#modalRoot').appendChild(back);
    render();
    back.querySelector('.modal').style.setProperty('--live-recording-scale', SDAW.app.scale || 1);
    back.querySelector('.close').focus();
  };
})(window.SDAW);
