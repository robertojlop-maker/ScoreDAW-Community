(function (SDAW) {
  'use strict';
  const { el, $ } = SDAW;
  const T = SDAW.recordingTakes = {};
  const copy = value => JSON.parse(JSON.stringify(value));
  T.groups = () => [...new Set(SDAW.store.song.tracks.filter(t => t.recordTake).map(t => t.recordTake.group))];
  T.choose = function (id) {
    if (SDAW.liveRecording.busy() || SDAW.store.rendering) throw new Error('Finish recording or exporting first.');
    const s = SDAW.store, t = s.track(id), group = t?.recordTake?.group || t?.compGroup;
    if (!group) throw new Error('Choose a recorded take.');
    SDAW.app.pause();
    s.mutate('Choose take', () => s.song.tracks.forEach(x => { if (x.recordTake?.group === group || x.compGroup === group) x.mute = x.id !== id; }));
    if (t.clips[0]) s.selectClip(id, t.clips[0].id);
  };
  T.comp = function (id, start, end) {
    if (SDAW.liveRecording.busy() || SDAW.store.rendering) throw new Error('Finish recording or exporting first.');
    const s = SDAW.store, track = s.track(id), group = track?.recordTake?.group;
    if (!group || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) throw new Error('Choose a take and valid bars.');
    const clips = track.clips.filter(c => c.start < end && c.start + c.len > start);
    if (!clips.length || start < track.recordTake.start || end > track.recordTake.end) throw new Error('The selected bars are outside this recording range.');
    let covered = start;
    for (const c of clips.slice().sort((a,b)=>a.start-b.start)) { if (c.start > covered) break; covered = Math.max(covered,c.start+c.len); }
    if (covered < end) throw new Error('This take ended before the last selected bar. Choose a shorter range.');
    const parts = clips.map(c => { const at = Math.max(start, c.start), until = Math.min(end, c.start + c.len);
      const part = Object.assign(copy(c), { id: SDAW.uid('clp'), start: at, len: until - at,
        offsetTicks: (c.offsetTicks || 0) + at - c.start });
      if (at > c.start) delete part.fadeIn;
      if (until < c.start + c.len) delete part.fadeOut;
      if (part.fadeIn) part.fadeIn = Math.min(part.fadeIn, part.len);
      if (part.fadeOut) part.fadeOut = Math.min(part.fadeOut, part.len);
      return part;
    });
    let target = s.song.tracks.find(t => t.compGroup === group);
    SDAW.app.pause();
    s.mutate('Use take fragment in comp', () => {
      if (!target) {
        target = Object.assign(copy(track), { id: SDAW.uid('trk'), name: 'Comp · ' + track.name.replace(/ · Take \d+$/, ''),
          clips: track.clips.map(c => Object.assign(copy(c), { id: SDAW.uid('clp') })), compGroup: group, mute: false, solo: false, recAudio: false });
        delete target.recordTake; s.song.tracks.push(target);
      }
      if (track.midiExpr && SDAW.midiExpression) { target.midiExpr=target.midiExpr||{}; for(const kind of ['bend','mod','sustain']){const source=track.midiExpr[kind]||[],old=target.midiExpr[kind]||[],value=SDAW.midiExpression.value;target.midiExpr[kind]=[...old.filter(p=>p.t<start||p.t>end),{t:start,v:value(source,start,kind==='sustain')},...source.filter(p=>p.t>start&&p.t<end),{t:end,v:value(old,end,kind==='sustain')}].sort((a,b)=>a.t-b.t);}}
      s.carve(target, start, end - start); target.clips.push(...parts); target.clips.sort((a,b) => a.start-b.start);
      s.song.tracks.forEach(t => { if (t.recordTake?.group === group || t.compGroup === group) t.mute = t.id !== target.id; });
    });
    s.selectClip(target.id, parts[0].id); s.setCursor(start); SDAW.app.cueSong(start);
    return target;
  };
  T.open = function () {
    if (SDAW.liveRecording.busy() || SDAW.store.rendering) return SDAW.toast('Finish recording or exporting first.');
    const groups = T.groups();
    if (!groups.length) return SDAW.toast('Record one or more takes with Live Recording first.');
    let group = groups[groups.length - 1], chosen;
    const body = el('div');
    const close = () => back.remove();
    const back = el('div', { class: 'modal-back', onmousedown: e => { if (e.target === back) close(); } }, [
      el('div', { class: 'modal live-recording-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Takes and Comp' }, [
        el('button', { class: 'close', onclick: close, 'aria-label': 'Close Takes and Comp' }, '×'), el('h2', {}, 'Takes & Comp'), body
      ])
    ]);
    function action(fn) { try { fn(); render(); } catch (e) { SDAW.toast(e.message); } }
    function render() {
      const tracks = SDAW.store.song.tracks.filter(t => t.recordTake?.group === group);
      chosen = tracks.find(t => t.id === chosen)?.id || tracks[tracks.length - 1]?.id;
      const selected = tracks.find(t => t.id === chosen); if (!selected) { close(); return; }
      body.replaceChildren();
      const select = el('select', { 'aria-label': 'Recording session', onchange: e => { group = e.target.value; chosen = null; render(); } },
        groups.map((id, i) => el('option', { value: id, selected: id === group ? true : null }, 'Recording session ' + (i + 1))));
      body.appendChild(select);
      body.appendChild(el('p', { class: 'live-recording-note' }, 'Choose a take to hear it in the song. Build a Comp track from your best bars. Every original take is kept and edits can be undone.'));
      tracks.forEach(t => body.appendChild(el('div', { class: 'take-choice' }, [
        el('button', { class: 'btn' + (!t.mute ? ' primary' : ''), 'aria-pressed': String(!t.mute), onclick: () => action(() => { chosen = t.id; T.choose(t.id); SDAW.app.cueSong(t.recordTake.start); }) }, (t.mute ? '○ ' : '● ') + t.name),
        el('button', { class: 'btn', onclick: () => action(() => { chosen = t.id; T.choose(t.id); SDAW.app.cueSong(t.recordTake.start); SDAW.app.togglePlay(); }) }, '▶ Listen')
      ])));
      const choose = el('select', { 'aria-label': 'Source take for comp', onchange: e => { chosen = e.target.value; render(); } }, tracks.map(t => el('option', { value:t.id, selected:t.id===chosen ? true:null },t.name)));
      const bar = SDAW.barTicks(), first = Math.floor(selected.recordTake.start / bar) + 1, last = Math.ceil(selected.recordTake.end / bar);
      const a = el('input', { type:'number',min:first,max:last,step:1,value:first,'aria-label':'Comp first bar' });
      const b = el('input', { type:'number',min:first,max:last,step:1,value:last,'aria-label':'Comp last bar' });
      body.appendChild(el('h3', {}, 'Combine the best bars'));
      body.appendChild(el('label', { class:'live-recording-row' },[el('span',{},'Source take'),choose]));
      body.appendChild(el('label', { class:'live-recording-row' },[el('span',{},'First bar'),a]));
      body.appendChild(el('label', { class:'live-recording-row' },[el('span',{},'Last bar · included'),b]));
      body.appendChild(el('button', { class:'btn primary live-recording-start',onclick:()=>action(()=>{ const range=SDAW.liveRecording.rangeTicks(+a.value,+b.value,SDAW.store.songTicks());T.comp(chosen,range.start,range.end); }) },'Use these bars in Comp'));
      const comp = SDAW.store.song.tracks.find(t=>t.compGroup===group);
      if(comp) body.appendChild(el('button',{class:'btn',onclick:()=>action(()=>{T.choose(comp.id);SDAW.app.cueSong(first*bar-bar);SDAW.app.togglePlay();})},'▶ Listen to Comp'));
      body.appendChild(el('button',{class:'btn',onclick:()=>SDAW.app.pause()},'❚❚ Pause'));
    }
    back.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
    $('#modalRoot').appendChild(back);render();back.querySelector('.modal').style.setProperty('--live-recording-scale',SDAW.app.scale||1);back.querySelector('.close').focus();
  };
})(window.SDAW);
