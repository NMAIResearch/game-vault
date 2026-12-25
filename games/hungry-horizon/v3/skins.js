// What the hole can wear. Every look is one clear shape on the rim, built once from the same parts, surfaces and light as the
// worlds: a body and, for some, one part that moves. Here the hole's radius is 1 and its centre is the origin, with x to the
// right and z towards you. Looks stay close to the rim and never close the hole, so food, marks and the hole itself stay clear.
import { kit, K } from './town-models.js';
import { frond, lathe, pipe, ring as round } from './look-kit.js';
import { townObjectMaterial, townDepthMaterial } from './town-shaders.js';
import { quicken } from './kept-ground.js';
import { NOISY } from './makes.js';
const { part, merge, box, cyl, cone, ball, torus, THREE } = kit;

const TAU = Math.PI * 2, IN = 1.045; // the inner edge: the hole's bright line stays in sight
const PITCH = 0.93, TO_YOU = [0, Math.sin(PITCH), Math.cos(PITCH)]; // the direction from which the hole is seen (view.js)
const SIZE = 3; // shapes are kept three times as large, so shade at the foot and grain in the surface come out fine

// A ring swept round the rim. path: [radius, height] from the inner edge over the top to the outer one; bend may move a point.
function band(path, seg = 48, bend = null, from = 0, to = TAU) {
  const n = path.length, shut = to - from > TAU - 1e-6, rows = shut ? seg : seg + 1, pos = [], idx = [];
  for (let i = 0; i < rows; i++) { const a = from + (to - from) * i / seg; for (let j = 0; j < n; j++) { const [r, y] = bend ? bend(a, path[j][0], path[j][1], j / (n - 1)) : path[j]; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j, q = (i + 1) % rows * n + j; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Half a round tube: middle radius, half width, height, and how many steps.
const bow = (r, w, h, n = 6, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [r + w * Math.cos(a), y + h * Math.sin(a)]; });
const globe = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const dome = (r, wide, a = 12, b = 4) => new THREE.SphereGeometry(r, a, b, 0, TAU, 0, wide); // a cap round +y
const turn = (from, to) => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...from).normalize(), new THREE.Vector3(...to).normalize())); return [e.x, e.y, e.z]; };
const FACE = turn([0, 1, 0], TO_YOU);
// Something lying on a bow: a is the place round the rim, th the place across it (0 outside, half a turn inside), lift how far off.
const lying = ([r, w, h], a, th, lift = 0) => { const n = Math.hypot(Math.cos(th) / w, Math.sin(th) / h), nr = Math.cos(th) / w / n, ny = Math.sin(th) / h / n, k = r + w * Math.cos(th) + nr * lift; return { p: [Math.cos(a) * k, h * Math.sin(th) + ny * lift, Math.sin(a) * k], r: turn([0, 1, 0], [Math.cos(a) * nr, ny, Math.sin(a) * nr]) }; };
const soft = { round: true };
const star = (r, inner = 0.5, points = 5, thick = 0.05) => { const s = new THREE.Shape(Array.from({ length: points * 2 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / points, k = i % 2 ? r * inner : r; return new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k); })); return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateX(-PITCH); };

