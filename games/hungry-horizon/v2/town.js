// New towns for Downtown: a street plan, districts, a sky, a name, three happenings and one hidden curio, all from the
// town number. The same number always builds the same town, so a best time can be chased fairly.
// Numbers below FIRST_TOWN keep the original layouts, so older saves and best times still mean the same thing.
import { TOWN_CURIOS as CURIOS } from './curios-town.js';

export const FIRST_TOWN = 1000, LAST_TOWN = 9999, HOME_TOWN = 7;
export const isNewTown = seed => seed >= FIRST_TOWN;
export const rollTown = (random = Math.random, not = 0) => { let n; do n = FIRST_TOWN + Math.floor(random() * (LAST_TOWN - FIRST_TOWN + 1)); while (n === not); return n; };

export const TOWN_TYPES = [
  { id: 'bollard', label: 'bollards', s: 0.26, h: 0.9 },
  { id: 'crate', label: 'fruit crates', s: 0.5, h: 0.6 },
  { id: 'planter', label: 'planters', s: 0.64, h: 0.75 },
  { id: 'bicycle', label: 'bicycles', s: 0.78, h: 0.95 },
  { id: 'hedge', label: 'hedges', s: 1.35, h: 1.5 },
  { id: 'cafe', label: 'café tables', s: 1.6, h: 2.8 },
  { id: 'stall', label: 'market stalls', s: 2.3, h: 2.8 },
  { id: 'container', label: 'containers', s: 2.7, h: 2.6, solid: [1.2, 2.3] },
  { id: 'townhouse', label: 'terraced houses', s: 4.8, h: 10.1, solid: [3.0, 2.9] },
  { id: 'greenhouse', label: 'greenhouses', s: 5.2, h: 5.5, solid: [3.3, 3.3] },
  { id: 'crane', label: 'cranes', s: 5.5, h: 20.8, solid: [1.6, 1.6] },
  { id: 'warehouse', label: 'warehouses', s: 8.6, h: 12.4, solid: [5.9, 5.9] },
  { id: 'hall', label: 'town halls', s: 8.6, h: 20.4, solid: [6.0, 5.6] },
  { id: 'airship', label: 'airships', s: 8.6, h: 11.2, sky: true },
  { id: 'glasstower', label: 'glass towers', s: 13.2, h: 60.2, solid: [8.6, 8.6] },
  ...CURIOS.map(c => ({ id: `curio-${c.id}`, label: 'a curio', s: 2.4, h: 5.4, curio: c.id })),
];

const PLANS = {
  high: { name: 'high town', downtown: 5, commercial: 4, market: 1, oldquarter: 3, works: 3, park: 2, gardens: 1, residential: 5 },
  old: { name: 'old town', downtown: 4, commercial: 2, market: 2, oldquarter: 7, works: 2, park: 2, gardens: 1, residential: 4 },
  garden: { name: 'garden town', downtown: 4, commercial: 3, market: 1, oldquarter: 3, works: 1, park: 4, gardens: 3, residential: 5 },
  works: { name: 'harbour works', downtown: 4, commercial: 3, market: 2, oldquarter: 2, works: 6, park: 1, gardens: 1, residential: 5 },
};
export const SKIES = { dawn: 'early mist', noon: 'clear noon', golden: 'golden hour', rain: 'soft rain', dusk: 'lamplight' };
const FIRST = ['Marlow', 'Copper', 'Harrow', 'Saffron', 'Pell', 'Quill', 'Ember', 'Wick', 'Thistle', 'Orrin', 'Fenn', 'Larch', 'Sable', 'Cobalt', 'Juniper', 'Tallow', 'Brindle', 'Sorrel'];
const SECOND = ['Cross', 'Quay', 'Gate', 'Hill', 'Ford', 'Row', 'Bridge', 'End', 'Steps', 'Corner', 'Wharf', 'Green'];

function mix(seed) { let t = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return (t ^ (t >>> 16)) >>> 0; }
// What the menu and the sky need to know about a town, without building it.
export function townInfo(seed) {
  if (!isNewTown(seed)) return { seed, name: seed === HOME_TOWN ? 'Home town' : `Old route ${seed}`, plan: 'the original streets', sky: 'golden', curio: null };
  const h = mix(seed), skies = Object.keys(SKIES), plans = Object.keys(PLANS);
  return { seed, name: `${FIRST[h % FIRST.length]} ${SECOND[(h >>> 5) % SECOND.length]}`, planId: plans[(h >>> 10) % plans.length], plan: PLANS[plans[(h >>> 10) % plans.length]].name,
    sky: skies[(h >>> 14) % skies.length], curio: CURIOS[(h >>> 18) % CURIOS.length].id };
}

