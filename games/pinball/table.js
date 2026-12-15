/* The table as plain data: where everything stands and what it is made of. The physics, the drawing and the rules all read
   it from here. Lengths are table units, a ball has a radius of 15. The table is the same on both sides of x = 300; on the
   right the ball waits in its lane, on the left there is a tube of light that shows the praise collected so far. */
"use strict";
const Table = (() => {
  const C = 300, deg = Math.PI / 180, mx = (x) => 2 * C - x, mp = (p) => p.map(([x, y]) => [mx(x), y]), both = (w) => [w, { ...w, p: mp(w.p), side: 1 }];
  const round = (x) => Math.round(x * 10) / 10;

  /* ---------- flippers, and the guides that lead onto them ---------- */
  const bat = { len: 80, r0: 13, r1: 8, y: 1040, x: 197, rest: 27 * deg, up: 30 * deg };
  // The guide runs in line with the upper side of the resting flipper, so that a ball rolls from one to the other.
  const slope = bat.rest + Math.asin((bat.r0 - bat.r1) / bat.len), sx = bat.x + bat.r0 * Math.sin(slope), sy = bat.y - bat.r0 * Math.cos(slope);
  const along = (s, off) => [round(sx - s * Math.cos(slope) - off * Math.sin(slope)), round(sy - s * Math.sin(slope) + off * Math.cos(slope))]; // off: below that line
  const guideEnd = along(17, 4), guideTurn = along((sx - 68) / Math.cos(slope), 4);
  // The slingshots stand above the guides, a ball's way apart from them.
  const low = (x) => sy - (sx - x) * Math.tan(slope) - 43 / Math.cos(slope), sling = { top: [113, 856], heel: [113, round(low(113))], toe: [171, round(low(171))] };

  // A row of targets on the line from a to b, a little in front of the wall behind it.
  const bank = (a, b, n, gap, off) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], each = (l + gap) / n, at = (s) => [round(a[0] + u[0] * s - u[1] * off), round(a[1] + u[1] * s + u[0] * off)]; return Array.from({ length: n }, (_, i) => [at(i * each), at((i + 1) * each - gap)]); };
  const reds = bank([532, 606], [573, 770], 7, 3.5, 8), yes = bank([68, 606], [27, 770], 3, 4, -8);

  const T = {
    centre: C, ball: 15, top: 3200, pull: 800, roll: 0.05, bounds: [-40, 0, 640, 1200], size: [-32, 632, 10, 1185],
    materials: {
      rail: { e: 0.42, g: 0.05 }, rubber: { e: 0.74, g: 0.22 }, sun: { e: 0.6, g: 0.1 }, target: { e: 0.42, g: 0.2 },
      bat: { e: 0.4, g: 0.3 }, still: { e: 0.34, g: 0.28 },
    },
    flip: { up: 26, down: 14, force: 4200, hold: 1.8 },
    flippers: [
      { id: "L", x: bat.x, y: bat.y, len: bat.len, r0: bat.r0, r1: bat.r1, rest: bat.rest, up: -bat.up },
      { id: "R", x: mx(bat.x), y: bat.y, len: bat.len, r0: bat.r0, r1: bat.r1, rest: Math.PI - bat.rest, up: Math.PI + bat.up },
    ],
    walls: [
      ...both({ p: [[25, 1185], [25, 876], [43, 838], [25, 800], [25, 772], [65, 602], [25, 562], [-27, 470], [-27, 342]], r: 5, kind: "outer" }),
      ...both({ p: [[30, 300], [31, 372], [46, 420], [74, 455]], r: 5, kind: "orbit" }),
      ...both({ p: [[68, 892], [68, guideTurn[1]], guideEnd], r: 4, kind: "guide" }),
      ...both({ p: [sling.top, sling.heel], r: 5, m: "rubber", kind: "sling" }),
      ...both({ p: [sling.heel, sling.toe], r: 5, m: "rubber", kind: "sling" }),
      { p: [[222, 206], [222, 262]], r: 5, m: "rubber", kind: "lane" }, { p: [[274, 206], [274, 262]], r: 5, m: "rubber", kind: "lane" },
      { p: [[326, 206], [326, 262]], r: 5, m: "rubber", kind: "lane" }, { p: [[378, 206], [378, 262]], r: 5, m: "rubber", kind: "lane" },
      { p: [[627, 470], [627, 1150]], r: 5, kind: "lane-wall" }, { p: [[575, 1152], [627, 1152]], r: 5, kind: "lane-floor" },
    ],
    arcs: [{ x: C, y: 342, R: 327, a0: Math.PI, a1: 2 * Math.PI, r: 5, kind: "outer" }],
    posts: [{ x: 68, y: 890, r: 7 }, { x: mx(68), y: 890, r: 7 }],
    suns: [{ id: "sunL", x: 206, y: 372, r: 31, kick: 560 }, { id: "sunR", x: 394, y: 372, r: 31, kick: 560 }, { id: "sunM", x: 300, y: 468, r: 31, kick: 560 }],
    slings: [{ id: "slingL", face: [sling.top, sling.toe], heel: sling.heel, r: 5, kick: 470 }, { id: "slingR", face: [[mx(sling.top[0]), sling.top[1]], [mx(sling.toe[0]), sling.toe[1]]], heel: [mx(sling.heel[0]), sling.heel[1]], r: 5, kick: 470 }],
    // The machine that always agrees, on the left: three targets that stay up.
    stands: ["YOU'RE", "ABSOLUTELY", "RIGHT"].map((word, i) => ({ id: "yes" + i, word, a: yes[i][0], b: yes[i][1], r: 4 })),
    // The red team, on the right: seven letters that fall.
    drops: [..."REDTEAM"].map((letter, i) => ({ id: "red" + i, letter, a: reds[i][0], b: reds[i][1], r: 4 })),
    // Gravity: the small black hole pulls, the white hole pushes, the wormhole's mouths pull a little.
    pulls: [
      { id: "well", x: C, y: 640, mass: 5.2e6, soft: 10, reach: 135, drag: [60, 1.5] },
      { id: "white", x: C, y: 118, mass: -2.4e6, soft: 24, reach: 100 },
      { id: "wormL", x: 128, y: 548, mass: 1.5e6, soft: 14, reach: 54 }, { id: "wormR", x: mx(128), y: 548, mass: 1.5e6, soft: 14, reach: 54 },
    ],
    holes: [
      { id: "well", x: C, y: 640, r: 19 }, { id: "wormL", x: 128, y: 548, r: 22, to: "wormR" }, { id: "wormR", x: mx(128), y: 548, r: 22, to: "wormL" },
      { id: "lane", x: 601, y: 600, r: 16 },
    ],
    white: { x: C, y: 118, r: 30 },
    plunger: { x: 601, y: 1131, low: 1120 },
    gates: [
      { id: "A", a: [227, 236], b: [269, 236] }, { id: "P", a: [279, 236], b: [321, 236] }, { id: "I", a: [331, 236], b: [373, 236] },
      { id: "orbitL", a: [-22, 402], b: [36, 402] }, { id: "orbitR", a: [564, 402], b: [622, 402] },
      { id: "inL", a: [72, 915], b: [108, 915] }, { id: "outL", a: [30, 915], b: [64, 915] }, { id: "inR", a: [492, 915], b: [528, 915] }, { id: "outR", a: [536, 915], b: [570, 915] },
    ],
    lost: 1160, lostLeft: 185, lostRight: 415, drain: { x: C, y: 1215 },
    tube: { x: -1, r: 21, y0: 1150, y1: 600 },
  };
  return T;
})();
if (typeof module !== "undefined") module.exports = Table;
