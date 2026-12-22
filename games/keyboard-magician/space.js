/* The backgrounds of Keyboard Magician, drawn live with WebGL2. Two of them are deep space: a white hole at the far end
   gives the notes out, a black hole at the near end takes them in. The third is the game's first look, hills under the
   moon (see "moonlit hills" below). All of them move slowly, so that nobody gets dizzy.
   Light paths are the exact ones round a non-spinning black hole (Schwarzschild; lengths in units of the horizon's
   radius), worked out once as two tables:
     U[ray, turn]   how close a ray that leaves the eye at a given angle is, after turning a given angle round the hole;
     A[turn, depth] the reverse: at which angle the eye sees a point at that depth and turn.
   A white hole is the same object with time turned round: the rays that would end in the dark show its glowing inside.
   Between the two, light and dust follow the flow lines from a source S to a drain K. In the plane these are
   w = log((z - S) / (z - K)): along the real part a thing moves from S to K, the imaginary part tells the lines apart.
   The patterns of the gas are painted once into textures and then only moved, so a frame needs few steps per pixel.
   Looking light paths up in tables made ahead of time is Eric Bruneton's idea ("Real-time High-Quality Rendering of
   Non-Rotating Black Holes", 2020, arXiv:2010.08735).

   The code here is our own except for three small parts:
   1. The hash functions h31, h and h21 in the shaders are taken from "Hash without Sine" by Dave Hoskins
      (shadertoy.com/view/4djSRW), under the MIT License:
        Copyright (c) 2014 David Hoskins.
        Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
        documentation files (the "Software"), to deal in the Software without restriction, including without limitation
        the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
        to permit persons to whom the Software is furnished to do so, subject to the following conditions:
        The above copyright notice and this permission notice shall be included in all copies or substantial portions of
        the Software.
        THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
        THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
        AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
        CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
        IN THE SOFTWARE.
   2. The tone curve in film is Krzysztof Narkowicz's fit of the ACES curve (2016, free under CC0 or MIT).
   3. The random numbers in rng are mulberry32 by Tommy Ettinger (2017, public domain, CC0). */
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
  const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
