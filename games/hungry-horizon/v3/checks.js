// Game-logic checks shared by `node game/tests/run.mjs` and `index.html?selftest`.
import {
  START_R, GROWTH_K, TIERS, TYPES, grow, fits, tierForSize, tierOfObject, tierProgress, captureDistance, pullReach,
  MAPS, generateMap, generateCity, World, Stopwatch, Store, BestTimes, LOOKS, newUnlocks, formatTime, insideSolid,
  EraseConfirmation, SaveThrottle, PERKS, RUSH_SECONDS, rushRound, holeSpeed,
} from './logic.js';
import * as THREE from '../three.module.min.js';
import { landAt } from './places.js';
import { WORLD_TYPES } from './worlds.js';
import { TOWN_TYPES, FIRST_TOWN, LAST_TOWN, SKIES, rollTown, townInfo } from './town.js';
import { CURIOS } from './curios.js';
import { townModel, hasTownModel } from './town-models.js';
import { PLACES, placeInfo } from './maps.js';
import { SWALLOW_PEOPLE_AND_PETS, PEOPLE_AND_PETS } from './logic.js';
import { modelFor } from './models.js';
import { Skin, hasSkin } from './skins.js';
import { SONGS, REST, Songs } from './songs.js';
import { ENDGAME_LEFT, CUT_NEAR, SPECK_IN, SPECK_OUT, speckMode, screenSize, viewDistance, depthRange, frameCamera, viewFrustum, shouldDraw, inView } from './view.js';

function assert(cond, msg) { if (!cond) throw new Error(msg); }
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

// A world with nothing in it except what the check places.
function emptyWorld(seed = 1) {
  const map = generateCity(seed);
  map.objects = [];
  return new World(map);
}
function place(w, typeId, dx, dz, s) {
  const type = TYPES.findIndex(t => t.id === typeId);
  const o = { type, x: w.hole.x + dx, z: w.hole.z + dz, s: s ?? TYPES[type].s, rot: 0, v: 0, id: w.objs.length,
    alive: true, tier: 0, hop: 0, panic: 0, bump: -9, vx: 0, vz: 0 };
  o.tier = tierOfObject(o.s);
  w.objs.push(o); w.grid.insert(o); w.total++; w.left++;
  return o;
}