const SKINS = {
  // Only the hole, with a slim ring of dark violet glass.
  classic: () => ({ body: [part(band(bow(1.11, 0.06, 0.085, 5), 64), 0x5b2fc4, { ...soft, kind: K.crystal })] }),

  // Two big eyes that look where you go.
  googly() {
    const at = [-1, 1].map(s => [s * 0.45, 0.4, -0.96]);
    return {
      body: [part(band(bow(1.26, 0.215, 0.27, 6), 56), 0x2c7be8, soft), ...at.map(p => part(globe(0.42, 18, 12), 0xffffff, { ...soft, p }))],
      part: [part(dome(0.432, 0.56, 14, 4), 0x17122a, soft), part(dome(0.442, 0.17, 8, 2), 0xffffff, { ...soft, r: [-0.24, 0, 0.22] })], copies: 2,
      move(m, s, t, dt, hole, calm) {
        // Springy, like the glued-on kind.
        const sp = Math.hypot(hole.vx, hole.vz) || 1, k = calm ? 0.5 : 1; dt = Math.min(dt, 0.03);
        s.u ??= 0; s.v ??= 0; s.du ??= 0; s.dv ??= 0;
        s.du += ((hole.vx / sp * 0.5 - s.u) * 120 - s.du * 8) * dt; s.dv += ((hole.vz / sp * 0.42 - s.v) * 120 - s.dv * 8) * dt; s.u += s.du * dt * k; s.v += s.dv * dt * k;
        s.e.set(PITCH_TILT + s.v, 0, -s.u); s.q.setFromEuler(s.e);
        for (let i = 0; i < 2; i++) { s.p.set(...at[i]); m.setMatrixAt(i, s.m.compose(s.p, s.q, s.one)); }
        m.instanceMatrix.needsUpdate = true;
      },
    };
  },

  // A mouth: pink gums and white teeth that snap at every bite.
  chomp() {
    const tooth = cone(0.35, 0.5, 4).rotateY(Math.PI / 4).scale(1, 1, 0.42).rotateX(Math.PI / 2); // flat, the point along +z
    return {
      body: [part(band(bow(1.28, 0.21, 0.2, 6), 48), 0xf0436e, soft)],
      part: round(11, (c, s) => part(tooth, 0xfffdf5, { p: [c * 0.99, 0.16, s * 0.99], r: [0, Math.atan2(-c, -s), 0], kind: K.cloth }), -Math.PI / 2),
      move(m, s, t, dt, hole, calm) { const a = Math.max(0, 1 - (t - s.ate) / 0.28), k = Math.sin(a * Math.PI) * (calm ? 0.07 : 0.15); m.scale.set(1 - k, 1 + k * 2, 1 - k); },
    };
  },

  // Pink icing that runs over the edge, and sprinkles.
  donut() {
    const R = 1.305, w = 0.26, h = 0.3, edge = a => 0.62 + 0.16 * Math.sin(a * 7) + 0.09 * Math.sin(a * 11 + 1), cols = [0xffffff, 0x35b4ff, 0xffd23f, 0x3ccf7f, 0x9a5cff];
    const ice = band(Array.from({ length: 7 }, (_, i) => [0, i / 6]), 72, (a, _, u) => { const th = 2.78 + (edge(a) - 2.78) * u; return [R + (w + 0.03) * Math.cos(th), 0.015 + (h + 0.025) * Math.sin(th)]; });
    return { body: [part(band(bow(R, w, h, 6), 44), 0xd8893b, soft), part(ice, 0xff7db4, soft), ...Array.from({ length: 30 }, (_, i) => { const a = i / 30 * TAU + (i % 3) * 0.06, th = [1.95, 1.2, 1.6, 0.95, 2.3][i % 5], c = Math.cos(a), s = Math.sin(a), k = R + (w + 0.05) * Math.cos(th); return part(box(0.075, 0.06, 0.2), cols[i % 5], { p: [c * k, 0.02 + (h + 0.04) * Math.sin(th), s * k], r: [0, i * 2.4, 0] }); })] };
  },

  // Bath water running to the plughole, and a drake who minds nothing.
  duck: () => ({
    top: 1.8, // when he is behind the hole
    body: [part(band([[IN, 0.02], [1.1, 0.11], [1.27, 0.08], [1.44, 0.11], [1.52, 0]], 48), 0x1590dd, soft), part(band([[1.43, 0.095], [1.48, 0.15], [1.56, 0.02]], 60, (a, r, y) => [r + 0.025 * Math.sin(a * 13), y]), 0xf4fcff, { ...soft, kind: K.cloth }),
      ...Array.from({ length: 5 }, (_, i) => { const a0 = i * TAU / 5, len = 1.5; return part(band([[-0.035, 0.08], [0, 0.135], [0.035, 0.08]], 9, (a, r, y) => { const u = (a - a0) / len; return [1.42 - 0.31 * u + r * Math.sin(Math.PI * (0.12 + 0.8 * u)), y]; }, a0, a0 + len), 0xc9efff, soft); })],
    part: [
      part(ball(0.34, 2), 0xcdbfab, { ...soft, p: [0, 0.24, -0.04], s: [0.8, 0.66, 1.2] }), part(ball(0.27, 1), 0x9c4a22, { ...soft, p: [0, 0.27, 0.2], s: [0.92, 0.9, 0.9] }),
      ...[-1, 1].flatMap(x => [part(ball(0.25, 1), 0x8f7a66, { ...soft, p: [x * 0.21, 0.31, -0.08], s: [0.4, 0.62, 1.2] }), part(ball(0.1, 1), 0x2a6fe0, { ...soft, p: [x * 0.285, 0.33, -0.22], s: [0.4, 0.5, 1.1] }), part(ball(0.045, 0), 0x120d18, { p: [x * 0.14, 0.77, 0.34] })]),
      part(cone(0.13, 0.3, 6), 0x2a2230, { p: [0, 0.4, -0.46], r: [-1.0, 0, 0] }), part(cyl(0.15, 0.175, 0.1, 10), 0xffffff, { p: [0, 0.47, 0.24], r: [0.15, 0, 0], kind: K.cloth }),
      part(ball(0.235, 2), 0x0a9c55, { ...soft, p: [0, 0.69, 0.24], s: [0.95, 1, 1.02] }), part(cyl(0.13, 0.16, 0.16, 10), 0x0a9c55, { ...soft, p: [0, 0.55, 0.24] }), part(ball(0.14, 1), 0xffb81f, { ...soft, p: [0, 0.64, 0.5], s: [0.9, 0.38, 1.2] }),
    ],
    move(m, s, t, dt, hole, calm, burpT, body) {
      dt = Math.min(dt, 0.1); s.a = (s.a ?? 1.1) + dt * (calm ? 0.1 : 0.3); if (!calm) body.rotation.y -= dt * 0.35;
      m.scale.setScalar(1.06); m.position.set(Math.cos(s.a) * 1.27, 0.03 + Math.sin(t * 1.6) * 0.015, Math.sin(s.a) * 1.27); m.rotation.set(0, -s.a, Math.sin(t * 1.3) * (calm ? 0.02 : 0.06));
    },
  }),

  // A conjurer's hat, tilted, on white satin with a red ribbon. The wand lies in front.
  hat: () => ({
    body: [part(band(bow(1.25, 0.2, 0.17, 6), 48), 0xf6ecdb, soft), part(band([[1.16, 0.165], [1.2, 0.195], [1.3, 0.195], [1.34, 0.165]], 48), 0xc81f38, soft),
      part(cyl(0.05, 0.05, 0.62, 8), 0x1d1828, { p: [-0.62, 0.25, 1.12], r: [Math.PI / 2, 0, 1.05] }), ...[-1, 1].map(k => part(cyl(0.056, 0.056, 0.16, 8), 0xffffff, { p: [-0.62 - k * 0.34, 0.25, 1.12 - k * 0.195], r: [Math.PI / 2, 0, 1.05] }))],
    part: [part(lathe([[0, 0.03], [0.4, 0.03], [0.51, 0.05], [0.55, 0.1], [0.52, 0.02], [0.4, -0.02]].reverse(), 26), 0x352c4e, soft), part(lathe([[0.37, 0], [0.355, 0.25], [0.42, 0.56], [0.4, 0.59], [0, 0.6]], 22), 0x352c4e, soft), part(lathe([[0.385, 0.03], [0.372, 0.2]], 22), 0xe3263f, { ...soft, kind: K.cloth })],
    move(m, s, t, dt, hole, calm) { const k = calm ? 0.3 : 1; m.position.set(0.84, 0.18 + Math.sin(t * 1.5) * 0.02 * k, -0.82); m.rotation.set(0.12, 0, -0.26 + Math.sin(t * 1.1) * 0.035 * k); },
  }),

  // Big red lips. They swell when the burp comes.
  burp() {
    const up = d => 0.16 + 0.34 * Math.exp(-(((d - 0.3) / 0.25) ** 2)) - 0.17 * Math.exp(-((d / 0.13) ** 2)), low = d => 0.16 + 0.42 * Math.cos(d * Math.PI / 2) ** 1.3;
    const wide = a => { const u = ((a / TAU * 4) % 4 + 4) % 4, d = Math.abs(u % 2 - 1); return (u > 2 ? up : low)(d) + 0.13 * Math.exp(-(((1 - d) / 0.07) ** 2)); }; // d: 0 in the middle of a lip, 1 at a corner
    const lips = band(bow(0.5, 0.5, 1, 7), 80, (a, u, y) => { const w = wide(a); return [IN + u * w, y * (0.1 + w * 0.45)]; });
    const gleam = (a, r, y, l, w) => part(ball(1, 1), 0xfff3f3, { ...soft, p: [Math.cos(a) * r, y, Math.sin(a) * r], s: [l, 0.03, w], r: [0, Math.PI / 2 - a, 0], kind: K.cloth });
    return { body: [part(lips, 0xf0122f, soft)], part: [gleam(2.12, 1.33, 0.315, 0.17, 0.055), gleam(1.68, 1.36, 0.35, 0.05, 0.05), gleam(4.2, 1.3, 0.3, 0.12, 0.045)],
      move(m, s, t, dt, hole, calm, burpT, body) { const b = burpT ? Math.max(0, 1 - (t - burpT) / 0.7) : 0, k = Math.sin(b * Math.PI) * (calm ? 0.07 : 0.14); m.scale.set(1 + k, 1 + k * 2.5, 1 + k); body.scale.copy(m.scale); } };
  },

  // The hole is the crab: claws raised, eyes on stalks, and the cap of a captain.
  captain: () => ({
    body: [part(band(bow(1.255, 0.21, 0.24, 6), 48), 0xf4511e, soft), ...[0.45, 1.15, 1.9, 2.6].map((a, i) => part(dome(0.09 - 0.01 * (i % 2), 1.3, 9, 2), 0xffc09a, { ...soft, ...lying([1.255, 0.21, 0.24], a, 1.35, -0.02), s: [1, 0.5, 1] })),
      ...[-1, 1].flatMap(x => [
        part(pipe([[x * 1.2, 0.12, 0.22, 0.12], [x * 1.33, 0.24, 0.16, 0.12], [x * 1.31, 0.34, 0.02, 0.14]], 6), 0xd63d12, soft), part(ball(0.28, 1), 0xf4511e, { ...soft, p: [x * 1.28, 0.4, -0.12], s: [0.92, 0.9, 0.95] }),
        part(pipe([[x * 1.36, 0.45, -0.18, 0.18], [x * 1.45, 0.55, -0.36, 0.17], [x * 1.35, 0.63, -0.57, 0.12], [x * 1.16, 0.65, -0.7, 0.02]], 7), 0xf4511e, soft), part(pipe([[x * 1.17, 0.45, -0.18, 0.13], [x * 1.04, 0.52, -0.33, 0.11], [x * 1.01, 0.58, -0.48, 0.07], [x * 1.07, 0.62, -0.61, 0.015]], 6), 0xff8552, soft),
        ...[0.95, 0.6].map(a => { const c = Math.cos(a) * x, s = Math.sin(a); return part(pipe([[c * 1.3, 0.1, s * 1.3, 0.085], [c * 1.5, 0.2, s * 1.5, 0.075], [c * 1.62, 0.02, s * 1.62, 0.02]], 5), 0xd63d12, soft); }),
        part(cyl(0.06, 0.08, 0.2, 6), 0xd63d12, { p: [x * 0.26, 0.24, -1.0] }), part(ball(0.2, 2), 0xffffff, { ...soft, p: [x * 0.26, 0.38, -0.94], kind: K.cloth }), part(dome(0.21, 0.62, 10, 2), 0x17122a, { ...soft, p: [x * 0.26, 0.38, -0.94], r: FACE }),
      ])],
    part: [part(lathe([[0.31, 0.02], [0.33, 0.16], [0.48, 0.3], [0.45, 0.37], [0, 0.42]], 18), 0xffffff, { ...soft, kind: K.cloth }), part(lathe([[0.325, 0], [0.34, 0.15]], 18), 0x173a7a, soft), part(new THREE.CylinderGeometry(0.47, 0.44, 0.05, 14, 1, false, -1.15, 2.3), 0x151322, { p: [0, 0.0, 0.05], r: [0.2, 0, 0] }), part(ball(0.095, 1), 0xffc93c, { ...soft, p: [0, 0.12, 0.33] })],
    move(m, s, t, dt, hole, calm) { m.scale.setScalar(0.78); m.position.set(0, 0.6 + Math.sin(t * 1.5) * (calm ? 0.005 : 0.015), -1.1); m.rotation.set(-0.3, 0, -0.1 + Math.sin(t * 0.9) * (calm ? 0.01 : 0.03)); },
  }),

  // A straw hat seen from above: plaited brim, red ribbon, a sunflower.
  scarecrow() {
    const wave = (a, r, y) => [r, y + 0.045 * Math.sin(a * 3 + 0.6) * (r - IN)], X = 0.86, Z = -0.98;
    return { body: [
      ...[[1.13, 1.27, 0.19, 0xffcf4a], [1.25, 1.4, 0.165, 0xe8a628], [1.38, 1.54, 0.13, 0xffcf4a]].map(([a, b, y, c]) => part(band([[a, y], [a + 0.03, y + 0.035], [b - 0.03, y - 0.005], [b, y - 0.07]], 48, wave), c, { kind: K.straw, den: 2.2 })),
      part(band([[IN, 0.03], [IN + 0.01, 0.27], [1.09, 0.31], [1.15, 0.26], [1.16, 0.15]], 48), 0xd9303a, soft),
      ...round(22, (c, s, a, i) => part(cone(0.035, 0.24 + 0.06 * (i % 3), 3), i % 2 ? 0xf7d777 : 0xd49a35, { p: [c * 1.56, 0.07, s * 1.56], r: turn([0, 1, 0], [c + 0.5 * s * (i % 2 ? 1 : -1), 0.1, s - 0.5 * c * (i % 2 ? 1 : -1)]) })),
      ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).applyEuler(new THREE.Euler(...FACE)); return part(ball(0.13, 0), i % 2 ? 0xffc21a : 0xff9f0f, { p: [X + d.x * 0.3, 0.42 + d.y * 0.3, Z + d.z * 0.3], s: [0.75, 0.3, 1.35], r: turn2(a) }); }),
      part(dome(0.21, 1.3, 12, 3), 0x5a2f1c, { ...soft, p: [X, 0.42, Z], s: [1, 0.6, 1], r: FACE }),
    ] };
  },

  // A rose window: coloured glass in dark lead, slowly turning.
  jester() {
    const n = 12, step = TAU / n, cols = [0xd8102e, 0x1550e0, 0xffa80f, 0x0a9a52, 0x7a22dd, 0xff5a0a], lobe = a => { const u = ((a / step) % 1 + 1) % 1 - 0.5; return Math.sqrt(Math.max(0, 1 - (u / 0.5) ** 2)); };
    return { body: [part(band([[IN, 0], [IN + 0.01, 0.1], [1.33, 0.11], [0, 0.08], [0, 0]], 96, (a, r, y, u) => [u > 0.6 ? 1.38 + 0.21 * lobe(a) + (u > 0.9 ? 0.01 : 0) : r, y]), 0x2a2740),
      ...Array.from({ length: n }, (_, i) => { const a = (i + 0.5) * step, w = step * 0.44; return [
        part(band([[1.075, 0.09], [1.09, 0.15], [1.315, 0.165], [1.33, 0.09]], 3, null, a - w, a + w), cols[i % 6], { kind: K.lamp }),
        part(dome(0.172, Math.PI / 2, 10, 2), cols[(i + 3) % 6], { p: [Math.cos(a) * 1.415, 0.08, Math.sin(a) * 1.415], s: [1, 0.5, 1], kind: K.lamp })]; }).flat()],
      move(m, s, t, dt, hole, calm, burpT, body) { if (!calm) body.rotation.y = t * 0.05; } };
  },

  // A golden eyeglass on its chain, over a fine moustache.
  stache: () => ({
    body: [part(band(bow(1.165, 0.12, 0.17, 6), 60), 0xf2a30c, { ...soft, kind: K.gold }), ...Array.from({ length: 9 }, (_, i) => { const u = i / 8; return part(ball(0.066, 0), i % 2 ? 0xffd766 : 0xe89a10, { p: [1.32 + 0.2 * Math.sin(u * 2.8), 0.07, -0.3 - 0.62 * u], r: [i, i, 0], s: [1, 0.8, 1.25] }); }), part(torus(0.1, 0.035, 5, 10), 0xe89a10, { p: [1.3, 0.12, -0.25], r: [Math.PI / 2, 0, 0] })],
    part: [-1, 1].map(x => part(pipe([[0, 0.24, 1.26, 0.1], [x * 0.16, 0.25, 1.33, 0.18], [x * 0.4, 0.24, 1.38, 0.21], [x * 0.66, 0.24, 1.33, 0.18], [x * 0.92, 0.27, 1.17, 0.125], [x * 1.12, 0.34, 0.96, 0.09], [x * 1.23, 0.43, 0.74, 0.07], [x * 1.22, 0.52, 0.56, 0.055], [x * 1.11, 0.56, 0.47, 0.045], [x * 0.99, 0.54, 0.52, 0.03], [x * 0.96, 0.5, 0.62, 0.015]], 8), 0x46230f, soft)),
    move(m, s, t, dt, hole, calm) { const a = Math.max(0, 1 - (t - s.ate) / 0.5), k = calm ? 0.3 : 1; m.rotation.z = (Math.sin(t * 1.4) * 0.012 + Math.sin(a * Math.PI * 3) * 0.05 * a) * k; },
  }),

  // A crescent moon bent round the hole, and three stars in its lap, on a ring of night.
  lunar() {
    const cx = -0.275, cz = -0.09, R = 1.3, out = a => { const d = cx * Math.cos(a) + cz * Math.sin(a); return Math.max(IN + 0.004, d + Math.sqrt(R * R - cx * cx - cz * cz + d * d)); }, top = a => 0.02 + 0.45 * (out(a) - IN);
    const spot = (a, u, r) => { const w = out(a) - IN, l = [IN + w / 2, w / 2, top(a) * 1.15], th = Math.PI * (1 - u); return [part(new THREE.CircleGeometry(r * 1.25, 12).rotateX(-Math.PI / 2), 0xfffbe6, lying(l, a, th, 0.04)), part(new THREE.CircleGeometry(r, 12).rotateX(-Math.PI / 2).translate(0, 0, -r * 0.12), 0x8d86ad, lying(l, a, th, 0.048))]; };
    return { body: [part(band([[IN, 0.01], [IN + 0.02, 0.05], [1.4, 0.05], [1.45, 0]], 48), 0x2b3a92, soft), part(band(bow(0.5, 0.5, 1, 8), 64, (a, u, y) => [IN + (out(a) - IN) * u, top(a) * y * 1.15 + 0.03]), 0xffeebc, { ...soft, kind: K.cloth }), ...[[3.3, 0.52, 0.135], [2.62, 0.45, 0.095], [3.92, 0.45, 0.1], [2.12, 0.5, 0.07], [4.5, 0.5, 0.075], [2.92, 0.74, 0.07], [3.66, 0.76, 0.06]].flatMap(x => spot(...x))],
      part: [[-0.12, 1.3, 0.21, 0.32], [0.42, 1.34, 0.13, 0.22], [-0.6, 1.36, 0.12, 0.26]].map(([a, r, k, y]) => part(star(k), 0xffe27a, { p: [Math.cos(a) * r, y, Math.sin(a) * r], kind: K.lamp })),
      move(m, s, t, dt, hole, calm) { m.position.y = calm ? 0 : Math.sin(t * 1.2) * 0.03; } };
  },

  // A crown of ferns with bright berries.
  'fern-crown': () => ({ body: [
    part(band(bow(1.13, 0.085, 0.11, 4), 40), 0x5d4a2a, { ...soft, kind: K.rock, den: 1.5 }),
    ...round(13, (c, s, a, i) => part(frond(0.66, 0.17, 0.62, 0.3, 5, 0.5), i % 2 ? 0x2f9e44 : 0x1f8a3f, { p: [c * 1.12, 0.06, s * 1.12], r: [0, Math.PI / 2 - a, 0], kind: K.leaf })),
    ...round(13, (c, s, a) => part(frond(0.42, 0.13, 0.62, 0.12, 4, 0.4), 0x8fd14a, { p: [c * 1.1, 0.08, s * 1.1], r: [0, Math.PI / 2 - a, 0], kind: K.leaf }), TAU / 26),
    ...round(5, (c, s) => part(ball(0.105, 1), 0xff4d2e, { ...soft, p: [c * 1.14, 0.2, s * 1.14] }), 0.5),
  ] }),

  // A visitor: violet, freckled with light, and two feelers that nod.
  cosmic: () => ({
    body: [part(band(bow(1.26, 0.215, 0.25, 6), 48), 0x8b45f0, soft), ...round(11, (c, s, a, i) => part(dome(0.1 - 0.025 * (i % 2), 1.3, 9, 2), 0x6dffcf, { ...soft, ...lying([1.26, 0.215, 0.25], a, i % 2 ? 1.95 : 1.15, -0.02), s: [1, 0.5, 1], kind: K.lamp }), 0.3)],
    part: [-1, 1].flatMap(x => [part(pipe([[x * 0.36, 0, 0, 0.075], [x * 0.42, 0.24, -0.02, 0.06], [x * 0.6, 0.46, -0.02, 0.05], [x * 0.84, 0.56, 0.02, 0.045]], 6), 0x8b45f0, soft), part(ball(0.22, 2), 0x6dffcf, { ...soft, p: [x * 0.95, 0.6, 0.03], kind: K.lamp })]),
    move(m, s, t, dt, hole, calm) { const k = calm ? 0.25 : 1; m.position.set(0, 0.2, -1.1); m.rotation.set(Math.sin(t * 1.3) * 0.08 * k, 0, Math.sin(t * 0.9) * 0.06 * k); },
  }),

  // A copper porthole with its bolts, a diver at the rim, and his bubbles.
  diver() {
    const X = -0.84, Y = 0.38, Z = -0.88, on = (d, r) => { const l = Math.hypot(...d); return [X + d[0] / l * r, Y + d[1] / l * r, Z + d[2] / l * r]; }, COPPER = 0xee7429, BRASS = 0xffcf5c;
    const pane = (d, r) => [part(torus(r, r * 0.26, 6, 14), BRASS, { ...soft, p: on(d, 0.4), r: turn([0, 0, 1], d) }), part(dome(0.43, r / 0.43, 12, 3), 0x0d5c6b, { ...soft, p: [X, Y, Z], r: turn([0, 1, 0], d), kind: K.glass })];
    return { body: [part(band([[IN, 0.02], [IN + 0.015, 0.2], [1.12, 0.235], [1.19, 0.15], [1.41, 0.135], [1.47, 0.06], [1.475, 0]], 48), COPPER, soft), part(band([[IN + 0.005, 0.1], [IN + 0.02, 0.24], [1.1, 0.27], [1.15, 0.2]], 48), 0x19b8a6, soft),
      ...round(9, (c, s) => part(dome(0.095, Math.PI / 2, 8, 3), BRASS, { ...soft, p: [c * 1.305, 0.135, s * 1.305], s: [1, 0.85, 1] }), -0.9),
      part(globe(0.42, 16, 11), COPPER, { ...soft, p: [X, Y, Z] }), part(cyl(0.36, 0.42, 0.12, 16), BRASS, { p: [X, 0.12, Z] }), ...pane([0.12, 0.66, 0.75], 0.25), ...pane([1, 0.4, 0.0], 0.12), part(cyl(0.09, 0.11, 0.12, 8), BRASS, { p: on([0, 1, -0.35], 0.45) })],
      part: [part(ball(0.09, 1), 0xd8f6ff, { ...soft, p: [0, 0, 0] }), part(ball(0.06, 1), 0xd8f6ff, { ...soft, p: [0.14, 0.13, 0.02] }), part(ball(0.045, 1), 0xd8f6ff, { ...soft, p: [-0.05, 0.22, 0] })],
      move(m, s, t, dt, hole, calm) { const u = calm ? 0.4 : (t * 0.22) % 1; m.position.set(X - 0.12 + Math.sin(t * 1.7) * 0.02, 0.74 + u * 0.16, Z - 0.05); m.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * u))); } };
  },
};
const PITCH_TILT = Math.PI / 2 - PITCH; // tips +y over towards you
// A petal lies in the flower's own plane, pointing outwards.
const turn2 = a => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...FACE)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2 - a)), e = new THREE.Euler().setFromQuaternion(q); return [e.x, e.y, e.z]; };