const float PI = 3.14159265358979, TAU = 6.28318530717959, NS = ${NS}.0, NP = ${NP}.0, NU = ${NU}.0, PMAX = ${PMAX}, SPLIT = ${SPLIT}, AMAX = ${AMAX}, UMAX = ${UMAX}, CELLS = ${CELLS}.0;
// Where the shader language promises nothing (registry.khronos.org/OpenGL-Refpages/es3.0), a strict chip may answer "no
// number", and the glow would spread it: so a square instead of a power of what may be below zero, an angle whose second
// part is never 0, and a smooth step written out, which also runs the other way.
float sq(float x) { return x * x; }
float angle(float y, float x) { return atan(y, abs(x) < 1e-20 ? 1e-20 : x); }
float ramp(float a, float b, float x) { x = clamp((x - a) / (b - a), 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
`;
  const QUAD = HEAD + `out vec2 uv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); uv = 0.5 * p + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  // Smooth random patterns. "per" makes them repeat along z after that many cells (0: never).
  const NOISE = `
float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float vn(vec3 p, float per) {
  vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float z = i.z, y = i.z + 1.0; if (per > 0.0) { z = mod(z, per); y = mod(y, per); }
  return mix(mix(mix(h31(vec3(i.xy, z)), h31(vec3(i.xy + vec2(1, 0), z)), f.x), mix(h31(vec3(i.xy + vec2(0, 1), z)), h31(vec3(i.xy + vec2(1, 1), z)), f.x), f.y),
             mix(mix(h31(vec3(i.xy, y)), h31(vec3(i.xy + vec2(1, 0), y)), f.x), mix(h31(vec3(i.xy + vec2(0, 1), y)), h31(vec3(i.xy + vec2(1, 1), y)), f.x), f.y), f.z);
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
  o.rgb = uSkyGain * (uSkyA * (0.25 + 0.5 * n) + uSkyB * exp(-b * b * 34.0) * (0.12 + 2.4 * pow(n, 2.6)) * (1.0 - 0.85 * smoothstep(0.4, 0.62, m) * exp(-b * b * 120.0)));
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
  vec3 n = around(tGas, vec2((angle(X.z, X.x) * uStreak.y + uInflow.x * log(rr / uDisc.x) / uInflow.y) / TAU, (uTime * uInflow.z + uInflow.x * left) * 0.13 / CELLS)).rgb;
  if (on < 0.5 || r < uDisc.x * 0.9 || r > uDisc.y * 1.25) return vec4(0.0);
  float st = mix(1.0, 0.18 + 1.25 * smoothstep(0.25, 0.8, n.x) * (0.35 + 1.1 * n.y) + 0.5 * pow(n.z, 7.0), uStreak.x);
  float x = (r - uDisc.x) / (uDisc.y - uDisc.x), edge = smoothstep(-0.015, 0.06, x) * (1.0 - smoothstep(0.5, 1.12, x + 0.35 * (n.x - 0.5)));
  // The side that comes towards the eye is brighter, and light from close in is dimmed on its way out.
  float beta = sqrt(0.5 / max(r - 1.0, 0.55)), c = dot(normalize(vec3(-X.z, 0.0, X.x)) * uStreak.y, -dir), g = sqrt(1.0 - beta * beta) / (1.0 - beta * c) * sqrt(max(0.02, 1.0 - 1.0 / r));
  float heat = pow(uDisc.x / r, 0.75) * mix(1.0, g * 1.25, uBeam);
  vec3 col = heat > 0.5 ? mix(uMid, uHot, smoothstep(0.5, 1.0, heat)) : mix(uCool, uMid, smoothstep(0.08, 0.5, heat));
  return vec4(col * uDisc.z * pow(uDisc.x / r, 1.55) * mix(1.0, pow(g * 1.3, 3.0), uBeam) * st * edge, clamp(uDisc.w * edge * (uStreak.z + 0.75 * st), 0.0, 0.985));
}
void main() {
  vec2 p = (gl_FragCoord.xy + uJit - uHole) * uK; float ta = max(length(p), 1e-6), al = atan(ta), s = rayOf(al); vec3 e = (p.x * uR + p.y * uUp) / ta;
  float ph = angle(-uC.y, e.y); if (ph < 0.0) ph += PI;
  vec3 col = vec3(0.0); float T = 1.0, dp = PMAX / (NP - 1.0);
  for (int k = 0; k < 2; k++) {
    float q = ph + float(k) * PI, u = look(s, q), r = 1.0 / clamp(u, 0.004, 1.5), du = (look(s, q + dp) - look(s, q - dp)) / (2.0 * dp);
    vec3 er = cos(q) * uC + sin(q) * e, et = -sin(q) * uC + cos(q) * e;
    vec4 d = gas(er * r, r, normalize(-du * r * r * er + r * et), step(0.0041, u) * step(u, 0.999)); col += T * d.rgb; T *= 1.0 - d.a;
  }
  float open = smoothstep(uAc, uAc + 1.5 * uK, al);
  col += T * open * texture(tSky, gl_FragCoord.xy / uRes).rgb;
  if (uCore.a > 0.0) {
    float b = al / uAc, run = log(b + 0.02), an = angle(p.y, p.x) / TAU;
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
  // The glowing stream from the white hole to the black hole, and the burst itself. Everything in it moves outwards from
  // S and in towards K, because the pictures are only ever shifted along the flow lines.
  const STREAM = HEAD + AROUND + LINES + `
uniform sampler2D tRay, tThread; uniform float uPulse;
uniform vec3 uGlow;  // brightness of the burst, its reach in mouth radii, brightness along the way
uniform vec4 uHeart; // the bare heart of light: brightness, size, rays near it, their reach
out vec4 o;
void main() {
  vec2 a = gl_FragCoord.xy - uFrom, b = gl_FragCoord.xy - uTo; float la = max(length(a), 1e-3), q = la / uMouth, t = log(la / max(length(b), 1e-3)), s = angle(a.y * b.x - a.x * b.y, dot(a, b)) / TAU, lq = log(q + 0.05);
  vec3 n = around(tThread, vec2(s, (t * 0.8 - uFlow * 0.8) / CELLS)).rgb;
  float ray0 = around(tRay, vec2(s, (t * 0.16 - uFlow * 0.16) / CELLS + 0.4)).b, near = around(tRay, vec2(s, (lq * 0.8 - uFlow * 0.8) / CELLS + 0.2)).r, spike = around(tRay, vec2(s, (lq * 0.24 - uFlow * 0.32) / CELLS + 0.7)).g;
  float threads = smoothstep(0.3, 0.75, n.x) * (0.25 + 1.2 * smoothstep(0.3, 0.8, n.y)) + 0.9 * pow(n.z, 9.0) * smoothstep(0.25, 0.6, n.x), far = max(0.0, q - 0.8);
  float ray = pow(smoothstep(0.35, 0.85, ray0), 2.0); spike = pow(smoothstep(0.42, 0.9, spike), 1.6);
  float burst = uGlow.x * mix(smoothstep(0.55, 1.05, q), 1.0, step(0.001, uHeart.x)) * (exp(-far / uGlow.y) * (0.12 + threads) + 0.8 * ray * exp(-far / (uGlow.y * 2.6)) * (0.3 + n.y)) / (0.4 + q);
  float heart = uHeart.x * (exp(-q * q / (uHeart.y * uHeart.y)) + uHeart.z * exp(-q / uHeart.w) * (0.25 + 1.5 * near * near + 2.2 * spike));
  float way = uGlow.z * threads * threads * smoothstep(-2.2, 0.2, t) * exp(-max(0.0, t) * 0.4);
  o = vec4(mix(vec3(1.0, 0.98, 0.95), uBirth, smoothstep(0.3, 2.2, q)) * heart * (1.0 + 0.1 * uPulse) + mix(uBirth, uWay, smoothstep(1.0, 6.0, q)) * burst * (1.0 + 0.08 * uPulse) + tone(smoothstep(-1.7, 0.6, t)) * way, 0.0);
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
  const DOT = HEAD + `in vec3 vCol; out vec4 o; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float d = dot(p, p); if (d > 1.0) discard; o = vec4(vCol * exp(-d * 4.5), 1.0); }`;
  const RIDE = LINES + `uniform vec2 uRes; uniform float uPx, uBright, uSpan, uStart; uniform vec4 uClear;
layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aCol;
// With one speed along the lines the wide arcs at the sides of the screen would race. This factor makes all of them equally
// quick half way, so that nothing large moves fast at the edge of sight, which is what makes people dizzy.
float calm(float s) { float h = sin(0.5 * s); return h * h; }
float way(float f) { return mod(aPos.x + uFlow * f * aPos.w * calm(aPos.y) + uSpan, 2.0 * uSpan) - uSpan; }
float shown(vec2 at, float t) { vec2 z = (at - uClear.xy) / uClear.zw; return uBright * mix(0.2, 1.0, smoothstep(0.0, 1.0, length(z))) * ramp(uSpan, uSpan - 0.6, abs(t)) * smoothstep(uStart, uStart * 1.4, length(at - uFrom) / uMouth); }
`;
  const DUST = HEAD + RIDE + `out vec3 vCol;
void main() {
  float t = way(1.0); vec2 at = onLine(t, aPos.y); gl_Position = vec4(2.0 * at / uRes - 1.0, 0.0, 1.0); gl_PointSize = max(2.0, aPos.z * uPx * 4.0);
  vCol = aCol.rgb * tone(smoothstep(-1.9, 0.4, t)) * aCol.a * shown(at, t);
}`;
  // Long trails of light on the same lines: a thin strip each, bright at its head.
  const TRAILV = HEAD + RIDE + `out vec4 vCol; out float vSide;
void main() {
  float k = float(gl_VertexID / 2) / ${TRAIL}.0, side = gl_VertexID % 2 == 0 ? -1.0 : 1.0, head = way(1.3), t = head - aPos.z * (1.0 - k), s = aPos.y;
  vec2 a = onLine(t, s), d = onLine(t + 0.004, s) - a; float l = length(d); a += (l > 1e-6 ? vec2(-d.y, d.x) / l : vec2(0.0)) * side * max(1.1, aCol.a * uPx * (0.35 + 0.65 * k));
  gl_Position = vec4(2.0 * a / uRes - 1.0, 0.0, 1.0); vSide = side;
  vCol = vec4(mix(vec3(1.0), tone(smoothstep(-1.9, 0.4, t)), 0.75) * aCol.rgb, pow(k, 1.8) * (1.0 - smoothstep(0.985, 1.0, k)) * shown(a, head));
}`;
  const TRAILF = HEAD + `in vec4 vCol; in float vSide; out vec4 o; void main() { o = vec4(vCol.rgb * vCol.a * exp(-vSide * vSide * 3.5), 1.0); }`;
  const DOWN = HEAD + `uniform sampler2D t; uniform vec2 px; uniform float cut; in vec2 uv; out vec4 o;
vec3 s(vec2 d) { vec3 c = texture(t, uv + d * px).rgb; return cut > 0.0 ? c * smoothstep(cut * 0.4, cut * 1.6, max(c.r, max(c.g, c.b))) : c; }
void main() { o = vec4(s(vec2(0)) * 0.25 + (s(vec2(1, 1)) + s(vec2(-1, 1)) + s(vec2(1, -1)) + s(vec2(-1, -1))) * 0.125 + (s(vec2(2, 0)) + s(vec2(-2, 0)) + s(vec2(0, 2)) + s(vec2(0, -2))) * 0.0625, 1.0); }`;
  const UP = HEAD + `uniform sampler2D t; uniform vec2 px; uniform float w; in vec2 uv; out vec4 o;
void main() { vec3 c = texture(t, uv).rgb * 4.0; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5707963; c += texture(t, uv + vec2(cos(a), sin(a)) * px).rgb * 2.0; c += texture(t, uv + vec2(cos(a + 0.7853982), sin(a + 0.7853982)) * px * 1.414).rgb; } o = vec4(c / 16.0 * w, 1.0); }`;
  // Film-like tone curve, a calmer strip behind the score on narrow screens, and a little noise against banding.
  const SHOW = HEAD + `uniform sampler2D t, b; uniform float uBloom; uniform vec2 uRes; uniform vec3 uDark, uHead; in vec2 uv; out vec4 o;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec3 c = texture(t, uv).rgb + texture(b, uv).rgb * uBloom * mix(0.12, 1.0, smoothstep(0.72, 1.06, length(uv * uRes - uDark.xy) / uDark.z));
  c = pow(film(max(c, 0.0) * mix(1.0, uHead.z, smoothstep(uHead.x, uHead.y, uv.y * uRes.y))), vec3(1.0 / 2.2));
  vec2 q = gl_FragCoord.xy; o = vec4(c + (h(q) + h(q + 71.7) - 1.0) / 255.0, 1.0);
}`;

  /* ---------- moonlit hills ---------- */
  // Lengths are in heights of the picture, x from its middle, y from its lower edge. On narrow screens everything is drawn
  // smaller (uZoom), so that there is still a landscape to see beside the field.
  const PLACE = `uniform vec2 uRes, uMoon; uniform float uZoom;
const float BASE[6] = float[6](0.400, 0.335, 0.272, 0.190, 0.098, 0.022), SWING[6] = float[6](0.070, 0.062, 0.066, 0.070, 0.064, 0.030), LEFT[6] = float[6](0.020, 0.115, 0.030, 0.215, 0.110, 0.050), RIGHT[6] = float[6](0.045, 0.020, 0.135, 0.060, 0.215, 0.040);
float rise(int i, float X) { return (X < 0.0 ? LEFT[i] : RIGHT[i]) * pow(abs(X) / 0.9, 1.35); }
float moonlit(float x) { float d = (x - uMoon.x) / (0.50 * uZoom); return exp(-d * d); }
vec3 mistColour(float x) { return mix(vec3(0.018, 0.028, 0.074), vec3(0.072, 0.090, 0.152), moonlit(x)); }
`;
  // Random patterns along a line and over a plane.
  const FLAT = `
float h21(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ease(float f) { return f * f * f * (f * (f * 6.0 - 15.0) + 10.0); }
float n1(float x, float s) { float i = floor(x); return mix(h21(vec2(i, s)), h21(vec2(i + 1.0, s)), ease(x - i)); }
float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = vec2(ease(f.x), ease(f.y)); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
`;
  // A map of the far range, across and away: height, its two slopes, and how much moonlight gets there.
  const RANGE = HEAD + FLAT + `uniform float uSpan; in vec2 uv; out vec4 o;
const vec3 LIGHT = vec3(0.8802, 0.4621, 0.1100); // where the moonlight comes from
float bump(float x, float at, float w) { x = (x - at) / w; return exp(-x * x); }
float rock(vec2 p) { float a = 0.5, v = 0.0, w = 1.0; vec2 q = p * 2.6 + vec2(25.62, 5.22); for (int i = 0; i < 8; i++) { float n = 1.0 - abs(2.0 * n2(q) - 1.0); n *= n * w; w = clamp(1.7 * n, 0.0, 1.0); v += a * n; a *= 0.49; q = mat2(1.62, 1.18, -1.18, 1.62) * q + 5.3; } return v; }
float range(vec2 p) { return 0.265 * (0.30 + 0.72 * bump(p.x, -0.48, 0.24) + 0.42 * bump(p.x, 0.30, 0.20) + 0.58 * bump(p.x, 0.86, 0.26) + 0.4 * bump(p.x, -1.05, 0.2)) * rock(p) * smoothstep(-0.1, 0.75, p.y) + 0.045 * p.y; }
void main() {
  vec2 q = vec2((2.0 * uv.x - 1.0) * uSpan, 1.3 * uv.y); float s = range(q), dx = (range(q + vec2(0.0035, 0)) - s) / 0.0035, da = (range(q + vec2(0, 0.0035)) - s) / 0.0035, sun = max(0.0, dot(normalize(vec3(-dx, 1.0, -da)), LIGHT));
  for (int i = 1; i < 9; i++) { float t = 0.012 * float(i); if (range(q + LIGHT.xz * t) > s + LIGHT.y * t + 0.002) { sun *= 0.25; break; } }
  o = vec4(s, dx, da, sun);
}`;
  // Painted once for each size: sky and moon, a far range (a real height field, lit from the side), five wooded ridges with
  // mist between them, firs at the edges and grass in front. Alpha tells how far away a point is: 1 the sky, 0 the grass.
  const LAND = HEAD + NOISE + FLAT + PLACE + `uniform sampler2D tRange; uniform vec2 uJit; uniform float uMoonR, uSpan; out vec4 o;

// The moon with its dark seas and the rays of Tycho, as everybody knows it.
float spot(vec2 p, float x, float y, float w, float h) { p = (p - vec2(x, y)) / vec2(w, h); return exp(-1.1 * dot(p, p)); }
vec3 moon(vec2 q) {
  float r = length(q), z = sqrt(max(0.0, 1.0 - r * r)); vec2 w = q + 0.13 * vec2(fbm(vec3(q * 3.5, 1.0), 5, 0.0) - 0.5, fbm(vec3(q * 3.5, 7.0), 5, 0.0) - 0.5);
  float sea = spot(w, -0.30, 0.50, 0.30, 0.27) + spot(w, 0.25, 0.45, 0.19, 0.18) + spot(w, 0.44, 0.16, 0.24, 0.18) + 0.9 * spot(w, 0.82, 0.29, 0.07, 0.10) + spot(w, 0.70, -0.07, 0.13, 0.18) + 0.9 * spot(w, 0.50, -0.26, 0.09, 0.09)
    + spot(w, -0.68, 0.18, 0.20, 0.38) + spot(w, -0.42, -0.05, 0.22, 0.15) + spot(w, -0.24, -0.32, 0.22, 0.16) + 0.95 * spot(w, -0.58, -0.40, 0.10, 0.11) + 0.75 * spot(w, 0.0, 0.80, 0.50, 0.05) + 0.6 * spot(w, 0.05, 0.22, 0.10, 0.08);
  sea = smoothstep(0.30, 0.72, sea + 0.30 * (fbm(vec3(q * 11.0, 3.0), 5, 0.0) - 0.5));
  vec2 t = q - vec2(-0.12, -0.70); float an = angle(t.y, t.x), ray = pow(n1(an * 5.0 + 20.0, 3.0), 4.0) * exp(-length(t) * 1.5), bright = exp(-dot(t, t) * 260.0) + 0.6 * exp(-dot(q - vec2(-0.32, 0.15), q - vec2(-0.32, 0.15)) * 420.0) + 0.5 * exp(-dot(q - vec2(-0.66, 0.39), q - vec2(-0.66, 0.39)) * 600.0);
  float light = mix(0.92, 0.36, sea) * (0.86 + 0.28 * fbm(vec3(q * 9.0, 4.0), 5, 0.0)) + 0.30 * ray + 0.45 * bright;
  return vec3(1.0, 0.955, 0.86) * light * (0.55 + 0.45 * pow(z, 0.45));
}
vec3 heaven(vec2 p) {
  float y = clamp((p.y - 0.42) / 0.58, 0.0, 1.0); vec2 m = p - uMoon; float d = length(m) / sqrt(uZoom), away = smoothstep(0.08, 0.75, d);
  vec3 c = mix(vec3(0.034, 0.052, 0.125), vec3(0.0095, 0.0165, 0.052), smoothstep(0.0, 0.5, y)); c = mix(c, vec3(0.0035, 0.0058, 0.021), smoothstep(0.35, 1.0, y));
  // A faint Milky Way over the dark half of the sky.
  float e = 0.5 * uRes.x / uRes.y; vec2 D = vec2(0.50, 0.866), q = p - vec2(-0.62 * e / 0.889, 0.60); float a = dot(q, D), b = dot(q, vec2(-D.y, D.x)), f = fbm(vec3(a * 5.0, b * 8.0, 2.0), 6, 0.0), g = fbm(vec3(a * 7.0 + 30.0, b * 17.0, 5.0), 6, 0.0);
  float band = exp(-b * b / 0.016) * (0.25 + 1.5 * f * f), lane = smoothstep(0.42, 0.66, g) * exp(-b * b / 0.0035);
  float grain = h21(floor(p * uRes.y * 0.75)); c += (vec3(0.024, 0.031, 0.058) + vec3(0.044, 0.031, 0.025) * exp(-b * b / 0.004)) * (0.80 + 2.2 * pow(grain, 14.0)) * band * (1.0 - 0.8 * lane) * (0.25 + 0.75 * away) * smoothstep(0.30, 0.62, p.y);
  // Thin high cloud, seen only where the moon lights it, and the light round the moon itself.
  float veil = smoothstep(0.46, 0.80, fbm(vec3(p.x * 2.1 + 0.35 * p.y, p.y * 7.5, 9.0), 6, 0.0));
  c += vec3(0.42, 0.50, 0.70) * (0.060 * exp(-d * 5.5) + 0.018 * exp(-d * 1.9)) + vec3(1.0, 0.90, 0.72) * 0.16 * exp(-d * 24.0) + vec3(0.62, 0.68, 0.82) * veil * (0.10 * exp(-d * 7.0) + 0.010 * exp(-d * 2.0));
  float r = length(m) / uMoonR; if (r < 1.0) c = moon(mat2(0.97, -0.26, 0.26, 0.97) * m / uMoonR) * (1.0 - 0.10 * veil); return c;
}
vec4 range(vec2 p) { return textureLod(tRange, vec2(0.5 + 0.5 * p.x / uSpan, p.y / 1.3), 0.0); } // the far range: height, its two slopes, sunlight

float crest(int i, float x) {
  float f = float(i), X = x / uZoom, roll = 0.62 * n1(X * (2.3 + 0.35 * f) + 11.3 * f, f) + 0.27 * n1(X * (5.2 + f) + 3.1 * f, f + 20.0) + 0.11 * n1(X * (12.0 + 2.0 * f), f + 40.0);
  return BASE[i] + uZoom * (SWING[i] * (roll - 0.5) + rise(i, X));
}
// Half the width of a small fir at the height v (0 foot, 1 tip), in heights of the tree.
float fir(float v, float seed) { float t = v * 8.0 + 3.0 * seed, k = fract(t); return v < 0.04 ? 0.02 : 0.23 * pow(1.0 - v, 0.9) * (0.58 + 0.42 * (1.0 - k)) * (0.8 + 0.4 * h21(vec2(floor(t), seed * 91.0))); }
// A tall fir close by: a full body whose outline is made of drooping branches. q: across and up, in heights of the tree.
// Gives how far out the point lies, 0 the trunk, 1 the tips of the needles, or 9 outside.
float tall(vec2 q, float seed) {
  float x = abs(q.x), y = q.y, wide = 0.0; if (y > 1.0 || y < -0.3) return 9.0; float side = q.x < 0.0 ? 1.0 : 2.0; if (y < 0.06) return x < 0.013 ? 0.0 : 9.0;
  const float N = 34.0; float j0 = floor(y * N);
  for (int k = 0; k < 6; k++) {
    float j = j0 + float(k), root = (j + 0.8 * h21(vec2(j, seed + side))) / N, up = 1.0 - root; if (up <= 0.0) break;
    float len = (0.010 + 0.215 * pow(up, 0.82)) * (0.55 + 0.6 * h21(vec2(j, seed * 3.0 + 7.0 * side))), sag = 0.018 + 0.62 * len * (0.8 + 0.5 * h21(vec2(j, seed + 50.0 + side))), d = root - y; if (d < 0.0) continue;
    float out1 = d < sag ? len * pow(d / sag, 0.72) : len * (1.0 - (d - sag) / (0.010 + 0.10 * len)); wide = max(wide, out1);
  }
  wide = max(wide, 0.11 * pow(1.0 - y, 0.95)); wide = max(wide * (0.90 + 0.14 * n1(y * 150.0, seed + side) + 0.08 * n1(y * 410.0, seed + side + 9.0)), 0.004 * (1.0 - y)); return x < wide ? x / max(wide, 1e-4) : 9.0;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x + uJit.x - 0.5 * uRes.x, gl_FragCoord.y + uJit.y) / uRes.y; float z = uZoom, e = 0.5 * uRes.x / uRes.y, X = p.x / z, lit = moonlit(p.x); vec3 mist = mistColour(p.x), c; float far = -1.0;
  const vec3 DARK = vec3(0.0030, 0.0046, 0.0115), RIM = vec3(0.50, 0.57, 0.72);
  // Grass in front.
  if (p.y < BASE[5] + 0.16 * z) for (int r = 0; r < 3 && far < 0.0; r++) {
    float fr = float(r), w = 0.0052 * z, c0 = floor(p.x / w + 0.33 * fr); if (p.y < crest(5, p.x) - 0.006 * fr * z) { far = 0.0; c = DARK * 0.45; break; }
    for (int k = -3; k <= 3; k++) { float id = c0 + float(k); vec2 rn = vec2(h21(vec2(id, 301.0 + fr)), h21(vec2(id, 331.0 + fr))); float x0 = (id + 0.5 + 0.8 * (rn.x - 0.5) - 0.33 * fr) * w, hb = z * (0.016 + 0.058 * rn.y * rn.y * rn.y + 0.010 * fr), v = (p.y - crest(5, x0) + 0.006 * fr * z) / hb; if (v < -0.4 || v > 1.0) continue; float cx = x0 + (rn.x - 0.5) * 0.9 * v * v * hb, hw = 0.00125 * z * (1.0 - v * v) + 0.00018; if (abs(p.x - cx) < hw) { far = 0.0; c = DARK * 0.5 + RIM * 0.010 * lit * max(0.0, v) * step(cx, p.x); break; } }
  }
  // Tall firs at both edges.
  if (far < 0.0) for (int k = 0; k < 6; k++) {
    float f = float(k), left = k < 3 ? -1.0 : 1.0, at = k == 0 ? 0.045 : k == 1 ? 0.150 : k == 2 ? 0.212 : k == 3 ? 0.035 : k == 4 ? 0.118 : 0.190, size = (k == 0 ? 0.56 : k == 1 ? 0.37 : k == 2 ? 0.25 : k == 3 ? 0.44 : k == 4 ? 0.30 : 0.20) * z; vec2 foot = vec2(left * (e - at * z), BASE[5] + 0.02 * z);
    if (abs(p.x - foot.x) > 0.30 * size) continue; float body = tall((p - foot) / size, 5.0 + 3.0 * f); if (body < 2.0) { far = 0.08; c = DARK * (0.45 + 0.35 * body) + RIM * 0.011 * (0.3 + lit) * smoothstep(0.55, 1.0, body) * step(foot.x, p.x); break; }
  }
  // The wooded ridges, nearest first. On each stand rows of firs, the lowest in front; every tree is darkest at its tip and
  // fades into the mist at its foot, so the rows stand out from each other.
  if (far < 0.0) for (int i = 4; i >= 0 && far < 0.0; i--) {
    float f = float(i), T = z * (i == 0 ? 0.0085 : i == 1 ? 0.0135 : i == 2 ? 0.021 : i == 3 ? 0.036 : 0.062), w = 0.30 * T, gap = 0.50 * T, top = crest(i, p.x), lean = (crest(i, p.x + 0.3 * T) - top) / (0.3 * T), row = -3.0, edge = 0.0, tip = 0.0; if (p.y > top + 1.5 * T) continue;
    for (int r = 7; r >= -2 && row < -2.5; r--) {
      float fr = float(r), c0 = floor(p.x / w + 0.37 * fr), down = r < 0 ? -0.10 * T * fr : gap * fr; if (p.y > top - down + 1.5 * T) continue;
      for (int k = -1; k <= 1; k++) { float id = c0 + float(k), s1 = h21(vec2(id, 10.0 * f + fr)), s2 = h21(vec2(id, 10.0 * f + fr + 70.0)), x0 = (id + 0.5 + 0.9 * (s1 - 0.5) - 0.37 * fr) * w, ht = T * (0.50 + 0.80 * s2 * s2 + 0.2 * s1), v = (p.y - top - lean * (x0 - p.x) + down + 0.5 * gap * s1 + 0.2 * T) / ht; if (v > 1.0 || v < 0.0) continue; float hw = fir(v, s1) * ht; if (abs(p.x - x0) < hw) { row = fr; edge = (p.x - x0) / hw; tip = v; break; } }
      if (row < -2.5 && p.y < top - down - (r > 0 ? 0.45 : 0.06) * T) { row = fr; tip = 0.35; }
    }
    if (row < -2.5) continue;
    float haze = i == 0 ? 0.66 : i == 1 ? 0.46 : i == 2 ? 0.28 : i == 3 ? 0.14 : 0.05, deep = i == 0 ? 0.92 : i == 1 ? 0.90 : i == 2 ? 0.84 : i == 3 ? 0.70 : 0.38, low = deep * (1.0 - exp(-max(0.0, top - p.y) / (z * (0.034 + 0.013 * f)))), am = haze + (1.0 - haze) * low; am += (1.0 - am) * 0.50 * deep * pow(1.0 - max(tip, 0.12), 2.2);
    c = mix(DARK * (0.8 + 0.4 * h21(vec2(floor(p.x / w), row + 33.0 * f))) + RIM * 0.030 * (0.2 + lit) * smoothstep(0.2, 1.0, edge) * tip, mist, am); far = 0.75 - 0.15 * f;
  }
  // The far range: the first place, going away from the eye, where the land is higher than the line of sight.
  if (far < 0.0 && p.y < 0.70) {
    float y = (p.y - 0.385) / z, at = -1.0, dz = 1.3 / 224.0; for (int i = 0; i < 224; i++) { float d = (float(i) + 0.5) * dz; if (range(vec2(X, d)).x > y) { at = d; break; } }
    if (at >= 0.0) {
      float lo = at - dz, hi = at; for (int i = 0; i < 6; i++) { float m = 0.5 * (lo + hi); if (range(vec2(X, m)).x > y) hi = m; else lo = m; }
      vec4 r = range(vec2(X, hi)); float up = 1.0 / sqrt(1.0 + r.y * r.y + r.z * r.z), snow = smoothstep(0.50, 0.72, up + 0.25 * (n2(vec2(X, hi) * 60.0) - 0.5)) * smoothstep(0.03, 0.10, y);
      c = mix(vec3(0.20, 0.21, 0.24), vec3(0.85, 0.88, 0.95), snow) * (vec3(0.50, 0.58, 0.78) * 0.17 * r.w + vec3(0.030, 0.044, 0.090) * (0.5 + 0.5 * up));
      c = mix(c, mist * 0.95, clamp(0.34 + 0.18 * hi + 0.62 * ramp(0.085, 0.0, y), 0.0, 0.97)); far = 0.9;
    }
  }
  if (far < 0.0) { c = heaven(p); far = 1.0; c = mix(c, mist, 0.85 * ramp(0.50, 0.40, p.y)); }
  o = vec4(c, far);
}`;
  // Each picture: wisps of mist drift between the ridges, slower the further away they are.
  const AIR = HEAD + PLACE + `uniform sampler2D tLand, tRay; uniform float uTime, uShare; out vec4 o; // uShare: 1 over the samples painted so far
const float SHEET[4] = float[4](0.405, 0.325, 0.245, 0.145), BEHIND[4] = float[4](0.78, 0.63, 0.48, 0.33), DRIFT[4] = float[4](0.0035, 0.0050, 0.0070, 0.0095);
void main() {
  vec4 land = texelFetch(tLand, ivec2(gl_FragCoord.xy), 0) * uShare; vec2 p = vec2(gl_FragCoord.x - 0.5 * uRes.x, gl_FragCoord.y) / uRes.y; float X = p.x / uZoom; vec3 c = land.rgb, mist = mistColour(p.x) * 1.25;
  for (int j = 0; j < 4; j++) {
    float f = float(j), y = (p.y - SHEET[j]) / uZoom - 0.7 * rise(j, X), x = X - uTime * DRIFT[j] * (j == 1 ? -1.0 : 1.0); if (abs(y) > 0.11) continue;
    float n = 0.62 * textureLod(tRay, vec2(x * 0.11 + 0.23 * f, y * 0.45 + 0.31 * f), 0.0).r + 0.38 * textureLod(tRay, vec2(x * 0.27 + 0.41 * f, y * 1.1 + 0.17 * f), 0.0).g;
    c = mix(c, mist, smoothstep(BEHIND[j] - 0.06, BEHIND[j] + 0.06, land.a) * exp(-y * y / 0.0022) * smoothstep(0.40, 0.70, n) * (0.62 - 0.07 * f));
  }
  o = vec4(c, 1.0);
}`;
  // Stars, where the sky is free; they twinkle slowly. (x, y, size, rhythm)
  const SPARKV = HEAD + PLACE + `uniform sampler2D tLand; uniform float uPx, uTime, uShare; layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aCol; out vec3 vCol;
void main() {
  vec2 at = vec2(aPos.x * 0.5 * uRes.x + 0.5 * uRes.x, aPos.y * uRes.y); ivec2 i = ivec2(at); gl_PointSize = 1.0; gl_Position = vec4(9.0, 9.0, 0.0, 1.0); vCol = vec3(0.0); if (i.x < 0 || i.y < 0 || i.x >= int(uRes.x) || i.y >= int(uRes.y) || texelFetch(tLand, i, 0).a * uShare < 0.985) return;
  float d = length(at / uRes.y - vec2(0.5 * uRes.x / uRes.y, 0.0) - uMoon) / sqrt(uZoom); gl_Position = vec4(2.0 * at / uRes - 1.0, 0.0, 1.0); gl_PointSize = max(2.0, aPos.z * uPx * 3.2);
  vCol = aCol.rgb * aCol.a * (1.0 + 0.4 * sin(uTime * (0.35 + 0.9 * aPos.w) + 40.0 * aPos.w)) * smoothstep(0.05, 0.42, d) * smoothstep(0.42, 0.62, aPos.y);
}`;
  // Fireflies: they wander about a place of their own and glow up and fade. (x, y, size, rhythm)
  const FLYV = HEAD + PLACE + `uniform float uPx, uTime, uPulse; layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aCol; out vec4 vCol;
void main() {
  float r = aPos.w, t = uTime * (0.10 + 0.12 * fract(r * 7.0)) + 60.0 * r; vec2 go = vec2(sin(t) + 0.5 * sin(2.3 * t + 9.0 * r), 0.7 * cos(1.2 * t + 3.0 * r) + 0.3 * sin(2.9 * t)) * 0.026 * uZoom * (0.6 + 0.5 * aPos.z), at = vec2(aPos.x * 0.5 * uRes.x / uRes.y, aPos.y) + go;
  float glow = sq(0.5 + 0.5 * sin(uTime * (0.45 + 0.5 * fract(r * 13.0)) + 90.0 * r)); gl_Position = vec4(2.0 * (at * uRes.y + vec2(0.5 * uRes.x, 0.0)) / uRes - 1.0, 0.0, 1.0);
  gl_PointSize = max(6.0, aPos.z * uPx * 18.0); vCol = vec4(aCol.rgb, aCol.a * (0.08 + 0.92 * glow) * (0.85 + 0.35 * uPulse));
}`;
  const FLYF = HEAD + `in vec4 vCol; out vec4 o; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float d = dot(p, p); if (d > 1.0) discard; o = vec4(vCol.rgb * vCol.a * (1.7 * exp(-d * 70.0) + 0.17 * exp(-d * 8.0) * (1.0 - d)), 1.0); }`;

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
  // Stars over the hills: many faint ones, a few bright ones, more along the Milky Way. (x from -1 to 1, y, size, rhythm)
  const sparks = (seed, n) => { const R = rng(seed); return points(n, () => { let x, y; for (;;) { x = 2 * R() - 1; y = 0.42 + 0.6 * R(); const b = -0.866 * (0.889 * x + 0.62) + 0.5 * (y - 0.6); if (R() < 0.45 + 0.55 * Math.exp(-b * b / 0.016)) break; } const m = R() ** 22, warm = R(); return [[x, y, 0.75 + 1.3 * m, R()], [...(warm < 0.25 ? [1, 0.84, 0.66] : warm < 0.7 ? [1, 0.97, 0.93] : [0.76, 0.86, 1]), 0.05 + 0.30 * R() ** 2 + 1.6 * m]]; }); };
  // Fireflies, most of them low; a few are closer to the eye.
  const fireflies = (seed, n) => { const R = rng(seed); return points(n, () => { const g = R(), near = R() ** 3; return [[2 * R() - 1, 0.03 + 0.38 * R() ** 1.4, 0.65 + 0.95 * near, R()], [1, 0.74 + 0.12 * g, 0.30 + 0.16 * g, 0.9 + 1.1 * near]]; }); };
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
  function create(canvas) {
    // Asked strictly first: a browser that draws without a graphics card says no, and then the space had better stand still.
    const wish = { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" }, fast = canvas.getContext("webgl2", { ...wish, failIfMajorPerformanceCaveat: true }), gl = fast || canvas.getContext("webgl2", wish), soft = !fast;
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    // Building a program takes some computers seconds. It is begun without asking how it went, so that the browser can work
    // on it beside the game, and finished when it is first used.
    const later = gl.getExtension("KHR_parallel_shader_compile"), begun = {};
    const begin = (k) => (begun[k] ||= (() => { const p = gl.createProgram(), parts = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type, i) => { const s = gl.createShader(type); gl.shaderSource(s, SOURCES[k][i]); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); return { p, parts }; })());
    const finish = ({ p, parts }) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("program: " + parts.map((s) => gl.getShaderInfoLog(s)).join(" ") + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
    const set = (pr, vals) => { for (const k in vals) { const e = pr.u[k]; if (!e) continue; const [l, t] = e, v = vals[k]; if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else gl.uniform1i(l, v); } };
    const texture = (w, h, inner, format, type, data, filter, wrapS, wrapT) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrapS], [gl.TEXTURE_WRAP_T, wrapT]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
    const table = (w, h, data) => texture(w, h, gl.R32F, gl.RED, gl.FLOAT, data, gl.NEAREST, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    const target = (w, h, inner = gl.RGBA16F, type = gl.HALF_FLOAT, wrap = gl.CLAMP_TO_EDGE) => { const t = texture(w, h, inner, gl.RGBA, type, null, gl.LINEAR, gl.REPEAT === wrap ? wrap : gl.CLAMP_TO_EDGE, wrap), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const drop = (x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); };
    const probe = target(4, 4), usable = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; drop(probe); if (!usable) return null;
    const P = {}, SOURCES = { paint: [QUAD, PAINT], sky: [QUAD, SKY], hole: [QUAD, HOLE], stream: [QUAD, STREAM], star: [STARV, DOT], dust: [DUST, DOT], trail: [TRAILV, TRAILF], range: [QUAD, RANGE], land: [QUAD, LAND], air: [QUAD, AIR], spark: [SPARKV, DOT], fly: [FLYV, FLYF], down: [QUAD, DOWN], up: [QUAD, UP], show: [QUAD, SHOW] };
    const lazy = (k) => Object.defineProperty(P, k, { configurable: true, get() { const pr = finish(begin(k)); Object.defineProperty(P, k, { value: pr }); return pr; } });
    for (const k in SOURCES) lazy(k);
    const define = (k, vs, fs) => { if (!SOURCES[k]) { SOURCES[k] = [vs, fs]; lazy(k); } };
    // Begins everything a background needs and tells whether all of it is there.
    const able = (d) => { const all = ["paint", "down", "up", "show", ...(d.place ? own(d).needs(d) : d.land ? ["range", "land", "air", "spark", "fly"] : ["sky", "hole", "stream", "star", "dust", "trail"])]; all.forEach(begin); return !later || all.every((k) => gl.getProgramParameter(begun[k].p, later.COMPLETION_STATUS_KHR)); };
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
    const tables = new Map(), made = new Map(); let S = null, land = null, job = null;
    // The songs' own places live in a file of their own (places.js), which is fetched only when one is shown.
    let places = null; const own = (d) => (places ||= d.engine({ gl, P, define, set, target, drop, into, full, bind, cloud, pattern, empty }));
    const frameOf = (tilt, roll = 0) => { const e = (tilt * Math.PI) / 180, r = (roll * Math.PI) / 180, X = [1, 0, 0], Y = [0, Math.cos(e), -Math.sin(e)], m = (x, y) => X.map((v, i) => v * x + Y[i] * y); return { uC: [0, Math.sin(e), Math.cos(e)], uR: m(Math.cos(r), Math.sin(r)), uUp: m(-Math.sin(r), Math.cos(r)) }; };

    // The points of a look are made once, as many as the quality asks for; this can be done ahead of time.
    function ready(d, share = 1) {
      if (d.land || d.place) return;
      const n = Math.round(d.dust.count * share), old = made.get(d.id); if (old && old[0].n >= n) return; if (old) old[0].free();
      made.set(d.id, [cloud(dust(d.dust.seed, n, d.dust.fingers, d.dust.share, d.dust.span)), old ? old[1] : cloud(trails(d.trails.seed, d.trails.count, d.trails.wide, d.dust.span), true)]);
    }
    // Everything that depends on the design and the size of the picture. d is in CSS pixels, k device pixels per CSS pixel.
    function setup(d, W, H, k, detail = {}) {
      if (S) { [S.hdr, ...S.steps, ...S.pics].forEach(drop); if (S.sky) drop(S.sky); gl.deleteTexture(S.black); }
      const w = Math.max(16, Math.round(W * k)), h = Math.max(16, Math.round(H * k)); if (!detail.keep) { canvas.width = w; canvas.height = h; } job = null;
      const steps = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); steps.push(target(a, b)); }
      S = { d, w, h, k, hdr: target(w, h), sky: d.land || d.place ? null : target(w, h), steps, pics: detail.keep ? [0, 1].map(() => target(w, h, gl.RGBA8, gl.UNSIGNED_BYTE)) : [], at: 0, count: 0, mix: 1, samples: detail.samples || 2, black: texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4), gl.NEAREST, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE), head: d.head ? [h - d.head[0] * k, h - d.head[1] * k, d.head[2]] : [0, 1, 1] };
      if (d.place) { S.dark = [-1e5, -1e5, 1]; own(d).lay(S, d, detail); } else if (d.land) layHills(d, detail); else layHoles(d, detail);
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
      const [grains, lights] = made.get(d.id), clouds = [{ pr: P.dust, vao: grains.vao, n: Math.round(d.dust.count * share), bright: d.dust.bright / Math.sqrt(share) }, { pr: P.trail, vao: lights.vao, n: Math.round(lights.n * Math.sqrt(share)), bright: d.trails.bright }];
      const reach = d.white.disc[2] > 0 || d.white.core[3] > 0 ? { x: mouth * Math.max(1.3, (d.white.disc[2] > 0 ? d.white.disc[1] : 0) / 2.4), y: mouth * (d.white.disc[2] > 0 ? 3.4 : 1.3) } : null;
      Object.assign(S, { t, view, size, from, mouth, clouds, reach, dark: [hole[0], hole[1], size],
        lines: { uFrom: from, uTo: hole, uMouth: mouth, uBirth: f.birth, uWay: f.way, uFall: f.fall },
        disc: { uDisc: d.disc, uStreak: [d.contrast, d.spin, d.thick], uInflow: [1, d.pitch, 0.5], uHot: d.hot, uMid: d.mid, uCool: d.cool, uBeam: d.beam, uCore: [0, 0, 0, 0] },
        white: { uHole: from, uK: Math.tan(L.ac) / mouth, uAc: L.ac, ...frameOf(d.white.tilt), uDisc: d.white.disc, uStreak: [d.white.contrast, d.white.spin, d.white.thick], uInflow: [-1, d.white.pitch, 0.45], uHot: d.white.hot, uMid: d.white.mid, uCool: d.white.cool, uBeam: d.white.beam, uCore: d.white.core },
        clear: [d.clear[0] * k, h - d.clear[1] * k, d.clear[2] * k, d.clear[3] * k] });
    }
    // The landscape of the hills is painted once for each size, one sample a pixel at a time: the first two at once, the
    // others along with the next pictures (refine), so that no picture has to wait long. How long one takes is measured the
    // first time, and a slow computer paints fewer. The landscape is kept when the background changes.
    let pace = 0;
    function layHills(d, detail) {
      pattern(2); const { w, h, k } = S, view = { uRes: [w, h], uMoon: [(d.moon[0] * k - 0.5 * w) / h, 1 - (d.moon[1] * k) / h], uZoom: d.zoom }, key = [w, h, ...view.uMoon, d.zoom].join(); Object.assign(S, { view, moon: (d.moon[2] * k) / h, dark: [-1e5, -1e5, 1] });
      if (!land || land.key !== key) {
        if (land) { drop(land); drop(land.range); land.stars.free(); land.flies.free(); } const span = (0.5 * w) / h / d.zoom + 0.02, range = target(2048, 768); gl.disable(gl.BLEND); into(range); gl.useProgram(P.range.p); set(P.range, { uSpan: span }); full();
        land = Object.assign(target(w, h), { key, n: 0, want: 2, span, range, stars: cloud(sparks(...d.stars)), flies: cloud(fireflies(...d.flies)) }); into(land); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        const px = new Float32Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px), size = (w * h) / 1e6; refine(); if (!pace) wait(); const t = performance.now(); refine(); if (!pace) { wait(); pace = Math.max(0.1, performance.now() - t) / size; }
        land.most = Math.max(4, Math.round(250 / (pace * size)));
      }
      land.want = Math.min(detail.paint || 8, land.most);
    }
    // Adds one sample to the landscape if it still lacks some, and tells whether it did.
    function refine() {
      if (S && S.d.place) return places.refine(S);
      if (!S || !S.d.land || land.n >= land.want) return false;
      into(land); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.land.p); set(P.land, { ...S.view, tRange: bind(0, land.range.t), uSpan: land.span, uMoonR: S.moon, uJit: [((0.5 + land.n * 0.754877666) % 1) - 0.5, ((0.5 + land.n * 0.569840291) % 1) - 0.5] }); full(); land.n++; return true;
    }
    const JIT = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125]], add = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); };
    // One picture as a list of steps, to be taken in this order. A quick device takes all of them at once, a slow one spreads
    // them over several screen pictures, so that none of these has to wait. parts: into how many the heavy steps are cut.
    function steps(time, pulse, samples, out, parts) {
      const { w, h, d } = S, list = [() => { into(S.hdr); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }];
      // Draws only one of several strips of the picture.
      const strip = (i, n, draw) => () => { into(S.hdr); if (n > 1) { const a = Math.floor((h * i) / n); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, a, w, Math.floor((h * (i + 1)) / n) - a); } draw(); gl.disable(gl.SCISSOR_TEST); };
      if (d.place) places.steps(S, list, strip, time, parts); else if (d.land) hills(list, strip, time, pulse, parts); else holes(list, strip, time, pulse, samples, parts);
      const chain = [S.hdr, ...S.steps];
      // Glow: shrink step by step, then add the steps back from the widest to the finest.
      list.push(() => { gl.disable(gl.BLEND); gl.useProgram(P.down.p); for (let i = 1; i < chain.length; i++) { const s = chain[i - 1]; into(chain[i]); set(P.down, { t: bind(0, s.t), px: [1 / s.w, 1 / s.h], cut: i === 1 ? 0.5 : 0 }); full(); } });
      list.push(() => {
        add(); gl.useProgram(P.up.p); for (let i = chain.length - 1; i > 1; i--) { const s = chain[i]; into(chain[i - 1]); set(P.up, { t: bind(0, s.t), px: [1 / s.w, 1 / s.h], w: 0.9 }); full(); }
      });
      list.push(() => {
        gl.disable(gl.BLEND); into(out); gl.useProgram(P.show.p); set(P.show, { t: bind(0, S.hdr.t), b: bind(1, chain[1].t), uBloom: 0.085, uRes: [w, h], uDark: S.dark, uHead: S.head }); full();
      });
      return list;
    }
    function hills(list, strip, time, pulse, parts) {
      const own = () => ({ ...S.view, tLand: bind(0, land.t), tRay: bind(4, painted[2]), uShare: 1 / land.n, uTime: time, uPulse: pulse, uPx: S.d.grain * S.k });
      for (let i = 0; i < parts; i++) list.push(strip(i, parts, () => { gl.disable(gl.BLEND); gl.useProgram(P.air.p); set(P.air, own()); full(); }));
      list.push(strip(0, 1, () => { add(); for (const [pr, c] of [[P.spark, land.stars], [P.fly, land.flies]]) { gl.useProgram(pr.p); set(pr, own()); gl.bindVertexArray(c.vao); gl.drawArrays(gl.POINTS, 0, c.n); } }));
    }
    function holes(list, strip, time, pulse, samples, parts) {
      const d = S.d, res = [S.w, S.h], jit = (i) => (samples === 1 ? [0, 0] : samples <= 4 ? JIT[samples === 2 ? i * 2 : i] : [((i * 0.754877666) % 1) - 0.5, ((i * 0.569840291) % 1) - 0.5]);
      const pics = () => { bind(3, painted[1]); return { tU: bind(0, S.t.U), tGas: bind(1, painted[0]), tRay: bind(4, painted[2]) }; };
      for (let i = 0; i < parts; i++) list.push(strip(i, parts, () => { add(); gl.useProgram(P.hole.p); set(P.hole, { ...S.view, ...S.disc, ...pics(), tSky: bind(2, S.sky.t), uRes: res, uGain: 1 / samples, uTime: time }); for (let j = 0; j < samples; j++) { set(P.hole, { uJit: jit(j) }); full(); } }));
      // What lies behind the black hole's gas is dimmed by it: the picture's alpha holds how much light gets through.
      const behind = () => { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); };
      for (let i = 0, n = Math.ceil(parts / 2); i < n; i++) list.push(strip(i, n, () => { behind(); pics(); gl.useProgram(P.stream.p); set(P.stream, { ...S.lines, tThread: 3, tRay: 4, uFlow: time * THREADS, uPulse: pulse, uGlow: d.flow.glow, uHeart: d.flow.heart }); full(); }));
      if (S.reach) list.push(strip(0, 1, () => {
        behind(); gl.useProgram(P.hole.p); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor(S.from[0] - S.reach.x)), Math.max(0, Math.floor(S.from[1] - S.reach.y)), Math.ceil(2 * S.reach.x), Math.ceil(2 * S.reach.y));
        set(P.hole, { ...S.white, ...pics(), tSky: bind(2, S.black), uRes: res, uTime: time, uGain: 1 / samples, uCore: [...S.white.uCore.slice(0, 3), S.white.uCore[3] * (1 + 0.1 * pulse)] });
        for (let i = 0; i < samples; i++) { set(P.hole, { uJit: jit(i) }); full(); }
      }));
      const [grains, lights] = S.clouds, own = (c) => { behind(); gl.useProgram(c.pr.p); set(c.pr, { ...S.lines, uFlow: time * DUST_SPEED, uRes: res, uPx: d.grain * S.k, uBright: c.bright, uSpan: d.dust.span, uStart: d.flow.start, uClear: S.clear }); gl.bindVertexArray(c.vao); };
      for (let i = 0; i < parts; i++) list.push(strip(0, 1, () => { const a = Math.floor((grains.n * i) / parts); own(grains); gl.drawArrays(gl.POINTS, a, Math.floor((grains.n * (i + 1)) / parts) - a); }));
      list.push(strip(0, 1, () => { own(lights); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * TRAIL + 2, lights.n); }));
    }
    // One whole picture on the canvas itself. time in seconds; pulse 0 to 1 (the white hole glows a little more).
    function frame(time, pulse = 0, samples = S.samples) { for (const step of steps(time, pulse, samples, S.pics[S.at] || null, 1)) step(); }
    // Goes on with the next picture by some steps and says yes when it is finished. Two pictures are kept: the one before and
    // the newest. mix tells how far the one has melted into the other, which hides that new ones come only now and then.
    function work(time, most, parts) {
      if (!job) { const to = S.count ? 1 - S.at : S.at; job = { to, list: steps(time, 0, S.samples, S.pics[to], parts), i: 0 }; }
      for (let k = 0; k < most && job.i < job.list.length; k++) job.list[job.i++]();
      if (job.i < job.list.length) { S.mix = job.i / (job.list.length - 1); return false; }
      S.at = job.to; S.count++; S.mix = most >= job.list.length ? 1 : 0; job = null; return true;
    }
    const melt = (mix) => { if (!job) S.mix = Math.min(1, mix); };
    const pictures = () => ({ a: S.pics[S.count > 1 ? 1 - S.at : S.at].t, b: S.pics[S.at].t, mix: S.count > 1 ? S.mix : 1 });
    return { able, setup, frame, work, melt, pictures, refine, ready, gl, soft, get state() { return S; }, get samples() { return land ? land.n : 0; } };
  }

  /* ---------- the looks ---------- */
  // Where the two holes sit, in CSS pixels; both grow with the screen. F: the playing field's far and near end, from the
  // game's own geometry. On wide screens the black hole is wider than the field's near end, so that the rings lie inside its
  // dark disc and everything played falls into it; only when the field is so wide (Six Strings) that the glow would reach
  // the white hole it stays smaller. On an upright phone there is no room for that: there the whole hole stands below the
  // rings. The white hole stands behind the field's far end and above it, so that new notes are seen against the dark field.
  function places(W, H, F) {
    const wide = W > H, size = Math.min(Math.max(F.farHalf * 0.98, H * 0.083), H * 0.115), top = F.farY - size * (wide ? 0.62 : 0.5), room = H - F.nearY;
    const hole = wide ? { at: [W / 2, H > 560 ? H * 0.922 : F.nearY + 68] } : { at: [W / 2, F.nearY + room * 0.56], size: Math.min(room * 0.31, W * 0.19) }; if (wide) hole.size = Math.min(Math.max(F.nearHalf * 1.2, H * 0.245), (hole.at[1] - top) * 0.44);
    return { wide, hole, mouth: { at: [W / 2, top], size } };
  }
  // The hills: the moon stands where it always stood in this game, on small screens just below the score.
  function hillsScene(W, H) {
    const wide = W / H, zoom = Math.min(1, Math.max(0.5, 0.34 + 0.42 * wide)), r = H * 0.036 * Math.max(0.72, zoom);
    return { id: "hills", land: true, zoom, grain: Math.max(0.8, H / 1300), moon: [W * 0.8, Math.max(H * 0.16, (wide < 1 ? 128 : 78) + r), r], stars: [11, Math.round((500 + 1500 * Math.min(1.8, wide)) * Math.min(1.2, Math.max(0.35, H / 1080)))], flies: [23, Math.round(22 + 26 * Math.min(1.8, wide))], head: null };
  }
  const GOLD = { hot: [1.0, 0.84, 0.6], mid: [1.0, 0.62, 0.3], cool: [0.5, 0.23, 0.09] };
  const plain = { tilt: 8, spin: 1, disc: [2.6, 6.5, 0, 0], contrast: 0.85, pitch: 0.2, thick: 0.35, hot: [0.9, 0.96, 1.0], mid: [0.62, 0.78, 1.0], cool: [0.3, 0.36, 0.75], beam: 0.2, core: [0, 0, 0, 0] };
  function scene(id, W, H, F) {
    if (id === "hills") return hillsScene(W, H);
    const { wide, hole, mouth } = places(W, H, F), look = LOOKS[id], all = { id, at: hole.at, size: hole.size, distance: 45, tilt: 5.5, spin: -1, thick: 0.95, beam: 0.4, grain: 0.8, disc: [2.6, 10.5, 0.42, 0.95], contrast: 0.9, pitch: 0.17, ...GOLD,
      skyA: [0.004, 0.005, 0.011], skyB: [0.05, 0.042, 0.038], skyN: [0.42, -0.9, 0.09], skyGain: 0.35, stars: [5, 26000, 0.66], clear: [W / 2, H * 0.6, W * 0.2, H * 0.5], head: wide ? null : [F.farY - 62, F.farY - 128, 0.30] };
    const d = look.make(wide, all); return { ...all, ...d, white: { ...plain, ...mouth, ...(d.white || {}) } };
  }
  const LOOKS = {
    // The game's first look, drawn anew: night, hills, mist and fireflies under the moon.
    hills: { name: "Moonlit hills" },
    // Light bursts out at the far end and bends round to the golden black hole of the film.
    bigbang: { name: "Big bang", make: (wide) => ({
      flow: { start: 0.35, heart: wide ? [2.6, 0.62, 0.5, 1.25] : [2.4, 0.6, 0.4, 0.95], glow: [wide ? 1.1 : 0.8, 1.7, 0.006], birth: [0.5, 0.7, 1.0], way: [0.66, 0.62, 0.9], fall: [1.0, 0.66, 0.36] },
      dust: { seed: 31, count: 380000, span: 4.6, fingers: 520, share: 0.75, bright: wide ? 0.88 : 0.47 }, trails: { seed: 51, count: 420, wide: 1.7, bright: wide ? 0.8 : 0.45 } }) },
    // Two of a kind: the white hole has the shape of the black one, and both glow in the same cold blue and violet.
    twin: { name: "Twin holes", make: (wide) => ({
      hot: [0.84, 0.92, 1.0], mid: [0.36, 0.46, 1.0], cool: [0.20, 0.09, 0.58], disc: [2.6, 10.5, 0.50, 0.95], skyB: [0.030, 0.034, 0.066],
      white: { tilt: 5.5, disc: [2.6, 12.5, 0.8, 0.95], contrast: 0.9, pitch: 0.2, thick: 0.6, hot: [0.86, 0.94, 1.0], mid: [0.42, 0.64, 1.0], cool: [0.12, 0.2, 0.62], beam: 0.3, core: [1.0, 0.98, 0.95, 1.5] },
      flow: { start: 0.9, heart: [0, 1, 0, 1], glow: [0.5, 1.2, 0.004], birth: [0.5, 0.7, 1.0], way: [0.56, 0.54, 1.0], fall: [0.60, 0.44, 1.0] },
      dust: { seed: 37, count: 320000, span: 4.6, fingers: 420, share: 0.7, bright: wide ? 0.57 : 0.3 }, trails: { seed: 53, count: 260, wide: 1.6, bright: wide ? 0.7 : 0.35 } }) },
  };
  return { create, paths, scene, LOOKS, NS, NP, NU, PMAX, UMAX, GLSL: { HEAD, QUAD, NOISE, FLAT, DOT } };
})();
if (typeof module !== "undefined") module.exports = Space;
