// Jurassic Jungle: a winding river with fords, clearings joined by trails, and volcanoes that wake as the hole grows.
export const GLADE = { start: 0, meadow: 1, wallow: 2, bones: 3 };
const river = (g, z) => g.b + g.a * Math.sin(z / g.l + g.ph);
const segD = (s, x, z) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };
const trail = (g, x, z) => Math.min(99, ...g.segs.map(s => segD(s, x, z)));

export const jurassic = {
  id: 'jurassic', noun: 'valley', homeSky: 'noon',
  skies: { mist: 'morning mist', noon: 'tall sun', amber: 'amber evening', rain: 'warm rain', fireflies: 'firefly dusk' },
  plans: { fern: { name: 'fern valley', ferns: 200, trees: 66, herd: 24, tri: 38, stego: 32, crags: 16 }, herd: { name: 'herd country', ferns: 150, trees: 46, herd: 40, tri: 58, stego: 44, crags: 14 }, fire: { name: 'fire country', ferns: 160, trees: 52, herd: 26, tri: 44, stego: 36, crags: 34 } },
  first: ['Moss', 'Ember', 'Cycad', 'Heron', 'Tawny', 'Bracken', 'Amber', 'Fernlight', 'Cinder', 'Longwater', 'Greenstone', 'Mistral', 'Tallow', 'Saffron'], second: ['Valley', 'Reach', 'Basin', 'Hollow', 'Ford', 'Glade', 'Canopy', 'Range', 'Falls', 'Delta'],
  curios: [{ id: 'amber', name: 'the Amber Drop' }, { id: 'ammonite', name: 'the Great Ammonite' }, { id: 'compass', name: 'the Lost Compass' }, { id: 'trilobite', name: 'the Gold Trilobite' }],
  types: [
    { id: 'fiddlehead', label: 'fern curls', s: 0.3, h: 0.75 }, { id: 'beetle', label: 'jewel beetles', s: 0.36, h: 0.3, mover: 'animal' }, { id: 'toadstool', label: 'toadstools', s: 0.5, h: 0.65 }, { id: 'gourd', label: 'jungle fruit', s: 0.62, h: 0.8 }, { id: 'compy', label: 'little runners', s: 0.6, h: 0.85, mover: 'animal' },
    { id: 'ginger', label: 'flame flowers', s: 1.3, h: 1.9 }, { id: 'log', label: 'fallen logs', s: 1.7, h: 1.0 }, { id: 'treefern', label: 'tree ferns', s: 2.6, h: 5.4 }, { id: 'parasaur', label: 'crested duckbills', s: 3.0, h: 4.4, mover: 'animal' },
    { id: 'kapok', label: 'umbrella trees', s: 5.0, h: 12.5 }, { id: 'crag', label: 'mossy crags', s: 4.6, h: 4.8, solid: [2.9, 2.9] }, { id: 'ribcage', label: 'ancient skeletons', s: 8.2, h: 6.4 },
  ],
  gold: [['fern', 'log', 'ginger'], ['triceratops', 'treefern'], ['stegosaurus', 'crag']],
  homeGeo: { a: 15, b: -22, l: 28, ph: 0, fx: 1, fz: 1, old: 1, fords: [-72, 0, 72], vol: [[-82, -80], [82, -80], [-82, 80], [82, 80]], sites: [[50, 40, 14, 0], [40, -32, 20, 1], [-76, 4, 20, 1], [16, 96, 15, 2]], segs: [[50, 40, 40, -32], [50, 40, -22, 0], [-22, 0, -76, 4], [50, 40, 16, 96]] },
  shape(R, pick) {
    const n1 = v => +v.toFixed(1), g = { a: n1(R(9, 19)), b: n1(R(-24, 24)), l: n1(R(20, 34)), ph: +R(0, 6.28).toFixed(3), fx: pick([1, -1]), fz: pick([1, -1]) }; g.fords = [n1(R(-86, -58)), n1(R(-14, 14)), n1(R(58, 86))];
    const side = g.b >= 0 ? -1 : 1, z0 = n1(R(-18, 18)), start = [n1(river(g, z0) + side * R(24, 32)), z0, 13, 0], far = (x, z, a, d) => a.every(q => Math.hypot(q[0] - x, q[1] - z) > d); g.sites = [start]; g.vol = [];
    for (let n = 0; n < 900 && g.vol.length < 4; n++) { const a = R(0, 6.28), q = R(60, 108), x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(x - river(g, z)) > 30 && far(x, z, g.vol, n < 500 ? 78 : 60) && far(x, z, g.sites, 58)) g.vol.push([n1(x), n1(z)]); }
    [1, 1, 2, 1, 3, 2, 1].forEach(k => { for (let n = 0; n < 400; n++) { const r = k === 1 ? R(15, 22) : k === 3 ? 15 : R(9, 13), x = R(-108, 108), z = R(-108, 108); if (Math.hypot(x, z) < 116 - r * 0.4 && Math.abs(x - river(g, z)) > r + 7 && far(x, z, g.vol, r + 21) && g.sites.every(q => Math.hypot(q[0] - x, q[1] - z) > r + q[2] + 9)) { g.sites.push([n1(x), n1(z), n1(r), k]); break; } } });
    // Trails: from the start to its three nearest clearings, then clearing to nearest clearing.
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), S = g.sites, link = (a, b) => [a[0], a[1], b[0], b[1]]; g.segs = S.slice(1).sort((a, b) => d(a, start) - d(b, start)).slice(0, 3).map(q => link(start, q));
    S.slice(1).forEach(a => { const b = S.slice(1).filter(q => q !== a).sort((p, q) => d(a, p) - d(a, q))[0]; if (b && !g.segs.some(s => (s[0] === b[0] && s[2] === a[0]) || (s[0] === a[0] && s[2] === b[0])) && g.segs.length < 9) g.segs.push(link(a, b)); }); return g;
  },
  start: g => ({ x: g.sites[0][0], z: g.sites[0][1] }),
  land: (g, x, z) => (x * x) / (134 * 134) + (z * z) / (132 * 132) < 1 && (Math.abs(x - river(g, z)) > 7.4 || g.fords.some(b => Math.abs(z - b) < 5)),
  tone(g, x, z) { if ((x * x) / (135 * 135) + (z * z) / (133 * 133) > 1) return '#2c5a38'; if (Math.abs(x - river(g, z)) < 7.4) return g.fords.some(b => Math.abs(z - b) < 5) ? '#c2ab74' : '#3f9f93'; if (g.vol.some(v => Math.hypot(x - v[0], z - v[1]) < 22)) return '#5b4a50'; const s = g.sites.find(q => Math.hypot(x - q[0], z - q[1]) < q[2]); if (s) return ['#c9a468', '#9cc25a', '#8a6a48', '#d8c79a'][s[3]]; return trail(g, x, z) < 2.6 ? '#b8935c' : '#4f8a45'; },
  build(L, g, plan, info, start) {
    const { R, pick, put, scatter, snacks, turn, near } = L, of = k => g.sites.filter(s => s[3] === k), at = (k, m = 0) => { const a = of(k); return a.length ? () => { const s = pick(a); return near(s[0], s[1], s[2] + m)(); } : L.anywhere(110); };
    const bank = (d0, d1) => () => { const z = R(-118, 118); return [river(g, z) + pick([-1, 1]) * R(d0, d1), z]; }, open = (x, z) => g.sites.some(s => Math.hypot(x - s[0], z - s[1]) < s[2]) || trail(g, x, z) < 3, ash = (x, z) => g.vol.some(v => Math.hypot(x - v[0], z - v[1]) < 21);
    // Plants keep off the trails, the clearings and the warm ground.
    const wild = (m = 126) => () => { for (let n = 0; n < 30; n++) { const [x, z] = L.anywhere(m)(); if (!open(x, z) && !ash(x, z)) return [x, z]; } return [999, 0]; }, foot = (d0, d1) => () => { const v = pick(g.vol), a = R(0, 6.28), q = R(d0, d1); return [v[0] + Math.cos(a) * q, v[1] + Math.sin(a) * q]; };
    for (const [x, z] of g.vol) L.add('volcano', x, z, { rot: turn() });
    for (const [x, z] of of(3)) put('ribcage', x, z, { rot: turn() }); scatter('ribcage', 2, L.anywhere(108), () => ({ rot: turn() }), { tries: 200 });
    scatter(`curio-${info.curio}`, 1, () => { const [x, z] = L.anywhere(112)(); return Math.hypot(x - start.x, z - start.z) > 55 ? [x, z] : [999, 0]; }, () => ({ rot: turn() }), { tries: 400 });
    scatter('crag', plan.crags, () => R(0, 1) < 0.5 ? foot(19, 34)() : wild(120)(), () => ({ rot: turn() })); scatter('longneck', 8, at(1, 6), {}, { tries: 200 }); scatter('longneck', 5, bank(16, 34), {}, { tries: 200 });
    // A herd that comes to the river later on, and two more long-necks after it.
    const ford = pick(g.fords), meet = [river(g, ford) + pick([-1, 1]) * 24, ford], herd = scatter('parasaur', 14, near(meet[0], meet[1], 24), { wake: 3 }, { tries: 200 }); scatter('longneck', 2, near(meet[0], meet[1], 34), { wake: 5 }, { tries: 200 });
    snacks('spore', 32); snacks('fiddlehead', 10);
    scatter('kapok', plan.trees, wild(122), {}, { tries: 90 }); scatter('stegosaurus', plan.stego, () => R(0, 1) < 0.35 ? at(1, 4)() : L.anywhere(120)()); scatter('triceratops', plan.tri, () => R(0, 1) < 0.5 ? at(1, 4)() : L.anywhere(122)()); scatter('parasaur', plan.herd, () => R(0, 1) < 0.5 ? bank(9, 30)() : at(1, 6)());
    scatter('treefern', 92, () => R(0, 1) < 0.35 ? bank(8, 20)() : wild()()); scatter('boulder', 74, () => R(0, 1) < 0.6 ? foot(14.5, 30)() : bank(8, 12)()); scatter('fern', plan.ferns, wild()); scatter('log', 54, wild(), () => ({ rot: turn() })); scatter('ginger', 100, () => R(0, 1) < 0.4 ? bank(8, 18)() : wild()());
    scatter('raptor', 84, () => R(0, 1) < 0.6 ? at(1, 8)() : L.anywhere(124)()); scatter('compy', 90, () => R(0, 1) < 0.5 ? at(2, 8)() : L.anywhere(124)()); scatter('compy', 14, bank(9, 30), { wake: 2 }); scatter('cycad', 260, wild()); scatter('gourd', 130, wild());
    scatter('fossil', 90, at(3, 6)); scatter('fossil', 150, foot(14, 32)); scatter('fossil', 60, bank(8, 13)); const beds = Array.from({ length: 34 }, () => wild(122)()); scatter('toadstool', 190, k => { const b = beds[k % 34]; return [b[0] + R(-3, 3), b[1] + R(-3, 3)]; });
    scatter('fiddlehead', 270, () => R(0, 1) < 0.4 ? bank(7.8, 16)() : wild()()); scatter('beetle', 90, L.anywhere(124)); const drop = Array.from({ length: 50 }, () => L.anywhere(122)()); scatter('spore', 520, k => { const c = drop[k % 50]; return k % 3 ? [c[0] + R(-4.5, 4.5), c[1] + R(-4.5, 4.5)] : L.anywhere(126)(); });
    return { happenings: [{ tier: 2, text: 'The volcanoes stir: the cracks begin to glow' }, { tier: 3, text: herd.length ? 'A herd of duckbills has come down to the river' : 'The ground is warming' }, { tier: 5, text: 'The valley glows: the volcanoes are wide awake' }] };
  },
};
export const jungleRiver = river;
