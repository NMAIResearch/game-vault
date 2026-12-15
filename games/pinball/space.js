/* The space behind the table, drawn live with WebGL2: a white hole at the far end gives the balls out, a black hole at the
   near end takes them in. It comes from Keyboard Magician, by the same maker. Here it has an opening (paint) through which the
   table is drawn into the same light. Everything in it moves slowly.
   Light paths are the exact ones round a non-spinning black hole (Schwarzschild; lengths in units of the horizon's
   radius), worked out once as two tables:
     U[ray, turn]   how close a ray that leaves the eye at a given angle is, after turning a given angle round the hole;
     A[turn, depth] the reverse: at which angle the eye sees a point at that depth and turn.
   A white hole is the same object with time turned round: the rays that would end in the dark show its glowing inside.
   Between the two, light and dust follow the flow lines from a source S to a drain K. In the plane these are
   w = log((z - S) / (z - K)): along the real part a thing moves from S to K, the imaginary part tells the lines apart.
   The patterns of the gas are painted once into textures and then only moved, so a frame needs few steps per pixel.
   Looking light paths up in tables made ahead of time is Eric Bruneton's idea ("Real-time High-Quality Rendering of
   Non-Rotating Black Holes", 2020, arXiv:2010.08735); none of his code is in here. The curve that turns light into colours (film, toned) is Krzysztof
   Narkowicz's short form of the ACES film curve (2016). */
