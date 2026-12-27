/* =============================================================================
 *  SCOREDAW — CLEAN-UI.JS : simpler, calmer and more spacious layout
 *  -----------------------------------------------------------------------------
 *  Visual organisation only — every button, menu and shortcut keeps working
 *  exactly as before (the same elements are moved, never re-created, so their
 *  click handlers, ids, data-help texts and shortcuts stay).
 *
 *  What it does
 *    1. Song / Arrange toolbar in ONE row:
 *         [▾] SONG | ＋ Track · ✨ Create Song · ● Record | ⇪ Export · ⚑ · 🔍 · ⋯ More
 *         …… [● Lead Guitar  ✨ Generate  ❄  〰  ✂] [↔ zoom]
 *       – the selected-track actions (were a second row) sit on the right
 *       – "More Tools · takes, studio & recovery" (was an inline drop-down that
 *         covered the tracks) is a "⋯ More" menu that floats over the page
 *       – long labels become short labels or icons; the full description stays
 *         in the tooltip and in the help bar (data-help)
 *       → the arrange gets ~100 px more for the tracks, rows are 40 px high
 *    2. "Local recovery saved …" moves to the status bar at the bottom.
 *    3. Notation palette: each group folds with a click on its title; Slides,
 *       Bends and Bars start folded (the titles stay visible). Remembered.
 *    4. body.ui-clean switches on css/clean-ui.css (flatter, calmer look).
 *    5. Tracks are 40 px high, and Song / Arrange is raised once from the old
 *       default height (300 → 340) so about six tracks are visible.
 *
 *  Turn it off: CONFIG_UI.enabled = false (or remove the two lines that load
 *  clean-ui.css and clean-ui.js in index.html).
 * ============================================================================= */
