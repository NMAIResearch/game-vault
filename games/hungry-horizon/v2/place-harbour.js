// Sunny Harbour: a coast that bends differently each time, a beach, a boardwalk, a village behind it, piers and a bay
// whose tide goes out as the hole grows.
const coast = (g, z) => g.a + g.b * z * z + g.s * Math.sin(z / g.l + g.ph);
const inland = (g, x, z) => Math.min(coast(g, z) - x, (1 - Math.hypot(x / 135, z / 133)) * 133);
const onPier = (g, x, z) => g.piers.some(([pz, len]) => Math.abs(z - pz) < 3.4 && x > coast(g, pz) - 3 && x < coast(g, pz) + len);
const onBar = (g, x, z) => g.bars.some(([bx, bz, rx, rz]) => Math.hypot((x - bx) / rx, (z - bz) / rz) < 1);

export const harbour = {
  id: 'harbour', noun: 'coast', homeSky: 'summer',
  skies: { haze: 'sea haze', summer: 'high summer', regatta: 'evening sail', squall: 'passing squall', moonlit: 'moonlit tide' },
  plans: { cove: { name: 'fishing cove', huts: 26, cottages: 54, boats: 62, nets: 26, sun: 60 }, resort: { name: 'bathing resort', huts: 54, cottages: 36, boats: 36, nets: 12, sun: 104 }, yard: { name: 'boatyard bay', huts: 32, cottages: 42, boats: 80, nets: 22, sun: 56 } },
  first: ['Gannet', 'Saltmarsh', 'Tern', 'Kittiwake', 'Oyster', 'Halyard', 'Marram', 'Spindrift', 'Curlew', 'Pilot', 'Limpet', 'Anchor', 'Shingle', 'Petrel'], second: ['Cove', 'Sands', 'Haven', 'Strand', 'Point', 'Reach', 'Bar', 'Landing', 'Head', 'Bight'],
  curios: [{ id: 'bell', name: "the Ship's Bell" }, { id: 'sextant', name: 'the Sextant' }, { id: 'figurehead', name: 'the Figurehead' }, { id: 'bottle', name: 'the Message Bottle' }],
  types: [
    { id: 'rope', label: 'coils of rope', s: 0.28, h: 0.35 }, { id: 'lobsterpot', label: 'lobster pots', s: 0.5, h: 0.6 }, { id: 'barrel', label: 'barrels', s: 0.62, h: 1.0 }, { id: 'deckchair', label: 'deckchairs', s: 0.78, h: 1.1 },
    { id: 'rowboat', label: 'rowing boats', s: 1.7, h: 0.9 }, { id: 'netrack', label: 'net racks', s: 2.4, h: 2.9 }, { id: 'pine', label: 'coast pines', s: 2.6, h: 6.6 }, { id: 'cottage', label: 'cottages', s: 4.8, h: 7.6, solid: [3.1, 2.7] }, { id: 'wreck', label: 'an old wreck', s: 8.6, h: 7.4 },
  ],
  gold: [['parasol', 'rowboat'], ['kiosk', 'netrack', 'pine'], ['beachhut', 'cottage']],
  homeGeo: { a: 28, b: 0.004, s: 0, l: 40, ph: 0, fx: 1, fz: 1, piers: [], bars: [], old: 1 },
  shape(R, pick) {
    const g = { a: +R(18, 34).toFixed(2), b: +R(0.0022, 0.0046).toFixed(5), s: +R(3, 11).toFixed(2), l: +R(17, 30).toFixed(2), ph: +R(0, 6.28).toFixed(3), fx: pick([1, -1]), fz: pick([1, -1]) };
    const pz = R(-46, -20); g.piers = [[+pz.toFixed(1), +R(18, 27).toFixed(1)], [+(pz + R(48, 78)).toFixed(1), +R(16, 26).toFixed(1)]];
    const mid = (g.piers[0][0] + g.piers[1][0]) / 2; g.bars = [[mid, 9.5, 13], [g.piers[0][0] - 24, 8, 12], [g.piers[1][0] + 22, 8, 11]].map(([z, rx, rz]) => [+(coast(g, z) + rx + 5.5).toFixed(2), +z.toFixed(2), rx, rz]);
    return g;
  },
  start: g => ({ x: coast(g, 6) - 9, z: 6 }),
  land: (g, x, z) => inland(g, x, z) > 0 || onPier(g, x, z) || onBar(g, x, z),
  tone(g, x, z) { const d = inland(g, x, z); return onPier(g, x, z) ? '#a9794f' : onBar(g, x, z) ? '#7fc4bd' : d < 0 ? '#2f9aa8' : d < 15 ? '#f0d9a0' : d < 19.5 ? '#b98a5c' : d < 74 ? '#dcb98e' : '#8fb56a'; },
  build(L, g, plan, info) {
    const { R, pick, put, scatter, snacks, turn } = L, c = z => coast(g, z), dry = (x, z) => inland(g, x, z) > 0.4, wet = (x, z) => inland(g, x, z) < -1.2 && !onPier(g, x, z) && !onBar(g, x, z);
    const band = (d0, d1, zr = 120) => () => { const z = R(-zr, zr); return [c(z) - R(d0, d1), z]; }, only = { on: dry }, face = Math.PI / 2;
    // Landmarks: a lighthouse on each headland and one on the hill, the liner at its berth in the bay.
    scatter('lighthouse', 3, k => [k === 2 ? R(-108, -90) : R(-30, 6), k === 2 ? R(-34, 34) : (k ? 1 : -1) * R(92, 104)], { rot: face }, { ...only, tries: 300 });
    L.add('liner', 100, 0, { rot: 0 });
    for (let n = 0; n < 16; n++) { const a = n * Math.PI / 8; L.add('dinghy', 96 + Math.cos(a) * 16, Math.sin(a) * 70, { rot: 0, route: { a, cx: 96, cz: 0, rx: 16, rz: 70 } }); }
    // What the tide uncovers, first at Pothole size.
    const wreck = put('wreck', g.bars[0][0], g.bars[0][1], { rot: 0.5, wake: 4 }, { on: () => true });
    g.bars.forEach(([bx, bz, rx, rz], i) => { const at = () => { const a = R(0, 6.28), q = Math.sqrt(R(0, 0.72)); return [bx + Math.cos(a) * q * rx, bz + Math.sin(a) * q * rz]; }, on = { on: (x, z) => onBar(g, x, z) }, w = 2 + i; if (i) { scatter('rowboat', 3, at, { wake: w }, on); scatter('barrel', 5, at, { wake: w }, on); } scatter('lobsterpot', 7, at, { wake: w }, on); scatter('shell', 16, at, { wake: w }, on); });
    // The curio stands somewhere quiet, well away from the start.
    scatter(`curio-${info.curio}`, 1, () => { const z = R(-95, 95); return [c(z) - R(30, 95), z]; }, () => ({ rot: turn() }), { ...only, tries: 300 });
    snacks('shell', 30); snacks('rope', 10);
    // Boathouses at the water's edge behind the beach, huts in a row along the boardwalk, cottages on two lanes.
    scatter('boathouse', 16, k => { const z = -112 + k * 15 + R(-4, 4); return [c(z) - pick([33, 66, 92]) - R(0, 5), z]; }, () => ({ rot: face }), { ...only, tries: 120 });
    scatter('beachhut', plan.huts, k => { const z = -118 + (k % 27) * 9.1 + R(-0.4, 0.4); return [c(z) - (k < 27 ? 25.6 : 36), z]; }, () => ({ rot: face }), { ...only, tries: 6 });
    scatter('cottage', plan.cottages, k => { const z = R(-112, 112); return [c(z) - pick([40, 52.5, 63.5, 75]) + R(-0.5, 0.5), z]; }, () => ({ rot: face + pick([0, Math.PI]) }), { ...only, tries: 90 });
    for (const [pz, len] of g.piers) { const x0 = c(pz), on = { on: (x, z) => onPier(g, x, z) }; for (let x = x0; x < x0 + len - 2; x += 7) put('lamp', x, pz + 2.2, { rot: Math.PI }, on); scatter('bench', 2, () => [x0 + R(4, len - 4), pz - 1.6], { rot: 0 }, on); for (const id of ['barrel', 'lobsterpot', 'rope']) scatter(id, 5, () => [x0 + R(1, len - 1), pz + R(-2.6, 2.6)], {}, on); scatter('person', 3, () => [x0 + R(1, len - 2), pz + R(-1.6, 1.6)], {}, on); scatter('buoy', 9, () => [x0 + R(3, len + 6), pz + pick([-1, 1]) * R(5, 9)], {}, { on: wet }); }
    for (let z = -120; z <= 120; z += 11) { put('lamp', c(z) - 15.7, z, { rot: face }, only); put('bench', c(z + 5) - 18.7, z + 5, { rot: face }, only); }
    scatter('netrack', plan.nets, band(27, 80), () => ({ rot: turn() }), only); scatter('kiosk', 24, band(21, 72), () => ({ rot: face }), only);
    // The beach: parasols in loose rows, each with deckchairs beside it.
    for (const o of scatter('parasol', plan.sun, band(4.5, 13), {}, { ...only, tries: 90 })) for (const s of [-1, 1]) put('deckchair', o.x + 0.4, o.z + s * 2.65, { rot: +(face + s * 0.2).toFixed(3) }, { ...only, gap: 0 });
    scatter('rowboat', plan.boats, () => { const z = R(-118, 118); return [c(z) - (R(0, 1) < 0.6 ? R(3, 9) : R(24, 82)), z]; }, () => ({ rot: +(face + R(-0.5, 0.5)).toFixed(3) }), only);
    scatter('pine', 74, () => { const z = R(-105, 105); return [Math.min(c(z) - 72, -12) - R(0, 80), z]; }, {}, only); scatter('sapling', 130, band(20, 118), {}, only);
    scatter('barrel', 100, band(20, 78), {}, only); scatter('lobsterpot', 120, band(3, 70), {}, only); scatter('rope', 130, band(2, 60), {}, only); scatter('bin', 46, band(14, 72), {}, only); scatter('buoy', 44, band(-32, -4, 100), {}, { on: wet });
    scatter('person', 120, band(4, 84), {}, only); scatter('crab', 100, band(1.5, 13), {}, only); scatter('shell', 420, band(0.8, 14), {}, only); scatter('shell', 90, band(20, 60), {}, only);
    const beds = Array.from({ length: 34 }, () => band(22, 110)()); scatter('flower', 330, k => { const b = beds[k % 34]; return [b[0] + R(-2.6, 2.6), b[1] + R(-2.6, 2.6)]; }, {}, only); scatter('deckchair', 40, band(15.5, 19), { rot: face }, only);
    return { happenings: [{ tier: 2, text: 'The tide is going out: a sandbar is showing' }, { tier: 3, text: 'The tide drops again: another bar, and what it left behind' }, { tier: 4, text: wreck ? 'Low water: an old wreck stands clear of the bay' : 'Low water: the last bar is dry' }] };
  },
};
export const harbourCoast = coast;
