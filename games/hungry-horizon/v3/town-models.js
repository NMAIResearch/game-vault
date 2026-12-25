// Downtown's own models: cut-paper shapes with chamfers and layered details. Windows, tiles and leaves are drawn by
// the shader in town-shaders.js from the kind and cell numbers each part carries, so walls stay crisp with few triangles.
import * as THREE from '../three.module.min.js';

// What a surface is made of.
export const K = { plain: 0, windows: 1, curtain: 2, shopfront: 3, lamp: 4, leaf: 5, glass: 6, tiles: 7, boards: 8, water: 9, limb: 10, gold: 11,
  crystal: 12, rock: 13, panels: 14, straw: 15, hot: 16, cloth: 17, petal: 18, skin: 19, wag: 20 };

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), nv = new THREE.Vector3();

// Phones draw the same models with fewer corners. light.px says how many screen points one metre of the model covers, and 0 asks
// for everything. A round shape gets as many sides as its size on the screen can show; what is thinner than a point goes; and a
// model small on the screen (light.low) loses its underside, which nobody sees from above.
// light.cast asks for the make that casts the shadow: it stays closed, since a shadow is drawn from the sides away from the sun.
export const light = { px: 0, low: false, cast: false };
const sides = (r, most) => Math.min(most, r < 1.6 ? 4 : r < 4.6 ? 5 : r < 7.5 ? 6 : r < 13 ? 8 : r < 20 ? 10 : r < 30 ? 12 : 99); // off by a point at most
const again = (geo, remake) => { geo.userData.again = remake; return geo; };
// One drawer of finished models for each level of detail.
const drawer = () => new Proxy({}, { get: (t, k) => t[made()]?.[k], set: (t, k, v) => { (t[made()] ||= {})[k] = v; return true; } });
const made = () => `${light.px}${light.low ? 'l' : ''}${light.cast ? 'c' : ''}`;
function sift(g, stays) { // the same part with only the faces that stay
  const p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) if (stays(p, i)) keep.push(i, i + 1, i + 2);
  if (keep.length === p.count) return g; const out = new THREE.BufferGeometry(); out.userData = g.userData; for (const [name, a] of Object.entries(g.attributes)) { const k = a.itemSize, arr = new Float32Array(keep.length * k); keep.forEach((i, j) => { for (let q = 0; q < k; q++) arr[j * k + q] = a.array[i * k + q]; }); out.setAttribute(name, new THREE.BufferAttribute(arr, k)); } return out;
}
function looksDown(p, i) { const ax = p.getX(i + 1) - p.getX(i), ay = p.getY(i + 1) - p.getY(i), az = p.getZ(i + 1) - p.getZ(i), bx = p.getX(i + 2) - p.getX(i), by = p.getY(i + 2) - p.getY(i), bz = p.getZ(i + 2) - p.getZ(i), x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; return y < -0.88 * Math.hypot(x, y, z); }
// The solid body of a simple shape, for telling what is buried inside it: a test in the shape's own space.
function body(geo) {
  const q = geo.parameters || {}, box3 = geo.userData.box; if (box3 || geo.type === 'BoxGeometry') { const [w, h, d] = (box3 || [q.width, q.height, q.depth]).map(x => x / 2 * 0.995); return (x, y, z) => Math.abs(x) < w && Math.abs(y) < h && Math.abs(z) < d; }
  if (geo.type === 'IcosahedronGeometry') { const r2 = (q.radius * [0.78, 0.92, 0.96][Math.min(2, q.detail)]) ** 2; return (x, y, z) => x * x + y * y + z * z < r2; }
  if (geo.type === 'CylinderGeometry' && !q.openEnded) { const k = Math.cos(Math.PI / q.radialSegments) * 0.99, h = q.height / 2; return (x, y, z) => { const r = (q.radiusBottom + (q.radiusTop - q.radiusBottom) * (y + h) / (2 * h)) * k; return Math.abs(y) < h * 0.995 && r > 0 && x * x + z * z < r * r; }; }
  return null;
}

// tint 1: the instance colour. tint 2: an accent colour picked by the instance's seed. variant 1 to 4: shown on a quarter of instances; -1 to -4: hidden on that quarter.
function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], tint = 0, kind = 0, variant = 0, round = false, pivot = 0, sign = 1, den = 1 } = {}) {
  if (light.px && geo.userData.again && !geo.attributes.position.version) geo = geo.userData.again(light.px * Math.max(...s.map(Math.abs))) || geo;
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), solid = light.px && !variant && kind !== K.limb && kind !== K.petal && kind !== K.wag && !geo.attributes.position.version && body(geo);
  const n = g.attributes.position.count, k = new Float32Array(n * 4), va = new Float32Array(n), col = new Float32Array(n * 3);
  m4.compose(v.set(...p), q.setFromEuler(e.set(...r)), sc.set(...s));
  g.applyMatrix4(m4); if (solid) g.userData = { ...g.userData, solid, back: m4.clone().invert() };
  if (!round) g.computeVertexNormals();
  const c = new THREE.Color(color), pos = g.attributes.position, nor = g.attributes.normal, cells = g.userData.cells || geo.userData.cells;
  for (let i = 0; i < n; i++) {
    nv.fromBufferAttribute(nor, i);
    // Undersides are darker, as if lit by the ground alone.
    const under = nv.y < -0.5 ? 0.72 : 1;
    // Flat roofs are a muted slate, not the wall colour.
    if (cells && nv.y > 0.7) { col.set([0.42, 0.33, 0.38], i * 3); k[i * 4] = 0.35; k[i * 4 + 1] = 0; va[i] = variant; continue; }
    col[i * 3] = c.r * under; col[i * 3 + 1] = c.g * under; col[i * 3 + 2] = c.b * under;
    let kd = kind, u = 0, w = 0;
    if (cells) { u = cells[i * 2]; w = cells[i * 2 + 1]; if (Math.abs(nv.y) > 0.7) kd = 0; }
    else if (kind === K.limb || kind === K.petal || kind === K.wag) { u = pivot; w = sign; }
    else if (kind === K.rock || kind === K.skin) u = den;
    else if (kind === K.tiles || kind === K.boards || kind === K.panels || kind === K.straw) { u = (Math.abs(nv.x) > Math.abs(nv.z) ? pos.getZ(i) : pos.getX(i)) * den; w = pos.getY(i) * den; }
    k[i * 4] = tint === true ? 1 : +tint; k[i * 4 + 1] = kd; k[i * 4 + 2] = u; k[i * 4 + 3] = w; va[i] = variant;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aK', new THREE.BufferAttribute(k, 4));
  g.setAttribute('aVar', new THREE.BufferAttribute(va, 1));
  return g;
}
const NAMES = ['position', 'normal', 'color', 'aK', 'aVar'];
function merge(parts) {
  const total = parts.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const nm of NAMES) {
    const size = parts[0].attributes[nm].itemSize, arr = new Float32Array(total * size);
    let o = 0;
    for (const g of parts) { arr.set(g.attributes[nm].array, o); o += g.attributes[nm].array.length; }
    out.setAttribute(nm, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 10, open = false) => again(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), px => { const n = sides(Math.max(rt, rb) * px, seg); return n < seg && new THREE.CylinderGeometry(rt, rb, h, n, 1, open); });
const cone = (r, h, seg = 8) => again(new THREE.ConeGeometry(r, h, seg), px => { const n = sides(r * px, seg); return n < seg && new THREE.ConeGeometry(r, h, n); });
const ball = (r, d = 1) => again(new THREE.IcosahedronGeometry(r, d), px => {
  const n = r * px < 6.5 ? 0 : r * px < 21 ? 1 : 2; if (n >= d) return null; const g = new THREE.IcosahedronGeometry(r, n);
  if (!n) { const a = g.attributes.position, b = g.attributes.normal; for (let i = 0; i < a.count; i++) b.setXYZ(i, a.getX(i) / r, a.getY(i) / r, a.getZ(i) / r); } return g; }); // still shaded round
const torus = (r, t, a = 6, b = 18) => again(new THREE.TorusGeometry(r, t, a, b), px => { const m = Math.min(a, t * px < 0.8 ? 3 : t * px < 2 ? 4 : t * px < 4 ? 5 : 9), n = Math.min(b, sides(r * px, b) + 2); return (m < a || n < b) && new THREE.TorusGeometry(r, t, m, n); });

