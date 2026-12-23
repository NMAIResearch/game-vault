(function () {
  'use strict';
  const D = window.ThinkAgainData, C = window.ThinkAgain, R = window.ThinkAgainRender;
  const $ = id => document.getElementById(id);
  let storage = null;
  try { storage = window.localStorage; } catch { /* Preferences are optional. */ }
  const prefs = C.readPrefs(storage);
  // Until the player chooses a language, it follows the vault page they came from, or else the one guessed before, or else the browser.
  function firstLanguage(guessed) {
    try {
      const from = new URL(document.referrer), vault = new URL('../../', location.href);
      if (from.origin === vault.origin && from.pathname.startsWith(vault.pathname)) {
        const page = from.pathname.slice(vault.pathname.length);
        if (/^hu\/((index|rate)\.html)?$/.test(page)) return 'hu';
        if (/^((index|rate)\.html)?$/.test(page)) return 'en';
      }
    } catch { /* No page before this one. */ }
    return guessed || (/^hu\b/i.test(navigator.language || '') ? 'hu' : 'en');
  }
  let languageChosen = prefs.languageChosen;
  let lang = languageChosen ? prefs.language : firstLanguage(prefs.language), saveOK = prefs.ok, progressOK = true, index = 0, screen = 'title';
  const games = D.levels.map(C.initial), hintCounts = D.levels.map(() => 0), demos = D.levels.map(() => 0);
  const PROGRESS = 'think-again:progress:v2', solved = new Set();
  let owed = new Set(); // scenes that could not be saved: they go with the next one
  let known = {}; // each scene as this page last read or wrote it: a scene that differs was changed in another tab
  let resuming = false;
  function stored() {
    const raw = storage?.getItem(PROGRESS) ?? null;
    let saved = null;
    try { saved = JSON.parse(raw); } catch { /* It is put aside below. */ }
    if (saved?.version===2 && saved.levels && typeof saved.levels==='object' && !Array.isArray(saved.levels)) return saved;
    // A record that cannot be read is put aside under a free name. Where that fails, the error stops the writing, and it stays.
    if (raw !== null) {
      let key = PROGRESS+':unread';
      for (let n=2; ![null,raw].includes(storage.getItem(key)); n++) key = PROGRESS+':unread'+n;
      storage.setItem(key,raw);
    }
    return { levels:{} };
  }
  // Takes over what another tab has saved since; returns the scenes that changed.
  function catchUp(saved) {
    const changed = [];
    D.levels.forEach((l,i) => {
      const theirs = saved.levels[l.id], text = JSON.stringify(theirs);
      if (!theirs || text === known[l.id] || owed.has(i) && C.success(l,games[i])) return;
      known[l.id] = text; games[i] = C.restore(l,theirs); demos[i] = 0; owed.delete(i); changed.push(i);
      if (C.success(l,games[i])) solved.add(i); else solved.delete(i);
    });
    return changed;
  }
  try {
    const saved = stored(), at = D.levels.findIndex(l => l.id === saved.last);
    catchUp(saved);
    if (at >= 0) { index = at; resuming = true; }
  } catch { progressOK=false; }
  const t = key => D.ui[key][lang], theme = window.ThinkAgainTheme;
  const level = () => D.levels[index];
  const state = () => games[index];
  const music = new window.ThinkAgainMusic.Player($('music-player'), D.tracks, refreshMusic);
  $('music-player').volume = prefs.volume;
  $('volume').value = String(prefs.volume);
  let drag = null, suppressClick = false;
  let zoom=1;
  // Writes the scenes named, and leaves every other one as the browser holds it.
  function persist(scenes = [index]) {
    scenes = [...new Set([...scenes,...owed])];
    try {
      const { levels } = stored();
      try { catchUp({ levels:Object.fromEntries(Object.entries(levels).filter(([id]) => !scenes.some(i => D.levels[i].id === id))) }); } catch { /* The page's own state stands. */ }
      D.levels.forEach((l,i) => { if (scenes.includes(i) || !levels[l.id] && known[l.id]) levels[l.id] = games[i]; });
      storage.setItem(PROGRESS,JSON.stringify({version:2,last:level().id,levels}));
      for (const i of scenes) known[D.levels[i].id] = JSON.stringify(games[i]); // only what was really written is known
      progressOK=true; owed.clear();
    } catch { progressOK=false; owed = new Set(scenes); }
    $('storage-status').textContent=t(saveOK && progressOK?'saved':'storageMissing');
  }
  // Writes what was chosen here, and leaves every other choice as the browser holds it: another tab may have changed it since.
  const unsaved = new Set();
  function save(what) {
    unsaved.add(what);
    const now = C.readPrefs(storage), mine = { language:lang, languageChosen, music:prefs.music, volume:Number($('volume').value), theme:theme?.choice() };
    const next = now.ok ? { language:now.languageChosen ? now.language : lang, languageChosen:now.languageChosen, music:now.music, volume:now.volume, theme:theme?.kept() } : mine;
    for (const key of unsaved) next[key] = mine[key];
    if (unsaved.has('language')) next.languageChosen = true;
    saveOK = C.writePrefs(storage, next);
    if (saveOK) unsaved.clear();
    $('storage-status').textContent = t(saveOK && progressOK ? 'saved' : 'storageMissing');
  }
  // Another tab has chosen something: it holds here too. Music neither starts nor stops by it.
  function follow() {
    const now = C.readPrefs(storage);
    if (!now.ok) return;
    if (!unsaved.has('language') && now.languageChosen) { lang = now.language; languageChosen = true; }
    if (!unsaved.has('music')) prefs.music = now.music;
    if (!unsaved.has('volume')) { $('volume').value = String(now.volume); $('music-player').volume = now.volume; }
    if (!unsaved.has('theme')) theme?.set(theme.kept());
    repaint();
  }
  function refreshMusic() {
    $('music-label').textContent = t(music.wanted ? 'musicPause' : 'musicPlay');
    $('music-toggle').setAttribute('aria-pressed',String(music.wanted));
    $('music-title').textContent = music.wanted ? D.tracks[music.index].title : '';
    $('music-status').textContent = music.missing ? t('musicMissing') : !music.wanted && prefs.music ? t('remembered') : '';
  }
  function labels() {
    document.documentElement.lang = lang === 'en' ? 'en-GB' : 'hu';
    document.title = t('title') + ' | Game Vault';
    document.querySelector('meta[name="description"]').content = t('subtitle');
    document.querySelectorAll('[data-text]').forEach(n => { n.textContent = t(n.dataset.text); });
    $('vault-link').setAttribute('href', lang === 'hu' ? '../../hu/' : '../../');
    for (const code of ['en','hu']) $('lang-'+code).setAttribute('aria-pressed',String(code === lang));
    $('fiction').textContent = D.fiction[lang];
    $('help-fiction').textContent = D.fiction[lang];
    $('level-nav').setAttribute('aria-label',t('levels'));
    $('object-controls').setAttribute('aria-label',t('controls'));
    for (const key of ['up','down','left','right']) $(key).setAttribute('aria-label',t(key));
    $('storage-status').textContent = t(saveOK && progressOK ? 'saved' : 'storageMissing');
    $('context-controls').setAttribute('aria-label',t('sceneActions'));
    $('theme').hidden = !theme;
    $('theme').title = t(theme?.current() === 'night' ? 'toDay' : 'toNight');
    $('theme').setAttribute('aria-label',$('theme').title);
    refreshMusic();
  }
  function renderNav() {
    const at = document.activeElement?.dataset?.level;
    $('level-list').replaceChildren(...D.levels.map((l,i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.dataset.level = String(i);
      b.setAttribute('aria-label',String(i+1)+'. '+l.title[lang]+(solved.has(i)?', '+t('solved'):''));
      b.classList.toggle('solved',solved.has(i));
      if (i === index) b.setAttribute('aria-current','page');
      const number = document.createElement('span'); number.textContent = String(i+1).padStart(2,'0');
      const title = document.createElement('span'); title.className = 'nav-title'; title.textContent = l.title[lang];
      b.append(number,title); li.append(b); return li;
    }));
    if (at) $('level-list').querySelector('[data-level="'+at+'"]')?.focus({preventScroll:true});
  }
  // The same picture in other colours or words: what has already moved does not move again.
  function repaint() { render(); $('scene').classList.add('settled'); }
  function render() {
    labels();
    document.body.dataset.screen=screen;
    $('title-screen').hidden = screen !== 'title';
    $('play-screen').hidden = screen !== 'play';
    $('end-screen').hidden = screen !== 'end';
    const l = level(), s = state(), done = C.success(l,s);
    if (drag?.moved && !done) drag.solved = false;
    const preview = Boolean(drag?.moved && !drag.solved), complete = !preview && done; // a piece in the hand solves nothing, but what was solved before stays solved
    if (!drag) { if (complete) solved.add(index); else solved.delete(index); }
    renderNav();
    if (resuming) $('start').textContent = t('resume').replace('{n}',index+1);
    $('page-number').textContent = t('chapter')+' '+l.chapter+' · '+String(index+1).padStart(2,'0')+' / '+String(D.levels.length).padStart(2,'0');
    $('level-number').textContent = String(index+1).padStart(2,'0');
    $('level-title').textContent = l.title[lang];
    $('objective').textContent = l.objective[lang];
    const focused = document.activeElement?.closest?.('[data-object]')?.dataset.object;
    const width=$('scene').getBoundingClientRect().width||800;
    $('scene').classList.remove('settled');
    $('scene').innerHTML = R.scene(l,s,lang,D.ui,{targetSize:Math.max(56,44*800/width),night:theme?.current() === 'night',preview});
    if (focused) $('scene').querySelector('[data-object="'+focused+'"]')?.focus({preventScroll:true});
    $('selection').textContent = s.selected ? t('selected')+': '+s.objects[s.selected].label[lang] : t('nothing');
    if (!preview) $('feedback').textContent = complete ? l.payoff[lang] : typeof s.feedback==='object' ? s.feedback[lang] : t(s.feedback);
    const focusControl=document.activeElement?.dataset?.control;
    $('context-controls').replaceChildren(...(l.controls||[]).map(control=>{
      const b=document.createElement('button');b.type='button';b.dataset.control=control.id;b.textContent=control.label[lang];return b;
    }));
    if(focusControl)$('context-controls').querySelector('[data-control="'+focusControl+'"]')?.focus({preventScroll:true});
    $('context-controls').hidden=!(l.controls||[]).length;
    $('zoom-out').hidden=zoom===1;
    $('zoom-in').hidden=zoom!==1;
    const hints = hintCounts[index];
    $('hint-list').replaceChildren(...l.hints.slice(0,hints).map(h => {
      const li = document.createElement('li'); li.textContent = h[lang]; return li;
    }));
    $('hint').disabled = hints === l.hints.length;
    $('hint-status').textContent = hints === l.hints.length ? t('allHints') : '';
    $('solution').hidden = demos[index] === 0;
    $('solution-steps').replaceChildren(...l.solution.slice(0,demos[index]).map(step => {
      const li = document.createElement('li'); li.textContent = step.text[lang]; return li;
    }));
    $('solution-next').hidden = demos[index] >= l.solution.length;
    if (!preview) $('success').hidden = !complete; // while a piece is in the hand, the page around the picture keeps still
    $('payoff').textContent = l.payoff[lang];
    $('next').textContent = t(index === D.levels.length-1 ? 'finish' : 'next');
  }
  function focusMain() { $('main').focus({preventScroll:true}); }
  function open(i) {
    if (drag) { games[index] = drag.state; drag = null; }
    try { catchUp(stored()); } catch { /* The page's own state stands. */ }
    index = i; screen = 'play'; zoom=1; resuming = true; $('paper-scroll').classList.remove('zoomed');
    $('level-picker').open=false;
    render(); focusMain(); persist([]);
  }
  function next() {
    if (index < D.levels.length-1) open(index+1);
    else { screen = 'end'; render(); focusMain(); }
  }
  function act(action, final = true) { games[index] = C.apply(level(),state(),action,final); if(action.type==='nudge')games[index].holding=false; render(); if(final)persist(); }
  function point(event) {
    const r = $('scene').getBoundingClientRect();
    return { x:(event.clientX-r.left)*800/r.width, y:(event.clientY-r.top)*480/r.height };
  }
  function place(id, p, target) {
    const o = state().objects[id];
    if (!o) return;
    games[index]=C.apply(level(),state(),{type:o.kind==='resize'?'resize':'move', id, x:p.x, y:p.y,target});
    games[index].holding=false;games[index].selected=null;render();persist();
  }
  function activate(id, p) {
    const s = state(), o = s.objects[id], selected = s.objects[s.selected];
    if (s.holding && selected && ['move','resize','arc'].includes(selected.kind) && id !== s.selected && o?.kind !== 'resize') {
      place(s.selected,p,id); return;
    }
    if (!o) { if (s.holding && selected && ['move','resize','arc'].includes(selected.kind)) place(s.selected,p,id); return; }
    if (['ink','use','fold'].includes(o.kind)) {
      games[index] = { ...s, selected:id };
      act({type:'use',id});
    } else act({type:'select',id});
  }
  function hitObject(e) {
    const id=e.target.closest('[data-object]')?.dataset.object, o=state().objects[id];
    if(o?.kind!=='ink')return id;
    const p=point(e),box=C.bounds(level(),state(),id);
    const contains=b=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;
    if(contains(box))return id;
    const visible=[...level().objects].reverse().find(item=>item.kind!=='ink'&&contains(C.bounds(level(),state(),item.id)));
    return visible?.id||id;
  }
  $('scene').addEventListener('click',e => {
    if (suppressClick) return;
    const id = hitObject(e);
    activate(id,point(e));
  });
  $('scene').addEventListener('pointerdown',e => {
    if (e.button !== 0 || drag) return;
    const id = hitObject(e);
    if (!id) return;
    drag = { id, pointerId:e.pointerId, start:point(e), state:state(), moved:false, solved:C.success(level(),state()) };
  });
  function dragAction(e) {
    const p = point(e), o = drag.state.objects[drag.id], b = C.bounds(level(),drag.state,drag.id);
    const dx = p.x-drag.start.x, dy = p.y-drag.start.y;
    if (o.kind === 'fold') return {type:'fold',id:o.id,direction:dx > 0 ? 1 : -1,dx,dy};
    if (o.kind === 'resize') return {type:'resize',id:o.id,x:b.x+b.w/2+dx,y:b.y+b.h/2+dy};
    if (o.kind === 'arc') return {type:'move',id:o.id,x:p.x,y:p.y};
    return {type:'move',id:o.id,x:b.x+b.w/2+dx,y:b.y+b.h/2+dy};
  }
  $('scene').addEventListener('pointermove',e => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const p = point(e);
    if (Math.hypot(p.x-drag.start.x,p.y-drag.start.y) > 6) drag.moved = true;
    if (drag.moved && !drag.captured) { $('scene').setPointerCapture(e.pointerId); drag.captured = true; }
    if (!drag.moved || ['ink','fold','use'].includes(drag.state.objects[drag.id].kind)) return;
    games[index] = C.apply(level(),drag.state,dragAction(e),false);
    games[index].selected = drag.id; render();
  });
  $('scene').addEventListener('pointerup',e => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const { state:from, moved } = drag, action = moved && dragAction(e);
    drag = null;
    const changed = look(false), theirs = changed.includes(index); // another tab has changed this scene meanwhile: its state stands
    if (moved && !theirs) {
      games[index] = C.apply(level(),from,action);
      games[index].selected = null;games[index].holding=false;
    }
    if (moved || theirs) { suppressClick = true; setTimeout(() => { suppressClick = false; },0); render(); }
    else if (changed.length) renderNav(); // the picture stays as it is, so that the press still finds its piece
    if (moved && !theirs) persist();
  });
  function cancelDrag(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    games[index] = drag.state; drag = null; render(); look();
  }
  // While a piece is in the hand, no button and no key does anything else to the scene. Choosing another scene lets go of it.
  window.addEventListener('click',e => { if (drag?.moved && e.target.closest('.workspace')) { e.preventDefault(); e.stopPropagation(); } },true);
  $('scene').addEventListener('pointercancel',cancelDrag);
  $('scene').addEventListener('lostpointercapture',cancelDrag);
  $('scene').addEventListener('pointerleave',e => { if (drag && !drag.captured) cancelDrag(e); });
  const arrows = { ArrowUp:[0,-24], ArrowDown:[0,24], ArrowLeft:[-24,0], ArrowRight:[24,0] };
  $('scene').addEventListener('keydown',e => {
    if (e.ctrlKey || e.metaKey || e.altKey || drag) return;
    const id = e.target.closest('[data-object]')?.dataset.object;
    if (!id) return;
    if (arrows[e.key]) {
      e.preventDefault();
      const [dx,dy] = arrows[e.key];
      games[index] = { ...state(), selected:id };
      act({type:'nudge',id,dx,dy});
    } else if (['Enter',' '].includes(e.key)) {
      e.preventDefault(); activate(id,C.centre(C.bounds(level(),state(),id)));
    } else if (e.key === 'Escape') { e.preventDefault(); act({type:'release'}); }
  });
  for (const [key,dx,dy] of [['up',0,-24],['down',0,24],['left',-24,0],['right',24,0]]) {
    $(key).addEventListener('click',() => { if (state().selected) act({type:'nudge',id:state().selected,dx,dy}); });
  }
  $('use').addEventListener('click',() => { if (state().selected) act({type:'use',id:state().selected}); });
  $('release').addEventListener('click',() => act({type:'release'}));
  $('context-controls').addEventListener('click',e=>{
    const control=level().controls?.find(c=>c.id===e.target.closest('[data-control]')?.dataset.control);
    if(control)act(control.action);
  });
  $('zoom-in').addEventListener('click',()=>{zoom=2;$('paper-scroll').classList.add('zoomed');render();});
  $('zoom-out').addEventListener('click',()=>{zoom=1;$('paper-scroll').classList.remove('zoomed');render();});
  $('start').addEventListener('click',() => open(index));
  $('level-list').addEventListener('click',e => {
    const b = e.target.closest('[data-level]'); if (b) open(Number(b.dataset.level));
  });
  $('home').addEventListener('click',() => { screen='title'; render(); focusMain(); });
  $('next').addEventListener('click',next);
  $('skip').addEventListener('click',next);
  $('hint').addEventListener('click',() => { hintCounts[index] = Math.min(3,hintCounts[index]+1); render(); });
  function showStep() {
    const at = demos[index], step = level().solution[at];
    if (!step) return;
    games[index] = C.apply(level(),state(),step.action);
    games[index].selected = step.action.id;
    demos[index]++; render(); persist();
  }
  $('reveal').addEventListener('click',() => { games[index]=C.initial(level()); demos[index]=0; showStep(); });
  $('solution-next').addEventListener('click',showStep);
  $('restart').addEventListener('click',() => { games[index]=C.initial(level()); hintCounts[index]=0; demos[index]=0; render(); persist(); });
  $('replay').addEventListener('click',() => {
    D.levels.forEach((l,i) => { games[i]=C.initial(l); hintCounts[i]=0; demos[i]=0; }); solved.clear(); persist(D.levels.map((l,i) => i)); open(0);
  });
  $('browse').addEventListener('click',() => open(0));
  for (const code of ['en','hu']) $('lang-'+code).addEventListener('click',() => {
    if (drag) { games[index]=drag.state; drag=null; }
    lang=code; languageChosen=true; repaint(); save('language');
  });
  $('theme').addEventListener('click',() => { theme.toggle(); repaint(); save('theme'); });
  theme?.follow(repaint);
  $('help-open').addEventListener('click',() => $('help').showModal());
  $('help-close').addEventListener('click',() => { $('help').close(); $('help-open').focus(); });
  $('music-toggle').addEventListener('click',() => {
    if (music.wanted) { prefs.music=false; music.pause(); }
    else { prefs.music=true; music.start(); }
    save('music');
  });
  $('volume').addEventListener('input',() => { $('music-player').volume=Number($('volume').value); save('volume'); });
  // The list of scenes lies over the page, so Escape or a press beside it closes it.
  // That key or press does nothing else: it is taken before the page underneath can hear it.
  const closePicker = () => { $('level-picker').open=false; $('level-picker').querySelector('summary').focus({preventScroll:true}); };
  window.addEventListener('keydown',e => {
    if (e.key !== 'Escape' || !$('level-picker').open) return;
    e.preventDefault(); e.stopPropagation(); closePicker();
  },true);
  let closing = false;
  window.addEventListener('pointerdown',e => {
    if (closing && !e.isPrimary) { e.preventDefault(); e.stopPropagation(); return; } // a second finger belongs to the same press
    closing = $('level-picker').open && !$('level-picker').contains(e.target);
    if (closing) { e.preventDefault(); e.stopPropagation(); closePicker(); }
  },true);
  window.addEventListener('pointercancel',() => { closing = false; },true);
  for (const type of ['pointerup','mousedown','click']) window.addEventListener(type,e => {
    if (!closing || type === 'click' && e.detail === 0) return;
    e.preventDefault(); e.stopPropagation();
    if (type === 'click') closing = false;
  },true);
  // Another tab has played on: its scenes are shown here too, unless a piece is in the hand.
  function look(draw = true) {
    if (drag) return [];
    try { const changed = catchUp(stored()); if (draw && changed.length) render(); return changed; } catch { return []; /* The page's own state stands. */ }
  }
  window.addEventListener('storage',e => { if (e.key === PROGRESS) look(); else if (e.key === 'think-again:preferences:v1' && e.newValue) follow(); });
  document.addEventListener('visibilitychange',() => { if (!document.hidden) look(); });
  window.addEventListener('resize',()=>{if(!drag)render();});
  render();
})();
