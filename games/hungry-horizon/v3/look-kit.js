// Shapes the wilder worlds share: smooth bodies drawn along a spine, leaves that arch, and turned forms.
import { kit } from './town-models.js';
const { part, merge, cyl, light, sides, thick, THREE } = kit, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Phones: every second station of a spine goes while its stations stand closer than three points on the screen.
function fewer(st) {
  for (let long = 0; st.length > 4; long = 0) { for (let i = 1; i < st.length; i++) long += Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1], st[i][2] - st[i - 1][2]); if (long / (st.length - 1) * light.px > 3) break; st = st.filter((_, i) => i % 2 === 0 || i === st.length - 1); }
  return st;
}
// A smooth body along a spine in the y-z plane: stations of [x, y, z, half width, half height].
export function tube(st, seg = 9) {
  if (light.px) { seg = Math.max(5, sides(Math.max(...st.map(q => Math.max(q[3], q[4] ?? q[3]))) * light.px, seg)); st = fewer(st); }
  const n = st.length, pos = [], idx = [], P = st.map(s => V(s[0], s[1], s[2]));
  for (let i = 0; i < n; i++) {
    const T = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), side = V(1, 0, 0).addScaledVector(T, -T.x).normalize(), up = V(0, 0, 0).crossVectors(T, side), [, , , w, h = w] = st[i];
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, p = P[i].clone().addScaledVector(side, Math.cos(a) * w).addScaledVector(up, Math.sin(a) * h); pos.push(p.x, p.y, p.z); }
    if (i) for (let j = 0; j < seg; j++) { const a = (i - 1) * seg + j, b = (i - 1) * seg + (j + 1) % seg, c = i * seg + j, d = i * seg + (j + 1) % seg; idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// An arching leaf from the origin along +z. ragged: how deep its edge is cut (0 smooth, 1 like a fern).
export function frond(len, w, rise, droop, n = 6, ragged = 0.5) {
  const flat = light.px && !light.cast && len * light.px < 60; if (light.px) n = Math.min(n, len * light.px < 12 ? 2 : len * light.px < 26 ? 4 : n);
  const pos = [], row = [];
  for (let i = 0; i <= n; i++) { const t = i / n, z = len * t * (1 - 0.18 * t), y = rise * t - droop * t * t, k = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * t)), 0.8) * (i % 2 ? 1 : 1 - ragged); row.push([V(-k, y + k * 0.18, z - (i % 2 ? 0 : 0.02)), V(0, y, z), V(k, y + k * 0.18, z)]); }
  const tri = (a, b, c) => { for (const p of flat ? [a, b, c] : [a, b, c, c, b, a]) pos.push(p.x, p.y, p.z); }; // small on a phone: only the side that faces up
  for (let i = 0; i < n; i++) { const [a, b, c] = row[i], [d, e, f] = row[i + 1]; tri(a, d, b); tri(b, d, e); tri(b, e, c); tri(c, e, f); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export const ring = (n, f, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i * Math.PI * 2 / n; return f(Math.cos(a), Math.sin(a), a, i); }).flat();
export const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), light.px ? Math.max(5, sides(Math.max(...pts.map(q => q[0])) * light.px, seg)) : seg);
export const strut = (a, b, r, col, o = {}, r2 = r, seg = 5) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); return part(cyl(r2, r, d.length(), seg, true), col, { p: A.add(B).multiplyScalar(0.5).toArray(), r: [e.x, e.y, e.z], ...o }); };
// A round pipe through any points: stations of [x, y, z, radius]. Coils, tendrils, stems, tentacles.
export function pipe(st, seg = 7) {
  if (light.px) { seg = Math.max(3, Math.min(seg, sides(Math.max(...st.map(q => q[3])) * light.px, seg))); st = fewer(st); }
  const n = st.length, pos = [], idx = [], P = st.map(s => V(s[0], s[1], s[2])); let N = null;
  for (let i = 0; i < n; i++) {
    const T = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(); N ||= Math.abs(T.x) < 0.8 ? V(1, 0, 0) : V(0, 0, 1); N = N.addScaledVector(T, -N.dot(T)).normalize(); const M = V(0, 0, 0).crossVectors(T, N);
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, p = P[i].clone().addScaledVector(N, Math.cos(a) * st[i][3]).addScaledVector(M, Math.sin(a) * st[i][3]); pos.push(p.x, p.y, p.z); } N = N.clone();
    if (i) for (let j = 0; j < seg; j++) { const a = (i - 1) * seg + j, b = (i - 1) * seg + (j + 1) % seg, c = i * seg + j, d = i * seg + (j + 1) % seg; idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// One model from its parts, thickest first, with a note of where each part ends. From far off, the renderer stops at the
// parts thinner than a pixel; at least two thirds of the surface always stays.
export function build(parts) {
  if (light.px) parts = thick(parts, light.px);
  const A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), sized = parts.map(g => { const p = g.attributes.position; let area = 0; for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); area += B.cross(C).length() / 2; } g.computeBoundingSphere(); return { g, area, thick: area / Math.PI / Math.max(1e-3, g.boundingSphere.radius * 2) }; }).sort((a, b) => b.thick - a.thick);
  const out = merge(sized.map(x => x.g)), total = sized.reduce((a, x) => a + x.area, 0); let end = 0, sum = 0; out.userData.cuts = sized.map(x => [end += x.g.attributes.position.count, x.thick, (sum += x.area) / total]); return out;
}
// How many vertices to draw when one pixel covers this many metres.
export function upTo(cuts, metres) { let i = 0; while (i < cuts.length - 1 && (cuts[i + 1][1] >= metres || cuts[i][2] < 0.67)) i++; return cuts[i][0]; }