export const CHECKS = [
  ['growth adds area: new radius squared = old + K * s squared', () => {
    const r = grow(2, 1);
    assert(near(r * r, 4 + GROWTH_K * 1), `got ${r}`);
    assert(grow(1, 0) === 1, 'zero-size object changes nothing');
  }],
  ['growth slows as the hole gets bigger (same snack, smaller radius gain)', () => {
    const small = grow(1, 0.5) - 1, big = grow(5, 0.5) - 5;
    assert(small > big && big > 0, `small gain ${small}, big gain ${big}`);
  }],
  ['fits: only objects no wider than the hole', () => {
    assert(fits(1, 0.99) && fits(1, 1) && !fits(1, 1.01), 'fit boundary wrong');
  }],
  ['only things that fit fall in: a too-big object at the centre stays', () => {
    const w = emptyWorld();
    const big = place(w, 'person', 0, 0);
    const small = place(w, 'flower', 0.1, 0);
    w.step(1 / 60);
    assert(big.alive, 'person should not fit a starting hole');
    assert(!small.alive, 'flower at the centre should fall in');
  }],
  ['something that fits but is far away does not fall in', () => {
    const w = emptyWorld();
    const f = place(w, 'flower', 5, 0);
    for (let i = 0; i < 30; i++) w.step(1 / 60);
    assert(f.alive, 'distant flower was eaten');
  }],
  ['a near miss that fits is pulled in by gravity', () => {
    const w = emptyWorld();
    const f = place(w, 'flower', captureDistance(START_R, 0.22) + 0.4, 0, 0.22);
    for (let i = 0; i < 60 && f.alive; i++) w.step(1 / 60);
    assert(!f.alive, 'flower at the rim was not pulled in');
  }],
  ['tiers open in order, one at a time, never skipped', () => {
    const w = emptyWorld();
    const seen = [];
    for (let k = 0; k < 400 && w.hole.tier < TIERS.length - 1; k++) {
      const o = place(w, 'flower', 0, 0, w.hole.r * 0.9);
      for (const e of w.step(1 / 60)) if (e.type === 'tier') seen.push(e.tier);
      assert(!o.alive, 'snack not eaten');
    }
    assert(seen.join() === TIERS.slice(1).map((_, i) => i + 1).join(), `tier events ${seen.join()}`);
  }],
  ['each tier opens a new kind of prey that did not fit before', () => {
    for (let k = 1; k < TIERS.length; k++) {
      const prey = TYPES.filter(t => tierOfObject(t.s) === k);
      assert(prey.length > 0, `tier ${k} has no prey`);
      for (const t of prey) {
        assert(!fits(TIERS[k - 1].r, t.s * 0.92), `${t.id} already fits at ${TIERS[k - 1].name}`);
        assert(fits(TIERS[k].r, t.s), `${t.id} does not fit at ${TIERS[k].name}`);
      }
    }
    assert(tierForSize(START_R) === 0 && tierForSize(TIERS[3].r) === 3, 'tierForSize wrong');
    assert(tierProgress(TIERS[1].r) === 0 && tierProgress(TIERS[TIERS.length - 1].r) === 1, 'progress ends wrong');
  }],
  ['stopwatch runs, pauses, resumes and stops', () => {
    let now = 1000;
    const sw = new Stopwatch(() => now);
    sw.start(); now += 2500;
    assert(near(sw.elapsed, 2.5), `running ${sw.elapsed}`);
    sw.pause(); now += 10000;
    assert(near(sw.elapsed, 2.5), 'counted while paused');
    sw.resume(); now += 500; sw.stop(); now += 9000;
    assert(near(sw.elapsed, 3), `after stop ${sw.elapsed}`);
    sw.resume();
    assert(!sw.running, 'resumed after stop');
    assert(formatTime(83.44) === '1:23.4', formatTime(83.44));
  }],
  ['best time keeps the fastest clear per map and seed', () => {
    const mem = new Map();
    const backend = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
    const bt = new BestTimes(new Store(backend));
    let r = bt.submit('downtown', 7, 300);
    assert(r.isNew && !r.beatPrevious && bt.get('downtown', 7) === 300, 'first time');
    r = bt.submit('downtown', 7, 320);
    assert(!r.isNew && bt.get('downtown', 7) === 300, 'slower run replaced the best');
    r = bt.submit('downtown', 7, 250);
    assert(r.isNew && r.beatPrevious && bt.get('downtown', 7) === 250, 'faster run not kept');
    assert(bt.get('downtown', 8) === null, 'seeds share a best time');
    assert(new BestTimes(new Store(backend)).get('downtown', 7) === 250, 'not persisted');
  }],
  ['blocked storage never throws and the game still keeps a best time', () => {
    const boom = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
    const bt = new BestTimes(new Store(boom));
    bt.submit('downtown', 7, 200);
    assert(bt.get('downtown', 7) === 200, 'in-memory fallback missing');
    const st = new Store(null);
    assert(st.get('x', 5) === 5 && st.set('x', 1) === false, 'null storage');
  }],
  ['objects left counts down by one per swallow and reaches zero with a cleared event', () => {
    const w = emptyWorld();
    for (let i = 0; i < 5; i++) place(w, 'flower', 0.05 * i, 0);
    assert(w.left === 5 && w.total === 5, 'start count');
    const ev = w.step(1 / 60).map(e => e.type);
    assert(w.left === 0, `left ${w.left}`);
    assert(ev.filter(t => t === 'eat').length === 5 && ev.includes('cleared'), ev.join());
  }],
  ['the same seed builds the same map; another seed builds a different one', () => {
    const a = JSON.stringify(generateCity(123).objects), b = JSON.stringify(generateCity(123).objects);
    const c = JSON.stringify(generateCity(124).objects);
    assert(a === b, 'seed 123 differs between builds');
    assert(a !== c, 'seed 124 equals seed 123');
  }],
  ['every object on the map can be swallowed eventually, with enough food to get there', () => {
    const map = generateCity(7);
    const top = TIERS[TIERS.length - 1].r;
    let below = START_R * START_R;
    for (const o of map.objects) {
      assert(o.s <= top, `object too big to ever eat: ${TYPES[o.type].id} ${o.s}`);
      if (tierOfObject(o.s) < TIERS.length - 1) below += GROWTH_K * o.s * o.s;
    }
    assert(Math.sqrt(below) >= top * 1.15, `not enough food to reach ${top}: ${Math.sqrt(below)}`);
  }],
  ['the start is next to things a new hole can eat', () => {
    const map = generateCity(7);
    const n = map.objects.filter(o => o.s <= START_R && Math.hypot(o.x - map.start.x, o.z - map.start.z) < 6).length;
    assert(n >= 10, `only ${n} snacks within 6 m of the start`);
  }],
  ['looks unlock only from play milestones, spread over runs', () => {
    const base = { maxTier: 0, people: 0, cleared: false, beatPrevious: false, time: 999, clears: 0, abyssAt: 0 };
    assert(newUnlocks([], base).length === 0, 'something unlocked for nothing');
    assert(newUnlocks([], { ...base, maxTier: 2 }).join() === 'googly', 'Pothole should unlock googly');
    assert(!newUnlocks(['googly'], { ...base, maxTier: 2 }).includes('googly'), 'unlocked twice');
    const first = newUnlocks([], { ...base, maxTier: 6, cleared: true, clears: 1, time: 285, abyssAt: 195 });
    assert(first.join() === 'googly,chomp,donut', `a slow first clear unlocked ${first.join()}`);
    assert(newUnlocks(first, { ...base, maxTier: 6, cleared: true, clears: 2, time: 285, abyssAt: 195 }).join() === 'duck', 'second clear');
    const all = newUnlocks([], { maxTier: 6, people: 99, cleared: true, beatPrevious: true, time: 200, clears: 3, abyssAt: 150 });
    const mapLooks = Object.values(MAPS).map(m => m.look).filter(Boolean);
    assert(all.length === LOOKS.filter(l => l.id !== 'classic' && !mapLooks.includes(l.id)).length, `got ${all.length}`);
  }],
  ['looks: every one an old save may hold is here, in the order in which a player meets them, and each sentence is true and plain', () => {
    assert(LOOKS.map(l => l.id).join() === 'classic,googly,chomp,burp,donut,duck,jester,stache,hat,captain,scarecrow,lunar,fern-crown,cosmic,diver', 'an id is missing, new or out of order');
    const worlds = Object.values(MAPS).filter(m => m.id !== 'downtown'), own = LOOKS.slice(-worlds.length), won = m => ({ maxTier: 0, people: 0, cleared: true, beatPrevious: false, time: 999, clears: 1, abyssAt: 0, map: m });
    worlds.forEach((m, i) => { assert(own[i].how === `Swallow all of ${m.name} in Free roam`, `${own[i].id}: ${own[i].how}`); assert(newUnlocks([], won(m.id)).join() === `donut,${own[i].id}`, `${m.name} unlocks ${newUnlocks([], won(m.id)).join()}`); });
    for (const l of LOOKS) assert(l.name && l.how && !/\bmap (twice|three)|city/.test(l.how) && (!/whole world|all of/.test(l.how) || /Free roam$/.test(l.how)), `${l.id}: ${l.how}`);
    for (const l of LOOKS) if (l.test && /size/.test(l.how)) { const tier = TIERS.findIndex(t => l.how.includes(`${t.name} size`)), r = { maxTier: tier, abyssAt: 180 }; assert(tier > 0 && l.test(r) && !l.test({ ...r, maxTier: tier - 1 }), `${l.id}: wrong size named`); }
  }],
  ['looks: each is one shape on the rim within its budget, and leaves the hole open', () => {
    for (const l of LOOKS) {
      assert(hasSkin(l.id), `${l.id} has no shape`); const k = new Skin(l.id), parts = [k.body, k.part].filter(Boolean), inside = [];
      assert(k.triangles < 2500 && k.triangles > 300 && parts.length <= 2, `${l.id}: ${k.triangles} triangles`);
      k.group.updateMatrixWorld(true); const v = k.s.p.clone(), m = k.s.m.clone(); let far = 0, deep = 0;
      for (const p of parts) { const at = p.geometry.attributes.position; for (let c = 0; c < p.count; c++) { p.getMatrixAt(c, m); m.premultiply(p.matrixWorld); for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i).applyMatrix4(m); assert(Number.isFinite(v.x + v.y + v.z), `${l.id}: broken point`); const d = Math.hypot(v.x, v.z); far = Math.max(far, d); deep = Math.min(deep, v.y); if (d < 0.6) inside.push(d); } } }
      assert(far < 1.75 && deep > -0.2 && !inside.length, `${l.id}: reaches ${far.toFixed(2)}, down ${deep.toFixed(2)}, ${inside.length} points over the open hole`); assert(k.top >= 1 && k.top < 2, `${l.id}: stands ${k.top}`);
      for (const calm of [false, true]) for (let t = 0; t < 40; t += 0.37) { k.ate(t - 0.1); k.move(t, 0.05, { vx: 3, vz: -2 }, calm, t - 0.2); }
      k.dispose();
    }
  }],
  ['songs: every world opens with its own, nothing repeats within half an hour, and a restart leaves the music alone', () => {
    const had = Object.getOwnPropertyDescriptor(globalThis, 'window'), real = [globalThis.setTimeout, globalThis.clearTimeout], player = globalThis.window?.Audio; let clock = 0, wait = [], id = 0;
    class Player { constructor() { this.on = {}; this.paused = true; this.volume = 1; this.asked = []; } addEventListener(n, f) { this.on[n] = f; } set src(v) { this.asked.push(v); this.at = v; } play() { this.paused = false; if (this.at && !Player.gone) this.on.playing(); } pause() { this.paused = true; } end() { this.paused = true; this.on.ended(); } }
    const pass = ms => { const end = clock + ms; for (;;) { const n = wait.filter(x => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!n) break; clock = n.at; wait = wait.filter(x => x !== n); n.fn(); } clock = end; };
    const names = [], fresh = world => { wait = []; const s = new Songs(() => clock); names.length = 0; s.onsong = (x, begun) => { if (begun) names.push([x, clock]); }; s.show(world); s.start(); return s; };
    try {
      globalThis.setTimeout = (fn, ms) => { wait.push({ fn, at: clock + ms, id: ++id }); return id; }; globalThis.clearTimeout = x => { wait = wait.filter(w => w.id !== x); };
      if (had) globalThis.window.Audio = Player; else globalThis.window = { Audio: Player };
      assert(SONGS.length >= 11 && new Set(SONGS.map(s => s.id)).size === SONGS.length && new Set(SONGS.map(s => s.file)).size === SONGS.length && SONGS.every(s => /^[\w/-]+\.mp3$/.test(s.file) && s.vol > 0.2 && s.vol < 0.6), 'the list');
      for (const m of Object.keys(MAPS)) { assert(SONGS.filter(s => s.home === m).length === 1, `${m} has no song of its own`); const s = fresh(m); assert(s.song.home === m && s.el.asked.length === 1, `${m} does not open with its own song`); }
      const s = fresh('downtown'); // four hours of one song after another
      for (let n = 0; n < 70; n++) { pass(200000); s.el.end(); }
      for (const x of SONGS) { const at = names.filter(n => n[0] === x).map(n => n[1]); assert(at.length > 2 && at.every((t, i) => !i || t - at[i - 1] >= REST), `${x.name} came again too soon`); }
      const q = fresh('farm'); pass(5000); const asked = () => q.el.asked.length; q.begin('farm'); q.hold(true); q.hold(false); q.start(); assert(asked() === 1 && !q.el.paused, 'a restart began the song again');
      q.begin('alien'); assert(q.el.at.includes('compression-bruise'), 'no fading out'); pass(400); assert(q.el.volume < 0.3, 'no fading out'); pass(500); assert(q.song.home === 'alien' && q.el.at.includes('mycelial-weather') && q.el.volume < 0.1, 'the new world is not heard'); pass(1500); assert(Math.abs(q.el.volume - q.song.vol) < 1e-6, 'not faded in');
      q.begin('farm'); pass(3000); assert(q.song.home === 'alien', 'a song came again within half an hour');
      q.hold(true); q.next(); const next = q.song, was = asked(); pass(3000); assert(q.el.paused && asked() === was, 'fetched while paused'); q.hold(false); assert(asked() === was + 1 && q.loaded === next && !q.el.paused, 'the chosen song did not begin');
      q.set(false); pass(100); assert(q.el.paused, 'off is not quiet'); q.set(true); assert(!q.el.paused && q.loaded === next, 'on does not go on');
      q.el.on.error(); assert(q.loaded !== next && !q.el.paused, 'a missing song was not skipped');
      // A slow file: a song that has not begun is left at once, and says nothing when it comes late.
      Player.gone = true; const w = fresh('farm'), first = w.loaded; w.next(); const wanted = w.song; assert(w.loaded === wanted && wanted !== first && !w.timer, 'it fades a song that has not begun'); w.begin('alien'); assert(w.loaded.home === 'alien' && w.el.asked.length === 3, 'a new world waits for a slow song'); Player.gone = false; w.el.on.playing(); assert(names.length === 1 && names[0][0].home === 'alien', 'the wrong name'); pass(3000);
      w.next(); const then = w.song, before = names.length; pass(200); w.el.on.playing(); assert(names.length === before, 'the song that leaves is named'); pass(3000); assert(w.loaded === then && names.at(-1)[0] === then, 'the change was lost');
      w.next(); const due = w.song; pass(200); w.el.on.error(); assert(w.loaded === due && w.song === due, 'the song that was due is not played when the old one breaks off'); pass(3000);
      Player.gone = true; const e = fresh('moonbase'); for (let n = 0; n < SONGS.length; n++) e.el.on.error(); assert(new Set(e.el.asked).size === SONGS.length && e.quiet, 'not every song was tried'); const tried = e.el.asked.length; e.start(); e.start(); pass(9000); assert(e.el.asked.length === tried, 'it keeps asking'); e.next(); assert(e.el.asked.length === tried + 1, 'asked for again, it stays quiet');
    } finally { [globalThis.setTimeout, globalThis.clearTimeout] = real; if (had) globalThis.window.Audio = player; else delete globalThis.window; }
  }],
];

