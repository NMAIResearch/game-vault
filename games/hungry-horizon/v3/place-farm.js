// Riverside Farm: an eight by eight patchwork of fields round a winding river, different each time. The year turns as the
// hole grows: spring, summer, harvest, then snow.
export const FIELD = { wheat: 0, veg: 1, pasture: 2, orchard: 3, lavender: 4, plough: 5, yard: 6 };
const C = 34, river = (g, z) => g.b + g.a * Math.sin(z / g.l + g.ph), cellOf = v => Math.floor((v + 136) / C), mid = i => -136 + C * (i + 0.5);

export const farm = {
  id: 'farm', noun: 'farm', homeSky: 'noon',
  skies: { dew: 'dewy morning', noon: 'high noon', amber: 'amber evening', shower: 'passing shower', lantern: 'lantern light' },
  plans: { dairy: { name: 'dairy farm', mix: [2, 2, 2, 2, 0, 1, 3, 4], cows: 86, sheep: 120, trees: 110 }, orchard: { name: 'cider orchards', mix: [3, 3, 3, 1, 2, 4, 0, 3], cows: 46, sheep: 90, trees: 210 }, grain: { name: 'grain farm', mix: [0, 0, 0, 5, 1, 2, 3, 4], cows: 52, sheep: 90, trees: 120 } },
  first: ['Barley', 'Willow', 'Drover', 'Millrace', 'Hazel', 'Otter', 'Linnet', 'Damson', 'Teasel', 'Plover', 'Foxglove', 'Clover', 'Bramble', 'Harrow'], second: ['Meadows', 'Hollow', 'Acre', 'Mill', 'Croft', 'Weir', 'Holt', 'Grange', 'Bank', 'Leas'],
  curios: [{ id: 'weathercock', name: 'the Weathercock' }, { id: 'plough', name: 'the Iron Plough' }, { id: 'press', name: 'the Cider Press' }, { id: 'ram', name: 'the Stone Ram' }],
  types: [
    { id: 'sheaf', label: 'wheat sheaves', s: 0.5, h: 1.0 }, { id: 'churn', label: 'milk churns', s: 0.42, h: 0.85 }, { id: 'pumpkin', label: 'pumpkins', s: 0.46, h: 0.55 }, { id: 'beehive', label: 'beehives', s: 0.62, h: 1.15 }, { id: 'scarecrow', label: 'scarecrows', s: 0.78, h: 2.1 },
    { id: 'trough', label: 'troughs', s: 1.3, h: 0.85 }, { id: 'cow', label: 'cows', s: 1.7, h: 1.75, mover: 'animal' }, { id: 'well', label: 'wells', s: 2.3, h: 3.7 }, { id: 'logpile', label: 'log piles', s: 2.4, h: 1.7 }, { id: 'haycart', label: 'hay carts', s: 2.6, h: 3.2, solid: [1.2, 1.9] }, { id: 'farmhouse', label: 'farmhouses', s: 4.8, h: 8.4, solid: [3.3, 2.6] },
  ],
  gold: [['hay', 'tree', 'trough'], ['tractor', 'haycart', 'bigtree'], ['barn', 'farmhouse']],
  homeGeo: { a: 15, b: 0, l: 32, ph: 0, fx: 1, fz: 1, br: [-72, 0, 72], cells: null },
  shape(R, pick) { return { a: +R(9, 20).toFixed(2), b: +R(-22, 22).toFixed(2), l: +R(20, 38).toFixed(2), ph: +R(0, 6.28).toFixed(3), fx: pick([1, -1]), fz: pick([1, -1]), br: [-68, 0, 68], cells: [] }; },
  start(g) { const s = g.b >= 0 ? -1 : 1; g.home = [s < 0 ? 2 : 5, 4]; return { x: mid(g.home[0]), z: mid(g.home[1]) }; },
  land: (g, x, z) => Math.abs(x) < 134 && Math.abs(z) < 134 && (Math.abs(x - river(g, z)) > 8 || g.br.some(b => Math.abs(z - b) < 4.6)),
  tone(g, x, z) { if (Math.abs(x) > 134 || Math.abs(z) > 134) return '#6f8a52'; if (Math.abs(x - river(g, z)) < 8) return g.br.some(b => Math.abs(z - b) < 5) ? '#a9794f' : '#4aa3b8'; return ['#e3bd58', '#7f9a4a', '#8fbf62', '#6fa556', '#a58bc8', '#a07850', '#cdb893'][Math.floor(g.cells[cellOf(x) * 8 + cellOf(z)])]; },
  build(L, g, plan, info, start) {
    const { R, pick, put, scatter, snacks, turn, near } = L, F = FIELD;
    // Which crop grows where. Farmyards stand apart from each other.
    const yards = []; for (let n = 0; n < 300 && yards.length < 11; n++) { const y = [Math.floor(R(0, 8)), Math.floor(R(0, 8))]; if ((y[0] !== g.home[0] || y[1] !== g.home[1]) && Math.abs(mid(y[0]) - river(g, mid(y[1]))) > 24 && yards.every(q => Math.max(Math.abs(q[0] - y[0]), Math.abs(q[1] - y[1])) > 1)) yards.push(y); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g.cells.push((yards.some(y => y[0] === i && y[1] === j) ? F.yard : i === g.home[0] && j === g.home[1] ? F.veg : pick(plan.mix)) + (L.rnd() < 0.5 ? 0.5 : 0));
    const of = k => { const a = []; g.cells.forEach((c, n) => { if (Math.floor(c) === k) a.push([mid(Math.floor(n / 8)), mid(n % 8), c % 1 > 0.2]); }); return a.length ? a : [[mid(1), mid(1), false]]; };
    // Somewhere in a field of this kind; rows: spaced lines to stand on.
    const at = (k, m = 15, rows = 0) => { const a = of(k); return () => { const [cx, cz, t] = pick(a), u = rows ? (Math.round(R(-m, m) / rows) + 0) * rows + R(-0.12, 0.12) : R(-m, m), v = R(-m, m); return t ? [cx + v, cz + u] : [cx + u, cz + v]; }; };
    yards.forEach(([i, j], n) => { const cx = mid(i), cz = mid(j), o = { tries: 50 }; if (n < 4) put('granary', cx + R(-2, 2), cz - 2, { rot: turn() }); else { scatter('windmill', 2, near(cx, cz, 12), () => ({ rot: turn() }), o); } scatter('barn', 3, near(cx, cz, 15), () => ({ rot: turn() }), o); scatter('farmhouse', 2, near(cx, cz, 16), () => ({ rot: turn() }), o); });
    scatter('windmill', 3, L.anywhere(118), () => ({ rot: turn() }), { tries: 200 });
    scatter(`curio-${info.curio}`, 1, () => { const [x, z] = L.anywhere(115)(); return Math.hypot(x - start.x, z - start.z) > 60 ? [x, z] : [999, 0]; }, () => ({ rot: turn() }), { tries: 300 });
    // Carts and big things keep to the lanes and field edges, so the crops stay open.
    const edge = (m = 128) => () => { const a = -136 + C * Math.floor(R(1, 8)) + pick([-1, 1]) * R(5.4, 7.5), b = R(-m, m); return L.rnd() < 0.5 ? [a, b] : [b, a]; };
    scatter('barn', 26, edge(), () => ({ rot: turn() })); scatter('farmhouse', 34, edge(), () => ({ rot: turn() })); scatter('bigtree', 30, edge()); scatter('tractor', 26, edge(), () => ({ rot: 0 })); scatter('haycart', 24, edge(), () => ({ rot: turn() })); scatter('well', 12, edge(), {});
    scatter('logpile', 16, edge(), () => ({ rot: turn(), wake: 5 })); snacks('carrot', 34); snacks('cabbage', 8);
    for (let i = 1; i < 8; i++) for (let j = 0; j < 8; j++) for (const flip of [0, 1]) if (L.rnd() < 0.42) for (const d of [-11, -7.4, -3.8, 3.8, 7.4, 11]) { const a = -136 + C * i + (i % 2 ? 0 : 3.1), b = mid(j) + d; put('hedge', flip ? b : a, flip ? a : b, { rot: flip ? 0 : +(Math.PI / 2).toFixed(3) }); }
    scatter('tree', plan.trees, () => { const a = of(F.orchard), [cx, cz] = pick(a); return [cx + (Math.floor(R(0, 6)) - 2.5) * 5.2 + R(-0.4, 0.4), cz + (Math.floor(R(0, 6)) - 2.5) * 5.2 + R(-0.4, 0.4)]; }); scatter('tree', 34, edge());
    scatter('hay', 90, at(F.wheat), () => ({ rot: turn(), wake: 2 })); scatter('hay', 42, at(F.pasture), () => ({ rot: turn() })); scatter('hay', 26, at(F.yard), () => ({ rot: turn() }));
    scatter('cow', plan.cows, at(F.pasture)); scatter('sheep', plan.sheep, at(F.pasture)); scatter('trough', 34, at(F.pasture, 14), () => ({ rot: turn() }));
    scatter('scarecrow', 30, () => L.rnd() < 0.5 ? at(F.veg, 13)() : at(F.wheat, 13)()); scatter('beehive', 70, () => L.rnd() < 0.6 ? at(F.orchard)() : at(F.lavender)()); scatter('mailbox', 26, edge()); scatter('lamp', 46, edge(), () => ({ rot: turn() }));
    scatter('person', 78, () => pick([at(F.yard), at(F.veg), at(F.orchard), edge()])()); scatter('chicken', 100, () => L.rnd() < 0.7 ? at(F.yard)() : edge()()); scatter('churn', 84, () => L.rnd() < 0.6 ? at(F.yard)() : at(F.pasture)());
    scatter('sheaf', 170, at(F.wheat, 14.5, 2.8)); scatter('cabbage', 250, at(F.veg, 14.5, 2.4)); scatter('carrot', 330, at(F.veg, 14.5, 2.4)); scatter('flower', 200, at(F.lavender, 14.5, 1.9)); scatter('flower', 110, L.anywhere(128)); scatter('sapling', 110, edge());
    scatter('pumpkin', 70, () => L.rnd() < 0.6 ? at(F.plough)() : at(F.veg)(), { wake: 4 }); scatter('crate', 60, at(F.orchard), { wake: 4 });
    return { happenings: [{ tier: 2, text: 'Summer: the wheat is ripe and the hay is baled' }, { tier: 4, text: 'Harvest: apples are crated and the pumpkins are in' }, { tier: 5, text: 'First snow: the winter logs are stacked' }] };
  },
};