// A wall box whose sides count window cells: nx across the front, nz across the sides, ny floors.
function walls(w, h, d, nx, nz, ny) {
  const g = box(w, h, d).toNonIndexed(), uv = g.attributes.uv, n = uv.count, cells = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const f = Math.floor(i / 6); cells[i * 2] = uv.getX(i) * (f < 2 ? nz : nx) + f * 40; cells[i * 2 + 1] = uv.getY(i) * ny; }
  g.userData.cells = cells; g.userData.box = [w, h, d]; return g;
}
// The same for a many-sided drum.
function drum(rt, rb, h, seg, nu, ny) {
  const g = cyl(rt, rb, h, seg).toNonIndexed(), uv = g.attributes.uv, n = uv.count, cells = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { cells[i * 2] = uv.getX(i) * nu; cells[i * 2 + 1] = uv.getY(i) * ny; }
  g.userData.cells = cells; return g;
}
// A side profile (z forward, y up) pushed out to a width, with a small bevel: car bodies, gables, hulls.
function profile(pts, width, bevel = 0) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 1 });
  return g.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2);
}
// A low block with chamfered top edges.
function slab(w, h, d, c = 0.1) {
  const g = box(w, h, d).toNonIndexed(), pos = g.attributes.position;
  void c; for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) { pos.setX(i, pos.getX(i) - Math.sign(pos.getX(i)) * c); pos.setZ(i, pos.getZ(i) - Math.sign(pos.getZ(i)) * c); }
  return g;
}

const W = 0xffffff, INK = 0x262a45, IRON = 0x3a3f5c, CREAM = 0xf7ead0, STONE = 0xe3d2b6, WOOD = 0xa8693f, TRUNK = 0x6f4a4a, GLASS = 0x3c5870, BRASS = 0xd9a441,
  CORAL = 0xe8644a, TEAL = 0x1f8a85, PLUM = 0x6a3d6b, SKIN = 0xc98f68;

const wheel = (x, y, z, r, w = 0.22) => [part(cyl(r, r, w, 12), 0x23243a, { p: [x, y, z], r: [0, 0, Math.PI / 2] }), part(cyl(r * 0.5, r * 0.5, w + 0.03, 8), 0xd9d3c4, { p: [x, y, z], r: [0, 0, Math.PI / 2] })];
const leaf = (r, x, y, z, s = [1, 0.86, 1], o = {}) => part(ball(r, r > 1 ? 2 : 1), W, { p: [x, y, z], s, tint: 1, kind: K.leaf, round: true, ...o });
const awning = (w, d, y, z, col, n, o = {}) => Array.from({ length: n }, (_, i) => part(box(w / n, 0.07, d), i % 2 ? CREAM : col, { p: [-w / 2 + w / n * (i + 0.5), y, z], r: [0.38, 0, 0], tint: i % 2 ? 0 : o.tint || 0, variant: o.variant || 0 }));
const cornice = (w, h, d, y, col = CREAM) => [part(box(w, h, d), col, { p: [0, y, 0] }), part(box(w + h * 0.9, h * 0.45, d + h * 0.9), col, { p: [0, y + h * 0.72, 0] }), part(box(w * 0.93, 0.08, d * 0.93), 0x86788a, { p: [0, y + h * 0.95 + 0.01, 0] })];
const parapet = (w, d, y, h, t, col = STONE, tint = 0) => [[0, d / 2 - t / 2, w, t], [0, -d / 2 + t / 2, w, t], [w / 2 - t / 2, 0, t, d], [-w / 2 + t / 2, 0, t, d]].map(([x, z, a, b]) => part(box(a, h, b), col, { p: [x, y + h / 2, z], tint }));
const tank = (x, y, z, r, h, variant = 0) => [part(cyl(r, r, h, 10), WOOD, { p: [x, y + 1 + h / 2, z], kind: K.boards, den: 2.4, variant }), part(cone(r * 1.15, r * 0.7, 10), PLUM, { p: [x, y + 1 + h + r * 0.35, z], variant }),
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => part(box(0.14, 1.1, 0.14), IRON, { p: [x + a * r * 0.6, y + 0.5, z + b * r * 0.6], variant }))];
const roofGarden = (x, y, z, w, d, variant = 0) => [part(slab(w, 0.35, d, 0.08), 0x9a6b4d, { p: [x, y + 0.17, z], variant }), part(box(w - 0.3, 0.12, d - 0.3), 0x79a86e, { p: [x, y + 0.38, z], kind: K.leaf, variant }),
  ...[-0.3, 0.05, 0.34].map((f, i) => part(ball(0.5 + i * 0.12), 0x5f9d74, { p: [x + f * w, y + 0.75, z + (i - 1) * d * 0.22], kind: K.leaf, round: true, variant }))];
const vents = (x, y, z, variant = 0) => [part(box(1.3, 0.8, 1.0), 0xc9c6cf, { p: [x, y + 0.4, z], variant }), part(cyl(0.36, 0.36, 0.1, 10), INK, { p: [x, y + 0.85, z], variant })];

function human(kindOf) {
  // Adult proportions: about seven and a half heads tall, long legs, coats, bags and hats.
  const leg = (sx, sign) => [part(box(0.17, 0.88, 0.2), INK, { p: [sx, 0.48, 0], kind: K.limb, pivot: 0.92, sign }), part(box(0.17, 0.09, 0.32), 0x4a2f2a, { p: [sx, 0.045, 0.05], kind: K.limb, pivot: 0.92, sign })];
  const arm = (sx, sign) => [part(box(0.13, 0.62, 0.15), W, { p: [sx, 1.17, 0], r: [0, 0, Math.sign(sx) * 0.1], tint: 1, kind: K.limb, pivot: 1.46, sign }), part(box(0.1, 0.12, 0.11), SKIN, { p: [sx * 1.09, 0.82, 0], kind: K.limb, pivot: 1.46, sign })];
  return [
    ...leg(0.11, 1), ...leg(-0.11, -1), ...arm(0.35, -1), ...arm(-0.35, 1),
    part(cyl(0.27, 0.22, 0.58, 8), W, { p: [0, 1.2, 0], s: [1, 1, 0.62], tint: 1 }),
    part(cyl(0.22, 0.32, 0.5, 8), W, { p: [0, 0.82, 0], s: [1, 1, 0.68], tint: 1, variant: 1 }),
    part(cyl(0.22, 0.32, 0.5, 8), W, { p: [0, 0.82, 0], s: [1, 1, 0.68], tint: 1, variant: 3 }),
    part(box(0.36, 0.09, 0.27), 0x4a2f2a, { p: [0, 0.93, 0] }),
    part(box(0.1, 0.36, 0.04), CREAM, { p: [0, 1.28, 0.16] }),
    part(cyl(0.065, 0.075, 0.1, 6), SKIN, { p: [0, 1.52, 0] }),
    part(ball(0.135, 1), SKIN, { p: [0, 1.66, 0], s: [0.88, 1.12, 0.96], round: true }),
    part(ball(0.15, 1), 0x3a2630, { p: [0, 1.72, -0.035], s: [0.95, 0.85, 0.95], round: true, variant: 1 }), part(ball(0.12, 1), 0x3a2630, { p: [0, 1.58, -0.1], round: true, variant: 1 }),
    part(cyl(0.24, 0.24, 0.025, 12), PLUM, { p: [0, 1.74, 0], variant: 2 }), part(cyl(0.12, 0.14, 0.13, 10), PLUM, { p: [0, 1.81, 0], variant: 2 }),
    part(ball(0.15, 1), 0x8f8a94, { p: [0, 1.72, -0.03], s: [0.96, 0.78, 0.96], round: true, variant: 3 }),
    part(ball(0.15, 1), 0xb5713a, { p: [0, 1.725, -0.03], s: [0.95, 0.75, 0.95], round: true, variant: 4 }),
    part(box(0.1, 0.3, 0.36), WOOD, { p: [0.46, 0.68, 0.02], variant: 2 }), part(box(0.34, 0.36, 0.14), TEAL, { p: [0, 1.2, -0.22], variant: 4 }),
    ...(kindOf || []),
  ];
}
function fourLegs(w, h, l, t, tint = 1) { return [[1, 1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, 1]].map(([x, z, s]) => part(box(t, h, t), W, { p: [x * w, h / 2, z * l], tint, kind: K.limb, pivot: h, sign: s })); }

