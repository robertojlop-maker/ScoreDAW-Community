/* =============================================================================
 *  FX-STUDIO-PANEL.JS — the FX Studio window: a realistic pedalboard / multi-effects
 *  unit for the Track FX of the selected track (0.1.83)
 *  -----------------------------------------------------------------------------
 *  Opens from: Library › ✨ Effects (the tab opens the window), the Inspector
 *  (Pedalboard section → "🎛 Open FX Studio"), and SDAW.fxPanel.open(trackId).
 *  It follows the selected track (or pick one in its track menu).
 *
 *  WHAT YOU SEE
 *    · the multi-effects head unit: input / output meters (live), a backlit LCD
 *      with the preset, the signal chain (lit blocks = pedals on) and the value
 *      you are turning; preset ◀ ▶, save your own presets, bypass all, the engine
 *    · the pedalboard: the 8 pedals in signal order, guitar → … → mixer, joined by
 *      patch cables. Every pedal: its knobs, the red LED, the name plate (click it
 *      to choose the model) and the metal footswitch (click = on / off).
 *      The amp is drawn as an amp head.
 *  CONTROLS: drag a knob up / down (Shift = fine), mouse wheel, double-click = factory;
 *  every gesture is one undo step (Ctrl+Z). Esc closes. The window can be zoomed.
 *
 *  The look is original: generic enclosures coloured by model, no brand artwork.
 *  Sound engine: pedals.js (classic) and fx-studio.js (studio engine, auto level).
 * ============================================================================= */