"use strict";
const Space = (() => {
  const NS = 1025, NP = 1537, NU = 257, PMAX = 3 * Math.PI, SPLIT = 0.25, AMAX = 1.4, UMAX = 0.62, CELLS = 8, TRAIL = 22;
  // How fast light and dust travel, in units of w a second (see above). Meant to be calm: half way between the holes the
  // dust moves about 0.02 screen heights a second.
  const DUST_SPEED = 0.1, THREADS = 0.05;

  /* ---------- light paths ---------- */
  const known = new Map();
  function paths(D) {
    if (known.has(D)) return known.get(D);
    const u0 = 1 / D, ac = Math.asin((1.5 * Math.sqrt(3) * Math.sqrt(1 - u0)) / D), h = PMAX / (NP - 1), f = (x) => -x + 1.5 * x * x;
    const U = new Float32Array(NS * NP), out = new Float32Array(NS), al = new Float64Array(NS);
    for (let i = 0; i < NS; i++) {
      const s = i / (NS - 1), a = s < SPLIT ? ac * (1 - ((SPLIT - s) / SPLIT) ** 3) : ac + (AMAX - ac) * ((s - SPLIT) / (1 - SPLIT)) ** 3, row = i * NP;
      let u = u0, v = (u0 * Math.sqrt(1 - u0)) / Math.tan(Math.max(a, 1e-7)), stop = false;
      al[i] = a; out[i] = -1; U[row] = u;
      for (let j = 1; j < NP; j++) {
        if (!stop) {
          // Fourth-order Runge-Kutta for u'' = -u + 1.5 u^2.
          const k1 = v, l1 = f(u), k2 = v + 0.5 * h * l1, l2 = f(u + 0.5 * h * k1), k3 = v + 0.5 * h * l2, l3 = f(u + 0.5 * h * k2), k4 = v + h * l3, l4 = f(u + h * k3);
          const un = u + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4), vn = v + (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
          if (out[i] < 0 && un <= 0) out[i] = (j - 1 + u / (u - un)) * h;
          u = un; v = vn;
          if (!(u < 1.5)) { stop = true; u = 1.5; } else if (u < -0.08) { stop = true; u = -0.08; }
        }
        U[row + j] = u;
      }
    }
    // The reverse table: for each turn, rays with a wider angle pass further out, so one sweep inverts it.
    const A = new Float32Array(NP * NU);
    for (let j = 0; j < NP; j++) {
      let i = 0;
      for (let m = NU - 1; m >= 0; m--) {
        const want = UMAX * (m / (NU - 1)) ** 2;
        while (i < NS && U[i * NP + j] > want) i++;
        let a = 9;
        if (i === 0) a = 0;
        else if (i < NS) { const hi = U[(i - 1) * NP + j], lo = U[i * NP + j]; a = al[i - 1] + (al[i] - al[i - 1]) * ((hi - want) / Math.max(1e-9, hi - lo)); }
        A[m * NP + j] = a;
      }
    }
    const t = { U, A, out, ac, D }; known.set(D, t); return t;
  }

  /* ---------- shaders ---------- */
  // The shader language promises nothing for a power of a number below zero, for an angle whose second part is 0 and for a smoothstep whose edges
  // stand the wrong way round. Most cards do what one expects; these do it on every card.
  const SAFE = `
float sq(float x) { return x * x; }
float angle(vec2 d) { return atan(d.y, abs(d.x) < 1e-20 ? 1e-20 : d.x); }
float ramp(float a, float b, float x) { x = clamp((x - a) / (b - a), 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
vec2 ramp(vec2 a, vec2 b, vec2 x) { x = clamp((x - a) / (b - a), 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
`;
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float PI = 3.14159265358979, TAU = 6.28318530717959, NS = ${NS}.0, NP = ${NP}.0, NU = ${NU}.0, PMAX = ${PMAX}, SPLIT = ${SPLIT}, AMAX = ${AMAX}, UMAX = ${UMAX}, CELLS = ${CELLS}.0;
${SAFE}`;
  const QUAD = HEAD + `out vec2 uv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); uv = 0.5 * p + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  // Chance for shaders. The number of a grid cell is the sum of its three whole numbers times CELL, so a neighbour is one
  // addition away; roll makes a number between 0 and 1 of it. Multipliers found by a search, tested for even spread.
  const CHANCE = `
const uvec3 CELL = uvec3(3518319155u, 2882110345u, 2360945575u);
uint cell(vec3 i) { uvec3 u = uvec3(ivec3(i)) * CELL; return u.x + u.y + u.z; }
float roll(uint n) { n ^= n >> 16; n *= 0xA3E4D9D3u; n ^= n >> 13; n *= 0x4CEF9923u; return float(n >> 8) / 16777216.0; }
float corners(uint n, vec2 f) { return mix(mix(roll(n), roll(n + CELL.x), f.x), mix(roll(n + CELL.y), roll(n + CELL.x + CELL.y), f.x), f.y); }
`;
  // Smooth random patterns. "per" makes them repeat along z after that many cells (0: never).
  const NOISE = CHANCE + `
float vn(vec3 p, float per) {
  vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float z = i.z, y = i.z + 1.0; if (per > 0.0) { z = mod(z, per); y = mod(y, per); }
  return mix(corners(cell(vec3(i.xy, z)), f.xy), corners(cell(vec3(i.xy, y)), f.xy), f.z);
}
float fbm(vec3 p, int n, float per) { float s = 0.0, a = 0.5, t = 0.0; for (int i = 0; i < n; i++) { s += a * vn(p, per); t += a; a *= 0.5; p = vec3(p.xy * 2.03 + vec2(17.3, 9.1), p.z * 2.0); per *= 2.0; } return s / t; }
`;
  // Three pictures, painted once: 0 the gas disc (spiral, way), 1 the fine threads of the stream (line, way),
  // 2 its broad rays (line, way).
  const PAINT = HEAD + NOISE + `uniform int uKind; in vec2 uv; out vec4 o;
void main() {
  vec2 c = vec2(cos(uv.x * TAU), sin(uv.x * TAU)); float z = uv.y * CELLS;
  if (uKind == 0) o = vec4(fbm(vec3(c * 1.5, z * 0.5), 4, CELLS * 0.5), fbm(vec3(c * 3.0 + 40.0, z), 5, CELLS), 1.0 - abs(2.0 * fbm(vec3(c * 4.2 + 80.0, z * 2.0), 4, CELLS * 2.0) - 1.0), 1.0);
  else if (uKind == 1) o = vec4(fbm(vec3(c * 6.6, z), 5, CELLS), fbm(vec3(c * 22.0 + 90.0, z), 4, CELLS), 1.0 - abs(2.0 * fbm(vec3(c * 37.0 + 180.0, z), 4, CELLS) - 1.0), 1.0);
  else o = vec4(fbm(vec3(c * 5.0, z), 5, CELLS), fbm(vec3(c * 9.0 + 50.0, z), 4, CELLS), fbm(vec3(c * 12.0 + 120.0, z), 4, CELLS), fbm(vec3(c * 3.0 + 200.0, z), 5, CELLS));
}`;
  // A lookup in a picture whose first coordinate goes round in a circle: the step sizes are put right at the seam.
  const AROUND = `
vec4 round1(sampler2D t, vec2 q, vec2 dx, vec2 dy) { dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); return textureGrad(t, q, dx, dy); }
vec4 around(sampler2D t, vec2 q) { return round1(t, q, dFdx(q), dFdy(q)); }
`;
  const VIEW = `
uniform sampler2D tU, tOut; uniform vec2 uHole; uniform float uK, uAc; uniform vec3 uC, uR, uUp;
float cbrt(float x) { return pow(max(x, 0.0), 1.0 / 3.0); }
float rayOf(float a) { return a < uAc ? SPLIT * (1.0 - cbrt(1.0 - a / uAc)) : SPLIT + (1.0 - SPLIT) * cbrt((a - uAc) / (AMAX - uAc)); }
float look(float s, float ph) {
  vec2 q = vec2(ph / PMAX * (NP - 1.0), s * (NS - 1.0)); ivec2 i = ivec2(floor(q)); vec2 f = q - vec2(i); ivec2 m = ivec2(int(NP) - 1, int(NS) - 1);
  return mix(mix(texelFetch(tU, min(i, m), 0).r, texelFetch(tU, min(i + ivec2(1, 0), m), 0).r, f.x), mix(texelFetch(tU, min(i + ivec2(0, 1), m), 0).r, texelFetch(tU, min(i + ivec2(1, 1), m), 0).r, f.x), f.y);
}
`;
  // The far sky, painted once for each size: nearly black, with a faint cloud band bent round the hole.
  const SKY = HEAD + NOISE + VIEW + `uniform vec3 uSkyA, uSkyB, uSkyN; uniform float uSkyGain; out vec4 o;
void main() {
  vec2 p = (gl_FragCoord.xy - uHole) * uK; float ta = max(length(p), 1e-6), al = atan(ta); o = vec4(0.0, 0.0, 0.0, 1.0);
  if (al <= uAc) return;
  float q = rayOf(al) * (NS - 1.0); int i = int(floor(q)); float f = mix(texelFetch(tOut, ivec2(i, 0), 0).r, texelFetch(tOut, ivec2(min(i + 1, int(NS) - 1), 0), 0).r, fract(q));
  if (f <= 0.0) return;
  vec3 d = cos(f) * uC + sin(f) * (p.x * uR + p.y * uUp) / ta; float b = dot(d, uSkyN), n = fbm(d * 6.0 + 4.0, 6, 0.0), m = fbm(d * 13.0 + 21.0, 6, 0.0);
  o.rgb = uSkyGain * (uSkyA * (0.25 + 0.5 * n) + uSkyB * exp(-b * b * 34.0) * (0.12 + 2.4 * pow(n, 2.6)) * (1.0 - 0.85 * ramp(0.4, 0.62, m) * exp(-b * b * 120.0)));
}`;
  // A hole with its gas disc. Every bit of gas travels along a spiral, faster the closer it is: into a black hole, out of a
  // white one. Two numbers stay the same for it all the way: which spiral it is on (angle plus log(r) / pitch), and when
  // it reaches the inner edge (time plus the time still to go). The pattern is a function of these two, so it moves with
  // the gas and never winds itself up.
  const HOLE = HEAD + AROUND + VIEW + `
uniform sampler2D tGas, tSky, tRay; uniform vec2 uJit, uRes; uniform float uGain, uTime; uniform vec3 uInflow; // 1 into the hole, -1 out of it; the spiral's pitch (tangent); speed
uniform vec4 uDisc;   // inner radius, outer radius, brightness, opacity
uniform vec3 uStreak; // contrast, spin, thickness between the streaks
uniform vec3 uHot, uMid, uCool; uniform float uBeam; uniform vec4 uCore; // colour and strength of the light inside (white hole)
out vec4 o;
vec4 gas(vec3 X, float r, vec3 dir, float on) {
  float rr = max(r, 1.01), left = (pow(rr, 1.5) - pow(uDisc.x, 1.5)) / (1.5 * uInflow.y); // way still to go, in turns of the clock at r = 1
  vec3 n = around(tGas, vec2((angle(X.xz) * uStreak.y + uInflow.x * log(rr / uDisc.x) / uInflow.y) / TAU, (uTime * uInflow.z + uInflow.x * left) * 0.13 / CELLS)).rgb;
  if (on < 0.5 || r < uDisc.x * 0.9 || r > uDisc.y * 1.25) return vec4(0.0);
  float st = mix(1.0, 0.18 + 1.25 * ramp(0.25, 0.8, n.x) * (0.35 + 1.1 * n.y) + 0.5 * pow(n.z, 7.0), uStreak.x);
  float x = (r - uDisc.x) / (uDisc.y - uDisc.x), edge = ramp(-0.015, 0.06, x) * (1.0 - ramp(0.5, 1.12, x + 0.35 * (n.x - 0.5)));
  // The side that comes towards the eye is brighter, and light from close in is dimmed on its way out.
  float beta = sqrt(0.5 / max(r - 1.0, 0.55)), c = dot(normalize(vec3(-X.z, 0.0, X.x)) * uStreak.y, -dir), g = sqrt(1.0 - beta * beta) / (1.0 - beta * c) * sqrt(max(0.02, 1.0 - 1.0 / r));
  float heat = pow(uDisc.x / r, 0.75) * mix(1.0, g * 1.25, uBeam);
  vec3 col = heat > 0.5 ? mix(uMid, uHot, ramp(0.5, 1.0, heat)) : mix(uCool, uMid, ramp(0.08, 0.5, heat));
  return vec4(col * uDisc.z * pow(uDisc.x / r, 1.55) * mix(1.0, pow(g * 1.3, 3.0), uBeam) * st * edge, clamp(uDisc.w * edge * (uStreak.z + 0.75 * st), 0.0, 0.985));
}
void main() {
  vec2 p = (gl_FragCoord.xy + uJit - uHole) * uK; float ta = max(length(p), 1e-6), al = atan(ta), s = rayOf(al); vec3 e = (p.x * uR + p.y * uUp) / ta;
  float ph = angle(vec2(e.y, -uC.y)); if (ph < 0.0) ph += PI;
  vec3 col = vec3(0.0); float T = 1.0, dp = PMAX / (NP - 1.0);
  for (int k = 0; k < 2; k++) {
    float q = ph + float(k) * PI, u = look(s, q), r = 1.0 / clamp(u, 0.004, 1.5), du = (look(s, q + dp) - look(s, q - dp)) / (2.0 * dp);
    vec3 er = cos(q) * uC + sin(q) * e, et = -sin(q) * uC + cos(q) * e;
    vec4 d = gas(er * r, r, normalize(-du * r * r * er + r * et), step(0.0041, u) * step(u, 0.999)); col += T * d.rgb; T *= 1.0 - d.a;
  }
  float open = ramp(uAc, uAc + 1.5 * uK, al);
  col += T * open * texture(tSky, gl_FragCoord.xy / uRes).rgb;
  if (uCore.a > 0.0) {
    float b = al / uAc, run = log(b + 0.02), an = angle(p) / TAU;
    float boil = around(tRay, vec2(an, run * 0.11 - uTime * 0.008)).a, fine = around(tRay, vec2(an, run * 0.15 - uTime * 0.014)).b;
    float rim = exp(-sq((1.0 - b) / 0.045)) * (0.35 + 1.1 * boil);
    col += T * (1.0 - open) * uCore.a * (uCore.rgb * (2.6 * exp(-b * b * 5.0) + (0.12 + 1.5 * boil * boil * (0.35 + 1.3 * fine)) * (1.0 - 0.45 * b)) + vec3(0.75, 0.88, 1.0) * 1.3 * rim);
  }
  o = vec4(col * uGain, T * open * uGain);
}`;
  const LINES = `
uniform vec2 uFrom, uTo; uniform float uFlow, uMouth; uniform vec3 uBirth, uWay, uFall;
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / dot(b, b); }
vec2 onLine(float t, float s) { vec2 e = exp(t) * vec2(cos(s), sin(s)); return cdiv(uFrom - cmul(uTo, e), vec2(1.0, 0.0) - e); }
vec3 tone(float m) { return m < 0.5 ? mix(uBirth, uWay, m * 2.0) : mix(uWay, uFall, m * 2.0 - 1.0); }
`;
  // The glowing stream from the white hole to the black hole. Everything in it moves outwards from
  // S and in towards K, because the pictures are only ever shifted along the flow lines.
  const STREAM = HEAD + AROUND + LINES + `
uniform sampler2D tRay, tThread;
uniform vec3 uGlow;  // brightness of the burst, its reach in mouth radii, brightness along the way
out vec4 o;
void main() {
  vec2 a = gl_FragCoord.xy - uFrom, b = gl_FragCoord.xy - uTo; float la = max(length(a), 1e-3), q = la / uMouth, t = log(la / max(length(b), 1e-3)), s = angle(vec2(dot(a, b), a.y * b.x - a.x * b.y)) / TAU;
  vec3 n = around(tThread, vec2(s, (t * 0.8 - uFlow * 0.8) / CELLS)).rgb;
  float ray = pow(ramp(0.35, 0.85, around(tRay, vec2(s, (t * 0.16 - uFlow * 0.16) / CELLS + 0.4)).b), 2.0);
  float threads = ramp(0.3, 0.75, n.x) * (0.25 + 1.2 * ramp(0.3, 0.8, n.y)) + 0.9 * pow(n.z, 9.0) * ramp(0.25, 0.6, n.x), far = max(0.0, q - 0.8);
  float burst = uGlow.x * ramp(0.55, 1.05, q) * (exp(-far / uGlow.y) * (0.12 + threads) + 0.8 * ray * exp(-far / (uGlow.y * 2.6)) * (0.3 + n.y)) / (0.4 + q);
  float way = uGlow.z * threads * threads * ramp(-2.2, 0.2, t) * exp(-max(0.0, t) * 0.4);
  o = vec4(mix(uBirth, uWay, ramp(1.0, 6.0, q)) * burst + tone(ramp(-1.7, 0.6, t)) * way, 0.0);
}`;
  // Stars of the far sky, each placed where its bent light arrives.
  const STARV = HEAD + `
uniform sampler2D tA; uniform vec2 uHole, uRes; uniform float uK, uAc, uPx; uniform vec3 uC, uR, uUp;
layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aCol; out vec3 vCol;
void main() {
  gl_Position = vec4(9.0, 9.0, 0.0, 1.0); gl_PointSize = 1.0; vCol = vec3(0.0);
  float cs = clamp(dot(aPos.xyz, uC), -1.0, 1.0), psi = acos(cs); vec3 e = aPos.xyz - cs * uC; float el = length(e); if (el < 1e-5) return; e /= el;
  float q = psi / PMAX * (NP - 1.0); int i = int(floor(q)); float a = texelFetch(tA, ivec2(i, 0), 0).r, b = texelFetch(tA, ivec2(i + 1, 0), 0).r; if (max(a, b) > 1.35) return;
  float al = mix(a, b, fract(q)); vec2 at = uHole + vec2(dot(e, uR), dot(e, uUp)) * tan(al) / uK;
  gl_Position = vec4(2.0 * at / uRes - 1.0, 0.0, 1.0); gl_PointSize = max(2.0, aPos.w * uPx * 4.0);
  vCol = aCol.rgb * aCol.a * min(6.0, sin(al) * abs(b - a) / (PMAX / (NP - 1.0)) / max(1e-3, abs(sin(psi))));
}`;
  // uTone 1: the colours go straight to the screen and get the film-like curve here; 0: into a picture that gets it at the end.
  const TONE = `
uniform float uTone;
vec3 toned(vec3 c) { if (uTone < 0.5) return c; c = max(c, 0.0); return pow(clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0), vec3(1.0 / 2.2)); }
`;
  const DOT = HEAD + TONE + `in vec3 vCol; out vec4 o; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float d = dot(p, p); if (d > 1.0) discard; o = vec4(toned(vCol * exp(-d * 4.5)), 1.0); }`;
  // tCover: a picture whose alpha says how much of the space is hidden by what stands in front of it. tBehind: the space itself,
  // whose alpha says how much light the black hole lets through.
  const RIDE = LINES + `uniform sampler2D tCover, tBehind; uniform float uCover; uniform vec2 uRes; uniform float uPx, uBright, uSpan, uStart; uniform vec4 uClear;
layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aCol;
// With one speed along the lines the wide arcs at the sides of the screen would race. This factor makes all of them equally
// quick half way, so that nothing large moves fast at the edge of sight, which is what makes people dizzy.
float calm(float s) { float h = sin(0.5 * s); return h * h; }
float way(float f) { return mod(aPos.x + uFlow * f * aPos.w * calm(aPos.y) + uSpan, 2.0 * uSpan) - uSpan; }
float shown(vec2 at, float t) { vec2 z = (at - uClear.xy) / uClear.zw; return uBright * (uCover > 0.5 ? (1.0 - textureLod(tCover, at / uRes, 0.0).a) * textureLod(tBehind, at / uRes, 0.0).a : 1.0) * mix(0.2, 1.0, ramp(0.0, 1.0, length(z))) * ramp(uSpan, uSpan - 0.6, abs(t)) * ramp(uStart, uStart * 1.4, length(at - uFrom) / uMouth); }
`;
  const DUST = HEAD + RIDE + `out vec3 vCol;
void main() {
  float t = way(1.0); vec2 at = onLine(t, aPos.y); gl_Position = vec4(2.0 * at / uRes - 1.0, 0.0, 1.0); gl_PointSize = max(2.0, aPos.z * uPx * 4.0);
  vCol = aCol.rgb * tone(ramp(-1.9, 0.4, t)) * aCol.a * shown(at, t);
}`;
  // Long trails of light on the same lines: a thin strip each, bright at its head.
  const TRAILV = HEAD + RIDE + `out vec4 vCol; out float vSide;
void main() {
  float k = float(gl_VertexID / 2) / ${TRAIL}.0, side = gl_VertexID % 2 == 0 ? -1.0 : 1.0, head = way(1.3), t = head - aPos.z * (1.0 - k), s = aPos.y;
  vec2 a = onLine(t, s), d = onLine(t + 0.004, s) - a; float l = length(d); a += (l > 1e-6 ? vec2(-d.y, d.x) / l : vec2(0.0)) * side * max(1.1, aCol.a * uPx * (0.35 + 0.65 * k));
  gl_Position = vec4(2.0 * a / uRes - 1.0, 0.0, 1.0); vSide = side;
  vCol = vec4(mix(vec3(1.0), tone(ramp(-1.9, 0.4, t)), 0.75) * aCol.rgb, pow(k, 1.8) * (1.0 - ramp(0.985, 1.0, k)) * shown(a, head));
}`;
  const TRAILF = HEAD + TONE + `in vec4 vCol; in float vSide; out vec4 o; void main() { o = vec4(toned(vCol.rgb * vCol.a * exp(-vSide * vSide * 3.5)), 1.0); }`;
  const DOWN = HEAD + `uniform sampler2D t; uniform vec2 px; uniform float cut; in vec2 uv; out vec4 o;
// The first step down leaves out what is dark, and a point that is no number, which would otherwise grow into a block.
vec3 s(vec2 d) { vec3 c = texture(t, uv + d * px).rgb; if (cut <= 0.0) return c; return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : c * ramp(cut * 0.4, cut * 1.6, max(c.r, max(c.g, c.b))); }
void main() { o = vec4(s(vec2(0)) * 0.25 + (s(vec2(1, 1)) + s(vec2(-1, 1)) + s(vec2(1, -1)) + s(vec2(-1, -1))) * 0.125 + (s(vec2(2, 0)) + s(vec2(-2, 0)) + s(vec2(0, 2)) + s(vec2(0, -2))) * 0.0625, 1.0); }`;
  const UP = HEAD + `uniform sampler2D t; uniform vec2 px; uniform float w; in vec2 uv; out vec4 o;
void main() { vec3 c = texture(t, uv).rgb * 4.0; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5707963; c += texture(t, uv + vec2(cos(a), sin(a)) * px).rgb * 2.0; c += texture(t, uv + vec2(cos(a + 0.7853982), sin(a + 0.7853982)) * px * 1.414).rgb; } o = vec4(c / 16.0 * w, 1.0); }`;
  // Film-like tone curve and a little noise against banding.
  const SHOW = HEAD + CHANCE + `uniform sampler2D t, b; uniform float uBloom; in vec2 uv; out vec4 o;
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec3 c = pow(film(max(texture(t, uv).rgb + texture(b, uv).rgb * uBloom, 0.0)), vec3(1.0 / 2.2));
  uint n = cell(vec3(gl_FragCoord.xy, 0.0)); o = vec4(c + (roll(n) + roll(n + CELL.z) - 1.0) / 255.0, 1.0);
}`;

  /* ---------- points ---------- */
  function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const gauss = (R) => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2831853 * R());
  function points(n, fill) { const pos = new Float32Array(n * 4), col = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [p, c] = fill(i); pos.set(p, i * 4); col.set(c, i * 4); } return { pos, col, n }; }
  // Stars of the far sky, with more of them along a faint band.
  function heavens(seed, n, N, share) {
    const R = rng(seed);
    return points(n, () => {
      let d;
      for (;;) { const z = 2 * R() - 1, t = 6.2831853 * R(), s = Math.sqrt(1 - z * z); d = [s * Math.cos(t), z, s * Math.sin(t)]; const b = d[0] * N[0] + d[1] * N[1] + d[2] * N[2]; if (R() < 1 - share + share * Math.exp(-b * b * 30)) break; }
      const m = R() ** 15, warm = R(); return [[...d, 1 + 1.1 * m], [...(warm < 0.3 ? [1, 0.82, 0.62] : warm < 0.75 ? [1, 0.97, 0.92] : [0.74, 0.85, 1]), 0.07 + 0.16 * R() + 2.9 * m]];
    });
  }
  // Dust on the flow lines: narrow fingers, each moving as one, and a thin even veil. (way, line, size, speed)
  function dust(seed, n, fingers, share, T) {
    const R = rng(seed), F = Array.from({ length: fingers }, () => ({ s: 6.2831853 * R(), w: 0.004 + 0.05 * R() ** 3, a: 0.25 + R() ** 2, c: -T + 2 * T * R(), l: 0.5 + 1.6 * R(), v: 0.8 + 0.4 * R() }));
    const pos = new Float32Array(n * 4), col = new Float32Array(n * 4);
    for (let k = 0; k < n * 4; k += 4) {
      let t, s, a, v;
      if (R() < share) { const f = F[Math.floor(R() * fingers)]; s = f.s + gauss(R) * f.w; t = f.c + gauss(R) * f.l; a = f.a; v = f.v; } else { s = 6.2831853 * R(); t = -T + 2 * T * R(); a = 0.35; v = 0.75 + 0.5 * R(); }
      const big = R(), j = 0.8 + 0.4 * R(); pos[k] = t; pos[k + 1] = s; pos[k + 2] = big > 0.9985 ? 1.7 : big > 0.985 ? 1.2 : 1; pos[k + 3] = v;
      col[k] = j; col[k + 1] = 1; col[k + 2] = 2 - j; col[k + 3] = a * (0.3 + 1.1 * R() ** 4 + (big > 0.995 ? 3.5 : 0));
    }
    return { pos, col, n };
  }
  function trails(seed, n, wide, T) {
    const R = rng(seed);
    return points(n, () => { let s; do s = 6.2831853 * R() - Math.PI; while (Math.abs(s) < 0.4 || Math.abs(s) > 2.95); const b = 0.25 + 1.2 * R() ** 3, warm = R() < 0.3; return [[-T + 2 * T * R(), s, 0.1 + 0.42 * R() ** 2, 0.8 + 0.7 * R()], [b * (warm ? 1.1 : 0.95), b, b * (warm ? 0.8 : 1.1), wide * (0.7 + 0.7 * R())]]; });
  }

  /* ---------- drawing ---------- */
  function create(canvas, asked = {}) {
    // Asked strictly first: a browser that draws without a graphics card says no, and then the space had better stand still.
    const wish = { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", ...asked }, fast = canvas.getContext("webgl2", { ...wish, failIfMajorPerformanceCaveat: true }), gl = fast || canvas.getContext("webgl2", wish), soft = !fast;
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    // Building a program takes some computers seconds. It is begun without asking how it went, so that the browser can work
    // on it beside the game, and finished when it is first used.
    const later = gl.getExtension("KHR_parallel_shader_compile"), begun = {};
    const begin = (k) => (begun[k] ||= (() => { const p = gl.createProgram(), parts = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type, i) => { const s = gl.createShader(type); gl.shaderSource(s, SOURCES[k][i]); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); return { p, parts }; })());
    const finish = ({ p, parts }) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("program: " + parts.map((s) => gl.getShaderInfoLog(s)).join(" ") + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
    const set = (pr, vals) => { for (const k in vals) { const e = pr.u[k]; if (!e) continue; const [l, t] = e, v = vals[k]; if (t === gl.FLOAT) typeof v === "number" ? gl.uniform1f(l, v) : gl.uniform1fv(l, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else gl.uniform1i(l, v); } };
    const texture = (w, h, inner, format, type, data, filter, wrapS, wrapT) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrapS], [gl.TEXTURE_WRAP_T, wrapT]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
    const table = (w, h, data) => texture(w, h, gl.R32F, gl.RED, gl.FLOAT, data, gl.NEAREST, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    const target = (w, h, inner = gl.RGBA16F, type = gl.HALF_FLOAT, wrap = gl.CLAMP_TO_EDGE) => { const t = texture(w, h, inner, gl.RGBA, type, null, gl.LINEAR, gl.REPEAT === wrap ? wrap : gl.CLAMP_TO_EDGE, wrap), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const drop = (x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); };
    const probe = target(4, 4), usable = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; drop(probe); if (!usable) return null;
    const P = {}, SOURCES = { paint: [QUAD, PAINT], sky: [QUAD, SKY], hole: [QUAD, HOLE], stream: [QUAD, STREAM], star: [STARV, DOT], dust: [DUST, DOT], trail: [TRAILV, TRAILF], down: [QUAD, DOWN], up: [QUAD, UP], show: [QUAD, SHOW] };
    const own = (k) => Object.defineProperty(P, k, { configurable: true, get() { const pr = finish(begin(k)); Object.defineProperty(P, k, { value: pr }); return pr; } }), more = (list) => { Object.assign(SOURCES, list); Object.keys(list).forEach(own); }; Object.keys(SOURCES).forEach(own);
    // Begins everything a background needs and tells whether all of it is there.
    const able = (d) => { const all = ["paint", "down", "up", "show", "sky", "hole", "stream", "star", "dust", "trail"]; all.forEach(begin); return !later || all.every((k) => gl.getProgramParameter(begun[k].p, later.COMPLETION_STATUS_KHR)); };
    const empty = gl.createVertexArray(), bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); return unit; };
    const full = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const into = (x) => { gl.bindFramebuffer(gl.FRAMEBUFFER, x ? x.f : null); gl.viewport(0, 0, x ? x.w : canvas.width, x ? x.h : canvas.height); };
    const cloud = (c, each) => { const vao = gl.createVertexArray(), buffers = [c.pos, c.col].map((d, i) => { const b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); if (each) gl.vertexAttribDivisor(i, 1); return b; }); gl.bindVertexArray(null); return { vao, n: c.n, free() { gl.deleteVertexArray(vao); buffers.forEach((b) => gl.deleteBuffer(b)); } }; };
    // The three patterns, each painted when it is first needed.
    const small = Math.min(innerWidth, innerHeight) < 600, SIZES = [[1024, 512], [small ? 1024 : 2048, 512], [512, 256]], painted = [];
    const pattern = (kind) => (painted[kind] ||= (() => {
      const [w, h] = SIZES[kind], x = target(w, h, gl.RGBA8, gl.UNSIGNED_BYTE, gl.REPEAT); gl.disable(gl.BLEND); into(x); gl.useProgram(P.paint.p); set(P.paint, { uKind: kind }); full();
      gl.bindTexture(gl.TEXTURE_2D, x.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      gl.deleteFramebuffer(x.f); return x.t;
    })());
    const tables = new Map(); let S = null, made = null;
    const frameOf = (tilt, roll = 0) => { const e = (tilt * Math.PI) / 180, r = (roll * Math.PI) / 180, X = [1, 0, 0], Y = [0, Math.cos(e), -Math.sin(e)], m = (x, y) => X.map((v, i) => v * x + Y[i] * y); return { uC: [0, Math.sin(e), Math.cos(e)], uR: m(Math.cos(r), Math.sin(r)), uUp: m(-Math.sin(r), Math.cos(r)) }; };

    // The points are made once, as many as the quality asks for.
    function ready(d, share = 1) {
      const n = Math.round(d.dust.count * share); if (made && made[0].n >= n) return; if (made) made[0].free();
      made = [cloud(dust(d.dust.seed, n, d.dust.fingers, d.dust.share, d.dust.span)), made ? made[1] : cloud(trails(d.trails.seed, d.trails.count, d.trails.wide, d.dust.span), true)];
    }
    // Everything that depends on the design and the size of the picture. d is in CSS pixels, k device pixels per CSS pixel.
    function setup(d, W, H, k, detail = {}) {
      if (S) { drop(S.hdr); drop(S.sky); gl.deleteTexture(S.black); }
      const w = Math.max(16, Math.round(W * k)), h = Math.max(16, Math.round(H * k)); if (!detail.keep) { canvas.width = w; canvas.height = h; }
      S = { d, w, h, k, hdr: target(w, h), sky: target(w, h), samples: detail.samples || 2, black: texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4), gl.NEAREST, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE) };
      layHoles(d, detail);
    }
    function layHoles(d, detail) {
      [0, 1, 2].forEach(pattern); const { w, h, k, sky } = S, L = paths(d.distance), at = (p) => [p[0] * k, h - p[1] * k];
      if (!tables.has(d.distance)) tables.set(d.distance, { U: table(NP, NS, L.U), A: table(NP, NU, L.A), out: table(NS, 1, L.out) });
      const t = tables.get(d.distance), size = d.size * k, hole = at(d.at), view = { uHole: hole, uK: Math.tan(L.ac) / size, uAc: L.ac, ...frameOf(d.tilt) }, from = at(d.white.at), mouth = d.white.size * k, f = d.flow;
      gl.disable(gl.BLEND); into(sky); gl.useProgram(P.sky.p);
      set(P.sky, { ...view, uSkyA: d.skyA, uSkyB: d.skyB, uSkyN: d.skyN, uSkyGain: d.skyGain, tU: bind(0, t.U), tOut: bind(1, t.out) }); full();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.star.p);
      const far = cloud(heavens(d.stars[0], Math.round(d.stars[1] * Math.min(1, (w * h) / 1.6e6)), d.skyN, d.stars[2])); set(P.star, { ...view, uRes: [w, h], uPx: d.grain * k, tA: bind(0, t.A) }); gl.bindVertexArray(far.vao); gl.drawArrays(gl.POINTS, 0, far.n); far.free();
      const share = detail.dust ?? 1; ready(d, share);
      const [grains, lights] = made, clouds = [{ pr: P.dust, vao: grains.vao, n: Math.round(d.dust.count * share), bright: d.dust.bright / Math.sqrt(share) }, { pr: P.trail, vao: lights.vao, n: Math.round(lights.n * Math.sqrt(share)), bright: d.trails.bright }];
      const reach = d.white.disc[2] > 0 || d.white.core[3] > 0 ? { x: mouth * Math.max(1.3, (d.white.disc[2] > 0 ? d.white.disc[1] : 0) / 2.4), y: mouth * (d.white.disc[2] > 0 ? 3.4 : 1.3) } : null;
      Object.assign(S, { t, view, size, from, mouth, clouds, reach,
        lines: { uFrom: from, uTo: hole, uMouth: mouth, uBirth: f.birth, uWay: f.way, uFall: f.fall },
        disc: { uDisc: d.disc, uStreak: [d.contrast, d.spin, d.thick], uInflow: [1, d.pitch, 0.5], uHot: d.hot, uMid: d.mid, uCool: d.cool, uBeam: d.beam, uCore: [0, 0, 0, 0] },
        white: { uHole: from, uK: Math.tan(L.ac) / mouth, uAc: L.ac, ...frameOf(d.white.tilt), uDisc: d.white.disc, uStreak: [d.white.contrast, d.white.spin, d.white.thick], uInflow: [-1, d.white.pitch, 0.45], uHot: d.white.hot, uMid: d.white.mid, uCool: d.white.cool, uBeam: d.white.beam, uCore: d.white.core },
        clear: [d.clear[0] * k, h - d.clear[1] * k, d.clear[2] * k, d.clear[3] * k] });
    }
    const JIT = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125]];
    // One picture of the space, as linear light and without the glow, for the table to be drawn over it. time in seconds.
    function paint(time, samples = S.samples) {
      into(S.hdr); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); behind(time, samples); mouth(time, samples); ride(time); return S.hdr;
    }
    // The space without its dust, in n parts for machines that cannot draw it at once: strips from the bottom to the top,
    // then the white hole. target: a picture as large as the space's own.
    function part(target, time, i, n, samples = S.samples) {
      into(target); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); if (i === n - 1) { mouth(time, samples); return; }
      const a = Math.floor((S.h * i) / (n - 1)), b = Math.floor((S.h * (i + 1)) / (n - 1)); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, a, S.w, b - a); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); behind(time, samples); gl.disable(gl.SCISSOR_TEST);
    }
    const jit = (i, samples) => (samples === 1 ? [0, 0] : samples <= 4 ? JIT[samples === 2 ? i * 2 : i] : [((i * 0.754877666) % 1) - 0.5, ((i * 0.569840291) % 1) - 0.5]);
    // The black hole with the bent sky, and the stream that runs into it.
    function behind(time, samples) {
      const d = S.d, res = [S.w, S.h];
      gl.useProgram(P.hole.p); const pics = { tU: bind(0, S.t.U), tGas: bind(1, painted[0]), tRay: bind(4, painted[2]) }; bind(3, painted[1]);
      set(P.hole, { ...S.view, ...S.disc, ...pics, tSky: bind(2, S.sky.t), uRes: res, uGain: 1 / samples, uTime: time });
      for (let i = 0; i < samples; i++) { set(P.hole, { uJit: jit(i, samples) }); full(); }
      // What lies behind the black hole's gas is dimmed by it: the picture's alpha holds how much light gets through.
      gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
      gl.useProgram(P.stream.p); set(P.stream, { ...S.lines, tThread: 3, tRay: 4, uFlow: time * THREADS, uGlow: d.flow.glow }); full();
    }
    function mouth(time, samples) {
      if (S.reach) {
        gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); gl.useProgram(P.hole.p); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor(S.from[0] - S.reach.x)), Math.max(0, Math.floor(S.from[1] - S.reach.y)), Math.ceil(2 * S.reach.x), Math.ceil(2 * S.reach.y));
        set(P.hole, { ...S.white, tU: bind(0, S.t.U), tGas: bind(1, painted[0]), tRay: bind(4, painted[2]), uRes: [S.w, S.h], uGain: 1 / samples, uTime: time, tSky: bind(2, S.black) });
        for (let i = 0; i < samples; i++) { set(P.hole, { uJit: jit(i, samples) }); full(); }
        gl.disable(gl.SCISSOR_TEST);
      }
    }
    // Dust and trails. o: { scale: how much larger the picture drawn into is than the space's own, res: its size, tone, cover and behind: pictures (see tCover),
    // share: how many of them are drawn. The fewer, the brighter each; below one half they fade away. }
    function ride(time, o = {}) {
      const d = S.d, r = o.scale || 1, L = S.lines, big = (a) => a.map((v) => v * r), share = o.share ?? 1, shine = Math.min(1, 2 * share) / Math.sqrt(Math.max(0.5, share)); if (share <= 0.01) return; if (o.cover) { bind(7, o.cover); bind(8, o.behind); }
      for (const c of S.clouds) { gl.useProgram(c.pr.p); set(c.pr, { ...L, uFrom: big(L.uFrom), uTo: big(L.uTo), uMouth: L.uMouth * r, uFlow: time * DUST_SPEED, uRes: o.res || [S.w, S.h], uPx: d.grain * S.k * r, uBright: c.bright * shine, uSpan: d.dust.span, uStart: d.flow.start, uClear: big(S.clear), uTone: o.tone || 0, tCover: 7, tBehind: 8, uCover: o.cover ? 1 : 0 }); gl.bindVertexArray(c.vao); if (c.pr === P.trail) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * TRAIL + 2, Math.ceil(c.n * share)); else gl.drawArrays(gl.POINTS, 0, Math.ceil(c.n * share)); }
    }
    const kit = { more, P, begin, set, texture, target, drop, bind, full, into, pattern, frameOf, tables, paths, empty, QUAD, TONE, aniso };
    return { able, setup, paint, part, ride, gl, soft, kit, get state() { return S; } };
  }

  /* ---------- the look ---------- */
  // Colours, gas, light and dust. Where the two holes sit and how large they are comes from the table (size in draw.js).
  // The white hole has the same shape as the black one, in white and blue.
  const LOOK = {
    distance: 45, tilt: 5.5, spin: -1, thick: 0.95, beam: 0.4, grain: 0.8, contrast: 0.9, pitch: 0.17, hot: [1.0, 0.84, 0.6], mid: [1.0, 0.62, 0.3], cool: [0.5, 0.23, 0.09],
    skyA: [0.004, 0.005, 0.011], skyB: [0.05, 0.042, 0.038], skyN: [0.42, -0.9, 0.09], skyGain: 0.5, stars: [5, 30000, 0.66],
    white: { tilt: 5.5, spin: 1, disc: [2.6, 12.5, 0.8, 0.95], contrast: 0.9, pitch: 0.2, thick: 0.6, hot: [0.86, 0.94, 1.0], mid: [0.42, 0.64, 1.0], cool: [0.12, 0.2, 0.62], beam: 0.3, core: [1.0, 0.98, 0.95, 1.5] },
    flow: { start: 0.9, glow: [0.5, 1.2, 0.004], birth: [0.5, 0.7, 1.0], way: [0.66, 0.62, 0.9], fall: [1.0, 0.66, 0.36] },
    dust: { seed: 37, count: 320000, span: 4.6, fingers: 420, share: 0.7 }, trails: { seed: 53, count: 260, wide: 1.6 },
  };
  return { create, LOOK, CHANCE, SAFE };
})();
if (typeof module !== "undefined") module.exports = Space;
