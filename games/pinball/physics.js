/* The ball physics of the table: round balls against lines, arcs, posts and turning flippers, in very small fixed steps.
   Lengths are table units (a ball has a radius of 15), times are seconds, x runs to the right, y down the table. Nothing
   here knows about drawing, scores or the browser, so that whole games can be played without one.
   The same table, the same seed and the same key presses give the same game. */
"use strict";
const Physics = (() => {
  const STEP = 1 / 2000, CELL = 40;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  function create(T, seed = 1) {
    const R = T.ball, TOP = T.top || 3300;
    let s = seed | 0;
    const random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const W = { t: 0, balls: [], events: [], random, nudges: 0 };
    const tell = (type, id, ball, speed = 0) => W.events.push({ type, id, ball, speed, x: ball.x, y: ball.y, t: W.t });

    /* ---------- what stands still ---------- */
    const solids = [], byId = new Map();
    const add = (o) => { o.on = true; o.rest = 0; solids.push(o); if (o.id) byId.set(o.id, o); return o; };
    const M = T.materials;
    for (const w of T.walls) for (let i = 0; i + 1 < w.p.length; i++) add({ k: 0, ax: w.p[i][0], ay: w.p[i][1], bx: w.p[i + 1][0], by: w.p[i + 1][1], r: w.r, name: w.kind, ...M[w.m || "rail"] });
    for (const a of T.arcs) add({ k: 1, x: a.x, y: a.y, R: a.R, a0: a.a0, a1: a.a1, r: a.r, name: "arch", ...M[a.m || "rail"] });
    for (const p of T.posts) add({ k: 2, x: p.x, y: p.y, r: p.r, name: "post", ...M[p.m || "rubber"] });
    for (const b of T.suns) add({ k: 2, x: b.x, y: b.y, r: b.r, id: b.id, tell: "sun", kick: b.kick, least: 20, ...M.sun });
    for (const g of T.slings) add({ k: 0, ax: g.face[0][0], ay: g.face[0][1], bx: g.face[1][0], by: g.face[1][1], r: g.r, id: g.id, tell: "sling", kick: g.kick, least: 150, ends: 0.12, ...M.rubber });
    for (const d of T.drops) add({ k: 0, ax: d.a[0], ay: d.a[1], bx: d.b[0], by: d.b[1], r: d.r, id: d.id, tell: "drop", least: 15, falls: true, ...M.target });
    for (const d of T.stands) add({ k: 0, ax: d.a[0], ay: d.a[1], bx: d.b[0], by: d.b[1], r: d.r, id: d.id, tell: "stand", least: 25, ...M.target });

    // Nearest point of a solid to (x, y), written to n: direction away from it and distance to its surface.
    const n = { x: 0, y: 0, d: 0, u: 0 };
    function near(o, x, y) {
      let qx, qy;
      if (o.k === 0) { const dx = o.bx - o.ax, dy = o.by - o.ay, u = clamp(((x - o.ax) * dx + (y - o.ay) * dy) / (dx * dx + dy * dy), 0, 1); qx = o.ax + u * dx; qy = o.ay + u * dy; n.u = u; }
      else if (o.k === 2) { qx = o.x; qy = o.y; }
      else {
        let a = Math.atan2(y - o.y, x - o.x); while (a < o.a0) a += 2 * Math.PI; while (a > o.a0 + 2 * Math.PI) a -= 2 * Math.PI;
        if (a > o.a1) a = a - o.a1 < o.a0 + 2 * Math.PI - a ? o.a1 : o.a0;
        qx = o.x + o.R * Math.cos(a); qy = o.y + o.R * Math.sin(a);
      }
      const ex = x - qx, ey = y - qy, l = Math.hypot(ex, ey) || 1e-9; n.x = ex / l; n.y = ey / l; n.d = l - o.r;
    }
    // Which solids can touch a ball whose centre lies in a given cell.
    const [X0, Y0, X1, Y1] = T.bounds, NX = Math.ceil((X1 - X0) / CELL), NY = Math.ceil((Y1 - Y0) / CELL), grid = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) grid.push(solids.filter((o) => { near(o, X0 + (i + 0.5) * CELL, Y0 + (j + 0.5) * CELL); return n.d < R + CELL * 0.71 + 4; }));
    const around = (x, y) => grid[clamp(Math.floor((y - Y0) / CELL), 0, NY - 1) * NX + clamp(Math.floor((x - X0) / CELL), 0, NX - 1)];

    /* ---------- flippers ---------- */
    const flippers = T.flippers.map((f) => ({ ...f, a: f.rest, w: 0, on: false }));
    for (const f of flippers) byId.set(f.id, f);
    function turn(f, dt) {
      const goal = f.on ? f.up : f.rest, way = Math.sign(goal - f.a); if (!way) { f.w = 0; return; }
      const most = f.on ? T.flip.up : T.flip.down; f.w = clamp(f.w + way * (f.on ? T.flip.force : T.flip.force * 0.35) * dt, -most, most); f.a += f.w * dt;
      if ((goal - f.a) * way <= 0) { f.a = goal; f.w = 0; }
    }
    // A flipper is a capsule that gets thinner towards its tip.
    function nearFlipper(f, x, y) {
      const c = Math.cos(f.a), si = Math.sin(f.a), dx = x - f.x, dy = y - f.y, along = dx * c + dy * si, across = -dx * si + dy * c, side = across < 0 ? -1 : 1, b = (f.r0 - f.r1) / f.len, a = Math.sqrt(1 - b * b), k = -b * Math.abs(across) + a * along;
      let nl, na, d;
      if (k < 0) { const l = Math.hypot(along, across) || 1e-9; nl = along / l; na = across / l; d = l - f.r0; }
      else if (k > a * f.len) { const l = Math.hypot(along - f.len, across) || 1e-9; nl = (along - f.len) / l; na = across / l; d = l - f.r1; }
      else { nl = b; na = a * side; d = Math.abs(across) * a + along * b - f.r0; }
      n.x = nl * c - na * si; n.y = nl * si + na * c; n.d = d;
    }

    /* ---------- one contact ---------- */
    // Pushes the ball out along n and gives it its new speed. (sx, sy) is how fast the surface itself moves there.
    function bounce(b, o, sx, sy) {
      b.x += n.x * (R - n.d); b.y += n.y * (R - n.d);
      const vn = (b.vx - sx) * n.x + (b.vy - sy) * n.y; if (vn >= 0) return 0;
      const speed = -vn, e = speed < 45 ? 0 : o.e * (1 - 0.32 * Math.min(1, speed / 2400)); let jn = speed * (1 + e), side = 0;
      // Grip turns sliding into spin and spin into sliding (a solid ball: two sevenths).
      const tx = -n.y, ty = n.x, vt = (b.vx - sx) * tx + (b.vy - sy) * ty - b.w * R, jt = clamp(-vt / 3.5, -o.g * jn, o.g * jn);
      if (o.kick && speed > o.least && !(o.ends && (n.u < o.ends || n.u > 1 - o.ends))) { jn = Math.max(jn, speed + o.kick * (0.94 + 0.12 * random())); side = jn * 0.16 * (random() - 0.5); } // never quite straight, so that no ball can bounce between two things for ever
      b.vx += jn * n.x + (jt + side) * tx; b.vy += jn * n.y + (jt + side) * ty; b.w -= (2.5 * jt) / R;
      return speed;
    }
    function touch(b) {
      let hit = false;
      for (const o of around(b.x, b.y)) {
        if (!o.on) continue; near(o, b.x, b.y); if (n.d >= R) continue;
        const kicked = o.kick && !(o.ends && (n.u < o.ends || n.u > 1 - o.ends)), speed = bounce(b, o, 0, 0); hit = true; b.met = o.id || o.name || "wall"; b.metAt = W.t;
        if (o.tell && speed > o.least && (kicked || !o.kick) && W.t - o.rest > 0.04) { o.rest = W.t; if (o.falls) o.on = false; tell(o.tell, o.id, b, speed); }
        else if (speed > 260 && W.t - b.knock > 0.05) { b.knock = W.t; tell("knock", "", b, speed); }
      }
      for (const f of flippers) {
        if (Math.abs(b.x - f.x) > 140 || Math.abs(b.y - f.y) > 140) continue; nearFlipper(f, b.x, b.y); if (n.d >= R) continue;
        const px = b.x - n.x * n.d - f.x, py = b.y - n.y * n.d - f.y, speed = bounce(b, f.w ? M.bat : M.still, -f.w * py, f.w * px); hit = true; b.bat = b.metAt = W.t; b.met = f.id;
        // The rubber of a flipper at rest holds a rolling ball back a little, which gives more time to aim.
        if (!f.w && speed < 60) { const tx = -n.y, ty = n.x, k = (b.vx * tx + b.vy * ty) * T.flip.hold * STEP; b.vx -= k * tx; b.vy -= k * ty; b.w -= b.w * T.flip.hold * STEP; }
        if (speed > 200 && W.t - b.knock > 0.05) { b.knock = W.t; tell("bat", f.id, b, speed); }
      }
      return hit;
    }

    /* ---------- gravity of the holes ---------- */
    const pulls = T.pulls;
    function fall(b, dt) {
      b.vy += T.pull * dt;
      for (const p of pulls) {
        if (b.out && b.out === p.id) continue; // a mouth does not hold on to the ball it has just given out
        const dx = p.x - b.x, dy = p.y - b.y, d2 = dx * dx + dy * dy; if (d2 > p.reach * p.reach) continue;
        const d = Math.sqrt(d2) || 1e-6, fade = 1 - d2 / (p.reach * p.reach), a = (p.mass / (d2 + p.soft * p.soft)) * fade * fade * dt; b.vx += (dx / d) * a; b.vy += (dy / d) * a;
        if (p.drag && d < p.drag[0]) { const k = 1 - p.drag[1] * dt; b.vx *= k; b.vy *= k; }
      }
      const grip = 1 - T.roll * dt; b.vx *= grip; b.vy *= grip; b.w *= 1 - 1.5 * dt;
      const v = Math.hypot(b.vx, b.vy); if (v > TOP) { b.vx *= TOP / v; b.vy *= TOP / v; }
    }

    /* ---------- switches, holes, wormhole ---------- */
    const gates = T.gates, holes = T.holes;
    function cross(b, x0, y0) {
      for (const g of gates) {
        const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], s0 = (x0 - g.a[0]) * dy - (y0 - g.a[1]) * dx, s1 = (b.x - g.a[0]) * dy - (b.y - g.a[1]) * dx; if (s0 > 0 === s1 > 0) continue;
        const u = ((b.x - g.a[0]) * dx + (b.y - g.a[1]) * dy) / (dx * dx + dy * dy); if (u < 0 || u > 1) continue;
        tell("gate", g.id, b, Math.hypot(b.vx, b.vy)); W.events[W.events.length - 1].way = s1 > 0 ? 1 : -1;
      }
    }
    // A ball that comes close enough to a hole is taken off the table. What happens then is up to the rules.
    function swallow(b) {
      for (const h of holes) {
        const d = Math.hypot(b.x - h.x, b.y - h.y); if (b.out === h.id) { if (d > h.r + 26) b.out = ""; continue; }
        if (d < h.r && h.on !== false) { const speed = Math.hypot(b.vx, b.vy); b.state = "in"; b.hole = h.id; b.since = W.t; tell("hole", h.id, b, speed); return true; }
      }
      if (b.y > T.lost) { b.state = "lost"; b.since = W.t; tell("lost", b.x < T.lostLeft ? "left" : b.x > T.lostRight ? "right" : "middle", b, Math.hypot(b.vx, b.vy)); return true; }
      return false;
    }

    /* ---------- one step ---------- */
    function step(dt) {
      W.t += dt; for (const f of flippers) turn(f, dt);
      for (const b of W.balls) {
        if (b.state !== "play") continue; const x0 = b.x, y0 = b.y;
        fall(b, dt); b.x += b.vx * dt; b.y += b.vy * dt; if (touch(b)) touch(b);
        cross(b, x0, y0); if (swallow(b)) continue;
        // A ball that has come to rest somewhere gets a small push, as real tables do.
        if (Math.abs(b.x - b.sx) + Math.abs(b.y - b.sy) > 14) { b.sx = b.x; b.sy = b.y; b.still = W.t; }
        else if (W.t - b.still > (W.t - b.bat < 0.3 ? 25 : 3) && !b.parked) { b.still = W.t; b.vx += (random() - 0.5) * 700; b.vy -= 300 + 300 * random(); tell("shove", "", b); }
      }
      for (let i = 0; i < W.balls.length; i++) for (let j = i + 1; j < W.balls.length; j++) {
        const a = W.balls[i], b = W.balls[j]; if (a.state !== "play" || b.state !== "play") continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * R * R || !d2) continue;
        const d = Math.sqrt(d2), x = dx / d, y = dy / d, half = (2 * R - d) / 2, v = (a.vx - b.vx) * x + (a.vy - b.vy) * y; a.x -= x * half; a.y -= y * half; b.x += x * half; b.y += y * half;
        if (v > 0) { const k = v * 0.96; a.vx -= k * x; a.vy -= k * y; b.vx += k * x; b.vy += k * y; if (v > 120) tell("clack", "", a, v); }
      }
    }
    let owed = 0;
    return Object.assign(W, {
      STEP, R, flippers, solids, byId, step,
      // Moves the table on by some seconds, in whole steps; what is left over is kept for the next call.
      run(seconds) { owed += seconds; while (owed >= STEP) { step(STEP); owed -= STEP; } },
      ball(x, y, vx = 0, vy = 0, out = "") { const b = { x, y, vx, vy, w: 0, state: "play", hole: "", out, since: W.t, sx: x, sy: y, still: W.t, knock: 0, bat: -9, met: "", metAt: W.t, parked: false, n: ++W.count }; W.balls.push(b); return b; },
      count: 0,
      // Puts a ball that was taken off the table back on it.
      back(b, x, y, vx, vy, out = "") { Object.assign(b, { x, y, vx, vy, w: 0, state: "play", hole: "", out, since: W.t, sx: x, sy: y, still: W.t, met: out || "white", metAt: W.t, parked: false }); }, // met: what the ball touched or came out of last
      drop(b) { const i = W.balls.indexOf(b); if (i >= 0) W.balls.splice(i, 1); },
      raise(id) { const o = byId.get(id); if (o) o.on = true; },
      nudge(dx, dy) { for (const b of W.balls) if (b.state === "play" && !b.parked) { b.vx += dx; b.vy += dy; } },
      free(id, x, y) { const o = byId.get(id); if (!o) return true; return W.balls.every((b) => { near(o, b.x, b.y); return b.state !== "play" || n.d > R + 2; }); },
    });
  }
  return { create, STEP };
})();
if (typeof module !== "undefined") module.exports = Physics;
