/* Draws the table: a plate of dark glass over deep space, with the white hole behind its far end and the black hole behind
   its near end. Space, table, ball and glow are one picture in linear light, so that everything shines on everything else.
   The floor carries a lattice that bends towards the holes, as in the textbook pictures of gravity. */
"use strict";
const Draw = (() => {
  const { CHANCE = "", SAFE = "" } = typeof Space === "undefined" ? {} : Space; // for shaders: random numbers, and what is safe on every card (space.js)
  const NL = 12, HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float PI = 3.14159265359, TAU = 6.28318530718; const int NL = ${NL};
${SAFE}// How much more a smooth thing shines where it is seen from the side. m: 1 seen from the front, 0 from the side.
float slant(float m, float k) { return pow(max(0.0, 1.0 - m), k); }
// uTone 1: the colour goes straight to the screen and gets the film-like curve here (Krzysztof Narkowicz's, see space.js); 0: into a picture that gets it at the end.
uniform float uTone;
vec3 film(vec3 c) { c = max(c, 0.0); return pow(clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0), vec3(1.0 / 2.2)); }
vec3 toned(vec3 c) { return uTone < 0.5 ? c : film(c); }
`;
  /* ---------- shaders ---------- */
  // Light that comes from all around: the white hole's light from the far end, the gas's gold from the near end, and two
  // long soft lamps over the table that give polished things their shape.
  const LIGHT = `
uniform vec3 uEye; uniform vec4 uLP[NL]; uniform vec3 uLC[NL]; uniform sampler2D tLight; uniform vec4 uBox; uniform vec3 uDrain, uWhite;
vec2 onMap(vec2 p) { return (p - uBox.xy) / uBox.zw; }
vec3 sky(vec3 r) {
  vec3 c = mix(vec3(0.008, 0.010, 0.020), vec3(0.040, 0.050, 0.090), ramp(-0.1, 1.0, r.z));
  float far = max(0.0, dot(r, vec3(0.0, -0.96, 0.28))), near = max(0.0, dot(r, vec3(0.0, 0.985, 0.17)));
  c += vec3(0.62, 0.80, 1.10) * (0.40 * pow(far, 5.0) + 1.7 * pow(far, 40.0)) + vec3(1.15, 0.66, 0.28) * (0.35 * pow(near, 4.0) + 1.5 * pow(near, 30.0));
  vec2 q = r.xy / max(r.z, 0.08); return c + vec3(0.55, 0.64, 1.0) * 0.85 * ramp(0.30, 0.14, abs(abs(q.x) - 0.80)) * ramp(2.6, 0.8, abs(q.y)) * ramp(0.1, 0.4, r.z);
}
// How dense the glass of the floor is: open around the two holes.
float glass(vec2 p) { float d = length((p - uDrain.xy) * vec2(0.62, 1.0)), w = length(p - uWhite.xy); return 0.90 * (0.76 * ramp(uDrain.z, uDrain.z + 62.0, d) + 0.24 * ramp(uDrain.z + 40.0, uDrain.z + 360.0, d)) * ramp(uWhite.z, uWhite.z + 46.0, w) * ramp(1178.0, 1120.0, p.y); }
`;
  const SOLIDV = HEAD + `
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec4 aC; layout(location = 3) in vec4 aE; layout(location = 4) in float aPart;
uniform mat4 uView; uniform vec4 uMove; uniform vec2 uPart[16]; uniform float uMirror, uTurn; out vec3 P, N, Q; out vec4 C; out vec3 E;
void main() {
  vec2 part = aPart < 0.0 ? vec2(0.0, 1.0) : uPart[int(aPart + 0.5)]; vec3 p = aP, n = aN; Q = aP;
  if (uTurn != 0.0) { float a = cos(uTurn), b = sin(uTurn); p.yz = mat2(a, b, -b, a) * p.yz; n.yz = mat2(a, b, -b, a) * n.yz; }
  float c = cos(uMove.z), s = sin(uMove.z); mat2 m = mat2(c, s, -s, c); p = vec3(m * p.xy + uMove.xy, p.z + uMove.w + part.x); n = vec3(m * n.xy, n.z);
  C = aC; E = aE.rgb * part.y; P = vec3(p.xy, p.z * uMirror); N = vec3(n.xy, n.z * uMirror); gl_Position = uView * vec4(P, 1.0);
}`;
  const SOLID = HEAD + LIGHT + `in vec3 P, N, Q; in vec4 C; in vec3 E; uniform float uMirror, uDim; out vec4 o;
void main() {
  if (P.z * uMirror < -0.02) discard;
  vec3 n = normalize(N), v = normalize(uEye - P); if (dot(n, v) < 0.0) n = reflect(n, v); vec3 r = reflect(-v, n), F0 = mix(vec3(0.04), C.rgb, C.a), F = F0 + (1.0 - F0) * slant(max(dot(n, v), 0.0), 5.0);
  vec4 li = texture(tLight, onMap(P.xy + n.xy * 6.0)); float low = exp(-abs(P.z) / 14.0);
  vec3 c = C.rgb * (1.0 - C.a) * mix(vec3(0.02, 0.022, 0.035), vec3(0.08, 0.09, 0.14), 0.5 + 0.5 * n.z) + F * sky(r) * mix(0.35, 1.0, 1.0 - 0.6 * low) + (C.rgb * 0.5 + F) * li.rgb * 0.28 * (1.0 - 0.7 * max(n.z * uMirror, 0.0));
  for (int i = 0; i < NL; i++) { vec3 l = uLP[i].xyz - P; float d2 = max(dot(l, l), 1.0), a = 1.0 / (1.0 + d2 / (uLP[i].w * uLP[i].w)); a *= a; l /= sqrt(d2); c += uLC[i] * a * (C.rgb * (1.0 - 0.6 * C.a) * max(dot(n, l), 0.0) + F * 2.2 * pow(max(dot(r, l), 0.0), 36.0)); }
  c += E; float k = uDim;
  if (uMirror < 0.0) { vec2 q = uEye.xy + (P.xy - uEye.xy) * (uEye.z / (uEye.z - P.z)); k *= exp(P.z / 20.0) * glass(q); }
  o = vec4(toned(c * k), 1.0);
}`;
  // The light of parts that flash, over a picture that already shows them at rest.
  const FLASH = HEAD + `in vec3 E; uniform float uMore; out vec4 o; void main() { o = vec4(toned(E * uMore), 0.0); }`;
  const FLOORV = HEAD + `layout(location = 0) in vec2 aP; uniform mat4 uView; out vec2 P; void main() { P = aP; gl_Position = uView * vec4(aP, 0.0, 1.0); }`;
  const FLOOR = HEAD + LIGHT + `in vec2 P; uniform vec4 uBall[4], uWell[4]; uniform float uTime; out vec4 o;
vec3 hue(float y) { float t = clamp((y - 60.0) / 1080.0, 0.0, 1.0); return t < 0.5 ? mix(vec3(0.30, 0.62, 1.0), vec3(0.60, 0.42, 1.0), t * 2.0) : mix(vec3(0.60, 0.42, 1.0), vec3(1.0, 0.60, 0.20), t * 2.0 - 1.0); }
void main() {
  float g = glass(P); vec2 q = P - vec2(300.0, 620.0); float near = 0.0;
  for (int i = 0; i < 4; i++) { vec2 d = P - uWell[i].xy; float k = dot(d, d); q += d * uWell[i].z / (k + uWell[i].w * uWell[i].w); near += exp(-k / 7000.0); }
  vec2 u = q / 44.0, w = max(fwidth(u), 1e-4), l = ramp(w * 1.3, w * 0.3, abs(fract(u + 0.5) - 0.5)) * min(vec2(1.0), 0.05 / w); float line = max(l.x, l.y);
  vec4 li = texture(tLight, onMap(P)); vec3 v = normalize(uEye - vec3(P, 0.0)), r = vec3(-v.xy, v.z), tint = hue(P.y); float f = 0.04 + 0.96 * slant(v.z, 5.0);
  vec3 c = vec3(0.0035, 0.0045, 0.0105) + tint * 0.006 + tint * line * (0.055 + 0.10 * min(near, 1.0)) + li.rgb * 0.34 + sky(r) * f * 0.7;
  for (int i = 0; i < NL; i++) { vec3 e = uLP[i].xyz - vec3(P, 0.0); float d2 = dot(e, e), a = 1.0 / (1.0 + d2 / (uLP[i].w * uLP[i].w)); a *= a; e /= sqrt(d2); c += uLC[i] * a * (0.05 * e.z + 0.9 * f * pow(max(dot(r, e), 0.0), 50.0)); }
  float shade = mix(0.35, 1.0, li.a); for (int i = 0; i < 4; i++) { vec2 d = P - uBall[i].xy - vec2(0.0, 3.0); shade *= 1.0 - uBall[i].w * exp(-dot(d, d) / 190.0); }
  o = vec4(c * shade * step(0.001, g) * mix(0.25, 1.0, g / 0.90), g);
}`;
  // The light the glowing lines throw on the floor, worked out once. In the fourth number: how close the nearest wall is.
  const BAKEV = HEAD + `layout(location = 0) in vec4 aSeg; layout(location = 1) in vec3 aCol; uniform vec4 uBox; out vec2 P; flat out vec4 S; flat out vec3 K;
void main() { vec2 a = aSeg.xy, b = aSeg.zw, d = b - a; float l = length(d); d = l > 1e-4 ? d / l : vec2(1.0, 0.0); vec2 n = vec2(-d.y, d.x); float s = gl_VertexID < 2 ? -1.0 : 1.0, e = gl_VertexID % 2 == 0 ? -1.0 : 1.0; P = (s < 0.0 ? a : b) + d * s * 95.0 + n * e * 95.0; S = aSeg; K = aCol; gl_Position = vec4(2.0 * (P - uBox.xy) / uBox.zw - 1.0, 0.0, 1.0); }`;
  const BAKE = HEAD + `in vec2 P; flat in vec4 S; flat in vec3 K; out vec4 o;
void main() {
  vec2 d = S.zw - S.xy; float L = max(length(d), 1e-3); d /= L; vec2 p = P - S.xy; float u = dot(p, d), h = abs(p.x * d.y - p.y * d.x) + 2.5, e = length(p - d * clamp(u, 0.0, L));
  // Light from a glowing line, summed along it, so that the joints between pieces do not show.
  float a = (atan((L - u) / h) + atan(u / h)) / h; o = vec4(K * a * 5.5 * pow(max(0.0, 1.0 - e / 95.0), 1.5), ramp(3.0, 24.0, e));
}`;
  const LAMPV = HEAD + `layout(location = 0) in vec4 aAt; layout(location = 1) in vec4 aSize; layout(location = 2) in vec4 aUv; layout(location = 3) in vec4 aCol; uniform mat4 uView; out vec2 uv; out vec4 K;
void main() { vec2 c = vec2(gl_VertexID % 2, gl_VertexID / 2), d = (c - 0.5) * aSize.xy; float s = sin(aSize.z), q = cos(aSize.z); uv = mix(aUv.xy, aUv.zw, c); K = aCol; gl_Position = uView * vec4(aAt.xy + mat2(q, s, -s, q) * d, aAt.z, 1.0); }`;
  const LAMP = HEAD + `in vec2 uv; in vec4 K; uniform sampler2D tAtlas; out vec4 o;
void main() { vec4 t = texture(tAtlas, uv); float on = K.a; if (uTone > 0.5) { o = vec4(film(on * (K.rgb * (t.g * 1.8 + t.r * 0.42 + t.b * 0.75) + t.g * 0.35)), 0.0); return; } // on the screen only what is lit is added
  vec3 c = K.rgb * (t.g * (0.20 + 1.8 * on) + t.r * (0.016 + 0.42 * on) + t.b * 0.75 * on) + vec3(1.0) * t.g * on * 0.35; o = vec4(c, t.r * 0.45); }`;
  // A round thing. uPull: a direction on the table and how far the thing is drawn out that way; it gets as much thinner.
  const ORBV = HEAD + `layout(location = 0) in vec3 aP; uniform mat4 uView; uniform vec4 uOrb; uniform vec3 uPull; uniform float uMirror; out vec3 P, N; void main() { vec3 a = aP; if (uPull.z > 0.0) { float s = dot(a.xy, uPull.xy); a = a / sqrt(uPull.z) + vec3(uPull.xy, 0.0) * s * (uPull.z - 1.0 / sqrt(uPull.z)); } vec3 p = a * uOrb.w + uOrb.xyz; N = vec3(aP.xy, aP.z * uMirror); P = vec3(p.xy, p.z * uMirror); gl_Position = uView * vec4(P, 1.0); }`;
  const BALL = HEAD + LIGHT + `in vec3 P, N; uniform float uDim, uMirror, uGlow, uHeat; out vec4 o; // uHeat: 0 to 1, how far it has fallen into a hole: its light turns gold and red and fades
void main() {
  vec3 n = normalize(N), v = normalize(uEye - P), r = reflect(-v, n); float m = max(dot(n, v), 0.0), f = slant(m, 4.0); vec3 c;
  if (r.z * uMirror < 0.0) { vec2 q = P.xy + r.xy * (P.z / -r.z); vec4 li = texture(tLight, onMap(q)); c = vec3(0.010, 0.013, 0.030) + li.rgb * 1.1; for (int i = 0; i < NL; i++) { vec2 e = uLP[i].xy - q; c += uLC[i] * 0.16 / (1.0 + dot(e, e) / (uLP[i].w * uLP[i].w * 0.5)); } c *= ramp(-0.02, -0.25, r.z * uMirror) * 0.8 + 0.2; }
  else c = sky(r) * 1.35;
  for (int i = 0; i < NL; i++) { vec3 l = uLP[i].xyz - P; float d2 = max(dot(l, l), 1.0); l /= sqrt(d2); c += uLC[i] * (1.8 * pow(max(dot(r, l), 0.0), 90.0) + 0.10 * max(dot(n, l), 0.0)) / (1.0 + d2 / (uLP[i].w * uLP[i].w * 4.0)); }
  // A key light from above and a bright edge: the ball must be easy to follow everywhere.
  c += vec3(0.80, 0.86, 1.0) * (0.17 * max(dot(n, normalize(vec3(-0.35, -0.45, 0.8))), 0.0) + 1.6 * pow(max(dot(r, normalize(vec3(-0.30, -0.42, 0.86))), 0.0), 60.0)) + vec3(0.65, 0.75, 1.0) * f * 0.55 + uGlow * vec3(0.8, 0.9, 1.0);
  c *= mix(vec3(1.0), vec3(1.7, 0.72, 0.24), ramp(0.0, 0.55, uHeat)) * (1.0 - ramp(0.6, 1.0, uHeat)); float k = uDim;
  if (uMirror < 0.0) { vec2 q = uEye.xy + (P.xy - uEye.xy) * (uEye.z / (uEye.z - P.z)); k *= exp(P.z / 26.0) * glass(q); }
  o = vec4(toned(c * k), 1.0);
}`;
  // A sun: boiling gas, brighter in the middle, with a red edge.
  const SUN = HEAD + LIGHT + CHANCE + `in vec3 P, N; uniform float uDim, uFlash, uTime, uSeed, uMirror; out vec4 o;
float n3(vec3 x) { vec3 f = fract(x); uint n = cell(floor(x)); f = f * f * (3.0 - 2.0 * f); return mix(corners(n, f.xy), corners(n + CELL.z, f.xy), f.z); }
float fbm(vec3 p) { return 0.52 * n3(p) + 0.26 * n3(p * 2.03 + 7.1) + 0.14 * n3(p * 4.1 + 3.3) + 0.08 * n3(p * 8.3 + 1.7); }
void main() {
  vec3 n = normalize(N), v = normalize(uEye - P); float m = max(dot(n, v), 0.0), a = uTime * 0.05, t = uTime * 0.07; vec3 q = vec3(n.x * cos(a) - n.y * sin(a), n.x * sin(a) + n.y * cos(a), n.z * uMirror) * 2.1 + uSeed * 9.7;
  vec3 w = vec3(fbm(q + t), fbm(q + 5.2 - t), fbm(q + 9.1)); float g = fbm(q * 1.5 + 2.4 * w), k = ramp(0.34, 0.66, g), veins = slant(abs(2.0 * fbm(q * 2.6 + 1.5 * w + t) - 1.0), 7.0);
  vec3 c = mix(vec3(0.62, 0.07, 0.004), vec3(1.0, 0.43, 0.06), k) * (0.50 + 0.85 * m) + vec3(1.0, 0.72, 0.30) * (veins * 0.75 + pow(k, 5.0) * 0.5) * m + vec3(1.0, 0.30, 0.05) * slant(m, 2.2) * 0.85;
  o = vec4(toned((c * 1.25 + uFlash * vec3(1.6, 1.05, 0.5) * (0.35 + 0.65 * m)) * uDim), 1.0);
}`;
  // A mouth of the wormhole: a slow whirl that gets deeper towards its middle, with a few stars of somewhere else in it.
  const MOUTH = HEAD + `in vec2 uv; in vec4 K; uniform sampler2D tRay; uniform float uTime; out vec4 o;
void main() {
  vec2 p = uv * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard; float a = angle(p) / TAU, d = log(r + 0.05);
  float n = textureLod(tRay, vec2(a + d * 0.22 - uTime * 0.018, d * 0.16 - uTime * 0.012), 1.0).r, m = textureLod(tRay, vec2(2.0 * a + d * 0.5 - uTime * 0.03, d * 0.3 - uTime * 0.02), 1.0).g, s = ramp(0.35, 0.8, 0.65 * n + 0.45 * m);
  vec3 c = mix(vec3(0.20, 0.42, 1.0), K.rgb, ramp(0.15, 0.9, r)) * s * (0.15 + 1.3 * r * r) * (1.0 + 1.5 * K.a) + K.rgb * (0.25 + K.a) * ramp(0.82, 1.0, r); c += vec3(0.8, 0.9, 1.0) * K.a * 1.4 * exp(-r * r * 7.0); o = vec4(toned(c), 0.96 * ramp(1.0, 0.94, r));
}`;
  const TUNNELV = HEAD + `layout(location = 0) in vec3 aP; layout(location = 1) in vec2 aUv; uniform mat4 uView; uniform vec3 uEye; out vec2 uv; out vec3 P; void main() { uv = aUv; P = aP; gl_Position = uView * vec4(aP, 1.0); }`;
  const TUNNEL = HEAD + `in vec2 uv; in vec3 P; uniform float uTime, uBright; uniform vec2 uRun; out vec4 o; // uRun: where a ball is in it (0 to 1), how strong its light is
float grid(float x) { float w = max(fwidth(x), 1e-6); return ramp(w * 1.4, w * 0.2, abs(fract(x + 0.5) - 0.5)) * min(1.0, 0.16 / w); }
void main() { float l = max(grid(uv.x * 34.0), grid(uv.y * 10.0)), run = uRun.y * exp(-sq((uv.x - uRun.x) * 9.0)), deep = exp(P.z / 120.0); vec3 c = mix(vec3(0.30, 0.45, 1.0), vec3(0.72, 0.36, 1.0), ramp(0.0, -120.0, P.z)); o = vec4(toned(c * (l * (uBright * deep + 1.2 * run) + 0.22 * run)), 0.0); }`;
  const TUBE = HEAD + LIGHT + `in vec3 P, N, Q; in vec4 C; in vec3 E; uniform float uLevel, uTime, uMirror, uDim; uniform vec3 uHue; uniform sampler2D tRay; out vec4 o;
void main() {
  vec3 n = normalize(N), v = normalize(uEye - P); float m = max(dot(n, v), 0.0), f = slant(m, 3.0), y = uLevel - P.y; // filled from the near end up to uLevel
  float s = texture(tRay, vec2(P.x * 0.011, P.y * 0.0016 + uTime * 0.02)).r, b = texture(tRay, vec2(P.x * 0.024 + 0.3, P.y * 0.0034 + uTime * 0.035)).g, full = ramp(2.0, -2.0, y);
  vec3 c = uHue * full * (0.18 + 0.85 * ramp(0.35, 0.85, 0.6 * s + 0.5 * b)) * (0.4 + 0.8 * m) + uHue * 2.2 * exp(-y * y / 10.0) * step(0.5, uLevel) * 0.8 + sky(reflect(-v, n)) * (0.05 + 0.5 * f);
  o = vec4(toned(c), 0.35 + 0.35 * full);
}`;
  const SPRITEV = HEAD + `layout(location = 0) in vec4 aAt; layout(location = 1) in vec4 aCol; layout(location = 2) in vec4 aKind; uniform mat4 uView; uniform vec2 uPix; out vec2 uv; out vec3 K; flat out vec4 M;
void main() { vec2 c = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0; uv = c; K = aCol.rgb; M = aKind; vec4 p = uView * vec4(aAt.xyz, 1.0); if (aKind.x > 1.5 && aKind.x < 2.5) { vec4 b = uView * vec4(aAt.xyz + vec3(aKind.yz, 0.0), 1.0); vec2 d = (b.xy / b.w - p.xy / p.w) / uPix; float l = length(d); d = l > 1e-5 ? d / l : vec2(1.0, 0.0); p.xy = mix(p.xy / p.w, b.xy / b.w, c.x * 0.5 + 0.5) + (vec2(-d.y, d.x) * c.y * aAt.w / p.w + d * c.x * aAt.w / p.w) * uPix; p = vec4(p.xy, p.z / p.w, 1.0); } else if (aKind.x > 0.5) p = uView * vec4(aAt.xy + c * aAt.w, aAt.z, 1.0); else p.xy += c * aAt.w * uPix; gl_Position = p; }`;
  // 0: a soft glow that faces the eye; 1: a ring lying flat; 2: a streak from one place to another.
  const SPRITE = HEAD + `in vec2 uv; in vec3 K; flat in vec4 M; out vec4 o;
void main() { float d = length(uv), a; if (M.x < 0.5) a = exp(-d * d * 5.0) * ramp(1.0, 0.7, d); else if (M.x < 1.5) a = exp(-sq((d - 0.86) / max(M.w, 0.02))) * ramp(1.0, 0.93, d); else a = exp(-uv.y * uv.y * 5.0) * (0.5 + 0.5 * uv.x) * ramp(1.0, 0.8, abs(uv.x)); o = vec4(toned(K * a), 0.0); }`;
  const CARDV = HEAD + `uniform mat4 uView; uniform vec4 uAt; uniform vec2 uPix; out vec2 uv; void main() { vec2 c = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0; uv = 0.5 * c + 0.5; vec4 p = uView * vec4(uAt.xyz, 1.0); p.xy += c * uAt.w * uPix; gl_Position = p; }`;
  const CARD = HEAD + `in vec2 uv; uniform sampler2D t; uniform float uBright, uShow; out vec4 o; void main() { vec4 c = texture(t, uv); vec2 d = abs(uv - 0.5); float e = ramp(0.5, 0.42, max(d.x, d.y)) * uShow; o = vec4(toned(c.rgb * uBright * e), mix(1.0, c.a, e)); }`;
  const COPY = HEAD + `in vec2 uv; uniform sampler2D t; uniform float uBright; out vec4 o; void main() { o = vec4(texture(t, uv).rgb * uBright, 1.0); }`;
  // For the quick way of drawing: everything that stands still, with its glow, as one picture (tStill, its alpha says what it
  // hides) over two pictures of the space, one fading into the other.
  const JOIN = HEAD + `in vec2 uv; uniform sampler2D tStill, tGlow; out vec4 o; void main() { vec4 s = texelFetch(tStill, ivec2(gl_FragCoord.xy), 0); o = vec4(s.rgb + texture(tGlow, uv).rgb * 0.085, s.a); }`;
  const OVER = HEAD + CHANCE + `in vec2 uv; uniform sampler2D tA, tB, tStill; uniform float uMix; out vec4 o;
void main() { vec4 s = texelFetch(tStill, ivec2(gl_FragCoord.xy), 0); o = vec4(film(mix(texture(tA, uv).rgb, texture(tB, uv).rgb, uMix) * (1.0 - s.a) + s.rgb) + (roll(cell(vec3(gl_FragCoord.xy, 0.0))) - 0.5) / 255.0, 1.0); }`;
  // One light on the floor (the same sum as in FLOOR), and the shadow under a ball.
  const POOLV = HEAD + `layout(location = 0) in vec4 aAt; layout(location = 1) in vec4 aCol; uniform mat4 uView; out vec2 P; flat out vec4 L; flat out vec4 K; void main() { vec2 c = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.0 - 1.0; L = aAt; K = aCol; P = aAt.xy + c * (aCol.w > 0.5 ? 42.0 : aAt.w * 2.6); gl_Position = uView * vec4(P, 0.2, 1.0); }`;
  const POOL = HEAD + `in vec2 P; flat in vec4 L; flat in vec4 K; uniform vec3 uEye; out vec4 o;
void main() {
  if (K.w > 0.5) { vec2 d = P - L.xy; o = vec4(0.0, 0.0, 0.0, 1.0 - pow(1.0 - K.r * exp(-dot(d, d) / 190.0), 0.4545)); return; }
  vec3 e = L.xyz - vec3(P, 0.0), v = normalize(uEye - vec3(P, 0.0)), r = vec3(-v.xy, v.z); vec2 q = (P - L.xy) / (L.w * 2.6); float d2 = dot(e, e), a = 1.0 / (1.0 + d2 / (L.w * L.w)), f = 0.04 + 0.96 * slant(v.z, 5.0); e /= sqrt(d2);
  o = vec4(toned(K.rgb * a * a * (0.05 * e.z + 0.9 * f * pow(max(dot(r, e), 0.0), 50.0)) * ramp(1.0, 0.4, dot(q, q))), 0.0);
}`;
  const NONE = HEAD + `out vec4 o; void main() { o = vec4(0.0); }`;

  /* ---------- the lettering of the lamps ---------- */
  // Three sliding means after each other are as good as a soft blur. Only the first of every four numbers counts.
  function soften(px, W, H, r) {
    const line = new Float32Array(Math.max(W, H)); for (let pass = 0; pass < 3; pass++) for (const [n, m, a, b] of [[H, W, W * 4, 4], [W, H, 4, W * 4]]) for (let i = 0; i < n; i++) {
      let sum = 0; for (let j = -r; j < m; j++) { if (j + r < m) sum += px[i * a + (j + r) * b]; if (j - r - 1 >= 0) sum -= line[j - r - 1]; if (j >= 0) { line[j] = px[i * a + j * b]; px[i * a + j * b] = sum / (2 * r + 1); } }
    }
  }
  // A rectangle with round corners, corner by corner: not every canvas has a command for it.
  const plate = (x, a, b, w, h, r) => { x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  // Painted once on an ordinary canvas. Red: the lamp's body; green: letter and outline; blue: a soft glow round them.
  function lettering(list) {
    const W = 1024, H = 1024, pad = 14, c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = W; c.height = H; let px = 0, py = 0, row = 0; const out = {}, layers = [null, null, null];
    for (const l of list) { const w = Math.ceil(l.w * 2.6) + 2 * pad, h = Math.ceil(l.h * 2.6) + 2 * pad; if (px + w > W) { px = 0; py += row; row = 0; } l.box = [px, py, w, h]; px += w; row = Math.max(row, h); out[l.id] = { uv: [l.box[0] / W, l.box[1] / H, (l.box[0] + w) / W, (l.box[1] + h) / H], w: w / 2.6, h: h / 2.6 }; }
    const shape = (l, grow = 0) => { const [bx, by, w, h] = l.box, a = bx + pad - grow, b = by + pad - grow, p = w - 2 * pad + 2 * grow, q = h - 2 * pad + 2 * grow; x.beginPath(); if (l.form === "round") x.arc(a + p / 2, b + q / 2, Math.min(p, q) / 2, 0, 7); else if (l.form === "arrow") { x.moveTo(a + p / 2, b); x.lineTo(a + p, b + q * 0.55); x.lineTo(a + p * 0.68, b + q * 0.55); x.lineTo(a + p * 0.68, b + q); x.lineTo(a + p * 0.32, b + q); x.lineTo(a + p * 0.32, b + q * 0.55); x.lineTo(a, b + q * 0.55); x.closePath(); } else if (l.form === "bare") { } else plate(x, a, b, p, q, Math.min(p, q) * 0.28); };
    const write = (l) => { const [bx, by, w, h] = l.box; if (l.icon) { x.save(); x.translate(bx + w / 2, by + h / 2); x.scale((h - 2 * pad) / 100, (h - 2 * pad) / 100); l.icon(x); x.restore(); return; } if (!l.text) return; x.font = `700 ${l.size * 2.6}px "Avenir Next", "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif`; x.textAlign = "center"; x.textBaseline = "alphabetic"; const m = x.measureText(l.text), fit = Math.min(1, (w - 2 * pad - 8) / m.width); x.save(); x.translate(bx + w / 2, by + h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); x.scale(fit, 1); x.fillText(l.text, 0, 0); x.restore(); };
    for (let k = 0; k < 3; k++) {
      x.fillStyle = "#000"; x.globalAlpha = 1; x.filter = "none"; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = "#fff"; x.lineWidth = 3.2; x.lineJoin = "round";
      for (const l of list) { if (k === 0) { shape(l); x.fill(); } if (k === 1 || k === 2) { x.filter = k === 2 && "filter" in x ? "blur(7px)" : "none"; if (l.form !== "bare") { shape(l, -2); x.stroke(); } write(l); x.filter = "none"; } } layers[k] = x.getImageData(0, 0, W, H).data;
    }
    if (!("filter" in x)) soften(layers[2], W, H, 7); // Safari draws no blurred things: the glow is made by hand there
    const px4 = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { px4[i * 4] = layers[0][i * 4]; px4[i * 4 + 1] = layers[1][i * 4]; px4[i * 4 + 2] = layers[2][i * 4]; px4[i * 4 + 3] = 255; } return { W, H, px: px4, at: out };
  }
  // A hand with the thumb up, and one with the thumb down, as simple outlines in a box of 100.
  const thumb = (up) => (x) => { if (!up) x.scale(1, -1); x.beginPath(); plate(x, -40, -8, 18, 44, 5); x.fill(); x.beginPath(); x.moveTo(-16, -6); x.lineTo(0, -38); x.quadraticCurveTo(14, -42, 13, -24); x.lineTo(10, -10); x.lineTo(32, -10); x.quadraticCurveTo(42, -8, 39, 2); x.lineTo(31, 30); x.quadraticCurveTo(29, 36, 22, 36); x.lineTo(-16, 36); x.closePath(); x.fill(); };
  const again = (x) => { x.lineWidth = 11; x.lineCap = "round"; x.beginPath(); x.arc(0, 0, 28, -0.9, 4.1); x.stroke(); x.beginPath(); x.moveTo(8, -44); x.lineTo(38, -30); x.lineTo(12, -8); x.closePath(); x.fill(); };

  const RED = [1.0, 0.10, 0.12], AMBER = [1.0, 0.52, 0.08], SKY = [0.40, 0.76, 1.0], PURPLE = [0.74, 0.40, 1.0], GREEN = [0.30, 1.0, 0.62];
  function lampList(T) {
    const L = [], add = (id, x, y, o) => L.push({ id, x, y, z: 0.4, turn: 0, form: "plate", size: 15, ...o }), C = T.centre, m = (x) => 2 * C - x;
    ["A", "P", "I"].forEach((t, i) => add("api" + i, C - 52 + 52 * i, 234, { text: t, w: 31, h: 31, size: 19, form: "round", c: SKY }));
    T.drops.forEach((d, i) => add(d.id, (d.a[0] + d.b[0]) / 2 - 24, (d.a[1] + d.b[1]) / 2 + 5, { text: d.letter, w: 26, h: 23, size: 22, form: "bare", c: RED }));
    T.stands.forEach((d, i) => add("yes" + i, (d.a[0] + d.b[0]) / 2 + [44, 57, 41][i], (d.a[1] + d.b[1]) / 2 + 7, { text: d.word, w: [56, 84, 52][i], h: 18, size: 11.5, c: AMBER }));
    [2, 3, 4, 5].forEach((n, i) => { const a = (-51 + 34 * i) * Math.PI / 180; add("x" + n, C + Math.sin(a) * 98, 640 + Math.cos(a) * 98, { text: "×" + n, w: 26, h: 26, size: 13.5, form: "round", c: SKY }); });
    add("verify", C, 790, { text: "VERIFY", w: 74, h: 23, size: 15, c: GREEN }); add("well", C, 766, { w: 20, h: 18, form: "arrow", c: GREEN, text: "" });
    add("wormA", 158, 620, { w: 19, h: 21, form: "arrow", c: PURPLE, turn: -0.40 }); add("wormB", m(158), 620, { w: 19, h: 21, form: "arrow", c: PURPLE, turn: 0.40 });
    add("spin", 30, 498, { w: 19, h: 21, form: "arrow", c: SKY, turn: -0.5 }); add("retry", C, 1000, { icon: again, w: 27, h: 27, form: "round", c: GREEN });
    add("kickL", 47, 942, { icon: again, w: 20, h: 20, form: "round", c: GREEN }); add("kickR", m(47), 942, { icon: again, w: 20, h: 20, form: "round", c: GREEN });
    T.slings.forEach((g, i) => { const [a, b] = g.face, h = g.heel; add(i ? "thumbR" : "thumbL", (a[0] + b[0] + h[0]) / 3 + (i ? 1.5 : -1.5), (a[1] + b[1] + h[1]) / 3 + 2, { icon: thumb(!i), w: 21, h: 25, form: "bare", z: 20.5, c: i ? RED : AMBER }); });
    add("praise", T.tube.x + 3, T.tube.y1 - 26, { text: "PRAISE", w: 40, h: 13, size: 10.5, form: "bare", c: AMBER });
    return L;
  }

  /* ---------- the camera ---------- */
  // Looks at the table from the player's side. tilt: how far from straight above, in degrees. The table is fitted into box (CSS pixels).
  function camera(T, W, H, box, tilt) {
    const t = (tilt * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), D = 2350, Y = 600, X = T.centre, [x0, x1, y0, y1] = T.size;
    const see = (x, y, z) => { const u = Y - y, d = D + u * s - z * c; return [(x - X) / d, (u * c + z * s) / d, d]; };
    let a = 9, b = -9, e = 9, f = -9; for (const [x, y] of [[x0, y1], [x1, y1], [x0, 342], [x1, 342], [X, y0], [x0 + 95, 110], [x1 - 95, 110]]) for (const z of [0, 34]) { const p = see(x, y, z); a = Math.min(a, p[0]); b = Math.max(b, p[0]); e = Math.min(e, p[1]); f = Math.max(f, p[1]); }
    const k = Math.min(box.w / (b - a), box.h / (f - e)), cx = box.x + box.w / 2 - (k * (a + b)) / 2, cy = box.top ? box.y + k * f : box.y + box.h / 2 + (k * (e + f)) / 2, n = 300, g = 6000; // box.top: what room is left over goes below the table
    // Rows of the matrix, for a point (x, y, z, 1) in table units.
    const depth = [0, -s, -c, D + Y * s], vx = [1, 0, 0, -X], vy = [0, -c, s, Y * c], rowX = depth.map((d, i) => (2 * k * vx[i]) / W + ((2 * cx) / W - 1) * d), rowY = depth.map((d, i) => (2 * k * vy[i]) / H + (1 - (2 * cy) / H) * d), rowZ = depth.map((d, i) => ((g + n) / (g - n)) * d - (i === 3 ? (2 * g * n) / (g - n) : 0));
    const view = new Float32Array(16); for (let i = 0; i < 4; i++) { view[i * 4] = rowX[i]; view[i * 4 + 1] = rowY[i]; view[i * 4 + 2] = rowZ[i]; view[i * 4 + 3] = depth[i]; }
    return { view, eye: [X, Y + D * s, D * c], k, tilt, at: (x, y, z = 0) => { const p = see(x, y, z); return [cx + k * p[0], cy - k * p[1], k / p[2]]; }, pix: [(2 * k) / W, (2 * k) / H], shape: (b - a) / (f - e), bounds: [cx + k * a, cy - k * f, k * (b - a), k * (f - e)] };
  }
  // The tilt at which the table fills a box best: flatter for wide boxes, steeper for tall ones.
  function fit(T, W, H, box) { let best = null; for (let t = 14; t <= 40; t += 1) { const c = camera(T, W, H, box, t), area = c.bounds[2] * c.bounds[3], score = area * (1 - 0.0001 * (t - 34) ** 2); if (!best || score > best.score) best = { ...c, score }; } return best; }

  // rest(): a view of the table on which nothing happens (view.js), for painting what stands still.
  function create(canvas, T, Space, Shapes, { rest = null } = {}) {
    const space = Space.create(canvas, { antialias: true, depth: true }); if (!space) return null; const { gl, kit } = space, { P, set, texture, target, drop, bind, full, into } = kit;
    const RICH = { solid: [SOLIDV, SOLID], floor: [FLOORV, FLOOR], bake: [BAKEV, BAKE], lamp: [LAMPV, LAMP], ball: [ORBV, BALL], sun: [ORBV, SUN], mouth: [LAMPV, MOUTH], tunnel: [TUNNELV, TUNNEL], tube: [SOLIDV, TUBE], sprite: [SPRITEV, SPRITE], card: [CARDV, CARD], copy: [kit.QUAD, COPY] }, QUICK = { join: [kit.QUAD, JOIN], over: [kit.QUAD, OVER], pool: [POOLV, POOL], flash: [SOLIDV, FLASH], none: [SOLIDV, NONE] }; kit.more({ ...RICH, ...QUICK });
    const later = gl.getExtension("KHR_parallel_shader_compile");
    // Begins to build every program and tells whether all of them are there, so that the page never has to wait for them.
    const able = (quick) => { const own = Object.keys(quick ? { ...RICH, ...QUICK } : RICH).map((k) => kit.begin(k)); return space.able() && (!later || own.every((b) => gl.getProgramParameter(b.p, later.COMPLETION_STATUS_KHR))); };
    const S = Shapes.build(T), buffer = (data, kind = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
    const vao = (data, index, parts, stride) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); buffer(data); let off = 0; parts.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); off += n; }); if (index) buffer(index, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { v, n: index ? index.length : data.length / stride, at: 0 }; };
    // The table's triangles are put in order: first what always stands still, then what flashes (parts 7 to 15), then the letters that fall (0 to 6).
    const order = (i) => { const part = S.table.v[S.table.i[i * 3] * 15 + 14]; return part < 0 ? 0 : part >= 7 ? 1 : 2; }, sorted = [[], [], []]; for (let i = 0; i < S.table.i.length / 3; i++) sorted[order(i)].push(S.table.i[i * 3], S.table.i[i * 3 + 1], S.table.i[i * 3 + 2]);
    const solid = (m) => vao(m.v, m.i, [3, 3, 4, 4, 1], 15), table = solid({ v: S.table.v, i: new Uint32Array(sorted.flat()) }), flipper = solid(S.flipper), leaf = solid(S.leaf), tube = solid(S.tube), orb = vao(S.sphere.v, S.sphere.i, [3], 3), tunnel = vao(S.tunnel.v, S.tunnel.i, [3, 2], 5);
    const still = { v: table.v, n: sorted[0].length + sorted[1].length, at: 0 }, flashing = { v: table.v, n: sorted[1].length, at: sorted[0].length }, falling = { v: table.v, n: sorted[2].length, at: still.n };
    const A = T.arcs[0], outline = [[S.left, S.foot + 26], ...Shapes.arc(A.x, A.y, A.R, Math.PI, 2 * Math.PI, 72), [S.right, S.foot + 26]], fan = [A.x, 700]; [...outline, outline[0]].forEach((p) => fan.push(...p)); const floor = vao(new Float32Array(fan), null, [2], 2);
    // Lists that change with every picture, drawn as many copies of one quad.
    const copies = (parts, most) => { const stride = parts.reduce((a, b) => a + b, 0), data = new Float32Array(most * stride), v = gl.createVertexArray(); gl.bindVertexArray(v); const b = buffer(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); let off = 0; parts.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(i, 1); off += n; }); gl.bindVertexArray(null); return { data, stride, most, n: 0, add(...x) { if (this.n < most) { data.set(x, this.n * stride); this.n++; } }, draw() { if (!this.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, this.n * stride); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); } }; };
    const lampsQ = copies([4, 4, 4, 4], 64), mouthQ = copies([4, 4, 4, 4], 8), sprites = copies([4, 4, 4], 320), pools = copies([4, 4], 24);
    const lamps = lampList(T), letters = lettering(lamps.map((l) => ({ ...l }))), atlas = texture(letters.W, letters.H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, letters.px, gl.LINEAR, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (kit.aniso) gl.texParameterf(gl.TEXTURE_2D, kit.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const BOX = [-60, -10, 720, 1220]; let glowMap = null, R = null, tone = 0;
    const use = (name, vals) => { gl.useProgram(P[name].p); set(P[name], { uTone: tone, ...vals }); return P[name]; }, show = (o, mode = gl.TRIANGLES) => { gl.bindVertexArray(o.v); gl.drawElements(mode, o.n, gl.UNSIGNED_INT, o.at * 4); };
    function bakeLight() {
      glowMap = target(512, 868); gl.bindFramebuffer(gl.FRAMEBUFFER, glowMap.f); gl.viewport(0, 0, 512, 868); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); const q = copies([4, 3], S.lights.length + 1); for (const l of S.lights) q.add(...l.a, ...l.b, ...l.c);
      gl.enable(gl.BLEND); gl.blendEquationSeparate(gl.FUNC_ADD, gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.bake.p); set(P.bake, { uBox: BOX }); q.draw(); gl.blendEquation(gl.FUNC_ADD);
    }
    const many = (samples, fmt, w, h, at) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r; };

    // What the rich way draws into: a picture with many samples, the same with one, and smaller and smaller ones for the glow.
    function studio(w, h, most) {
      const main = target(w, h), steps = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); steps.push(target(a, b)); }
      const can = Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || []), samples = can.filter((s) => s <= most)[0] || 0, ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); const rb = [many(samples, gl.RGBA16F, w, h, gl.COLOR_ATTACHMENT0), many(samples, gl.DEPTH_COMPONENT24, w, h, gl.DEPTH_ATTACHMENT)];
      return { w, h, main, steps, ms, samples, free() { [main, ...steps].forEach(drop); gl.deleteFramebuffer(ms); rb.forEach((r) => gl.deleteRenderbuffer(r)); } };
    }
    // Sizes: W, H and box in CSS pixels, k device pixels per CSS pixel. look: { quick, samples, back (share of the picture's size for space), dust, parts }.
    function size(W, H, k, box, look = {}) {
      const w = Math.max(16, Math.round(W * k)), h = Math.max(16, Math.round(H * k)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (R) { if (R.studio) R.studio.free(); for (const t of [...(R.keys || []), R.still, ...R.mini]) if (t) drop(t); }
      const cam = fit(T, W, H, box);
      // Space: the white hole behind the far end, the black hole behind the near end.
      const p = cam.at(T.white.x, T.white.y), q = cam.at(T.drain.x, T.drain.y), d = Space.LOOK, kb = look.quick ? Math.min(k, look.back || 1) : k * (look.back ?? 1);
      const low = Math.min(H * 0.985, q[1] + 34 * q[2]), scene = { ...d, at: [q[0], low], size: 118 * q[2], disc: [2.6, 11.5, 0.46, 0.95], clear: [cam.at(300, 640)[0], cam.at(300, 640)[1], 1, 1], white: { ...d.white, at: [p[0], p[1]], size: 41 * p[2] }, dust: { ...d.dust, bright: W > H ? 0.5 : 0.3 }, trails: { ...d.trails, bright: W > H ? 0.5 : 0.35 } };
      space.setup(scene, W, H, kb, { keep: true, samples: look.spaceSamples || 2, dust: look.dust ?? 1 }); const small = look.quick ? 144 : 256;
      R = { W, H, k, w, h, cam, studio: studio(w, h, look.samples ?? 4), mini: [target(small, small), look.quick ? target(small, small) : null], back: null, age: 99, scene, every: look.every || 1, quick: !!look.quick, parts: look.parts || 10, keys: null, still: null, job: 0, beat: 0 }; if (!glowMap) bakeLight(); if (R.quick) paintStill(); return cam;
    }

    // The small black hole on the table: the same exact light paths as the big one, in a picture of its own.
    const CORNERS = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125]];
    function smallHole(m, time, bright, from = 0, to = 4) {
      const t = kit.tables.get(R.scene.distance), L = kit.paths(R.scene.distance), n = m.w; into(m); if (!from) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.hole.p);
      set(P.hole, { uHole: [n / 2, n / 2], uK: (Math.tan(L.ac) / 34) * (256 / n), uAc: L.ac, ...kit.frameOf(9, -8), tU: bind(0, t.U), tGas: bind(1, kit.pattern(0)), tSky: bind(2, space.state.black), tRay: bind(4, kit.pattern(2)), uRes: [n, n], uTime: time, uDisc: [2.6, 8.2, 0.62 * bright, 0.95], uStreak: [0.9, -1, 0.95], uInflow: [1, 0.17, 0.6], uHot: [1, 0.86, 0.62], uMid: [1, 0.62, 0.28], uCool: [0.55, 0.24, 0.09], uBeam: 0.35, uCore: [0, 0, 0, 0], uGain: 0.25 });
      for (let j = from; j < to; j++) { set(P.hole, { uJit: CORNERS[j] }); full(); }
    }

    const part = new Float32Array(32), ballAt = new Float32Array(16), LP = new Float32Array(NL * 4), LC = new Float32Array(NL * 3); let light = null;
    function lights(V) {
      LP.fill(0); LC.fill(0); for (let i = 0; i < NL; i++) { LP[i * 4 + 3] = 1; const l = V.lights[i]; if (l) { LP.set(l.at, i * 4); LC.set(l.c, i * 3); } }
      ballAt.fill(0); V.balls.slice(0, 4).forEach((b, i) => ballAt.set([b.x, b.y, 15, 0.85 * (b.show ?? 1)], i * 4)); for (let i = 0; i < 16; i++) { part[i * 2] = V.parts[i]?.[0] || 0; part[i * 2 + 1] = V.parts[i]?.[1] ?? 1; }
      light = { uView: R.cam.view, uEye: R.cam.eye, uLP: LP, uLC: LC, tLight: bind(5, glowMap.t), uBox: BOX, uDrain: [T.drain.x, T.drain.y, 92], uWhite: [T.white.x, T.white.y, 40] };
    }
    // The pieces of the table. mirror -1: as their image in the glass of the floor. which: the parts of the fixed shapes; live: also what moves.
    function solids(V, time, mirror, dim, which, live) {
      use("solid", { ...light, uMirror: mirror, uDim: dim, uTurn: 0, uMove: [0, 0, 0, 0], uPart: part }); if (which) show(which);
      if (!live) return;
      for (const f of V.flippers) { set(P.solid, { uMove: [f.x, f.y, f.a, 0] }); show(flipper); } set(P.solid, { uMove: [7, 402, 0, 19], uTurn: V.spin || 0.0001 }); show(leaf); set(P.solid, { uTurn: 0 });
      use("sun", { ...light, uMirror: mirror, uDim: mirror < 0 ? dim * 0.5 : 1, uTime: time }); T.suns.forEach((s, i) => { set(P.sun, { uSeed: i, uOrb: [s.x, s.y, 19, 24 + 1.5 * V.suns[i]], uFlash: V.suns[i] }); show(orb); });
      use("ball", { ...light, uMirror: mirror, uDim: mirror < 0 ? dim * 0.8 : dim }); for (const b of V.balls) { if ((b.show ?? 1) <= 0.02) continue; set(P.ball, { uOrb: [b.x, b.y, b.z ?? 15, 15 * (b.show ?? 1)], uGlow: b.glow || 0, uHeat: b.heat || 0, uPull: b.pull || [0, 0, 0] }); show(orb); }
    }
    const runs = (V, time, bright) => { use("tunnel", { uView: R.cam.view, uTime: time, uBright: bright, uRun: V.run }); show(tunnel); };
    function mouths(V, time) { mouthQ.n = 0; for (const q of T.holes) if (q.id !== "well") mouthQ.add(q.x, q.y, 0.3, 0, 2 * q.r + 4, 2 * q.r + 4, 0, 0, 0, 0, 1, 1, 0.66, 0.32, 1.0, V.mouths[q.id] || 0); use("mouth", { uView: R.cam.view, uTime: time, tRay: bind(4, kit.pattern(2)) }); mouthQ.draw(); }
    function lampsAt(V, high, least = -1) { lampsQ.n = 0; for (const l of lamps) { const on = V.lamps[l.id] || 0; if (l.z > 1 !== high || on <= least) continue; const a = letters.at[l.id]; lampsQ.add(l.x, l.y, l.z, 0, a.w, a.h, l.turn, 0, ...a.uv, ...l.c, on); } use("lamp", { uView: R.cam.view, tAtlas: bind(6, atlas) }); lampsQ.draw(); }
    const praise = (V, time) => { use("tube", { ...light, uMirror: 1, uDim: 1, uTurn: 0, uPart: part, uTime: time, tRay: bind(4, kit.pattern(2)), uMove: [0, 0, 0, 0], uLevel: V.tube, uHue: [1.0, 0.44, 0.05] }); show(tube); };
    // The small black hole stands upright over its place, as seen in the film.
    const card = (bright) => { use("card", { uView: R.cam.view, uAt: [300, 640, 14, 62], uPix: R.cam.pix, t: bind(0, R.mini[0].t), uBright: bright, uShow: 1 }); gl.bindVertexArray(kit.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    function sparks(V) {
      sprites.n = 0; if (R.quick) for (const f of V.flippers) sprites.add(f.x, f.y, 22, 17, 0.035, 0.066, 0.085, 0, 2, 80 * Math.cos(f.a), 80 * Math.sin(f.a), 0); // the glow of the flippers, which the still painting cannot hold
      for (const s of V.sprites) sprites.add(s.x, s.y, s.z ?? 15, s.size, s.c[0], s.c[1], s.c[2], 0, s.kind || 0, s.dx || 0, s.dy || 0, s.thin || 0.08); use("sprite", { uView: R.cam.view, uPix: R.cam.pix }); sprites.draw(); }

    // Everything on the table, into a picture with many samples. onlyStill: without anything that moves, flashes or whirls, on clear ground.
    function set_(V, time, back, onlyStill) {
      const st = R.studio; tone = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, st.ms); gl.viewport(0, 0, st.w, st.h); gl.depthMask(true); gl.clearColor(0, 0, 0, onlyStill ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      if (!onlyStill) { use("copy", { t: bind(0, back.t), uBright: 1 }); full(); } lights(V);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      use("floor", { ...light, uBall: ballAt, uTime: time, uWell: [300, 640, 2600, 22, 128, 548, 900, 20, 472, 548, 900, 20, 300, 1235, 9000, 60] }); gl.bindVertexArray(floor.v); gl.drawArrays(gl.TRIANGLE_FAN, 0, floor.n);
      // The wormhole's tunnel hangs below the glass, and what stands on the glass is mirrored in it.
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); runs(V, time, 0.075 + (onlyStill ? 0 : 0.16 * V.worm)); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); solids(V, time, -1, 0.17, onlyStill ? still : table, !onlyStill); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
      // Mouths and lamps lie in the floor.
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (!onlyStill) mouths(V, time); lampsAt(V, false);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); solids(V, time, 1, 1, onlyStill ? still : table, !onlyStill);
      gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); lampsAt(V, true);
      if (!onlyStill) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); praise(V, time); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); card(1); gl.blendFunc(gl.ONE, gl.ONE); sparks(V); }
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, st.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, st.main.f); gl.blitFramebuffer(0, 0, st.w, st.h, 0, 0, st.w, st.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    // The glow: the picture made smaller step by step, then the steps added up again from the widest to the finest.
    function glow() {
      const chain = [R.studio.main, ...R.studio.steps]; gl.disable(gl.BLEND); gl.useProgram(P.down.p); for (let i = 1; i < chain.length; i++) { const s = chain[i - 1]; into(chain[i]); set(P.down, { t: bind(0, s.t), px: [1 / s.w, 1 / s.h], cut: i === 1 ? 0.5 : 0 }); full(); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.up.p); for (let i = chain.length - 1; i > 1; i--) { const s = chain[i]; into(chain[i - 1]); set(P.up, { t: bind(0, s.t), px: [1 / s.w, 1 / s.h], w: 0.9 }); full(); } gl.disable(gl.BLEND); return chain[1];
    }

    // The rich way: every picture afresh, for strong graphics cards.
    function frame(V, time) {
      if (R.quick) { quick(V, time); return; } const st = R.studio; R.age++; shown = time;
      if (!R.back || R.age >= R.every) { R.back = space.paint(time); smallHole(R.mini[0], time, V.well); R.age = 0; }
      set_(V, time, R.back, false); const g = glow(); into(null); gl.useProgram(P.show.p); set(P.show, { t: bind(0, st.main.t), b: bind(1, g.t), uBloom: 0.085 }); full();
    }

    /* ---------- the quick way, for phones and small computers ---------- */
    // What stands still is painted once, as finely as the rich way does it, with its glow. After that a picture needs one look
    // at that painting for each point of the screen, and only the few things that move are drawn anew. The space behind is
    // painted in strips, one with each picture; two finished paintings of it fade into each other, so it never jerks.
    const restful = rest ? rest() : null; let shown = 0; // shown: the time of the picture seen last, so that the space does not jump when the size changes
    function paintStill() {
      const t0 = shown, sp = space.state, st = R.studio; R.keys = [0, 1, 2].map(() => target(sp.w, sp.h)); for (const i of [0, 1]) for (let j = 0; j < 2; j++) space.part(R.keys[i], t0, j, 2); smallHole(R.mini[0], t0, 1);
      set_({ ...restful, flippers: [] }, t0, R.keys[0], false); const g = glow(), soft = target(g.w, g.h); into(soft); gl.disable(gl.BLEND); use("copy", { t: bind(0, g.t), uBright: 1 }); full();
      set_(restful, t0, null, true); R.still = target(R.w, R.h); into(R.still); gl.disable(gl.BLEND); use("join", { tStill: bind(0, st.main.t), tGlow: bind(1, soft.t) }); full();
      bind(0, null); bind(1, null); drop(soft); st.free(); R.studio = null; R.job = 0; R.beat = 0; R.time = t0;
    }
    // The space can give way when the machine gets slower, at once and without a jump. spare: how far it should (0 not at
    // all, 1 half of its work, 2 it stands still and its dust is gone), spared: how far it has.
    let spare = 0, spared = 0; const ease = (v, at = spared) => { const had = spared; spare = v; spared = at; return had; };
    function strips(time) {
      spared += Math.max(-0.02, Math.min(0.02, spare - spared)); if (time === R.time) return; R.time = time; // without movement the space stands still
      if (spared < 1.97) { if (R.job === 0) { R.began = time; R.cut = R.parts * (spared > 0.5 ? 2 : 1); } space.part(R.keys[2], R.began, R.job, R.cut); if (++R.job >= R.cut) { R.job = 0; R.keys = [R.keys[1], R.keys[2], R.keys[0]]; } }
      const b = R.beat % 4; if (b === 0) R.small = time; smallHole(R.mini[1], R.small, 1, b, b + 1); if (++R.beat % 4 === 0) R.mini.reverse();
    }
    function quick(V, time) {
      shown = time; strips(time); const { w, h } = R; tone = 1; into(null); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); lights(V);
      use("over", { tA: bind(0, R.keys[0].t), tB: bind(1, R.keys[1].t), tStill: bind(2, R.still.t), uMix: R.job / (R.cut || R.parts) }); full();
      // Light is added so that it can never grow beyond white.
      const ADD = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.enable(gl.BLEND); ADD(); space.ride(time, { tone: 1, cover: R.still.t, behind: R.keys[1].t, scale: w / space.state.w, res: [w, h], share: 1 - spared / 2 });
      // The fixed shapes once more, but only their depth, so that a ball goes behind a rail.
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.colorMask(false, false, false, false); use("none", { uView: R.cam.view, uMirror: 1, uTurn: 0, uMove: [0, 0, 0, 0], uPart: part }); show(still); gl.colorMask(true, true, true, true); gl.depthMask(false);
      // Light that differs from the light at rest, the light of the balls, and their shadows.
      const vp = { uView: R.cam.view, uEye: R.cam.eye }; pools.n = 0; V.balls.slice(0, 4).forEach((b) => { if (b.show > 0.3 && b.y < 1130) pools.add(b.x, b.y + 3, 15, 0, 0.85 * b.show, 0, 0, 1); }); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); use("pool", vp); pools.draw();
      pools.n = 0; V.lights.forEach((l, i) => { const q = restful.lights[i], c = q && q.at[0] === l.at[0] && q.at[1] === l.at[1] ? l.c.map((v, j) => Math.max(0, v - q.c[j])) : l.c; if (c[0] + c[1] + c[2] > 0.05) pools.add(...l.at, ...c, 0); }); ADD(); use("pool", vp); pools.draw();
      if (V.worm > 0.02 || V.run[1] > 0.01) runs(V, time, 0.16 * V.worm);
      solids(V, time, -1, 0.17, falling, true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); mouths(V, time); ADD(); lampsAt(V, false, 0.01);
      gl.disable(gl.BLEND); gl.depthMask(true); solids(V, time, 1, 1, falling, true); gl.enable(gl.BLEND); gl.depthMask(false); ADD();
      if (V.parts.some((p, i) => i >= 7 && p[1] > 1.02)) { for (let i = 0; i < 16; i++) part[i * 2 + 1] = Math.max(0, part[i * 2 + 1] - 1); use("flash", { uView: R.cam.view, uMirror: 1, uTurn: 0, uMove: [0, 0, 0, 0], uPart: part, uMore: 1 }); show(flashing); }
      lampsAt(V, true, 0.01); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); praise(V, time); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); card(V.well); ADD(); sparks(V);
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); tone = 0;
    }
    return { size, frame, ease, able, space, gl, lamps, get cam() { return R && R.cam; }, get state() { return R; } };
  }
  return { create, camera, fit, lampList };
})();
if (typeof module !== "undefined") module.exports = Draw;