(function (SDAW) {
  'use strict';
  const { el, svg } = SDAW;

  /* ================================================================== CONFIG == */
  const CONFIG_FXP = {
    width: 1700, height: 900,         // window size at zoom 100 % (0.1.91: + the wah pedal and the preset row)
    zoom: [0.7, 1.4], zoomStep: 0.1,  // zoom range of the window (− / + buttons)
    knobDragPx: 160,                  // pixels of vertical drag for the whole knob range
    meterFloorDb: -60,                // meters: bottom of the scale
    lsKey: 'scoredaw.fxStudio',       // window position / zoom
    lsPresets: 'scoredaw.fxUserPresets',
    labels: { wah: 'WAH', comp: 'COMP', drive: 'OVERDRIVE', dist: 'DISTORTION', amp: 'AMP', eq: 'EQ', chorus: 'MODULATION', delay: 'DELAY', reverb: 'REVERB' },
    lcdShort: { wah: 'WAH', comp: 'CMP', drive: 'OD', dist: 'DST', amp: 'AMP', eq: 'EQ', chorus: 'MOD', delay: 'DLY', reverb: 'REV' }
  };
  const W = { trackId: null, win: null, sel: 'drive', raf: 0, editing: false, pos: null, zoom: 1, lcdText: '', lcdTimer: 0, menu: null };
  SDAW.fxPanel = W;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FX = () => SDAW.fxStudio;
  const ORDER = () => SDAW.PEDAL_TYPES.map(p => p.key);
  const appScale = () => (SDAW.app && SDAW.app.scale) || 1;
  /** CSS custom properties (SDAW.el's style object does not set "--name" keys) */
  const V = (node, vars) => { Object.keys(vars).forEach(k => node.style.setProperty(k, vars[k])); return node; };

  /* ============================================================ TRACK == */
  const track = () => SDAW.store.track(W.trackId) || SDAW.store.selTrack();
  const fxOf = t => { t.fx = SDAW.normalizePedals(t.fx); return t.fx; };
  const studio = t => !!(FX() && FX().isStudio(t));

  /* ========================================================== EDITING == */
  function begin() {
    if (W.editing) return;
    SDAW.store.beginEdit(); W.editing = true;
    const t = track();
    // the first change made here on a non-guitar track moves it to the studio engine (auto level)
    if (t && FX() && t.fxPro === undefined && !FX().isGuitar(t)) {
      t.fxPro = true;
      SDAW.toast('🎛 ' + t.name + ' now uses the Studio engine (auto level). Header → "Classic" to go back.');
    }
  }
  function end(label) { if (!W.editing) return; W.editing = false; SDAW.store.endEdit('FX Studio: ' + (label || 'pedal')); }
  function live() { const t = track(); if (t && SDAW.audio && SDAW.audio.ctx) SDAW.audio.updateTrack(t); }
  function setV(type, key, v) { const t = track(); if (!t) return; fxOf(t)[type][key] = v; live(); }
  function once(label, fn) { begin(); fn(); live(); end(label); render(); }

  /* ======================================================= FORMATTING == */
  function knobDef(type) { return (SDAW.PEDAL_TYPES.find(p => p.key === type) || { knobs: [] }).knobs; }
  function fmt(type, k, v) {
    const [key, , min, max, , unit] = k;
    if (unit === 'sync') return (SDAW.DELAY_SYNC[Math.round(v)] || SDAW.DELAY_SYNC[2]).name;
    if (unit === 'dB') return (v > 0 ? '+' : '') + v.toFixed(1) + ' dB';
    const t = track();
    if (key === 'level' && t && studio(t) && FX().levelDb(type, v) !== null) {
      const d = FX().levelDb(type, v);
      return d === -Infinity ? '−∞ dB' : (d > 0 ? '+' : '') + d.toFixed(1) + ' dB';
    }
    if (min === 0 && max <= 1) return Math.round(v / max * 100) + '%';
    return String(+v.toFixed(2));
  }
  const factory = (type, key) => SDAW.defaultPedals()[type][key];
  /** black or white print on a pedal colour */
  function ink(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#fff';
    const x = parseInt(m[1], 16), r = x >> 16 & 255, g = x >> 8 & 255, b = x & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#14161c' : '#f4f6fb';
  }
  /** the name printed on the pedal: the part before the brackets ("Green Screamer (TS-808 style)" → "Green Screamer") */
  const faceName = m => (m.name || m.short || '').replace(/\s*\(.*\)\s*$/, '');
  const isReal = m => !!(m.aw || m.nam || m.buffa);

  /* ============================================================= LCD == */
  function lcdSay(text) {
    W.lcdText = text;
    const n = W.win && W.win.querySelector('.fxs-lcd-val'); if (n) n.textContent = text;
    clearTimeout(W.lcdTimer); W.lcdTimer = setTimeout(() => { W.lcdText = ''; const m = W.win && W.win.querySelector('.fxs-lcd-val'); if (m) m.textContent = selLine(); }, 2600);
  }
  function selLine() {
    const t = track(); if (!t) return '';
    const fx = fxOf(t), p = fx[W.sel], m = SDAW.pedalModel(W.sel, p.model);
    return CONFIG_FXP.lcdShort[W.sel] + ' · ' + faceName(m).toUpperCase() + ' · ' + (p.on ? 'ON' : 'BYPASS') + ' · ' +
      knobDef(W.sel).map(k => k[1].toUpperCase() + ' ' + fmt(W.sel, k, p[k[0]])).join('  ');
  }

  /* ============================================================ KNOB == */
  /** a pedal knob: knurled cap, pointer, neon value ring. cls: '' | 'chicken' (amp) | 'mini' */
  function knob(type, k, color, cls) {
    const [key, label, min, max, step] = k;
    const t = track(), fx = fxOf(t), cur = () => fxOf(track())[type][key];
    const S = cls === 'chicken' ? 46 : 48, c = S / 2, r = c - 3;
    const A0 = -135, A1 = 135, rad = a => (a - 90) * Math.PI / 180;
    const arc = (a0, a1, rr) => { const p0 = [c + rr * Math.cos(rad(a0)), c + rr * Math.sin(rad(a0))], p1 = [c + rr * Math.cos(rad(a1)), c + rr * Math.sin(rad(a1))]; return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + ' A' + rr + ' ' + rr + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2); };
    const ticks = [];
    for (let i = 0; i <= 10; i++) { const a = rad(A0 + i * 27); ticks.push(svg('line', { x1: c + (r + 0.2) * Math.cos(a), y1: c + (r + 0.2) * Math.sin(a), x2: c + (r - 2.4) * Math.cos(a), y2: c + (r - 2.4) * Math.sin(a), class: 'fxk-tick' })); }
    const knurl = [];
    if (cls !== 'chicken') for (let i = 0; i < 36; i++) { const a = i * 10 * Math.PI / 180; knurl.push(svg('line', { x1: c + (r - 6) * Math.cos(a), y1: c + (r - 6) * Math.sin(a), x2: c + (r - 9.5) * Math.cos(a), y2: c + (r - 9.5) * Math.sin(a), class: 'fxk-knurl' })); }
    const fill = svg('path', { class: 'fxk-fill' });
    const ptr = cls === 'chicken'
      ? svg('path', { d: 'M' + c + ' ' + (c - r + 6) + ' L' + (c + 6) + ' ' + (c + 4) + ' L' + (c - 6) + ' ' + (c + 4) + ' Z', class: 'fxk-chicken' })
      : svg('line', { x1: c, y1: c - (r - 7), x2: c, y2: c - 3, class: 'fxk-ptr' });
    const rot = svg('g', {}, cls === 'chicken' ? [svg('circle', { cx: c, cy: c, r: r - 9, class: 'fxk-cap' }), ptr] : [ptr]);
    const face = svg('svg', { width: S, height: S, viewBox: '0 0 ' + S + ' ' + S, class: 'fxk-svg' }, [
      svg('path', { d: arc(A0, A1, r), class: 'fxk-track' }), fill, ...ticks,
      svg('circle', { cx: c, cy: c + 1.5, r: r - 5, class: 'fxk-shadow' }),
      cls === 'chicken' ? null : svg('circle', { cx: c, cy: c, r: r - 5, class: 'fxk-skirt' }),
      ...knurl,
      cls === 'chicken' ? null : svg('circle', { cx: c, cy: c, r: r - 10, class: 'fxk-cap' }),
      rot
    ].filter(Boolean));
    const val = el('div', { class: 'fxk-val' });
    const wrap = V(el('div', { class: 'fxk ' + (cls || ''), 'data-help': label + ' — drag up / down (Shift = fine), mouse wheel, double-click = factory value' },
      [face, el('div', { class: 'fxk-lab' }, label), val]), { '--kc': color });
    function draw() {
      const v = cur(), f = (v - min) / ((max - min) || 1), a = A0 + f * (A1 - A0);
      const zero = min < 0 && max > 0 ? A0 + (-min / (max - min)) * (A1 - A0) : A0;
      fill.setAttribute('d', Math.abs(a - zero) < 0.5 ? '' : arc(Math.min(zero, a), Math.max(zero, a), r));
      rot.setAttribute('transform', 'rotate(' + a.toFixed(1) + ' ' + c + ' ' + c + ')');
      val.textContent = fmt(type, k, v);
    }
    const snap = v => { v = Math.round((v - min) / step) * step + min; return +clamp(v, min, max).toFixed(6); };
    let y0 = 0, v0 = 0, wheelT = 0;
    const say = () => lcdSay(CONFIG_FXP.lcdShort[type] + ' · ' + label.toUpperCase() + ' ' + fmt(type, k, cur()));
    wrap.addEventListener('pointerdown', e => {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation();
      wrap.setPointerCapture(e.pointerId); y0 = e.clientY; v0 = cur(); begin(); wrap.classList.add('drag'); select(type, true); say();
    });
    wrap.addEventListener('pointermove', e => {
      if (!wrap.hasPointerCapture(e.pointerId)) return;
      const v = snap(v0 + (y0 - e.clientY) / appScale() / W.zoom / CONFIG_FXP.knobDragPx * (max - min) * (e.shiftKey ? 0.15 : 1));
      if (v !== cur()) { setV(type, key, v); draw(); say(); }
    });
    const up = e => { if (!wrap.hasPointerCapture(e.pointerId)) return; wrap.releasePointerCapture(e.pointerId); wrap.classList.remove('drag'); end(label); render(); };
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
    wrap.addEventListener('wheel', e => {
      e.preventDefault(); begin();
      const stp = step * (e.shiftKey ? 1 : Math.max(1, Math.round((max - min) / step / 50)));
      setV(type, key, snap(cur() + (e.deltaY < 0 ? stp : -stp))); draw(); say();
      clearTimeout(wheelT); wheelT = setTimeout(() => { end(label); render(); }, 450);
    }, { passive: false });
    wrap.addEventListener('dblclick', e => { e.stopPropagation(); once(label + ' (factory)', () => setV(type, key, factory(type, key))); });
    draw();
    return wrap;
  }

  /* ========================================================== PEDALS == */
  function select(type, quiet) {
    W.sel = type;
    if (!W.win) return;
    W.win.querySelectorAll('.fxp').forEach(n => n.classList.toggle('sel', n.dataset.type === type));
    const d = W.win.querySelector('.fxs-desc'); if (d) d.replaceChildren(...descNodes());
    if (!quiet || !W.lcdText) { const v = W.win.querySelector('.fxs-lcd-val'); if (v) v.textContent = selLine(); }
  }
  function toggle(type) {
    const t = track(); if (!t) return;
    const p = fxOf(t)[type];
    once((p.on ? 'Off · ' : 'On · ') + CONFIG_FXP.labels[type], () => { p.on = !p.on; });
    select(type);
    lcdSay(CONFIG_FXP.lcdShort[type] + (fxOf(track())[type].on ? ' ON' : ' BYPASS'));
  }
  function setModel(type, id) {
    const t = track(); if (!t) return;
    once('Model · ' + CONFIG_FXP.labels[type], () => { const p = fxOf(t)[type]; p.model = id; p.on = true; });
    select(type);
  }
  /** the model menu of a pedal (click on its name plate) */
  function modelMenu(type, anchor) {
    closeMenu();
    const t = track(), cur = fxOf(t)[type].model;
    const menu = el('div', { class: 'fxs-menu' }, [el('div', { class: 'fxs-menu-t' }, CONFIG_FXP.labels[type] + ' · choose the model')].concat(SDAW.PEDAL_MODELS[type].map(m => V(el('button', {
      class: 'fxs-menu-i' + (m.id === cur ? ' on' : ''),
      onclick: e => { e.stopPropagation(); closeMenu(); setModel(type, m.id); }
    }, [el('span', { class: 'dot' }), el('span', { class: 'n' }, [el('b', {}, faceName(m)), isReal(m) ? el('i', { class: 'tag real' }, 'REAL') : m.studio ? el('i', { class: 'tag new' }, 'NEW') : null]),
      el('span', { class: 'd' }, m.desc || '')]), { '--mc': m.color }))));
    W.win.appendChild(menu);
    W.menuType = type;                                    // a re-render (an edit, Play / Stop) opens it again
    const r = anchor.getBoundingClientRect(), wr = W.win.getBoundingClientRect(), k = appScale() * W.zoom;
    const x = (r.left - wr.left) / k, y = (r.bottom - wr.top) / k + 6;
    menu.style.left = clamp(x - 40, 8, CONFIG_FXP.width - 420) + 'px';
    menu.style.top = clamp(y, 60, CONFIG_FXP.height - 120) + 'px';
    W.menu = menu;
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  }
  function outside(e) { if (W.menu && !W.menu.contains(e.target)) closeMenu(); }
  function closeMenu() { if (W.menu) W.menu.remove(); W.menu = null; W.menuType = null; document.removeEventListener('pointerdown', outside, true); }

  function screws() { return ['tl', 'tr', 'bl', 'br'].map(c => el('i', { class: 'fxp-screw ' + c })); }
  function pedal(type) {
    const t = track(), p = fxOf(t)[type], m = SDAW.pedalModel(type, p.model);
    const color = m.color || '#888', print = ink(color);
    const knobs = knobDef(type).map(k => knob(type, k, '#22e0ff', knobDef(type).length > 3 ? 'mini' : ''));
    const plate = el('button', { class: 'fxp-plate', 'data-help': 'Click to choose the model of this pedal', onclick: e => { e.stopPropagation(); select(type); modelMenu(type, e.currentTarget); } }, [
      el('span', { class: 'fxp-name' }, faceName(m)), el('span', { class: 'fxp-caret' }, '▾')]);
    const sw = el('button', { class: 'fxp-switch', 'data-help': 'Footswitch: switch this pedal on / off', onclick: e => { e.stopPropagation(); toggle(type); } }, [el('span', { class: 'fxp-dome' })]);
    const tag = isReal(m) ? el('span', { class: 'fxp-tag real', 'data-help': 'A real model: a neural capture or a port of a real plugin' }, 'REAL') : m.studio ? el('span', { class: 'fxp-tag new' }, 'NEW') : null;
    return V(el('div', {
      class: 'fxp' + (p.on ? ' on' : '') + (W.sel === type ? ' sel' : '') + (knobs.length > 3 ? ' wide' : ''), 'data-type': type,
      onclick: () => select(type)
    }, [
      el('i', { class: 'fxp-jack in' }), el('i', { class: 'fxp-jack out' }),
      el('div', { class: 'fxp-body' }, [
        ...screws(), tag,
        el('div', { class: 'fxp-knobs' }, knobs),
        el('div', { class: 'fxp-mid' }, [el('i', { class: 'fxp-led' + (p.on ? ' on' : ''), 'data-help': p.on ? 'On' : 'Bypassed' }), plate]),
        el('div', { class: 'fxp-type' }, CONFIG_FXP.labels[type]),
        sw
      ])
    ]), { '--pc': color, '--ink': print });
  }
  /** 0.1.91 · the cabinet of the amp: its own real IR, or any cabinet of the Guitar Rig (the same list) */
  function cabList() {
    const GLC = window.GL && GL.CABS ? GL.CABS : {};
    return (window.GL && GL.CAB_IRS ? Object.keys(GL.CAB_IRS) : []).concat(Object.keys(GLC).filter(k => !GLC[k].ir));
  }
  function cabSelect(p, m) {
    if (isReal(m) && m.nam) return el('span', { class: 'amp-cab' }, p.on ? 'REAL AMP + CABINET' : 'STANDBY');
    const own = (FX() && FX().CONFIG && FX().CONFIG.cabIR && FX().CONFIG.cabIR[m.id]) || 'celestion.wav';
    const cur = p.cab || 'auto';
    return el('label', { class: 'amp-cabsel', 'data-help': 'Cabinet of this amp: its own real cabinet (IR), or any cabinet of the Guitar Rig — the same list. The level stays the same (auto level).', onclick: e => e.stopPropagation() }, [
      el('span', {}, 'CAB'),
      el('select', { onchange: e => once('Cabinet', () => { fxOf(track()).amp.cab = e.target.value; }) },
        [el('option', { value: 'auto', selected: cur === 'auto' ? true : null }, 'Own (' + own.replace('.wav', '') + ' IR)')].concat(
          cabList().map(c => el('option', { value: c, selected: cur === c ? true : null }, c))))
    ]);
  }
  function ampHead() {
    const type = 'amp', t = track(), p = fxOf(t).amp, m = SDAW.pedalModel('amp', p.model);
    const color = m.color || '#c8a55a';
    const plateCol = /^#?(1|2|3)/.test(color) ? '#c9ccd4' : color;            // dark models get a silver face
    const knobs = knobDef('amp').map(k => knob('amp', k, '#ffcf5a', 'chicken'));
    return V(el('div', { class: 'fxp amp' + (p.on ? ' on' : '') + (W.sel === type ? ' sel' : ''), 'data-type': type, onclick: () => select(type) }, [
      el('i', { class: 'fxp-jack in' }), el('i', { class: 'fxp-jack out' }),
      el('div', { class: 'amp-head' }, [
        el('div', { class: 'amp-top' }, [
          el('button', { class: 'amp-logo', 'data-help': 'Click to choose the amplifier', onclick: e => { e.stopPropagation(); select(type); modelMenu(type, e.currentTarget); } },
            [el('span', {}, faceName(m)), el('span', { class: 'fxp-caret' }, '▾')]),
          isReal(m) ? el('span', { class: 'fxp-tag real' }, 'REAL') : null
        ]),
        el('div', { class: 'amp-face' }, [el('div', { class: 'amp-knobs' }, knobs)]),
        el('div', { class: 'amp-bottom' }, [
          el('i', { class: 'amp-jewel' + (p.on ? ' on' : '') }),
          cabSelect(p, m),
          el('button', { class: 'amp-power' + (p.on ? ' on' : ''), 'data-help': 'Power: switch the amplifier on / off', onclick: e => { e.stopPropagation(); toggle('amp'); } }, [el('span')])
        ])
      ])
    ]), { '--pc': plateCol, '--ink': ink(plateCol) });
  }

  /* ========================================================= PRESETS == */
  const factoryPresets = () => (CONFIG.library && CONFIG.library.presets) || [];
  // 0.1.91 · one store for the presets of FX Studio, the Inspector and the Library (fx-unify.js)
  function userPresets() { if (SDAW.fxPresets) return SDAW.fxPresets.list(); try { return JSON.parse(localStorage.getItem(CONFIG_FXP.lsPresets) || '[]'); } catch (e) { return []; } }
  function allPresets() { const artists=SDAW.artistTones?.eligible(track())?SDAW.artistTones.list.map(p=>({kind:'artist',name:p.name,p})):[];return artists.concat(factoryPresets().map(p => ({ kind: 'factory', name: p.name, p })).concat(userPresets().map(p => ({ kind: 'user', name: p.name, p })))); }
  /** the preset that matches the board now (pedals on + models), or null */
  function currentPreset(t) {
    const fx = fxOf(t), on = ORDER().filter(k => fx[k].on);
    const match=SDAW.artistTones?.current(t);
    if(match&&!on.length)return {kind:'artist',p:match,name:match.name};
    return allPresets().find(x => {
      if(x.kind==='artist')return false;
      if (x.kind === 'user') return SDAW.fxPresets ? SDAW.fxPresets.matches(t, x.p) : ORDER().every(k => JSON.stringify(x.p.fx[k]) === JSON.stringify(fx[k]));
      const want = x.p.fx.map(n => SDAW.fxKey(n)).filter(Boolean);
      return want.length === on.length && want.every(k => on.includes(k)) && Object.keys(x.p.models || {}).every(k => fx[k] && fx[k].model === x.p.models[k]);
    }) || null;
  }
  function applyPreset(x) {
    const t = track(); if (!t || !x) return;
    once('Preset ' + x.name, () => {
      const fx = fxOf(t);
      if(x.kind==='artist'){
        if(SDAW.artistTones.apply(t,x.p)){
          ORDER().forEach(k=>{fx[k].on=false});
          SDAW.guitarRig.applyNow(t);
        }
      } else if (x.kind === 'user') ORDER().forEach(k => { if (x.p.fx[k]) Object.assign(fx[k], JSON.parse(JSON.stringify(x.p.fx[k]))); else fx[k].on = false; });
      else {
        ORDER().forEach(k => { fx[k].on = false; });
        x.p.fx.forEach(n => { const k = SDAW.fxKey(n); if (k) fx[k].on = true; });
        Object.keys(x.p.models || {}).forEach(k => { if (fx[k]) fx[k].model = x.p.models[k]; });
      }
    });
    lcdSay('PRESET · ' + x.name.toUpperCase());
  }
  function stepPreset(dir) {
    const list = allPresets(), t = track(); if (!list.length || !t) return;
    const cur = currentPreset(t), i = cur ? list.findIndex(x => x.name === cur.name && x.kind === cur.kind) : -1;
    applyPreset(list[(i + dir + list.length) % list.length]);
  }
  function savePreset() {
    const t = track(); if (!t) return;
    const ask = SDAW.ask || ((q, d, cb) => { const v = window.prompt(q, d); if (v) cb(v); });
    ask('Name of your preset', 'My sound', name => {
      name = String(name || '').trim(); if (!name) return;
      const ok = SDAW.fxPresets ? SDAW.fxPresets.save(name, fxOf(t)) : (() => { try { const list = userPresets().filter(p => p.name !== name); list.push({ name, fx: JSON.parse(JSON.stringify(fxOf(t))) }); localStorage.setItem(CONFIG_FXP.lsPresets, JSON.stringify(list)); return true; } catch (e) { return false; } })();
      if (!ok) { SDAW.toast('⚠ Could not save the preset'); return; }
      SDAW.toast('💾 Preset "' + name + '" saved — it stays in MY PRESETS (also in the Inspector and the Library)'); render();
    });
  }
  function deletePreset(name) {
    if (!window.confirm('Delete your preset "' + name + '"?')) return;
    if (SDAW.fxPresets) SDAW.fxPresets.remove(name);
    else try { localStorage.setItem(CONFIG_FXP.lsPresets, JSON.stringify(userPresets().filter(p => p.name !== name))); } catch (e) { /* */ }
    render();
  }
  /** 0.1.91 · MY PRESETS: your presets always in sight, one button each (click = load, × = delete) */
  function myPresetsRow(t, cur) {
    const mine = userPresets();
    return el('div', { class: 'fxs-mine' }, [
      el('span', { class: 'fxs-mine-t' }, 'MY PRESETS'),
      mine.length ? el('div', { class: 'fxs-mine-list' }, mine.map(p => el('span', { class: 'fxs-mine-chip' + (cur && cur.kind === 'user' && cur.name === p.name ? ' on' : '') }, [
        el('button', { class: 'n', 'data-help': 'Load your preset "' + p.name + '" on this track', onclick: () => applyPreset({ kind: 'user', name: p.name, p }) }, p.name),
        el('button', { class: 'x', 'data-help': 'Delete your preset "' + p.name + '"', onclick: e => { e.stopPropagation(); deletePreset(p.name); } }, '×')
      ]))) : el('span', { class: 'fxs-mine-empty' }, 'Your presets appear here: set the pedals and press 💾 SAVE. They are kept when you close the program.')
    ]);
  }

  /* ========================================================== METERS == */
  function meterLoop() {
    cancelAnimationFrame(W.raf);
    const buf = new Float32Array(1024);
    const hold = { in: -90, out: -90 };
    const read = (an, key) => {
      if (!an) return CONFIG_FXP.meterFloorDb;
      an.getFloatTimeDomainData(buf);
      let pk = 0; for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > pk) pk = v; }
      const db = 20 * Math.log10(pk + 1e-9);
      hold[key] = Math.max(db, hold[key] - 0.9);
      return hold[key];
    };
    const draw = (cv, db) => {
      if (!cv) return;
      const g = cv.getContext('2d'), w = cv.width, h = cv.height, f = clamp((db - CONFIG_FXP.meterFloorDb) / -CONFIG_FXP.meterFloorDb, 0, 1);
      g.clearRect(0, 0, w, h);
      const segs = 24;
      for (let i = 0; i < segs; i++) {
        const y = h - (i + 1) * (h / segs), lit = i / segs < f;
        g.fillStyle = i >= segs - 2 ? (lit ? '#ff3d5a' : '#3a1018') : i >= segs - 6 ? (lit ? '#ffd23f' : '#3a3010') : (lit ? '#22e07a' : '#0f2a1a');
        g.fillRect(2, y + 1, w - 4, h / segs - 2);
      }
    };
    const loop = () => {
      if (!W.win || !W.win.isConnected) return;
      const t = track(), taps = t && SDAW.audio && SDAW.audio.ctx && FX() ? FX().taps(t) : null;
      const a = read(taps && taps.in, 'in'), b = read(taps && taps.out, 'out');
      draw(W.win.querySelector('.fxs-meter.in canvas'), a); draw(W.win.querySelector('.fxs-meter.out canvas'), b);
      const ia = W.win.querySelector('.fxs-meter.in b'), ib = W.win.querySelector('.fxs-meter.out b');
      if (ia) ia.textContent = a > -89 ? a.toFixed(0) : '—'; if (ib) ib.textContent = b > -89 ? b.toFixed(0) : '—';
      W.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  /* ========================================================== CABLES == */
  function drawCables() {
    if (!W.win) return;
    const board = W.win.querySelector('.fxs-board'), layer = W.win.querySelector('.fxs-cables');
    if (!board || !layer) return;
    const k = appScale() * W.zoom, br = board.getBoundingClientRect();
    const pts = [...board.querySelectorAll('.fxs-jackpoint, .fxp-jack')].map(j => { const r = j.getBoundingClientRect(); return { x: (r.left + r.width / 2 - br.left) / k + board.scrollLeft, y: (r.top + r.height / 2 - br.top) / k, out: j.classList.contains('out') || j.classList.contains('src') }; });
    const paths = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1]; if (!a.out || b.out) continue;
      const sag = 26 + Math.min(40, Math.abs(b.x - a.x) * 0.15);
      const d = 'M' + a.x + ' ' + a.y + ' C' + (a.x + 18) + ' ' + (a.y + sag) + ' ' + (b.x - 18) + ' ' + (b.y + sag) + ' ' + b.x + ' ' + b.y;
      paths.push(svg('path', { d, class: 'fxs-cable' }), svg('path', { d, class: 'fxs-cable-hl' }));
    }
    layer.setAttribute('width', board.scrollWidth); layer.setAttribute('height', board.clientHeight / k * k);
    layer.replaceChildren(...paths);
  }

  /* ========================================================== WINDOW == */
  W.isOpen = () => !!(W.win && W.win.isConnected);
  W.open = function (trackId, pedalType) {
    const t = SDAW.store.track(trackId || (SDAW.store.sel && SDAW.store.sel.trackId)) || SDAW.store.selTrack() || SDAW.store.song.tracks[0];
    if (!t) { SDAW.toast('Select a track first'); return; }
    W.trackId = t.id;
    if (pedalType) W.sel = pedalType;
    try { const st = JSON.parse(localStorage.getItem(CONFIG_FXP.lsKey) || 'null'); if (st) { W.pos = st.pos; W.zoom = clamp(st.zoom || 1, CONFIG_FXP.zoom[0], CONFIG_FXP.zoom[1]); } } catch (e) { /* */ }
    if (SDAW.audio) { SDAW.audio.init(); SDAW.audio.updateTrack(t); }
    if (!W.win || !W.win.isConnected) {
      W.win = el('div', { class: 'fxs-win', id: 'fxStudioWin' });
      let root = document.getElementById('floatRoot');
      if (!root) { root = el('div', { id: 'floatRoot' }); document.getElementById('app').appendChild(root); }
      root.appendChild(W.win);
    }
    render(); meterLoop();
  };
  W.close = function () { closeMenu(); if (W.win) W.win.remove(); W.win = null; cancelAnimationFrame(W.raf); };
  function save() { try { localStorage.setItem(CONFIG_FXP.lsKey, JSON.stringify({ pos: W.pos, zoom: W.zoom })); } catch (e) { /* */ } }
  function place() {
    const app = document.getElementById('app'), aw = app ? app.offsetWidth : 1920, ah = app ? app.offsetHeight : 1080;
    const w = CONFIG_FXP.width * W.zoom, h = CONFIG_FXP.height * W.zoom;
    if (!W.pos) W.pos = { x: Math.max(10, (aw - w) / 2), y: Math.max(10, (ah - h) / 2) };
    W.pos.x = clamp(W.pos.x, -w + 220, aw - 180); W.pos.y = clamp(W.pos.y, 0, ah - 60);
    Object.assign(W.win.style, { left: W.pos.x + 'px', top: W.pos.y + 'px', transform: 'scale(' + W.zoom + ')', width: CONFIG_FXP.width + 'px', height: CONFIG_FXP.height + 'px' });
  }
  function dragWindow(handle) {
    handle.addEventListener('pointerdown', e => {
      if (e.target.closest('button, select, input')) return;
      e.preventDefault(); handle.setPointerCapture(e.pointerId);
      const x0 = e.clientX, y0 = e.clientY, p0 = Object.assign({}, W.pos);
      const mv = ev => { W.pos.x = p0.x + (ev.clientX - x0) / appScale(); W.pos.y = p0.y + (ev.clientY - y0) / appScale(); place(); };
      const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); save(); };
      handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up);
    });
  }
  function zoomBy(d) { W.zoom = +clamp(W.zoom + d, CONFIG_FXP.zoom[0], CONFIG_FXP.zoom[1]).toFixed(2); place(); save(); render(); }

  function descNodes() {
    const t = track(); if (!t) return [];
    const p = fxOf(t)[W.sel], m = SDAW.pedalModel(W.sel, p.model);
    return [el('b', { style: { color: m.color } }, CONFIG_FXP.labels[W.sel] + ' · ' + faceName(m)), el('span', {}, ' — ' + (m.desc || '')),
      isReal(m) ? el('span', { class: 'fxs-real' }, ' · real model (neural capture / plugin port): the first time it may take a moment to load') : null];
  }

  /* ========================================================== RENDER == */
  function render() {
    if (!W.isOpen()) return;
    const t = track();
    if (!t) { W.close(); return; }
    W.trackId = t.id;
    const reopen = W.menu ? W.menuType : null;              // the model menu stays open across a re-render
    closeMenu();
    const fx = fxOf(t), st = studio(t), guitar = FX() && FX().isGuitar(t), rig = FX() && FX().isRig(t);
    const cur = currentPreset(t), presets = allPresets();
    W.win.innerHTML = '';
    place();

    // ---- title bar
    const tracks = SDAW.store.song.tracks;
    const head = el('div', { class: 'fxs-head' }, [
      el('div', { class: 'fxs-title' }, [el('b', {}, '🎛 FX STUDIO'), el('small', {}, 'Pedalboard · multi-effects')]),
      el('label', { class: 'fxs-track', 'data-help': 'The track whose effects you see (follows the selected track)' }, [el('span', {}, 'Track'),
        el('select', { onchange: e => { W.trackId = e.target.value; SDAW.store.selectTrack ? SDAW.store.selectTrack(e.target.value) : null; render(); } },
          tracks.map(x => el('option', { value: x.id, selected: x.id === t.id ? true : null }, x.name)))]),
      el('button', { class: 'fxs-engine' + (st ? ' on' : ''), 'data-help': st ? 'Studio engine: new pedal circuits, auto level (a pedal is as loud as the dry sound at its factory Level), soft switching. Click to use the classic engine.' : 'Classic engine: the pedals as they were (songs made by the generator keep it). Click to use the Studio engine.',
        onclick: () => once(st ? 'Classic engine' : 'Studio engine', () => { t.fxPro = !st; }) },
      st ? [el('i'), 'STUDIO ENGINE · AUTO LEVEL'] : [el('i'), 'CLASSIC ENGINE']),
      el('span', { class: 'spacer' }),
      el('div', { class: 'fxs-zoom' }, [
        el('button', { 'data-help': 'Smaller window', onclick: () => zoomBy(-CONFIG_FXP.zoomStep) }, '−'),
        el('span', {}, Math.round(W.zoom * 100) + '%'),
        el('button', { 'data-help': 'Bigger window', onclick: () => zoomBy(CONFIG_FXP.zoomStep) }, '+')]),
      el('button', { class: 'fxs-x', 'data-help': 'Close (Esc)', onclick: W.close }, '✕')
    ]);
    dragWindow(head);

    // ---- the multi-effects head unit
    const chain = el('div', { class: 'fxs-lcd-chain' }, ORDER().map(k => {
      const m = SDAW.pedalModel(k, fx[k].model);
      return V(el('button', { class: 'fxs-blk' + (fx[k].on ? ' on' : '') + (W.sel === k ? ' sel' : ''), 'data-help': CONFIG_FXP.labels[k] + ' · ' + faceName(m) + ' — click to select, double-click to switch on / off', onclick: () => { select(k); render(); }, ondblclick: () => toggle(k) }, CONFIG_FXP.lcdShort[k]), { '--bc': m.color });
    }));
    const presetSel = el('select', { class: 'fxs-preset', 'data-help': 'Effect chains: the factory chains and your own presets', onchange: e => applyPreset(presets[+e.target.value]) },
      [cur ? null : el('option', { value: '', selected: true }, '— custom —')].concat(
        presets.some(x=>x.kind==='artist')?el('optgroup',{label:'Guitar Rig · Artist tones'},presets.map((x,i)=>x.kind==='artist'?el('option',{value:i,selected:cur?.kind==='artist'&&cur.name===x.name?true:null},x.name):null).filter(Boolean)):null,
        el('optgroup', { label: 'Factory chains' }, presets.map((x, i) => x.kind === 'factory' ? el('option', { value: i, selected: cur && cur.name === x.name && cur.kind === x.kind ? true : null }, x.name) : null).filter(Boolean)),
        userPresets().length ? el('optgroup', { label: 'My presets' }, presets.map((x, i) => x.kind === 'user' ? el('option', { value: i, selected: cur && cur.name === x.name && cur.kind === x.kind ? true : null }, x.name) : null).filter(Boolean)) : null
      ).filter(Boolean));
    const anyOn = ORDER().some(k => fx[k].on);
    const unit = el('div', { class: 'fxs-unit' }, [
      el('div', { class: 'fxs-meter in', 'data-help': 'Input level of the track (before the pedals), dBFS' }, [el('canvas', { width: 26, height: 150 }), el('b', {}, '—'), el('span', {}, 'IN')]),
      el('div', { class: 'fxs-lcd' }, [
        el('div', { class: 'fxs-lcd-top' }, [el('span', { class: 'fxs-lcd-bank' }, cur ? (cur.kind === 'user' ? 'USER' : 'FACT') : 'EDIT'), el('span', { class: 'fxs-lcd-name' }, (cur ? cur.name : 'Custom sound').toUpperCase()),
          el('span', { class: 'fxs-lcd-bpm' }, '♩ ' + Math.round(SDAW.store.song.tempo || 120))]),
        chain,
        el('div', { class: 'fxs-lcd-val' }, W.lcdText || selLine())
      ]),
      el('div', { class: 'fxs-unit-ctl' }, [
        el('div', { class: 'fxs-prow' }, [
          el('button', { class: 'fxs-hw', 'data-help': 'Previous preset', onclick: () => stepPreset(-1) }, '◀'),
          presetSel,
          el('button', { class: 'fxs-hw', 'data-help': 'Next preset', onclick: () => stepPreset(1) }, '▶')]),
        el('div', { class: 'fxs-prow' }, [
          el('button', { class: 'fxs-hw txt', 'data-help': 'Save the whole board (every pedal and knob) as your preset', onclick: savePreset }, '💾 SAVE'),
          cur && cur.kind === 'user' ? el('button', { class: 'fxs-hw txt', 'data-help': 'Delete this preset of yours', onclick: () => deletePreset(cur.name) }, '🗑') : null,
          el('button', { class: 'fxs-hw txt', 'data-help': 'Switch every pedal off', onclick: () => once('All pedals off', () => ORDER().forEach(k => { fx[k].on = false; })) }, '⏻ ALL OFF'),
          el('button', { class: 'fxs-hw txt cyan', 'data-help': 'Play / stop the song (Space): hear the pedals on your part', onclick: () => SDAW.app && SDAW.app.togglePlay && SDAW.app.togglePlay() }, SDAW.audio && SDAW.audio.playing ? '❚❚ STOP' : '▶ PLAY')
        ]),
        el('div', { class: 'fxs-auto' + (st ? ' on' : '') }, [el('i'), st ? 'AUTO LEVEL: a pedal sounds as loud as the dry signal at its factory Level' : 'Classic engine: pedals add their own gain'])
      ]),
      el('div', { class: 'fxs-meter out', 'data-help': 'Output level of the track (after the pedals and the fader), dBFS' }, [el('canvas', { width: 26, height: 150 }), el('b', {}, '—'), el('span', {}, 'OUT')])
    ]);

    // ---- the pedalboard
    const pedals = ORDER().map(k => k === 'amp' ? ampHead() : pedal(k));
    const board = el('div', { class: 'fxs-board' + (anyOn ? '' : ' idle') }, [
      svg('svg', { class: 'fxs-cables' }),
      el('div', { class: 'fxs-src', 'data-help': rig ? 'The Guitar Rig of this track (its own amp, cabinet and effects) plays first' : 'The instrument of this track' }, [
        el('div', { class: 'fxs-src-ico' }, rig ? '🎸' : guitar ? '🎸' : '🎵'),
        el('div', { class: 'fxs-src-n' }, rig ? 'GUITAR RIG' : 'INPUT'), el('i', { class: 'fxs-jackpoint src out' })]),
      ...pedals,
      el('div', { class: 'fxs-src dst', 'data-help': 'To the fader and the mixer' }, [el('i', { class: 'fxs-jackpoint dst' }), el('div', { class: 'fxs-src-ico' }, '🎚'), el('div', { class: 'fxs-src-n' }, 'MIXER')])
    ]);
    board.addEventListener('scroll', () => drawCables());

    // ---- info bar
    const rigBar = rig ? el('div', { class: 'fxs-rig' }, [
      el('span', {}, '🎸 This guitar plays through its Guitar Rig first (amp, cabinet and effects inside the rig); these pedals come after it.' + (st ? ' A drive or distortion here gets the high cut of a speaker (the rig cabinet is before it); with an amp pedal, its own cabinet.' : '')),
      el('button', { class: 'btn small', onclick: () => SDAW.rigPanel && SDAW.rigPanel.open(t.id) }, '🎸 Open Guitar Rig…')]) : null;
    const foot = el('div', { class: 'fxs-foot' }, [
      el('div', { class: 'fxs-desc' }, descNodes()),
      el('div', { class: 'fxs-tips' }, 'Footswitch = on / off · drag a knob (Shift = fine) · wheel · double-click = factory · click the name plate = model · Ctrl+Z undoes')
    ]);
    W.win.append(head, unit, myPresetsRow(t, cur), board, rigBar || el('div', { class: 'fxs-rig empty' }), foot);
    requestAnimationFrame(drawCables);
    if (reopen) { const anchor = W.win.querySelector('.fxp[data-type="' + reopen + '"] .fxp-plate, .fxp[data-type="' + reopen + '"] .amp-logo'); if (anchor) modelMenu(reopen, anchor); }
  }
  W.render = render;

  /* ========================================================== EVENTS == */
  W.init = function () {
    SDAW.bus.on('change', () => { if (W.isOpen() && !W.editing) SDAW.renderSoon ? SDAW.renderSoon('fxStudio', render) : render(); });
    SDAW.bus.on('selection', e => {
      if (!W.isOpen() || W.editing || (e && e.type === 'cursor')) return;
      const t = SDAW.store.selTrack();
      if (t && t.id !== W.trackId) { W.trackId = t.id; render(); }
    });
    SDAW.bus.on('transport', () => { if (W.isOpen()) render(); });
    SDAW.bus.on('fxPresets', () => { if (W.isOpen() && !W.editing) render(); });          // 0.1.91 · a preset saved / deleted anywhere
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && W.isOpen() && !(document.getElementById('modalRoot') || { children: [] }).children.length) { if (W.menu) closeMenu(); else W.close(); }
    });
  };
  document.addEventListener('DOMContentLoaded', () => W.init());
})(window.SDAW);
