// Sunken City: paved avenues between temples, half under rippled sand, with reefs, kelp and blue holes round them.
// Currents pick up as the hole grows and carry small things to it; late on, the old city's lamps are lit.
export const QUARTER = { agora: 0, coral: 1, kelp: 2, ruins: 3, meadow: 4 };
const segD = (s, x, z) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };
const way = (g, x, z) => Math.min(99, ...g.segs.map(s => segD(s, x, z)));

export const atlantis = {
  id: 'atlantis', noun: 'reef', homeSky: 'sunlit',
  skies: { sunlit: 'sunlit water', kelpgreen: 'green water', sunset: 'sunset above', moonwater: 'moonlit water', blue: 'the blue deep' },
  plans: { city: { name: 'temple city', columns: 46, domes: 10, corals: 90, kelp: 90, mounds: 40, jars: 230 }, reef: { name: 'coral reef', columns: 24, domes: 5, corals: 170, kelp: 90, mounds: 74, jars: 130 }, kelp: { name: 'kelp forest', columns: 30, domes: 6, corals: 100, kelp: 190, mounds: 46, jars: 160 } },
  first: ['Nautilus', 'Coral', 'Mother-of-pearl', 'Triton', 'Lapis', 'Tidewater', 'Marble', 'Seaglass', 'Dolphin', 'Azure', 'Fathom', 'Cerulean', 'Conch', 'Undertow'], second: ['Reef', 'Colonnade', 'Shelf', 'Deep', 'Terrace', 'Shoal', 'Lagoon', 'Steps', 'Garden', 'Court'],
  curios: [{ id: 'trident', name: 'the Bronze Trident' }, { id: 'goldenshell', name: 'the Golden Shell' }, { id: 'lyre', name: 'the Drowned Lyre' }, { id: 'astrolabe', name: 'the Astrolabe' }],
  types: [
    { id: 'urchin', label: 'sea urchins', s: 0.34, h: 0.42 }, { id: 'amphora', label: 'old jars', s: 0.5, h: 0.95 }, { id: 'seahorse', label: 'seahorses', s: 0.62, h: 1.5, mover: 'animal' }, { id: 'clam', label: 'giant clams', s: 0.78, h: 0.95 },
    { id: 'sealamp', label: 'sea lamps', s: 0.95, h: 3.3 }, { id: 'kelp', label: 'tall kelp', s: 1.2, h: 5.6 }, { id: 'jelly', label: 'jellyfish', s: 1.3, h: 3.6, mover: 'animal' }, { id: 'turtle', label: 'sea turtles', s: 2.2, h: 1.9, mover: 'animal' }, { id: 'statue', label: 'marble statues', s: 2.3, h: 5.0 }, { id: 'mound', label: 'reef mounds', s: 2.9, h: 2.9 },
    { id: 'manta', label: 'manta rays', s: 4.6, h: 2.8, mover: 'animal' }, { id: 'octopus', label: 'great octopuses', s: 4.2, h: 4.0, mover: 'animal' }, { id: 'rotunda', label: 'drowned rotundas', s: 8.2, h: 10.5, solid: [5.0, 5.0] },
  ],
  gold: [['coral', 'kelp'], ['chest', 'statue', 'mound'], ['column']],
  homeGeo: { fx: 1, fz: 1, old: 1, holes: [[0, -24, 26]], halls: [[-82, -80], [82, -80], [-82, 80], [82, 80]], sites: [[0, 58, 13, 0], [-60, 8, 20, 1], [62, 6, 20, 2]], segs: [[0, 58, -82, 80], [0, 58, 82, 80], [-82, 80, -82, -80], [82, 80, 82, -80], [-82, -80, 82, -80]] },
  shape(R, pick) {
    const n1 = v => +v.toFixed(1), Q = QUARTER, g = { fx: pick([1, -1]), fz: pick([1, -1]) }, start = [n1(R(-16, 16)), n1(R(-16, 16)), 12, 0], turn = R(0, 6.28); g.sites = [start]; g.halls = [];
    for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2 + R(-0.28, 0.28), r = R(82, 106); g.halls.push([n1(Math.cos(a) * r), n1(Math.sin(a) * r)]); }
    const j = (a, b) => [a[0], a[1], b[0], b[1]], H = g.halls; g.segs = [...H.map(h => j(start, h)), j(H[0], H[1]), j(H[2], H[3]), pick([j(H[1], H[2]), j(H[3], H[0])])];
    const far = (x, z, a, d) => a.every(q => Math.hypot(q[0] - x, q[1] - z) > d + (q[2] || 0)); g.holes = [];
    [Q.coral, Q.kelp, Q.ruins, Q.coral, Q.meadow, Q.kelp].forEach(k => { for (let n = 0; n < 500; n++) { const r = R(14, n < 250 ? 21 : 16), a = R(0, 6.28), q = R(30, 118 - r), x = Math.cos(a) * q, z = Math.sin(a) * q; if (far(x, z, H, r + 15) && far(x, z, g.sites, r + 4) && way(g, x, z) > r * 0.5) { g.sites.push([n1(x), n1(z), n1(r), k]); break; } } });
    for (let n = 0; n < 900 && g.holes.length < 4; n++) { const r = R(8, n < 500 ? 17 : 11), a = R(0, 6.28), q = R(28, 116 - r), x = Math.cos(a) * q, z = Math.sin(a) * q; if (way(g, x, z) > r + 7 && far(x, z, H, r + 15) && far(x, z, g.sites, r + 3) && far(x, z, g.holes, r + 6)) g.holes.push([n1(x), n1(z), n1(r)]); } return g;
  },
  start: g => ({ x: g.sites[0][0], z: g.sites[0][1] }),
  land: (g, x, z) => Math.hypot(x, z) < 134 && g.holes.every(h => Math.hypot(x - h[0], z - h[1]) > h[2]),
  tone(g, x, z) { if (Math.hypot(x, z) > 136) return '#14506a'; if (g.holes.some(h => Math.hypot(x - h[0], z - h[1]) < h[2])) return '#125a80'; if (g.halls.some(h => Math.hypot(x - h[0], z - h[1]) < 12)) return '#f2ead2'; const s = g.sites.find(q => Math.hypot(x - q[0], z - q[1]) < q[2]); if (s) return ['#d9c9a4', '#e58f82', '#4f9a6c', '#c9c2a8', '#7fb98a'][s[3]]; return way(g, x, z) < 4 ? '#d3cdb4' : '#9fc4ae'; },
  build(L, g, plan, info, start) {
    const { R, pick, put, scatter, snacks, turn, near } = L, Q = QUARTER, at = (k, m = 0) => { const a = g.sites.filter(s => s[3] === k); return a.length ? () => { const s = pick(a); return near(s[0], s[1], s[2] + m)(); } : L.anywhere(112); }, any = (m = 126) => L.anywhere(m);
    const len = g.segs.map(s => Math.hypot(s[2] - s[0], s[3] - s[1])), all = len.reduce((a, b) => a + b, 0); let head = 0;
    const by = (d0, d1) => () => { let t = R(0, all), i = 0; while (t > len[i] && i < len.length - 1) t -= len[i++]; const s = g.segs[i], ux = (s[2] - s[0]) / len[i], uz = (s[3] - s[1]) / len[i], d = R(d0, d1), side = pick([-1, 1]); head = Math.atan2(uz * side, -ux * side); return [s[0] + ux * t - uz * d * side, s[1] + uz * t + ux * d * side]; }, facing = () => ({ rot: +head.toFixed(3) });
    const rim = (d0, d1) => () => { const p = pick(g.holes), a = R(0, 6.28), q = p[2] + R(d0, d1); return [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]; };
    // Temples face the middle of the city.
    for (const [x, z] of g.halls) L.add('temple', x, z, { rot: +(Math.round(Math.atan2(start.x - x, start.z - z) / (Math.PI / 2)) * Math.PI / 2).toFixed(3) });
    scatter(`curio-${info.curio}`, 1, () => { const [x, z] = any(112)(); return Math.hypot(x - start.x, z - start.z) > 55 && way(g, x, z) > 8 ? [x, z] : [999, 0]; }, () => ({ rot: turn() }), { tries: 500 });
    scatter('arch', 9, by(0, 0.4), () => ({ rot: +(head + Math.PI / 2).toFixed(3) }), { tries: 200 }); scatter('arch', 5, any(112), () => ({ rot: turn() }), { tries: 200 }); scatter('rotunda', plan.domes, by(13, 22), {}, { tries: 200 });
    // Columns stand in pairs along the avenues.
    for (const [i, s] of g.segs.entries()) for (let t = 20; t < len[i] - 18; t += 15.5) for (const d of [-1, 1]) { if (R(0, 1) < 0.24) continue; const ux = (s[2] - s[0]) / len[i], uz = (s[3] - s[1]) / len[i]; put('column', s[0] + ux * t - uz * d * 9.6, s[1] + uz * t + ux * d * 9.6, { rot: +Math.atan2(ux, uz).toFixed(3) }); }
    scatter('column', Math.round(plan.columns * 0.5), at(Q.ruins, 8), () => ({ rot: turn() }), { tries: 120 }); scatter('column', plan.columns, any(120), () => ({ rot: turn() }));
    // A shoal comes in with its hunters behind it.
    const c = pick(g.sites.slice(1)), shoal = scatter('fish', 30, near(c[0], c[1], 22), { wake: 3 }); scatter('manta', 3, near(c[0], c[1], 34), { wake: 4 }, { tries: 200 });
    snacks('pearl', 32); snacks('urchin', 9);
    scatter('manta', 14, any(112)); scatter('octopus', 18, () => R(0, 1) < 0.5 ? rim(5, 16)() : at(Q.ruins, 12)()); scatter('mound', plan.mounds, () => R(0, 1) < 0.5 ? at(Q.coral, 4)() : any(122)()); scatter('statue', 44, by(6.2, 8), facing); scatter('statue', 14, at(Q.ruins, 6), () => ({ rot: turn() })); scatter('chest', 26, any(120), () => ({ rot: turn() })); scatter('chest', 16, at(Q.ruins, 8), () => ({ rot: turn() })); scatter('turtle', 44, any(118));
    scatter('coral', Math.round(plan.corals * 0.45), at(Q.coral, 4)); scatter('coral', Math.round(plan.corals * 0.55), () => R(0, 1) < 0.4 ? rim(2, 9)() : any(124)()); scatter('kelp', Math.round(plan.kelp * 0.55), at(Q.kelp, 3)); scatter('kelp', Math.round(plan.kelp * 0.45), any(126)); scatter('sealamp', 70, by(5.2, 6), facing); scatter('jelly', 64, any(120));
    scatter('fish', 60, at(Q.coral, 8)); scatter('fish', 70, any(120)); scatter('seahorse', 34, at(Q.kelp, 6)); scatter('seahorse', 44, any(120)); scatter('clam', 90, () => R(0, 1) < 0.4 ? rim(1.4, 8)() : any(124)()); scatter('anemone', 110, at(Q.coral, 6)); scatter('anemone', 150, any(124));
    scatter('amphora', Math.round(plan.jars * 0.4), at(Q.ruins, 8)); scatter('amphora', Math.round(plan.jars * 0.6), by(3, 26)); scatter('starfish', 250, any(126)); scatter('urchin', 90, rim(0.8, 6)); scatter('urchin', 110, any(124)); scatter('starfish', 18, at(Q.meadow, 5), { wake: 2 });
    const beds = Array.from({ length: 52 }, () => any(122)()); scatter('pearl', 540, k => { const b = beds[k % 52]; return k % 3 ? [b[0] + R(-4.5, 4.5), b[1] + R(-4.5, 4.5)] : any(126)(); });
    return { current: true, happenings: [{ tier: 2, text: 'A current picks up: small things drift towards you' }, { tier: 3, text: shoal.length ? 'A shoal has come in from open water' : 'The current is stronger' }, { tier: 5, text: 'The old city wakes: its lamps are lit again' }] };
  },
};
