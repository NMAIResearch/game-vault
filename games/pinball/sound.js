/* All sounds are made on the spot with the Web Audio API; there are no sound files. Notes come from one scale, so that a
   busy moment still sounds like music: each further hit on the suns goes one step up, two octaves up and down again, and back
   to the start after a pause. LEVEL says how loud each sound is; it was measured, so that a flipper is as loud as it should
   be next to a chord. */
"use strict";
const Sound = (() => {
  const STEPS = [0, 3, 5, 7, 10], note = (n) => 220 * Math.pow(2, (STEPS[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
  const LEVEL = { flip: 0.567, flop: 0.511, bat: 1.62, knock: 2.36, clack: 0.974, sun: 0.401, sling: 0.713, yes: 0.345, agree: 0.358, red: 0.974, redAll: 0.315, lane: 0.471, api: 0.353, skill: 0.379, spin: 0.868, pass: 0.315, loop: 0.349, roll: 0.301, well: 0.358, verified: 0.392, merge: 0.366, warp: 0.547, out: 0.45, birth: 0.523, lost: 0.345, drain: 0.304, launch: 0.415, rank: 0.455, multi: 0.505, extra: 0.37, nudge: 0.397, tilt: 0.878, bonus: 0.488, over: 0.358, charge: 0.0529 };
  // light: a phone. The echo then comes from two short delays instead of a whole room, which would keep the sound thread busy.
  function create(level = LEVEL, { light = false } = {}) {
    let ctx = null, out = null, room = null, volume = 0.49, climb = 0, climbAt = 0, hum = null, roll = null, hiss = null, bus = null, echo = null, on = false, spent = null; const last = {}; // on: a game is on; spent: the hum that was let go last, while it fades
    // Without sound the game goes on. A phone reports "interrupted" after a call: then, too, the sound has to be woken.
    const quietly = (p) => { if (p && p.catch) p.catch(() => {}); };
    function start() { on = true; try { build(); wake(); } catch { ctx = out = null; } }
    // After an interruption that the page did not notice, the next key or finger wakes the sound.
    const wake = () => { if (ctx && ctx.state !== "running") quietly(ctx.resume()); };
    // To nothing: softly, or at once while the sound stands still (a phone call), because a fade would wait and be heard after the call.
    const fade = (gain, slow) => { if (ctx.state === "running") gain.setTargetAtTime(0, ctx.currentTime, slow); else gain.setValueAtTime(0, ctx.currentTime); };
    function build() {
      const A = window.AudioContext || window.webkitAudioContext; if (ctx || !A) return; ctx = new A(); out = ctx.createGain(); out.gain.value = volume; const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 12; limit.attack.value = 0.002; limit.release.value = 0.14; out.connect(limit); limit.connect(ctx.destination);
      if (light) {
        room = ctx.createGain(); const w = ctx.createGain(); w.gain.value = 0.3; w.connect(out); const soft = ctx.createBiquadFilter(); soft.type = "lowpass"; soft.frequency.value = 2200; room.connect(soft);
        const a = ctx.createDelay(0.5), b = ctx.createDelay(0.5), fa = ctx.createGain(), fb = ctx.createGain(); a.delayTime.value = 0.113; b.delayTime.value = 0.167; fa.gain.value = fb.gain.value = 0.45; soft.connect(a); a.connect(fa); fa.connect(b); b.connect(fb); fb.connect(a); a.connect(w); b.connect(w);
      } else {
        // A short soft echo, as in a large quiet room.
        const n = Math.floor(ctx.sampleRate * 1.9), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = 0.18 + 0.5 * (i / n); y += ((Math.random() * 2 - 1) - y) * (1 - k); d[i] = y * Math.pow(1 - i / n, 2.6); } }
        room = ctx.createConvolver(); room.buffer = b; const w = ctx.createGain(); w.gain.value = 0.5; room.connect(w); w.connect(out);
      }
      const m = ctx.sampleRate; hiss = ctx.createBuffer(1, m, m); const h = hiss.getChannelData(0); for (let i = 0; i < m; i++) h[i] = Math.random() * 2 - 1;
      roll = { src: ctx.createBufferSource(), f: ctx.createBiquadFilter(), g: ctx.createGain() }; roll.src.buffer = hiss; roll.src.loop = true; roll.f.type = "lowpass"; roll.f.frequency.value = 180; roll.g.gain.value = 0; roll.src.connect(roll.f); roll.f.connect(roll.g); roll.g.connect(out); roll.src.start();
    }
    // Every event gets a channel of its own with its level and its place between left and right; its tones go into that.
    function channel(kind, x, seconds) {
      bus = ctx.createGain(); bus.gain.value = level[kind] ?? 1; const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = Math.max(-0.65, Math.min(0.65, ((x ?? 300) - 300) / 420)); bus.connect(p); p.connect(out);
      echo = ctx.createGain(); echo.connect(room); const mine = [bus, p, echo]; setTimeout(() => mine.forEach((n) => n.disconnect()), seconds * 1000);
    }
    const into = (node, wet) => { node.connect(bus); if (wet) { const w = ctx.createGain(); w.gain.value = wet * bus.gain.value; node.connect(w); w.connect(echo); } };
    // d: seconds until the sound has gone down by 60 decibels.
    const envelope = (t, a, d, g) => { const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(g * 0.001, t + a + d); return e; };
    function tone(f, { t = 0, a = 0.003, d = 0.5, g = 0.5, to = 0, type = "sine", wet = 0.4, fm = 0, ratio = 2, fmd = 0.2, cut = 0 } = {}) { // cut: nothing sharper than this many hertz
      const T = ctx.currentTime + t, o = ctx.createOscillator(), e = envelope(T, a, d, g); o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + a + d * 0.8);
      if (fm) { const m = ctx.createOscillator(), k = ctx.createGain(); m.frequency.setValueAtTime(f * ratio, T); if (to) m.frequency.exponentialRampToValueAtTime(to * ratio, T + a + d * 0.8); k.gain.setValueAtTime(f * fm, T); k.gain.exponentialRampToValueAtTime(Math.max(0.01, f * fm * 0.01), T + fmd); m.connect(k); k.connect(o.frequency); m.start(T); m.stop(T + a + d); }
      o.connect(e); let end = e; if (cut) { end = ctx.createBiquadFilter(); end.type = "lowpass"; end.frequency.value = cut; end.Q.value = 0.5; e.connect(end); } into(end, wet); o.start(T); o.stop(T + a + d);
    }
    function noise({ t = 0, a = 0.001, d = 0.1, g = 0.5, f = 1800, to = 0, q = 0.9, kind = "bandpass", wet = 0.12 } = {}) {
      const T = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), e = envelope(T, a, d, g); s.buffer = hiss; s.loop = true; b.type = kind; b.frequency.setValueAtTime(f, T); if (to) b.frequency.exponentialRampToValueAtTime(to, T + a + d * 0.8); b.Q.value = q; s.connect(b); b.connect(e); into(e, wet); s.start(T, Math.random() * 0.8); s.stop(T + a + d);
    }
    // A high bell is a sharp one: above 1,500 hertz it gets fewer overtones and less strength.
    const bell = (n, o = {}) => { const f = note(n), high = Math.min(1, 1500 / f); tone(f, { d: 1.1, ratio: 2.005, wet: 0.6, ...o, fm: (o.fm ?? 1.3) * high, g: (o.g ?? 0.5) * (0.5 + 0.5 * high) }); };
    const chord = (list, o = {}, gap = 0.07) => list.forEach((n, i) => bell(n, { t: i * gap, ...o }));
    const rare = (k, s) => { const now = ctx.currentTime; if (now - (last[k] ?? -9) < s) return false; last[k] = now; return true; };
    // For each event: where it sounds (x), how long its channel is kept, and what is played.
    const L = (e) => (e.side === "L" ? 170 : 430);
    const play = {
      // A flipper: the thump of the coil, the knock of the bat, a small click.
      flip: [L, 1, () => { tone(172, { to: 56, d: 0.17, g: 0.9, wet: 0.08 }); noise({ f: 950, d: 0.075, g: 1.1, q: 1.1 }); noise({ f: 3400, kind: "highpass", d: 0.022, g: 0.16, wet: 0 }); }],
      flop: [L, 1, () => { noise({ f: 620, d: 0.06, g: 0.8, wet: 0.05 }); tone(96, { to: 62, d: 0.07, g: 0.4, wet: 0 }); }],
      bat: [(e) => e.x, 1, (e) => { const g = Math.min(1, e.speed / 1800); noise({ f: 1250, d: 0.055, g, q: 1 }); tone(250, { to: 170, d: 0.07, g: g * 0.7, wet: 0.05 }); }, 0.04],
      knock: [(e) => e.x, 1, (e) => { const g = Math.min(1, e.speed / 2000); noise({ f: 2700, d: 0.04, g, q: 1.6, wet: 0.2 }); tone(690, { to: 470, d: 0.06, g: g * 0.5, type: "triangle", wet: 0.2 }); }, 0.03],
      clack: [(e) => e.x, 1, (e) => { const g = Math.min(1, e.speed / 1200); noise({ f: 4200, kind: "highpass", d: 0.025, g }); tone(2900, { d: 0.05, g: g * 0.5, wet: 0.2 }); }, 0.03],
      sun: [(e) => e.x, 3, (e) => { const now = ctx.currentTime; climb = now - climbAt < 1.8 ? (climb + 1) % 20 : 0; climbAt = now; const n = 5 + (climb > 10 ? 20 - climb : climb); bell(n, { d: 1.2, g: 0.6, fm: 1.7, ratio: 2.01, wet: 0.5 }); tone(note(n - 5), { d: 0.3, g: 0.4, type: "triangle", wet: 0.2 }); tone(150, { to: 62, d: 0.16, g: 0.8, wet: 0.05 }); noise({ f: 700, d: 0.05, g: 0.5 }); }],
      sling: [(e) => e.x, 1, () => { noise({ f: 1500, d: 0.07, g: 0.9 }); tone(240, { to: 88, d: 0.17, g: 0.8, type: "triangle", wet: 0.12 }); }],
      yes: [(e) => e.x, 3, (e) => { bell(10 + e.i, { d: 0.5, g: 0.5, fm: 0.8, ratio: 3 }); bell(12 + e.i, { t: 0.085, d: 0.9, g: 0.5, fm: 0.8, ratio: 3 }); noise({ f: 1700, d: 0.04, g: 0.3 }); }],
      agree: [null, 4, () => chord([5, 7, 8, 10, 12, 13, 15, 17], { g: 0.4, d: 1.5 }, 0.062)],
      red: [(e) => e.x, 2, (e) => { const f = note(3 + (e.i % 4)); noise({ f: 3000, d: 0.10, g: 0.8, q: 2.2 }); tone(f, { d: 0.30, g: 0.34, type: "sawtooth", to: f * 0.5, wet: 0.25 }); tone(1240, { d: 0.35, g: 0.28, fm: 2, ratio: 1.41 }); }, 0.03],
      redAll: [null, 4, () => { for (let i = 0; i < 3; i++) { tone(330, { t: i * 0.26, d: 0.26, g: 0.26, type: "square", cut: 1000 }); tone(247, { t: i * 0.26 + 0.13, d: 0.26, g: 0.26, type: "square", cut: 1000 }); } tone(86, { d: 1.6, g: 0.9, to: 50, wet: 0.4 }); }],
      lane: [(e) => e.x, 3, (e) => bell(12 + e.i, { d: 0.9, fm: 0.6, wet: 0.7 })], api: [null, 4, () => chord([10, 12, 13, 15, 17], { g: 0.45, d: 1.6 }, 0.08)], skill: [null, 4, () => chord([10, 12, 15], { g: 0.5, d: 1.2 }, 0.07)],
      spin: [() => 70, 1, (e) => { tone(760 + e.v * 11, { d: 0.05, type: "triangle", wet: 0.15 }); noise({ f: 2600, d: 0.025, g: 0.3 }); }, 0.03],
      pass: [() => 540, 2, () => bell(9, { d: 0.5, fm: 0.4 })], loop: [null, 3, () => chord([8, 10, 12, 15], { g: 0.45, d: 0.9 }, 0.05)], roll: [(e) => e.x, 2, () => bell(7, { d: 0.35, fm: 0.4 })],
      // Swallowed by the small black hole: everything slides down and gets duller.
      well: [null, 4, () => { tone(540, { to: 44, a: 0.01, d: 1.25, g: 0.7, fm: 0.7, ratio: 0.5, fmd: 1, wet: 0.5 }); noise({ f: 1900, to: 110, a: 0.05, d: 1.1, g: 0.6, wet: 0.4 }); }],
      verified: [null, 5, () => { chord([3, 5, 8, 10, 13, 15, 17], { g: 0.4, d: 2.2, fm: 1.4 }, 0.085); tone(note(0), { d: 2.4, g: 0.6, type: "triangle", wet: 0.5 }); tone(note(-5), { d: 2.0, g: 0.6, wet: 0.2 }); }],
      merge: [null, 4, () => chord([8, 12, 15, 17], { g: 0.45, d: 1.2 }, 0.06)],
      // Taken apart on the way in, put together again on the way out.
      warp: [(e) => (e.from === "wormL" ? 130 : e.from === "lane" ? 520 : 470), 4, (e) => { if (e.from === "lane") { tone(170, { to: 1500, a: 0.02, d: 0.6, g: 0.4, fm: 1, ratio: 1.5, fmd: 0.5, wet: 0.6 }); return; } for (let i = 0; i < 7; i++) tone(note(17 - i * 2 + ((i * 7) % 3)), { t: i * 0.035, d: 0.22, g: 0.42, type: "triangle", wet: 0.5 }); tone(900, { to: 110, d: 0.7, g: 0.3, fm: 2, ratio: 1.3, fmd: 0.5, wet: 0.5 }); }],
      out: [(e) => e.x, 3, () => { for (let i = 0; i < 6; i++) tone(note(7 + i * 2), { t: i * 0.028, d: 0.3, g: 0.42, type: "triangle", wet: 0.5 }); }],
      birth: [null, 3, () => { tone(290, { to: 920, a: 0.03, d: 0.7, g: 0.4, fm: 0.4, ratio: 2, fmd: 0.5, wet: 0.7 }); noise({ f: 900, to: 4600, a: 0.05, d: 0.6, g: 0.35, wet: 0.6 }); }],
      lost: [null, 4, () => { tone(330, { to: 36, a: 0.02, d: 1.7, g: 0.7, fm: 0.5, ratio: 0.5, fmd: 1.2, wet: 0.6 }); }], drain: [null, 4, () => [10, 8, 5, 3].forEach((n, i) => tone(note(n), { t: 0.5 + i * 0.17, d: 0.9, g: 0.5, type: "triangle", wet: 0.6 }))],
      launch: [() => 560, 3, () => { noise({ f: 420, to: 2600, a: 0.01, d: 0.5, g: 0.8, wet: 0.2 }); tone(96, { to: 42, d: 0.28, g: 1, wet: 0.08 }); }],
      rank: [null, 5, () => { chord([2, 5, 7, 10, 12, 15, 17], { g: 0.42, d: 1.9 }, 0.09); tone(note(-5), { d: 1.6, g: 0.5, wet: 0.2 }); }], multi: [null, 4, () => { for (let k = 0; k < 3; k++) [8, 11, 13].forEach((n, i) => bell(n + k * 2, { t: k * 0.17 + i * 0.045, g: 0.36, d: 0.9 })); }], extra: [null, 4, () => chord([5, 8, 10, 13, 15], { g: 0.45, d: 1.6 }, 0.1)],
      nudge: [null, 1, () => { tone(74, { to: 38, d: 0.26, g: 1, wet: 0.05 }); noise({ f: 280, d: 0.12, g: 0.7 }); }], tilt: [null, 3, () => [196, 185, 174, 130].forEach((f, i) => tone(f, { t: i * 0.23, d: 0.5, g: 0.4, type: "sawtooth", wet: 0.3, cut: 900 }))],
      bonus: [null, 3, () => { for (let i = 0; i < 9; i++) tone(note(5 + i), { t: i * 0.05, d: 0.28, g: 0.4, type: "triangle" }); }], over: [null, 6, () => [10, 8, 7, 5, 3, 0].forEach((n, i) => bell(n, { t: i * 0.22, d: 2, g: 0.45, fm: 0.8, wet: 0.8 }))],
    };
    function one(e) { const p = play[e.kind]; if (!p || (p[3] && !rare(e.kind, p[3]))) return; channel(e.kind, p[0] ? p[0](e) : 300, p[1]); p[2](e); }
    function humming(on) {
      if (on && !hum) { hum = { o: ctx.createOscillator(), g: ctx.createGain() }; hum.o.type = "triangle"; hum.o.frequency.value = 110; hum.g.gain.value = 0; hum.g.gain.setTargetAtTime(level.charge ?? 1, ctx.currentTime, 0.04); hum.o.connect(hum.g); hum.g.connect(out); hum.o.start(); }
      else if (!on && hum) { fade(hum.g.gain, 0.03); hum.o.stop(ctx.currentTime + 0.3); spent = hum.g.gain; hum = null; }
    }
    return {
      start, wake, get ready() { return !!ctx && ctx.state === "running"; }, set volume(v) { volume = v * v; if (out) out.gain.setTargetAtTime(volume, ctx.currentTime, 0.02); },
      // For a page that is hidden: a fade would stand still with the sound and be heard after the return, so it ends here.
      sleep() { if (!ctx || ctx.state !== "running") return; const now = ctx.currentTime; for (const g of [roll.g.gain, spent]) if (g) { g.cancelScheduledValues(now); g.setValueAtTime(0, now); } quietly(ctx.suspend()); },
      // Plays what has happened since the last call, each event once, and keeps the sounds that last in step with the game.
      update(G) {
        if (!ctx || ctx.state !== "running" || volume < 0.0001) return; const seen = {}; for (const e of G.fx) { if (e.heard) continue; e.heard = true; seen[e.kind] = (seen[e.kind] || 0) + 1; if (seen[e.kind] <= 3) one(e); }
        humming(!!G.charging); if (hum) hum.o.frequency.setTargetAtTime(110 * Math.pow(2, 1.6 * G.charge), ctx.currentTime, 0.02);
        let v = 0; if (on) for (const b of G.world.balls) if (b.state === "play") v = Math.max(v, Math.hypot(b.vx, b.vy)); roll.g.gain.setTargetAtTime(Math.min(0.16, v / 10000), ctx.currentTime, 0.05); roll.f.frequency.setTargetAtTime(120 + v * 0.22, ctx.currentTime, 0.05); // while the game stands still, nothing rolls
      },
      still() { on = false; if (!ctx) return; fade(roll.g.gain, 0.03); humming(false); },
    };
  }
  return { create, LEVEL };
})();
if (typeof module !== "undefined") module.exports = Sound;