export function generateTown(seed, def, TYPES, makeRnd, insideSolid) {
  const info = townInfo(seed);
  for (let attempt = 0; attempt < 40; attempt++) {
    const map = build(seed, def, TYPES, makeRnd((seed * 41 + attempt * 7919) >>> 0), info, insideSolid);
    if (map) return map;
  }
  throw new Error(`Town ${seed} could not be built`);
}

function build(seed, def, TYPES, rnd, info, insideSolid) {
  const R = (a, b) => a + (b - a) * rnd(), pick = a => a[Math.floor(rnd() * a.length)];
  const index = Object.fromEntries(TYPES.map((t, i) => [t.id, i]));
  const N = def.blocks, P = def.pitch, half = N * P / 2, edge = half + def.road / 2;
  const lines = Array.from({ length: N + 1 }, (_, i) => -half + i * P), centres = Array.from({ length: N }, (_, i) => -half + P / 2 + i * P);
  const bh = (P - def.road) / 2, walk = bh - 1.5, inner = bh - 3.3, objects = [], blocks = [];
  const quarter = () => pick([0, 1, 2, 3]) * Math.PI / 2;
  const add = (id, x, z, extra = {}) => {
    const t = TYPES[index[id]];
    const o = { type: index[id], x: +x.toFixed(3), z: +z.toFixed(3), s: +(t.s * R(0.92, 1)).toFixed(3), rot: +R(0, Math.PI * 2).toFixed(3), v: +rnd().toFixed(3), ...extra };
    if (t.mover) o.mover = t.mover;
    objects.push(o); return o;
  };

  // ---- districts: each gathers round its own middle
  const cells = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) cells.push({ i, j, kind: null });
  const square = { i: pick([1, 2, 2, 3]), j: pick([1, 2, 2, 3]) };
  cells.find(c => c.i === square.i && c.j === square.j).kind = 'plaza';
  const take = (kind, n, ci, cj, spread = 0.7) => cells.filter(c => !c.kind).map(c => [Math.hypot(c.i - ci, c.j - cj) + rnd() * spread, c]).sort((a, b) => a[0] - b[0]).slice(0, n).forEach(([, c]) => { c.kind = kind; });
  const plan = PLANS[info.planId], a0 = R(0, Math.PI * 2), at = (turn, r) => [2 + Math.cos(a0 + turn) * r, 2 + Math.sin(a0 + turn) * r];
  take('market', plan.market, square.i, square.j, 0.3);
  take('works', plan.works, ...at(0, 3.2)); take('downtown', plan.downtown, ...at(2.2, 1.5)); take('oldquarter', plan.oldquarter, ...at(4.1, 1.9));
  take('commercial', plan.commercial, square.i, square.j); take('gardens', plan.gardens, ...at(5.2, 2.2), 2.5); take('park', plan.park, ...at(3.2, 2.2), 3); take('residential', 25, 2, 2);

  function packer(cx, cz, lim = inner) {
    const placed = [];
    const free = (x, z, r) => Math.abs(x - cx) <= lim - r * 0.75 && Math.abs(z - cz) <= lim - r * 0.75 && placed.every(p => Math.hypot(p.x - x, p.z - z) >= p.r + r + 0.3);
    const put = (id, n, { near = null, extra = null, keep = null } = {}) => {
      const r0 = TYPES[index[id]].s * 0.85, made = [];
      for (let k = 0; k < n; k++) for (let tries = 0; tries < 60; tries++) {
        const x = near ? near.x + R(-near.r, near.r) : cx + R(-lim, lim), z = near ? near.z + R(-near.r, near.r) : cz + R(-lim, lim);
        if (!free(x, z, r0) || (keep && !keep(x - cx, z - cz))) continue;
        placed.push({ x, z, r: r0 }); made.push(add(id, x, z, extra ? extra(x - cx, z - cz) : {})); break;
      }
      return made;
    };
    const set = (id, dx, dz, r, extra = {}) => { placed.push({ x: cx + dx, z: cz + dz, r }); return add(id, cx + dx, cz + dz, extra); };
    return { put, set, reserve: (dx, dz, r) => placed.push({ x: cx + dx, z: cz + dz, r }) };
  }

  let halls = 0, curioAt = null, landing = null, worksYard = null;
  const curioType = `curio-${info.curio}`;
  const hiding = cells.filter(c => ['oldquarter', 'works', 'residential', 'park'].includes(c.kind) && Math.hypot(c.i - square.i, c.j - square.j) >= 1.4);
  const curioCell = hiding.length ? pick(hiding) : null;
  const airCell = pick(cells.filter(c => c.kind === 'park' && c !== curioCell)) || pick(cells.filter(c => c.kind === 'residential' && c !== curioCell));

  for (const c of cells) {
    const cx = centres[c.i], cz = centres[c.j], kind = c.kind, turn = rnd() < 0.5 ? 1 : 0;
    blocks.push({ cx, cz, kind, half: bh, inner, turn });
    const region = { x0: cx - inner, x1: cx + inner, z0: cz - inner, z1: cz + inner }, wander = () => ({ region }), pk = packer(cx, cz);
    const beds = (n, size, spread, r = 2.4) => { for (let k = 0; k < n; k++) pk.put('flower', size, { near: { x: cx + R(-spread, spread), z: cz + R(-spread, spread), r } }); };
    const hide = () => { if (c === curioCell && !curioAt) curioAt = pk.put(curioType, 1, { extra: () => ({ rot: quarter() }) })[0] || null; };
    if (kind === 'plaza') {
      pk.set('fountain', 0, 0, 3.6);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; pk.set('stall', Math.sin(a) * 15.4, Math.cos(a) * 15.4, 2.3, { rot: +(a + Math.PI).toFixed(3), wake: 2 }); }
      for (const [bx, bz] of [[0, 9], [-6, 12], [6, 12], [0, 14.4], [-9, 5], [9, 5], [-9, -7], [9, -7], [0, -10]]) { const near = { x: cx + bx, z: cz + bz, r: 2.2 }; pk.put('flower', 9, { near }); pk.put('cone', 1, { near }); }
      pk.put('crate', 14, { extra: () => ({ wake: 2 }) }); pk.put('bollard', 14); pk.put('bin', 6); pk.put('hydrant', 3); pk.put('planter', 8); pk.put('sapling', 8); pk.put('bench', 7); pk.put('tree', 4); pk.put('cafe', 5); pk.put('lamp', 6); pk.put('kiosk', 2); pk.put('bicycle', 5);
      pk.put('pigeon', 22, { extra: wander }); pk.put('person', 10, { extra: wander }); pk.put('dog', 3, { extra: wander });
    } else if (kind === 'park') {
      if (c === airCell) landing = pk.set('airship', R(-7, 7), R(-7, 7), 8.8, { rot: quarter(), wake: 4 });
      hide(); pk.put('fountain', c === airCell ? 0 : 1); pk.put('bigtree', 6); pk.put('kiosk', 1); pk.put('tree', 13); pk.put('hedge', 7); pk.put('bench', 7); pk.put('lamp', 4); pk.put('sapling', 10); pk.put('bin', 4); beds(5, 8, 14); pk.put('bicycle', 4);
      pk.put('pigeon', 12, { extra: wander }); pk.put('person', 8, { extra: wander }); pk.put('dog', 5, { extra: wander }); pk.put('cat', 2, { extra: wander });
    } else if (kind === 'gardens') {
      pk.set('fountain', 0, 0, 10.2); const s = pick([[1, 1], [-1, 1], [1, -1], [-1, -1]]); pk.set('greenhouse', s[0] * 13.2, s[1] * 13.2, 4.9, { rot: pick([0, Math.PI / 2]) });
      for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + Math.PI / 16, x = Math.sin(a) * 16.2, z = Math.cos(a) * 16.2; if (Math.hypot(x - s[0] * 13.2, z - s[1] * 13.2) > 7) pk.set('hedge', x, z, 1.3, { rot: +a.toFixed(3) }); }
      pk.put('tree', 7); pk.put('sapling', 8); pk.put('bench', 4); beds(8, 9, 16, 2); pk.put('planter', 6); pk.put('kiosk', 1); pk.put('person', 6, { extra: wander }); pk.put('pigeon', 8, { extra: wander }); pk.put('cat', 2, { extra: wander });
    } else if (kind === 'downtown') {
      const q0 = pick([[-1, -1], [1, -1], [-1, 1], [1, 1]]); pk.set(rnd() < 0.5 ? 'tower' : 'glasstower', q0[0] * 8.4, q0[1] * 8.4, 12.4, { rot: quarter() });
      pk.set('apartment', -q0[0] * 10.5, q0[1] * 10.5, 8.2, { rot: quarter() }); pk.set('apartment', q0[0] * 10.5, -q0[1] * 10.5, 8.2, { rot: quarter() });
      pk.put('kiosk', 2); pk.put('bench', 4); pk.put('tree', 4); pk.put('lamp', 3); pk.put('planter', 7); pk.put('bollard', 10); pk.put('bicycle', 4); pk.put('bin', 3); pk.put('flower', 8); pk.put('person', 6, { extra: wander }); pk.put('pigeon', 4, { extra: wander });
    } else if (kind === 'commercial') {
      const f = pick([[1, 0], [0, 1], [-1, 0], [0, -1]]), place = (id, u, w, r) => pk.set(id, f[0] ? f[0] * w : u, f[0] ? u : f[1] * w, r, { rot: quarter() });
      place('apartment', -10, -9.5, 8.2); place('apartment', 10, -9.5, 8.2); place('shop', -11, 11, 5); place('shop', 11, 11, 5);
      pk.put('cafe', 5); pk.put('kiosk', 1); pk.put('bench', 3); pk.put('lamp', 3); pk.put('tree', 3); pk.put('planter', 6); pk.put('bin', 3); pk.put('flower', 8); pk.put('cone', 3); pk.put('bicycle', 5); pk.put('person', 6, { extra: wander }); pk.put('dog', 1, { extra: wander });
    } else if (kind === 'oldquarter') {
      const hall = !halls && c !== curioCell && ++halls;
      if (hall) { pk.set('hall', 0, -7.5, 8.6, { rot: 0 }); for (const dx of [-12.6, 0, 12.6]) pk.set('townhouse', dx, 12.6, 4.3, { rot: 0 }); }
      else for (const [a, b, r] of [[-1, -1, 2], [0, -1, 2], [1, -1, 2], [-1, 1, 0], [0, 1, 0], [1, 1, 0], [-1, 0, 3], [1, 0, 1]]) if (rnd() > 0.1) pk.set('townhouse', a * 12.7, b * 12.7, 4.3, { rot: r * Math.PI / 2 });
      hide(); pk.put('cafe', 3, { near: { x: cx, z: cz, r: 6 } }); pk.put('tree', 2, { near: { x: cx, z: cz, r: 7 } }); pk.put('lamp', 3); pk.put('planter', 5); pk.put('bicycle', 5); pk.put('crate', 6); pk.put('sapling', 4); beds(3, 7, 14, 2); pk.put('bin', 3); pk.put('kiosk', 1);
      pk.put('cat', 3, { extra: wander }); pk.put('person', 4, { extra: wander }); pk.put('pigeon', 4, { extra: wander });
    } else if (kind === 'works') {
      const s = pick([-1, 1]); pk.set('warehouse', -9.8 * s, -9.4, 8.4, { rot: 0 }); if (rnd() < 0.55) pk.set('warehouse', 9.8 * s, 9.4, 8.4, { rot: Math.PI }); else pk.set('crane', 9 * s, 6, 5, { rot: quarter() });
      if (!worksYard) { worksYard = c; for (const [dx, dz] of [[9, -14], [12.2, -14], [9, -8], [12.2, -8]]) pk.set('container', dx * s, dz, 2.0, { rot: 0, wake: 3 }); }
      hide(); pk.put('container', 6, { extra: () => ({ rot: pick([0, Math.PI / 2]) }) }); pk.put('crate', 18); pk.put('bollard', 10); pk.put('cone', 9); pk.put('hydrant', 3); pk.put('bin', 5); pk.put('lamp', 3); pk.put('bicycle', 3); pk.put('person', 4, { extra: wander }); pk.put('cat', 2, { extra: wander });
    } else if (kind === 'market') {
      const row = turn ? (u, w) => [w, u] : (u, w) => [u, w]; pk.set('townhouse', ...row(-12.4, -13), 4.3, { rot: quarter() }); pk.set('shop', ...row(11.6, -12), 5.4, { rot: turn ? Math.PI / 2 : 0 });
      for (const w of [-2.5, 5.5, 13.5]) for (const u of [-14, -7, 0, 7, 14]) if (rnd() > 0.12) pk.set('stall', ...row(u, w), 2.2, { rot: turn ? Math.PI / 2 : 0 });
      pk.put('crate', 24); pk.put('cafe', 2); pk.put('kiosk', 1); pk.put('lamp', 4); pk.put('bin', 5); pk.put('planter', 4); pk.put('flower', 14); pk.put('bicycle', 5); pk.put('person', 12, { extra: wander }); pk.put('pigeon', 8, { extra: wander }); pk.put('dog', 2, { extra: wander });
    } else {
      if (c === airCell && !landing) landing = pk.set('airship', 0, 0, 8.8, { rot: quarter(), wake: 4 });
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
        if (landing && c === airCell && (Math.abs(a) + Math.abs(b) < 2)) continue; const roll = rnd(); if (roll < 0.12) continue;
        const id = roll < 0.2 ? 'shop' : roll < 0.27 ? 'greenhouse' : 'house'; pk.set(id, a * 12.4 + R(-0.6, 0.6), b * 12.4 + R(-0.6, 0.6), TYPES[index[id]].s * 0.82, { rot: quarter() });
      }
      hide(); pk.put('tree', 4); pk.put('hedge', 5); pk.put('sapling', 7); pk.put('mailbox', 2); pk.put('bin', 2); beds(3, 7, 15, 2); pk.put('flower', 6); pk.put('bigtree', 1); pk.put('bicycle', 2); pk.put('cat', 2, { extra: wander }); pk.put('dog', 1, { extra: wander }); pk.put('person', 2, { extra: wander });
    }

    // Pavement: each district has its own street furniture; people walk laps.
    const per = 8 * walk, along = u => { const side = Math.floor(u / (2 * walk)) % 4, f = (u % (2 * walk)) - walk; return side === 0 ? [cx + f, cz - walk] : side === 1 ? [cx + walk, cz + f] : side === 2 ? [cx - f, cz + walk] : [cx - walk, cz - f]; };
    const street = { works: ['lamp', 'bollard', 'crate', 'bollard', 'hydrant', 'bin'], oldquarter: ['lamp', 'planter', 'bicycle', 'sapling', 'bench', 'bollard'], market: ['lamp', 'crate', 'planter', 'bicycle', 'bench', 'bin'], downtown: ['lamp', 'bollard', 'planter', 'bench', 'bollard', 'sapling', 'bin'] }[kind] || ['lamp', 'sapling', 'bin', 'hydrant', 'sapling', 'bench', 'mailbox', 'planter'];
    let n = Math.floor(rnd() * street.length);
    for (let u = 3.5; u < per - 2; u += 7.0) { const local = u % (2 * walk); if (local < 2.5 || local > 2 * walk - 2.5) continue; const [x, z] = along(u), id = street[n++ % street.length], facing = Math.floor(u / (2 * walk)) * -Math.PI / 2; add(id, x, z, ['bench', 'planter', 'bicycle'].includes(id) ? { rot: +facing.toFixed(3) } : {}); }
    for (let k = 0; k < 4; k++) { const [x, z] = along(R(0, per)); add('pigeon', x, z, { region: { x0: cx - bh, x1: cx + bh, z0: cz - bh, z1: cz + bh } }); }
    for (let k = 0; k < (kind === 'works' ? 3 : 6); k++) { const [x, z] = along(R(0, per)); add('person', x, z, { walk: { cx, cz, w: walk, dir: rnd() < 0.5 ? 1 : -1 } }); }
  }

  for (const [id, count] of [['car', 32], ['van', 11], ['bus', 6]]) for (let k = 0; k < count; k++) {
    const axis = rnd() < 0.5 ? 'x' : 'z', line = Math.floor(rnd() * lines.length), p = lines[Math.floor(rnd() * N)] + R(8, P - 8), dir = rnd() < 0.5 ? 1 : -1, off = 2.5 * dir;
    add(id, axis === 'x' ? p : lines[line] - off, axis === 'x' ? lines[line] + off : p, { road: { axis, line, p, dir } });
  }

  const start = { x: centres[square.i], z: centres[square.j] + 11 };
  const near = id => objects.filter(o => o.type === index[id] && !o.wake && Math.hypot(o.x - start.x, o.z - start.z) <= 115).length;
  const gold = [pick(['tree', 'cafe', 'hedge']), pick(['kiosk', 'stall', 'container']), pick(['house', 'townhouse', 'shop'])];
  if (gold.some(id => !near(id)) || !curioAt || !landing) return null;
  const solids = objects.filter(o => TYPES[o.type].solid);
  if (objects.some(o => solids.some(b => b !== o && insideSolid(b, o.x, o.z)))) return null;
  // Enough food below the top size to reach it, with room to spare.
  const food = objects.reduce((a, o) => a + (o.s <= 9.2 ? 0.1 * o.s * o.s : 0), 0.3);
  if (Math.sqrt(food) < 14 * 1.15) return null;
  const happenings = [
    { tier: 2, text: 'Market day: stalls are setting up in the square' },
    ...(worksYard ? [{ tier: 3, text: 'A barge has unloaded: new containers at the works' }] : []),
    { tier: 4, text: 'An airship is coming in to land', id: objects.indexOf(landing) },
  ];
  return { id: def.id, name: def.name, seed, half, edge, lines, centres, blocks, objects, pitch: P, road: def.road, start, gold, happenings, curio: objects.indexOf(curioAt) };
}
