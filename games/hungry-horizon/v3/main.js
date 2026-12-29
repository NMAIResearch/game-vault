import {
  MAPS, TIERS, TYPES, LOOKS, generateMap, World, Stopwatch, Store, BestTimes, newUnlocks, formatTime,
  tierLabels, tierProgress, EraseConfirmation, SaveThrottle, PERKS, RUSH_SECONDS,
} from './logic.js';

import { landAt } from './places.js';
import { HOME_TOWN, isNewTown, rollTown } from './town.js';
import { changes, placeInfo } from './maps.js';
import { CURIOS } from './curios.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);

if (params.has('selftest')) {
  const { runChecks } = await import('./checks.js');
  const results = runChecks();
  const el = $('selftest');
  el.hidden = false;
  const failed = results.filter(r => !r.pass).length;
  el.innerHTML = `<h2>Self-test: ${results.length - failed}/${results.length} passed</h2>` + results.map(r =>
    `<div class="${r.pass ? 'pass' : 'fail'}">${r.pass ? 'PASS' : 'FAIL'} &nbsp; ${r.name}${r.pass ? '' : ` (${r.error})`}</div>`).join('');
  window.__selftest = results;
  $('menu').hidden = true;
} else {
  await boot();
}

async function boot() {
  const { Renderer } = await import('./render.js');
  const { Audio } = await import('./audio.js');
  const { ENDGAME_LEFT, RADAR_LEFT, Pace, STEPS } = await import('./view.js');

  const store = new Store();
  store.bringOld();
  const bests = new BestTimes(store);
  let mode = store.get('mode', 'rush') === 'classic' ? 'classic' : 'rush';
  let perk = store.get('perk', 'drift');
  if (!Object.hasOwn(PERKS, perk)) perk = 'drift';
  const bestKey = (id = map.id, m = mode, p = perk) => m === 'rush' ? `rush.${p}.${id}` : id;
  const savedMapId = store.get('map', null);
  let def = Object.hasOwn(MAPS, params.get('map'))
    ? MAPS[params.get('map')]
    : (savedMapId && Object.hasOwn(MAPS, savedMapId) ? MAPS[savedMapId] : MAPS.downtown);
  const seedParam = params.get('seed');
  // Each world is a new map on every visit. Its last map is remembered, and its original layout is always one press away.
  let seeds = {};
  const seedOf = id => seeds[id] ??= rollTown();
  const lastKey = id => id === 'downtown' ? 'town' : `place.${id}`, lastOf = id => +store.get(lastKey(id), HOME_TOWN) || HOME_TOWN;
  const nounOf = id => placeInfo(id, HOME_TOWN)?.noun || 'route';
  const calcSeed = d => seedParam !== null && seedParam !== '' && isFinite(+seedParam) ? (Math.floor(+seedParam) >>> 0) : changes(d.id) ? seedOf(d.id) : d.defaultSeed;
  let seed = calcSeed(def);
  // 'fair' is a retired map: a player whose only clear was there has not cleared Downtown.
  const legacyDowntownClear = +store.get('clears', 0) > 0 && [...Object.keys(MAPS), 'fair'].every(id => !store.get(`cleared.${id}`, false));
  if (legacyDowntownClear) store.set('cleared.downtown', true);
  // Calm view: slower turns and zooms, and a softer picture, so that scenery rushing past flickers less (style.css). It starts on
  // for players whose device asks for reduced motion.
  const FRESH = { music: true, sfx: true, calm: Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches), detail: 'auto', sharp: 'auto', shadows: 'auto' };
  const settings = Object.assign({ ...FRESH }, store.get('settings', {}));
  // The version before stored Calm view as off without being asked, so a device's wish counts until it is switched here.
  if (FRESH.calm && !store.get('calmchosen', false)) settings.calm = true;
  let curios = store.get('curios', []);
  if (!Array.isArray(curios)) curios = [];
  // Only looks that this version knows are used. Another name, broken or from a newer version, stays in the save untouched.
  let owned = store.get('looks', ['classic']);
  if (!Array.isArray(owned)) owned = ['classic'];
  let strange = owned.filter(id => typeof id === 'string' && !LOOKS.some(l => l.id === id));
  owned = LOOKS.map(l => l.id).filter(id => id === 'classic' || owned.includes(id));
  let look = store.get('look', 'classic');
  if (!owned.includes(look)) look = 'classic';

  const audio = new Audio();
  audio.setMusic(settings.music); audio.setSfx(settings.sfx);
  // The song: its name beside the Music buttons, and for a few seconds in a corner of the play when it begins.
  let song = null, songBegun = false, songTimer = 0;
  function syncSong() {
    for (const el of document.querySelectorAll('.song-line')) el.textContent = song && settings.music ? `${songBegun ? 'Song' : 'Next song'}: ${song.name}` : '';
    for (const b of document.querySelectorAll('.next-song')) b.disabled = !settings.music;
  }
  audio.onSong = (s, begun) => {
    song = s; songBegun = begun; syncSong();
    const el = $('song-name'); if (!el || !begun || phase !== 'playing') return;
    fromStart(el, () => { el.textContent = s.name; });
    clearTimeout(songTimer); songTimer = setTimeout(() => { el.hidden = true; }, 5000);
  };
  for (const b of document.querySelectorAll('.next-song')) b.addEventListener('click', () => { const silent = !audio.music; audio.unlock(); if (!silent) audio.nextSong?.(); audio.click(); });

  const canvas = $('view');
  const touchPad = $('touch-pad');
  const touchKnob = $('touch-knob');
  // Without 3D graphics there is no game; say so instead of leaving an empty page.
  let renderer, lost = false;
  const trouble = text => { $('trouble').textContent = text; $('trouble').hidden = !text; };
  const phone = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  try { renderer = new Renderer(canvas, { phone }); } catch {
    $('menu').hidden = true;
    trouble('This game needs 3D graphics (WebGL), and this browser does not offer them. Please try another browser or device.'); return;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; pause(); trouble('The graphics have stopped. Your progress is saved. If the picture does not come back, please reload the page.'); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; trouble(''); pace?.anew(); });
  // Calm view's sheet over the picture. The styles go by this class and not by the pointer, which a tablet can change in mid-visit.
  if (phone) { const dim = document.createElement('div'); dim.id = 'dim'; canvas.after?.(dim); document.body.classList.toggle('phone', true); }
  const forcedPR = params.has('pr') ? +params.get('pr') : null;
  if (forcedPR) renderer.setPixelRatio(forcedPR);

  let touchMode = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  renderer.touchBias = touchMode ? 0.16 : 0;

  let phase = 'menu';
  const watch = new Stopwatch();
  let run = null;
  let hasSavedRun = false;
  const saveThrottle = new SaveThrottle(phone ? 3000 : 1000); // leaving, pausing or closing always saves at once
  const eraseDialog = $('erase-dialog');
  const eraseConfirmation = new EraseConfirmation(resetAllProgress);

  function buildMapSig(m) {
    let sig = 0;
    for (const o of m.objects) sig = (Math.imul(sig, 31) + Math.round(o.x * 100) * 7 + Math.round(o.z * 100) + o.type) | 0;
    return sig;
  }

  let map = generateMap(seed, def);
  let mapSig = buildMapSig(map);
  let world = new World(map);

  const initialSaved = store.get('run', null);
  if (initialSaved && Object.hasOwn(MAPS, initialSaved.map)
      && (!params.has('map') || params.get('map') === initialSaved.map)
      && (!params.has('seed') || seed === initialSaved.seed)) {
    def = MAPS[initialSaved.map];
    seed = typeof initialSaved.seed === 'number' && isFinite(initialSaved.seed) ? (initialSaved.seed >>> 0) : calcSeed(def);
    map = generateMap(seed, def);
    mapSig = buildMapSig(map);
    const candidate = new World(map);
    if (candidate.restore(initialSaved)) {
      seeds[map.id] = seed;
      world = candidate;
      mode = world.round ? 'rush' : 'classic';
      if (world.round) perk = world.round.perk;
      const el = typeof initialSaved.elapsed === 'number' && isFinite(initialSaved.elapsed) && initialSaved.elapsed >= 0 ? initialSaved.elapsed : world.t;
      watch.reset();
      watch.acc = el * 1000;
      run = {
        map: map.id,
        maxTier: world.stats.maxTier,
        people: world.stats.people,
        cleared: false,
        beatPrevious: false,
        time: 0,
        eats: typeof initialSaved.eats === 'number' ? initialSaved.eats : initialSaved.eaten.length,
        unlocked: Array.isArray(initialSaved.unlocked) ? initialSaved.unlocked.slice() : [],
        clears: +store.get('clears', 0) || 0,
        abyssAt: typeof initialSaved.abyssAt === 'number' ? initialSaved.abyssAt : 0,
      };
      hasSavedRun = true;
    } else {
      store.del('run');
    }
  }

  renderer.setWorld(world);
  renderer.rv = world.hole.r;
  renderer.dist = renderer.viewDistance(world.hole.r);
  renderer.setLook(look);
  renderer.setCalm(settings.calm);
  document.body.classList.toggle('calm', settings.calm);

  let t = 0, last = performance.now();
  // The picture steps down to suit the device. On a computer: resolution first, then shadow detail, then painted shadows. On a phone
  // the sharpness goes last (pace.js).
  const RUNGS = phone ? STEPS : [[2, 2], [2, 1.5], [1, 1.25], [1, 1], [0, 1], [0, 0.8], [0, 0.65]];
  const slow = (navigator?.hardwareConcurrency || 8) <= 4 || (navigator?.deviceMemory || 8) <= 3;
  // A phone finds its step in the menu, before play, and keeps it for the next visit (pace.js), under a name of its own: the steps
  // of the versions before meant other pictures.
  const allAuto = () => ['detail', 'sharp', 'shadows'].every(k => (settings[k] || 'auto') === 'auto');
  const pace = phone ? new Pace({ read: () => store.get('sharpstep', null), write: n => { if (allAuto()) store.set('sharpstep', n); }, slow }) : null;
  let rung = pace ? pace.step : touchMode ? (slow ? 3 : 1) : 0, highest = 0;
  function setRung(i) {
    const [lo, hi] = { full: [0, 1], light: [phone ? 6 : 4, 6] }[settings.detail] || [0, 6];
    rung = Math.max(lo, Math.min(hi, i));
    if (changes(map.id)) {
      const [detail, points, lean] = picture(); renderer.free = settings.shadows !== 'auto'; renderer.setPlain?.(lean, lean && settings.shadows !== 'on');
      renderer.setDetail(detail); if (!forcedPR) renderer.setPixelRatio(points);
    }
    tellGraphics();
  }
  // What is drawn: the step, and over it what the player has chosen.
  function picture() {
    let [detail, points, lean = 0] = RUNGS[rung];
    if (settings.shadows === 'on') detail = Math.max(1, detail); else if (settings.shadows === 'off') detail = 0;
    if (phone && settings.sharp === 'sharp') points = 3; else if (phone && settings.sharp === 'smooth') points = 1;
    return [detail, points, lean];
  }
  // The buttons say what Auto has chosen, and a line below them says why.
  function tellGraphics() {
    const [detail, points] = RUNGS[rung], share = points / Math.min(2, window.devicePixelRatio || 1);
    const auto = { sharp: share > 0.95 ? 'high' : share > 0.7 ? 'medium' : 'low', shadows: detail ? 'on' : 'off', detail: rung < 2 ? 'full' : rung < 4 ? 'medium' : 'light' };
    const by = settings.detail === 'auto' ? 'Auto' : 'By Detail'; // with Detail on Full or Light nothing follows the device, and no button says so
    const label = (k, name, words) => { const text = `${name}: ${settings[k] && settings[k] !== 'auto' && words[settings[k]] || `${by} (${auto[k]})`}`; for (const b of document.querySelectorAll(k === 'detail' ? '.tog[data-set="detail"]' : `.gfx[data-gfx="${k}"]`)) { if (b.textContent !== text) b.textContent = text; b.hidden = k === 'sharp' && !phone; } };
    label('sharp', 'Sharpness', SHARPS); label('shadows', 'Shadows', SHADOWS); label('detail', 'Detail', DETAILS);
    const device = phone ? 'phone' : 'computer', why = settings.detail === 'full' ? (phone ? 'Detail: Full holds the rest at its best. Nothing follows this phone now, so the game may stutter.' : 'Detail: Full holds the rest near its best.')
      : settings.detail === 'light' ? (phone ? 'Detail: Light holds the rest at its simplest. Nothing follows this phone now.' : 'Detail: Light holds the rest near its simplest.')
      : !allAuto() ? `Your choices stay as they are. What stands on Auto follows what this ${device} can hold.`
      : pace && !pace.sure && phase === 'menu' ? `Auto is finding out what this ${device} can hold.`
      : rung < 2 ? `Auto shows the full picture, because this ${device} keeps up.`
      : !phone ? 'Auto shows a lighter picture, so that the game runs evenly.'
      : rung === 2 ? 'Auto leaves out small shadows, so that the game runs evenly.'
      : rung === 3 ? 'Auto leaves out real shadows, so that the game runs evenly.'
      : rung < 6 ? 'Auto leaves out real shadows and some sharpness, so that the game runs evenly.'
      : 'Auto shows the lightest picture. If the game still stutters, choose Sharpness: Smooth.';
    for (const el of document.querySelectorAll('.gfx-why')) if (el.textContent !== why) el.textContent = why;
  }
  const DETAILS = { full: 'Full', light: 'Light' }, SHARPS = { sharp: 'Sharp', smooth: 'Smooth' }, SHADOWS = { on: 'On', off: 'Off' }; // beside Auto
  setRung(rung);
  let fps = 60, fCount = 0, fTime = 0, perfWindow = [], prHold = 0;

  let viewW = window.innerWidth, viewH = window.innerHeight; // asking the window in play makes a phone lay the page out
  function resize() { viewW = window.innerWidth; viewH = window.innerHeight; renderer.resize(viewW, viewH); }
  window.addEventListener('resize', resize); resize();

  function saveRunState(force = true) {
    if (!run || world.left <= 0 || phase === 'cleared' || (world.round && world.round.status !== 'playing')) return;
    if (!saveThrottle.due(performance.now(), force)) return;
    const snap = world.snapshot({
      elapsed: +watch.elapsed.toFixed(2),
      eats: run.eats,
      abyssAt: +run.abyssAt.toFixed(2),
      unlocked: run.unlocked.slice(),
    });
    store.set('run', snap);
    store.set('map', map.id);
    hasSavedRun = true;
  }

  const quietly = fn => window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 0);

  // ---------------------------------------------------------------- input
  const keys = new Set();
  const ptr = { x: 0, y: 0, ox: 0, oy: 0, active: false, type: touchMode ? 'touch' : 'mouse', id: null };
  const KEYMAP = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

  function syncTouchUi() {
    renderer.touchBias = touchMode ? 0.16 : 0;
    if (touchPad) touchPad.hidden = !(touchMode && (phase === 'playing' || phase === 'paused'));
  }

  let knobAt = '';
  function setKnob(nx, ny) {
    if (!touchKnob) return;
    const maxK = 28;
    const to = `translate(${(nx * maxK).toFixed(1)}px, ${(ny * maxK).toFixed(1)}px)`; if (to !== knobAt) touchKnob.style.transform = knobAt = to;
  }

  function startTouchAt(x, y, id = null) {
    audio.unlock();
    touchMode = true;
    syncTouchUi();
    ptr.type = 'touch';
    ptr.id = id;
    ptr.x = x;
    ptr.y = y;
    ptr.ox = x;
    ptr.oy = y;
    if (touchPad && !touchPad.hidden) {
      const ring = touchPad.querySelector('.touch-ring') || touchPad;
      const r = ring.getBoundingClientRect();
      if (r.width > 0) {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r.width * 0.75 && d >= 6) { ptr.ox = cx; ptr.oy = cy; }
      }
    }
    ptr.active = true;
  }

  function moveTouchAt(x, y) {
    touchMode = true;
    syncTouchUi();
    ptr.type = 'touch';
    ptr.x = x;
    ptr.y = y;
    if (!ptr.active) { ptr.ox = x; ptr.oy = y; ptr.active = true; }
    const maxR = Math.max(42, Math.min(viewW, viewH) * 0.13);
    const dx = ptr.x - ptr.ox, dy = ptr.y - ptr.oy, d = Math.hypot(dx, dy);
    if (d > maxR) {
      ptr.ox = ptr.x - dx / d * maxR;
      ptr.oy = ptr.y - dy / d * maxR;
    }
  }

  function endTouch() {
    ptr.active = false;
    ptr.id = null;
    setKnob(0, 0);
  }

  window.addEventListener('keydown', e => {
    if (eraseDialog.open) return;
    if (KEYMAP[e.code] && phase === 'playing') { touchMode = false; syncTouchUi(); keys.add(e.code); e.preventDefault(); }
    if (e.code === 'KeyP' || e.code === 'Escape') { if (phase === 'playing') pause(); else if (phase === 'paused') resume(); }
    if ((e.code === 'Enter' || e.code === 'Space') && phase === 'menu' && document.activeElement === document.body) { e.preventDefault(); playFromMenu(); }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); if (ptr.type !== 'mouse') endTouch(); });

  const onPtrDown = e => {
    if (e.pointerType === 'mouse') {
      audio.unlock();
      touchMode = false; syncTouchUi();
      ptr.type = 'mouse'; ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true;
    } else {
      startTouchAt(e.clientX, e.clientY, e.pointerId);
    }
  };
  const onPtrMove = e => {
    if (e.pointerType === 'mouse') {
      if (touchMode && ptr.active && ptr.type !== 'mouse') return;
      touchMode = false; syncTouchUi();
      ptr.type = 'mouse'; ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true;
    } else if (ptr.active && (ptr.id === null || ptr.id === e.pointerId)) {
      moveTouchAt(e.clientX, e.clientY);
    }
  };
  const onPtrUp = e => {
    if (e.pointerType !== 'mouse' && (ptr.id === null || ptr.id === e.pointerId)) endTouch();
  };

  for (const surf of [canvas, touchPad]) {
    if (!surf) continue;
    surf.addEventListener('pointerdown', onPtrDown);
    surf.addEventListener('pointermove', onPtrMove);
    surf.addEventListener('pointerup', onPtrUp);
    surf.addEventListener('pointercancel', onPtrUp);
    if (window.PointerEvent) continue;
    surf.addEventListener('touchstart', e => {
      if (e.changedTouches && e.changedTouches.length) {
        const tc = e.changedTouches[0];
        startTouchAt(tc.clientX, tc.clientY, tc.identifier);
      }
    }, { passive: true });
    surf.addEventListener('touchmove', e => {
      if (e.changedTouches && e.changedTouches.length) {
        const tc = e.changedTouches[0];
        moveTouchAt(tc.clientX, tc.clientY);
      }
    }, { passive: true });
    surf.addEventListener('touchend', () => endTouch(), { passive: true });
    surf.addEventListener('touchcancel', () => endTouch(), { passive: true });
  }
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && ptr.active && (ptr.id === null || ptr.id === e.pointerId)) moveTouchAt(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', onPtrUp);
  window.addEventListener('pointercancel', onPtrUp);
  document.addEventListener('pointerleave', () => { if (ptr.type === 'mouse') ptr.active = false; });
  document.documentElement.addEventListener('mouseleave', () => { if (ptr.type === 'mouse') ptr.active = false; });

  function steer() {
    let x = 0, z = 0;
    for (const k of keys) { x += KEYMAP[k][0]; z += KEYMAP[k][1]; }
    if (x || z) { setKnob(x, z); return [x, z]; }
    if (!ptr.active) { setKnob(0, 0); return [0, 0]; }
    if (ptr.type !== 'mouse') {
      const dx = ptr.x - ptr.ox, dy = ptr.y - ptr.oy, d = Math.hypot(dx, dy);
      const dead = 5;
      if (d < dead) { setKnob(0, 0); return [0, 0]; }
      const full = Math.max(30, Math.min(viewW, viewH) * 0.10);
      const mag = Math.min(1, (d - dead) / full);
      const nx = dx / d * mag, nz = dy / d * mag;
      setKnob(nx, nz);
      return [nx, nz];
    }
    const h = renderer.project(world.hole.x, world.hole.z);
    const dx = ptr.x - h.x, dy = ptr.y - h.y, d = Math.hypot(dx, dy);
    const dead = 6;
    if (d < dead) return [0, 0];
    const full = Math.min(viewW, viewH) * 0.11;
    const mag = Math.min(1, (d - dead) / full);
    return [dx / d * mag, dy / d * mag];
  }

  // ---------------------------------------------------------------- settings and menu
  function saveSettings() { store.set('settings', settings); }
  const TOG_TEXT = { music: 'Music', sfx: 'Sounds', calm: 'Calm view', detail: 'Detail' };
  function syncToggles() {
    for (const b of document.querySelectorAll('.tog')) {
      const k = b.dataset.set;
      if (k === 'detail') continue; // tellGraphics
      b.textContent = `${TOG_TEXT[k]}: ${settings[k] ? 'On' : 'Off'}`;
      b.setAttribute('aria-pressed', String(!!settings[k]));
    }
    tellGraphics(); syncSong();
  }
  // The three settings of the picture: Auto, and two more. What Auto had found is kept while the player tries something else, and each
  // new choice starts from there, not from where the last one had to go.
  function nextChoice(k, words) {
    const all = ['auto', ...Object.keys(words)]; settings[k] = all[(all.indexOf(settings[k]) + 1) % all.length]; highest = 0; saveSettings();
    pace?.again?.(store.get('sharpstep', null));
    setRung(settings.detail !== 'auto' ? 0 : pace ? pace.step : k === 'detail' ? (touchMode ? 1 : 0) : rung); syncToggles(); audio.unlock(); audio.click();
  }
  for (const b of document.querySelectorAll('.gfx')) b.addEventListener('click', () => nextChoice(b.dataset.gfx, b.dataset.gfx === 'sharp' ? SHARPS : SHADOWS));
  for (const b of document.querySelectorAll('.tog')) b.addEventListener('click', () => {
    const k = b.dataset.set;
    if (k === 'detail') { nextChoice(k, DETAILS); return; }
    settings[k] = !settings[k]; saveSettings(); syncToggles();
    if (k === 'music') audio.setMusic(settings.music);
    audio.unlock();
    if (k === 'sfx') { audio.setSfx(settings.sfx); audio.click(); }
    if (k === 'calm') { store.set('calmchosen', true); renderer.setCalm(settings.calm); document.body.classList.toggle('calm', settings.calm); }
  });
  syncToggles();

  // The looks: a round picture of each, taken from the game. One not found yet is its outline, and a press says how to earn it.
  const lookPicture = (i, have) => `${i % 5 * 25}% ${(Math.floor(i / 5) + (have ? 0 : 3)) * 20}%`;
  function tellLook(l) {
    const have = owned.includes(l.id), on = l.id === look;
    $('look-how').innerHTML = have ? `<strong>${l.name}</strong> ${on ? 'You are wearing this one.' : 'Press to wear it.'}` : `<strong>Not found yet.</strong> ${l.how}.`;
  }
  function renderLooks() {
    const row = $('looks-row');
    if (!row.children.length) for (const [i, l] of LOOKS.entries()) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.look = l.id;
      b.addEventListener('mouseenter', () => tellLook(l));
      b.addEventListener('mouseleave', () => tellLook(LOOKS.find(x => x.id === look)));
      b.addEventListener('click', () => {
        audio.unlock();
        if (owned.includes(l.id)) { look = l.id; store.set('look', look); renderer.setLook(look); renderLooks(); audio.click(); }
        tellLook(l);
      });
      b.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
        if (step) { e.preventDefault(); row.children[(i + step + LOOKS.length) % LOOKS.length].focus(); }
      });
      row.appendChild(b);
    }
    for (const [i, l] of LOOKS.entries()) {
      const b = row.children[i], have = owned.includes(l.id), on = l.id === look;
      b.className = 'look' + (have ? '' : ' locked') + (on ? ' on' : ''); b.style.setProperty('--picture', lookPicture(i, have));
      b.title = have ? l.name : `Locked: ${l.how}`; b.setAttribute('aria-label', have ? l.name : `Not found yet. ${l.how}`); b.setAttribute('aria-pressed', String(on));
    }
    const count = $('look-count'); if (count) count.textContent = `${LOOKS.filter(l => owned.includes(l.id)).length} of ${LOOKS.length} found`; // a page kept from before has no place for it
    tellLook(LOOKS.find(l => l.id === look));
  }
  const unlockedLooks = () => run.unlocked.map(id => { const i = LOOKS.findIndex(l => l.id === id); return `<div><i class="look" style="--picture: ${lookPicture(i, true)}"></i>New look: ${LOOKS[i].name}</div>`; }).join('');
  function renderBest() {
    const b = bests.get(bestKey(), seed);
    const label = mode === 'rush' ? `Gold rush, ${PERKS[perk].name}` : 'Free roam';
    $('best-line').textContent = b ? `${label}: best ${formatTime(b)}` : `${label}: no best time yet`;
    $('best-small').textContent = world.round ? 'Time left' : (b ? `Best ${formatTime(b)}` : '');
  }
  function canContinue() {
    return hasSavedRun && run && run.map === map.id && world.left > 0
      && (world.round ? world.round.status === 'playing' : world.left < world.total);
  }
  // A round starts, and its clock with it, only when its world is on the screen. A press before that counts once it is; a world
  // that could not be loaded is tried again by the next press or choice.
  let lookMissing = false, onceShown = null;
  function awaitLook() {
    lookMissing = false;
    if (!renderer.idle) return;
    const shown = world;
    renderer.looking.then(here => {
      if (world !== shown) return;
      const start = onceShown; onceShown = null; lookMissing = !here; syncMenuButtons();
      if (here && start) requestAnimationFrame(() => requestAnimationFrame(() => { if (world === shown && phase === 'menu') start(); })); // after its first picture
    });
  }
  function whenShown(start) {
    if (lost) return;
    if (!renderer.idle) { start(); return; }
    onceShown = start;
    if (lookMissing) { renderer.setWorld(world); awaitLook(); syncMenuButtons(); }
  }
  function syncMenuButtons() {
    const waiting = renderer.idle && !lookMissing;
    $('play').textContent = waiting ? 'Loading this world…' : canContinue()
      ? `Continue ${world.round ? 'Gold rush' : 'Free roam'}`
      : `Play ${mode === 'rush' ? 'Gold rush' : 'Free roam'}`;
    $('play').setAttribute('aria-busy', String(waiting));
    $('world-note').textContent = lookMissing ? 'This world could not be loaded. Please try again.' : '';
    const newRunBtn = $('new-run');
    if (newRunBtn) newRunBtn.hidden = !canContinue();
  }
  function renderChoices() {
    for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    $('mode-description').textContent = mode === 'rush'
      ? `Swallow the 3 gold targets before ${formatTime(RUSH_SECONDS)}. Eat smaller things to grow. Filled gold markers fit now.`
      : 'Swallow the whole map at your own pace. No time limit. Your old saves and best times live here.';
    $('menu-loadout').hidden = mode !== 'rush';
    for (const id of ['menu-perks', 'done-perks']) {
      const row = $(id); row.innerHTML = '';
      for (const [key, choice] of Object.entries(PERKS)) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'perk-choice'; b.dataset.perk = key;
        b.setAttribute('aria-pressed', String(key === perk));
        b.innerHTML = `<strong>${choice.name}</strong><small>${choice.description}</small>`;
        b.addEventListener('click', () => { perk = key; store.set('perk', perk); renderChoices(); renderBest(); renderMaps(); });
        row.appendChild(b);
      }
    }
  }
  // The map picked for the next round: its name, sky and whether its curio is already on your shelf.
  function renderTown() {
    const row = $('town-row'), here = CURIOS.filter(c => c.world === def.id), found = here.filter(c => curios.includes(c.id)), noun = nounOf(def.id); row.hidden = !changes(def.id);
    $('curio-count').textContent = here.length ? `Curios ${found.length} of ${here.length}${found.length ? `: ${found.map(c => c.name.replace(/^the /, '')).join(', ')}` : `, one hidden in each new ${noun}`}. ${curios.length} of ${CURIOS.length} in all.` : `Curios ${curios.length} of ${CURIOS.length} in all`;
    if (row.hidden) return;
    const info = placeInfo(def.id, seed);
    $('town-name').textContent = info.name;
    $('town-about').textContent = `${info.about}${isNewTown(seed) ? `, ${noun} ${seed}` : ''}`;
    $('town-curio').textContent = !info.curio ? `No curio here. Each new ${noun} hides one.` : curios.includes(info.curio) ? `You have found the curio of this ${noun}.` : 'A curio you do not have is hidden here.';
    for (const b of document.querySelectorAll('[data-town]')) { const last = lastOf(def.id), to = { last, home: HOME_TOWN }[b.dataset.town]; b.hidden = to === seed || (b.dataset.town === 'last' && last === HOME_TOWN); b.textContent = `${{ new: 'New', last: 'Last', home: 'Home' }[b.dataset.town]} ${noun}`; }
  }
  function goTown(n) { seeds[def.id] = n; selectMap(def, n); }
  for (const b of document.querySelectorAll('[data-town]')) b.addEventListener('click', () => {
    if (phase !== 'menu') return;
    audio.unlock(); audio.click();
    goTown({ new: () => rollTown(Math.random, seed), last: () => lastOf(def.id), home: () => HOME_TOWN }[b.dataset.town]());
  });
  function selectMap(d, town = null) {
    def = d;
    const saved = store.get('run', null);
    const matches = saved && saved.map === d.id && (saved.round ? 'rush' : 'classic') === mode;
    seed = town !== null ? town : matches && !params.has('seed') && Number.isFinite(saved.seed) ? (saved.seed >>> 0) : calcSeed(def);
    if (changes(def.id)) seeds[def.id] = seed;
    store.set('map', d.id);
    map = generateMap(seed, def);
    mapSig = buildMapSig(map);
    run = null;
    if (matches && saved.seed === seed) {
      const candidate = new World(map);
      if (candidate.restore(saved)) {
        world = candidate;
        watch.reset();
        watch.acc = (typeof saved.elapsed === 'number' && isFinite(saved.elapsed) && saved.elapsed >= 0 ? saved.elapsed : world.t) * 1000;
        run = {
          map: map.id,
          maxTier: world.stats.maxTier,
          people: world.stats.people,
          cleared: false,
          beatPrevious: false,
          time: 0,
          eats: typeof saved.eats === 'number' ? saved.eats : saved.eaten.length,
          unlocked: Array.isArray(saved.unlocked) ? saved.unlocked.slice() : [],
          clears: +store.get('clears', 0) || 0,
          abyssAt: typeof saved.abyssAt === 'number' ? saved.abyssAt : 0,
        };
        hasSavedRun = true;
      } else {
        world = new World(map);
        hasSavedRun = false;
      }
    } else {
      world = new World(map);
      hasSavedRun = false;
    }
    renderer.setWorld(world); setRung(rung); audio.showWorld?.(map.id);
    onceShown = null; awaitLook();
    renderer.rv = world.hole.r;
    leftoversAt = -1;
    renderMaps();
    renderBest();
  }
  function renderMaps() {
    const row = $('map-picker'); row.innerHTML = '';
    for (const d of Object.values(MAPS)) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'map-choice'; b.dataset.map = d.id;
      b.style.setProperty('--map-colour', d.colour); b.setAttribute('aria-pressed', String(d.id === map.id));
      const dSeed = calcSeed(d);
      const time = bests.get(bestKey(d.id), d.id === map.id ? seed : dSeed);
      // A new map has no time yet; the time kept for the original layout still shows.
      const homeTime = changes(d.id) && !time ? bests.get(bestKey(d.id), HOME_TOWN) : null;
      const cleared = mode === 'rush' ? store.get(`rushwon.${d.id}`, false)
        : store.get(`cleared.${d.id}`, false) || !!time || !!homeTime || (d.id === 'downtown' && legacyDowntownClear);
      const mark = mode === 'rush' ? (cleared ? '✓ Gold rush won' : '○ Gold awaits') : (cleared ? '✓ Cleared' : '○ Not cleared');
      b.innerHTML = `<span class="map-picture ${d.id}" aria-hidden="true"><img src="v3/cards/${d.id}.jpg" alt="" decoding="async" draggable="false"></span><span class="map-info"><strong>${d.name}</strong><small>${time ? `Best ${formatTime(time)}` : homeTime ? `Home ${nounOf(d.id)} best ${formatTime(homeTime)}` : 'No best time yet'}</small><small>${mark}</small></span>`;
      b.addEventListener('click', () => {
        if (phase !== 'menu') return;
        selectMap(d);
        row.querySelector(`[data-map="${d.id}"]`).focus();
      });
      b.addEventListener('keydown', e => {
        const buttons = [...row.children], i = buttons.indexOf(b);
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
        if (step) { e.preventDefault(); buttons[(i + step + buttons.length) % buttons.length].focus(); }
      });
      row.appendChild(b);
    }
    $('map-description').textContent = def.description; $('map-description').hidden = changes(def.id);
    renderTown();
    syncMenuButtons();
  }
  for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => {
    mode = b.dataset.mode; store.set('mode', mode); selectMap(def); renderChoices();
  });
  audio.showWorld?.(map.id); renderLooks(); renderBest(); renderMaps(); renderChoices(); awaitLook();

  function playFromMenu() {
    audio.unlock();
    whenShown(() => { if (canContinue()) resumeSavedRun(); else startRun(); });
  }

  function resumeSavedRun() {
    audio.unlock();
    renderer.dist = renderer.viewDistance(world.hole.r);
    phase = 'playing';
    watch.resume();
    audio.duck(false); audio.beginWorld?.(map.id);
    show(null);
    leftoversAt = -1; keys.clear(); endTouch(); lastTier = -1; hintTarget = null; hintTimer = 0;
    endgameAnnounced = world.left <= ENDGAME_LEFT; unlockCheck = true;
    last = performance.now();
    updateHud(true);
    saveRunState();
  }

  function resetAllProgress() {
    audio.unlock();
    watch.reset();
    store.clear();
    bests.clear();
    owned = ['classic']; strange = [];
    mode = 'rush'; perk = 'drift';
    look = 'classic'; curios = []; seeds = {}; highest = 0;
    Object.assign(settings, FRESH);
    audio.setMusic(settings.music);
    audio.setSfx(settings.sfx);
    renderer.setCalm(settings.calm);
    document.body.classList.toggle('calm', settings.calm);
    syncToggles();
    def = Object.hasOwn(MAPS, params.get('map')) ? MAPS[params.get('map')] : MAPS.downtown;
    seed = calcSeed(def);
    map = generateMap(seed, def);
    mapSig = buildMapSig(map);
    world = new World(map);
    run = null;
    hasSavedRun = false;
    leftoversAt = -1;
    keys.clear();
    endTouch();
    renderer.setWorld(world); onceShown = null; awaitLook();
    pace?.again?.(null); renderer.setLook(look); setRung(pace ? pace.step : touchMode ? 1 : 0);
    renderer.rv = world.hole.r;
    renderer.dist = renderer.viewDistance(world.hole.r);
    phase = 'menu';
    audio.duck(false); audio.showWorld?.(map.id);
    renderLooks();
    renderBest();
    renderMaps();
    renderChoices();
    updateHud(true);
    show('menu');
    toast('Saved progress cleared. Ready for a fresh start!');
  }

  $('play').addEventListener('click', () => playFromMenu());
  if ($('new-run')) $('new-run').addEventListener('click', () => { audio.unlock(); whenShown(startRun); });
  function requestErase() {
    eraseConfirmation.request();
    eraseDialog.showModal();
    $('erase-cancel').focus();
  }
  $('start-over').addEventListener('click', requestErase);
  $('pause-start-over').addEventListener('click', requestErase);
  $('erase-cancel').addEventListener('click', () => { eraseConfirmation.cancel(); eraseDialog.close(); });
  eraseDialog.addEventListener('cancel', () => eraseConfirmation.cancel());
  eraseDialog.addEventListener('close', () => eraseConfirmation.cancel());
  $('erase-confirm').addEventListener('click', () => {
    if (!eraseDialog.open) return;
    eraseConfirmation.confirm();
    eraseDialog.close();
  });
  $('resume').addEventListener('click', () => resume());
  $('restart').addEventListener('click', () => startRun());
  $('to-menu').addEventListener('click', () => toMenu());
  $('again').addEventListener('click', () => startRun());
  $('next-route').addEventListener('click', () => {
    seed = changes(def.id) ? rollTown(Math.random, seed) : (seed + 1) >>> 0; if (changes(def.id)) seeds[def.id] = seed;
    map = generateMap(seed, def); mapSig = buildMapSig(map); startRun();
  });
  $('done-menu').addEventListener('click', () => toMenu());
  $('pause-btn').addEventListener('click', () => { if (phase === 'playing') pause(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (phase === 'playing') pause();
      else if (phase === 'paused') saveRunState();
    }
  });
  window.addEventListener('pagehide', () => { if (phase === 'playing' || phase === 'paused') saveRunState(); });
  window.addEventListener('beforeunload', () => { if (phase === 'playing' || phase === 'paused') saveRunState(); });

  function show(screen) {
    document.body.classList.toggle('rush', !!world.round); document.body.classList.toggle('paused', phase === 'paused');
    for (const id of ['menu', 'pause', 'done']) $(id).hidden = id !== screen;
    $('hud').hidden = !(phase === 'playing' || phase === 'paused');
    syncTouchUi(); tellGraphics();
  }

  function startRun() {
    if (lost) return;
    audio.unlock();
    store.del('run');
    store.set('map', map.id);
    hasSavedRun = false;
    world = new World(map, { mode, perk });
    renderer.setWorld(world); setRung(rung);
    if (changes(map.id)) store.set(lastKey(map.id), seed);
    renderer.rv = world.hole.r;
    renderer.dist = renderer.viewDistance(world.hole.r) * 1.6;
    run = { map: map.id, maxTier: 0, people: 0, cleared: false, beatPrevious: false, time: 0, eats: 0, unlocked: [], clears: 0, abyssAt: 0 };
    phase = 'playing';
    watch.start();
    audio.duck(false); audio.beginWorld?.(map.id);
    show(null);
    leftoversAt = -1; keys.clear(); endTouch(); lastTier = -1; hintTarget = null; hintTimer = 0; endgameAnnounced = false;
    updateHud(true);
    renderBest();
    saveRunState();
    if (changes(map.id)) { const info = placeInfo(map.id, seed); banner(info.name, info.about); }
    if (world.round) toast('Eat to grow. Swallow the 3 gold targets before time runs out.');
  }
  function pause() {
    if (phase !== 'playing') return;
    phase = 'paused'; watch.pause(); keys.clear(); endTouch(); audio.duck(true);
    saveRunState();
    show('pause');
  }
  function resume() {
    if (phase !== 'paused' || lost) return;
    phase = 'playing'; watch.resume(); audio.duck(false); show(null); last = performance.now();
  }
  function toMenu() {
    if (phase === 'playing' || phase === 'paused') {
      watch.pause();
      saveRunState();
    } else {
      watch.reset();
      world = new World(map);
      renderer.setWorld(world);
    }
    phase = 'menu'; audio.duck(false);
    renderLooks(); renderBest(); renderMaps(); show('menu');
  }

  function grant(ids) {
    if (!ids.length) return;
    for (const id of ids) {
      if (owned.includes(id)) continue;
      owned.push(id); run.unlocked.push(id);
      toast(`New look unlocked: ${LOOKS.find(l => l.id === id).name}! Try it from the menu.`);
    }
    store.set('looks', [...owned, ...strange]);
  }

  function finish() {
    watch.stop();
    store.del('run');
    hasSavedRun = false;
    updateHud(true);
    const time = watch.elapsed;
    const res = bests.submit(map.id, seed, time);
    store.set(`cleared.${map.id}`, true);
    $('done-title').textContent = `${changes(map.id) ? placeInfo(map.id, seed).name : map.name} swallowed!`;
    $('done-loadout').hidden = true; $('done-detail').hidden = true; $('next-route').hidden = !changes(map.id); $('next-route').textContent = `New ${nounOf(map.id)}`;
    $('again').textContent = changes(map.id) ? `Same ${nounOf(map.id)} again` : 'Play again';
    const clears = (+store.get('clears', 0) || 0) + 1; store.set('clears', clears);
    Object.assign(run, { cleared: true, time, beatPrevious: res.beatPrevious, clears });
    grant(newUnlocks(owned, run));
    phase = 'cleared';
    audio.fanfare();
    $('done-time').textContent = formatTime(time);
    $('done-best').innerHTML = res.isNew
      ? `<span class="new">${res.prev ? `New best! (was ${formatTime(res.prev)})` : 'First clear! That is your time to beat.'}</span>`
      : `Best: ${formatTime(res.best)} (${formatTime(time - res.best)} slower)`;
    $('done-unlocks').innerHTML = unlockedLooks();
    renderBest();
    syncMenuButtons();
    setTimeout(() => { if (phase === 'cleared') show('done'); }, 1400);
  }

  function finishRush() {
    watch.stop(); store.del('run'); hasSavedRun = false;
    const won = world.round.status === 'won';
    grant(newUnlocks(owned, { ...run, cleared: false, beatPrevious: false }));
    phase = won ? 'won' : 'lost';
    $('done-title').textContent = won ? 'Gold rush won!' : 'Time is up!';
    $('done-time').textContent = formatTime(world.t);
    if (won) {
      const res = bests.submit(bestKey(map.id, 'rush', world.round.perk), seed, world.t);
      store.set(`rushwon.${map.id}`, true);
      $('done-best').textContent = `${res.isNew ? 'New gold rush best' : 'Gold rush best'}: ${formatTime(res.best)}`;
      audio.fanfare();
    } else $('done-best').textContent = `${3 - world.goldLeft}/3 gold targets swallowed`;
    $('done-detail').textContent = won
      ? `Choose a boost and try a new ${nounOf(map.id)}, or beat your time on this one.`
      : `Bigger snacks grow you faster. Filled gold markers fit now. Try another boost or ${nounOf(map.id)}.`;
    $('done-detail').hidden = false; $('done-loadout').hidden = false; $('next-route').hidden = false;
    $('again').textContent = changes(map.id) ? `Same ${nounOf(map.id)} again` : 'Try this route again'; $('next-route').textContent = `New ${nounOf(map.id)}`;
    $('done-unlocks').innerHTML = unlockedLooks();
    renderChoices(); renderBest(); syncMenuButtons(); show('done');
  }

  // ---------------------------------------------------------------- feedback
  // Shows a notice from the beginning of its movement. A computer is asked for its size, which lays the page out at once; a phone
  // waits for the next picture instead.
  const nextPicture = []; // what waits for it
  function fromStart(el, fill) {
    el.hidden = true; if (phone) { fill(); nextPicture.push(() => { el.hidden = false; }); return; }
    void el.offsetWidth; fill(); el.hidden = false;
  }
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast'); fromStart(el, () => { el.textContent = msg; });
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3300);
  }
  let bannerTimer = 0;
  function banner(big, small) {
    const el = $('banner'); fromStart(el, () => { el.querySelector('.b1').textContent = big; el.querySelector('.b2').textContent = small; });
    clearTimeout(bannerTimer); bannerTimer = setTimeout(() => { el.hidden = true; }, 2450);
  }
  function floater(text) {
    const p = renderer.project(world.hole.x, world.hole.z);
    const el = document.createElement('div'); el.className = 'floater'; el.textContent = text;
    el.style.left = `${p.x}px`; el.style.top = `${p.y - 30}px`;
    $('floaters').appendChild(el); setTimeout(() => el.remove(), 1300);
  }
  function burp() { renderer.burpT = t; audio.burp(); floater('BURP!'); }

  function handle(events) {
    renderer.onEvents(events, t);
    for (const e of events) {
      switch (e.type) {
        case 'eat':
          audio.swallow(e.o.s / e.to, e.o.s, changes(map.id) ? TYPES[e.o.type].id : null, map.id);
          run.eats++;
          if (TYPES[e.o.type].id === 'person') run.people = world.stats.people;
          if (look === 'burp' && e.o.s > e.to * 0.6 && run.eats % 6 === 0) burp();
          if (look === 'hat' && e.o.s > e.to * 0.5) renderer.burst(world.hole.x, world.hole.z, world.hole.r, 4);
          break;
        case 'tier': {
          run.maxTier = Math.max(run.maxTier, e.tier);
          if (e.tier === TIERS.length - 1) run.abyssAt = watch.elapsed;
          audio.tierUp(e.tier);
          const top = e.tier === TIERS.length - 1;
          banner(`${TIERS[e.tier].name}!`, top ? (world.round ? 'Everything fits. Find the gold targets!' : `Now everything fits. Clear ${map.name}!`) : `Now you can swallow ${tierLabels(e.tier, map).join(', ')}`);
          if (look === 'burp') setTimeout(burp, 500);
          break;
        }
        case 'bump': audio.bump(); break;
        case 'yelp': audio.yelp(); break;
        case 'yip': audio.yelp(); break;
        case 'bark': audio.bark(); break;
        case 'honk': audio.honk(); break;
        case 'flutter': audio.coo(); break;
        case 'cleared': finish(); break;
        case 'arrive': if (e.happening) { toast(e.happening.text); audio.arrive(); } break;
        case 'curio': {
          const c = CURIOS.find(x => x.id === e.id), fresh = !curios.includes(e.id);
          if (fresh) { curios.push(e.id); store.set('curios', curios); }
          audio.curio(); toast(fresh ? `Curio found: ${c.name}! ${curios.length} of ${CURIOS.length} on your shelf.` : `${c.name[0].toUpperCase()}${c.name.slice(1)} again. You have this one.`);
          break;
        }
        case 'gold': audio.tierUp(1); floater(`${3 - e.left}/3 gold!`); break;
        case 'round-end': finishRush(); break;
      }
    }
    if ((events.length || unlockCheck) && (phase === 'playing' || phase === 'cleared')) { unlockCheck = false; grant(newUnlocks(owned, { ...run, cleared: false, beatPrevious: false, people: world.stats.people })); }
  }

  // ---------------------------------------------------------------- HUD and hints
  // The page is written to only when something on it changes: every write makes a phone lay the page out again.
  const written = new Map(), els = {}, el$ = id => els[id] ||= $(id);
  function put(key, value, write) { if (written.get(key) !== value) { written.set(key, value); write(value); } }
  const say = (id, text) => put(id, text, v => { el$(id).textContent = v; }), hide = (el, key, off) => put(key, off, v => { el.hidden = v; });
  let lastTier = -1, hudTimer = 0, hintTarget = null, hintTimer = 0;
  function updateHud(force = false) {
    const h = world.hole;
    say('clock', formatTime(world.round ? Math.max(0, world.round.limit - world.t) : watch.elapsed));
    put('urgent', !!world.round && world.round.limit - world.t <= 20, v => el$('clock').classList.toggle('urgent', v));
    hide(el$('goal-hint'), 'goal', !world.round);
    if (world.round) say('goal-hint', world.round.targets.some(id => world.objs[id].alive && world.objs[id].s <= h.r)
      ? 'A gold target fits. Follow its marker.' : 'Grow, then swallow the gold targets.');
    hudTimer -= 1;
    if (!force && hudTimer > 0) return;
    hudTimer = 6;
    if (h.tier !== lastTier) {
      lastTier = h.tier;
      const top = h.tier >= TIERS.length - 1;
      $('tier-name').textContent = TIERS[h.tier].name;
      $('tier-next').textContent = top ? 'MAX' : TIERS[h.tier + 1].name;
      $('eats-now').textContent = tierLabels(h.tier, map).join(', ') + (h.tier > 0 ? ' and smaller' : '');
      $('eats-next').textContent = top ? (world.round ? 'find the gold targets!' : 'nothing bigger: clear the map!') : tierLabels(h.tier + 1, map).join(', ');
    }
    const p = tierProgress(h.r);
    put('grown', `${(p * 100).toFixed(1)}%`, v => { el$('tier-bar').querySelector('i').style.width = v; });
    put('grown-text', h.tier >= TIERS.length - 1 ? 'MAX' : `${Math.floor(p * 100)}%`, v => { el$('tier-bar').querySelector('span').textContent = v; });
    const eaten = world.total - world.left;
    put('left', world.round ? `${3 - world.goldLeft}/3 gold` : world.left, v => { el$('left').textContent = typeof v === 'number' ? `${v.toLocaleString('en-GB')} left` : v; });
    put('left-bar', `${((world.round ? (3 - world.goldLeft) / 3 : eaten / world.total) * 100).toFixed(1)}%`, v => { el$('left-bar').querySelector('i').style.width = v; });
  }

  function updateYou() {
    const el = el$('you'), on = phase === 'playing' && watch.elapsed < 5;
    hide(el, 'you', !on);
    if (!on) return;
    const p = renderer.project(world.hole.x, world.hole.z);
    const rim = renderer.project(world.hole.x + renderer.rv, world.hole.z), worn = (renderer.look?.top || 1) * Math.abs(rim.x - p.x) + 6; // above whatever the hole wears
    el.style.transform = `translate(${p.x}px, ${p.y - Math.max(34, worn) - (settings.calm ? 0 : Math.abs(Math.sin(t * 5)) * 10)}px)`;
  }

  function updateHint(dt) {
    const el = el$('hint-arrow');
    if (phase !== 'playing') { hide(el, 'hint', true); return; }
    // In the endgame the pins, edge arrows and radar take over from this arrow.
    const lost = world.t - world.lastEat > 6;
    if (!lost || world.left <= ENDGAME_LEFT) { hide(el, 'hint', true); hintTarget = null; return; }
    hintTimer -= dt;
    if (hintTimer <= 0 || !hintTarget || !hintTarget.alive) { hintTimer = 0.3; hintTarget = world.nearestAlive(true); }
    const o = hintTarget; const h = world.hole;
    if (!o || Math.hypot(o.x - h.x, o.z - h.z) < h.r * 1.4 + 2) { hide(el, 'hint', true); return; }
    const hs = renderer.project(h.x, h.z), ts = renderer.project(o.x, o.z), rim = renderer.project(h.x + renderer.rv, h.z);
    const a = Math.atan2(ts.y - hs.y, ts.x - hs.x);
    const rad = Math.abs(rim.x - hs.x) + 44;
    hide(el, 'hint', false);
    el.style.transform = `translate(${hs.x + Math.cos(a) * rad}px, ${hs.y + Math.sin(a) * rad}px) rotate(${a}rad)`;
  }

  // ---------------------------------------------------------------- endgame guidance
  // From RADAR_LEFT objects left: a radar of the whole island with a dot per leftover. From ENDGAME_LEFT: also a pin
  // over every leftover on screen and arrows at the screen edge to the nearest ones off screen, with their distance.
  // A pin or dot is filled when the leftover fits now, hollow when it does not yet.
  const pinsEl = $('pins'), arrowsEl = $('edge-arrows'), radarBox = $('radar-box'), radar = $('radar');
  const pinPool = [], arrowPool = [];
  let leftovers = [], leftoversAt = -1, safe = null, safeTimer = 0, endgameAnnounced = false;
  const guide = { pins: 0, arrows: 0, radar: false, endgame: false };
  function pool(arr, parent, html, cls) {
    return i => {
      while (arr.length <= i) { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; el.hidden = true; parent.appendChild(el); arr.push(el); }
      return arr[i];
    };
  }
  const pinAt = pool(pinPool, pinsEl, '<i></i><span></span>', 'pin');
  const arrowAt = pool(arrowPool, arrowsEl, '<div class="tri"></div><span></span>', 'edge');
  function safeRect() {
    // The part of the screen not covered by the HUD; arrows sit just inside it.
    const W = viewW, H = viewH;
    let top = 12, bottom = H - 12;
    for (const el of document.querySelectorAll('#hud .pill')) {
      if (el.hidden || el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      if (r.top < H / 2) top = Math.max(top, Math.min(r.bottom, H * 0.3) + 8); else bottom = Math.min(bottom, r.top - 8);
    }
    const rb = radarBox.hidden ? null : radarBox.getBoundingClientRect();
    return { l: 26, r: W - 26, t: top + 22, b: bottom - 36, radar: rb && rb.width ? rb : null };
  }
  function updateGuide(dt) {
    const radarOn = (phase === 'playing' || phase === 'paused') && world.left > 0 && (!!world.round || world.left <= RADAR_LEFT);
    const on = radarOn && (!!world.round || world.left <= ENDGAME_LEFT);
    if (radarOn !== guide.radar) { guide.radar = radarOn; radarBox.hidden = !radarOn; document.body.classList.toggle('endgame', radarOn); safe = null; }
    guide.endgame = on;
    if (!on) {
      if (guide.pins || guide.arrows) for (const el of [...pinPool, ...arrowPool]) el.hidden = true;
      guide.pins = guide.arrows = 0;
    }
    if (!radarOn) return;
    if (leftoversAt !== world.left) { leftoversAt = world.left; leftovers = world.round ? world.round.targets.map(id => world.objs[id]) : world.remaining(); }
    const h0 = world.hole;
    if (!on) { drawRadar(leftovers.filter(o => o.alive).map(o => [Math.hypot(o.x - h0.x, o.z - h0.z), o]).sort((a, b) => a[0] - b[0])); return; }
    if (!world.round && !endgameAnnounced && phase === 'playing') { endgameAnnounced = true; banner('Final sweep!', 'Every leftover is marked. Follow the arrows.'); }
    safeTimer -= dt;
    if (!safe || safeTimer <= 0) { safe = safeRect(); safeTimer = phone ? 2 : 0.5; }
    const h = world.hole, hs = renderer.project(h.x, h.z);
    const cx = Math.max(safe.l, Math.min(safe.r, hs.x)), cy = Math.max(safe.t, Math.min(safe.b, hs.y));
    const byDist = leftovers.filter(o => o.alive).map(o => [Math.hypot(o.x - h.x, o.z - h.z), o]).sort((a, b) => a[0] - b[0]);
    let np = 0, na = 0;
    const placed = [];
    for (const [d, o] of byDist) {
      // The pin marks the spot on the ground where the hole has to go, not the top of a tall thing.
      const p = renderer.project(o.x, o.z);
      const onScreen = !p.behind && p.x >= 0 && p.x <= viewW && p.y >= 0 && p.y <= viewH;
      if (onScreen) {
        const el = pinAt(np++);
        if (el.hidden) el.hidden = false;
        if (el.big !== o.s > h.r) { el.big = o.s > h.r; el.classList.toggle('big', el.big); }
        const n = world.round ? String(world.round.targets.indexOf(o.id) + 1) : ''; if (el.n !== n) el.lastChild.textContent = el.n = n;
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      }
      if (na < 3 && (!onScreen || p.x < safe.l || p.x > safe.r || p.y < safe.t || p.y > safe.b) && d > h.r) {
        // From the hole towards the target, stopped at the edge of the safe area.
        let dx = p.x - cx, dy = p.y - cy;
        if (p.behind) { dx = o.x - h.x; dy = o.z - h.z; }
        const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
        const k = Math.min(dx > 0 ? (safe.r - cx) / dx : dx < 0 ? (safe.l - cx) / dx : Infinity, dy > 0 ? (safe.b - cy) / dy : dy < 0 ? (safe.t - cy) / dy : Infinity);
        let ax = cx + dx * k, ay = cy + dy * k;
        // Keep arrows out from under the radar in the corner.
        if (safe.radar && ax > safe.radar.left - 34 && ax < safe.radar.right + 34 && ay < safe.radar.bottom + 34 && ay > safe.radar.top - 34) {
          if (ay < safe.radar.top) ax = Math.min(ax, safe.radar.left - 34); else ay = safe.radar.bottom + 34;
        }
        if (placed.some(([x, y]) => Math.hypot(x - ax, y - ay) < 56)) continue;  // one arrow per direction: the nearest
        placed.push([ax, ay]);
        const el = arrowAt(na++);
        if (el.hidden) el.hidden = false;
        el.style.transform = `translate(${ax.toFixed(1)}px, ${ay.toFixed(1)}px)`;
        el.firstChild.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
        const far = `${world.round ? `${world.round.targets.indexOf(o.id) + 1}: ` : ''}${Math.max(1, Math.round(d - h.r))} m`; if (el.far !== far) el.lastChild.textContent = el.far = far;
      }
    }
    for (let i = np; i < pinPool.length; i++) if (!pinPool[i].hidden) pinPool[i].hidden = true;
    for (let i = na; i < arrowPool.length; i++) if (!arrowPool[i].hidden) arrowPool[i].hidden = true;
    guide.pins = np; guide.arrows = na;
    drawRadar(byDist);
  }
  let radarLand = null, radarMap = null, radarAt = -1, radarWide = 0;
  function drawRadar(byDist) {
    if (phone && t - radarAt < 0.12 && t >= radarAt) return; // a phone draws its small map eight times a second
    radarAt = t; const css = phone ? radarWide ||= radar.clientWidth || 120 : radar.clientWidth || 120, dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.round(css * dpr);
    if (radar.width !== px) { radar.width = px; radar.height = px; }
    const g = radar.getContext('2d'), e = world.map.edge, pad = 8 * dpr, k = (px - 2 * pad) / (2 * e);
    const X = x => pad + (x + e) * k;
    g.clearRect(0, 0, px, px);
    if (map.shaped) {
      if (radarMap !== `${map.id}:${seed}`) {
        radarMap = `${map.id}:${seed}`; radarLand = document.createElement('canvas'); radarLand.width = radarLand.height = 64;
        const bg = radarLand.getContext('2d');bg.fillStyle = def.water || '#35a4bd';bg.fillRect(0,0,64,64);bg.fillStyle = def.land || (map.id === 'harbour' ? '#e6c581' : '#8fc65b');
        if (map.tone) { for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) { bg.fillStyle = map.tone((x / 64 * 2 - 1) * e, (z / 64 * 2 - 1) * e); bg.fillRect(x, z, 1, 1); } }
        else for(let x=0;x<64;x++) for(let z=0;z<64;z++) if(landAt(map.id,(x/64*2-1)*e,(z/64*2-1)*e)) bg.fillRect(x,z,1,1);
      }
      g.drawImage(radarLand,pad,pad,2*e*k,2*e*k);
    } else {
      g.fillStyle = 'rgba(92, 84, 104, 0.85)'; g.fillRect(pad, pad, 2 * e * k, 2 * e * k);
      const kinds = { plaza: '#e2b98a', park: '#7fb06f', gardens: '#5fa39a', downtown: '#a9a4b8', commercial: '#d19a7c', oldquarter: '#b9786a', works: '#8d8790', market: '#d9a565', residential: '#a3bd7f' };
      for (const b of map.blocks) { g.fillStyle = kinds[b.kind]; g.fillRect(X(b.cx - b.half), X(b.cz - b.half), 2 * b.half * k, 2 * b.half * k); }
    }
    g.strokeStyle = 'rgba(255, 255, 255, 0.35)'; g.lineWidth = dpr; g.strokeRect(pad, pad, 2 * e * k, 2 * e * k);
    const h = world.hole;
    g.fillStyle = '#120a24'; g.strokeStyle = '#c9a6ff'; g.lineWidth = 2 * dpr;
    g.beginPath(); g.arc(X(h.x), X(h.z), Math.max(4 * dpr, h.r * k), 0, Math.PI * 2); g.fill(); g.stroke();
    byDist.forEach(([, o], i) => {
      const r = (i === 0 ? 4 : 3) * dpr;
      g.beginPath(); g.arc(X(o.x), X(o.z), r, 0, Math.PI * 2);
      g.lineWidth = 1.5 * dpr; g.strokeStyle = '#1b1430';
      if (o.s <= h.r) { g.fillStyle = '#ffe08a'; g.fill(); g.stroke(); } else { g.strokeStyle = '#ffe08a'; g.stroke(); }
      if (i === 0) { g.beginPath(); g.arc(X(o.x), X(o.z), r + 3 * dpr, 0, Math.PI * 2); g.strokeStyle = '#ffffff'; g.lineWidth = dpr; g.stroke(); }
    });
    say('radar-cap', world.round ? 'Gold targets' : `${world.left} left`);
  }
  window.addEventListener('resize', () => { safe = null; radarWide = 0; });

  // ---------------------------------------------------------------- loop
  let unlockCheck = true;
  function frame(now) {
    requestAnimationFrame(frame); // first of all: a picture that fails, as the one after lost graphics may, must not be the last
    if (lost || renderer.gone) { last = now; return; } // nothing can be drawn, and nothing timed; the browser's notice may come a frame late
    if (pace && !pace.due(now, phase === 'menu')) return;
    while (nextPicture.length) nextPicture.shift()();
    const gap = Math.max(0, (now - last) / 1000), dt = Math.min(0.05, gap); last = now;
    t += dt;
    fCount++; fTime += pace ? Math.min(0.5, gap) : dt; // a phone's step goes by real time: the game's own runs slower below twenty pictures a second
    if (fTime >= 0.5) {
      fps = fCount / fTime; fCount = 0; fTime = 0;
      if (pace) {
        if (phase === 'playing' && settings.detail === 'auto' && !forcedPR) { const to = pace.watch(fps); if (to !== null) setRung(to); }
      } else if (!forcedPR) {
        // Adaptive resolution with a cool-down, so the picture does not keep stepping between sharp and soft.
        perfWindow.push(fps); if (perfWindow.length > 4) perfWindow.shift();
        const avg = perfWindow.reduce((a, b) => a + b, 0) / perfWindow.length;
        prHold = Math.max(0, prHold - 0.5);
        if (changes(map.id)) {
          if (perfWindow.length >= 3 && avg < 48 && prHold <= 3) { highest = Math.min(6, rung + 1); setRung(rung + 1); perfWindow = []; prHold = 6; }
          else if (perfWindow.length >= 4 && avg > 58.5 && prHold <= 0 && rung > highest) { setRung(rung - 1); perfWindow = []; prHold = 6; }
        } else if (perfWindow.length >= 3 && avg < (map.shaped ? 54 : 46) && renderer.pr > 0.5) { renderer.setPixelRatio(renderer.pr - 0.15); perfWindow = []; prHold = 6; }
        else if (perfWindow.length >= 4 && avg > 58.5 && prHold <= 0 && renderer.pr < renderer.maxPR) { renderer.setPixelRatio(renderer.pr + 0.1); perfWindow = []; prHold = 3; }
      }
    }
    if (phase === 'playing') {
      const [ix, iz] = steer();
      const n = dt > 1 / 40 ? 2 : 1;
      for (let i = 0; i < n && phase === 'playing'; i++) handle(world.step(dt / n, ix, iz));
      if (phase === 'playing') { if (!phone) saveRunState(false); else if (saveThrottle.due(now, false)) quietly(() => { if (phase === 'playing') saveRunState(); }); }
    } else if (phase === 'menu') {
      for (const m of world.movers) if (m.alive) world.moveMover(m, dt);
    }
    // In the menu a phone times a few whole frames, once the world has been painted, and goes to the step it can hold.
    const gauging = pace && !pace.sure && phase === 'menu' && !forcedPR && !renderer.idle && settings.detail === 'auto', began = gauging ? performance.now() : 0;
    renderer.hold = gauging; renderer.frame(dt, t, phase === 'menu' ? 'menu' : 'play');
    if (gauging) { renderer.finish(); const to = pace.gauge(performance.now() - began, renderer.settled); if (to !== null) setRung(to); else if (pace.sure) tellGraphics(); }
    else if (pace?.sure && phase === 'menu' && !renderer.idle) renderer.readyForLight();
    if (phase === 'playing' || phase === 'paused') updateHud();
    updateHint(dt);
    updateGuide(dt);
    updateYou();
  }
  show('menu');
  requestAnimationFrame(frame);
  renderer.fetchRest?.(() => !phone || phase !== 'playing');

  // ---------------------------------------------------------------- read-only test hooks
  const screenOf = o => { if (!o) return null; const p = renderer.project(o.x, o.z); return { x: p.x, y: p.y, dist: Math.hypot(o.x - world.hole.x, o.z - world.hole.z) }; };
  window.__game = Object.freeze({
    get phase() { return phase; },
    get elapsed() { return watch.elapsed; },
    get size() { return world.hole.r; },
    get tier() { return world.hole.tier; },
    get tierName() { return TIERS[world.hole.tier].name; },
    get left() { return world.left; },
    get total() { return world.total; },
    get fps() { return fps; },
    get seed() { return seed; },
    get map() { return map.id; },
    get pixelRatio() { return renderer.pr; },
    get detail() { return RUNGS[rung].slice(0, 2); },
    get picture() { return { step: rung, drawn: picture(), found: !pace || pace.sure }; },
    get town() { return changes(map.id) ? placeInfo(map.id, seed) : null; },
    get curios() { return curios.slice(); },
    get looks() { return owned.slice(); },
    get hole() { return { x: world.hole.x, z: world.hole.z }; },
    get mapSignature() { return mapSig; },
    get hasSavedRun() { return hasSavedRun; },
    get round() { return world.round ? { ...world.round, targets: world.round.targets.slice(), left: world.goldLeft, remaining: Math.max(0, world.round.limit - world.t) } : null; },
    holeScreen() { return screenOf(world.hole); },
    touchPadScreen() {
      if (!touchPad || touchPad.hidden) return null;
      const r = touchPad.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    },
    diagnostics() { return { ...renderer.diagnostics(), pins: guide.pins, arrows: guide.arrows, radar: guide.radar, endgame: guide.endgame, pr: renderer.pr }; },
    nearestEdibleScreen() { return screenOf(world.nearestAlive(true)); },
  });
}