(function (SDAW) {
  'use strict';

  /* ================================================================ CONFIG == */
  const CONFIG_UI = {
    enabled: true,
    storageKey: 'scoredaw.cleanui',          // remembers the folded palette groups

    // tracks in Song / Arrange (CONFIG.ui values used by arrange.js)
    trackHeight: 40,                         // was 46
    trackHeaderWidth: 300,                   // was 320
    // Song / Arrange height: raised ONCE from the old default (300) so ~6 tracks show;
    // after that the height you set with the splitter is kept
    arrangeHeight: 340,

    // Song / Arrange toolbar: [element id, icon, short label or null = icon only, collapsible label]
    // (collapsible: the label hides when the window is narrow; the tooltip keeps the full name)
    mainButtons: [
      ['btnAddTrack', '＋', 'Track', false],
      ['btnAutoSong', '✨', 'Create Song', true],
      ['btnLiveRecord', '●', 'Record', true]
    ],
    secondButtons: [
      ['btnImport18','⇩','Import',true],
      ['btnGuidedExport', '⇪', 'Export', true],
      ['btnMarkers', '⚑', null, false],
      ['btnFindAction', '🔍', null, false]
    ],
    // actions of the selected track (they change with the track: Freeze ↔ Restore)
    trackButtons: [
      ['btnAutoGen', '✨', 'Generate', true],
      ['btnFreezeTrack', '❄', null, false],
      ['btnMidiExpression', '〰', null, false],
      ['btnEditAudioClip', '✂', null, false]
    ],
    restoreIcon: '↺',                        // Freeze button when the track is frozen
    titles: {                                 // tooltip (short name) of icon-only buttons
      btnMarkers: 'Markers & Regions',
      btnFindAction: 'Find any action (Ctrl+K)',
      btnMidiExpression: 'MIDI Expression (pitch bend, modulation, sustain)',
      btnEditAudioClip: 'Edit the selected audio clip',
      btnMoreTools: 'More tools: arrange instruments, recording studio, takes, recovery points, start here'
    },
    zoomIcon: '↔',
    moreIcon: '⋯',
    moreLabel: 'More',
    songTitle: 'Song',

    // notation palette groups that start folded (titles stay visible; click = open)
    paletteFolded: ['Slides', 'Bends', 'Bars']
  };
  SDAW.CONFIG_UI = CONFIG_UI;
  if (!CONFIG_UI.enabled) return;

  const $ = s => document.querySelector(s);
  const UI = SDAW.cleanUI = {};

  // tracks: smaller rows (arrange.js reads these values at every render)
  if (typeof CONFIG !== 'undefined' && CONFIG.ui) {
    CONFIG.ui.trackHeight = CONFIG_UI.trackHeight;
    CONFIG.ui.trackHeaderWidth = CONFIG_UI.trackHeaderWidth;
  }

  /* ---------------------------------------------------------- storage --- */
  const store = (() => { try { return JSON.parse(localStorage.getItem(CONFIG_UI.storageKey) || '{}') || {}; } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem(CONFIG_UI.storageKey, JSON.stringify(store)); } catch (e) { /* private mode */ } };

  /* ================================================= ICON + LABEL BUTTONS == */
  /**
   * Show a button as  [icon] [short label]  (or icon only). The full text the
   * button had stays as its tooltip; textContent keeps the words, so nothing
   * that reads the button breaks.
   */
  function iconize(btn, icon, label, collapsible) {
    if (!btn) return;
    const full = btn.textContent.replace(/\s+/g, ' ').trim();
    const ico = document.createElement('span'); ico.className = 'ui-ico'; ico.textContent = icon;
    const lbl = document.createElement('span'); lbl.className = 'ui-lbl'; lbl.textContent = label ? ' ' + label : ' ' + full;
    btn.replaceChildren(ico, lbl);
    btn.classList.add('ui-iconbtn');
    btn.classList.toggle('ui-icon-only', !label);
    btn.classList.toggle('ui-collapsible', !!collapsible);
    const title = CONFIG_UI.titles[btn.id] || full;
    if (title) { btn.title = title; btn.setAttribute('aria-label', title); }
  }
  /** keep a button iconized when other code writes a new text into it (e.g. "Generate Bass…") */
  function keepIconized(btn, make) {
    if (!btn) return;
    make();
    new MutationObserver(() => { if (!btn.querySelector(':scope > .ui-ico')) make(); })
      .observe(btn, { childList: true, characterData: true, subtree: true });
  }

  /* ================================================== SONG / ARRANGE ======= */
  function sep() { const s = document.createElement('span'); s.className = 'ui-vsep'; return s; }

  function importPanel(){
    const {el,app,exchange,liveRecording,store}=SDAW;
    const dialog=el('dialog',{class:'modal guided-export-modal','aria-labelledby':'import-title'});
    const where=el('select',{'aria-label':'Insert new tracks at'},[
      el('option',{value:'start'},'Start of song'),
      el('option',{value:'cursor'},'Cursor · bar '+(1+Math.floor(store.sel.cursor/SDAW.barTicks())))
    ]);
    const load=type=>liveRecording.pickFile(type,where.value==='cursor'?store.sel.cursor:0);
    function choice(label,detail,fn){
      return el('button',{class:'btn export-purpose',onclick:()=>{dialog.close();fn();}},[el('strong',{},label),el('span',{},detail)]);
    }
    dialog.style.cssText='margin:auto;color:inherit;color:var(--text,#f3f2ff);background:#1d1f39;width:min(490px,92vw);max-height:88vh;overflow:auto;border:1px solid #595382;padding:22px;border-radius:14px';
    dialog.append(...[el('button',{class:'close','aria-label':'Close import',onclick:()=>dialog.close()},'×'),
      el('h2',{id:'import-title'},'Import'),el('p',{},'Add tracks to this song'),
      el('label',{},['Insert at  ',where]),
      choice('Audio file','WAV / MP3 · keep the performance as a waveform.',()=>load('audio')),
      choice('MIDI file','MID / MIDI · edit notes in Score or Piano Roll.',()=>load('midi')),
      el('p',{},'Open a project · save your current song first'),
      choice('ScoreDAW project','Reopen a saved song with its tracks and settings.',()=>app.openFile()),
      // 0.1.69 · Guitar Pro (GP3 – GP8) and MusicXML scores open as a new song
      SDAW.scoreImport?choice('Guitar Pro or MusicXML score','GP3 – GP8 · MusicXML · opens as a new song with notation, TAB, techniques, chords, sections and lyrics.',()=>SDAW.scoreImport.pick()):null,
      choice('Another DAW','See compatible formats for FL Studio, Cubase and Ableton Live.',()=>exchange.open())].filter(Boolean));
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);dialog.showModal();
  }

  function buildArrangeToolbar() {
    const tb = $('#arrangePanel > .panel-toolbar');
    if (!tb || tb.dataset.uiClean) return;
    tb.dataset.uiClean = '1';
    const fold = $('#btnFoldArrange');

    // the single "Song / Arrange" tab becomes a small title
    const tabs = tb.querySelector(':scope > .tabs');
    if (tabs) tabs.classList.add('ui-hidden');
    const title = document.createElement('span');
    title.className = 'ui-tb-title'; title.textContent = CONFIG_UI.songTitle;
    title.setAttribute('data-help', 'Song / Arrange: the whole song — tracks, sections and patterns over time. Double-click an empty part of this bar to fold the panel.');

    // main actions
    const main = document.createElement('div'); main.className = 'ui-group';
    CONFIG_UI.mainButtons.forEach(([id, ico, lbl, col]) => { const b = document.getElementById(id); if (b) { iconize(b, ico, lbl, col); main.appendChild(b); } });
    const second = document.createElement('div'); second.className = 'ui-group';
    tb.appendChild(SDAW.el('button',{id:'btnImport18',class:'btn',title:'Import audio, MIDI or a project','data-help':'Import a recording or editable notes, or open a project',onclick:importPanel},'Import'));
    CONFIG_UI.secondButtons.forEach(([id, ico, lbl, col]) => { const b = document.getElementById(id); if (b) { iconize(b, ico, lbl, col); second.appendChild(b); } });

    // "More" menu: the contents of the old inline drop-down (same buttons, moved)
    const more = buildMoreMenu();
    if (more) second.appendChild(more);

    // selected-track actions (were a second row under the toolbar)
    const ctx = document.createElement('div'); ctx.className = 'ui-ctx';
    ctx.setAttribute('data-help', 'Actions for the selected track. Click a track name (or a block) to select another track.');
    const label = $('#workflowTrackLabel');
    if (label) { ctx.appendChild(label); keepTrackLabel(label); }
    CONFIG_UI.trackButtons.forEach(([id, ico, lbl, col]) => {
      const b = document.getElementById(id); if (!b) return;
      ctx.appendChild(b);
      keepIconized(b, () => {
        const restore = id === 'btnFreezeTrack' && /restore/i.test(b.textContent);
        iconize(b, restore ? CONFIG_UI.restoreIcon : ico, lbl, col);
      });
    });
    const oldRow = $('.workflow-track-tools');
    // "Local recovery saved …" goes to the status bar
    const autosave = $('#workflowAutosave'), statusBar = $('#statusBar');
    if (autosave && statusBar) statusBar.insertBefore(autosave, statusBar.firstChild);
    if (oldRow && !oldRow.querySelector('button:not([hidden]), select, input')) oldRow.classList.add('ui-emptied');

    // zoom: a small ↔ instead of the word
    const zoom = tb.querySelector('.mini-param');
    if (zoom) {
      const txt = [...zoom.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (txt) txt.textContent = CONFIG_UI.zoomIcon + ' ';
      zoom.title = 'Zoom of the song (horizontal)';
    }

    // order: fold · title | main | second … spacer … track actions · zoom
    const spacer = tb.querySelector(':scope > .spacer') || (() => { const s = document.createElement('div'); s.className = 'spacer'; return s; })();
    const liveStatus = $('#liveRecordingStatus');                 // only shown while recording (own row)
    const order = [fold, title, sep(), main, spacer, ctx, zoom].filter(Boolean);
    order.forEach(n => tb.appendChild(n));
    SDAW.workspaces.init(tb,title,second,liveStatus,main);
  }

  /** selected-track chip: "Selected track · Lead Guitar" → ● Lead Guitar (in the track colour) */
  function keepTrackLabel(label) {
    const make = () => {
      const full = label.textContent.replace(/\s+/g, ' ').trim();
      const t = SDAW.store && SDAW.store.selTrack && SDAW.store.selTrack();
      const dot = document.createElement('i'); dot.className = 'ui-dot ui-mark'; dot.style.color = (t && t.color) || '#7c4dff';
      const name = document.createElement('span'); name.className = 'ui-trk';
      name.textContent = full.replace(/^Selected track\s*·\s*/i, '');
      label.replaceChildren(dot, name);
      label.title = full;
      label.setAttribute('data-help', full + ' — the buttons next to it act on this track.');
    };
    make();
    new MutationObserver(() => { if (!label.querySelector(':scope > .ui-mark')) make(); })
      .observe(label, { childList: true, characterData: true, subtree: true });
  }

  /** "⋯ More" button + floating menu with the buttons of the old "More Tools" drop-down */
  function buildMoreMenu() {
    const content = $('.workflow-more-content');
    const details = $('.workflow-more');
    if (!content && !$('#btnDirector')) return null;
    const btn = document.createElement('button');
    btn.className = 'btn'; btn.id = 'btnMoreTools'; btn.type = 'button';
    btn.textContent = CONFIG_UI.moreLabel;
    btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('data-help', 'More tools: Arrange Instruments & Sections, Recording Studio, Takes & Comp, Recovery Points, Start Here');
    iconize(btn, CONFIG_UI.moreIcon, CONFIG_UI.moreLabel, true);

    const pop = document.createElement('div');
    pop.className = 'ui-pop'; pop.id = 'uiMorePop'; pop.setAttribute('role', 'menu'); pop.hidden = true;
    const head = document.createElement('div'); head.className = 'ui-pop-title'; head.textContent = 'More tools';
    pop.appendChild(head);
    const items = content ? [...content.children] : [];
    if ($('#btnDirector') && !items.includes($('#btnDirector'))) items.unshift($('#btnDirector'));
    items.forEach(b => { b.setAttribute('role', 'menuitem'); pop.appendChild(b); });
    if (details) details.classList.add('ui-hidden');
    ($('#app') || document.body).appendChild(pop);

    const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    const open = () => {
      const app = $('#app'), sc = (SDAW.app && SDAW.app.scale) || 1;
      const a = app.getBoundingClientRect(), r = btn.getBoundingClientRect();
      pop.hidden = false;
      pop.style.left = Math.max(4, (r.left - a.left) / sc) + 'px';
      pop.style.top = ((r.bottom - a.top) / sc + 4) + 'px';
      btn.setAttribute('aria-expanded', 'true');
      const first = pop.querySelector('button'); if (first) first.focus();
    };
    btn.addEventListener('click', e => { e.stopPropagation(); pop.hidden ? open() : close(); });
    pop.addEventListener('click', e => { if (e.target.closest('button')) close(); });
    document.addEventListener('mousedown', e => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(); }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); close(); btn.focus(); } }, true);
    window.addEventListener('resize', close);
    return btn;
  }

  /* ================================================= NOTATION PALETTE ====== */
  /** each palette group folds with a click on its title (state remembered) */
  function setupPalette() {
    const pal = $('#npal');
    if (!pal || pal.dataset.uiClean) return;
    pal.dataset.uiClean = '1';
    if (!store.palette) store.palette = CONFIG_UI.paletteFolded.slice();
    const key = el => el.textContent.replace(/\s*\(.*$/, '').trim();          // "Bars (bar 3)" → "Bars"
    const apply = () => {
      pal.querySelectorAll(':scope > .np-sec').forEach(sec => {
        const t = sec.querySelector(':scope > .np-title'); if (!t) return;
        const k = key(t), n = sec.querySelectorAll('.np-grid > *').length;
        t.setAttribute('data-count', n + '');
        t.setAttribute('role', 'button'); t.setAttribute('aria-expanded', String(!store.palette.includes(k)));
        if (!t.getAttribute('data-help')) t.setAttribute('data-help', 'Click to show / hide the ' + k + ' buttons');
        sec.classList.toggle('ui-collapsed', store.palette.includes(k));
      });
    };
    pal.addEventListener('click', e => {
      const t = e.target.closest('.np-title'); if (!t || !pal.contains(t)) return;
      const k = key(t), i = store.palette.indexOf(k);
      if (i >= 0) store.palette.splice(i, 1); else store.palette.push(k);
      save(); apply();
    });
    new MutationObserver(apply).observe(pal, { childList: true });
    apply();
  }

  /* ================================================================ INIT === */
  UI.init = function () {
    if (UI.ready) return;
    UI.ready = true;
    document.body.classList.add('ui-clean');
    try { buildArrangeToolbar(); } catch (e) { console.warn('clean-ui toolbar', e); }
    try { setupPalette(); } catch (e) { console.warn('clean-ui palette', e); }
    // a little more room for the tracks (only once, only if the height is still the old default)
    try {
      const L = SDAW.layout;
      if (L && L.state && !store.arrangeRaised) {
        if (L.state.arrH <= 300) { L.state.arrH = CONFIG_UI.arrangeHeight; L.apply(); }
        store.arrangeRaised = true; save();
      }
    } catch (e) { console.warn('clean-ui layout', e); }
    // the arrange must draw again with the new track size
    if (SDAW.arrange && SDAW.arrange.render) { try { SDAW.arrange.render(); } catch (e) { /* drawn on the next change */ } }
    if (SDAW.bus) SDAW.bus.emit('layout');
  };
  // after app.js and workflow.js have built their toolbars
  const start = () => setTimeout(UI.init, 30);
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})(window.SDAW);
