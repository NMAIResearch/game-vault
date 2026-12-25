// Alien Bloom: an island of banded stone in a sea of cloud, with bright pools, gardens and four towering flowers.
// The bloom spreads as the hole grows, and visitors come down to see it.
export const GARDEN = { start: 0, crystal: 1, lily: 2, village: 3, coil: 4, meadow: 5 };
const shore = (g, x, z) => 128 + g.w * Math.cos(Math.atan2(z, x) * g.n + g.ph) - Math.hypot(x, z);

export const alien = {
  id: 'alien', noun: 'grove', homeSky: 'moons',
  skies: { rose: 'rose dawn', jade: 'jade noon', moons: 'twin moons', pollen: 'pollen fall', aurora: 'long aurora' },
  plans: { garden: { name: 'flower gardens', lilies: 54, nests: 36, crystals: 200, bells: 70, shrooms: 110 }, crystal: { name: 'crystal fields', lilies: 34, nests: 36, crystals: 330, bells: 44, shrooms: 100 }, dome: { name: 'dome country', lilies: 34, nests: 56, crystals: 220, bells: 48, shrooms: 140 } },
  first: ['Violet', 'Lumen', 'Nectar', 'Opal', 'Vesper', 'Corolla', 'Iris', 'Halcyon', 'Mallow', 'Prism', 'Nimbus', 'Lilac', 'Selene', 'Orchid'], second: ['Grove', 'Meadow', 'Garden', 'Terrace', 'Hollow', 'Bloom', 'Isle', 'Drift', 'Spiral', 'Glow'],
  curios: [{ id: 'sphere', name: 'the Singing Sphere' }, { id: 'prism', name: 'the Prism' }, { id: 'starmap', name: 'the Star Map' }, { id: 'glasskey', name: 'the Glass Key' }],
  types: [
    { id: 'dewdrop', label: 'dew beads', s: 0.34, h: 0.55 }, { id: 'puffball', label: 'puffballs', s: 0.5, h: 0.75 }, { id: 'snail', label: 'glass snails', s: 0.62, h: 0.75, mover: 'animal' }, { id: 'glowstalk', label: 'lantern stalks', s: 0.75, h: 2.4 },
    { id: 'reed', label: 'singing reeds', s: 1.2, h: 3.0 }, { id: 'floatstone', label: 'floating stones', s: 1.6, h: 2.3 }, { id: 'bellflower', label: 'bell flowers', s: 2.4, h: 5.0 }, { id: 'strider', label: 'tall striders', s: 2.9, h: 5.0, mover: 'animal' },
    { id: 'corolla', label: 'giant lilies', s: 4.8, h: 4.2 }, { id: 'coil', label: 'spiral horns', s: 8.0, h: 13.5, solid: [3.2, 3.2] },
  ],
  gold: [['mushroom', 'floatstone', 'reed'], ['saucer', 'bellflower'], ['nest', 'corolla']],
  homeGeo: { fx: 1, fz: 1, w: 7, n: 3, ph: 0, old: 1, pools: [[-55, -38, 17], [49, 29, 19], [10, -83, 12]], blooms: [[0, 95], [-95, 10], [85, 65], [55, -78]], sites: [[-15, 35, 12, 0], [-30, 78, 16, 5], [70, -20, 20, 1], [-20, -30, 16, 4]] },
  shape(R, pick) {
    const n1 = v => +v.toFixed(1), g = { fx: pick([1, -1]), fz: pick([1, -1]), w: n1(R(3, 8)), n: pick([3, 4, 5]), ph: +R(0, 6.28).toFixed(3) }, far = (x, z, a, d) => a.every(q => Math.hypot(q[0] - x, q[1] - z) > d + (q.length > 2 ? q[2] : 0));
    g.sites = [[n1(R(-18, 18)), n1(R(-18, 18)), 11, 0]]; g.blooms = []; g.pools = []; const turn = R(0, 6.28); for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2 + R(-0.3, 0.3), r = R(78, 102); g.blooms.push([n1(Math.cos(a) * r), n1(Math.sin(a) * r)]); }
    [1, 2, 3, 4, 5, 2].forEach(k => { for (let n = 0; n < 400; n++) { const r = R(15, 22), a = R(0, 6.28), q = R(30, 116 - r), x = Math.cos(a) * q, z = Math.sin(a) * q; if (far(x, z, g.blooms, r + 15) && far(x, z, g.sites, r + 4)) { g.sites.push([n1(x), n1(z), n1(r), k]); break; } } });
    for (let n = 0; n < 900 && g.pools.length < 6; n++) { const r = R(6.5, n < 400 ? 17 : 10), a = R(0, 6.28), q = R(16, 114 - r), x = Math.cos(a) * q, z = Math.sin(a) * q; if (far(x, z, g.blooms, r + 14) && far(x, z, g.sites, r + 3) && far(x, z, g.pools, r + 6)) g.pools.push([n1(x), n1(z), n1(r)]); } return g;
  },
  start: g => ({ x: g.sites[0][0], z: g.sites[0][1] }),
  land: (g, x, z) => shore(g, x, z) > 1 && g.pools.every(p => Math.hypot(x - p[0], z - p[1]) > p[2]),
  tone(g, x, z) { if (shore(g, x, z) < 0) return '#4b4a86'; if (g.pools.some(p => Math.hypot(x - p[0], z - p[1]) < p[2])) return '#55d6cf'; if (g.blooms.some(p => Math.hypot(x - p[0], z - p[1]) < 12)) return '#ff9ac0'; const s = g.sites.find(q => Math.hypot(x - q[0], z - q[1]) < q[2]); return s ? ['#e8b9cf', '#a9e0d0', '#5f9f9a', '#c9a4d8', '#8f79c8', '#e6a0b0'][s[3]] : '#a873a8'; },
  build(L, g, plan, info, start) {
    const { R, pick, put, scatter, snacks, turn, near } = L, G = GARDEN, at = (k, m = 0) => { const a = g.sites.filter(s => s[3] === k); return a.length ? () => { const s = pick(a); return near(s[0], s[1], s[2] + m)(); } : L.anywhere(112); }, any = (m = 124) => L.anywhere(m);
    const rim = (d0, d1) => () => { const p = pick(g.pools), a = R(0, 6.28), q = p[2] + R(d0, d1); return [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]; }, foot = (d0, d1) => () => { const p = pick(g.blooms), a = R(0, 6.28), q = R(d0, d1); return [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]; };
    for (const [x, z] of g.blooms) L.add('bloom', x, z, { rot: turn() });
    scatter(`curio-${info.curio}`, 1, () => { const [x, z] = any(110)(); return Math.hypot(x - start.x, z - start.z) > 55 ? [x, z] : [999, 0]; }, () => ({ rot: turn() }), { tries: 500 });
    scatter('coil', 4, at(G.coil, 6), {}, { tries: 200 }); scatter('coil', 6, any(112), {}, { tries: 200 }); scatter('spire', 5, at(G.crystal, 6), {}, { tries: 200 }); scatter('spire', 9, any(114), {}, { tries: 200 });
    scatter('nest', 12, at(G.village, 5), () => ({ rot: turn() }), { tries: 200 }); scatter('nest', plan.nests - 12, any(118), () => ({ rot: turn() })); scatter('corolla', 18, at(G.lily, 4), {}, { tries: 120 }); scatter('corolla', plan.lilies - 18, any(118));
    // Visitors: saucers that come down for the bloom.
    const seat = pick(g.sites.slice(1)), guests = scatter('saucer', 7, near(seat[0], seat[1], 34), { wake: 3 }, { tries: 200 });
    snacks('stardust', 32); snacks('dewdrop', 10);
    scatter('saucer', 26, any(118), () => ({ rot: turn() })); scatter('bellflower', plan.bells, () => R(0, 1) < 0.4 ? foot(13, 28)() : any(120)()); scatter('strider', 34, any(116));
    // Mushrooms grow in rings.
    const rings = Array.from({ length: Math.round(plan.shrooms / 9) }, () => [...any(114)(), R(6, 9)]); scatter('mushroom', plan.shrooms, k => { const c = rings[k % rings.length], a = R(0, 6.28); const j = R(-0.8, 0.8); return [c[0] + Math.cos(a) * (c[2] + j), c[1] + Math.sin(a) * (c[2] + j)]; }, {}, { tries: 40 });
    scatter('floatstone', 70, any(122)); scatter('reed', 74, rim(0.6, 6)); scatter('reed', 30, any(122)); scatter('glowstalk', 60, foot(13, 30)); scatter('glowstalk', 76, any(122));
    scatter('blob', 124, any(118)); scatter('snail', 40, rim(1, 14)); scatter('snail', 26, any(120)); scatter('snail', 14, foot(13, 30), { wake: 2 });
    scatter('crystal', 60, at(G.crystal, 3)); const veins = Array.from({ length: 30 }, () => any(118)()); scatter('crystal', plan.crystals - 60, k => { const c = veins[k % 30]; return [c[0] + R(-5, 5), c[1] + R(-5, 5)]; });
    scatter('pod', 90, at(G.meadow, 3)); scatter('pod', 180, any(122)); scatter('puffball', 60, at(G.meadow, 5)); scatter('puffball', 120, any(122)); scatter('puffball', 40, foot(13, 24), { wake: 4 });
    scatter('dewdrop', 170, rim(0.4, 5)); scatter('dewdrop', 110, any(122)); const falls = Array.from({ length: 50 }, () => any(120)()); scatter('stardust', 520, k => { const c = falls[k % 50]; return k % 3 ? [c[0] + R(-4.5, 4.5), c[1] + R(-4.5, 4.5)] : any(124)(); });
    void put; return { happenings: [{ tier: 2, text: 'The bloom begins: light is spreading from the great flowers' }, { tier: 3, text: guests.length ? 'Visitors: saucers are coming down to see the bloom' : 'The gardens are opening' }, { tier: 5, text: 'Full bloom: the whole island is in flower' }] };
  },
};