// A greedy player in the rules alone: head for the nearest thing that fits, until the map is clear.
// Every 0.1 s it also checks that movers stay in the play area, that none is trapped inside a standing
// building (inside one for over 1 s), and that vehicles in a lane never overlap.
function sweepToClear(seed, capSeconds = 900, mapId = 'downtown') {
  const w = new World(generateMap(seed, mapId));
  const tiers = [];
  const dt = 1 / 30, lim = w.map.edge - 1, inside = new Map(), q = [];
  let target = null;
  const problems = [];
  for (let n = 0; w.left > 0 && w.t < capSeconds && !problems.length; n++) {
    if (n % 3 === 0 || !target || !target.alive) target = w.nearestAlive(true);
    let ix = 0, iz = 0;
    if (target) { const dx = target.x - w.hole.x, dz = target.z - w.hole.z, d = Math.hypot(dx, dz) || 1; ix = dx / d; iz = dz / d; }
    for (const e of w.step(dt, ix, iz)) if (e.type === 'tier') tiers.push(e.tier);
    if (n % 3) continue;
    for (const m of w.movers) {
      if (!m.alive) continue;
      if (Math.abs(m.x) > lim + 1e-6 || Math.abs(m.z) > lim + 1e-6) problems.push(`${TYPES[m.type].id} left the play area`);
      if (m.mover === 'car') continue;
      // Something being sucked into the hole may pass under a building on its way down; that is the swallow itself.
      const falling = m.s <= w.hole.r && Math.hypot(m.x - w.hole.x, m.z - w.hole.z) < pullReach(w.hole.r) + 0.5;
      const inBuilding = !falling && w.solids.query(m.x, m.z, 14, q).some(b => b.alive && insideSolid(b, m.x, m.z, -0.05));
      if (!inBuilding) { inside.delete(m); continue; }
      if (!inside.has(m)) inside.set(m, w.t);
      else if (w.t - inside.get(m) > 1) problems.push(`${TYPES[m.type].id} trapped inside a building at ${m.x.toFixed(1)},${m.z.toFixed(1)}`);
    }
    for (const a of w.vehicles) for (const b of w.vehicles) {
      if (a.id >= b.id || !a.alive || !b.alive || a.road.axis !== b.road.axis || a.road.line !== b.road.line || a.road.dir !== b.road.dir) continue;
      if (Math.abs(a.road.p - b.road.p) < (a.s + b.s) * 0.6) problems.push(`${TYPES[a.type].id} and ${TYPES[b.type].id} overlap in a lane`);
    }
  }
  return { w, problems, tiers };
}

