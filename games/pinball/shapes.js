/* Builds the table's solid shapes from its plan (table.js): rails, posts, targets, slingshots, flippers, the praise tube and
   the tunnel of the wormhole. Everything is made of triangles in table units: x to the right, y down the table, z up from
   the floor. Each point has a place, a normal, a colour (with how metallic it is), its own light, and the number of the
   part it belongs to, so that parts can sink or light up. */
"use strict";
const Shapes = (() => {
  const STRIDE = 15, TAU = 2 * Math.PI;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), scale = (a, k) => a.map((v) => v * k);

  function mesh() {
    const V = [], I = []; let part = -1;
    const vert = (x, y, z, nx, ny, nz, c, e) => { V.push(x, y, z, nx, ny, nz, c[0], c[1], c[2], c[3], e ? e[0] : 0, e ? e[1] : 0, e ? e[2] : 0, 0, part); return V.length / STRIDE - 1; };
    const tri = (a, b, c) => I.push(a, b, c), quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
    return { V, I, vert, tri, quad, set part(p) { part = p; }, get part() { return part; }, data: () => ({ v: new Float32Array(V), i: new Uint32Array(I) }) };
  }
  // Corners of a path made round, so that rails bend instead of breaking. k: how far from the corner the bend begins.
  function soften(p, k = 12, steps = 5) {
    const out = [p[0]];
    for (let i = 1; i + 1 < p.length; i++) {
      const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(k, la * 0.45, lc * 0.45), s = [b[0] + ((a[0] - b[0]) / la) * d, b[1] + ((a[1] - b[1]) / la) * d], e = [b[0] + ((c[0] - b[0]) / lc) * d, b[1] + ((c[1] - b[1]) / lc) * d];
      for (let j = 0; j <= steps; j++) { const t = j / steps, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); }
    }
    out.push(p[p.length - 1]); return out;
  }
  const arc = (x, y, R, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + R * Math.cos(a), y + R * Math.sin(a)]; });

  const lit = (h, x, y) => { const [c, e] = h[4](x, y); return [c, e && h[5] !== undefined ? scale(e, h[5]) : e]; }; // a sixth number makes the light of a point weaker
  // A rail along a path. half: the profile from the middle of the top to the foot, [across, height, normal across, normal up, material].
  // material: (x, y) => [colour with metal, light].
  function rail(M, path, half, { closed = false, caps = true } = {}) {
    const n = path.length, at = (i) => path[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))], rows = [];
    for (let i = 0; i < (closed ? n + 1 : n); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1); let d1 = [b[0] - a[0], b[1] - a[1]], d2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(...d1), l2 = Math.hypot(...d2); if (l1 < 1e-6) { d1 = d2; l1 = l2; } if (l2 < 1e-6) { d2 = d1; l2 = l1; }
      const n1 = [-d1[1] / l1, d1[0] / l1], n2 = [-d2[1] / l2, d2[0] / l2]; let m = [n1[0] + n2[0], n1[1] + n2[1]]; const l = Math.hypot(...m) || 1; m = [m[0] / l, m[1] / l]; const k = 1 / Math.max(0.5, m[0] * n1[0] + m[1] * n1[1]); rows.push({ p: b, m, k });
    }
    for (const side of [1, -1]) {
      let last = null;
      for (const r of rows) {
        const row = half.map((h) => { const [c, e] = lit(h, r.p[0], r.p[1]); return M.vert(r.p[0] + r.m[0] * h[0] * r.k * side, r.p[1] + r.m[1] * h[0] * r.k * side, h[1], r.m[0] * h[2] * side, r.m[1] * h[2] * side, h[3], c, e); });
        if (last) for (let j = 0; j + 1 < row.length; j++) if (half[j][4] === half[j + 1][4]) M.quad(last[j], last[j + 1], row[j + 1], row[j]); last = row;
      }
    }
    if (caps && !closed) for (const [r, s] of [[rows[0], -1], [rows[rows.length - 1], 1]]) {
      const a0 = Math.atan2(r.m[1], r.m[0]); let last = null;
      for (let i = 0; i <= 8; i++) {
        const a = a0 - (s * Math.PI * i) / 8, c = Math.cos(a), q = Math.sin(a), row = half.map((h) => { const [co, e] = lit(h, r.p[0], r.p[1]); return M.vert(r.p[0] + c * h[0], r.p[1] + q * h[0], h[1], c * h[2], q * h[2], h[3], co, e); });
        if (last) for (let j = 0; j + 1 < row.length; j++) if (half[j][4] === half[j + 1][4]) M.quad(last[j], last[j + 1], row[j + 1], row[j]); last = row;
      }
    }
  }
  // A round thing: profile of [radius, height, normal out, normal up, material] turned about the middle.
  function lathe(M, x, y, profile, steps = 28) {
    let last = null;
    for (let i = 0; i <= steps; i++) {
      const a = (TAU * i) / steps, c = Math.cos(a), s = Math.sin(a), row = profile.map((h) => { const [co, e] = h[4](x + c * h[0], y + s * h[0]); return M.vert(x + c * h[0], y + s * h[0], h[1], c * h[2], s * h[2], h[3], co, e); });
      if (last) for (let j = 0; j + 1 < row.length; j++) if (profile[j][4] === profile[j + 1][4]) M.quad(last[j], last[j + 1], row[j + 1], row[j]); last = row;
    }
  }
  // A flat face with a given outline (must bulge outwards everywhere).
  function plate(M, points, z, mat) { const cx = points.reduce((a, p) => a + p[0], 0) / points.length, cy = points.reduce((a, p) => a + p[1], 0) / points.length, v = (x, y) => { const [c, e] = mat(x, y); return M.vert(x, y, z, 0, 0, 1, c, e); }, m = v(cx, cy), r = points.map((p) => v(p[0], p[1])); r.forEach((a, i) => M.tri(m, a, r[(i + 1) % r.length])); }

  // A flipper lying along x, turning about (0, 0): rings of its outline, each a little further in and up.
  function bat(M, len, r0, r1, rings, n = 14) {
    const b = Math.asin((r0 - r1) / len), outline = (inset) => { const p = []; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - b + ((Math.PI + 2 * b) * i) / n; p.push([Math.cos(a) * (r0 - inset), Math.sin(a) * (r0 - inset), Math.cos(a), Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + b + ((Math.PI - 2 * b) * i) / n; p.push([len + Math.cos(a) * (r1 - inset), Math.sin(a) * (r1 - inset), Math.cos(a), Math.sin(a)]); } return p; };
    let last = null;
    for (const [inset, z, no, nz, mat] of rings) { const o = outline(inset), row = o.map((p) => { const [c, e] = mat(p[0], p[1]); return M.vert(p[0], p[1], z, p[2] * no, p[3] * no, nz, c, e); }); if (last && last.mat === mat) row.forEach((v, i) => { const j = (i + 1) % row.length; M.quad(last.row[i], last.row[j], row[j], row[i]); }); last = { row, mat, o, z }; }
    const [c, e] = last.mat(len / 2, 0), m0 = M.vert(0, 0, last.z, 0, 0, 1, c, e), m1 = M.vert(len, 0, last.z, 0, 0, 1, c, e), N = last.row.length; last.row.forEach((v, i) => { const j = (i + 1) % N, h = i <= n ? m0 : m1, g = j <= n ? m0 : m1; M.tri(h, v, last.row[j]); if (h !== g) M.tri(h, last.row[j], g); });
  }
  function sphere(n = 28, m = 18) {
    const v = [], i = []; for (let a = 0; a <= m; a++) for (let b = 0; b <= n; b++) { const t = (Math.PI * a) / m, p = (TAU * b) / n; v.push(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)); }
    for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) { const k = a * (n + 1) + b; i.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } return { v: new Float32Array(v), i: new Uint32Array(i) };
  }
  // The tunnel between the two mouths, hanging below the floor. Each point: place, and (way along 0 to 1, way round 0 to 1).
  function tunnel(x0, x1, y, depth, n = 72, m = 20) {
    const v = [], i = [];
    for (let a = 0; a <= n; a++) {
      const t = a / n, q = Math.PI * (1 - t), cx = (x0 + x1) / 2 + ((x1 - x0) / 2) * Math.cos(q), cz = -depth * Math.pow(Math.sin(q), 0.8), w = Math.sin(q), r = 9.5 + 15 * Math.pow(1 - w, 1.5) + 14 * Math.exp(-w * 15);
      const tx = (-(x1 - x0) / 2) * -Math.sin(q), tz = -depth * Math.cos(q) * -1, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l;
      for (let b = 0; b <= m; b++) { const s = (TAU * b) / m; v.push(cx + r * Math.cos(s) * nx, y + r * Math.sin(s), cz + r * Math.cos(s) * nz, t, b / m); }
    }
    for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const k = a * (m + 1) + b; i.push(k, k + 1, k + m + 2, k, k + m + 2, k + m + 1); } return { v: new Float32Array(v), i: new Uint32Array(i) };
  }

  /* ---------- the table ---------- */
  // Colours run down the table as the light does: blue by the white hole, violet in the middle, gold by the black hole.
  const BLUE = [0.30, 0.62, 1.0], VIOLET = [0.60, 0.42, 1.0], GOLD = [1.0, 0.54, 0.15];
  const flow = (y) => { const t = Math.max(0, Math.min(1, (y - 60) / 1080)); return t < 0.5 ? mix(BLUE, VIOLET, t * 2) : mix(VIOLET, GOLD, (t - 0.5) * 2); };
  const STEEL = [0.30, 0.33, 0.42, 0.85], DARK = [0.035, 0.04, 0.07, 0.55];

  function build(T) {
    const M = mesh(), lights = [], mir = (p) => p.map(([x, y]) => [2 * T.centre - x, y]);
    const body = () => [STEEL, null], dark = () => [DARK, null], glow = (f, k) => (x, y) => { const c = typeof f === "function" ? f(y) : f; return [[0.02, 0.02, 0.03, 0], scale(c, k)]; };
    // A wall with a line of light on top; the same line lights the floor (see lights).
    const wall = (path, r, h, light, k = 2.2, opt = {}) => {
      const L = glow(light, k), w = Math.min(1.5, r * 0.36);
      rail(M, path, [[0, h + 0.5, 0, 1, L], [w, h + 0.5, 0, 1, L], [w, h, 0, 1, body], [r - 1.6, h, 0.1, 0.99, body], [r - 0.4, h - 1, 0.7, 0.7, body], [r, h - 2.8, 1, 0.05, body], [r, h - 2.8, 1, 0, dark], [r, 0, 1, 0, dark]], opt);
      for (let i = 0; i + 1 < path.length; i++) { const a = path[i], b = path[i + 1], c = typeof light === "function" ? light((a[1] + b[1]) / 2) : light; lights.push({ a, b, c: scale(c, opt.spill ?? 1) }); }
      if (opt.closed) { const a = path[path.length - 1], b = path[0], c = typeof light === "function" ? light((a[1] + b[1]) / 2) : light; lights.push({ a, b, c: scale(c, opt.spill ?? 1) }); }
    };
    const A = T.arcs[0], left = A.x - A.R, right = A.x + A.R, foot = 1152;
    wall([[left, foot], [left, 900], [left, 620], ...arc(A.x, A.y, A.R, Math.PI, 2 * Math.PI, 64), [right, 620], [right, 900], [right, foot]], 6, 34, flow, 2.4);
    for (const w of T.walls) {
      if (w.kind === "outer") { const p = w.p.slice(0, -1); wall(soften(p, 13), 5, 28, flow, 1.9); }
      else if (w.kind === "orbit") wall(soften(w.p, 16), w.r, 26, [0.36, 0.66, 1.0], 2.0);
      else if (w.kind === "guide") wall(soften(w.p, 10), w.r, 22, GOLD, 2.0);
      else if (w.kind === "lane") wall(w.p, w.r, 24, [0.55, 0.80, 1.0], 2.0);
      else if (w.kind === "lane-floor") wall(w.p, w.r, 20, GOLD, 1.2, { spill: 0.4 });
    }
    // Posts at the guides.
    for (const p of T.posts) { const L = glow(GOLD, 2.2); lathe(M, p.x, p.y, [[0, 27, 0, 1, L], [3, 26.5, 0, 1, L]]); lathe(M, p.x, p.y, [[3, 26, 0.1, 1, body], [p.r - 1, 25, 0.5, 0.8, body], [p.r, 22, 1, 0, body], [p.r, 0, 1, 0, body]]); }
    // Slingshots: a glass body with a line of light round it, and a bright band on the side that kicks.
    const slings = [];
    T.slings.forEach((g, i) => {
      const [a, b] = g.face, h = g.heel, hue = i ? [1.0, 0.10, 0.14] : [1.0, 0.46, 0.06], m = [(a[0] + b[0] + h[0]) / 3, (a[1] + b[1] + h[1]) / 3], inset = (p, k) => [p[0] + (m[0] - p[0]) * k, p[1] + (m[1] - p[1]) * k], ring = [a, b, h];
      const tri = soften([mix(h, a, 0.5), a, b, h, mix(h, a, 0.5)], 9, 5).slice(0, -1); wall(tri, 5, 25, hue, 1.1, { closed: true, spill: 0.6 }); plate(M, ring.map((p) => inset(p, 0.1)), 19, () => [[0.03, 0.025, 0.05, 0.5], scale(hue, 0.03)]);
      M.part = 10 + i; const L = glow(hue, 1.7); rail(M, [mix(a, b, 0.1), mix(a, b, 0.9)], [[0, 14, 0, 1, L], [4, 13, 0.4, 0.9, L], [5.6, 10, 1, 0, L], [5.6, 6, 1, 0, L]]); M.part = -1; slings.push({ x: m[0], y: m[1] });
    });
    // Targets. Parts 0 to 6: the red team's letters; 7 to 9: the three that agree.
    const crystal = (hue, deep) => { const top = () => [[...deep, 0.2], scale(hue, 1.9)], face = () => [[...deep, 0.55], hue], foot_ = () => [[...deep, 0.7], hue]; return [[0, 36, 0, 1, top], [1.1, 35.4, 0.4, 0.9, top], [1.1, 35.4, 0.6, 0.8, face, 0.75], [4.4, 28, 0.85, 0.5, face, 0.24], [4.4, 28, 1, 0.1, foot_, 0.20], [4.4, 13, 1, 0, foot_, 0.07], [4.4, 0, 1, 0, foot_, 0.42]]; };
    // Drawn a little shorter than they are, so that each stands for itself.
    const short = (d, k) => { const l = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]), u = [((d.b[0] - d.a[0]) / l) * k, ((d.b[1] - d.a[1]) / l) * k]; return [[d.a[0] + u[0], d.a[1] + u[1]], [d.b[0] - u[0], d.b[1] - u[1]]]; };
    T.drops.forEach((d, i) => { M.part = i; rail(M, short(d, 4.2), crystal([1.0, 0.05, 0.08], [0.35, 0.02, 0.05])); });
    T.stands.forEach((d, i) => { M.part = 7 + i; rail(M, short(d, 4.2), crystal([1.0, 0.44, 0.04], [0.30, 0.14, 0.02])); }); M.part = -1;
    // Collars of the suns (parts 12 to 14 light up when hit).
    T.suns.forEach((s, i) => { const L = glow([1.0, 0.62, 0.16], 1.6); M.part = 12 + i; lathe(M, s.x, s.y, [[s.r + 1, 5, 1, 0.2, L], [s.r - 1, 7, 0.3, 1, L]], 40); M.part = -1; lathe(M, s.x, s.y, [[s.r - 1, 6, 0, 1, body], [s.r - 5, 10, 0.5, 0.8, body], [s.r - 8, 10, 0, 1, body]], 40); lathe(M, s.x, s.y, [[s.r + 1, 5, 1, 0, dark], [s.r, 0, 1, 0, dark]], 40); });
    // Rings of the wormhole's mouths and of the mouth at the end of the lane.
    const mouth = (x, y, r) => { const L = glow([0.70, 0.36, 1.0], 2.0); lathe(M, x, y, [[r + 1, 3.4, -0.2, 1, L], [r + 3, 3.8, 0, 1, L], [r + 5, 3.2, 0.3, 1, L]], 40); lathe(M, x, y, [[r + 5, 3.2, 0.4, 0.9, body], [r + 8, 0, 1, 0.4, body]], 40); };
    for (const h of T.holes) if (h.id !== "well") mouth(h.x, h.y, h.r);

    // Flippers, each in a mesh of its own, lying along x.
    const ice = () => [[0.55, 0.62, 0.72, 0.35], [0.03, 0.04, 0.06]], edge = glow([0.42, 0.78, 1.0], 2.2), side = () => [[0.12, 0.14, 0.2, 0.7], null], f = T.flippers[0];
    const flip = mesh(); bat(flip, f.len, f.r0, f.r1, [[0, 4, 1, 0, side], [0, 21, 1, 0.1, side], [0, 21, 0.8, 0.6, edge], [1.1, 22.6, 0.4, 0.9, edge], [2.6, 23, 0, 1, edge], [2.6, 22.8, 0, 1, ice], [4, 22.8, 0, 1, ice]]);
    lathe(flip, 0, 0, [[0, 28, 0, 1, edge], [3.4, 27.4, 0.2, 1, edge]]); lathe(flip, 0, 0, [[3.4, 27, 0.2, 1, body], [6.5, 25.5, 0.6, 0.8, body], [7, 22, 1, 0, body]]);
    // The spinner's leaf, turning about x: its own mesh round (0, 0, 0).
    const leaf = mesh(), L1 = glow([0.55, 0.85, 1.0], 1.8), L2 = () => [[0.10, 0.13, 0.22, 0.8], [0.02, 0.04, 0.08]]; const w = 26, hh = 13; for (const s of [1, -1]) { const q = (x0, x1, z0, z1, m) => { const v = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const [c, e] = m(x, z); return leaf.vert(x, s * 0.8, z, 0, s, 0, c, e); }); leaf.quad(...v); }; q(-w, w, -hh, hh, L2); for (const k of [[-w, w, hh - 1.6, hh], [-w, w, -hh, -hh + 1.6], [-w, -w + 1.6, -hh, hh], [w - 1.6, w, -hh, hh]]) q(...k, L1); }
    // The praise tube and the column of light in the ball's lane: half round, lying on the floor.
    const tube = mesh(), plain = () => [[0.02, 0.02, 0.03, 0], null], half = (r) => Array.from({ length: 9 }, (_, i) => { const a = (Math.PI / 2) * (1 - i / 8); return [r * Math.cos(a), r * Math.sin(a), Math.cos(a), Math.sin(a), plain]; }); rail(tube, [[T.tube.x, T.tube.y0 - 4], [T.tube.x, T.tube.y1]], half(13));
    for (let y = T.tube.y0 - 6; y >= T.tube.y1 - 12; y -= 109) rail(M, [[T.tube.x - 14, y], [T.tube.x + 14, y]], [[0, 15.5, 0, 1, body], [1.6, 15, 0.6, 0.8, body], [2.2, 13, 1, 0.1, body], [2.2, 0, 1, 0, body]]);
    const worm = T.holes.filter((h) => h.id.startsWith("worm"));
    return { table: M.data(), flipper: flip.data(), leaf: leaf.data(), tube: tube.data(), sphere: sphere(), tunnel: tunnel(worm[0].x, worm[1].x, worm[0].y, 170), lights, slings, left, right, foot };
  }
  return { build, STRIDE, flow, arc };
})();
if (typeof module !== "undefined") module.exports = Shapes;
