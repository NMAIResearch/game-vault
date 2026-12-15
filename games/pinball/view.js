/* Turns the state of the game into what the drawing needs, and keeps everything that only exists for the eye: flashes that
   fade, letters that sink, balls that are swallowed and given out again. Flashes are small and local on purpose.
   calm: the player has switched the movement off. Then only the ball, the flippers and what shows its way still move: no
   sparks, rings that fade in their place, lamps that shine evenly. */
"use strict";
const View = (() => {
  // lamps: where each lamp lies on the table, for the slow wave of light that runs over them while nobody plays.
  function create(T, calm = false, lamps = []) {
    const C = T.centre, V = { balls: [], flippers: [], spin: 0, suns: [0, 0, 0], parts: Array.from({ length: 16 }, () => [0, 1]), mouths: { wormL: 0, wormR: 0, lane: 0 }, lamps: {}, tube: 1151, run: [0, 0], worm: 0, well: 1, lights: [], sprites: [], words: [], t: 0, calm };
    const glow = { sling: [0, 0], part: new Float32Array(16), well: 0, white: 0, spark: null, launch: 0 }, rings = [], bits = [], due = [], ways = new Map(); let run = null, rim = null; // due: mouths that a ball will come out of soon
    const ring = (x, y, r0, r1, s, c, thin = 0.07, z = 1) => rings.push({ x, y, r0, r1, s, c, thin, z, t: 0 });
    const spray = (x, y, n, c, speed, s = 0.5, up = 60) => { if (V.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = speed * (0.35 + 0.65 * Math.random()); bits.push({ x, y, z: 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: up * (0.4 + Math.random()), c, s: s * (0.6 + 0.6 * Math.random()), t: 0 }); } };
    const word = (text, x, y, o = {}) => { V.words.push({ text, x, y, z: 40, t: 0, s: 0.95, size: 17, c: "#ffe9b8", ...o }); if (V.words.length > 14) V.words.shift(); };
    // Big words stand between the middle sun and the small black hole. One that has been there for a moment makes room for the next (out: it fades at
    // once); one that has only just come keeps its place, and the next stands above the suns, a third one above the lanes.
    const ROWS = [585, 300, 180], loud = (text, o) => {
      const there = (r) => V.words.find((w) => w.row === r && !w.out), y = ROWS.find((r) => !there(r) || there(r).t > 0.9) ?? ROWS[0], old = there(y);
      if (old) { old.out = true; old.s = Math.min(old.s, old.t + 0.25); } word(text, C, y, { big: true, row: y, ...o });
    };
    const num = (n) => "+" + n.toLocaleString("en-GB");
    const react = {
      sun(e) { const i = T.suns.findIndex((s) => s.id === e.id), s = T.suns[i]; V.suns[i] = 1; glow.part[12 + i] = 2.2; ring(s.x, s.y, 34, 74, 0.55, [1.0, 0.55, 0.14]); spray(e.x, e.y, 5, [1.0, 0.7, 0.3], 190, 0.4); word(e.word, s.x, s.y - 34, { c: "#ffd884" }); },
      sling(e) { const i = e.id === "slingL" ? 0 : 1; glow.sling[i] = 1; glow.part[10 + i] = 2.6; },
      yes(e) { glow.part[7 + e.i] = 3.0; spray(e.x, e.y, 4, [1.0, 0.75, 0.3], 150, 0.35); },
      agree() { loud("You're absolutely right!", { size: 30, s: 2.3, c: "#ffe08a" }); ring(C, 640, 40, 150, 1.4, [0.8, 0.56, 0.16], 0.05); },
      red(e) { glow.part[e.i] = 3.2; const d = T.drops[e.i]; spray((d.a[0] + d.b[0]) / 2 - 6, (d.a[1] + d.b[1]) / 2, 9, [1.0, 0.25, 0.22], 230, 0.5, 90); },
      redAll() { loud("The red team is done", { size: 26, s: 2.2, c: "#ff9c9c" }); },
      lane(e) { ring(e.x, e.y, 8, 34, 0.45, [0.4, 0.76, 1.0]); }, api() { loud("The API answered", { size: 26, s: 2.0, c: "#bfe4ff" }); ring(C, 234, 60, 150, 1.2, [0.32, 0.6, 0.8], 0.05); },
      think(e) { word(e.word, 20, 292, { size: 14.5, s: 1.5, c: "#bfe4ff" }); },
      skill() { loud("Zero-shot!", { size: 26, s: 1.7, c: "#bfe4ff" }); },
      points(e) { word(num(e.n), e.x, e.y - 18, { size: e.n >= 5000 ? 19 : 15, c: "#e8efff" }); },
      verified(e) { loud("Verified " + num(e.n), { size: 32, s: 2.8, c: "#9dffcf" }); ring(C, 640, 24, 170, 1.6, [0.26, 0.85, 0.52], 0.05); ring(C, 640, 24, 100, 1.6, [0.2, 0.6, 0.4], 0.05); glow.well = 1.4; },
      merge(e) { loud("Merged " + num(e.n || 20000), { size: 26, s: 1.8, c: "#9dffcf" }); glow.well = 1; },
      well(e) { ways.set(e.ball, { kind: "well", t: 0, x: e.x, y: e.y }); glow.well = Math.max(glow.well, 0.8); },
      warp(e) { if (e.from === "lane") { rim = { t: 0, s: e.s }; V.mouths.lane = 1; return; } ways.set(e.ball, { kind: "warp", t: 0 }); V.mouths[e.from] = 1.2; run = { t: 0, s: e.s, back: e.from === "wormR" }; const h = T.holes.find((q) => q.id === e.to); if (h) { due.push({ id: h.id, t: 0, s: e.s }); ring(h.x, h.y, 66, 25, e.s + 0.1, [0.62, 0.32, 0.95]); } if (e.word) word(e.word, 0, 0); },
      out(e) { V.mouths[e.id] = 1.2; ring(e.x, e.y, 22, 62, 0.5, [0.7, 0.36, 1.0]); ways.set(e.ball, { kind: "out", t: 0 }); },
      birth(e) { glow.white = 1; ring(T.white.x, T.white.y, 30, 96, 0.7, [0.6, 0.8, 1.1], 0.06); ways.set(e.ball, { kind: "out", t: 0 }); },
      lost(e) { ways.set(e.ball, { kind: "lost", t: 0, x: e.x, y: e.y }); },
      launch() { glow.launch = 1; }, rank(e) { loud((e.name ? e.name + " " : "") + num(e.n), { size: 28, s: 2.4, c: "#ffffff" }); },
      multi() { loud("Three of you!", { size: 32, s: 2.4, c: "#e2c2ff" }); }, tilt() { loud("429", { size: 60, s: 2.8, c: "#ff8f8f" }); }, extra() { loud("One more ball", { size: 26, s: 2.4, c: "#9dffcf" }); },
    };
    // Called once a picture, after the game has moved on. Reads G.fx but leaves it for the sound.
    function update(G, dt) {
      V.t += dt; for (const e of G.fx) (react[e.kind] || (() => {}))(e);
      const off = (rate) => Math.exp(-dt * rate); for (let i = 0; i < 3; i++) V.suns[i] *= off(5); for (let i = 0; i < 16; i++) glow.part[i] *= off(6); for (const k in V.mouths) V.mouths[k] *= off(2.6); for (let i = due.length - 1; i >= 0; i--) { const d = due[i]; d.t += dt; if (d.t >= d.s) due.splice(i, 1); else V.mouths[d.id] = Math.max(V.mouths[d.id], (1.1 * d.t) / d.s); } glow.sling[0] *= off(7); glow.sling[1] *= off(7); glow.well *= off(1.6); glow.white *= off(2.6); glow.launch *= off(3);
      const W = G.world, drop = (id) => !W.byId.get(id).on; T.drops.forEach((d, i) => { const p = V.parts[i], goal = drop(d.id) ? -37 : 0; p[0] += (goal - p[0]) * (1 - Math.exp(-dt * (goal ? 26 : 9))); p[1] = 1 + glow.part[i]; }); for (let i = 7; i < 16; i++) V.parts[i][1] = 1 + glow.part[i];
      V.flippers = W.flippers.map((f) => ({ x: f.x, y: f.y, a: f.a })); V.spin = G.spinner.a % (2 * Math.PI);
      const L = G.lamps(), beat = V.calm ? 0.7 : 0.30 + 0.70 * (0.5 + 0.5 * Math.sin(V.t * 5.6)), lv = (v) => (v === 2 ? beat : v || 0); for (const k in L) { const goal = lv(L[k]), now = V.lamps[k] || 0; V.lamps[k] = now + (goal - now) * Math.min(1, dt * 14); }
      if ((G.phase === "idle" || G.phase === "over") && !V.calm) for (const l of lamps) { const s = Math.sin(V.t * 1.15 - l.y * 0.0075 + Math.abs(l.x - C) * 0.003); V.lamps[l.id] = 0.06 + 0.8 * Math.max(0, s) ** 3; } if (G.phase !== "idle" && G.phase !== "over") V.lamps.wormA = V.lamps.wormB = V.lamps.worm || 0; V.lamps.thumbL = 0.35 + 0.65 * glow.sling[0]; V.lamps.thumbR = 0.35 + 0.65 * glow.sling[1]; V.lamps.praise = 0.25 + 0.5 * Math.min(1, G.pot / 30000);
      const level = T.tube.y0 + 14 - (T.tube.y0 - T.tube.y1 + 4) * (1 - Math.exp(-G.pot / 55000)); V.tube += (level - V.tube) * (1 - Math.exp(-dt * 5));
      V.worm = V.lamps.worm || 0; V.well = 1 + glow.well + 0.5 * (V.lamps.well || 0);
      // Balls, with those that are on their way through a hole.
      V.sprites = []; V.balls = [];
      for (const b of W.balls) {
        const w = ways.get(b); let q = { x: b.x, y: b.y, z: 15, show: 1 }; if (w) w.t += dt;
        if (w && w.kind === "out") { const k = Math.min(1, w.t / 0.16); q.show = 0.35 + 0.65 * k; q.glow = 0.9 * (1 - k); if (k >= 1) ways.delete(b); }
        else if (w && w.kind === "warp") { const k = Math.min(1, w.t / 0.13); q.show = 1 - k; q.z = 15 - 20 * k; const h = T.holes.find((h) => h.id === b.hole); if (h) { q.x += (h.x - q.x) * k; q.y += (h.y - q.y) * k; } }
        else if (w && w.kind === "well") { const k = Math.min(1, w.t / 0.55), a = Math.atan2(w.y - 640, w.x - C) - 7 * k * k - 3 * k, r = Math.hypot(w.x - C, w.y - 640) * 1.5 * (1 - k * k); q = { x: C + Math.cos(a) * r, y: 640 + Math.sin(a) * r * 0.7, z: 15, show: Math.max(0, 1 - k * 1.05) * 0.9, heat: k * 0.75, pull: [Math.sin(a), -Math.cos(a), 1 + 2.4 * k] }; V.sprites.push({ x: q.x, y: q.y, z: 16, size: 5 * (1 - k) + 1, c: [1.2 * (1 - k), 0.8 * (1 - k), 0.4 * (1 - k)], kind: 2, dx: -Math.sin(a) * (14 + 30 * k) * -1, dy: Math.cos(a) * (14 + 30 * k) * -1 }); }
        else if (w && w.kind === "lost") {
          // The big black hole draws a lost ball out into a thin strand that turns gold, then red, then dark.
          const k = Math.min(1, w.t / 1.05), e = k * k * (3 - 2 * k), X = C + (w.x - C) * 0.1, Y = T.drain.y + 44, l = Math.hypot(X - w.x, Y - w.y) || 1, dx = (X - w.x) / l, dy = (Y - w.y) / l, s = 1 + 7 * k * k;
          q = { x: w.x + (X - w.x) * e, y: w.y + (Y - w.y) * e, z: 13 * (1 - k), show: (1 - 0.45 * k) * Math.min(1, 7 * (1 - k)), pull: [dx, dy, s], heat: k }; const g = Math.sin(Math.PI * k) ** 1.5; if (g > 0.02) V.sprites.push({ x: q.x - dx * 15 * s * 1.3, y: q.y - dy * 15 * s * 1.3, z: q.z, size: 4.2, c: [0.9 * g, 0.46 * g, 0.15 * g], kind: 2, dx: dx * 15 * s * 1.3, dy: dy * 15 * s * 1.3 }); if (k >= 1) { if (b.state !== "lost") ways.delete(b); q.show = 0; }
        }
        else if (b.state === "in" || b.state === "lost") q.show = 0;
        // A short trail, so that a quick ball is easy to follow.
        const v = Math.hypot(b.vx, b.vy); if (b.state === "play" && !w && v > 500) { const k = Math.min(1, (v - 500) / 1600), s = 0.022 * Math.min(1, 1500 / v) + 0.008; V.sprites.push({ x: b.x - b.vx * s, y: b.y - b.vy * s, z: 10, size: 9, c: [0.10 * k, 0.15 * k, 0.24 * k], kind: 2, dx: b.vx * s, dy: b.vy * s }); }
        V.balls.push(q);
      }
      for (const b of ways.keys()) if (!W.balls.includes(b)) ways.delete(b);
      // The light in the tunnel, and the light that runs round the rim when a ball is sent up the lane.
      if (run) { run.t += dt; const k = run.t / run.s; V.run = [run.back ? 1 - k : k, Math.sin(Math.PI * Math.min(1, k)) * 2.4]; if (k >= 1) run = null; } else V.run = [0, 0];
      if (rim) { rim.t += dt; const k = Math.min(1, rim.t / rim.s), A = T.arcs[0], len = 258 + (A.R * Math.PI) / 2, d = k * len, at = (s) => (s < 258 ? [A.x + A.R, 600 - s] : [A.x + A.R * Math.cos((s - 258) / A.R), A.y - A.R * Math.sin((s - 258) / A.R)]); for (let i = 0; i < 7; i++) { const s = d - i * 13; if (s > 0) { const [x, y] = at(s), f = (1 - i / 7) ** 2; V.sprites.push({ x, y, z: 36, size: 13 - i, c: [0.9 * f, 1.1 * f, 1.5 * f] }); } } if (k >= 1) rim = null; }
      // The plunger's light, and where the white hole would send the ball.
      if (G.phase === "lane") { const c = G.charging ? G.charge : 0, n = 12; for (let i = 0; i < n; i++) if (i / n < c) V.sprites.push({ x: 601, y: 1106 - i * 40, z: 6, size: 15, c: [0.16 + 0.5 * (i / n), 0.45, 0.9 - 0.4 * (i / n)], kind: 0 }); 
        // A beam along the way that the ball will take: amber, and green and stronger where it leads through a letter.
        if (G.charging) { const p = G.way(G.charge), c = G.laneOf(G.charge) >= 0 ? [0.35, 2.4, 1.0] : [1.5, 0.75, 0.12]; for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x, y] = p[i], f = 1 - 0.45 * (i / p.length); V.sprites.push({ x: (x + x0) / 2, y: (y + y0) / 2, z: 16, size: 5.5, c: c.map((v) => v * f), kind: 2, dx: (x - x0) / 2, dy: (y - y0) / 2 }); } }
      }
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const k = r.t / r.s; if (k >= 1) { rings.splice(i, 1); continue; } const e = V.calm ? 0.6 : 1 - (1 - k) ** 2.2, f = (1 - k) ** 1.6; V.sprites.push({ x: r.x, y: r.y, z: r.z, size: r.r0 + (r.r1 - r.r0) * e, c: r.c.map((v) => v * f * 1.1), kind: 1, thin: r.thin }); }
      for (let i = bits.length - 1; i >= 0; i--) { const p = bits[i]; p.t += dt; const k = p.t / p.s; if (k >= 1) { bits.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 320 * dt; if (p.z < 2) { p.z = 2; p.vz *= -0.4; } p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; const f = (1 - k) * 1.6; V.sprites.push({ x: p.x, y: p.y, z: p.z, size: 1.7, c: p.c.map((v) => v * f), kind: 2, dx: -p.vx * 0.03, dy: -p.vy * 0.03 }); }
      for (let i = V.words.length - 1; i >= 0; i--) { V.words[i].t += dt; if (V.words[i].t >= V.words[i].s) V.words.splice(i, 1); }
      if (glow.white > 0.02) V.sprites.push({ x: T.white.x, y: T.white.y, z: 4, size: 72, c: [0.55 * glow.white, 0.7 * glow.white, 0.9 * glow.white] });
      // What shines on the table.
      const first = V.balls.filter((b) => b.show > 0.5), L2 = []; T.suns.forEach((s, i) => L2.push({ at: [s.x, s.y, 40, 46], c: [1.0, 0.52, 0.14].map((v) => v * (0.9 + 3.6 * V.suns[i])) }));
      T.slings.forEach((g, i) => L2.push({ at: [(g.face[0][0] + g.face[1][0]) / 2, (g.face[0][1] + g.face[1][1]) / 2, 22, 40], c: (i ? [1.0, 0.2, 0.25] : [1.0, 0.7, 0.2]).map((v) => v * (0.25 + 3 * glow.sling[i])) }));
      L2.push({ at: [C, 640, 34, 60], c: [1.0, 0.6, 0.24].map((v) => v * (0.8 + 1.8 * glow.well)) }, { at: [128, 548, 20, 34], c: [0.7, 0.35, 1.0].map((v) => v * (0.5 + 2 * V.mouths.wormL)) }, { at: [2 * C - 128, 548, 20, 34], c: [0.7, 0.35, 1.0].map((v) => v * (0.5 + 2 * V.mouths.wormR)) });
      L2.push({ at: [T.white.x, T.white.y, 50, 120], c: [0.7, 0.88, 1.15].map((v) => v * (1.2 + 1.2 * glow.white)) }, { at: [T.drain.x, T.drain.y - 10, 60, 130], c: [1.15, 0.66, 0.26].map((v) => v * 1.1) });
      for (const b of first.slice(0, 2)) L2.push({ at: [b.x, b.y, 40, 26], c: [0.5, 0.58, 0.75].map((v) => v * 0.7) }); V.lights = L2;
      return V;
    }
    return { V, update, word, clear() { V.words.length = rings.length = bits.length = due.length = 0; ways.clear(); run = rim = null; } };
  }
  // The table while nothing happens, with every lamp off: what the drawing paints once and for all on small machines.
  function rest(T) {
    const v = create(T, true), here = { on: true }; v.update({ fx: [], world: { byId: { get: () => here }, flippers: [], balls: [] }, spinner: { a: 0 }, lamps: () => ({}), pot: 0, phase: "idle" }, 0); v.V.lamps = {}; return v.V;
  }
  return { create, rest };
})();
if (typeof module !== "undefined") module.exports = View;