CHECKS.push(
  ['erase progress: request and cancel preserve data; only a pending confirmation erases once', () => {
    let erasures = 0;
    const progress = { best: 100, looks: ['classic', 'googly'], settings: { music: false }, run: { eaten: [1] } };
    const before = JSON.stringify(progress);
    const confirmation = new EraseConfirmation(() => { erasures++; for (const key of Object.keys(progress)) delete progress[key]; });
    assert(!confirmation.confirm() && erasures === 0, 'unrequested erasure');
    confirmation.request();
    assert(JSON.stringify(progress) === before, 'request erased data');
    confirmation.cancel();
    assert(!confirmation.confirm() && JSON.stringify(progress) === before, 'cancel did not preserve data');
    confirmation.request();
    assert(confirmation.confirm() && erasures === 1 && Object.keys(progress).length === 0, 'confirmed erasure missing');
    assert(!confirmation.confirm() && erasures === 1, 'duplicate erasure');
  }],
  ['run saves: at most once per second during play, with immediate lifecycle flushes', () => {
    const throttle = new SaveThrottle();
    assert(throttle.due(0), 'first save missing');
    for (let now = 1; now < 1000; now++) assert(!throttle.due(now), 'saved too often');
    assert(throttle.due(1000), 'one-second save missing');
    assert(throttle.due(1001, true), 'pause/menu/pagehide/hidden flush suppressed');
    assert(!throttle.due(2000) && throttle.due(2001), 'flush did not reset interval');
    const blocked = new Store({ setItem() { throw new Error('storage unavailable'); } });
    assert(!blocked.set('run', {}), 'blocked storage should fail without throwing');
    assert(!throttle.due(2002), 'storage failure must not cause a frame-by-frame retry');
  }],
  ['reachability: every object starts inside the play area and outside every building', () => {
    for (const seed of [7, 123, 5]) {
      const map = generateCity(seed), lim = map.edge - 1, top = TIERS[TIERS.length - 1].r;
      const solids = map.objects.filter(o => TYPES[o.type].solid);
      for (const o of map.objects) {
        // The hole's centre is held inside the play area, so measure from the nearest point it can reach.
        const cx = Math.max(-lim, Math.min(lim, o.x)), cz = Math.max(-lim, Math.min(lim, o.z));
        assert(Math.hypot(o.x - cx, o.z - cz) <= captureDistance(top, o.s), `seed ${seed}: ${TYPES[o.type].id} at ${o.x},${o.z} is out of reach`);
        for (const b of solids) assert(b === o || !insideSolid(b, o.x, o.z), `seed ${seed}: ${TYPES[o.type].id} starts inside a ${TYPES[b.type].id}`);
      }
    }
  }],
  ['reachability: a greedy player swallows every object on seeds 7 and 123, and nothing gets trapped', () => {
    for (const seed of [7, 123]) {
      const { w, problems } = sweepToClear(seed);
      assert(!problems.length, `seed ${seed}: ${problems.slice(0, 3).join('; ')}`);
      assert(w.left === 0, `seed ${seed}: ${w.left}/${w.total} left after ${w.t.toFixed(0)} s, e.g. ${w.remaining().slice(0, 3).map(o => `${TYPES[o.type].id} at ${o.x.toFixed(1)},${o.z.toFixed(1)}`).join('; ')}`);
    }
  }],
  ['leftovers are never culled: in the endgame every one is drawn, wherever it is, at any zoom', () => {
    const w = new World(generateCity(7));
    const cam = new THREE.PerspectiveCamera(50, 1280 / 800, 0.3, 3000);
    for (const o of w.objs) o.alive = false;
    const keep = [];
    for (let i = 0; i < w.objs.length && keep.length < ENDGAME_LEFT; i += 47) keep.push(w.objs[i]);
    for (const o of keep) o.alive = true;
    w.left = keep.length;
    assert(keep.some(o => TYPES[o.type].s < 0.3), 'the sample should include tiny things');
    for (const r of [0.55, 3, 9, 14, 23]) {
      w.hole.r = r;
      for (const aspect of [1280 / 800, 390 / 844]) {
        cam.aspect = aspect; cam.updateProjectionMatrix();
        frameCamera(cam, w.hole, viewDistance(r, aspect), w.map.edge, 'play');
        const fr = viewFrustum(cam);
        const culled = keep.filter(o => !shouldDraw(o, fr, w.left));
        assert(culled.length === 0, `r ${r}: ${culled.length} leftovers culled`);
      }
    }
  }],
  ['size never hides anything: a flower at the edge of the view is drawn while zoomed right out', () => {
    const w = new World(generateCity(7));
    const cam = new THREE.PerspectiveCamera(50, 1280 / 800, 0.3, 3000);
    w.hole.r = 20;
    frameCamera(cam, w.hole, viewDistance(20, cam.aspect), w.map.edge, 'play');
    const fr = viewFrustum(cam);
    let tinyInView = 0;
    for (const o of w.objs) {
      if (!inView(o, fr, 0)) continue;
      assert(shouldDraw(o, fr, w.left), `${TYPES[o.type].id} in view but not drawn`);
      if (TYPES[o.type].id === 'flower') tinyInView++;
    }
    assert(tinyInView > 100, `only ${tinyInView} flowers in view; the camera setup is wrong`);
  }],
  ['far-off specks: only things a few pixels tall become stand-in blocks, never a leftover in the endgame', () => {
    assert(speckMode(1, false, 2000) && !speckMode(3, false, 2000) && speckMode(3, true, 2000) && !speckMode(5, true, 2000), 'hysteresis wrong');
    assert(!speckMode(0.1, false, ENDGAME_LEFT) && !speckMode(0.1, true, ENDGAME_LEFT), 'a leftover became a speck in the endgame');
    const flower = { type: TYPES.findIndex(t => t.id === 'flower'), s: 0.22, x: 0, z: 0 };
    assert(screenSize(flower, 0, 10, 10, 800) > SPECK_OUT, 'a flower near the camera should be a full model');
    assert(screenSize(flower, 0, 160, 120, 800) < SPECK_IN, 'a flower 200 m away should be a speck');
  }],
  ['depth precision over the visible ground stays finer than a quarter of the 2 cm decal gap at every zoom', () => {
    const cam = new THREE.PerspectiveCamera(50, 1280 / 800, 0.3, 3000);
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ray = new THREE.Ray(), hit = new THREE.Vector3();
    for (let r = START_R; r <= 30; r += 0.5) {
      const dist = viewDistance(r, cam.aspect);
      frameCamera(cam, { x: 40, z: -60 }, dist, 140, 'play');
      let zMax = 0;
      for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1], [0, 1]]) {
        ray.origin.copy(cam.position);
        ray.direction.set(sx, sy, 0.5).unproject(cam).sub(cam.position).normalize();
        const p = ray.intersectPlane(ground, hit);
        const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
        zMax = Math.max(zMax, p ? hit.clone().sub(cam.position).dot(fwd) : cam.far);
      }
      const { near, far } = depthRange(dist);
      const step = zMax * zMax * (far - near) / (far * near * 2 ** 24);  // 24-bit depth buffer
      assert(step < 0.005, `r ${r}: depth step ${step.toFixed(4)} m at ${zMax.toFixed(0)} m`);
      assert(near < CUT_NEAR * dist, `r ${r}: near plane ${near} could slice something before the cutaway hides it`);
    }
  }],
);

