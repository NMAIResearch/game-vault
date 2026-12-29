// Phones only: every kind of thing in several makes, from all its corners to a few. The make worn suits the size of the thing on
// the screen, so nobody sees the change, and the shadow is cast by a plainer one, as the shadow picture is coarser than the screen.
// The makes are cut in a worker beside the game (makes-worker.js); the game itself never waits for one while somebody plays.
import * as THREE from '../three.module.min.js';
import { TYPES } from './logic.js';
import { light } from './town-models.js';
import { upTo } from './look-kit.js';

const TOP = 88, STEP = 1.6, LAST = 6, NAMES = ['position', 'normal', 'color', 'aK', 'aVar'];
const suits = n => TOP / STEP ** n; // screen points per metre that make n is good for
// Three programs draw the things: 0 for plain surfaces, 1 with noise, 2 with windows as well.
export const NOISY = new Set([5, 9, 11, 12, 13, 15, 16, 18, 19, 20]), PANES = new Set([1, 2, 3]);

// Make n of one model as plain numbers: its corners, and behind them those of the make that casts its shadow.
export function cut(model, id, tall, n) {
  const build = (m, cast) => { light.px = suits(m); light.low = tall * light.px < 30; light.cast = cast; try { return model(id); } finally { light.px = 0; light.low = light.cast = false; } };
  const a = build(n, false), b = build(n + 2, true), arrays = {}; let surface = 0;
  for (const k of NAMES) { const x = a.attributes[k].array, y = b.attributes[k].array, all = arrays[k] = new Float32Array(x.length + y.length); all.set(x); all.set(y, x.length); }
  for (let j = 1, k = a.attributes.aK.array; j < k.length; j += 4) { const kind = Math.floor(k[j] + 0.5); if (PANES.has(kind)) { surface = 2; break; } if (NOISY.has(kind)) surface = 1; }
  const s = a.boundingSphere; return { arrays, main: a.attributes.position.count, shade: b.attributes.position.count, cuts: a.userData.cuts, surface, sphere: [s.center.x, s.center.y, s.center.z, s.radius] };
}

export class Makes {
  constructor() {
    this.forms = new Map(); this.sets = []; this.turn = 0;
    try { this.worker = new Worker(new URL('./makes-worker.js', import.meta.url), { type: 'module' }); this.worker.onerror = () => { this.worker = null; }; this.worker.onmessage = ({ data }) => { if (data.failed) { this.worker?.terminate(); this.worker = null; } else if (data.key === this.key) this.keep(data.i, data.n, data.form); }; } catch { this.worker = null; }
  }
  enter(sets, model, key, look) {
    this.look = look; this.sets = sets; this.model = model; sets.forEach(s => { s.n = -1; });
    if (this.key === key) return; this.key = key; this.forms.clear(); this.jobs = [];
    // What a round needs, in the order it will need it: from the start's nearness outwards.
    for (let n = 0; n <= LAST; n++) TYPES.forEach((t, i) => { if (sets[i].mesh.visible) this.jobs.push([i, n]); }); this.sent = false;
  }
  // The world is left: every shape that was sent to the graphics chip is hung on one set of it, and goes when that set is released.
  giveBack() { const s = this.sets.find(s => s.n >= 0); if (s) { let k = 0; for (const f of this.forms.values()) if (f.sent) for (const n of NAMES) s.mesh.geometry.setAttribute(`old${k++}`, f.attributes[n]); } this.forms.clear(); this.key = null; }
  keep(i, n, f) {
    const key = i * 16 + n; if (this.forms.has(key)) return this.forms.get(key); const g = new THREE.BufferGeometry();
    for (const k of NAMES) g.setAttribute(k, new THREE.BufferAttribute(f.arrays[k], f.arrays[k].length / (f.main + f.shade))); const [x, y, z, r] = f.sphere; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
    g.userData = { main: f.main, shade: f.shade, cuts: f.cuts, surface: f.surface }; this.forms.set(key, g); return g;
  }
  form(i, n) { return this.forms.get(i * 16 + n) || this.keep(i, n, cut(this.model, TYPES[i].id, TYPES[i].h, n)); }
  // Once the first picture stands, the worker cuts the rest. Without a worker they are cut here, one at a time, in the menu.
  ahead() {
    if (this.worker) { if (!this.sent) { this.sent = true; this.worker.postMessage({ key: this.key, jobs: this.jobs.filter(([i, n]) => !this.forms.has(i * 16 + n)).map(([i, n]) => [i, n, TYPES[i].id, TYPES[i].h]) }); } return; }
    while (this.jobs.length) { const [i, n] = this.jobs.shift(); if (!this.forms.has(i * 16 + n)) { this.form(i, n); return; } }
  }
  // idle: nothing is being timed, and nobody plays.
  // lean: shapes one make plainer than the screen could show. bigShade: only what is large on the screen casts a real shadow.
  pick(dist, h, pr, half, idle, lean = 0, bigShade = 0) {
    const css = h / (2 * Math.tan(half)), f = css * pr * (lean ? 1 / STEP : 1); let first = false, room = 2; // in one frame no more than two change, since each sends its shape to the graphics chip
    this.sets.forEach((s, i) => {
      if (!s.mesh.visible || (!s.mesh.count && s.n >= 0)) return;
      const tall = TYPES[i].h, px = f / Math.max(dist * 0.3, dist * 0.9 - tall * 0.9); let n = Math.max(0, Math.min(LAST, Math.floor(Math.log(TOP / px) / Math.log(STEP))));
      if (n !== s.n && (s.n < 0 || px > suits(s.n) || px < suits(s.n + 1) * 0.94)) {
        if (s.n < 0) first = true; else while (n > 0 && !this.forms.has(i * 16 + n) && n !== s.n) n--; // while a make is being cut, the next finer one that is there
        if (n !== s.n && (s.n < 0 || (room > 0 && this.forms.has(i * 16 + n)))) { if (s.n >= 0) room--; s.n = n; s.wear(this.form(i, n)); s.mesh.material = this.look.matFor(s.form.userData.surface); }
      }
      const g = s.mesh.geometry, u = g.userData; s.mesh.castShadow = tall * css / dist > (bigShade ? 48 : 22); if (u.main) { s.show = u.cuts ? Math.min(u.main, upTo(u.cuts, 1.1 * dist / css)) : u.main; g.setDrawRange(0, s.show); }
    });
    if (idle && !first) this.ahead();
  }
}