const BUILDERS = {
  flower: () => [
    part(cyl(0.016, 0.022, 0.26, 4, true), 0x4d8a5e, { p: [0, 0.13, 0] }),
    ...[0, 1, 2, 3, 4].map(i => { const a = i * Math.PI * 0.4; return part(ball(0.075, 0), W, { p: [Math.cos(a) * 0.09, 0.29, Math.sin(a) * 0.09], s: [1, 0.45, 1], tint: 1 }); }),
    part(ball(0.055, 0), BRASS, { p: [0, 0.33, 0] }), part(box(0.2, 0.012, 0.07), 0x5f9d6a, { p: [0.03, 0.07, 0], r: [0, 0.6, 0.3] }),
  ],
  cone: () => [
    part(slab(0.42, 0.06, 0.42, 0.03), INK, { p: [0, 0.03, 0] }), part(cyl(0.04, 0.17, 0.52, 12), CORAL, { p: [0, 0.32, 0] }),
    part(cyl(0.092, 0.128, 0.13, 12), CREAM, { p: [0, 0.36, 0], s: [1.04, 1, 1.04] }),
  ],
  bollard: () => [part(cyl(0.1, 0.13, 0.7, 8), IRON, { p: [0, 0.35, 0] }), part(cyl(0.12, 0.12, 0.08, 8), BRASS, { p: [0, 0.6, 0] }), part(ball(0.12), IRON, { p: [0, 0.74, 0], round: true })],
  hydrant: () => [
    part(cyl(0.18, 0.2, 0.08, 10), IRON, { p: [0, 0.04, 0] }), part(cyl(0.13, 0.15, 0.42, 10), W, { p: [0, 0.29, 0], tint: 1 }), part(cyl(0.17, 0.17, 0.05, 10), W, { p: [0, 0.5, 0], tint: 1 }),
    part(ball(0.13), W, { p: [0, 0.54, 0], tint: 1, round: true }), part(cyl(0.05, 0.05, 0.44, 8), BRASS, { p: [0, 0.36, 0], r: [0, 0, Math.PI / 2] }), part(cyl(0.07, 0.07, 0.08, 8), BRASS, { p: [0, 0.32, 0.15], r: [Math.PI / 2, 0, 0] }),
  ],
  pigeon: () => [
    part(ball(0.15), W, { p: [0, 0.21, 0], s: [0.8, 0.78, 1.35], tint: 1, round: true }), part(ball(0.075), 0x4c6b73, { p: [0, 0.36, 0.15], round: true }),
    part(cyl(0.045, 0.08, 0.14, 6), 0x4f8a86, { p: [0, 0.29, 0.12], r: [0.5, 0, 0] }), part(cone(0.022, 0.07, 4), BRASS, { p: [0, 0.355, 0.24], r: [Math.PI / 2, 0, 0] }),
    part(box(0.13, 0.025, 0.2), INK, { p: [0, 0.21, -0.23], r: [0.25, 0, 0] }), ...[-1, 1].map(s => part(box(0.02, 0.1, 0.02), CORAL, { p: [s * 0.045, 0.05, 0.01] })),
  ],
  bin: () => [
    part(cyl(0.29, 0.24, 0.72, 12), W, { p: [0, 0.4, 0], tint: 1, kind: K.boards, den: 6 }), part(cyl(0.31, 0.31, 0.06, 12), INK, { p: [0, 0.76, 0] }),
    part(cyl(0.08, 0.31, 0.12, 12), INK, { p: [0, 0.84, 0] }), part(cyl(0.26, 0.28, 0.05, 12), INK, { p: [0, 0.03, 0] }),
  ],
  crate: () => [part(box(0.62, 0.46, 0.5), 0xc98d55, { p: [0, 0.24, 0], kind: K.boards, den: 5, r: [0, 0.1, 0] }),
    ...[[-0.17, -0.1], [0.02, 0.08], [0.18, -0.08], [-0.12, 0.13], [0.17, 0.13]].map(([x, z]) => part(ball(0.11), W, { p: [x, 0.49, z], tint: 1, round: true }))],
  cat: () => [
    part(ball(0.16), W, { p: [0, 0.3, -0.02], s: [0.78, 0.85, 1.65], tint: 1, round: true }), part(ball(0.12), W, { p: [0, 0.46, 0.27], s: [1, 0.92, 0.95], tint: 1, round: true }),
    ...[-1, 1].map(s => part(cone(0.04, 0.09, 4), W, { p: [s * 0.065, 0.57, 0.27], tint: 1 })), part(cyl(0.018, 0.026, 0.36, 5), W, { p: [0, 0.46, -0.33], r: [-0.5, 0, 0], tint: 1 }), ...fourLegs(0.075, 0.22, 0.17, 0.055),
  ],
  sapling: () => [
    part(slab(0.56, 0.12, 0.56, 0.05), 0x8a5a48, { p: [0, 0.06, 0] }), part(cyl(0.035, 0.05, 0.85, 5, true), TRUNK, { p: [0, 0.5, 0] }),
    leaf(0.32, 0, 1.0, 0, [1, 1.1, 1]), leaf(0.22, 0.13, 1.3, 0.05), leaf(0.2, -0.17, 1.14, -0.1),
  ],
  planter: () => [part(slab(1.1, 0.42, 0.5, -0.04), STONE, { p: [0, 0.21, 0] }), part(box(1.0, 0.05, 0.42), 0x5c4038, { p: [0, 0.42, 0] }),
    ...[-0.36, -0.12, 0.12, 0.36].map((x, i) => part(ball(0.17), i % 2 ? 0x74a874 : W, { p: [x, 0.56, (i % 2) * 0.08 - 0.04], tint: i % 2 ? 0 : 1, kind: K.leaf, round: true }))],
  mailbox: () => [
    part(cyl(0.3, 0.32, 0.12, 12), INK, { p: [0, 0.06, 0] }), part(cyl(0.27, 0.27, 0.95, 12), CORAL, { p: [0, 0.58, 0] }), part(cyl(0.32, 0.3, 0.08, 12), CORAL, { p: [0, 1.08, 0] }),
    part(cyl(0.08, 0.31, 0.14, 12), CORAL, { p: [0, 1.19, 0] }), part(box(0.28, 0.05, 0.05), INK, { p: [0, 0.92, 0.26] }), part(box(0.2, 0.15, 0.03), CREAM, { p: [0, 0.68, 0.27] }),
  ],
  person: () => human(),
  bicycle: () => [
    ...[-0.46, 0.46].flatMap(z => [part(torus(0.3, 0.03, 4, 16), INK, { p: [0, 0.32, z], r: [0, Math.PI / 2, 0] }), part(cyl(0.05, 0.05, 0.08, 6), BRASS, { p: [0, 0.32, z], r: [0, 0, Math.PI / 2] })]),
    ...[[0, 0.5, 0.18, 0.66, 0.75], [0, 0.55, -0.12, 0.55, -0.2], [0, 0.78, 0.1, 0.56, 1.48], [0, 0.55, 0.4, 0.52, -0.25], [0, 0.45, -0.3, 0.42, 1.2]].map(([x, y, z, l, r]) => part(box(0.045, l, 0.045), W, { p: [x, y, z], r: [r, 0, 0], tint: 1 })),
    part(box(0.14, 0.06, 0.26), 0x4a2f2a, { p: [0, 0.86, -0.18] }), part(box(0.5, 0.04, 0.04), IRON, { p: [0, 0.9, 0.36] }), part(box(0.3, 0.2, 0.24), WOOD, { p: [0, 0.78, 0.56], kind: K.boards, den: 8 }),
  ],
  dog: () => [
    part(ball(0.23), W, { p: [0, 0.52, -0.02], s: [0.78, 0.82, 1.75], tint: 1, round: true }), part(ball(0.17), W, { p: [0, 0.78, 0.44], s: [0.9, 0.95, 1.05], tint: 1, round: true }),
    part(box(0.14, 0.12, 0.2), W, { p: [0, 0.73, 0.62], tint: 1 }), part(box(0.07, 0.06, 0.04), INK, { p: [0, 0.77, 0.73] }), part(cyl(0.09, 0.13, 0.24, 6), W, { p: [0, 0.66, 0.32], r: [0.6, 0, 0], tint: 1 }),
    ...[-1, 1].map(s => part(box(0.05, 0.2, 0.12), 0x5a3a34, { p: [s * 0.15, 0.78, 0.4], r: [0, 0, s * 0.25] })), part(cyl(0.02, 0.035, 0.34, 5), W, { p: [0, 0.74, -0.45], r: [-0.7, 0, 0], tint: 1 }),
    part(torus(0.13, 0.025, 4, 10), CORAL, { p: [0, 0.68, 0.33], r: [-0.95, 0, 0] }), ...fourLegs(0.12, 0.42, 0.28, 0.085),
  ],
  lamp: () => [
    part(cyl(0.17, 0.24, 0.24, 8), IRON, { p: [0, 0.12, 0] }), part(cyl(0.1, 0.15, 0.6, 8), IRON, { p: [0, 0.5, 0] }), part(cyl(0.05, 0.065, 3.3, 6, true), IRON, { p: [0, 2.4, 0] }),
    part(box(1.0, 0.06, 0.06), IRON, { p: [0, 3.86, 0] }), ...[-0.46, 0.46].flatMap(x => [part(cyl(0.15, 0.1, 0.32, 6), 0xffe3a3, { p: [x, 3.64, 0], kind: K.lamp }), part(cone(0.22, 0.16, 6), IRON, { p: [x, 3.88, 0] })]),
    part(cyl(0.12, 0.09, 0.34, 6), 0xffe3a3, { p: [0, 4.14, 0], kind: K.lamp }), part(cone(0.2, 0.18, 6), IRON, { p: [0, 4.4, 0] }),
  ],
  bench: () => [
    ...[0, 1, 2].map(i => part(box(2.1, 0.06, 0.15), WOOD, { p: [0, 0.47, -0.12 + i * 0.18] })), ...[0, 1].map(i => part(box(2.1, 0.15, 0.05), WOOD, { p: [0, 0.68 + i * 0.2, -0.25 - i * 0.04], r: [-0.14, 0, 0] })),
    ...[-0.85, 0.85].flatMap(x => [part(box(0.07, 0.46, 0.5), IRON, { p: [x, 0.23, 0.04] }), part(box(0.07, 0.55, 0.07), IRON, { p: [x, 0.72, -0.27], r: [-0.14, 0, 0] }), part(box(0.07, 0.05, 0.44), IRON, { p: [x, 0.68, 0.04] })]),
  ],
  hedge: () => [part(slab(2.2, 0.95, 0.75, 0.09), W, { p: [0, 0.47, 0], tint: 1, kind: K.leaf }), part(ball(0.42), W, { p: [0.95, 1.05, 0], tint: 1, kind: K.leaf, round: true }), part(ball(0.42), W, { p: [-0.95, 1.05, 0], tint: 1, kind: K.leaf, round: true })],
  car: () => [
    part(profile([[-1.42, 0.34], [-1.46, 0.72], [-1.36, 0.9], [-0.5, 0.95], [0.62, 0.93], [1.32, 0.8], [1.45, 0.62], [1.42, 0.34]], 1.5, 0.08), W, { tint: 1 }),
    part(profile([[-1.12, 0.9], [-0.78, 1.36], [0.22, 1.36], [0.74, 0.92]], 1.3, 0.06), GLASS, { kind: K.glass }), part(profile([[-0.82, 1.32], [-0.74, 1.45], [0.16, 1.45], [0.26, 1.32]], 1.26, 0.05), W, { tint: 1 }),
    part(box(1.34, 0.42, 0.09), W, { p: [0, 1.12, -0.22], tint: 1 }), part(box(1.52, 0.09, 2.7), INK, { p: [0, 0.34, 0] }),
    ...[-1, 1].flatMap(s => [part(cyl(0.12, 0.12, 0.05, 10), 0xfff0c2, { p: [s * 0.5, 0.66, 1.44], r: [Math.PI / 2, 0, 0], kind: K.lamp }), part(box(0.24, 0.12, 0.04), CORAL, { p: [s * 0.52, 0.7, -1.44], kind: K.lamp }), ...[-0.88, 0.88].flatMap(z => wheel(s * 0.68, 0.3, z, 0.3))]),
    part(box(0.7, 0.05, 0.6), WOOD, { p: [0, 1.5, -0.28], variant: 2 }), part(slab(0.5, 0.26, 0.42), BRASS, { p: [0, 1.63, -0.28], variant: 2 }),
  ],
  tree: () => [
    part(cyl(0.12, 0.22, 1.9, 7, true), TRUNK, { p: [0, 0.95, 0] }), part(cyl(0.05, 0.1, 1.0, 5, true), TRUNK, { p: [0.3, 1.9, 0.1], r: [0, 0, -0.6] }),
    leaf(1.12, 0, 2.55, 0), leaf(0.82, 0.62, 3.1, 0.25), leaf(0.78, -0.55, 3.2, -0.2), leaf(0.66, 0.05, 3.75, 0), leaf(0.5, -0.75, 2.35, 0.6),
  ],
  cafe: () => [
    part(cyl(0.5, 0.5, 0.05, 14), CREAM, { p: [0, 0.74, 0] }), part(cyl(0.05, 0.05, 2.4, 6), IRON, { p: [0, 1.2, 0] }), part(cyl(0.3, 0.34, 0.08, 10), IRON, { p: [0, 0.04, 0] }),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const g = new THREE.ConeGeometry(1.45, 0.55, 1, 1, true, i * Math.PI / 4, Math.PI / 4); return part(g, i % 2 ? CREAM : W, { p: [0, 2.35, 0], tint: i % 2 ? 0 : 1 }); }), part(ball(0.07, 0), BRASS, { p: [0, 2.66, 0] }),
    ...[0.6, 2.7, 4.8].flatMap(a => { const x = Math.cos(a) * 0.98, z = Math.sin(a) * 0.98; return [part(box(0.4, 0.05, 0.4), CORAL, { p: [x, 0.45, z], r: [0, -a, 0] }), part(box(0.05, 0.46, 0.4), CORAL, { p: [x * 1.19, 0.7, z * 1.19], r: [0, -a, 0] }), part(cyl(0.03, 0.12, 0.44, 5), IRON, { p: [x, 0.22, z] })]; }),
    part(cyl(0.05, 0.04, 0.09, 6), TEAL, { p: [0.22, 0.81, 0.1] }), part(cyl(0.05, 0.04, 0.09, 6), CORAL, { p: [-0.18, 0.81, -0.16] }),
  ],
  kiosk: () => [
    part(cyl(1.55, 1.6, 0.18, 8), STONE, { p: [0, 0.09, 0] }), part(cyl(1.36, 1.36, 0.95, 8), W, { p: [0, 0.65, 0], tint: 1, kind: K.boards, den: 3 }), part(drum(1.28, 1.28, 1.05, 8, 8, 1), 0xffe9bd, { p: [0, 1.65, 0], kind: K.shopfront }),
    ...Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4 - Math.PI / 8; return part(box(0.1, 1.1, 0.1), W, { p: [Math.sin(a) * 1.32, 1.66, Math.cos(a) * 1.32], tint: 1 }); }),
    part(cyl(1.62, 1.72, 0.14, 8), CREAM, { p: [0, 2.24, 0] }), part(cyl(0.42, 1.62, 0.52, 8), 0xffffff, { p: [0, 2.56, 0], tint: 2, kind: K.tiles, den: 3 }), part(cyl(0.3, 0.36, 0.2, 8), CREAM, { p: [0, 2.9, 0] }), part(ball(0.14), BRASS, { p: [0, 3.06, 0], round: true }),
    part(cyl(1.5, 1.5, 0.07, 8), WOOD, { p: [0, 1.13, 0] }),
  ],
  stall: () => [
    part(box(2.5, 0.8, 1.1), WOOD, { p: [0, 0.42, 0.1], kind: K.boards, den: 3 }), ...[[-1.2, 0.85], [1.2, 0.85], [-1.2, -0.75], [1.2, -0.75]].map(([x, z]) => part(box(0.09, 2.3, 0.09), INK, { p: [x, 1.15, z] })),
    ...Array.from({ length: 7 }, (_, i) => part(profile([[-1.0, 2.2], [0, 2.75], [1.15, 2.08], [1.15, 2.0], [0, 2.66], [-1.0, 2.12]], 2.8 / 7), i % 2 ? CREAM : W, { p: [-1.2 + i * 0.4, 0, 0], tint: i % 2 ? 0 : 1 })),
    ...Array.from({ length: 10 }, (_, i) => part(ball(0.17, 0), [CORAL, BRASS, 0x7aa86a, 0xd98aa0, 0xe9a24a][Math.floor(i / 2)], { p: [-0.98 + Math.floor(i / 2) * 0.49, 0.9, i % 2 ? 0.36 : -0.06], round: true })), part(box(0.7, 0.4, 0.05), CREAM, { p: [0, 1.86, -0.72] }),
  ],
  container: () => [part(box(2.3, 2.3, 4.6), W, { p: [0, 1.28, 0], tint: 1, kind: K.boards, den: 2.2 }), ...[-1, 1].flatMap(x => [-1, 1].map(z => part(box(0.16, 2.44, 0.16), INK, { p: [x * 1.12, 1.24, z * 2.28] }))), ...[0.1, 2.44].flatMap(y => [part(box(2.36, 0.12, 4.66), INK, { p: [0, y, 0] })]), part(box(2.2, 0.04, 4.5), W, { p: [0, 2.52, 0], tint: 1 }), ...[-0.5, 0.5].map(x => part(box(0.07, 2.0, 0.06), CREAM, { p: [x, 1.25, 2.33] }))],
  van: () => [
    part(profile([[-2.2, 0.42], [-2.24, 2.2], [-2.08, 2.38], [0.95, 2.38], [1.3, 2.2], [1.72, 1.35], [2.2, 1.15], [2.24, 0.42]], 1.9, 0.09), W, { tint: 1 }),
    part(profile([[1.0, 1.32], [1.05, 2.12], [1.28, 2.12], [1.66, 1.32]], 1.94, 0.02), GLASS, { kind: K.glass }), part(box(1.93, 0.62, 2.5), CREAM, { p: [0, 1.5, -0.75] }), part(box(1.95, 0.12, 2.5), W, { p: [0, 1.5, -0.75], tint: 2 }),
    part(box(1.94, 0.1, 4.3), INK, { p: [0, 0.42, 0] }), ...[-1, 1].flatMap(s => [part(cyl(0.14, 0.14, 0.05, 10), 0xfff0c2, { p: [s * 0.66, 0.84, 2.24], r: [Math.PI / 2, 0, 0], kind: K.lamp }), part(box(0.16, 0.34, 0.05), CORAL, { p: [s * 0.8, 0.9, -2.25], kind: K.lamp }), ...[-1.35, 1.35].flatMap(z => wheel(s * 0.88, 0.38, z, 0.38))]),
  ],
  bigtree: () => [
    part(cyl(0.26, 0.55, 3.2, 8), TRUNK, { p: [0, 1.6, 0] }), part(cyl(0.12, 0.2, 2.0, 6, true), TRUNK, { p: [0.75, 3.3, 0], r: [0, 0, -0.7] }), part(cyl(0.1, 0.18, 2.0, 6, true), TRUNK, { p: [-0.6, 3.4, 0.3], r: [0.3, 0, 0.6] }),
    leaf(1.9, 0, 4.5, 0), leaf(1.35, 1.35, 5.0, 0.4), leaf(1.3, -1.3, 5.1, -0.3), leaf(1.3, 0.1, 6.2, 0.1), leaf(1.05, 0.5, 4.2, 1.5), leaf(1.0, -0.8, 4.1, -1.4),
  ],
  bus: () => [
    part(profile([[-2.95, 0.4], [-3.0, 2.85], [-2.85, 3.05], [2.75, 3.05], [2.98, 2.8], [3.0, 0.4]], 2.4, 0.09), W, { tint: 1 }), part(walls(2.46, 0.82, 5.3, 2, 6, 1), GLASS, { p: [0, 2.15, -0.1], kind: K.glass }),
    ...[-1.95, -1.08, -0.2, 0.68, 1.56].map(z => part(box(2.5, 0.84, 0.1), W, { p: [0, 2.15, z], tint: 1 })), part(box(2.1, 1.05, 0.05), GLASS, { p: [0, 1.95, 3.0], kind: K.glass }), part(box(1.3, 0.24, 0.06), 0xffd98a, { p: [0, 2.74, 3.0], kind: K.lamp }),
    part(box(2.46, 0.16, 5.95), CREAM, { p: [0, 1.48, 0] }), part(box(2.44, 0.12, 5.9), INK, { p: [0, 0.42, 0] }), part(slab(1.4, 0.24, 2.0, 0.08), CREAM, { p: [0, 3.12, -0.9] }),
    ...[-1, 1].flatMap(s => [part(cyl(0.15, 0.15, 0.05, 10), 0xfff0c2, { p: [s * 0.85, 0.82, 3.01], r: [Math.PI / 2, 0, 0], kind: K.lamp }), part(box(0.2, 0.3, 0.05), CORAL, { p: [s * 0.95, 0.95, -3.0], kind: K.lamp }), ...[-1.95, 1.95].flatMap(z => wheel(s * 1.08, 0.5, z, 0.5, 0.28))]),
  ],
  fountain: () => [
    part(cyl(2.95, 3.05, 0.28, 16), STONE, { p: [0, 0.14, 0] }), part(cyl(2.7, 2.75, 0.4, 16, true), STONE, { p: [0, 0.46, 0] }), part(new THREE.RingGeometry(2.36, 2.72, 16).rotateX(-Math.PI / 2), CREAM, { p: [0, 0.66, 0] }), part(cyl(2.38, 2.38, 0.04, 16), 0x3fa6a8, { p: [0, 0.54, 0], kind: K.water }),
    part(cyl(0.28, 0.5, 1.0, 8), STONE, { p: [0, 1.0, 0] }), part(cyl(1.25, 0.5, 0.26, 14), CREAM, { p: [0, 1.5, 0] }), part(cyl(1.08, 1.08, 0.03, 14), 0x55b9b8, { p: [0, 1.64, 0], kind: K.water }), part(cyl(0.12, 0.2, 0.5, 8), STONE, { p: [0, 1.85, 0] }), part(ball(0.2), BRASS, { p: [0, 2.12, 0], round: true }),
    ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return part(cyl(0.05, 0.12, 1.0, 5), 0xc9f0ea, { p: [Math.cos(a) * 1.32, 1.05, Math.sin(a) * 1.32], kind: K.water }); }),
  ],
  statue: () => [part(cyl(1.7, 1.9, 0.4, 8), STONE, { p: [0, 0.2, 0] }), part(slab(1.7, 1.5, 1.7, 0.1), CREAM, { p: [0, 1.15, 0] })],
  house: () => [
    part(box(6.1, 0.4, 6.1), 0x8f7a78, { p: [0, 0.2, 0] }), part(walls(5.7, 3.6, 5.7, 3, 3, 2), W, { p: [0, 2.1, 0], tint: 1, kind: K.windows }),
    part(profile([[-3.4, 3.75], [0, 6.15], [3.4, 3.75], [3.4, 3.98], [0, 6.45], [-3.4, 3.98]], 6.5), W, { tint: 2, kind: K.tiles, den: 2 }), part(profile([[-2.85, 3.9], [2.85, 3.9], [0, 5.95]], 5.7), W, { tint: 1 }),
    part(box(0.75, 1.9, 0.75), 0xa85a4c, { p: [1.7, 5.7, -1.3], kind: K.boards, den: 5 }), part(box(0.9, 0.14, 0.9), CREAM, { p: [1.7, 6.42 - 0.02, -1.3] }),
    part(box(1.7, 0.16, 1.2), STONE, { p: [0, 0.3, 3.2] }), part(box(1.0, 1.9, 0.12), W, { p: [0, 1.4, 2.88], tint: 2 }), part(profile([[2.7, 2.55], [3.75, 2.3], [3.75, 2.42], [2.7, 2.72]], 1.9), W, { tint: 2 }), ...[-0.8, 0.8].map(x => part(box(0.1, 2.05, 0.1), CREAM, { p: [x, 1.35, 3.6] })),
    ...[-2, 2].map(x => part(slab(1.5, 0.6, 0.6, 0.08), 0x74a874, { p: [x, 0.5, 3.2], kind: K.leaf })),
    part(box(1.4, 1.2, 1.4), W, { p: [-1.5, 4.75, 1.9], tint: 1, variant: 1 }), part(profile([[1.0, 5.3], [2.85, 5.3], [2.85, 5.45], [1.0, 6.0]], 1.8), W, { p: [-1.5, 0, 0], tint: 2, variant: 1 }), part(box(0.8, 0.7, 0.08), GLASS, { p: [-1.5, 4.85, 2.62], kind: K.glass, variant: 1 }),
    part(box(1.6, 0.1, 1.2), INK, { p: [-1.5, 5.2, 1.35], r: [0.62, 0, 0], variant: 3, kind: K.glass }),
  ],
  townhouse: () => [
    part(box(6.0, 0.4, 6.0), 0x8f7a78, { p: [0, 0.2, 0] }), ...[-1, 1].flatMap(s => [
      part(walls(2.9, 7.0 + s * 0.5, 5.6, 2, 3, 3), W, { p: [s * 1.46, 3.8 + s * 0.25, 0], tint: s > 0 ? 1 : 2, kind: K.windows }), part(profile([[-2.95, 7.25 + s * 0.5], [0, 9.0 + s * 0.5], [2.95, 7.25 + s * 0.5]], 2.96), s > 0 ? PLUM : 0xb5574a, { p: [s * 1.46, 0, 0], kind: K.tiles, den: 2 }),
      part(profile([[2.7, 7.2 + s * 0.5], [2.95, 7.2 + s * 0.5], [2.95, 8.0 + s * 0.5], [2.7, 8.0 + s * 0.5]], 2.6), CREAM, { p: [s * 1.46, 0, 0] }), part(box(0.95, 2.0, 0.12), INK, { p: [s * 1.46 - 0.6, 1.4, 2.82] }), part(box(1.1, 0.2, 0.7), STONE, { p: [s * 1.46 - 0.6, 0.3, 3.0] }),
      part(box(0.6, 1.3, 0.6), 0xa85a4c, { p: [s * 2.3, 8.9 + s * 0.5, -0.9] })]),
  ],
  shop: () => [
    part(box(7.1, 0.35, 7.1), 0x8f7a78, { p: [0, 0.17, 0] }), part(walls(6.8, 2.4, 6.8, 3, 3, 1), 0xffe9bd, { p: [0, 1.5, 0], kind: K.shopfront }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(box(0.5, 2.5, 0.5), W, { p: [x * 3.25, 1.5, z * 3.25], tint: 1 })),
    part(box(7.1, 0.7, 7.1), W, { p: [0, 2.95, 0], tint: 2 }), part(box(4.4, 0.42, 0.1), CREAM, { p: [0, 2.96, 3.58] }), part(walls(6.7, 2.3, 6.7, 4, 4, 1), W, { p: [0, 4.4, 0], tint: 1, kind: K.windows }), ...cornice(6.95, 0.26, 6.95, 5.6), ...parapet(6.9, 6.9, 5.78, 0.36, 0.3, CREAM),
    ...awning(6.4, 1.4, 2.45, 4.0, W, 9, { tint: 2 }), ...vents(1.6, 5.7, -1.2, 1), ...vents(-1.4, 5.7, 1.2, 3), part(slab(2.6, 0.2, 2.6, 0.1), 0x79a86e, { p: [-1.2, 5.84, -0.6], kind: K.leaf, variant: 2 }), part(ball(0.4), 0x5f9d74, { p: [-1.8, 5.9, -1], s: [1, 0.5, 1], kind: K.leaf, round: true, variant: 2 }),
    part(box(2.2, 0.08, 2.2), GLASS, { p: [0.6, 5.9, 0.4], kind: K.glass, variant: 4 }),
  ],
  greenhouse: () => [
    part(box(6.6, 0.7, 6.6), 0xa85a4c, { p: [0, 0.35, 0], kind: K.boards, den: 4 }), part(walls(6.3, 2.2, 6.3, 6, 6, 2), 0x8fd0c4, { p: [0, 1.75, 0], kind: K.curtain }), part(profile([[-3.25, 2.85], [-2.3, 4.4], [0, 5.3], [2.3, 4.4], [3.25, 2.85]], 6.4), 0x8fd0c4, { kind: K.glass }),
    ...[-3.1, -1.55, 0, 1.55, 3.1].map(x => part(profile([[-3.35, 2.8], [-2.35, 4.46], [0, 5.42], [2.35, 4.46], [3.35, 2.8], [3.2, 2.8], [2.25, 4.32], [0, 5.24], [-2.25, 4.32], [-3.2, 2.8]], 0.14), CREAM, { p: [x, 0, 0] })), part(box(6.6, 0.14, 0.14), CREAM, { p: [0, 5.4, 0] }), part(box(1.4, 2.2, 0.12), CREAM, { p: [0, 1.5, 3.24] }), part(box(1.0, 1.8, 0.14), TEAL, { p: [0, 1.45, 3.26] }),
  ],
  crane: () => [
    part(slab(3.2, 0.8, 3.2, 0.2), STONE, { p: [0, 0.4, 0] }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(box(0.2, 17, 0.2), BRASS, { p: [x * 0.7, 9.2, z * 0.7] })),
    ...Array.from({ length: 9 }, (_, i) => [part(box(0.1, 2.3, 0.1), BRASS, { p: [0.7, 1.8 + i * 1.85, 0], r: [i % 2 ? 0.8 : -0.8, 0, 0] }), part(box(0.1, 2.3, 0.1), BRASS, { p: [-0.7, 1.8 + i * 1.85, 0], r: [i % 2 ? -0.8 : 0.8, 0, 0] }), part(box(0.1, 2.3, 0.1), BRASS, { p: [0, 1.8 + i * 1.85, 0.7], r: [0, 0, i % 2 ? 0.8 : -0.8] })]).flat(),
    part(box(1.7, 1.5, 1.9), CREAM, { p: [0, 18.2, 0.2] }), part(box(1.74, 0.6, 1.0), GLASS, { p: [0, 18.4, 0.7], kind: K.glass }), part(box(0.5, 0.5, 9.0), BRASS, { p: [0, 19.3, 1.0], kind: K.boards, den: 1.6 }), part(box(1.5, 1.3, 1.3), INK, { p: [0, 18.8, -3.0] }),
    part(cyl(0.03, 0.03, 9, 4), INK, { p: [0, 14.6, 4.6] }), part(box(1.3, 0.9, 1.3), WOOD, { p: [0, 9.8, 4.6], kind: K.boards, den: 3 }), part(cone(0.35, 1.2, 4), CORAL, { p: [0, 20.2, 0] }),
  ],
  apartment: () => [
    part(box(12.0, 0.5, 12.0), 0x8f7a78, { p: [0, 0.25, 0] }), part(walls(11.4, 3.2, 11.4, 5, 5, 1), 0xffe9bd, { p: [0, 2.0, 0], kind: K.shopfront }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(box(1.0, 3.3, 1.0), STONE, { p: [x * 5.4, 2.0, z * 5.4] })), ...cornice(11.7, 0.4, 11.7, 3.8),
    part(walls(11.2, 14.4, 11.2, 5, 5, 6), W, { p: [0, 11.2, 0], tint: 1, kind: K.windows }), ...[-1, 1].flatMap(s => [part(box(0.55, 14.4, 11.5), W, { p: [s * 5.45, 11.2, 0], tint: 1 }), part(box(11.5, 14.4, 0.55), W, { p: [0, 11.2, s * 5.45], tint: 1 })].slice(0, 0)),
    ...[1, 2, 3, 4].flatMap(f => [-1, 1].flatMap(s => [part(box(2.0, 0.14, 1.0), CREAM, { p: [s * 2.24, 4.1 + f * 2.4, 5.95] }), part(box(2.0, 0.62, 0.07), INK, { p: [s * 2.24, 4.5 + f * 2.4, 6.42], kind: K.boards, den: 5 }), part(box(1.0, 0.14, 2.0), CREAM, { p: [s * 5.95, 4.1 + f * 2.4, 0] }), part(box(0.07, 0.62, 2.0), INK, { p: [s * 6.42, 4.5 + f * 2.4, 0], kind: K.boards, den: 5 })])),
    ...cornice(11.5, 0.5, 11.5, 18.5), part(walls(8.4, 2.5, 8.4, 4, 4, 1), W, { p: [0, 20.2, 0], tint: 2, kind: K.windows }), ...cornice(8.6, 0.24, 8.6, 21.5), ...parapet(11.4, 11.4, 18.9, 0.6, 0.3, STONE),
    ...tank(1.8, 21.7, -1.6, 1.15, 1.5, 1), ...roofGarden(0, 21.7, 0, 5.6, 5.2, 2), ...vents(-1.6, 21.7, 1.5, 3), part(cyl(0.06, 0.06, 2.2, 5), INK, { p: [2.2, 22.6, 2.2], variant: 3 }), ...tank(-1.8, 21.7, 1.4, 1.0, 1.3, 4), ...[[-4.9, 0], [4.9, 2], [0, -4.9]].map(([x, z]) => part(ball(0.55), 0x5f9d74, { p: [x, 19.4, z], kind: K.leaf, round: true })),
  ],
  hall: () => [
    part(box(12, 0.8, 11), STONE, { p: [0, 0.4, 0] }), part(walls(11, 6.2, 8.4, 5, 4, 2), W, { p: [0, 3.9, -0.6], tint: 1, kind: K.windows }), ...cornice(11.4, 0.4, 8.8, 7.1).map(g => g.translate(0, 0, -0.6)), part(profile([[-5.4, 7.4], [-0.6, 10.2], [4.2, 7.4]], 11.6), 0x2f7f7c, { kind: K.tiles, den: 1.4 }),
    ...[-4.2, -2.5, 2.5, 4.2].map(x => part(cyl(0.34, 0.4, 5.0, 10), CREAM, { p: [x, 3.3, 4.5] })), part(box(10, 0.6, 1.6), CREAM, { p: [0, 6.0, 4.4] }), ...[0, 1, 2].map(i => part(box(5 - i * 0.4, 0.27, 0.5), STONE, { p: [0, 0.14 + i * 0.27, 5.9 - i * 0.4] })),
    part(box(3.4, 14, 3.4), W, { p: [0, 7.8, 2.4], tint: 1 }), ...cornice(3.6, 0.3, 3.6, 12.2).map(g => g.translate(0, 0, 2.4)), ...[0, 1, 2, 3].flatMap(i => { const a = i * Math.PI / 2; return [part(cyl(1.2, 1.2, 0.1, 18), CREAM, { p: [Math.sin(a) * 1.76, 13.7, 2.4 + Math.cos(a) * 1.76], r: [Math.PI / 2, 0, -a].map((x, j) => j === 0 ? (i % 2 ? 0 : x) : j === 2 ? (i % 2 ? Math.PI / 2 : 0) : 0), kind: K.lamp }), part(box(i % 2 ? 0.12 : 0.12, 0.8, i % 2 ? 0.12 : 0.12), INK, { p: [Math.sin(a) * 1.84, 14.0, 2.4 + Math.cos(a) * 1.84] }), part(box(i % 2 ? 0.1 : 0.6, 0.1, i % 2 ? 0.6 : 0.1), INK, { p: [Math.sin(a) * 1.84 + (i % 2 ? 0 : 0.25), 13.7, 2.4 + Math.cos(a) * 1.84 + (i % 2 ? 0.25 : 0)] })]; }),
    ...cornice(3.6, 0.3, 3.6, 15.1).map(g => g.translate(0, 0, 2.4)), part(cone(2.5, 4.4, 4), 0x2f7f7c, { p: [0, 17.7, 2.4], r: [0, Math.PI / 4, 0], kind: K.tiles, den: 1.6 }), part(ball(0.3), BRASS, { p: [0, 20.1, 2.4], round: true }), part(box(1.8, 3.0, 0.14), PLUM, { p: [0, 2.3, 4.14] }),
  ],
  warehouse: () => [
    part(box(12.2, 0.4, 12.2), 0x8f7a78, { p: [0, 0.2, 0] }), part(box(11.6, 6.0, 11.6), W, { p: [0, 3.4, 0], tint: 1, kind: K.boards, den: 2.4 }), ...[-1, 0, 1].flatMap(i => [part(profile([[-1.93, 6.3], [1.93, 6.3], [1.5, 8.6]], 11.7), W, { p: [0, 0, i * 3.86], tint: 2, kind: K.tiles, den: 1.6 }), part(box(10.6, 1.7, 0.1), GLASS, { p: [0, 7.5, i * 3.86 + 1.76], r: [0.19 - 0.38, 0, 0], kind: K.glass })]),
    ...[-3.4, 0, 3.4].map(x => part(box(2.6, 3.4, 0.14), x ? 0x4a6f86 : BRASS, { p: [x, 2.1, 5.84], kind: K.boards, den: 4 })), ...[-3.4, 0, 3.4].map(x => part(box(2.9, 0.12, 1.3), INK, { p: [x, 4.0, 6.3], r: [0.12, 0, 0] })), part(cyl(0.55, 0.7, 6.4, 10), 0xa85a4c, { p: [4.4, 9.2, -4.2], kind: K.boards, den: 3 }), part(cyl(0.72, 0.72, 0.4, 10), CREAM, { p: [4.4, 12.2, -4.2] }),
  ],
  airship: () => [
    part(ball(4.0, 2), W, { p: [0, 7.4, 0], s: [0.95, 0.95, 2.0], tint: 1, round: true }), ...[-1, 1].map(s => part(ball(4.03, 2), CREAM, { p: [0, 7.4, 0], s: [0.96, 0.2, 2.0], round: true, r: [0, 0, s * 0.5] })), part(slab(1.9, 1.5, 5.0, 0.15), WOOD, { p: [0, 2.7, 0.6], kind: K.boards, den: 3 }), part(walls(1.96, 0.6, 4.4, 2, 7, 1), 0xffe9bd, { p: [0, 2.9, 0.6], kind: K.shopfront }),
    ...[-1, 1].flatMap(s => [part(profile([[-8.4, 0], [-6.6, 0], [-5.6, 2.6], [-8.0, 3.2]], 0.16), CORAL, { p: [0, 7.4, 0], r: [0, 0, s * Math.PI / 2] }), part(cyl(0.3, 0.3, 1.1, 8), INK, { p: [s * 1.7, 2.7, -1.2], r: [Math.PI / 2, 0, 0] }), part(box(0.08, 1.7, 0.2), BRASS, { p: [s * 1.7, 2.7, -1.8] })]), part(profile([[-8.4, 7.4], [-6.6, 7.4], [-5.6, 10.0], [-8.0, 10.6]], 0.16), CORAL), part(profile([[-8.0, 7.4], [-6.6, 7.4], [-5.8, 5.0], [-7.6, 4.6]], 0.16), CORAL),
    ...[[-1.4, 2.4], [1.4, 2.4], [-1.4, -1.6], [1.4, -1.6]].map(([x, z]) => part(cyl(0.05, 0.05, 2.0, 4), INK, { p: [x * 0.8, 1.0, z] })), part(box(3.0, 0.14, 5.6), INK, { p: [0, 0.1, 0.4] }),
  ],
  tower: () => [
    part(box(17.4, 0.6, 17.4), 0x8f7a78, { p: [0, 0.3, 0] }), part(walls(16.6, 4.4, 16.6, 6, 6, 1), 0xffe9bd, { p: [0, 2.8, 0], kind: K.shopfront }), ...cornice(17, 0.6, 17, 5.3),
    ...[[16.2, 24, 17.8, 7, 9], [12.8, 16, 37.8, 5, 6], [9.2, 8, 49.8, 4, 3]].flatMap(([w, h, y, n, f]) => [part(walls(w, h, w, n, n, f), W, { p: [0, y, 0], tint: 1, kind: K.windows }), ...[-1, 1].flatMap(a => [-1, 1].map(b => part(box(1.1, h + 0.8, 1.1), CREAM, { p: [a * (w / 2 - 0.35), y + 0.4, b * (w / 2 - 0.35)] }))), ...cornice(w + 0.2, 0.45, w + 0.2, y + h / 2)]),
    ...[-1, 1].flatMap(s => [part(box(2.2, 26, 0.5), W, { p: [s * 0, 18, s * 8.25], tint: 2 }), part(box(0.5, 26, 2.2), W, { p: [s * 8.25, 18, 0], tint: 2 })]), part(cyl(2.6, 4.6, 2.4, 8), 0x2f7f7c, { p: [0, 55.4, 0], kind: K.tiles, den: 1 }), part(cyl(1.3, 2.4, 2.0, 8), CREAM, { p: [0, 57.4, 0] }), part(cyl(0.12, 0.6, 7, 6), BRASS, { p: [0, 61.6, 0] }), part(ball(0.5), 0xffd98a, { p: [0, 58.8, 0], kind: K.lamp, round: true }),
    ...roofGarden(6.7, 30.4, 0, 1.9, 8), ...roofGarden(-6.7, 30.4, 0, 1.9, 8), ...parapet(16.2, 16.2, 30.1, 0.6, 0.3, CREAM),
  ],
  glasstower: () => [
    part(cyl(9.4, 9.4, 0.6, 8), 0x8f7a78, { p: [0, 0.3, 0], r: [0, Math.PI / 8, 0] }), part(drum(8.3, 8.3, 4.6, 8, 16, 1), 0xffe9bd, { p: [0, 2.8, 0], r: [0, Math.PI / 8, 0], kind: K.shopfront }), part(cyl(9.0, 9.0, 0.5, 8), CREAM, { p: [0, 5.3, 0], r: [0, Math.PI / 8, 0] }),
    part(drum(7.4, 8.6, 34, 8, 32, 14), W, { p: [0, 22.5, 0], r: [0, Math.PI / 8, 0], tint: 1, kind: K.curtain }), part(cyl(7.8, 7.8, 0.6, 8), CREAM, { p: [0, 39.7, 0], r: [0, Math.PI / 8, 0] }), part(drum(4.2, 6.6, 13, 8, 24, 6), W, { p: [0, 46.5, 0], r: [0, Math.PI / 8, 0], tint: 1, kind: K.curtain }),
    ...Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + Math.PI / 8; return part(box(0.35, 34.2, 0.35), CREAM, { p: [Math.sin(a) * 8.0, 22.5, Math.cos(a) * 8.0], r: [-Math.cos(a) * 0.036, 0, Math.sin(a) * 0.036] }); }), part(cyl(4.4, 4.4, 0.5, 8), CREAM, { p: [0, 53.2, 0], r: [0, Math.PI / 8, 0] }), part(cyl(2.2, 3.6, 2, 8), 0x2f7f7c, { p: [0, 54.4, 0] }), part(cyl(0.08, 0.2, 5, 5), INK, { p: [1, 57.6, 0] }), part(cyl(0.08, 0.16, 3.4, 5), INK, { p: [-1, 56.8, 0.6] }),
  ],
};

