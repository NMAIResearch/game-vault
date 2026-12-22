// Moonbase Munch: a ring road round a start yard, joining landing pads, a village, a solar field, a dish array, ice works and
// grow domes, with old craters between. Earth rises as the hole grows: shadows swing round and the base comes to full power.
export const SITE = { yard: 0, pad: 1, village: 2, solar: 3, dish: 4, ice: 5, grow: 6 };
const segD = (s, x, z) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };
const roadD = (g, x, z) => Math.min(...g.segs.map(s => segD(s, x, z)));

export const moonbase = {
  id: 'moonbase', noun: 'base', homeSky: 'noon',
  skies: { firstlight: 'first light', noon: 'lunar noon', earthlight: 'Earthlight', evening: 'long evening', eclipse: 'copper eclipse' },
  plans: { station: { name: 'research station', homes: 58, rovers: 44, solar: 120, drills: 10, domes: 22, rocks: 80 }, mine: { name: 'ice mining camp', homes: 42, rovers: 58, solar: 90, drills: 26, domes: 12, rocks: 130 }, port: { name: 'supply port', homes: 46, rovers: 50, solar: 100, drills: 12, domes: 16, rocks: 90 } },
  first: ['Basalt', 'Umbra', 'Halo', 'Perigee', 'Gibbous', 'Silver', 'Lantern', 'Meridian', 'Crescent', 'Pumice', 'Zenith', 'Quartz', 'Feldspar', 'Nocturne'], second: ['Station', 'Rim', 'Outpost', 'Relay', 'Landing', 'Basin', 'Ridge', 'Camp', 'Works', 'Terrace'],
  curios: [{ id: 'sandglass', name: 'the Moondust Glass' }, { id: 'hare', name: 'the Moon Hare' }, { id: 'footprint', name: 'the First Footprint' }, { id: 'orrery', name: 'the Orrery' }],
  types: [
    { id: 'beacon', label: 'guide lights', s: 0.3, h: 0.95 }, { id: 'icecore', label: 'ice cores', s: 0.5, h: 0.9 }, { id: 'toolcase', label: 'tool cases', s: 0.62, h: 0.62 }, { id: 'probe', label: 'survey robots', s: 0.78, h: 1.1, mover: 'animal' },
    { id: 'mast', label: 'floodlights', s: 1.1, h: 5.4 }, { id: 'cargo', label: 'cargo pods', s: 1.3, h: 1.7 }, { id: 'boulder', label: 'boulders', s: 1.6, h: 1.6 }, { id: 'drill', label: 'ice drills', s: 2.8, h: 6.6 }, { id: 'growdome', label: 'grow domes', s: 3.0, h: 3.3 },
    { id: 'fueltank', label: 'fuel tanks', s: 4.6, h: 5.4, solid: [3.0, 2.4] }, { id: 'lander', label: 'supply landers', s: 5.0, h: 7.6, sky: true }, { id: 'hangar', label: 'rover hangars', s: 8.2, h: 6.2, solid: [4.6, 5.2] },
  ],
  gold: [['solar', 'cargo', 'boulder'], ['rover', 'growdome'], ['habitat', 'fueltank']],
  homeGeo: { fx: 1, fz: 1, old: 1, nodes: [[-18, 35, 12, 0], [-90, -80, 17, 1], [75, -90, 17, 1], [-90, 15, 17, 1], [85, 90, 17, 1]], segs: [[-18, 35, -90, 15], [-90, 15, -90, -80], [-90, -80, 75, -90], [-18, 35, 85, 90], [85, 90, 108, 0], [108, 0, 75, -90], [-18, 35, -10, -84]], craters: [[-62, -34, 18], [35, -65, 21], [62, 45, 16], [-65, 72, 13]] },
  shape(R, pick) {
    const S = SITE, kinds = [S.pad, S.pad, S.village, S.solar, S.dish, S.ice, S.grow]; for (let i = 6; i > 0; i--) { const j = Math.floor(R(0, i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const n1 = v => +v.toFixed(1), turn = R(0, 6.28), nodes = [[n1(R(-16, 16)), n1(R(-16, 16)), 12, 0]];
    kinds.forEach((k, i) => { const a = turn + i * Math.PI * 2 / 7 + R(-0.13, 0.13), r = R(82, 101); nodes.push([n1(Math.cos(a) * r), n1(Math.sin(a) * r), k === S.pad ? 17 : 24, k]); });
    const join = (a, b) => [nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1]], segs = [1, 2, 3, 4, 5, 6, 7].map(i => join(i, i % 7 + 1)), o = pick([0, 1, 2]); segs.push(join(0, 1 + o), join(0, 3 + o), join(0, 5 + (o + 1) % 3));
    const craters = []; for (let n = 0; n < 900 && craters.length < 6; n++) { const r = R(9, n < 400 ? 20 : 13), a = R(0, 6.28), q = R(20, 124 - r), x = Math.cos(a) * q, z = Math.sin(a) * q; if (segs.every(s => segD(s, x, z) > r + 7) && nodes.every(m => Math.hypot(m[0] - x, m[1] - z) > r + (m[2] < 20 ? m[2] + 4 : 20)) && craters.every(c => Math.hypot(c[0] - x, c[1] - z) > r + c[2] + 5)) craters.push([n1(x), n1(z), n1(r)]); }
    return { fx: pick([1, -1]), fz: pick([1, -1]), nodes, segs, craters };
  },
  start: g => ({ x: g.nodes[0][0], z: g.nodes[0][1] }),
  land: (g, x, z) => Math.hypot(x, z) < 134 && g.craters.every(c => Math.hypot(x - c[0], z - c[1]) > c[2]),
  tone(g, x, z) { if (Math.hypot(x, z) > 135) return '#4a5168'; if (g.craters.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) return '#565d78'; const n = g.nodes.find(m => m[3] && Math.hypot(x - m[0], z - m[1]) < m[2]); if (n) return ['', '#e08a52', '#d8dbe6', '#5f7fc0', '#b9bfd4', '#a9d6e6', '#8fbf8a'][n[3]]; return roadD(g, x, z) < 3.4 ? '#7d8296' : '#a7abbd'; },
  build(L, g, plan, info, start) {
    const { R, pick, put, scatter, snacks, turn, near } = L, S = SITE, of = k => g.nodes.filter(n => n[3] === k), len = g.segs.map(s => Math.hypot(s[2] - s[0], s[3] - s[1])), all = len.reduce((a, b) => a + b, 0);
    // Somewhere along a road, d0 to d1 from its middle; the heading of the last spot is kept for things that line up with it.
    let head = 0; const by = (d0, d1) => () => { let t = R(0, all), i = 0; while (t > len[i] && i < len.length - 1) t -= len[i++]; const s = g.segs[i], ux = (s[2] - s[0]) / len[i], uz = (s[3] - s[1]) / len[i], d = R(d0, d1) * pick([-1, 1]); head = Math.atan2(ux, uz); return [s[0] + ux * t - uz * d, s[1] + uz * t + ux * d]; };
    const along = () => ({ rot: +(head + pick([0, Math.PI])).toFixed(3) }), facing = () => ({ rot: +(head + pick([-1, 1]) * Math.PI / 2).toFixed(3) }), site = (k, r) => { const a = of(k); return () => { const n = pick(a); return near(n[0], n[1], r)(); }; };
    for (const [x, z] of of(S.pad)) { L.add('rocket', x, z, { rot: turn() }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.4; put('mast', x + Math.cos(a) * 19.5, z + Math.sin(a) * 19.5, { rot: +(-a - Math.PI / 2).toFixed(3) }); } }
    for (const [x, z] of of(S.dish)) scatter('dish', 5, near(x, z, 25), {}, { tries: 200 });
    for (const [x, z] of of(S.village)) { scatter('habitat', 11, near(x, z, 25), () => ({ rot: turn() }), { tries: 160 }); scatter('growdome', 3, near(x, z, 25), {}); }
    for (const [x, z] of of(S.ice)) { scatter('drill', 7, near(x, z, 23), () => ({ rot: turn() })); scatter('fueltank', 4, near(x, z, 25), () => ({ rot: turn() })); scatter('icecore', 46, near(x, z, 24)); }
    for (const [x, z] of of(S.grow)) { scatter('growdome', 13, near(x, z, 24), {}, { tries: 160 }); scatter('habitat', 3, near(x, z, 26), () => ({ rot: turn() })); }
    for (const [x, z] of of(S.solar)) for (let i = -6; i <= 6; i++) for (let j = -5; j <= 5; j++) if (Math.hypot(i * 3.9, j * 4.4) < 24) put('solar', x + i * 3.9, z + j * 4.4, { rot: 0 });
    scatter(`curio-${info.curio}`, 1, () => { const [x, z] = L.anywhere(112)(); return Math.hypot(x - start.x, z - start.z) > 52 && roadD(g, x, z) > 12 ? [x, z] : [999, 0]; }, () => ({ rot: turn() }), { tries: 500 });
    scatter('hangar', 9, by(12.5, 16), facing, { tries: 160 }); scatter('dish', 9, by(16, 34), {}, { tries: 160 }); scatter('habitat', plan.homes, by(10, 24), facing, { tries: 90 }); scatter('fueltank', 14, by(9, 20), facing); scatter('growdome', plan.domes, by(8, 26)); scatter('drill', plan.drills, by(9, 40), () => ({ rot: turn() }));
    // The supply run: landers come down beside the pads, with their load around them.
    const drops = []; for (const [x, z] of of(S.pad)) { const o = scatter('lander', 1, () => { const a = R(0, 6.28), q = R(23, 31); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }, { wake: 3 }, { tries: 200 })[0]; if (o) { drops.push(o); scatter('cargo', 7, near(o.x, o.z, 13), () => ({ rot: turn(), wake: 3 })); } }
    snacks('moonrock', 34); snacks('icecore', 8);
    for (const [i, s] of g.segs.entries()) for (let t = 6; t < len[i] - 6; t += 8.5) for (const d of [-1, 1]) { const ux = (s[2] - s[0]) / len[i], uz = (s[3] - s[1]) / len[i]; put('beacon', s[0] + ux * t - uz * d * 4.1, s[1] + uz * t + ux * d * 4.1, {}); }
    scatter('rover', plan.rovers, by(1.2, 1.9), along); scatter('rover', 14, site(S.village, 28), () => ({ rot: turn() })); scatter('mast', 34, by(5.6, 6.6), facing); scatter('cargo', 60, by(5.5, 14), () => ({ rot: turn() })); scatter('cargo', 26, site(S.pad, 27), () => ({ rot: turn() }));
    scatter('boulder', plan.rocks, () => { if (R(0, 1) < 0.5 && g.craters.length) { const c = pick(g.craters), a = R(0, 6.28), q = c[2] + R(2, 9); return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q]; } return L.anywhere(130)(); }); scatter('solar', plan.solar, by(7, 30), { rot: 0 });
    scatter('astronaut', 74, by(3, 22)); scatter('astronaut', 26, site(S.village, 26)); scatter('astronaut', 16, site(S.ice, 24)); scatter('astronaut', 14, site(S.pad, 26)); scatter('probe', 46, L.anywhere(126)); scatter('probe', 16, by(4, 30), { wake: 2 });
    scatter('battery', 110, site(S.solar, 27)); scatter('battery', 130, by(5, 26)); scatter('toolcase', 70, site(S.village, 28)); scatter('toolcase', 130, by(5, 30));
    scatter('sample', 340, () => R(0, 1) < 0.5 ? by(5, 40)() : L.anywhere(128)()); scatter('icecore', 90, L.anywhere(126)); const spill = Array.from({ length: 60 }, () => L.anywhere(124)()); scatter('moonrock', 640, k => { const c = spill[k % 60]; return k % 3 ? [c[0] + R(-5, 5), c[1] + R(-5, 5)] : L.anywhere(128)(); });
    return { happenings: [{ tier: 2, text: 'Earthrise: blue light is coming over the rim' }, { tier: 3, text: drops.length ? 'The supply run is in: fresh cargo beside the pads' : 'The guide lights are coming on' }, { tier: 5, text: 'Full power: every pad and road is lit' }] };
  },
};