// The worlds' own surface, so a look stands in the same light. Snow, autumn and the cut near the lens leave it alone. sort: on a
// phone, which of the shortened surfaces (town-look.js).
const surfaces = {}, none = { value: 0 }; let shade = null;
function material(sort = null) {
  const key = JSON.stringify(sort); if (surfaces[key]) return surfaces[key];
  const m = surfaces[key] = sort ? quicken(townObjectMaterial(), sort) : townObjectMaterial(), build = m.onBeforeCompile;
  m.onBeforeCompile = (sh, gl) => { build(sh, gl); sh.uniforms.uTopA = sh.uniforms.uLeafK = sh.uniforms.uCut = none; };
  return m;
}
// Drawn as a set of one, like everything else in the worlds, so no shader has to be built for a look.
function solid(parts, copies = 1) {
  const g = merge(parts); g.scale(SIZE, SIZE, SIZE); g.setAttribute('aDyn', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: copies }, () => [0, 0, 0, 0.4]).flat()), 4));
  const m = new THREE.InstancedMesh(g, material(), copies), small = new THREE.Matrix4().makeScale(1 / SIZE, 1 / SIZE, 1 / SIZE), white = new THREE.Color(1, 1, 1);
  for (let i = 0; i < copies; i++) { m.setMatrixAt(i, small); m.setColorAt(i, white); }
  m.frustumCulled = false; m.receiveShadow = true; m.customDepthMaterial = shade ||= townDepthMaterial(); m.userData.level = g.attributes.aK.array.some((k, i) => i % 4 === 1 && NOISY.has(k)) ? 1 : 0; return m;
}