// The curios stand in brass on a stone plinth.
const G = { kind: K.gold };
const CURIO_PARTS = {
  gramophone: () => [part(slab(1.5, 0.6, 1.5, 0.1), WOOD, { p: [0, 2.2, 0] }), part(cyl(0.6, 0.6, 0.08, 18), INK, { p: [0, 2.55, 0] }), part(cyl(0.07, 0.07, 1.2, 6), BRASS, { p: [0.5, 3.0, -0.4], r: [0, 0, -0.2], ...G }), part(cyl(1.15, 0.12, 1.5, 12, true), BRASS, { p: [0.2, 4.0, 0.2], r: [0.9, 0, 0.2], ...G }), part(cyl(1.12, 0.1, 1.46, 12), 0x8a4a30, { p: [0.2, 3.98, 0.18], r: [0.9, 0, 0.2] })],
  telescope: () => [...[0, 2.1, 4.2].map(a => part(cyl(0.06, 0.09, 2.2, 6), WOOD, { p: [Math.cos(a) * 0.5, 2.9, Math.sin(a) * 0.5], r: [-Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4] })), part(cyl(0.42, 0.34, 2.4, 12), BRASS, { p: [0, 4.2, 0.3], r: [1.05, 0, 0], ...G }), part(cyl(0.26, 0.26, 1.0, 10), INK, { p: [0, 3.5, -1.0], r: [1.05, 0, 0] })],
  knight: () => [part(cyl(0.8, 1.0, 0.4, 14), BRASS, { p: [0, 2.1, 0], ...G }), part(profile([[-0.7, 2.2], [0.6, 2.2], [0.5, 3.1], [0.9, 3.5], [1.15, 3.9], [0.95, 4.2], [0.4, 4.4], [0.1, 4.9], [-0.15, 4.5], [-0.65, 4.0], [-0.85, 3.2]], 0.8, 0.1), BRASS, G), part(ball(0.09), INK, { p: [0.42, 4.15, 0.4] }), part(ball(0.09), INK, { p: [-0.42, 4.15, 0.4] })],
  anchor: () => [part(box(0.28, 2.7, 0.24), BRASS, { p: [0, 3.4, 0], ...G }), part(box(1.4, 0.22, 0.24), BRASS, { p: [0, 4.4, 0], ...G }), part(torus(0.3, 0.09, 6, 14), BRASS, { p: [0, 4.95, 0], ...G }), part(new THREE.TorusGeometry(1.15, 0.15, 6, 14, Math.PI), BRASS, { p: [0, 3.35, 0], r: [0, 0, Math.PI], ...G }), ...[-1, 1].map(s => part(cone(0.32, 0.6, 4), BRASS, { p: [s * 1.15, 3.5, 0], ...G }))],
  typewriter: () => [part(profile([[-0.9, 1.9], [1.1, 1.9], [1.1, 2.2], [0.1, 2.8], [-0.9, 2.8]], 2.1, 0.08), TEAL), ...[0, 1, 2].flatMap(r => [-3, -2, -1, 0, 1, 2, 3].map(i => part(cyl(0.09, 0.09, 0.12, 6), BRASS, { p: [i * 0.25, 2.34 + r * 0.16, 0.95 - r * 0.27], ...G }))), part(cyl(0.2, 0.2, 2.3, 10), INK, { p: [0, 3.0, -0.4], r: [0, 0, Math.PI / 2] }), part(box(1.4, 1.2, 0.04), CREAM, { p: [0, 3.6, -0.5], r: [-0.15, 0, 0] })],
  sundial: () => [part(cyl(1.35, 1.35, 0.18, 20), BRASS, { p: [0, 2.0, 0], ...G }), part(torus(1.2, 0.07, 5, 24), INK, { p: [0, 2.1, 0], r: [Math.PI / 2, 0, 0] }), part(profile([[-0.9, 2.1], [0.9, 2.1], [-0.9, 3.7]], 0.12), BRASS, G), ...Array.from({ length: 12 }, (_, i) => part(box(0.08, 0.05, 0.25), INK, { p: [Math.sin(i * Math.PI / 6) * 0.98, 2.12, Math.cos(i * Math.PI / 6) * 0.98], r: [0, i * Math.PI / 6, 0] }))],
  coffeepot: () => [part(cyl(0.55, 0.95, 1.3, 8), BRASS, { p: [0, 2.55, 0], ...G }), part(cyl(0.8, 0.5, 1.1, 8), BRASS, { p: [0, 3.75, 0], ...G }), part(cyl(0.56, 0.56, 0.14, 8), INK, { p: [0, 3.2, 0] }), part(cone(0.75, 0.5, 8), BRASS, { p: [0, 4.5, 0], ...G }), part(ball(0.16), INK, { p: [0, 4.85, 0] }), part(box(0.18, 1.2, 0.25), INK, { p: [0, 3.7, -1.15] }), part(box(0.16, 0.2, 0.7), INK, { p: [0, 4.25, -0.9] }), part(cone(0.25, 0.7, 5), BRASS, { p: [0, 4.05, 0.85], r: [0.9, 0, 0], ...G })],
  lantern: () => [part(cyl(0.9, 1.0, 0.3, 10), INK, { p: [0, 2.05, 0] }), part(cyl(0.7, 0.7, 1.7, 10), 0xffd98a, { p: [0, 3.0, 0], kind: K.lamp }), ...Array.from({ length: 5 }, (_, i) => part(cyl(0.05, 0.05, 1.8, 4), BRASS, { p: [Math.cos(i * 1.257) * 0.78, 3.0, Math.sin(i * 1.257) * 0.78], ...G })), part(cone(1.0, 0.8, 10), BRASS, { p: [0, 4.3, 0], ...G }), part(torus(0.2, 0.05, 5, 12), BRASS, { p: [0, 4.85, 0], ...G })],
};

