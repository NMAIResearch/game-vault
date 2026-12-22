/* The rules of the table: balls, points, tasks, ranks. It listens to the physics and tells the drawing and the sound what
   happened (G.fx) and the player what it means (G.log). Nothing here touches the browser.
   The idea in one sentence: praise is worth nothing until it has been tested. The suns and the targets on the left agree
   with everything and fill a pot; only when the red team's letters are down does the little black hole turn the pot into
   points; a lost ball takes the pot with it. What the red team has done stays done: its letters stay down from ball to ball
   until the praise has been verified. */
"use strict";
const Rules = (() => {
  const nothing = () => ({ suns: 0, spins: 0, worms: 0, reds: 0, banked: 0, best: 0, saved: 0, unproved: 0 });
  const MINUTE = 60; // the practice minute, in seconds of play
  const DEG = Math.PI / 180, SAVE = 12, EDGE = 0.24, FAIR = { slow: 500, gap: 60 }, THROUGH = 0.55, OUT = 320, LONG = [70, 130, 200, 280], FLAT = { sun: 500, sling: 50, yes: 250, red: 1000, lane: 500, spin: 100 };

  function create(T, Physics, Words, seed = 1) {
    const W = Physics.create(T, seed), random = W.random;
    const G = {
      world: W, t: 0, phase: "idle", practice: false, left: 0, score: 0, pot: 0, praise: 1, mult: 1, ball: 0, balls: 3, extra: 0, rank: 0, task: 0, done: 0, charge: 0, charging: false, aim: 0,
      save: 0, tilt: 0, tilted: false, verify: false, split: false, multi: false, last: 0, skill: -1, api: [0, 0, 0], yes: [0, 0, 0], spinner: { v: 0, a: 0, turns: 0, run: 0, since: 0, said: -9 }, fx: [], log: [], jobs: [], flash: {},
      tally: nothing(), final: { api: 0, yes: 0, red: 0 }, lines: 0, owed: 0, fresh: false, told: {}, // owed: seconds until a task that was done before it began is counted; fresh: one of the player's first games
      talking: 0, talks: 0, quiet: 0, saidAt: -9, every: 17, idle: 0, marks: 0, through: -99, asked: -99, // every: seconds between two conversations
    };
    const said = {}, packs = {}, later = (s, f) => G.jobs.push({ at: G.t + s, f }), fx = (kind, o = {}) => G.fx.push({ kind, t: G.t, ...o });
    /* ---------- the voices ---------- */
    // What they say has a chance of its own, so that it never changes how a ball bounces.
    let dice = seed ^ 0x2545f491; const luck = () => { dice = (dice + 0x6d2b79f5) | 0; let t = Math.imul(dice ^ (dice >>> 15), 1 | dice); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    // Every kind of line is a shuffled pack of cards: each is heard once before one comes again, also from game to game.
    const draw = (kind) => {
      const list = Words[kind], pack = (packs[kind] ||= []); if (!pack.length) { for (let i = 0; i < list.length; i++) pack.splice(Math.floor(luck() * (pack.length + 1)), 0, i); if (pack.length > 1 && pack[pack.length - 1] === said[kind]) pack.unshift(pack.pop()); }
      return list[(said[kind] = pack.pop())];
    };
    // Something big interrupts a conversation.
    const say = (who, text, big = false) => { if (big) hush(); G.log.push({ who, text, big, t: G.t, n: ++G.lines }); G.saidAt = G.t; if (G.log.length > 40) G.log.shift(); };
    const line = (who, kind, big) => say(who, draw(kind), big);
    // Less important: only if nobody is talking and the last line is some seconds old. Tells whether it was said.
    const aside = (who, kind, change = (t) => t, since = 2.6) => { if (G.talking || G.t - G.saidAt < since) return false; say(who, change(draw(kind))); return true; };
    // For the first games: says once what has just happened. Tells whether it did.
    const tip = (kind) => { if (!G.fresh || G.told[kind]) return false; G.told[kind] = true; say("sys", Words.tips[kind]); return true; };
    const hush = () => { if (G.talking) { G.talking = 0; G.quiet = G.t + 9; } };
    // A conversation: line after line, each with the time that it takes to read the one before.
    function converse(text, rest = G.every * (0.75 + 0.5 * luck())) {
      const parts = text.split(" | "), mine = (G.talking = ++G.talks); let at = 0;
      parts.forEach((p, i) => { later(at, () => { if (G.talking !== mine) return; say({ a: "ai", r: "red", s: "sys" }[p[0]], p.slice(3)); if (i === parts.length - 1) { G.talking = 0; G.quiet = Math.max(G.quiet, G.t + rest); } }); at += 1.3 + 0.036 * (p.length - 3); });
    }
    const points = (n, at, show) => { if (G.tilted) return; G.score += n; if (at && show !== false) fx("points", { n, x: at.x, y: at.y }); };
    const late = (s = 0) => G.practice && G.left <= s; // the practice minute is over, or will be in s seconds: what is in play then is the last, and nothing comes back or is added
    const gone = (b) => b.state === "lost" && !b.saved, inPlay = () => W.balls.filter((b) => !gone(b)).length; // a ball that is on its way back counts

    /* ---------- tasks and ranks ---------- */
    const task = () => Words.tasks[G.task], how = () => { const t = task(); return t.first && !(t.id === "merge" ? G.multi : G.verify) ? t.first : t.how; }; // first: what has to be done before
    function advance(id, n = 1) {
      if (G.phase !== "play" || G.tilted || !task() || task().id !== id) return; G.done = Math.min(task().need, G.done + n); fx("step", { id });
      if (G.done < task().need) return;
      const prize = 10000 * (G.task + 1); G.score += prize; G.task++; G.done = 0;
      if (G.rank < Words.ranks.length - 1) { G.rank++; fx("rank", { n: prize, name: Words.ranks[G.rank] }); say("sys", `${Words.ranks[G.rank]}. +${prize.toLocaleString("en-GB")}`, true); } else { fx("rank", { n: prize }); say("sys", `Task done. +${prize.toLocaleString("en-GB")}`, true); G.laps = (G.laps || 0) + 1; }
      if (G.task >= Words.tasks.length) G.task = 0;
      if (G.rank === 4 && !G.laps && !G.practice) { G.extra++; say("sys", Words.extra, true); fx("extra"); }
      if (task().id === "red") { G.done = reds.filter(down).length; G.owed = G.done === reds.length ? 2.4 : 0; } // all down already: that counts, as soon as the player has had time to read the task
      if (task().id === "merge") { G.split = true; }
      if (task().id === "final") G.final = { api: 0, yes: 0, red: 0 };
      later(1.6, () => { if (G.phase !== "over") say("sys", `${task().title}: ${how()}`); });
    }
    function redTask() { const n = reds.filter(down).length; if (task().id === "red" && !G.owed && n > G.done) advance("red", n - G.done); }
    function finalPart(k) { if (task().id === "final" && !G.final[k]) { G.final[k] = 1; advance("final"); } }

    /* ---------- balls ---------- */
    function serve() {
      const p = T.plunger, b = W.ball(p.x, p.y); b.parked = true; b.state = "wait"; G.phase = "lane"; G.charge = 0; G.charging = false; G.tilt = 0; G.tilted = false; G.skill = Math.floor(random() * 3); G.waiting = b; G.idle = G.marks = 0; G.kick = { left: 1, right: 1 }; G.final = { api: 0, yes: 0, red: G.verify ? 1 : 0 }; if (task().id === "final") G.done = G.final.red; line("sys", "ready"); fx("serve"); // letters that are all down already count in the last task
    }
    // The white hole gives a ball out. angle: 0 is straight down the table, positive to the right.
    const start = (angle, speed) => { const s = Math.sin(angle * DEG), c = Math.cos(angle * DEG), r = T.white.r; return [T.white.x + s * r, T.white.y + c * r, s * speed, c * speed]; };
    function birth(b, angle, speed = 300) { W.back(b, ...start(angle, speed)); fx("birth", { x: b.x, y: b.y, ball: b }); }
    // At the launch a light swings from side to side, 44 degrees each way, and shows the way that the ball will take. The straight way to A or I would end
    // on top of the rails between the lanes. So wherever the light points at a letter (7.5 degrees to either side), the ball leaves in the direction that
    // leads through that letter's lane, and further out it passes beside the lanes. c: how far the launch is drawn, 0 to 1.
    const LANES = T.gates.filter((g) => "API".includes(g.id)).map((g) => Math.atan2((g.a[0] + g.b[0]) / 2 - T.white.x, g.a[1] - T.white.y) / DEG);
    const laneOf = (c) => LANES.findIndex((l) => Math.abs(44 * (2 * c - 1) - l) < 7.5);
    const aimOf = (c) => { const a = 44 * (2 * c - 1), i = laneOf(c), l = LANES[i]; return i < 0 ? a + (Math.abs(a) > 30 ? 12 * Math.sign(a) : 0) : Math.abs(l) < 1 ? 0.8 * a : 36 * Math.sign(l) + 0.5 * (a - l); };
    // That way as a row of points, worked out with the same physics on an empty table.
    let guide = null; const ways = new Map();
    function way(c) {
      const a = Math.round(aimOf(c)); if (ways.has(a)) return ways.get(a); guide ||= Physics.create(T, 1); const [x, y, vx, vy] = start(a, OUT), b = guide.ball(x, y, vx, vy), p = []; let far = 0;
      for (let i = 0; i < 1200 && p.length < 15; i++) { const was = [b.x, b.y]; guide.step(guide.STEP); far += Math.hypot(b.x - was[0], b.y - was[1]); if (far >= 8.5) { far = 0; p.push([b.x, b.y]); } }
      guide.drop(b); guide.events.length = 0; ways.set(a, p); return p;
    }
    // A ball that comes out of the wormhole must leave the player a chance. Upwards it is as fast as it came. Downwards it is slow enough to be seen, and if
    // it would fall through the gap between the flippers, its way is bent to the flipper that is nearer.
    function fairWay(x, y, vx, vy) {
      if (vy > FAIR.slow) { vx *= FAIR.slow / vy; vy = FAIR.slow; }
      const t = (Math.sqrt(vy * vy + 2 * T.pull * (T.flippers[0].y - y)) - vy) / T.pull, off = x + vx * t - T.centre, side = off < 0 ? -1 : 1; // where it comes down to the flippers
      return [Math.abs(off) < FAIR.gap ? (T.centre + side * (FAIR.gap + 0.75 * Math.abs(off)) - x) / t : vx, vy];
    }
    function launch() {
      const b = G.waiting; if (!b) return; G.waiting = null; G.charging = false; G.aim = aimOf(G.charge); b.parked = false; b.state = "play"; b.still = G.t; b.vy = -(1150 + 700 * G.charge); G.phase = "play"; G.t0 = G.t; line("sys", "launch"); fx("launch", { power: G.charge });
    }
    function lostAll() {
      // The ball is over: count, then the next one.
      const t = G.ballTime || 0, secs = Math.max(1, Math.round(t)), took = secs >= 60 ? `${Math.floor(secs / 60)}m ${secs % 60}s` : `${secs}s`;
      G.phase = "bonus"; if (G.pot > 0 && !G.tilted) say("red", draw("lostPot").replace("{n}", G.pot.toLocaleString("en-GB"))); G.tally.unproved += G.pot; G.pot = 0;
      const bonus = G.tilted ? 0 : (G.spinner.turns * 100 + G.hits * 25) * G.mult;
      later(1.1, () => { if (!G.tilted) { G.score += bonus; say("sys", `${draw("cooked")} for ${took}. ${bonus.toLocaleString("en-GB")} points for ${G.hits + G.spinner.turns} tokens${G.mult > 1 ? `, times ${G.mult}` : ""}.`); fx("bonus", { n: bonus }); } });
      later(3.0, () => {
        G.mult = 1; G.praise = 1; G.api = [0, 0, 0]; G.yes = [0, 0, 0]; G.spinner.turns = 0; G.hits = 0; G.ballTime = 0; G.split = task().id === "merge"; G.multi = false;
        if (!G.practice && G.extra > 0) { G.extra--; serve(); } else if (!G.practice && G.ball < G.balls) { G.ball++; serve(); } else { G.phase = "over"; line("sys", "over", true); fx("over"); }
      });
    }
    function lost(b, where) {
      fx("lost", { ball: b, where, x: b.x, y: b.y });
      const back = G.practice && G.left > 0; if (back && G.tilted) { G.tilted = false; G.tilt = 0; } // in the practice minute every ball comes back, even after a tilt
      const early = back || G.save > 0, saved = !late() && !G.tilted && (early || (G.kick[where] && (G.kick[where] = 0, true)));
      b.saved = saved; if (saved) { G.tally.saved++; hush(); if (!tip(early ? "save" : "side")) line("sys", "retry"); later(1.15, () => { b.saved = false; if (G.phase === "play" && W.balls.includes(b)) { birth(b, -30 + 60 * random()); if (G.save < 4 && !late()) G.save = 4; } }); return; }
      later(1.0, () => { W.drop(b); if (G.multi && inPlay() <= 1) { G.multi = false; if (task().id !== "merge") G.split = false; if (inPlay()) say("sys", "One left. The others are still out there somewhere."); } });
      if (W.balls.every(gone)) { hush(); line("ai", "lost"); fx("drain"); lostAll(); }
    }

    /* ---------- what the pieces do ---------- */
    const reds = T.drops.map((d) => d.id), down = (id) => !W.byId.get(id).on;
    function raiseAll() { for (const id of reds) if (down(id)) lift(id); }
    function lift(id) { if (W.free(id)) { W.raise(id); } else later(0.15, () => lift(id)); }
    const on = {
      sun(e) { G.hits++; G.tally.suns++; points(FLAT.sun, e, false); G.pot += FLAT.sun * G.praise; G.flash[e.id] = G.t; fx("sun", { id: e.id, x: e.x, y: e.y, speed: e.speed, word: draw("sun") }); advance("praise"); },
      sling(e) { G.hits++; points(FLAT.sling, e, false); G.flash[e.id] = G.t; fx("sling", { id: e.id, x: e.x, y: e.y }); },
      stand(e) {
        G.hits++; const i = +e.id.slice(3); points(FLAT.yes, e, false); G.pot += 1500 * G.praise; G.flash[e.id] = G.t; fx("yes", { id: e.id, i, x: e.x, y: e.y });
        if (!G.yes[i]) { G.yes[i] = 1; if (G.yes.every(Boolean)) { G.praise = Math.min(5, G.praise + 1); G.pot += 10000; line("ai", "yes", true); later(0.9, () => line("ai", "praise")); fx("agree", { n: G.praise }); finalPart("yes"); later(1.0, () => { G.yes = [0, 0, 0]; }); } }
      },
      drop(e) {
        // A ball that hits near the end of a letter takes the next one with it.
        const i = +e.id.slice(3), d = T.drops[i], dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], u = ((e.x - d.a[0]) * dx + (e.y - d.a[1]) * dy) / (dx * dx + dy * dy), next = u < EDGE ? i - 1 : u > 1 - EDGE ? i + 1 : -1, fallen = [i];
        if (next >= 0 && next < reds.length && !down(reds[next])) { W.byId.get(reds[next]).on = false; fallen.push(next); }
        for (const k of fallen) { G.hits++; G.tally.reds++; G.flash[reds[k]] = G.t; fx("red", { id: reds[k], i: k, x: e.x, y: e.y, two: fallen.length > 1 }); } points(FLAT.red * (fallen.length > 1 ? 3 : 1) + (reds.every(down) ? 15000 : 0), e); redTask();
        if (reds.every(down)) { G.verify = true; fx("redAll"); line("red", "redAll", true); finalPart("red"); } else if (luck() < 0.6) aside("red", "red", undefined, 1.2);
      },
      gate(e) {
        const i = "API".indexOf(e.id);
        if (i >= 0) {
          points(FLAT.lane, e, false); G.flash[e.id] = G.t; fx("lane", { i, x: e.x, y: e.y });
          if (G.skill >= 0) { if (i === G.skill) { points(10000, e); line("sys", "skill", true); fx("skill"); } G.skill = -1; }
          if (!G.api[i]) { G.api[i] = 1; advance("api"); if (G.api.every(Boolean)) { points(5000, e); G.mult = Math.min(5, G.mult + 1); say("sys", Words.mult(G.mult), true); fx("api", { n: G.mult }); finalPart("api"); G.kick = { left: 1, right: 1 }; later(0.9, () => { G.api = [0, 0, 0]; }); } }
        } else if (e.id === "orbitL") {
          G.spinner.v = Math.min(60, G.spinner.v + e.speed * 0.028); fx("spinHit", { speed: e.speed });
          if (G.orbit && G.orbit.id === "orbitR" && e.way < 0 && G.t - G.orbit.t < 2.4) loop(e); G.orbit = e.way > 0 ? { id: e.id, t: G.t } : null;
        } else if (e.id === "orbitR") { if (G.orbit && G.orbit.id === "orbitL" && e.way < 0 && G.t - G.orbit.t < 2.4) loop(e); G.orbit = e.way > 0 ? { id: e.id, t: G.t } : null; fx("pass", { id: e.id }); }
        else fx("roll", { id: e.id });
      },
      hole(e) {
        const b = e.ball;
        if (e.id === "lane") { later(0.4, () => { birth(b, G.aim, OUT); G.save = Math.max(G.save, SAVE); G.t0 = G.t; }); fx("warp", { from: "lane", to: "white", s: 0.4 }); return; }
        if (e.id === "well") {
          G.hits++; fx("well", { ball: b, x: e.x, y: e.y });
          if (G.verify && !G.tilted) {
            const n = G.pot; G.score += n; G.tally.banked += n; G.tally.best = Math.max(G.tally.best, n); fx("verified", { n }); say("red", `${draw("verified")} +${n.toLocaleString("en-GB")}`, true); G.pot = 0; G.verify = false; later(0.8, raiseAll); advance("verify");
          } else if (G.multi && !G.tilted) { points(20000 * G.mult, e, false); line("sys", "merge"); fx("merge", { n: 20000 * G.mult }); advance("merge"); }
          else { points(2500, e); if (G.t - G.asked > 12 && aside("ai", "nothing", undefined, 1.2)) G.asked = G.t; }
          later(1.0, () => { if (W.balls.includes(b)) birth(b, -38 + 76 * random()); });
          return;
        }
        // The wormhole: out at the other mouth in the direction the ball came in with (see fairWay). In the practice minute it splits a ball only when the second one still has time to come.
        const way = T.holes.find((h) => h.id === e.id), out = T.holes.find((h) => h.id === way.to), v = Math.max(320, Math.hypot(b.vx, b.vy)), k = v / (Math.hypot(b.vx, b.vy) || 1), [vx, vy] = fairWay(out.x, out.y, b.vx * k, b.vy * k);
        G.hits++; G.tally.worms++; points(3000, e); fx("warp", { from: e.id, to: out.id, s: THROUGH, ball: b }); const cut = G.split && !G.multi && !G.tilted && !late(THROUGH + 0.8); if (cut) later(THROUGH, () => line("ai", "split", true)); else if (!G.talking && G.t - G.through > 22 && G.t - G.saidAt > 1.5) { G.through = G.t; converse(draw("through"), 6); }
        later(THROUGH, () => {
          if (!W.balls.includes(b)) return; W.back(b, out.x, out.y, vx, vy, out.id); fx("out", { id: out.id, x: out.x, y: out.y, ball: b }); advance("worm");
          if (cut) { G.multi = true; G.split = task().id === "merge"; G.save = Math.max(G.save, 14); fx("multi"); for (const a of [-26, 26]) later(a < 0 ? 0.7 : 1.4, () => { if (G.phase === "play" && !late()) { const c = W.ball(T.white.x, T.white.y); birth(c, a); } }); }
        });
      },
      lost(e) { lost(e.ball, e.id); },
      knock(e) { fx("knock", { speed: e.speed, x: e.x, y: e.y }); }, bat(e) { fx("bat", { speed: e.speed, x: e.x, y: e.y }); }, clack(e) { fx("clack", { speed: e.speed }); }, shove() { fx("shove"); },
    };
    function loop(e) { points(5000, e); G.hits++; fx("loop"); if (luck() < 0.5) aside("ai", "loop"); }

    /* ---------- the player's hands ---------- */
    Object.assign(G, {
      hits: 0, kick: { left: 0, right: 0 }, ballTime: 0,
      // practice: a minute in which every ball comes back. Then what is in play is the last, and only a ball that is on its way back already still comes. No extra balls, and the page keeps no score of it.
      start(practice = false) {
        for (const b of [...W.balls]) W.drop(b); Object.assign(G, { practice, left: practice ? MINUTE : 0, score: 0, pot: 0, praise: 1, mult: 1, ball: 1, extra: 0, rank: 0, task: 0, done: 0, verify: false, split: false, multi: false, api: [0, 0, 0], yes: [0, 0, 0], jobs: [], hits: 0, ballTime: 0, laps: 0, owed: 0, told: {}, save: 0, kick: { left: 0, right: 0 }, log: [], tally: nothing(), talking: 0, quiet: G.t + 10 });
        Object.assign(G.spinner, { v: 0, a: 0, turns: 0, run: 0, since: 0 }); G.orbit = null; for (const id of reds) W.raise(id); if (practice) say("sys", "A minute to practise. The ball always comes back, and nothing counts.", true); say("sys", `${task().title}: ${how()}`); serve();
      },
      flip(side, down) {
        const f = W.byId.get(side); if (f.on === down) return; f.on = down && !G.tilted && G.phase !== "over" && G.phase !== "idle"; if (f.on) { fx("flip", { side }); // The lit letters move with the flippers.
          if (G.phase === "play" && !G.api.every(Boolean)) G.api = side === "L" ? [G.api[1], G.api[2], G.api[0]] : [G.api[2], G.api[0], G.api[1]]; } else if (!down) fx("flop", { side });
      },
      press() { if (G.phase === "lane" && !G.charging) { G.charging = true; G.charge = 0; G.since = G.t; fx("charge"); } },
      release() { if (G.phase === "lane" && G.charging) launch(); },
      nudge(dx, dy) {
        if (G.phase !== "play" || G.tilted) return; W.nudge(dx, dy); G.tilt += 1; fx("nudge", { dx, dy });
        if (G.tilt > 3.2) { G.tilted = true; for (const f of W.flippers) f.on = false; say("sys", Words.tilt, true); fx("tilt"); } else if (G.tilt > 2.2) line("sys", "warn");
      },
      // Back to the menu: the table is cleared.
      leave() { for (const b of [...W.balls]) W.drop(b); Object.assign(G, { phase: "idle", practice: false, left: 0, jobs: [], owed: 0, charging: false, charge: 0, waiting: null, pot: 0, multi: false, split: false, verify: false, tilted: false, save: 0, skill: -1, api: [0, 0, 0], yes: [0, 0, 0], talking: 0 }); for (const id of reds) W.raise(id); for (const f of W.flippers) f.on = false; G.spinner.v = 0; },
      record: () => aside("sys", "record", undefined, 1.5),
      now: () => task(), how, aimOf, laneOf, way,
      // Which lights are on: 0 dark, 1 lit, 2 blinking.
      lamps() {
        const k = task() ? task().id : "", L = {}; const want = (id) => k === id || (k === "final" && !G.final[id === "api" ? "api" : id === "praise" ? "yes" : id]);
        G.api.forEach((v, i) => { L["api" + i] = v ? 1 : G.skill === i ? 2 : want("api") ? 0.35 : 0; }); G.yes.forEach((v, i) => { L["yes" + i] = v ? 1 : k === "final" && !G.final.yes ? 2 : 0; });
        reds.forEach((id, i) => { L[id] = down(id) ? (G.verify ? 2 : 1) : want("red") ? 0.35 : 0; }); for (let i = 2; i <= 5; i++) L["x" + i] = G.mult >= i ? 1 : 0;
        L.verify = G.verify ? 2 : 0; L.well = G.verify || G.multi ? 2 : 0; L.spin = k === "spin" ? 2 : 0; L.worm = k === "worm" || (G.split && !late(THROUGH + 0.8)) ? 2 : 0; L.retry = late() ? 0 : G.practice ? 1 : G.save > 0 ? (G.save < 3 ? 2 : 1) : 0; L.kickL = late() ? 0 : G.kick.left; L.kickR = late() ? 0 : G.kick.right; L.suns = k === "praise" ? 2 : 0; return L;
      },
      // Moves the game on by some seconds.
      tick(dt) {
        G.t += dt; if (G.phase === "play" && G.left > 0 && (G.left -= dt) <= 0) { G.left = G.save = 0; say("sys", inPlay() > 1 ? "That was the minute. These balls are the last ones." : "That was the minute. This ball is the last one.", true); } // before the jobs: what is due after the minute does not happen
        for (let i = 0; i < G.jobs.length; i++) if (G.jobs[i].at <= G.t) { const j = G.jobs.splice(i--, 1)[0]; j.f(); }
        if (G.phase === "idle" || G.phase === "over") { W.run(dt); W.events.length = 0; return; }
        if (G.charging) { const p = ((G.t - G.since) / 1.5) % 2; G.charge = p < 1 ? p : 2 - p; }
        if (G.phase === "play") { G.ballTime += dt; if (G.owed > 0 && !G.tilted && (G.owed -= dt) <= 0) { G.owed = 0; G.done = reds.length - 1; advance("red"); } if (G.save > 0 && W.balls.some((b) => b.state === "play")) G.save = Math.max(0, G.save - dt); }
        G.tilt = Math.max(0, G.tilt - dt * 0.55);
        const s = G.spinner; if (s.v > 0.4) { const before = Math.floor(s.a / Math.PI); s.a += s.v * dt; s.v *= Math.exp(-1.25 * dt); const n = Math.floor(s.a / Math.PI) - before; if (n > 0 && G.phase === "play") { if (!s.run) s.since = G.t; s.run += n; s.turns += n; if (G.t - s.said > 0.8) { s.said = G.t; fx("think", { word: draw("thinking") + "…" }); } G.tally.spins += n; points(FLAT.spin * n, null); fx("spin", { n, v: s.v }); advance("spin", n); } } else { if (s.run > 15 && G.phase === "play") aside("sys", "spun", (t) => t.replace("{s}", Math.max(2, Math.round(G.t - s.since)))); s.v = s.run = 0; }
        if (G.phase === "lane" && !G.charging) { G.idle += dt; if (G.idle > 8 && aside("ai", "idle")) G.idle = -7; }
        if (G.phase === "play" && !G.tilted && !G.talking) { if (G.ballTime > LONG[G.marks] && aside("ai", "long")) G.marks++; else if (!G.multi && G.ballTime > 4 && G.t > G.quiet && G.t - G.saidAt > 3) converse(draw("banter")); }
        W.run(dt); const events = W.events.splice(0); for (const e of events) (on[e.type] || (() => {}))(e);
      },
    });
    return G;
  }
  return { create };
})();
if (typeof module !== "undefined") module.exports = Rules;