export const hasSkin = id => Object.hasOwn(SKINS, id);
export class Skin {
  constructor(id) {
    const made = SKINS[hasSkin(id) ? id : 'classic'](); this.id = id; this.group = new THREE.Group(); this.step = made.move;
    this.body = solid(made.body); this.body.castShadow = true; this.group.add(this.body);
    this.part = made.part ? solid(made.part, made.copies) : null; if (this.part) this.group.add(this.part);
    // Kept between frames, so nothing is made anew while playing.
    this.s = { ate: -9, e: new THREE.Euler(), q: new THREE.Quaternion(), p: new THREE.Vector3(), one: new THREE.Vector3(1 / SIZE, 1 / SIZE, 1 / SIZE), m: new THREE.Matrix4() };
    // How high it stands on the screen above the hole's middle, in hole radii: the "you" sign keeps clear of it.
    if (this.step) this.move(0, 0, { vx: 0, vz: 0 }, true); let top = made.top || 1; const v = this.s.p, one = new THREE.Matrix4();
    for (const m of [this.body, this.part]) if (m) { m.updateMatrix(); const p = m.geometry.attributes.position; for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, one); one.premultiply(m.matrix); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(one); if (Math.abs(v.x) < 0.75) top = Math.max(top, v.y * TO_YOU[2] - v.z * TO_YOU[1]); } } }
    this.top = top;
  }
  // On a phone a look wears the shortened surfaces that the things of this world wear, so that no program has to be made for it.
  dress(world) { const phone = world.kept && world.sky; for (const m of [this.body, this.part]) if (m) m.material = material(phone ? world.sort(m.userData.level) : null); }
  ate(t) { if (t - this.s.ate > 0.45) this.s.ate = t; } // a bite at a time, however fast the meal
  move(t, dt, hole, calm, burpT) { if (this.step) this.step(this.part, this.s, t, dt, hole, calm, burpT, this.body); }
  dispose() { for (const m of [this.body, this.part]) if (m) { m.geometry.dispose(); m.dispose(); } }
  get triangles() { return [this.body, this.part].reduce((a, m) => a + (m ? m.geometry.attributes.position.count / 3 * m.count : 0), 0); }
}