// Colours painted per instance. Accents (tint 2) are the shared poster set in ACCENTS.
export const ACCENTS = [0xc8553f, 0x2f7f7c, 0x6a3d6b, 0xd9973a, 0x3f5f8f, 0xa8475a];
export const TOWN_TINTS = {
  flower: [0xf26d5b, 0xf5b83d, 0xe88aa8, 0xb487d6, 0xfff3dc, 0x6fb7d6], hydrant: [0xe8644a, 0xe9b04a, 0xd6503f], pigeon: [0x9aa0b8, 0xb9bccb, 0x7d829c, 0xe6dccb], bin: [0x2f7f7c, 0x4d6a94, 0x6a5a78],
  crate: [0xe8644a, 0x9cc26a, 0xf0b040, 0xd0708a], cat: [0xe9964a, 0x6f6a7c, 0x35324a, 0xf5ead8, 0xc79a72], sapling: [0x7fb872, 0x5fa57e, 0xa9c667, 0xe5a94c], planter: [0xf26d5b, 0xf5b83d, 0xe88aa8, 0xb487d6],
  person: [0xe0604a, 0x2f8c88, 0xe3a63c, 0x5b76ad, 0x8a4f80, 0xf0e2c8, 0x4f5570, 0xb8566a], dog: [0xb9794a, 0xeedcbd, 0x43384a, 0xd7a35c, 0xf7efe2], bicycle: [0xe8644a, 0x2f8c88, 0xe3a63c, 0xf2e6d0],
  hedge: [0x4f9270, 0x68a56b], car: [0xe0604a, 0x3f7fae, 0xf0b040, 0x3f9d8c, 0xf5ecdc, 0x7b5a94, 0xe58a4a, 0x46506e], tree: [0x5fa36c, 0x3f8f77, 0x86b660, 0xe8a03f, 0xd9705a, 0x4b9a80], cafe: [0xe8644a, 0x2f8c88, 0xe9b04a], kiosk: [0x2f8c88, 0xd9705a, 0x4d6a94, 0xe3b05a],
  stall: [0xe0604a, 0x2f8c88, 0xe3a63c, 0x8a4f80], container: [0xd4604a, 0x3f7f9e, 0xdba03f, 0x5d8f72], van: [0xf5ecdc, 0x4f80b0, 0xe5b254, 0xd4604a], bigtree: [0x4f9668, 0x35836f, 0x79ab58, 0xdd9440], bus: [0x2f8c88, 0xd8553f, 0x3f6fa6],
  house: [0xf7e4c2, 0xefb7a0, 0xbcd6cc, 0xf3cd86, 0xe6c7d0, 0xc9d3e4], townhouse: [0xe9a184, 0xf3d9ac, 0xa9c8c0, 0xd98d72, 0xe9c2b6], shop: [0xf5d9a6, 0xbfdccf, 0xefb8a6, 0xd5cbe4], apartment: [0xe8b793, 0xefd9b4, 0xb9cdd0, 0xd99a80, 0xd9c3d2, 0xf2e3c8],
  hall: [0xf0dcb8, 0xe9c4a4], warehouse: [0xb9604e, 0xc98a5e, 0x7f97a0], airship: [0xe8644a], tower: [0xe9c9a4, 0xb8ccd6, 0xe2ab92, 0xd4c6dc], glasstower: [0x5fa3b0, 0x6f8fc0, 0x59a390],
};
export const TOWN_SPECK = { cone: 0xe8644a, bollard: 0x3a3f5c, mailbox: 0xe8644a, lamp: 0x3a3f5c, bench: 0xa8693f, fountain: 0xe3d2b6, greenhouse: 0x8fd0c4, crane: 0xd9a441 };

