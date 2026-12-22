// Building a map from its number: placing things with room to spare, on the right ground, and mirroring the result.
export function layout(TYPES, rnd, { land, start, limit = 137 }) {
  const index = Object.fromEntries(TYPES.map((t, i) => [t.id, i])), objects = [], cells = new Map(), key = (i, j) => i * 1000 + j;
  const R = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)], turn = () => pick([0, 1, 2, 3]) * Math.PI / 2;
  function free(x, z, s, gap = 0.3) {
    for (let i = Math.floor((x - s - 14) / 12); i <= Math.floor((x + s + 14) / 12); i++) for (let j = Math.floor((z - s - 14) / 12); j <= Math.floor((z + s + 14) / 12); j++)
      for (const o of cells.get(key(i, j)) || []) if (Math.hypot(o.x - x, o.z - z) < o.s + s + gap) return false;
    return true;
  }
  function add(id, x, z, extra = {}) {
    const t = TYPES[index[id]];
    const o = { type: index[id], x: +x.toFixed(3), z: +z.toFixed(3), s: +(t.s * R(0.92, 1)).toFixed(3), rot: +R(0, Math.PI * 2).toFixed(3), v: +rnd().toFixed(3), ...extra };
    if (t.mover) { o.mover = t.mover; if (!o.route) o.region = { x0: x - 12, x1: x + 12, z0: z - 12, z1: z + 12 }; }
    objects.push(o); const k = key(Math.floor(x / 12), Math.floor(z / 12)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); return o;
  }
  const around = (x, z, s, on) => { if (!on(x, z)) return false; for (let a = 0; a < 8; a++) if (!on(x + Math.cos(a * Math.PI / 4) * s, z + Math.sin(a * Math.PI / 4) * s)) return false; return true; };
  // One thing at a spot, if there is room. on: the ground it needs (land unless said otherwise).
  function put(id, x, z, extra, { on = land, gap } = {}) {
    const t = TYPES[index[id]];
    if (Math.abs(x) > limit || Math.abs(z) > limit || !around(x, z, t.s + 0.2, on) || !free(x, z, t.s, gap)) return null;
    if (t.s > 0.55 && Math.hypot(x - start.x, z - start.z) < 7 + t.s) return null; // a clear patch to start on
    return add(id, x, z, extra);
  }
  // n things at spots drawn from at(k); returns those that found room.
  function scatter(id, n, at, extra, opt = {}) {
    const made = [];
    for (let k = 0; k < n; k++) for (let tries = 0; tries < (opt.tries || 60); tries++) { const [x, z] = at(k); const o = put(id, x, z, typeof extra === 'function' ? extra(x, z, k) : extra, opt); if (o) { made.push(o); break; } }
    return made;
  }
  const snacks = (id, n) => scatter(id, n, () => [start.x + R(-6.5, 6.5), start.z + R(-6.5, 6.5)], {}, { tries: 200 });
  const anywhere = (r = 128) => () => [R(-r, r), R(-r, r)];
  const near = (x, z, r) => () => { const a = R(0, Math.PI * 2), q = r * Math.sqrt(rnd()); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; };
  // Mirror the whole map: four coasts from one plan.
  function mirror(fx, fz) {
    for (const o of objects) {
      o.x *= fx; o.z *= fz; if (fx < 0) o.rot = -o.rot; if (fz < 0) o.rot = Math.PI - o.rot; o.rot = +o.rot.toFixed(3);
      if (o.region) { const g = o.region; o.region = { x0: Math.min(g.x0 * fx, g.x1 * fx), x1: Math.max(g.x0 * fx, g.x1 * fx), z0: Math.min(g.z0 * fz, g.z1 * fz), z1: Math.max(g.z0 * fz, g.z1 * fz) }; }
      if (o.route) { o.route.cx *= fx; o.route.cz *= fz; if (fx < 0) o.route.a = Math.PI - o.route.a; if (fz < 0) o.route.a = -o.route.a; }
    }
  }
  return { objects, index, R, pick, turn, rnd, free, add, put, scatter, snacks, anywhere, near, mirror };
}