CHECKS.push(['harbour: moving boats keep clear of one another and the liner for a full loop', () => {
  const m = generateMap(7, 'harbour');m.objects=m.objects.filter(o=>['dinghy','liner'].includes(TYPES[o.type].id));
  const w=new World(m), boats=w.movers;
  for(let n=0;n<4500;n++) {
    w.step(1/30);
    if(n%3)continue;
    for(const a of boats) {
      for(const b of boats)if(a.id<b.id) assert(Math.hypot(a.x-b.x,a.z-b.z)>a.s+b.s,'boats overlap');
      for(const b of w.objs)if(TYPES[b.type].id==='liner') assert(!insideSolid(b,a.x,a.z,a.s),'boat inside liner');
    }
  }
}]);

// Each additional map is checked independently, including its real progression to a clear.
for (const id of Object.keys(MAPS).filter(id => id !== 'downtown')) {
  CHECKS.push(
    [`${id}: deterministic seeds and a different layout from Downtown`, () => {
      const a = JSON.stringify(generateMap(7, id)), b = JSON.stringify(generateMap(7, id));
      assert(a === b, 'same seed drift'); assert(a !== JSON.stringify(generateMap(123, id)), 'seed ignored');
      assert(a !== JSON.stringify(generateCity(7)), 'Downtown duplicated');
    }],
    [`${id}: all starting objects reachable, outside solids, with nearby first snacks`, () => {
      for (const seed of [7, 123, 5]) {
        const m = generateMap(seed, id), solids = m.objects.filter(o => TYPES[o.type].solid);
        assert(m.objects.length >= 2200 && m.objects.length <= 2600, 'object count outside target');
        assert(m.objects.filter(o => o.s <= START_R && Math.hypot(o.x-m.start.x,o.z-m.start.z)<6).length >= 10, 'empty start');
        for (const o of m.objects) {
          assert(Math.abs(o.x)<139 && Math.abs(o.z)<139, 'unreachable object');
          assert(o.s<=14, 'object never fits');
          if (MAPS[id].landmarks) {
            assert(landAt(id,o.x,o.z), 'object off land');
            for(let a=0;a<8;a++) assert(landAt(id,o.x+Math.cos(a*Math.PI/4)*o.s,o.z+Math.sin(a*Math.PI/4)*o.s), `${TYPES[o.type].id} overlaps shore`);
          }
          for (const b of solids) assert(o === b || !insideSolid(b,o.x,o.z), `${TYPES[o.type].id} inside ${TYPES[b.type].id}`);
        }
      }
    }],
    [`${id}: simulated full clears on both seeds, tiers in order, no trapped movers`, () => {
      for (const seed of [7, 123]) {
        const {w,problems,tiers} = sweepToClear(seed, 600, id);
        assert(!problems.length, problems.join('; '));
        assert(w.left===0, `${w.left}/${w.total} left at ${w.t.toFixed(1)}s`);
        assert(tiers.join() === '1,2,3,4,5,6', `tiers ${tiers}`);
      }
    }],
    [`${id}: leftovers always drawn at every zoom and screen shape`, () => {
      const w = new World(generateMap(7, id)), cam = new THREE.PerspectiveCamera(50,1,.3,3000);
      for (const r of [.55,3,9,14,24]) for (const aspect of [1280/800,390/844]) {
        cam.aspect=aspect;cam.updateProjectionMatrix();
        frameCamera(cam,w.hole,viewDistance(r,aspect),w.map.edge,'play');const fr=viewFrustum(cam);
        for (const o of w.objs) {
          assert(shouldDraw(o,fr,50), 'endgame leftover culled');
          if(inView(o,fr,0)) assert(shouldDraw(o,fr,w.total), 'visible object culled');
        }
      }
    }],
    [`${id}: independent persistent bests and a clear-only map look`, () => {
      const mem=new Map(), backend={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
      const bt=new BestTimes(new Store(backend));bt.submit('downtown',7,300);bt.submit(id,7,240);
      const reload=new BestTimes(new Store(backend));
      assert(reload.get('downtown',7)===300 && reload.get(id,7)===240, 'cross-map best corruption');
      assert(reload.get(id,123)===null, 'cross-seed best corruption');
      for (const other of Object.keys(MAPS)) if(other!==id && other!=='downtown') assert(reload.get(other,7)===null,'best leaked');
      const look=MAPS[id].look;
      assert(newUnlocks([], {map:id,cleared:true}).includes(look), 'map clear did not unlock');
      assert(!newUnlocks([], {map:id,cleared:false,maxTier:6}).includes(look), 'look granted before clear');
      assert(!newUnlocks([], {map:'downtown',cleared:true}).includes(look), 'wrong map granted look');
    }],
  );
}

CHECKS.push(
  ['touch framing: touchBias shifts the hole into the upper half of the screen above the thumb area', () => {
    const w = new World(generateCity(7));
    const cam = new THREE.PerspectiveCamera(50, 390 / 844, 0.3, 3000);
    const dist = viewDistance(w.hole.r, cam.aspect);
    frameCamera(cam, w.hole, dist, w.map.edge, 'play', 0, 0);
    const pBase = new THREE.Vector3(w.hole.x, 0, w.hole.z).project(cam);
    const yBase = (-pBase.y * 0.5 + 0.5) * 844;
    frameCamera(cam, w.hole, dist, w.map.edge, 'play', 0, 0.16);
    const pTouch = new THREE.Vector3(w.hole.x, 0, w.hole.z).project(cam);
    const yTouch = (-pTouch.y * 0.5 + 0.5) * 844;
    assert(yTouch < yBase - 80, `touch hole y ${yTouch.toFixed(1)} not shifted well above base ${yBase.toFixed(1)}`);
    assert(yTouch < 844 * 0.45, `touch hole y ${yTouch.toFixed(1)} not in upper half of screen`);
  }],
  ['persistence: World.snapshot and World.restore preserve in-progress run state and Store.clear resets it', () => {
    const mem = new Map();
    const backend = {
      getItem: k => mem.get(k) ?? null,
      setItem: (k, v) => mem.set(k, v),
      removeItem: k => mem.delete(k),
      get length() { return mem.size; },
      key: i => [...mem.keys()][i] ?? null,
    };
    const store = new Store(backend);
    const map = generateMap(7, 'harbour');
    const w1 = new World(map);
    for (let i = 0; i < 60; i++) {
      const t = w1.nearestAlive(true);
      const dx = t.x - w1.hole.x, dz = t.z - w1.hole.z, d = Math.hypot(dx, dz) || 1;
      w1.step(1 / 20, dx / d, dz / d);
    }
    assert(w1.left < w1.total && w1.hole.r > START_R, 'w1 should have eaten objects');
    const snap = w1.snapshot({ elapsed: 14.2, eats: w1.total - w1.left });
    store.set('run', snap);
    store.set('map', 'harbour');
    const w2 = new World(generateMap(7, 'harbour'));
    assert(w2.restore(store.get('run')), 'restore should succeed');
    assert(w2.left === w1.left, `left mismatch ${w2.left} vs ${w1.left}`);
    assert(Math.abs(w2.hole.r - w1.hole.r) < 1e-3, 'hole radius mismatch');
    assert(Math.abs(w2.hole.x - w1.hole.x) < 1e-2 && Math.abs(w2.hole.z - w1.hole.z) < 1e-2, 'hole position mismatch');
    store.clear();
    assert(store.get('run') === null && store.get('map') === null, 'Store.clear should remove saved keys');
  }],
);

CHECKS.push(['new world models: finite geometry contained by the declared height', () => {
  for (const t of WORLD_TYPES) {
    const g = modelFor(t.id);
    assert(g.attributes.position.count > 0, `empty ${t.id}`);
    assert(g.attributes.position.array.every(Number.isFinite), `invalid vertices in ${t.id}`);
    g.computeBoundingBox();
    assert(g.boundingBox.max.y <= t.h + 1e-6, `${t.id} exceeds its visual height`);
  }
}]);

CHECKS.push(
  ['gold targets: deterministic, distinct, increasingly large and specific to each world', () => {
    for (const id of Object.keys(MAPS)) {
      const m = generateMap(7,id), original = JSON.stringify(m);
      const a = rushRound(m,'drift'), b = rushRound(m,'feast');
      assert(a.targets.join() === b.targets.join(), 'boost changed the route');
      assert(a.targets.join() === rushRound(generateMap(7,id)).targets.join(), 'same seed changed targets');
      assert(a.targets.join() !== rushRound(generateMap(8,id)).targets.join(), 'new route ignored');
      assert(new Set(a.targets).size === 3, 'duplicate target');
      let size = START_R;
      for (const target of a.targets) { assert(m.objects[target].s > size, 'target already fits or size order wrong'); size = m.objects[target].s; }
      assert(JSON.stringify(m) === original, 'object IDs or positions changed');
      assert(rushRound(m,'invalid').perk === 'drift', 'invalid boost not bounded');
    }
  }],
  ['gold targets: only marked objects count, all three win without clearing the map, once', () => {
    const w = new World(generateMap(7), {mode:'rush'});
    const snack = w.objs.find(o => o.s < START_R);
    w.swallow(snack); w.finishRound();
    assert(w.goldLeft === 3 && w.round.status === 'playing', 'ordinary food counted as gold');
    for (const id of w.round.targets.slice(0,2)) w.swallow(w.objs[id]);
    w.finishRound();
    assert(w.goldLeft === 1 && w.round.status === 'playing', 'won with a missing target');
    const last = w.objs[w.round.targets[2]];
    w.swallow(last); assert(!w.swallow(last), 'target swallowed twice'); w.finishRound();
    assert(w.round.status === 'won' && w.left > 0, 'required a full-map clear');
    assert(w.events.filter(e => e.type === 'gold').length === 3, 'gold event count');
    assert(w.events.filter(e => e.type === 'round-end').length === 1, 'finish event count');
    const frozen = JSON.stringify(w.snapshot());
    assert(w.step(1,1,1).length === 0 && JSON.stringify(w.snapshot()) === frozen, 'completed round kept running');
    assert(!w.swallow(w.nearestAlive()), 'late swallow after finish');
  }],
  ['gold clock: no early loss, clamps at deadline, freezes a loss and rejects non-finite time', () => {
    const w = new World(generateMap(7), {mode:'rush'});
    w.step(NaN); w.step(-1); assert(w.t === 0 && w.round.status === 'playing', 'invalid time advanced');
    w.t = RUSH_SECONDS - .1; w.step(.04);
    assert(w.round.status === 'playing', 'early timeout');
    const ev = w.step(.2);
    assert(near(w.t,RUSH_SECONDS) && w.round.status === 'lost', 'deadline was skipped');
    assert(ev.filter(e => e.type === 'round-end').length === 1, 'timeout missing');
    const snap = JSON.stringify(w.snapshot());
    assert(w.step(1,1,1).length === 0 && JSON.stringify(w.snapshot()) === snap, 'lost round continued');
    const classic = new World(generateMap(7)); classic.t = RUSH_SECONDS; classic.step(.01);
    assert(classic.round === null && classic.t > RUSH_SECONDS, 'classic gained a time limit');
  }],
  ['gold clock: final target on the deadline wins, after the deadline cannot be collected', () => {
    const make = () => {
      const w = new World(generateMap(7), {mode:'rush'});
      for (const id of w.round.targets.slice(0,2)) w.swallow(w.objs[id]);
      const o = w.objs[w.round.targets[2]];
      w.hole.x = o.x; w.hole.z = o.z; w.hole.r = o.s + 1;
      return w;
    };
    const a = make(); a.t = RUSH_SECONDS - .02;
    assert(a.step(.02).some(e => e.type === 'round-end' && e.status === 'won'), 'deadline target did not win');
    const b = make(); b.t = RUSH_SECONDS;
    assert(b.step(.02).some(e => e.type === 'round-end' && e.status === 'lost') && b.goldLeft === 1, 'late target won');
  }],
  ['boosts: movement and growth trade places, no stacking, classic keeps both original rates', () => {
    for (const perk of ['drift','feast',null]) {
      const w = new World(generateMap(7), perk ? {mode:'rush',perk} : {});
      const x = w.hole.x;
      w.step(.01,1,0);
      assert(near(w.hole.x-x,holeSpeed(START_R)*.01*(perk ? PERKS[perk].speed : 1)), 'wrong movement multiplier');
      const before = w.hole.r, o = w.objs.find(o => o.alive && o.s <= START_R);
      w.swallow(o);
      assert(near(w.hole.r**2-before**2,GROWTH_K*o.s**2*(perk ? PERKS[perk].growth : 1)), 'wrong growth multiplier');
    }
    assert(PERKS.drift.speed > PERKS.feast.speed && PERKS.drift.growth < PERKS.feast.growth, 'one boost dominates both rates');
    const a = new World(generateMap(7),{mode:'rush',perk:'feast'});
    a.swallow(a.nearestAlive());
    const b = new World(generateMap(7),{mode:'rush',perk:'feast'});
    assert(b.hole.r === START_R && b.t === 0, 'boost or progress stacked across rounds');
  }],
  ['gold saves: timer, perk and collected targets survive; old saves stay classic; invalid and ended rounds reject', () => {
    const w = new World(generateMap(7),{mode:'rush',perk:'feast'});
    w.swallow(w.objs[w.round.targets[0]]); w.t = 31.25;
    const s = w.snapshot(), restored = new World(generateMap(7));
    assert(restored.restore(s) && restored.round.perk === 'feast' && restored.goldLeft === 2 && restored.t === 31.25, 'round save lost state');
    assert(restored.round.targets.join() === w.round.targets.join(), 'saved targets changed');
    assert(!new World(generateMap(8)).restore(s), 'wrong seed accepted');
    for (const round of [{version:2,perk:'feast'}, {version:1,perk:'unknown'}]) {
      assert(!new World(generateMap(7)).restore({...s,round}), 'invalid round accepted');
    }
    assert(!new World(generateMap(7)).restore({...s,t:RUSH_SECONDS}), 'expired round resumed');
    for (const id of w.round.targets) w.swallow(w.objs[id]);
    assert(!new World(generateMap(7)).restore(w.snapshot()), 'completed round resumed');
    const old = new World(generateMap(7)); old.swallow(old.nearestAlive()); old.t = 500;
    const fresh = new World(generateMap(7),{mode:'rush'});
    assert(fresh.restore(old.snapshot()) && fresh.round === null && fresh.left === old.left && fresh.t === 500, 'old save migrated into timed mode');
  }],
  ['gold bests: modes, boosts and seeds never overwrite old free-roam records', () => {
    const mem = new Map(), backend = {getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
    const bests = new BestTimes(new Store(backend));
    bests.submit('downtown',7,250); bests.submit('rush.drift.downtown',7,80); bests.submit('rush.feast.downtown',7,70);
    assert(bests.get('downtown',7) === 250 && bests.get('rush.drift.downtown',7) === 80 && bests.get('rush.feast.downtown',7) === 70, 'record collision');
    assert(bests.get('rush.drift.downtown',8) === null, 'route records collided');
    assert(!newUnlocks([], {map:'harbour',cleared:false,maxTier:4}).includes('captain'), 'rush counted as whole-map clear');
  }],
);

// Downtown's new towns.
CHECKS.push(
  ['towns: the same number gives the same town, gold targets, sky and curio; the next number gives another', () => {
    for (const n of [FIRST_TOWN, 4821, LAST_TOWN]) {
      const a = generateMap(n), b = generateMap(n);
      assert(JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(townInfo(n)) === JSON.stringify(townInfo(n)), `town ${n} differs between builds`);
      assert(rushRound(a).targets.join() === rushRound(b, 'feast').targets.join(), 'gold moved');
      assert(JSON.stringify(a.blocks) !== JSON.stringify(generateMap(n === LAST_TOWN ? n - 1 : n + 1).blocks), 'the next town has the same streets');
    }
  }],
  ['towns: numbers below the first new town keep the original streets, so old times and saves still fit', () => {
    for (const n of [7, 8, 123, FIRST_TOWN - 1]) assert(JSON.stringify(generateMap(n)) === JSON.stringify(generateCity(n)), `old route ${n} changed`);
    assert(generateMap(FIRST_TOWN).happenings && !generateMap(7).happenings, 'wrong generator');
    for (let i = 0; i < 300; i++) { const n = rollTown(Math.random, 5000); assert(n >= FIRST_TOWN && n <= LAST_TOWN && n !== 5000, `rolled ${n}`); }
  }],
  ['towns: every object starts clear of buildings and in reach; one curio each; every type has a model that fits its size', () => {
    for (const n of [1000, 2222, 6071]) {
      const m = generateMap(n), solids = m.objects.filter(o => TYPES[o.type].solid), lim = m.edge - 1;
      for (const o of m.objects) { assert(Math.abs(o.x) < lim + 5 && Math.abs(o.z) < lim + 5 && o.s <= 14, 'out of reach'); for (const b of solids) assert(b === o || !insideSolid(b, o.x, o.z), `${TYPES[o.type].id} inside ${TYPES[b.type].id}`); }
      const found = m.objects.filter(o => TYPES[o.type].curio); assert(found.length === 1 && TYPES[found[0].type].curio === townInfo(n).curio && m.objects[m.curio] === found[0], 'curio count');
      assert(m.objects.filter(o => o.s <= START_R && !o.wake && Math.hypot(o.x - m.start.x, o.z - m.start.z) < 6).length >= 10, 'empty start');
    }
    for (const t of TOWN_TYPES) { assert(hasTownModel(t.id), `no model for ${t.id}`); const g = townModel(t.id); g.computeBoundingBox(); assert(g.attributes.position.array.every(Number.isFinite) && g.boundingBox.max.y <= t.h + 0.01, `${t.id} model`); }
    assert(CURIOS.filter(c => c.world === 'downtown').every(c => [...Array(400).keys()].some(i => townInfo(FIRST_TOWN + i).curio === c.id)) && Object.keys(SKIES).every(k => [...Array(60).keys()].some(i => townInfo(FIRST_TOWN + i).sky === k)), 'a curio or sky never comes up');
  }],
  ['towns: arrivals wait for their size, cannot be eaten early, count from the start and come back with a save', () => {
    const w = new World(generateMap(2222)), late = w.objs.filter(o => o.wake), first = late.find(o => o.wake === 2);
    assert(late.length > 10 && late.every(o => o.asleep) && w.left === w.total, 'arrivals not waiting');
    w.hole.x = first.x; w.hole.z = first.z; w.hole.r = 1.7; w.hole.tier = 1; w.step(1 / 60);
    assert(first.alive && first.asleep, 'swallowed before it arrived');
    const cone = w.objs.find(o => o.alive && !o.asleep && o.s > 0.75 && o.s < 1.7); w.hole.r = 1.799; w.swallow(cone);
    assert(w.hole.tier === 2 && !first.asleep && late.some(o => o.asleep), 'arrival missed'); assert(w.events.some(e => e.type === 'arrive' && e.happening), 'not announced');
    w.swallow(first); const again = new World(generateMap(2222)); assert(again.restore(JSON.parse(JSON.stringify(w.snapshot()))), 'save refused');
    assert(again.left === w.left && !again.objs[first.id].alive && again.objs.every((o, i) => o.asleep === w.objs[i].asleep), 'save lost an arrival');
    assert(!new World(generateMap(2223)).restore(w.snapshot()), 'a save opened in another town');
  }],
);
// Every world with new maps: the same promises as Downtown's towns.
for (const [id, p] of Object.entries(PLACES)) CHECKS.push(
  [`${id}: a map number always builds the same map, name, sky, curio and gold; low numbers keep the original layout`, () => {
    const def = MAPS[id];
    for (const n of [FIRST_TOWN, 5150, LAST_TOWN]) { const a = generateMap(n, id), b = generateMap(n, id); assert(JSON.stringify(a) === JSON.stringify(b), `map ${n} differs between builds`); assert(rushRound(a).targets.join() === rushRound(b, 'feast').targets.join(), 'gold moved'); assert(JSON.stringify(a.geo) !== JSON.stringify(generateMap(n === LAST_TOWN ? n - 1 : n + 1, id).geo), 'the next map has the same ground'); }
    for (const n of [7, 123, FIRST_TOWN - 1]) assert(!generateMap(n, id).geo, `old route ${n} changed`);
    const seen = new Set(), skies = new Set(); for (let i = 0; i < 400; i++) { const f = placeInfo(id, FIRST_TOWN + i); seen.add(f.curio); skies.add(f.sky); } assert(seen.size === p.curios.length && skies.size === Object.keys(p.skies).length, 'a curio or sky never comes up'); assert(def.look, 'no look to earn');
  }],
  [`${id}: new maps start on dry ground beside snacks, clear of obstacles, with one curio and later arrivals`, () => {
    for (const n of [1000, 2222, 6071]) {
      const m = generateMap(n, id), solids = m.objects.filter(o => TYPES[o.type].solid); assert(m.land(m.start.x, m.start.z), 'start off the land');
      for (const o of m.objects) { assert(Math.abs(o.x) < 139 && Math.abs(o.z) < 139 && o.s <= 14, 'out of reach'); for (const b of solids) assert(b === o || !insideSolid(b, o.x, o.z), `${TYPES[o.type].id} inside ${TYPES[b.type].id}`); if (o.mover === 'walker' || o.mover === 'animal') assert(m.land(o.x, o.z), `${TYPES[o.type].id} starts off the land`); }
      assert(m.objects.filter(o => TYPES[o.type].curio).length === 1 && TYPES[m.objects[m.curio].type].curio === placeInfo(id, n).curio, 'curio count');
      assert(m.objects.filter(o => o.s <= START_R && !o.wake && Math.hypot(o.x - m.start.x, o.z - m.start.z) < 6).length >= 10, 'empty start'); assert(m.happenings.length >= 2 && m.objects.some(o => o.wake), 'nothing changes here');
      // The menu moves creatures by itself; those still to arrive must stay put.
      const w = new World(m); for (const o of w.movers) if (o.asleep) { const at = [o.x, o.z]; for (let i = 0; i < 90; i++) w.moveMover(o, 0.2); assert(o.x === at[0] && o.z === at[1], `${TYPES[o.type].id} moved before it arrived`); }
    }
  }],
  [`${id}: a half-played new map comes back from its save with its arrivals`, () => {
    const w = new World(generateMap(2222, id)); for (let n = 0; n < 1500; n++) { const t = w.nearestAlive(), dx = t.x - w.hole.x, dz = t.z - w.hole.z, d = Math.hypot(dx, dz) || 1; w.step(1 / 30, dx / d, dz / d); }
    assert(w.hole.tier >= 2 && w.objs.some(o => o.wake && !o.asleep), `no arrival by tier ${w.hole.tier}`); const again = new World(generateMap(2222, id)); assert(again.restore(JSON.parse(JSON.stringify(w.snapshot()))) && again.left === w.left && again.objs.every((o, i) => o.asleep === w.objs[i].asleep), 'save lost something'); assert(!new World(generateMap(2223, id)).restore(w.snapshot()), 'opened in another map');
  }],
);
CHECKS.push(['Sunken City: from Pothole size the current brings small things in, not big ones or swimmers, and never on an original layout', () => {
  const drift = (seed, r, type) => { const w = new World(generateMap(seed, 'atlantis')), h = w.hole; h.r = r; while (h.tier < TIERS.length - 1 && r >= TIERS[h.tier + 1].r) h.tier++; const o = w.objs.find(q => TYPES[q.type].id === type && !q.asleep); for (const q of w.objs) if (q !== o && q.alive && !q.asleep) { w.grid.remove(q); q.alive = false; }
    h.x = 0; h.z = 0; w.grid.remove(o); o.x = pullReach(r) + 1; o.z = 0; w.grid.insert(o); const from = o.x; for (let i = 0; i < 20; i++) w.swallowCheck(1 / 60); return from - o.x; };
  assert(drift(2222, 3, 'pearl') > 0.1, 'a pearl did not drift'); assert(drift(2222, 1, 'pearl') === 0, 'a current before its time'); assert(drift(2222, 3, 'chest') === 0 && drift(2222, 3, 'fish') === 0, 'a big thing or a swimmer drifted'); assert(drift(7, 3, 'pearl') === 0, 'an original layout changed'); assert(!generateMap(2222, 'harbour').current, 'a current in the wrong world');
}]);
CHECKS.push(['going back: the version before keeps its own saves; they are copied once, never changed, and stay erased after an erase', () => {
  const mem = new Map([['snackhole.run', '{"map":"harbour","seed":7}'], ['snackhole.best.farm.7', '251.3'], ['other.game', '1']]), was = JSON.stringify([...mem].slice(0, 3));
  const backend = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), get length() { return mem.size; }, key: i => [...mem.keys()][i] ?? null }, same = () => JSON.stringify([...mem].filter(([k]) => !k.startsWith('horizon2.'))) === was;
  const s = new Store(backend); assert(s.get('best.farm.7') === null, 'read before the copy'); assert(s.bringOld() && s.get('best.farm.7') === 251.3 && s.get('run').map === 'harbour' && same(), 'the copy is wrong');
  s.set('best.farm.7', 200); s.del('run'); assert(!s.bringOld() && s.get('best.farm.7') === 200 && s.get('run') === null && same(), 'copied twice, or an old entry changed');
  s.clear(); assert(!new Store(backend).bringOld() && s.get('best.farm.7') === null && same(), 'erased progress came back, or the old entries went');
  const full = new Store({ ...backend, get length() { return mem.size; }, getItem: k => k.startsWith('horizon2.') ? null : mem.get(k) ?? null, setItem() { throw new Error('full'); } }); assert(full.bringOld() === false, 'a full or blocked storage stopped the game');
}]);
CHECKS.push(['people and pets: one constant decides; left out, they are never eaten, counted or gold, and the map can still be cleared', () => {
  assert(SWALLOW_PEOPLE_AND_PETS === true, 'the constant changed without a decision');
  const a = new World(generateMap(7), { spare: false }), b = new World(generateMap(7), { spare: true }), n = a.objs.filter(o => PEOPLE_AND_PETS.includes(TYPES[o.type].id)).length;
  assert(n > 100 && a.total - b.total === n, 'count'); const cat = b.objs.find(o => TYPES[o.type].id === 'cat'); b.hole.r = 9; b.hole.x = cat.x; b.hole.z = cat.z; b.step(1 / 60); assert(cat.alive && !b.swallow(cat), 'a pet was eaten'); assert(Math.hypot(cat.x - b.hole.x, cat.z - b.hole.z) >= 9, 'a pet stands over the hole');
  for (const o of b.objs) b.swallow(o); assert(b.left === 0 && b.objs.filter(o => o.alive).length === n && b.events.some(e => e.type === 'cleared') && b.remaining().length === 0, 'cannot be cleared');
}]);
CHECKS.push(['retired fair: gone from the maps, its look still owned by those who earned it, its save refused without an error', () => {
  assert(!Object.hasOwn(MAPS, 'fair') && !TYPES.some(t => ['popcorn', 'pinwheel', 'balloon', 'teacup', 'cart', 'tent', 'carousel', 'wheel', 'egg', 'hatchling'].includes(t.id)), 'fair or young-animal items remain');
  assert(LOOKS.some(l => l.id === 'jester') && !newUnlocks(['jester'], { cleared: true, clears: 3 }).includes('jester'), 'an owned look was lost or granted twice');
  assert(!newUnlocks([], { cleared: true, clears: 2 }).includes('jester') && newUnlocks([], { cleared: true, clears: 3 }).includes('jester'), 'the replacement milestone is wrong');
  assert(!new World(generateMap(7)).restore({ map: 'fair', seed: 7, eaten: [1, 2], r: 2 }), 'a fair save opened in another map');
}]);

export function runChecks() {
  return CHECKS.map(([name, fn]) => {
    try { fn(); return { name, pass: true }; }
    catch (e) { return { name, pass: false, error: String(e && e.message || e) }; }
  });
}