// Parts in order of thickness; from the first that is thinner than a point on, they go, once two thirds of the surface is there.
function thick(parts, px) {
  const A = v.clone(), B = v.clone(), C = v.clone(), all = parts.map(g => { const p = g.attributes.position; let area = 0; for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); area += B.cross(C).length() / 2; } g.computeBoundingSphere(); return { g, area, w: area / Math.PI / Math.max(1e-3, g.boundingSphere.radius * 2) }; }).filter(x => x.area > 0).sort((a, b) => b.w - a.w);
  const total = all.reduce((a, x) => a + x.area, 0); let sum = 0; const some = all.filter(x => { const stay = x.w * px >= (light.low ? 1.5 : 0.9) || sum < total * 0.67; sum += x.area; return stay; }).map(x => x.g);
  if (light.cast) return some;
  // Then what nobody can see from above: undersides, unless they are the foot of a large thing, and faces buried in another part.
  let top = 0; for (const g of some) top = Math.max(top, g.boundingSphere.center.y + g.boundingSphere.radius); const foot = light.low ? -1 : 0.2 + top * 0.05, solids = some.filter(g => g.userData.solid);
  return some.map(g => {
    const a = g.boundingSphere, by = solids.filter(o => o !== g && o.boundingSphere.center.distanceTo(a.center) < o.boundingSphere.radius + a.radius);
    return sift(g, (p, i) => {
      if (looksDown(p, i) && Math.max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > foot) return false;
      return !by.some(o => { const c = o.boundingSphere, m = o.userData.back; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, i + k); if (v.distanceToSquared(c.center) > c.radius * c.radius) return false; v.applyMatrix4(m); if (!o.userData.solid(v.x, v.y, v.z)) return false; } return true; });
    });
  });
}
const cache = drawer();
// The shared model kit, for every world's own look file.
export const kit = { part, merge, box, cyl, cone, ball, torus, walls, drum, profile, slab, wheel, leaf, awning, cornice, parapet, human, fourLegs, light, sides, drawer, thick, THREE };
export const hasTownModel = id => Object.hasOwn(BUILDERS, id) || id.startsWith('curio-');
export function townModel(id) {
  if (cache[id]) return cache[id]; const parts = id.startsWith('curio-') ? [...BUILDERS.statue(), ...CURIO_PARTS[id.slice(6)]()] : BUILDERS[id]();
  return cache[id] = merge(light.px ? thick(parts, light.px) : parts);
}
export const townSpeck = () => cache._speck ||= merge([part(slab(1, 1, 1, 0.12), W, { p: [0, 0.5, 0], tint: 1 })]);
