/* The songs' own places in Keyboard Magician. Each one is painted once for each screen size, as three pictures: how it
   lies there asleep; the big light, which comes and goes with the song's own loudness; and the lights that wake while
   somebody plays, each with the moment at which it comes on. A picture of the screen then only mixes the three and moves
   water, mist and a few points of light, which costs about as much as the moonlit hills.
   The code is our own. It uses the small hash and noise functions of space.js (see the notice there). */
"use strict";
var Places = (() => { // var, not const: if this file ever meets an older space.js and stops here, the page can still ask for it and goes on without
  // Where the shader language promises nothing (a smooth step with its edges the wrong way round, an angle of nothing), the
  // safe forms from space.js are used throughout.
  const { QUAD, NOISE, FLAT } = Space.GLSL, HEAD = Space.GLSL.HEAD + "#define smoothstep ramp\n#define atan angle\n";
  // Lengths are in heights of the picture: x from its middle, y from its lower edge. uZoom makes things smaller on narrow
  // screens. uHor is where the horizon lies.
  const PLACE = `uniform vec2 uRes; uniform float uZoom, uHor;
`;
  const PAINT = HEAD + NOISE + FLAT + PLACE + `uniform vec2 uJit; uniform float uSeed, uVisit; uniform vec4 uMoon; uniform vec3 uHigh, uLow, uBig, uLampA, uLampB, uLampC; uniform vec4 uVar;
layout(location = 0) out vec4 oQ; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oL;
vec3 Q = vec3(0.0), B = vec3(0.0), L = vec3(0.0); float kind = 1.0, thr = 0.0, has = 0.0; // asleep; big light; the lights that wake, and when
void wake(vec3 c, float when) { L += c; thr = clamp(when, 0.0, 1.0); has = 1.0; }
float rnd(float a, float b) { return h21(vec2(a + 17.0 * uSeed, b)); }
float box(vec2 q, vec2 h) { vec2 d = abs(q) - h; return max(d.x, d.y); }
float cap(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// A net of cells: how far the nearest border is, and a number for the cell.
vec2 cells(vec2 q) {
  vec2 i = floor(q), f = q - i, mr = vec2(0.0), mg = vec2(0.0); float md = 9.0;
  for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { vec2 g = vec2(a, b), r = g + vec2(rnd(i.x + g.x, i.y + g.y), rnd(i.x + g.x + 50.0, i.y + g.y + 9.0)) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } md = 9.0;
  for (int b = -2; b <= 2; b++) for (int a = -2; a <= 2; a++) { vec2 g = mg + vec2(a, b), r = g + vec2(rnd(i.x + g.x, i.y + g.y), rnd(i.x + g.x + 50.0, i.y + g.y + 9.0)) - f, e = r - mr; if (dot(e, e) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(e))); }
  return vec2(md, rnd(i.x + mg.x + 7.0, i.y + mg.y + 77.0));
}
// Rough stone seen from the side: a height made of folds, and how much light falls on it from one side.
float folds(vec2 q) { float a = 0.5, v = 0.0, w = 1.0; for (int i = 0; i < 6; i++) { float n = 1.0 - abs(2.0 * n2(q) - 1.0); n *= n * w; w = clamp(1.6 * n, 0.0, 1.0); v += a * n; a *= 0.5; q = mat2(1.6, 1.2, -1.2, 1.6) * q + 5.3; } return v; }
float relief(vec2 q, vec2 light, float e) { return (folds(q - light * e) - folds(q + light * e)) / (2.0 * e); }
vec3 lamp(float r) { return r < 0.6 ? uLampA : r < 0.86 ? uLampB : uLampC; }
// Night sky with a few stars, thin cloud and, on some visits, a moon.
vec3 night(vec2 p, float low) {
  float y = clamp((p.y - low) / (1.02 - low), 0.0, 1.0); vec3 c = mix(uLow, uHigh, pow(y, 0.55));
  float f = fbm(vec3(p.x * 1.7 + 0.4 * p.y + 5.0 * uVisit, p.y * 6.0, 3.0 + uVisit), 5, 0.0), veil = smoothstep(0.42, 0.78, f); vec2 m = p - uMoon.xy; float d = length(m);
  vec2 s = p * 165.0, i = floor(s); float r = h21(i + 71.0 * uSeed); if (r > 0.975) { vec2 o = fract(s) - 0.5 - 0.6 * (vec2(h21(i + 3.0), h21(i + 9.0)) - 0.5); c += vec3(0.75, 0.85, 1.0) * 0.8 * pow(fract(r * 913.0), 5.0) * exp(-dot(o, o) * 60.0) * (1.0 - 0.8 * veil) * smoothstep(0.05, 0.5, y); }
  c += (uLow * 0.55 + vec3(0.30, 0.36, 0.52) * 0.09 * uMoon.w * exp(-d * 4.0)) * veil * (1.0 - 0.5 * y);
  if (uMoon.w > 0.0) { c += vec3(0.42, 0.50, 0.70) * uMoon.w * (0.055 * exp(-d * 6.0) + 0.14 * exp(-d * 26.0)); if (d < uMoon.z) { vec2 q = m / uMoon.z; float z = sqrt(max(0.0, 1.0 - dot(q, q))), sea = smoothstep(0.42, 0.62, fbm(vec3(q * 1.6 + 4.0, 2.0), 5, 0.0)); c = vec3(1.0, 0.955, 0.86) * uMoon.w * mix(0.95, 0.45, sea) * (0.5 + 0.5 * pow(z, 0.5)); } }
  B += uBig * (0.55 * exp(-3.4 * y) + 0.10 * (1.0 - y)) * (0.55 + 0.9 * veil);
  return c;
}
`;
  const FINISH = `
void main() { vec2 p = vec2(gl_FragCoord.x + uJit.x - 0.5 * uRes.x, gl_FragCoord.y + uJit.y) / uRes.y; paint(p); oQ = vec4(Q, kind); oB = vec4(B, has); oL = vec4(L, thr * has); }`;
  // Each picture. uWake 0 to 1: how far the place has woken; uBigA, uBigB: the big light's colour at the song's beginning
  // and end, already multiplied by its strength; uSong 0 to 1: how far the song has gone.
  const AIR = HEAD + PLACE + `uniform sampler2D tQ, tB, tL, tRay; uniform float uTime, uShare, uWake, uPower, uSong, uSeed; uniform vec3 uLow, uGlow, uLampA, uLampB, uLampC; uniform float uNear, uKind; uniform vec2 uShift; out vec4 o;
float kind;
float on(float t) { t = t * (0.45 + 0.55 * t); return smoothstep(t - 0.002, t + 0.05, uWake); } // the first lights come on soon
vec3 lit(vec2 p) {
  vec2 uv = vec2(p.x * uRes.y / uRes.x + 0.5, p.y); vec4 q = textureLod(tQ, uv, 0.0) * uShare, b = textureLod(tB, uv, 0.0) * uShare, l = textureLod(tL, uv, 0.0) * uShare; kind = q.a;
  return q.rgb + b.rgb * uGlow + l.rgb * on(l.a / max(b.a, 1e-4)) * (0.58 + 0.34 * uPower);
}
vec4 ray(vec2 q) { return textureLod(tRay, q, 0.0); }
`;
  const SHOWN = `
void main() { vec2 p = vec2(gl_FragCoord.x - 0.5 * uRes.x, gl_FragCoord.y) / uRes.y - uShift; o = vec4(air(p) * mix(uNear, 1.0, smoothstep(0.0, 0.26, p.y)), 1.0); }`;
  // Small lights in the air. aPos: place across and up (0 to 1), size, rhythm. uDrift: how far they go in a second, and how
  // far they wander; uSoft: how blurred; uMote: at how much waking the last one shows.
  const MOTEV = HEAD + PLACE + `uniform float uPx, uTime, uWake, uPower; uniform vec4 uDrift; uniform vec3 uMoteA, uMoteB; uniform vec4 uMote; layout(location = 0) in vec4 aPos; layout(location = 1) in vec4 aCol; out vec4 vCol;
void main() {
  float r = aPos.w, t = uTime * (0.10 + 0.12 * fract(r * 7.0)) + 60.0 * r, e = uRes.x / uRes.y; vec2 go = vec2(sin(t) + 0.5 * sin(2.3 * t + 9.0 * r), 0.7 * cos(1.2 * t + 3.0 * r)) * uDrift.z * (0.6 + 0.5 * aPos.z);
  vec2 at = vec2(fract(aPos.x + uDrift.x * uTime * (0.5 + r) / e), fract(aPos.y + uDrift.y * uTime * (0.5 + fract(r * 5.0)))); float edge = smoothstep(0.0, 0.08, at.y) * smoothstep(1.0, 0.85, at.y);
  at.y = mix(uMote.x, uMote.y, at.y); at += go * vec2(1.0 / e, 1.0); float glow = sq(0.5 + 0.5 * sin(uTime * (0.35 + 0.5 * fract(r * 13.0)) + 90.0 * r)), here = smoothstep(0.0, 0.06, uWake + 0.10 - aCol.a * uMote.z);
  gl_Position = vec4(2.0 * at - 1.0, 0.0, 1.0); gl_PointSize = max(4.0, aPos.z * uPx * uDrift.w); vCol = vec4(mix(uMoteA, uMoteB, fract(r * 31.0)), uMote.w * edge * here * (0.15 + 0.85 * glow) * (0.7 + 0.5 * uPower));
}`;
  const MOTEF = HEAD + `in vec4 vCol; out vec4 o; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float d = dot(p, p); if (d > 1.0) discard; o = vec4(vCol.rgb * vCol.a * (1.5 * exp(-d * 60.0) + 0.17 * exp(-d * 8.0) * (1.0 - d)), 1.0); }`;

  const KINDS = {
    /* ---------- a harbour town after a power cut ---------- */
    harbour: { motes: null, paint: `
const float WIDE[4] = float[4](0.026, 0.040, 0.064, 0.120), TALL[4] = float[4](0.30, 0.25, 0.21, 0.30), HAZE[4] = float[4](0.72, 0.46, 0.20, 0.03);
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, side = smoothstep(0.02, 0.80, abs(X)); vec3 mist = uLow * 1.35, bigMist = uBig * 0.36;
  if (y < 0.0) { kind = 0.0; Q = uLow * 0.20; return; }
  // The bridge in front: two towers, a deck, hanging cables with lamps that come on from the middle outwards.
  if (uVar.z > 1.5) { // the railway: arches all along the water
    float cell = fract(X / 0.105) - 0.5, cx = cell * 0.105, deck = 0.078, arch = y > 0.030 ? length(vec2(cx, y - 0.030)) - 0.040 : abs(cx) - 0.040; if (y < deck && (arch > 0.0 || y > 0.0745)) { Q = mix(vec3(0.0045, 0.0055, 0.010) * (0.7 + 0.6 * n2(vec2(X, y) * 260.0)), mist, 0.10) * (y > 0.0745 ? 1.8 : 1.0); B = uBig * (0.02 + 0.05 * smoothstep(0.004, 0.0, arch)); vec2 o = vec2(cx - 0.0525 * sign(cx), y - 0.052); float d = length(o); if (d < 0.012) wake(uLampA * (1.5 * exp(-d * d / 4.0e-6) + 0.22 * exp(-d / 0.0036)), 0.04 + 0.55 * rnd(floor(X / 0.105 + 0.5), 201.0)); return; }
    float lx = (floor(X / 0.0525) + 0.5) * 0.0525, ld = length(vec2(X - lx, y - deck - 0.022)); if (abs(X - lx) < 0.0008 && y < deck + 0.022 && y > deck) { Q = vec3(0.004); return; } if (ld < 0.009) wake(uLampB * (1.6 * exp(-ld * ld / 5.0e-6) + 0.22 * exp(-ld / 0.0028)), 0.08 + 0.74 * min(1.0, abs(lx) / 0.9));
  } else if (uVar.z > 0.5) { // the wheel on its pier
    float e = 0.5 * uRes.x / uRes.y / z, R = 0.165; vec2 c = vec2(min(0.50, e - 0.135), 0.215), q = vec2(X, y) - c; float r = length(q), a = atan(q.y, q.x) / TAU; bool steel = false; float seat = abs(fract(a * 20.0) - 0.5) / 20.0 * TAU * R;
    if (abs(r - R) < 0.0016 || abs(r - R * 0.90) < 0.0011 || r < 0.010) steel = true; if (r < R && abs(fract(a * 20.0) - 0.5) / 20.0 * TAU * r < 0.0007) steel = true; for (int m = -1; m <= 1; m += 2) if (y < c.y && y > 0.0 && abs(q.x - float(m) * 0.40 * -q.y) < 0.0030) steel = true;
    vec2 g = vec2((0.5 - abs(fract(a * 20.0 + 0.5) - 0.5)) / 20.0 * TAU * R, r - R - 0.010); if (length(g) < 0.0068) { Q = vec3(0.006, 0.007, 0.012); wake(lamp(rnd(floor(a * 20.0), 205.0)) * 0.55, 0.05 + 0.80 * fract(floor(a * 20.0) / 20.0 + 0.25)); return; }
    float bulb = (fract(a * 80.0) - 0.5) / 80.0 * TAU * R, bd = length(vec2(bulb, r - R)); if (bd < 0.0062) wake(uLampA * (1.5 * exp(-bd * bd / 2.4e-6) + 0.16 * exp(-bd / 0.0022)), 0.03 + 0.80 * fract(floor(a * 80.0) / 80.0 + 0.25)); if (r < R * 0.9 && abs(fract(a * 20.0) - 0.5) / 20.0 * TAU * r < 0.0016 && fract(r * 95.0) < 0.35) wake(uLampB * 0.7, 0.30 + 0.62 * r / R);
    if (y < 0.016 && X > c.x - 0.30) { steel = fract(X / 0.021) < 0.16 || y > 0.0105; if (!steel) { kind = 0.0; Q = uLow * 0.20; return; } } float pl = length(vec2((fract(X / 0.042) - 0.5) * 0.042, y - 0.032)); if (X > c.x - 0.30 && pl < 0.008) wake(uLampB * (1.5 * exp(-pl * pl / 4.0e-6) + 0.2 * exp(-pl / 0.0026)), 0.06 + 0.5 * rnd(floor(X / 0.042), 207.0)); if (steel) { Q = vec3(0.0038, 0.0046, 0.0095) + mist * 0.10; B = uBig * 0.03; return; }
  }
  float span = 0.36, bx = abs(X), deck = 0.050 + 0.012 * (1.0 - bx * bx * 4.0), top = 0.205; bool iron = false; if (uVar.z < 0.5) {
  if (abs(y - deck) < 0.0040 && bx < 1.6) iron = true;
  float k = floor((X + span) / (2.0 * span)), u = (X + span) / (2.0 * span) - k, cable = deck + 0.010 + (top - deck - 0.010) * sq(2.0 * u - 1.0); if (abs(k) > 0.5) cable = deck + (top - deck) * sq(1.0 - min(1.0, (bx - span) / 0.42));
  if (bx < span + 0.42) { if (abs(y - cable) < 0.0014) iron = true; float hang = abs(fract(X / 0.018) - 0.5) * 0.018; if (hang > 0.0084 && y > deck && y < cable) iron = true; }
  float leg = abs(bx - span); if (y < top + 0.012 && leg < 0.0125 && (leg > 0.0065 || abs(fract(y / 0.048) - 0.5) < 0.09)) iron = true; if (y < 0.03 && leg < 0.022) iron = true;
  float lx = (floor(X / 0.018) + 0.5) * 0.018, lb = abs(lx), lk = floor((lx + span) / (2.0 * span)), lu = (lx + span) / (2.0 * span) - lk, ly = lb < span ? deck + 0.010 + (top - deck - 0.010) * sq(2.0 * lu - 1.0) : deck + (top - deck) * sq(1.0 - min(1.0, (lb - span) / 0.42));
  if (lb < span + 0.42) { float d = length(vec2(X - lx, y - ly - 0.002)); if (d < 0.0085) { float g = 1.9 * exp(-d * d / 6.0e-6) + 0.30 * exp(-d * d / 2.2e-5); if (g > 0.02) { wake(uLampA * g, 0.10 + 0.62 * min(1.0, lb / 0.78)); } } }
  if (iron) { Q = vec3(0.0035, 0.0045, 0.010) + mist * 0.05; B = uBig * 0.015; return; } }
  // The towers, nearest first.
  for (int i = 3; i >= 0; i--) {
    float f = float(i), w = WIDE[i], c0 = floor(X / w);
    for (int j = -1; j <= 1; j++) {
      float id = c0 + float(j), r1 = rnd(id, 10.0 * f + 1.0), r2 = rnd(id, 10.0 * f + 2.0), r3 = rnd(id, 10.0 * f + 3.0), xc = (id + 0.5 + 0.4 * (r1 - 0.5)) * w, hw = w * (0.30 + 0.24 * r2), shape = i == 3 ? smoothstep(0.30, 0.75, abs(xc)) * 1.15 : 0.40 + 0.95 * side, h = TALL[i] * (0.28 + 0.95 * r3 * r3) * shape; if (h < 0.01) continue;
      float x = X - xc, v = y / h, half1 = v > 0.86 && r1 > 0.35 ? hw * 0.55 : v > 0.66 && r2 > 0.45 ? hw * 0.78 : hw; bool mast = r1 > 0.55 && abs(x) < 0.0011 * (1.0 + f) && y < h * 1.22, dome = r2 > 0.82 && y > h && length(vec2(x, y - h)) < half1 * 0.9;
      if (!(y < h && abs(x) < half1) && !mast && !dome) continue;
      float am = HAZE[i], down = exp(-y / 0.10); am += (1.0 - am) * 0.40 * down; vec3 wall = vec3(0.0045, 0.006, 0.013) * (0.8 + 0.6 * r2) + uLow * 0.05 * smoothstep(-hw, hw, x * (uMoon.x > 0.0 ? 1.0 : -1.0)); Q = mix(wall, mist * (0.55 + 0.3 * down), am * 0.8); B += bigMist * am * (0.35 + 0.65 * down);
      if (y < h && !mast) {
        float cw = (i == 3 ? 0.0092 : i == 2 ? 0.0062 : i == 1 ? 0.0046 : 0.0036), ch = cw * (r3 > 0.5 ? 1.15 : 1.5); vec2 q = vec2(x / cw + 0.5, y / ch), n = floor(q), o = fract(q) - 0.5; float a = rnd(id * 7.0 + n.x, n.y + 31.0 * f), b = h21(vec2(id * 3.0 + n.x + 90.0, n.y + 11.0 * uVisit)), many = r2 > 0.7 ? 0.62 : 0.40;
        if (abs(x) < half1 - 0.35 * cw && v < 0.97 && a < many && abs(o.x) < (r1 > 0.6 ? 0.42 : 0.27) && abs(o.y) < 0.26) { vec3 warm = lamp(fract(r3 * 7.0 + 0.23 * a)); wake(warm * (0.30 + 1.1 * b * b) * (1.0 - 0.45 * am) * (i == 3 ? 0.75 : 1.0), 0.04 + 0.62 * fract(r1 * 5.3 + 0.17 * f) + 0.30 * b); }
        // Here and there a tall sign.
        float sx = x - hw * (r1 > 0.5 ? 0.62 : -0.62); if (i > 0 && i < 3 && r3 * r3 > 0.35 && fract(r2 * 13.0) > 0.62 && v > 0.45 && v < 0.88) { float s = abs(sx); L *= step(0.004, s); if (s < 0.0032) wake((fract(r1 * 9.0) > 0.5 ? uLampC : uLampB) * 1.5, 0.35 + 0.6 * fract(r2 * 29.0)); }
      }
      if (r1 > 0.55 && r3 > 0.5) { float d = length(vec2(x, y - h * 1.22)); if (d < 0.004) wake(vec3(1.3, 0.12, 0.07) * exp(-d * d / 3.0e-6), 0.5 * r2); }
      return;
    }
  }
  // Low roofs and quay lamps along the water, then the sky.
  float roofs = 0.018 + 0.016 * rnd(floor(X / 0.016), 77.0); if (y < roofs) { Q = mix(vec3(0.004, 0.005, 0.011), mist * 0.5, 0.35); B = bigMist * 0.4; return; }
  Q = night(p, uHor);
}`, air: `
vec3 air(vec2 p) {
  float d = (uHor - p.y) / uZoom; vec3 c; if (d < 0.0) { c = lit(p); float y = -d; if (uKind > 0.5) { // on the railway a lit train goes by now and then
      if (uKind > 1.5 && y > 0.078 && y < 0.092) { float X = p.x / uZoom, run = mod(uTime * 0.050, 3.4) - 1.5, x = run - X; if (x > 0.0 && x < 0.62) { float car = fract(x / 0.0775), w = fract(x / 0.0097); c = vec3(0.007, 0.008, 0.014); if (car > 0.06 && car < 0.94 && abs(w - 0.5) < 0.33 && abs(y - 0.0865) < 0.0026) c += vec3(1.0, 0.84, 0.55) * (0.25 + 0.5 * uWake); if (car < 0.03 || car > 0.97) c *= 0.4; } if (x < 0.0 && x > -0.05 && abs(y - 0.0845) < 0.002) c += vec3(1.0, 0.95, 0.8) * exp(x * 90.0) * 0.6; } return c; }
    // cars on the bridge
    float X = p.x / uZoom, deck = 0.0575 + 0.012 * (1.0 - X * X * 4.0); if (abs(y - deck) < 0.004 && abs(X) < 0.9) { float a = fract(X * 5.0 - uTime * 0.045), b = fract(X * 6.0 + uTime * 0.052 + 0.3), up = exp(-sq((y - deck) / 0.0014)); c += up * uWake * (vec3(1.0, 0.92, 0.75) * exp(-sq((a - 0.5) * 26.0)) + vec3(1.0, 0.16, 0.08) * exp(-sq((b - 0.5) * 30.0))) * 0.9; }
    return c; }
  // The water: the town upside down, broken up by slow waves; the nearer, the longer the smears.
  float X = p.x / uZoom, far = 1.0 / (d + 0.035); vec2 w = ray(vec2(X * 0.10 * far * 0.22 + uTime * 0.0016, far * 0.055 + uTime * 0.0045)).rg - 0.5, f = ray(vec2(X * 0.34 * far * 0.2 - uTime * 0.002, far * 0.16 - uTime * 0.007)).gb - 0.5;
  float up = uHor + d * uZoom * 0.92, move = 0.012 + 0.16 * d; vec2 at = vec2(p.x + (w.x * 0.5 + f.x * 0.5) * move * uZoom, up + (w.y + f.y * 0.8) * (0.010 + 0.55 * d) * uZoom); at.y = max(at.y, uHor + 0.002);
  float s = (0.004 + 0.085 * d) * uZoom; c = 0.4 * lit(at) + 0.3 * lit(at + vec2(0.0, s)) + 0.3 * lit(at + vec2(0.0, 2.2 * s));
  float glance = 0.30 + 0.50 * exp(-d * 5.0), crest = smoothstep(0.10, 0.34, w.y + f.y); return c * glance * (0.85 + 0.5 * crest) * vec3(0.88, 0.96, 1.08) + vec3(0.0016, 0.0026, 0.0060);
}` },

    /* ---------- a glasshouse that has grown wild ---------- */
    glasshouse: { motes: { n: 46, drift: [0.004, 0.006, 0.030, 15], a: [1.0, 0.86, 0.50], b: [0.70, 1.0, 0.72], band: [0.04, 0.95], wake: 0.9, bright: 0.55 }, paint: `
// One looks along the inside of the glasshouse. For a point of the picture: how far away the wall is that is seen there, and
// where on the wall it is, measured from the floor upwards.
const float FLOOR = 0.92, SPRING = 0.10, FOCUS = 1.0;
vec3 hall(vec2 q) {
  float w = abs(q.x), k = 0.0, v = 0.0; if (w > 1e-5) { float yh = q.y / w; if (yh < SPRING) { k = 1.0 / w; v = yh + FLOOR; } }
  if (k == 0.0) { float r = max(dot(q, q), 1e-9); k = (SPRING * q.y + sqrt(max(0.0, sq(SPRING * q.y) + r * (1.0 - SPRING * SPRING)))) / r; vec2 h = q * k; v = FLOOR + SPRING + atan(h.y - SPRING, abs(h.x)); }
  if (q.y < 0.0) { float kf = FLOOR / -q.y; if (kf < k) { k = kf; v = -(1.0 - w * k); } } // below 0: on the floor, so far from the wall
  return vec3(FOCUS * k, v, q.x < 0.0 ? -1.0 : 1.0);
}
float leaf(vec2 q, float s) { q /= s; float w = 0.42 * sqrt(max(0.0, 1.0 - q.y * q.y)) * (1.0 - 0.35 * q.y); return abs(q.y) < 1.0 ? smoothstep(1.0, 0.75, abs(q.x) / max(w, 1e-3)) : 0.0; }
void paint(vec2 p) {
  float size = 0.60 * mix(1.0, 0.62, smoothstep(1.2, 0.6, uRes.x / uRes.y)); vec2 eye = vec2(0.0, uHor), q = (p - eye) / size; vec3 h = hall(q); float Z = h.x, v = h.y, sd = h.z, top = FLOOR + SPRING + 1.5708, fog = 1.0 - exp(-Z * 0.115), bay = 0.62;
  float back = 7.4; vec3 mist = uLow * 0.95;
  // Behind the glass: the night, and the dark tops of trees.
  vec3 sky = night(p, uHor - 0.35); float tree = uHor - 0.10 * uZoom + (0.16 * fbm(vec3(p.x * 5.0 / uZoom, 2.0, uSeed), 5, 0.0) + 0.06 * fbm(vec3(p * 38.0 / uZoom, uSeed), 4, 0.0)) * uZoom * (0.8 + 1.4 * abs(p.x)); if (p.y < tree) { sky = mix(vec3(0.003, 0.0055, 0.008), mist, 0.18); B *= 0.12; }
  if (Z > back) { // the far wall: a tall window with a fan of ribs
    vec2 e = q * back / FOCUS; float r = length(e - vec2(0.0, SPRING)), a = atan(e.y - SPRING, e.x), rib = e.y > SPRING ? min(abs(fract(a / 0.3927 + 0.5) - 0.5) * 0.3927 * r, min(abs(r - 0.5), abs(r - 0.93))) : min(abs(fract(e.x / 0.33 + 0.5) - 0.5) * 0.33, abs(fract(e.y / 0.36) - 0.5) * 0.36);
    Q = sky * 1.7 + mist * 0.5; B = B * 1.5 + uBig * 0.35; if (rib < 0.028) { Q = vec3(0.006, 0.009, 0.012); B = uBig * 0.02; } return;
  }
  float rz = Z / bay, ri = floor(rz + 0.5), dz = (rz - ri) * bay, seed = rnd(ri, 5.0 + sd), lat = Z * 0.011;
  if (v < 0.0) { // the floor: worn flags, wet in places, with the light of the glass in them
    vec2 s = vec2(-v * 4.0, Z * 3.4), i = floor(s + vec2(0.0, 0.5 * mod(floor(s.x), 2.0))), g = fract(s + vec2(0.0, 0.5 * mod(floor(s.x), 2.0))); float gap = 2.6 * min(min(g.x, 1.0 - g.x), min(g.y, 1.0 - g.y)), stone = 0.6 + 0.7 * h21(i + uSeed), wet = smoothstep(0.42, 0.62, fbm(vec3(-v * 2.0, Z * 0.8, uSeed + 4.0), 4, 0.0));
    Q = mix(uLow * (0.10 + 0.16 * wet) * stone * smoothstep(0.02, 0.09, gap), mist * 0.45, fog); B = uBig * (0.05 + 0.20 * wet) * stone * smoothstep(0.0, 0.1, gap) * exp(-Z * 0.05);
  } else {
    // Iron: a strong rib at every bay, thin bars between, and rails along the wall.
    float thin = abs(fract(rz * 3.0 + 0.5) - 0.5) / 3.0 * bay, rail = min(min(abs(v - 0.30), abs(v - FLOOR)), min(abs(v - FLOOR - SPRING - 0.62), abs(v - FLOOR - SPRING - 1.20)));
    float edge = min(abs(dz) - 0.030 - 0.02 * exp(-v * 3.0), min(thin - 0.0065, rail - 0.011)), pane = h21(vec2(floor(rz * 3.0 + 0.5) * 7.0 + sd, floor(v / 0.31) + 13.0 * uSeed)); bool broken = pane > 0.90;
    if (v < 0.30) { Q = mix(vec3(0.010, 0.012, 0.015) * (0.6 + 0.8 * fbm(vec3(Z * 6.0, v * 14.0, 2.0), 4, 0.0)), mist * 0.6, fog); B *= 0.0; B += uBig * 0.03; } // a low wall
    else { Q = sky * (broken ? 1.25 : 0.70 + 0.30 * pane) + (broken ? vec3(0.0) : uLow * 0.16 * pow(fbm(vec3(Z * 2.0, v * 3.0, 6.0), 4, 0.0) * 1.5, 3.0)); B *= broken ? 1.1 : 0.65 + 0.45 * pane; Q = mix(Q, mist, 0.55 * fog); }
    if (edge < 0.0) { float round1 = clamp(1.0 + edge / 0.03, 0.0, 1.0); Q = mix(vec3(0.0035, 0.0055, 0.0065) + uLow * 0.22 * pow(round1, 5.0) * step(0.0, dz), mist * 0.75, fog * 0.9); B = uBig * (0.02 + 0.16 * pow(round1, 6.0)) + uBig * 0.10 * fog; }
    float nearer = exp(-Z * 0.18) * smoothstep(0.35, 1.7, Z);
    // Vines climb the ribs, or hang down from the roof. Every leaf and flower wakes when the vine has grown that far.
    if (uVar.z > 0.5) v = top - v;
    for (int n = 0; n < (uVar.z > 0.5 ? 3 : 2); n++) {
      float fn = float(n), s2 = rnd(ri + 40.0 * fn, 8.0 + sd), amp = n == 0 ? 0.060 : n == 1 ? 0.13 : 0.19, cx = amp * sin(v * (5.0 + 3.0 * s2) + 6.28 * s2) + 0.05 * (n1(v * 6.0 + 9.0 * s2, 3.0) - 0.5), grow = 0.02 + (0.72 + 0.25 * s2) * v / top, dv = dz - cx, reach = (uVar.z > 0.5 ? 0.42 + 0.42 * s2 : 0.72 + 0.5 * s2) * top; if (v > reach) continue;
      float stem = abs(dv); if (stem < 0.0075) wake(vec3(0.05, 0.16, 0.10) * (0.5 + nearer), grow);
      float step1 = 0.052; float c0 = floor(v / step1);
      for (int m = -1; m <= 1; m++) { float id = c0 + float(m), a = rnd(id + 31.0 * fn, ri + 7.0 * sd), b = rnd(id + 57.0 * fn, ri * 3.0 + 5.0 * sd), vv = (id + 0.5) * step1, ss = mod(id, 2.0) < 0.5 ? -1.0 : 1.0, cc = amp * sin(vv * (5.0 + 3.0 * s2) + 6.28 * s2) + 0.05 * (n1(vv * 6.0 + 9.0 * s2, 3.0) - 0.5), sz = 0.026 + 0.026 * a; vec2 o = turn(ss * (0.9 + 0.7 * b)) * vec2(dz - cc - ss * sz * 0.9, v - vv);
        float lf = leaf(o, sz); if (lf > 0.0) { float vein = 1.0 - 0.45 * exp(-abs(o.x) * 260.0); L = vec3(0.0); wake(mix(vec3(0.012, 0.075, 0.048), vec3(0.055, 0.170, 0.075), b) * lf * vein * (0.10 + 1.0 * nearer), 0.02 + (0.72 + 0.25 * s2) * vv / top + 0.02); }
        if (a > 0.66) { // a flower with five petals
          vec2 fo = vec2(dz - cc + ss * 0.030, v - vv - 0.012); float r = length(fo), an = atan(fo.y, fo.x) + 6.28 * b, big = 0.030 + 0.026 * b, pet = big * (0.62 + 0.38 * abs(cos(2.5 * an))); if (r < pet) { vec3 col = lamp(fract(s2 * 3.7 + 0.2 * b)); L = vec3(0.0); wake(mix(col, vec3(1.0, 0.95, 0.8), exp(-r / big * 5.0)) * (0.16 + 0.60 * smoothstep(0.0, 1.0, r / pet) * (0.75 + 0.25 * cos(5.0 * an))) * (0.16 + 0.80 * nearer), 0.10 + (0.76 + 0.16 * s2) * vv / top); } }
      }
    }
    // Ferns and tall grass along the foot of the wall.
    if (uVar.z > 0.5) v = top - v;
    float fern = 0.17 + 0.42 * fbm(vec3(Z * 3.2, sd * 3.0, uSeed), 4, 0.0) * (0.5 + rnd(floor(Z * 2.0), 3.0 + sd)); for (int m = 0; m < 3; m++) { float fm = float(m), w = 0.030, id = floor(Z / w + 0.33 * fm), a = rnd(id, 61.0 + fm + sd), ht = fern * (0.45 + 0.75 * a), bend = (a - 0.5) * 0.16 * sq(v / ht), cx = (id + 0.5 - 0.33 * fm) * w + bend; if (v < ht && abs(Z - cx) < 0.0115 * (1.0 - v / ht) + 0.001) { Q = mix(vec3(0.0025, 0.007, 0.0055) * (0.6 + 1.2 * v / ht), mist * 0.5, fog); B = uBig * 0.05 * v / ht; L = vec3(0.0); wake(vec3(0.010, 0.046, 0.027) * (0.2 + 1.1 * v / ht) * (0.10 + nearer), 0.30 * a); break; } }
  }
}`, air: `
vec3 air(vec2 p) {
  vec3 c = lit(p); vec2 q = p - vec2(0.0, uHor); float a = atan(q.x, abs(q.y) + 0.15), r = length(q);
  // Slow shafts of light from the far window, only as strong as the song.
  float beam = smoothstep(0.42, 0.80, 0.6 * ray(vec2(a * 0.55 + uTime * 0.0012, 0.31)).r + 0.4 * ray(vec2(a * 1.3 - uTime * 0.0017, 0.62 + 0.03 * r)).g); return c + uGlow * beam * 0.10 * exp(-r * 1.5) * smoothstep(0.02, 0.2, r);
}` },

    /* ---------- a frozen lake under the northern lights ---------- */
    lake: { motes: { n: 60, drift: [0.012, -0.018, 0.020, 7], a: [0.80, 0.90, 1.0], b: [0.62, 0.78, 1.0], band: [0.0, 1.0], wake: 0.3, bright: 0.40 }, paint: `
float crest(float x, int i) { float f = float(i), v = 0.0, a = 0.55; x = x * (1.25 + 0.55 * f) + 3.7 * uSeed + 9.0 * f; for (int k = 0; k < 7; k++) { float n = 1.0 - abs(2.0 * n1(x, 3.0 + f + float(k)) - 1.0); v += a * (k < 2 ? n : n - 0.5); a *= 0.47; x = x * 2.13 + 1.7; } return v; }
float ridge(float X, int i) { float side = smoothstep(0.0, 0.62, abs(X - 0.05)); return (i == 0 ? 0.40 : i == 1 ? 0.27 : 0.125) * uVar.x * (0.30 + 0.80 * side) * crest(X, i) + 0.004; }
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, sun = uMoon.x > 0.0 ? 1.0 : -1.0; vec3 mist = uLow * 0.95;
  if (y < 0.0) { // the ice, with frozen cracks that light up from within
    kind = 0.0; float d = -y, far = 1.0 / (d + 0.050) + 1.6 * smoothstep(0.25, 0.9, d); vec2 g = vec2(X * far, far) * 0.62; vec2 warp = 0.30 * (vec2(n2(g * 1.3), n2(g * 1.3 + 40.0)) - 0.5); vec2 c = cells(g * 0.75 + warp), c2 = cells(g * 2.1 + warp * 2.0 + 30.0); float w = 0.006 + 0.0011 * far, snow = smoothstep(0.46, 0.70, fbm(vec3(g * vec2(0.9, 1.6), uSeed), 5, 0.0)), clear1 = 1.0 - 0.8 * snow, away = exp(-d * 3.0);
    Q = uLow * (0.10 + 0.14 * away) + uLow * 0.55 * snow * (0.35 + 0.65 * away) + vec3(0.30, 0.42, 0.60) * clear1 * (0.10 * exp(-sq(c.x / w)) + 0.035 * exp(-sq(c2.x / (w * 1.6)))); B = uBig * (0.05 + 0.22 * snow) * (0.3 + 0.7 * away);
    float deep = 0.70 * exp(-sq(c.x / (w * 1.3))) + 0.16 * exp(-c.x / (w * 7.0)); deep *= clear1 * (0.55 + 0.45 * c.y) * ramp(1.0, 0.42, d); if (deep > 0.012) wake(mix(uLampA, uLampB, c.y) * deep * 0.85, 0.10 + 0.55 * c.y + 0.30 * smoothstep(0.0, 0.42, d)); return;
  }
  // A path of lanterns up the nearest slopes on both sides.
  for (int s = 0; s < 2; s++) { float sg = s == 0 ? -1.0 : 1.0, r = rnd(3.0, float(s)), x0 = sg * (0.52 + 0.10 * r); if (abs(X - x0) > 0.20 || y > 0.27) continue;
    for (int k = 0; k < 24; k++) { float t = (float(k) + 0.5) / 24.0, tr = abs(fract(t * 2.6 + r) * 2.0 - 1.0) * 2.0 - 1.0; vec2 at = vec2(x0 + tr * 0.115 * (1.0 - 0.62 * t) + 0.05 * sg * t, 0.0); at.y = min(0.006 + 0.215 * t * uVar.x, ridge(at.x, 1) * 0.93); float q = length(vec2(X, y) - at); if (q < 0.016) { float g = 1.9 * exp(-q * q / 3.2e-6) + 0.24 * exp(-q * q / 2.6e-5); if (g > 0.02) wake(uLampC * g, 0.03 + 0.80 * t + 0.08 * float(s)); } } }
  for (int i = 2; i >= 0; i--) {
    float h = ridge(X, i); if (i == 2) { float tr = floor(X / 0.0052), hh = 0.017 * (0.35 + rnd(tr, 5.0)); float v = clamp((y - h + 0.004) / hh, 0.0, 1.0); if (v < 1.0 && abs(fract(X / 0.0052) - 0.5) < 0.46 * (1.0 - v)) h = max(h, y + 1e-4); } if (y > h) continue;
    float f = float(i), t = (h - y) / max(h, 0.02), am = i == 0 ? 0.52 : i == 1 ? 0.26 : 0.06; vec2 q = vec2(X * (5.0 + 2.0 * f) + (h - y) * 5.0 * sun * 0.5, y * (4.0 + 2.0 * f) + 11.0 * f + uSeed); float lit1 = clamp(0.40 + 0.20 * relief(q, vec2(sun, 0.7), 0.05) + 0.03 * (ridge(X - 0.004, i) - ridge(X + 0.004, i)) / 0.008 * sun, 0.0, 1.0);
    float snow = smoothstep(uVar.y, uVar.y + 0.22, 0.75 - 0.55 * t + 0.55 * (folds(q * 1.7) - 0.4) + 0.12 * f) * (i == 2 ? 0.25 : 1.0); vec3 rock = vec3(0.010, 0.014, 0.024), white = vec3(0.17, 0.22, 0.34);
    Q = mix(mix(rock, white, snow) * (0.22 + 0.95 * lit1 * lit1), mist * (0.45 + 0.3 * t), am + (1.0 - am) * 0.55 * ramp(0.055, 0.0, y)); B = uBig * mix(0.05, 0.30, snow) * (0.25 + 0.75 * lit1); kind = 0.5;
    if (i > 0) return; return;
  }
  Q = night(p, uHor); L = vec3(0.0); has = 0.0; kind = 1.0;
}`, air: `
// Curtains of light: a sharp lower edge that wanders, fine rays upwards, green below and violet above.
vec3 lights(vec2 q) {
  vec3 s = vec3(0.0); float X = q.x / uZoom, y = (q.y - uHor) / uZoom;
  for (int i = 0; i < 3; i++) { float f = float(i), t = uTime * (0.0011 + 0.0005 * f) * (i == 1 ? -1.0 : 1.0); vec4 a = ray(vec2(X * 0.13 + 0.31 * f + t, 0.17 + 0.29 * f + uTime * 0.0007)); float foot = 0.30 + 0.115 * f + 0.34 * (a.a - 0.5) + 0.10 * sin(X * 2.2 + 2.0 * f + uTime * 0.02), h = y - foot; if (h < -0.03) continue;
    float rays = ray(vec2(X * 0.75 + 0.8 * a.a + 0.4 * f - t * 3.0, 0.4 + 0.2 * f)).g, band = smoothstep(0.38, 0.62, a.r), up = smoothstep(-0.03, 0.012, h) * exp(-max(h, 0.0) / (0.10 + 0.17 * rays)); s += mix(uLampA, uLampC * vec3(0.55, 0.40, 1.0) + vec3(0.12, 0.0, 0.30), smoothstep(0.02, 0.30, h)) * band * up * (0.25 + 1.2 * rays * rays) * (1.0 - 0.22 * f); }
  return s * s * 0.55 / (0.35 + s) * (0.045 + 1.10 * uPower);
}
vec3 air(vec2 p) {
  vec3 c = lit(p); float k = kind; if (p.y > uHor) return c + lights(p) * smoothstep(0.70, 1.0, k);
  float d = uHor - p.y; vec2 r = ray(vec2(p.x * 0.6 / (d + 0.1), 0.5 / (d + 0.1))).rg - 0.5; return c + lights(vec2(p.x + r.x * 0.05, uHor + d * 1.15 + 0.05 * uZoom + r.y * 0.10)) * 0.30 * exp(-d * 1.1);
}` },

    /* ---------- a fire mountain ---------- */
    mountain: { motes: { n: 80, drift: [0.004, 0.030, 0.020, 8], a: [1.0, 0.55, 0.16], b: [1.0, 0.32, 0.10], band: [0.05, 0.95], wake: 0.8, bright: 0.75 }, paint: `
const float WIDTH = 0.36, BEND = 0.86;
float cone(float X, float top) { float w = 1.0 + 0.16 * (n1(X * 3.1 + uSeed, 4.0) - 0.5); return top * exp(-pow(max(abs(X) - 0.022, 0.0) / (WIDTH * w * uVar.x), BEND)) - 0.012 * top * smoothstep(0.024, 0.0, abs(X)) * (1.0 + 0.6 * n1(X * 160.0, 2.0)); }
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, top = (0.872 - uHor) / z; vec3 mist = uLow * 0.95, HOT = uLampA, DEEP = uLampB;
  // Black pillars of basalt at both sides, close by.
  float e = 0.5 * uRes.x / uRes.y / z; for (int k = 0; k < 7; k++) { float f = float(k), w = 0.050 - 0.0035 * f, at = e - 0.012 - 0.041 * f; for (int s = 0; s < 2; s++) { float sg = s == 0 ? -1.0 : 1.0, r = rnd(f, 21.0 + float(s)), x = X * sg - at, h = (0.46 - 0.070 * f) * (0.55 + 0.75 * r) * uVar.y - 0.06; if (e < 0.62) h *= 0.55; float yy = y + uHor / z; float cap1 = h + 0.10 + 0.25 * x; if (abs(x) < w * 0.5 && yy < cap1) {
      float u = x / w + 0.5, face = u < 0.36 ? 0.55 : u < 0.72 ? 1.0 : 0.35, crack = abs(fract(yy / (0.11 + 0.05 * r) + r) - 0.5); Q = vec3(0.0065, 0.0055, 0.0075) * face * (0.7 + 0.6 * n2(vec2(x, yy) * 60.0)) * (crack > 0.485 ? 0.3 : 1.0); B = uBig * 0.045 * (sg * X > 0.0 ? smoothstep(0.55, 0.0, u) : 0.0) + uBig * 0.02 * face; float seam = min(min(u, abs(u - 0.36)), min(abs(u - 0.72), 1.0 - u)); if (seam < 0.05 && crack < 0.485) { float n = n2(vec2(f * 9.0 + sg, yy * 9.0)); if (n > 0.60) wake(mix(DEEP, HOT, 0.4) * 0.34 * smoothstep(0.05, 0.0, seam) * smoothstep(0.60, 0.82, n), 0.30 + 0.6 * yy + 0.2 * r); } return; } } }
  if (y < 0.0) { // cooled lava, still burning in its cracks
    kind = 0.0; float d = -y, far = 1.0 / (d + 0.050) + 1.6 * smoothstep(0.25, 0.9, d); vec2 g = vec2(X * far, far) * 0.72, warp = 0.34 * (vec2(n2(g * 1.7), n2(g * 1.7 + 40.0)) - 0.5) + 0.10 * (vec2(n2(g * 6.0), n2(g * 6.0 + 40.0)) - 0.5); vec2 c = cells(g + warp); float w = 0.020 + 0.0012 * far, hump = smoothstep(0.0, 0.35, c.x), rough = folds(g * 2.2);
    Q = mix(vec3(0.0085, 0.0070, 0.0090) * (0.35 + 0.9 * rough) * (0.35 + 0.65 * hump), mist * 0.55, exp(-d * 11.0) * 0.8); B = uBig * (0.10 * hump * (0.4 + rough) * exp(-d * 2.2) + 0.10 * exp(-d * 14.0));
    float hot = (1.05 * exp(-sq(c.x / w)) + 0.22 * exp(-c.x / (w * 3.0))) * smoothstep(0.30, 0.62, n2(g * 0.6 + 9.0 * uSeed) + 0.18); float away1 = length(vec2(X * 0.5, 0.35 / (d + 0.14))), wave = abs(fract(away1 * 3.2) - 0.5) / 3.2; if (uVar.z > 1.5) hot = 0.85 * exp(-sq(wave / (0.006 + 0.010 * d))) + 0.13 * exp(-wave / 0.03); hot *= ramp(1.0, 0.42, d); if (hot > 0.012) wake(mix(DEEP, HOT, clamp(hot, 0.0, 1.0)) * hot, uVar.z > 1.5 ? 0.30 + 0.60 * clamp(1.0 - away1 / 2.6, 0.0, 1.0) : 0.16 + 0.42 * c.y + 0.34 * smoothstep(0.0, 0.5, d)); return;
  }
  if (uVar.z > 0.5 && uVar.z < 1.5) { // a mountain of stone pillars; the fire climbs between them
    for (int r = 2; r >= 0; r--) { float fr = float(r), w = 0.030 + 0.010 * fr, id = floor(X / w + 0.37 * fr), x = fract(X / w + 0.37 * fr), n = rnd(id, 211.0 + fr), xc = (id + 0.5 - 0.37 * fr) * w, h = top * (1.0 - 0.27 * fr) * exp(-pow(abs(xc) / (0.44 + 0.13 * fr), 1.35)) * (0.74 + 0.30 * n) + 0.008 * (0.5 - x) * (n - 0.5); if (y > h) continue;
      float face = x < 0.30 ? 0.50 : x < 0.74 ? 1.0 : 0.34, up = y / top, seam = min(min(x, 1.0 - x), min(abs(x - 0.30), abs(x - 0.74)) + 0.05) * w, ring = abs(fract(y / (0.055 + 0.03 * n) + n) - 0.5), am = 0.34 - 0.13 * fr; Q = mix(mix(vec3(0.0070, 0.0085, 0.0125), uLow * 0.55, 0.40) * face * (0.7 + 0.7 * n2(vec2(X, y) * 90.0)) * (ring > 0.482 ? 0.45 : 1.0) * (y > h - 0.006 ? 2.2 : 1.0), mist, am * (0.4 + 0.6 * ramp(0.30, 0.0, y))); B = uBig * (0.05 * face + 0.20 * am + (y > h - 0.006 ? 0.18 : 0.0));
      float vein = smoothstep(0.30, 0.62, n1(y * 13.0 + 31.0 * id, 6.0 + fr)), g = (1.1 * exp(-sq(seam / 0.0011)) + 0.24 * exp(-seam / 0.0034)) * vein * step(0.12 + 0.15 * fr, n + 0.25); if (g > 0.015) wake(mix(DEEP, HOT, clamp(g, 0.0, 1.0)) * g, 0.04 + 0.78 * up * (1.0 + 0.27 * fr) + 0.14 * n); return; }
    Q = night(p, uHor); float r = length(vec2(X, y - 0.55 * top)); B = B * 0.7 + uBig * 0.24 * exp(-r * 3.0); L *= 0.0; has = 0.0; return;
  }
  float h = cone(X, top); 
  if (uVar.z > 1.5 && y < h) { // the rings
    float t = 1.0 - y / top, bow = t + 0.035 * cos(X * 5.0) + 0.028 * (n1(X * 9.0 + 4.0, 3.0) - 0.5), k = bow * 17.0, ring = abs(fract(k) - 0.5) / 17.0 * top, id = floor(k), w = 0.0012 + 0.0022 * t, g = 1.1 * exp(-sq(ring / w)) + 0.17 * exp(-ring / (w * 3.6)); g *= 0.35 + 0.65 * smoothstep(0.25, 0.6, n1(X * 14.0 + 5.0 * id, id)); float lit1 = clamp(0.42 + 0.17 * relief(vec2(X * 5.0, y * 3.2 + abs(X) * 3.0 + uSeed), vec2(0.9, 0.5), 0.05), 0.0, 1.0);
    Q = mix(mix(vec3(0.0085, 0.0075, 0.0105), uLow * 0.55, 0.45) * (0.20 + 1.35 * lit1 * lit1), mist * 0.75, 0.55 * ramp(0.11, 0.0, y) + 0.14); B = uBig * (0.055 * lit1 + 0.42 * exp(-t * 9.0) * lit1 + 0.05); if (g > 0.012) wake(mix(DEEP, HOT, clamp(g, 0.0, 1.0)) * g * 0.9, 0.03 + 0.056 * id); return;
  }
  if (y < h) {
    float t = 1.0 - y / top; vec2 q = vec2(X * 5.0, y * 3.2 + abs(X) * 3.0 + uSeed); float lit1 = clamp(0.42 + 0.17 * relief(q, vec2(uMoon.x > 0.0 ? 0.9 : -0.9, 0.5), 0.05), 0.0, 1.0), fogy = 0.55 * ramp(0.11, 0.0, y) + 0.14;
    Q = mix(mix(vec3(0.0085, 0.0075, 0.0105), uLow * 0.55, 0.45) * (0.20 + 1.35 * lit1 * lit1), mist * 0.75, fogy); B = uBig * (0.055 * lit1 + 0.42 * exp(-t * 9.0) * lit1 + 0.10 * fogy);
    // Streams of lava. They run down the mountain as it wakes.
    float wide = WIDTH * uVar.x * pow(max(0.0, -log(max(y / top, 1e-3))), 1.0 / BEND) + 0.020;
    for (int k = 0; k < 11; k++) { float f = float(k), r = rnd(f, 41.0), r2 = rnd(f, 43.0), a = (f + 0.25 + 0.5 * r) / 11.0 * 2.0 - 1.0, len = 0.45 + 0.55 * r2, born = k % 3 == 0 ? 0.0 : 0.05 + 0.40 * r; if (t < born || t > len) continue;
      float x = a * wide * (0.62 + 0.38 * smoothstep(born, born + 0.4, t)) + 0.030 * (n1(t * 9.0 + 7.0 * f, 5.0) - 0.5) + 0.010 * (n1(t * 34.0 + 7.0 * f, 6.0) - 0.5), w = (0.0016 + 0.0042 * t * r2 + 0.0012 * n1(t * 60.0, f)) * (1.0 - 0.7 * smoothstep(len - 0.12, len, t)), q1 = abs(X - x), g = 1.25 * exp(-sq(q1 / w)) + 0.17 * exp(-q1 / (w * 4.0)); if (g > 0.015) { float when = 0.03 + 0.80 * t / 1.0 * (0.75 + 0.45 * r) + 0.10 * r2; wake(mix(DEEP, HOT, clamp(g, 0.0, 1.0)) * g, has > 0.0 ? min(thr, when) : when); } }
    return;
  }
  Q = night(p, uHor); vec2 m = vec2(X, y - top); float r = length(m); B = B * 0.45 + uBig * (0.60 * exp(-r * 7.0) + 0.16 * exp(-r * 2.4)); kind = 1.0;
}`, air: `
vec3 air(vec2 p) {
  vec3 c = lit(p); float X = p.x / uZoom, y = (p.y - 0.872) / uZoom; if (kind > 0.7 && y > -0.03 && uKind != 1.0) { // the plume over the crater, lit from below
    float up = max(y + 0.02, 0.0), lean = 0.55 * up * up + 0.10 * up, w = 0.020 + 0.42 * up, x = (X - lean * (uSeed > 7.5 ? -1.0 : 1.0)) / w; float n = 0.6 * ray(vec2(x * 0.055 + 0.3, up * 0.42 - uTime * 0.0042)).r + 0.4 * ray(vec2(x * 0.13 + 0.7, up * 0.95 - uTime * 0.0075)).g, body = exp(-x * x * 1.1) * smoothstep(0.36, 0.66, n) * smoothstep(0.0, 0.02, y + 0.02);
    c = mix(c, uGlow * (0.10 + 0.95 * exp(-up * 6.0)) + vec3(0.010, 0.009, 0.013), body * (0.55 + 0.3 * uPower) * exp(-up * 1.2)); }
  return c;
}` },

    /* ---------- above the clouds ---------- */
    clouds: { motes: null, paint: `
const float DOWN[6] = float[6](0.42, 0.285, 0.175, 0.095, 0.040, 0.004), HIGH[6] = float[6](0.150, 0.125, 0.095, 0.062, 0.036, 0.018), FAST[6] = float[6](1.5, 2.1, 3.0, 4.4, 6.6, 10.0);
float puffs(vec2 q) { float a = 0.5, v = 0.0; for (int i = 0; i < 6; i++) { v += a * abs(2.0 * n2(q) - 1.0); a *= 0.5; q = mat2(1.6, 1.2, -1.2, 1.6) * q + 3.1; } return clamp(1.75 * v - 0.12, 0.0, 1.0); }
float top1(float X, int i) { float f = float(i), x = X * FAST[i] + 13.0 * f + 3.0 * uSeed, big = n1(x * 0.55, 30.0 + f), tower = smoothstep(0.55, 0.95, n1(x * 0.42 + 5.0, 50.0 + f)); return -DOWN[i] + HIGH[i] * (0.9 * big + uVar.x * 1.5 * tower * smoothstep(0.15, 0.6, abs(X)) - 0.3 + 0.62 * (puffs(vec2(x * 1.7, f * 7.0)) - 0.5)); }
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, sun = uMoon.x > 0.0 ? 1.0 : -1.0, e = 0.5 * uRes.x / uRes.y / z; vec3 mist = uLow * 0.95;
  // Balloons at their ropes, dark until somebody plays them awake.
  if (uVar.z > 1.5) for (int k = 0; k < 30; k++) { float f = float(k), a1 = fract(rnd(f, 65.0) + 0.37 * uVisit), a2 = fract(rnd(f, 66.0) + 0.61 * uVisit), sg = k % 2 == 0 ? -1.0 : 1.0, S = 0.0065 + 0.019 * sq(1.0 - f / 30.0); vec2 at = vec2(sg * mix(0.19, e - S, fract(a1 + f * 0.382)), mix(0.02, (0.96 - uHor) / z, fract(a2 + f * 0.618))), q = turn(0.16 * (a1 - 0.5)) * (vec2(X, y) - at) / S; float when = 0.02 + 0.031 * float((k * 7) % 30); if (abs(q.x) > 3.0 || abs(q.y) > 3.4) continue;
    float w = 0.74 + 0.20 * q.y * (1.0 - 0.45 * q.y), side = abs(q.x) / w; if (abs(q.y) < 1.15 && side < 1.0) { float round1 = sqrt(1.0 - side * side), cap1 = smoothstep(1.15, 0.95, q.y); Q = vec3(0.012, 0.009, 0.012) + uLow * 0.12; B = uBig * 0.10; L = vec3(0.0); wake(mix(uLampA * uLampA, vec3(1.0, 0.80, 0.45), 0.35 + 0.45 * smoothstep(0.2, -1.1, q.y)) * (0.34 + 0.75 * smoothstep(0.9, -1.0, q.y)) * (0.6 + 0.4 * round1) * cap1, when); return; } float d = length(q); if (has == 0.0) wake(uLampA * 0.10 * exp(-(d - 0.9) * 1.7), when); }
  else for (int k = 0; k < (uVar.z > 0.5 ? 0 : 14); k++) { float f = float(k), r1 = fract(rnd(f, 61.0) + 0.37 * uVisit), r2 = fract(rnd(f, 62.0) + 0.61 * uVisit), r3 = fract(rnd(f, 63.0) + 0.17 * uVisit), sg = k % 2 == 0 ? -1.0 : 1.0, near = sq(1.0 - f / 14.0), R = 0.012 + 0.046 * near; vec2 at = vec2(sg * mix(0.20 + 0.10 * near, e - 0.4 * R, 0.10 + 0.88 * fract(r1 + f * 0.382)), mix(0.04, (0.93 - uHor) / z, 0.04 + 0.86 * fract(r2 + f * 0.618))); if (e < 0.62) at.y = mix(at.y, 0.32, 0.25);
    vec2 q = (vec2(X, y) - at) / R; if (abs(q.x) > 1.05 || q.y > 1.05 || q.y < -1.95) continue; float w = q.y > -0.25 ? sqrt(max(0.0, 1.0 - q.y * q.y * 0.98)) : mix(0.17, 0.968, pow(clamp((q.y + 1.28) / 1.03, 0.0, 1.0), 0.80)); float body = q.y > -1.28 ? abs(q.x) / max(w, 1e-3) : 9.0;
    if (body < 1.0) { float a = asin(clamp(q.x / w, -1.0, 1.0)), gore = abs(fract(a * 2.55 + 0.5) - 0.5) * 2.0, seam = smoothstep(0.0, 0.10, gore), stripe = mod(floor(a * 2.55 + 0.5), 2.0) > 0.5 ? 1.0 : 0.0, belt = smoothstep(0.03, 0.0, abs(q.y - 0.18) - 0.10); vec3 one = lamp(fract(r3 * 5.0)), two = mix(vec3(1.0, 0.86, 0.62), lamp(fract(r3 * 5.0 + 0.45)), 0.45), col = mix(one, two, max(stripe * 0.75, belt)); float inside = 0.30 + 0.95 * exp(-dot(q - vec2(0.0, -0.95), q - vec2(0.0, -0.95)) * 0.60), round1 = sqrt(max(0.0, 1.0 - body * body));
      Q = vec3(0.007, 0.009, 0.018) * (0.6 + 0.6 * seam) + uLow * 0.55 * pow(1.0 - round1, 2.0) * step(0.0, q.x * sun) + uLow * 0.10 * seam; B = uBig * (0.05 + 0.40 * pow(1.0 - round1, 3.0)); wake(col * col * inside * (0.40 + 0.60 * round1) * (0.50 + 0.50 * seam) * 0.80, 0.03 + 0.062 * float((k * 5) % 14) + 0.04 * r3); return; }
    if (abs(q.x) < 0.15 && q.y < -1.55 && q.y > -1.84) { Q = vec3(0.004, 0.0035, 0.005); return; } if (abs(abs(q.x) - 0.13) < 0.022 && q.y < -1.25 && q.y > -1.6) { Q = vec3(0.004); return; } if (length(q - vec2(0.0, -1.36)) < 0.10) { wake(vec3(1.6, 0.9, 0.35), 0.03 + 0.062 * float((k * 5) % 14) + 0.04 * r3); return; } }
  if (uVar.z > 0.5 && uVar.z < 1.5) for (int k = 0; k < 5; k++) { // rock islands
    float f = float(k), sg = k % 2 == 0 ? -1.0 : 1.0, r1 = rnd(f, 221.0), xc = sg * mix(0.24, e - 0.05, k < 2 ? 0.80 : k == 2 ? 0.42 : k == 3 ? 0.30 : 0.10), W1 = k < 2 ? 0.155 : 0.075 - 0.008 * f, H1 = (k < 2 ? 0.30 : 0.125 - 0.012 * f) * (0.8 + 0.4 * r1), x = (X - xc) / W1, h = H1 * (exp(-pow(abs(x), 1.3) * 1.5) + 0.20 * (folds(vec2(x * 1.1 + 9.0 * f, 2.0)) - 0.42)) - (k < 2 ? 0.12 : 0.02), am = k < 2 ? 0.10 : 0.42; vec2 hut = vec2(xc + 0.10 * W1, H1 * 0.93 - (k < 2 ? 0.12 : 0.02)); float S = k < 2 ? 0.013 : 0.006;
    vec2 q = (vec2(X, y) - hut) / S; if (abs(q.x) < 1.0 && q.y > -2.4 && q.y < 1.0 || length(q - vec2(0.0, 1.0)) < 0.80 && q.y > 1.0) { Q = mix(vec3(0.006, 0.006, 0.010), mist, am); vec2 pane = vec2(fract(q.x * 1.5 + 0.5) - 0.5, q.y + 0.15); if (q.y < 1.0 && abs(pane.x) < 0.30 && abs(pane.y) < 0.42) wake(uLampC * 0.9, 0.05 + 0.17 * f); return; } float d = length(q - vec2(0.0, 2.4)); if (d < 5.0) wake(uLampA * (1.5 * exp(-d * d * 7.0) + 0.24 * exp(-d * 1.2)), 0.12 + 0.17 * f);
    if (y < h && abs(x) < 1.7 && y > top1(X, k < 2 ? 2 : 4)) { float lit1 = clamp(0.42 + 0.17 * relief(vec2(X * 9.0, y * 7.0) / (k < 2 ? 1.0 : 0.5) + 3.0 * f, vec2(sun, 0.6), 0.05), 0.0, 1.0); L = vec3(0.0); has = 0.0; Q = mix(mix(vec3(0.010, 0.011, 0.016), vec3(0.10, 0.13, 0.20), smoothstep(0.45, 0.75, lit1) * 0.6) * (0.25 + lit1), mist, am); B = uBig * (0.05 + 0.20 * lit1 * (1.0 - am) + 0.15 * am); return; } }
  L *= step(0.5, has); for (int i = 0; i < 6; i++) { float h = top1(X, i); if (y > h) continue; float f = float(i), t = (h - y) / HIGH[i], away = f / 5.0; vec2 q = vec2(X * FAST[i] * 1.7 + 13.0 * f, y * FAST[i] * 2.3 + 7.0 * f + uSeed); float b = puffs(q), s = (puffs(q - vec2(sun, 1.0) * 0.07) - puffs(q + vec2(sun, 1.0) * 0.07)) / 0.14, day = clamp(0.46 - 0.30 * s, 0.0, 1.0), body = clamp(1.15 - 0.42 * t, 0.12, 1.0);
    vec3 shade = mix(uLow * 0.30, uLow * 0.95, away), light = mix(uLow * 1.5 + vec3(0.030, 0.036, 0.052), uLow * 1.25, away); Q = mix(shade, light, day * day * body * (0.45 + 0.75 * b)); float mid = exp(-sq(X / 0.95)); B = uBig * (0.55 * exp(-t * 2.6) * (0.35 + 0.9 * day) + 0.20 * body * b) * (0.30 + 0.70 * mid) * (0.45 + 0.75 * away); kind = 0.5 * away; return; }
  vec3 keep = L; float keepThr = thr, keepHas = has; Q = night(p, uHor); L = keep; thr = keepThr; has = keepHas; B += uBig * 0.55 * exp(-sq(X / 0.75)) * exp(-max(0.0, y) * 7.0); kind = 1.0;
}`, air: `
vec3 air(vec2 p) {
  vec3 c = lit(p); float X = p.x / uZoom, y = (uHor - p.y) / uZoom; // veils of cloud pass between the layers
  for (int i = 0; i < 3; i++) { float f = float(i), at = 0.05 + 0.13 * f, d = (y - at) / (0.05 + 0.03 * f); if (abs(d) > 2.2) continue; float n = 0.6 * ray(vec2(X * (0.16 - 0.03 * f) - uTime * (0.0005 + 0.0004 * f) + 0.3 * f, y * 0.7 + 0.31 * f)).r + 0.4 * ray(vec2(X * 0.4 - uTime * 0.0011, y * 1.7 + 0.2 * f)).g; c = mix(c, c * 0.55 + uGlow * 0.16 + vec3(0.020, 0.026, 0.046), exp(-d * d) * smoothstep(0.44, 0.72, n) * 0.60); }
  return c;
}` },

    /* ---------- a reef at night ---------- */
    reef: { motes: { n: 130, drift: [0.003, 0.007, 0.022, 6], a: [0.45, 0.95, 1.0], b: [0.62, 0.80, 1.0], band: [0.0, 1.0], wake: 0.85, bright: 0.50 }, paint: `
const float LOW[4] = float[4](0.02, 0.13, 0.24, 0.335), SIZE[4] = float[4](0.150, 0.100, 0.066, 0.042), DEEP[4] = float[4](0.05, 0.32, 0.58, 0.80);
float bank(float X, int i) { float f = float(i); return LOW[i] + SIZE[i] * 1.15 * (n1(X * (1.7 + f) + 9.0 * f + uSeed, 8.0) - 0.35) + 0.40 * SIZE[i] * pow(abs(X) / 0.75, 1.6) * 2.4 + 0.10 * SIZE[i] * (n1(X * 40.0, 4.0 + f) - 0.5); }
void grow(vec3 c, float when, float dim) { L = vec3(0.0); wake(c * c * 1.15 * dim, when); }
void paint(vec2 p) {
  float z = mix(uZoom, 1.0, 0.25), X = p.x / z, y = p.y / mix(z, 1.0, 0.35); vec3 water = mix(uLow * 0.55, uLow * 1.75, smoothstep(0.15, 1.05, p.y)) * (1.0 - 0.25 * abs(X)); water = mix(water, uHigh, 0.35 * smoothstep(0.5, 0.0, p.y));
  for (int i = 0; i < 4; i++) { float f = float(i), S = SIZE[i], am = DEEP[i], h = bank(X, i), dim = 1.0 - 0.62 * am, w = S * 0.62, c0 = floor(X / w); vec3 dark = mix(vec3(0.0035, 0.0065, 0.0125), water * 0.72, am);
    if (i == 2 && uVar.z > 0.5) { // the wreck, leaning on the bank behind
      float e = 0.5 * uRes.x / uRes.y / z; vec2 q = turn(-0.17) * (vec2(X, y) - vec2(min(0.52, e - 0.02), 0.355)) / 0.27; float hull = -0.42 + 0.30 * pow(abs(q.x), 2.6) * (q.x < 0.0 ? 1.0 : 0.6), deck = 0.05 + 0.13 * q.x * q.x; bool body = q.y > hull && q.y < deck && abs(q.x) < 1.06; bool mast = abs(q.x + 0.18) < 0.012 && q.y > 0.0 && q.y < 0.92 || abs(q.x - 0.42) < 0.010 && q.y > 0.0 && q.y < 0.60; float yard = abs(q.y - 0.62 - 0.10 * (q.x + 0.18)); if (abs(q.x + 0.18) < 0.30 && yard < 0.009) mast = true; if (abs(q.x + 0.18) < 0.52 && q.y > 0.05 && abs(q.y - 0.90 + 1.65 * abs(q.x + 0.18)) < 0.006) mast = true;
      if (mast || body) { float am1 = 0.52, plank = abs(fract(q.y * 17.0 - 2.0 * q.x * q.x) - 0.5); bool hole = body && fbm(vec3(q * 3.4, 4.0), 3, 0.0) > 0.60; Q = mix(vec3(0.004, 0.0065, 0.0115) * (plank < 0.08 ? 0.4 : 1.0) * (0.7 + 0.8 * n2(q * 40.0)) * (hole ? 0.25 : 1.0), water * 0.72, am1); B = uBig * 0.05; if (body && !hole) { vec2 o = vec2(fract(q.x * 6.0) - 0.5, (q.y + 0.10 - 0.08 * q.x * q.x) * 6.0); float d = length(o); if (d < 0.21) grow(uLampA * (1.15 - 2.2 * d), 0.08 + 0.75 * rnd(floor(q.x * 6.0), 231.0), 0.9); else if (d < 0.28) Q *= 1.6; } return; } }
    if (y > h + S * 1.7) continue;
    for (int j = -2; j <= 2; j++) { float id = c0 + float(j), r1 = rnd(id, 70.0 + 5.0 * f), r2 = rnd(id, 71.0 + 5.0 * f), r3 = rnd(id, 72.0 + 5.0 * f), x0 = (id + 0.5 + 0.6 * (r1 - 0.5)) * w, base = bank(x0, i) - 0.10 * S, R = S * (0.55 + 0.75 * r2); vec2 q = (vec2(X - x0, y - base)) / R; if (abs(q.x) > 1.3 || q.y < 0.0 || q.y > 1.6) continue; vec3 col = lamp(fract(r3 * 3.1 + r1)); float when = 0.03 + 0.55 * fract(r1 * 7.7 + 0.31 * f);
      if (r3 < 0.34) { // a fan of fine branches; it lights up from its foot to its rim
        float r = length(q), a = atan(q.x, q.y); if (r < 1.05 + 0.12 * n1(a * 6.0 + id, 1.0) && abs(a) < 1.12) { float n = 6.0 + 6.0 * floor(r * 3.2 + 0.4), br = abs(fract(a * n * 0.32 + 0.22 * n1(r * 9.0 + id, 2.0) + 0.5) - 0.5) / (n * 0.32) * max(r, 0.12), arc = abs(fract(r * 8.5 + 0.8 * n1(a * 5.0 + id, 3.0)) - 0.5) / 8.5, tk = 0.016 + 0.020 * (1.0 - r); if (br < tk || arc < tk * 0.36 || (abs(q.x) < 0.05 && q.y < 0.3)) { Q = dark * 0.8; B = uBig * 0.02 * dim; grow(col * (0.16 + 0.55 * r * r), when + 0.32 * r, dim); return; } }
      } else if (r3 < 0.62) { // pipes, open at the top
        for (int k = 0; k < 5; k++) { float fk = float(k), a = (fk - 2.0) * 0.20 + 0.10 * (rnd(id, 80.0 + fk) - 0.5), len = 0.62 + 0.62 * rnd(id, 90.0 + fk), th = 0.085 + 0.045 * rnd(id, 95.0 + fk); vec2 o = turn(-a) * q; o.x -= 0.05 * sin(o.y * 4.0 + fk); float ed = abs(o.x) / (th * (0.72 + 0.35 * o.y / len)); if (o.y > 0.0 && o.y < len && ed < 1.0) { Q = dark * (0.75 + 0.7 * sqrt(1.0 - ed * ed)); B = uBig * 0.04 * dim * (o.y / len); float up = o.y / len, ring = smoothstep(0.90, 0.985, up); grow(col * (0.030 + 0.26 * pow(up, 3.0) * (0.4 + 0.6 * ed) + 0.85 * ring), when + 0.30 * up + 0.03 * fk, dim); return; } }
      } else if (r3 < 0.82) { // a crown of soft arms with bright tips
        for (int k = 0; k < 13; k++) { float fk = float(k), a = (fk - 6.0) * 0.185 + 0.10 * (rnd(id, 100.0 + fk) - 0.5), len = 0.55 + 0.35 * rnd(id, 120.0 + fk) - 0.018 * sq(fk - 6.0) * 0.35; vec2 o = turn(-a) * (q - vec2(0.0, 0.05)); o.x -= 0.10 * o.y * o.y * sin(fk * 2.4 + id); float th = 0.036 * (1.0 - 0.35 * o.y / len), tip = length(o - vec2(0.0, len)); if (tip < 0.062) { Q = dark; grow(col * (0.55 + 0.75 * smoothstep(0.062, 0.0, tip)), when + 0.30, dim); return; } if (o.y > 0.0 && o.y < len && abs(o.x) < th) { Q = dark * (0.9 + 0.5 * o.y); B = uBig * 0.03 * dim; grow(col * (0.035 + 0.22 * sq(o.y / len)), when + 0.28 * o.y / len, dim); return; } }
      } else { // a round head with winding furrows
        float r = length(q / vec2(0.72, 0.52)); if (r < 1.0) { float dome = sqrt(1.0 - r * r), m = abs(2.0 * n2(q * 9.0 + 3.0 * vec2(n2(q * 4.0 + id), n2(q * 4.0 + 9.0))) - 1.0); Q = dark * (0.6 + 0.9 * dome) * (0.55 + 0.7 * m); B = uBig * 0.05 * dome * dim; grow(col * (0.42 * smoothstep(0.16, 0.0, m) * (0.3 + 0.7 * dome)), when + 0.30 * r, dim); return; } } }
    if (y < h) { float n = folds(vec2(X, y) * (14.0 - 2.0 * f) / (0.6 + 0.4 * f)); Q = dark * (0.45 + 0.75 * n * smoothstep(0.6, 0.0, (h - y) / S)); B = uBig * 0.05 * dim * exp(-(h - y) / S * 3.0); float dot1 = rnd(floor(X * 130.0 / (1.0 + f)), floor(y * 130.0 / (1.0 + f)) + 7.0 * f); vec2 o = fract(vec2(X, y) * 130.0 / (1.0 + f)) - 0.5; if (dot1 > 0.955 && dot(o, o) < 0.09) grow(lamp(fract(dot1 * 311.0)) * 0.55, fract(dot1 * 977.0), dim); return; } }
  Q = water; B = uBig * (0.06 + 0.34 * smoothstep(0.35, 1.05, p.y)) * exp(-sq(X * 0.8)); kind = 1.0;
}`, air: `
vec3 air(vec2 p) {
  vec3 c = lit(p); float k = kind, X = p.x, up = p.y; vec2 s = vec2(X * 0.9 + 0.16, up - 1.75); float a = atan(s.x, -s.y); // light falls in from above
  float beam = 0.55 * ray(vec2(a * 0.52 + uTime * 0.0011, 0.21)).r + 0.45 * ray(vec2(a * 1.5 - uTime * 0.0019, 0.55)).g; beam = smoothstep(0.42, 0.74, beam) * smoothstep(0.02, 0.95, up); c += (uGlow * 0.42 + vec3(0.004, 0.010, 0.016)) * beam * (0.35 + 0.65 * step(0.7, k));
  // Jellyfish, slow and few; more of them as the reef wakes.
  float e = 0.5 * uRes.x / uRes.y; for (int i = 0; i < 6; i++) { float f = float(i), here = smoothstep(0.0, 0.10, uWake - 0.10 - 0.13 * f); if (here <= 0.0) break; float r = fract(f * 0.618 + 0.13 * uSeed), sg = i % 2 == 0 ? -1.0 : 1.0, R = (0.020 + 0.022 * fract(r * 7.0)) * (0.55 + 0.45 * uZoom), t = uTime * (0.55 + 0.2 * r) + 9.0 * f, beat = 0.5 + 0.5 * sin(t); vec2 at = vec2(sg * e * (0.50 + 0.42 * fract(r * 3.0)) + 0.012 * sin(uTime * 0.11 + 4.0 * f), 0.34 + 0.54 * fract(r * 5.0 + uTime * 0.0016) + 0.006 * sin(t - 0.8)), q = (p - at) / R; if (abs(q.x) > 1.5 || q.y > 1.3 || q.y < -4.2) continue;
    float fade = here * smoothstep(0.0, 0.12, fract(r * 5.0 + uTime * 0.0016)) * smoothstep(1.0, 0.88, fract(r * 5.0 + uTime * 0.0016)), wide = 1.0 - 0.14 * beat; vec2 b = vec2(q.x / wide, q.y / (0.80 + 0.10 * beat)); float d = length(b); vec3 col = mix(uLampB, uLampC, fract(r * 11.0)); float g = 0.0;
    if (q.y > -0.12 && d < 1.0) g = 0.10 + 0.85 * pow(d, 5.0) + 0.45 * exp(-dot(b - vec2(0.0, 0.3), b - vec2(0.0, 0.3)) * 9.0); if (q.y < 0.05) { float x = q.x / wide + 0.10 * sin(q.y * 2.6 + t * 0.7) * -q.y * 0.4, n = abs(fract(x * 2.6 + 0.5) - 0.5) / 2.6; if (abs(x) < 0.95) g += 0.40 * exp(-n * n * 900.0) * exp(q.y * (0.75 + 0.7 * abs(x))); } c += col * g * fade * 0.62; }
  return c;
}` },

    /* ---------- a street of lanterns after the rain ---------- */
    street: { motes: null, paint: `
// One looks down a narrow street: walls at both sides, wet stones below, strings of lanterns from wall to wall.
const float EYE = 0.62; float HIGHWALL(float id, float sd) { return 1.35 + 1.25 * rnd(id, 7.0 + sd) * uVar.x; }
void strings(vec2 q, float dimmed, float flip) { // q in units of the street's half width at distance 1
  for (int k = 0; k < 11; k++) { float f = float(k), Zk = 0.95 + 0.62 * f + 0.05 * f * f, r = rnd(f, 131.0); vec2 w = q * Zk; if (flip > 0.0) w.y = -2.0 * EYE - w.y; float hang = 1.02 + 0.55 * r, sag = 0.26 + 0.16 * rnd(f, 132.0), line = hang - sag * (1.0 - w.x * w.x) + 0.18 * (r - 0.5) * w.x; if (abs(w.x) > 1.0) continue; if (w.y > line + 0.05 || w.y < line - 0.36) continue;
    if (uVar.z == 1.0 && k % 3 != 1) continue; float n = uVar.z > 1.5 ? 17.0 : 7.0, u = (w.x + 1.0) * 0.5 * n, id = floor(u), x = (fract(u) - 0.5) / n * 2.0, r2 = rnd(id + 9.0 * f, 133.0), big = uVar.z > 1.5 ? 0.021 + 0.006 * r2 : 0.066 + 0.024 * r2, xc = ((id + 0.5) / n) * 2.0 - 1.0, yl = hang - sag * (1.0 - xc * xc) + 0.18 * (r - 0.5) * xc - 0.050 - big; vec2 o = vec2(x, w.y - yl); float tall = r2 > 0.62 ? 1.45 : 1.0, d = length(o / vec2(big, big * tall)), fog = exp(-Zk * 0.10); vec3 col = lamp(fract(r2 * 9.0 + 0.21 * f)); float when = 0.03 + 0.060 * f + 0.22 * r2;
    if (d < 1.0) { float rib = 0.80 + 0.20 * smoothstep(0.0, 0.35, abs(fract(o.y / big * 2.3) - 0.5)), g = (0.42 + 0.75 * sqrt(1.0 - d * d)) * rib; if (flip == 0.0) { Q = vec3(0.012, 0.010, 0.012) * rib * dimmed; B = uBig * 0.05; L = vec3(0.0); } wake(mix(col * col, vec3(1.0, 0.86, 0.60), 0.42 * (1.0 - d * d)) * g * fog * dimmed * 0.85, when); if (flip == 0.0) return; }
    else if (flip == 0.0 && (abs(w.y - line) < 0.0045 * Zk * 0.6 + 0.002 || (abs(x) < 0.004 * Zk * 0.6 + 0.001 && w.y < line && w.y > yl))) { Q = vec3(0.003); B = vec3(0.0); L = vec3(0.0); has = 0.0; return; }
    else if (d < (uVar.z > 1.5 ? 6.0 : 3.0)) { float g = (uVar.z > 1.5 ? 0.24 * exp(-(d - 1.0) * 0.95) : 0.085 * exp(-(d - 1.0) * 1.9)) * fog * dimmed; if (g > 0.004 && has == 0.0) wake(col * g, when); } }
}
void paint(vec2 p) {
  float size = 0.36 * mix(1.0, 0.70, smoothstep(1.2, 0.6, uRes.x / uRes.y)); vec2 q = (p - vec2(0.0, uHor)) / size; float w = max(abs(q.x), 1e-4), Z = 1.0 / w, v = q.y * Z, sd = q.x < 0.0 ? 0.0 : 1.0, wet = 0.0; bool below = v < -EYE; vec2 at = q;
  if (below) { float Zf = EYE / -q.y; vec2 g = vec2(q.x * Zf, Zf), s = vec2(g.x * 5.0, g.y * 7.0), i = floor(s + vec2(0.5 * mod(floor(s.y), 2.0), 0.0)), o = fract(s + vec2(0.5 * mod(floor(s.y), 2.0), 0.0)); float gap = min(min(o.x, 1.0 - o.x), min(o.y, 1.0 - o.y)), st = h21(i + uSeed); wet = (0.30 + 0.55 * smoothstep(0.38, 0.60, fbm(vec3(g * vec2(1.6, 0.9), uSeed), 4, 0.0))) * (0.55 + 0.45 * smoothstep(0.03, 0.16, gap)); vec2 bend = (vec2(st, h21(i + 7.0)) - 0.5) * vec2(0.05, 0.12) / Zf; at = q + bend * smoothstep(0.02, 0.2, gap); w = max(abs(at.x), 1e-4); Z = 1.0 / w; v = -2.0 * EYE - at.y * Z; }
  float fog = 1.0 - exp(-Z * 0.085), hid = floor(Z / 0.92 + 0.3 * sd), hz = fract(Z / 0.92 + 0.3 * sd), high = HIGHWALL(hid, sd), r = rnd(hid, 11.0 + sd), r2 = rnd(hid, 12.0 + sd); vec3 mist = uLow * 0.9;
  if (v > high || Z > 11.0) { Q = night(vec2(p.x, below ? 2.0 * uHor - p.y : p.y), uHor); if (Z > 11.0 && v < 2.0) { Q = mix(Q, uLow * 1.3, 0.6); } kind = 1.0; }
  else { // a house front
    float plaster = fbm(vec3(Z * 3.0, v * 3.0, hid + sd * 40.0), 5, 0.0), fine1 = fbm(vec3(Z * 17.0, v * 17.0, 3.0), 4, 0.0), edge = min(hz, 1.0 - hz) * 0.92; vec3 wall = mix(vec3(0.020, 0.017, 0.020), vec3(0.030, 0.026, 0.024), r) * (0.45 + 0.8 * plaster) * (0.75 + 0.5 * fine1) * (0.75 + 0.6 * r2); wall += uLow * 0.10 * smoothstep(-0.2, 2.0, v); if (edge < 0.012) wall *= 0.35; if (v > high - 0.07) wall *= v > high - 0.035 ? 1.7 : 0.4;
    Q = mix(wall, mist, 0.75 * fog); B = uBig * (0.035 + 0.075 * smoothstep(0.2, 2.2, v) + 0.18 * fog) * (0.5 + plaster);
    float near = exp(-Z * 0.13), fl = (v + EYE - 0.95) / 0.62, up = floor(fl); vec2 c = vec2((fract(hz * 2.0) - 0.5) * 0.46, (fract(fl) - 0.45) * 0.62); float id = floor(hz * 2.0) + 2.0 * hid, r3 = rnd(id + 13.0 * up, 14.0 + sd);
    if (fl > 0.0 && v < high - 0.16) { // windows with arches and shutters
      float hw = 0.088, hh = 0.150; float arch = c.y > 0.07 ? length(vec2(c.x, (c.y - 0.07) * 1.1)) - hw : max(abs(c.x) - hw, -c.y - hh); if (arch < 0.0) { float bars = min(abs(c.x), abs(c.y + 0.02)); Q = mix(vec3(0.005, 0.006, 0.010) + uLow * 0.10 * r3, mist, 0.75 * fog); if (bars < 0.007) Q *= 0.3; else if (r3 > (uVar.z == 1.0 ? 0.06 : 0.30)) { L = vec3(0.0); wake(mix(uVar.z == 1.0 && fract(r3 * 23.0) > 0.66 ? uLampB : uLampA, vec3(1.0, 0.86, 0.60), 0.35) * (0.30 + 0.50 * smoothstep(-hh, 0.12, c.y)) * (0.65 + 0.6 * fract(r3 * 17.0)) * (0.35 + 0.75 * near) * smoothstep(0.5, 1.8, Z), 0.06 + 0.72 * fract(r3 * 7.0) + 0.02 * up); } }
      else if (arch < 0.016) Q *= 1.7; else if (abs(abs(c.x) - hw - 0.050) < 0.040 && c.y > -hh && c.y < 0.10) { float slat = abs(fract(c.y * 42.0) - 0.5); Q = mix(mix(uLampC, uLampB, r) * 0.018 * (0.4 + 1.2 * slat), mist, 0.75 * fog); B *= 0.6; }
      if (c.y < -hh - 0.004 && c.y > -hh - 0.030 && abs(c.x) < 0.15) Q *= 1.8;
    } else if (fl <= 0.0) { // a doorway or a shop with an awning
      float y = v + EYE, x = (hz - 0.5) * 0.92; if (r > 0.42) { float top1 = 0.60; if (y < top1 && abs(x) < 0.33) { Q = mix(vec3(0.004, 0.004, 0.006), mist, 0.6 * fog); float shelf = abs(fract(y / 0.17) - 0.5); L = vec3(0.0); if (y > 0.16) wake(uLampA * (shelf > 0.45 ? 0.10 : 0.16 + 0.34 * smoothstep(0.30, 0.0, abs(x)) - 0.13 * step(0.42, h21(floor(vec2(x * 44.0, y / 0.17)) + hid)) * step(fract(y / 0.17), 0.30 + 0.50 * h21(floor(vec2(x * 44.0, y / 0.17)) + 5.0)) * step(abs(fract(x * 44.0) - 0.5), 0.36)) * (0.25 + 0.75 * near) * smoothstep(0.9, 2.2, Z), 0.05 + 0.6 * r2); } if (y > top1 - 0.02 && y < top1 + 0.15 && abs(x) < 0.38) { float st = step(0.5, fract(x * 9.0)), lip = 0.018 * abs(sin(x * 28.3)); if (y > top1 - 0.02 + lip) { L = vec3(0.0); has = 0.0; vec3 cl = mix(vec3(0.052, 0.046, 0.042), uLampC * 0.040, st); Q = mix(cl * (0.45 + 0.7 * (y - top1) / 0.15), mist, 0.7 * fog); B = uBig * 0.10; wake(mix(vec3(0.9, 0.8, 0.65), uLampC, st) * 0.10 * near, 0.05 + 0.6 * r2); } } }
      else { float arch = y > 0.50 ? length(vec2(x, y - 0.50)) - 0.17 : abs(x) - 0.17; if (arch < 0.0) { Q = mix(vec3(0.007, 0.006, 0.006) * (0.5 + step(0.03, abs(fract(x * 9.0) - 0.5))), mist, 0.7 * fog); B *= 0.4; } else if (arch < 0.03) Q *= 1.8; float d = length(vec2(x - 0.26, y - 0.70)); if (d < 0.26) { float g = d < 0.030 ? 1.1 : 0.20 * exp(-(d - 0.03) * 13.0) * smoothstep(0.26, 0.10, d); L = vec3(0.0); wake(uLampA * g * (0.4 + 0.7 * near), 0.02 + 0.5 * r2); } }
    }
  }
  if (!below) { strings(q, 1.0, 0.0); return; }
  strings(at, 1.0, 1.0); kind = 0.0; vec3 stone = mix(vec3(0.009, 0.010, 0.014), mist * 0.5, 0.35 * fog); Q = stone * (0.5 + 0.5 * (1.0 - wet)) + Q * wet * 0.85; B = B * wet + uBig * 0.02; L *= wet * 0.80;
}`, air: `
vec3 air(vec2 p) {
  vec3 c = lit(p); if (p.y < uHor) { float d = uHor - p.y; vec2 w = ray(vec2(p.x * 0.5 / (d + 0.12) + uTime * 0.0010, 0.4 / (d + 0.12) - uTime * 0.0026)).rg - 0.5; c = 0.35 * c + 0.65 * lit(p + vec2(w.x * 0.05, w.y * 0.10) * d); } // the wet stones shimmer a little
  float n = 0.6 * ray(vec2(p.x * 0.35 + uTime * 0.0007, p.y * 0.55 - uTime * 0.0004)).r + 0.4 * ray(vec2(p.x * 0.9 - uTime * 0.0011, p.y * 1.2)).g, deep = exp(-dot(p - vec2(0.0, uHor), p - vec2(0.0, uHor)) * 9.0); return c + (uGlow * 0.30 + uLampA * 0.020 * uWake) * deep * smoothstep(0.35, 0.75, n);
}` },
    /* ---------- a waiting hall at night ---------- */
    hall: { motes: { n: 34, drift: [0.002, -0.004, 0.016, 7], a: [1.0, 0.86, 0.60], b: [0.70, 0.84, 1.0], band: [0.10, 0.95], wake: 0.6, bright: 0.30 }, paint: `
// The repair shop: tools on a board, small drawers, and a long bench with things that somebody is mending.
void thing(vec3 base, float light) { Q = base * light; B = uBig * 0.040 * light; L = vec3(0.0); has = 0.0; }
void shop(float X, float y, float e, float g) {
  float bx = min(0.405, e - 0.150); vec2 q = vec2(X + bx, y - 0.330); // tools, each with its own nail
  if (abs(q.x) < 0.118 && abs(q.y) < 0.100) { bool rim = abs(q.x) > 0.114 || abs(q.y) > 0.096; thing(rim ? vec3(0.034, 0.024, 0.018) : vec3(0.030, 0.024, 0.019) * (0.7 + 0.5 * g), 1.0); vec2 hole = fract(q / 0.0120) - 0.5; if (!rim && length(hole) < 0.11) Q *= 0.35; float d = 9.0, warm = 0.10;
    vec2 a = q - vec2(-0.078, 0.0); d = min(max(abs(length(a - vec2(0.0, 0.052)) - 0.0125) - 0.0050, -(abs(a.x) - 0.0062 + step(a.y, 0.052))), cap(a, vec2(0.0, 0.036), vec2(0.0, -0.052)) - 0.0050); vec2 b = q - vec2(-0.032, 0.0); d = min(d, min(max(abs(b.x) - 0.0175, abs(b.y - 0.056) - 0.0080), cap(b, vec2(0.0, 0.050), vec2(0.0, -0.058)) - 0.0036)); vec2 c = q - vec2(0.016, 0.0); d = min(d, min(cap(c, vec2(0.0, 0.066), vec2(0.0, 0.010)) - 0.0020, cap(c, vec2(0.0, 0.002), vec2(0.0, -0.042)) - 0.0062)); vec2 h = q - vec2(0.066, 0.0); d = min(d, min(max(abs(h.x + 0.006 - 0.10 * (h.y)) - 0.0080, abs(h.y - 0.018) - 0.044), abs(length(h - vec2(0.004, -0.050)) - 0.0135) - 0.0042));
    if (!rim && d < 0.0) { thing(vec3(0.058, 0.060, 0.066), 0.75 + 0.5 * g); wake(uLampA * 0.085, 0.12 + 0.60 * (q.x + 0.12) / 0.24); } else if (!rim && d < 0.006) Q *= 0.5; return; }
  float rx = min(0.405, e - 0.130); vec2 r = vec2(X - rx, y - 0.330); // drawers, each with a small lit label
  if (abs(r.x) < 0.108 && abs(r.y) < 0.108) { vec2 c = (r + 0.104) / 0.0416, n = floor(c), o = fract(c) - 0.5; bool rim = abs(r.x) > 0.1045 || abs(r.y) > 0.1045 || max(abs(o.x), abs(o.y)) > 0.455; float k = rnd(n.x + 7.0, n.y + 3.0); thing(rim ? vec3(0.011, 0.009, 0.008) : mix(vec3(0.034, 0.023, 0.017), vec3(0.022, 0.026, 0.028), step(0.62, k)) * (0.75 + 0.5 * k), 1.0 + 0.5 * o.y); if (!rim) { float knob = length(o - vec2(0.0, -0.16)); if (knob < 0.085) Q = vec3(0.080, 0.066, 0.046); if (abs(o.x) < 0.25 && abs(o.y - 0.17) < 0.10) { Q = vec3(0.050, 0.047, 0.040); wake(lamp(fract(k * 9.0)) * 0.36, 0.08 + 0.84 * fract(k * 23.0)); } } return; }
  if (y < 0.088 && y > 0.076) { thing(vec3(0.050, 0.033, 0.022) * (0.7 + 0.6 * n2(vec2(X * 9.0, y * 300.0))), y > 0.084 ? 1.6 : 0.9); B = uBig * 0.09; return; } if (y <= 0.076) { float leg = abs(fract(X / 0.36 + 0.5) - 0.5) * 0.36; if (leg < 0.012) thing(vec3(0.028, 0.019, 0.014), 1.0); else { Q *= 0.55; B *= 0.5; L *= 0.4; if (y < 0.034 && y > 0.026) thing(vec3(0.024, 0.017, 0.013), 1.0); else if (y < 0.026) Q *= 0.8; } return; }
  const float S = 0.0880; float id = floor(X / S), x = X - (id + 0.5) * S, k = rnd(id, 71.0), k2 = rnd(id, 72.0), v = y - 0.088, when = 0.05 + 0.82 * rnd(id, 73.0); vec2 o = vec2(x, v);
  if (k < 0.27) { // a wireless set with a round, warm dial
    float body = length(max(abs(o - vec2(0.0, 0.022)) - vec2(0.022, 0.012), 0.0)) - 0.0095; if (body < 0.0) { thing(vec3(0.046, 0.026, 0.017), 0.8 + 8.0 * v); float d = length(o - vec2(0.013, 0.022)); if (d < 0.0095) { Q = vec3(0.014, 0.012, 0.010); wake(uLampA * (0.95 - 50.0 * d), when); } else if (x < 0.0 && abs(fract(v / 0.0050) - 0.5) < 0.26 && v > 0.010 && v < 0.034) Q *= 0.35; } else if (cap(o, vec2(-0.018, 0.043), vec2(0.012, 0.088)) < 0.0009) thing(vec3(0.060), 1.0);
  } else if (k < 0.52) { // a small helper with two kind eyes, one arm still off
    float head = length(max(abs(o - vec2(0.0, 0.052)) - vec2(0.0135, 0.0075), 0.0)) - 0.0060, trunk = length(max(abs(o - vec2(0.0, 0.018)) - vec2(0.0105, 0.0125), 0.0)) - 0.0050, arm = cap(o, vec2(0.0165, 0.029), vec2(0.0230, 0.010)) - 0.0026, wire = cap(o, vec2(0.0, 0.064), vec2(0.0, 0.074)) - 0.0008, bulb = length(o - vec2(0.0, 0.0765)); if (min(min(head, trunk), min(arm, wire)) < 0.0) { thing(mix(vec3(0.050, 0.058, 0.062), vec3(0.062, 0.050, 0.036), k2), 0.7 + 7.0 * v); vec2 f = vec2(abs(x) - 0.0070, v - 0.0535); if (head < 0.0) { float d = length(f); if (d < 0.0042) { Q = vec3(0.006); wake(mix(uLampB, vec3(1.0), 0.3) * 1.1, when); } } else if (trunk < 0.0 && length(o - vec2(0.004, 0.021)) < 0.0034) wake(uLampC * 0.8, when + 0.05); } if (bulb < 0.0030) { thing(vec3(0.02), 1.0); wake(uLampC * 1.2, when); }
  } else if (k < 0.74) { // a clock
    float d = length(o - vec2(0.0, 0.031)); if (d < 0.027) { thing(d > 0.0235 ? vec3(0.066, 0.048, 0.028) : vec3(0.070, 0.066, 0.056), 0.8 + 6.0 * v); if (d < 0.0235) { wake(mix(uLampA, vec3(1.0, 0.95, 0.85), 0.6) * 0.30, when); vec2 h = o - vec2(0.0, 0.031); if (cap(h, vec2(0.0), vec2(0.0100, 0.0070)) < 0.0013 || cap(h, vec2(0.0), vec2(-0.0050, 0.0170)) < 0.0009) { Q = vec3(0.006); L = vec3(0.0); } else if (d > 0.0185 && abs(fract(atan(h.y, h.x) / TAU * 12.0) - 0.5) > 0.42) { Q *= 0.25; L *= 0.3; } } } else if (abs(abs(x) - 0.016) < 0.0032 && v < 0.009) thing(vec3(0.050, 0.036, 0.022), 1.0);
  } else { // jars with screws and springs, and a cup
    for (int j = 0; j < 3; j++) { float f = float(j), jx = (f - 1.0) * 0.0255, h = 0.026 + 0.016 * rnd(id + 0.3 * f, 74.0); vec2 u = vec2(x - jx, v); if (abs(u.x) < 0.0098 && v < h) { bool lid = v > h - 0.0055; float fill = step(v, h * (0.35 + 0.4 * rnd(id + f, 75.0))); thing(lid ? vec3(0.052, 0.050, 0.046) : mix(vec3(0.014, 0.018, 0.020), vec3(0.044, 0.038, 0.030) * (0.5 + n2(u * 700.0)), fill), 0.9 + 0.4 * step(0.0060, u.x)); if (!lid) wake(lamp(rnd(id + f, 76.0)) * (0.07 + 0.10 * fill), when + 0.05 * f); } } }
}
// A tall wall with round-headed windows, a lamp between each two, a row of seats, and a smooth floor.
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, e = 0.5 * uRes.x / uRes.y / z; if (y < 0.0) { kind = 0.0; Q = uLow * 0.10; return; }
  const float W = 0.270; float g = fbm(vec3(X * 7.0, y * 7.0, uSeed), 5, 0.0), id = floor(X / W + 0.5), x = X - id * W, foot = 0.128, top = 0.560, hw = 0.092, arch = y > top - hw ? length(vec2(x, y - top + hw)) - hw : max(abs(x) - hw, foot - y);
  vec3 wall = vec3(0.021, 0.018, 0.022) * (0.55 + 0.75 * g) + uLow * 0.050; float high = smoothstep(0.55, 0.95, y); Q = wall * (1.0 - 0.72 * high) * (0.72 + 0.28 * smoothstep(0.0, 0.10, y)); B = uBig * 0.034 * (0.5 + g) * (1.0 - 0.6 * high);
  if (y < 0.112) { float slat = abs(fract(X / 0.030) - 0.5); Q *= 0.62 + 0.28 * smoothstep(0.02, 0.10, slat); } else if (y < 0.120) { Q *= 1.9; B *= 1.7; }
  float moulding = abs(y - 0.640); if (moulding < 0.010) { Q *= moulding < 0.004 ? 2.1 : 0.55; B *= 1.5; }
  float px = abs(abs(x) - 0.5 * W); if (px < 0.017 && y > 0.112 && y < 0.640) { Q *= 1.22 + 0.5 * smoothstep(0.017, 0.0, abs(px - 0.012)); B *= 1.35; } // flat pillars
  if (arch < 0.0) { // the night outside: sky, a far town, bare glazing bars
    vec3 q0 = Q; Q = vec3(0.0); B = vec3(0.0); Q = night(vec2(p.x, p.y), uHor + 0.10 * z) * 1.15; B *= 1.25; float sk = foot + 0.022 + 0.085 * sq(rnd(floor(X / 0.017), 5.0)) + 0.02 * sin(X * 5.0); if (y < sk) { Q = mix(vec3(0.004, 0.005, 0.011), uLow, 0.42); B = uBig * 0.085; vec2 c = vec2(X / 0.0048, y / 0.0074), n = floor(c); c = fract(c) - 0.5; float r = rnd(n.x, n.y + 40.0); if (r > 0.70 && abs(c.x) < 0.30 && abs(c.y) < 0.30) wake(lamp(fract(r * 37.0)) * 0.30, 0.10 + 0.75 * fract(r * 91.0)); }
    float bar = min(abs(x), min(abs(abs(x) - 0.046), abs(y - top + hw))), row = abs(fract((y - foot) / 0.085) - 0.5) * 0.085; if (bar < 0.0016 || row > 0.0410) { Q = vec3(0.0040, 0.0042, 0.0070); B = uBig * 0.03; L = vec3(0.0); has = 0.0; }
    else { float sheen = smoothstep(0.02, 0.0, abs(x * 0.7 + y * 0.35 - 0.12 - 0.03 * rnd(id, 3.0))); Q += uLow * 0.10 * sheen; }
  } else if (arch < 0.012) { Q = wall * (arch < 0.005 ? 2.3 : 1.35); B = uBig * 0.10; }
  if (y > foot - 0.012 && y < foot - 0.002 && abs(x) < hw + 0.016) { Q = wall * 2.4; B = uBig * 0.12; }
  // A lamp between each two windows, on a long rod.
  float lid = floor(X / W), lx = X - (lid + 0.5) * W, ly = 0.498 + 0.016 * rnd(lid, 21.0), when = 0.03 + 0.60 * min(1.0, abs(lid + 0.5) / 4.0) + 0.10 * rnd(lid, 22.0); vec2 o = vec2(lx, y - ly); float d = length(o), R = 0.0190; if (abs(lx) < 0.0011 && y > ly) { Q = vec3(0.004); B = vec3(0.0); }
  if (d < R) { float s = sqrt(1.0 - sq(d / R)); Q = vec3(0.030, 0.029, 0.032) * (0.4 + 0.8 * s); wake(mix(uLampA, vec3(1.0, 0.90, 0.72), 0.45) * (0.55 + 0.60 * s), when); } else if (has == 0.0 || arch > 0.0) { float glow = 0.150 * exp(-(d - R) / 0.030) + 0.040 * exp(-(d - R) / 0.110); if (arch < 0.0) glow *= 0.35; if (glow > 0.003) wake(uLampA * glow * (0.55 + 0.9 * g), when); }
  if (abs(lx) < 0.006 && y > ly + R - 0.002 && y < ly + R + 0.008) { Q = vec3(0.010); L *= 0.3; }
  // The board with the rows that fill, on the left; the round one that keeps loading, on the right. Its lights are in the moving picture.
  if (uVar.z > 0.5) { shop(X, y, e, g); return; }
  float bx = min(0.405, e - 0.150); vec2 bo = vec2(X + bx, y - 0.455); if (abs(abs(bo.x) - 0.070) < 0.0010 && bo.y > 0.0) { Q = vec3(0.004); B = vec3(0.0); L = vec3(0.0); has = 0.0; }
  if (abs(bo.x) < 0.112 && abs(bo.y) < 0.066) { bool rim = abs(bo.x) > 0.1085 || abs(bo.y) > 0.0625; Q = rim ? vec3(0.018, 0.018, 0.024) : vec3(0.0042, 0.0046, 0.0080); B = uBig * 0.018; L = vec3(0.0); has = 0.0; float line = (0.052 - bo.y) / 0.0208, n = floor(line), v = fract(line), u = (bo.x + 0.098) / 0.0070, c = floor(u); if (!rim && n >= 0.0 && n < 5.0 && c >= 0.0 && c < 28.0 && v > 0.24 && v < 0.76 && fract(u) > 0.14) { float word = c < 4.0 ? 1.0 : c < 6.0 ? 0.0 : c < 13.0 + floor(7.0 * rnd(n, 61.0)) ? step(0.16, rnd(c, 62.0 + n)) : c < 24.0 ? 0.0 : 1.0; if (word > 0.5) wake((c < 4.0 ? uLampA : c < 24.0 ? vec3(0.86, 0.84, 0.76) : uLampB) * 0.42, 0.10 + 0.155 * n + 0.004 * c); } }
  float rx = min(0.405, e - 0.112); vec2 ro = vec2(X - rx, y - 0.455); float rr = length(ro); if (abs(ro.x) < 0.0014 && ro.y > 0.0) { Q = vec3(0.004); B = vec3(0.0); L = vec3(0.0); has = 0.0; } if (rr < 0.093) { Q = mix(vec3(0.0052, 0.0058, 0.0100), vec3(0.0095, 0.0100, 0.0160), smoothstep(0.093, 0.0, rr)); B = uBig * 0.022; L = vec3(0.0); has = 0.0; if (rr > 0.0885) { Q = vec3(0.026, 0.025, 0.030) * (0.7 + 0.5 * ro.y / rr); B = uBig * 0.06; } }
  // Seats: a long row, now and then with a plant between them, and somebody's bag that has been waiting too.
  const float S = 0.0660; float sid = floor(X / S), sx = X - (sid + 0.5) * S, gone = rnd(floor(sid / 5.0), 31.0); float at5 = sid - 5.0 * floor(sid / 5.0); vec2 q = vec2(sx, y);
  if (at5 < 4.0) { float back = max(abs(q.x) - 0.0275, abs(q.y - 0.069) - 0.026); back = max(back, length(max(abs(vec2(q.x, q.y - 0.069)) - vec2(0.0205, 0.019), 0.0)) - 0.0070); float seat = max(abs(q.x) - 0.0290, abs(q.y - 0.0385) - 0.0048), leg = max(abs(abs(q.x) - 0.0230) - 0.0014, abs(q.y - 0.017) - 0.017); vec3 cloth = mix(uLampC, uLampB, 0.35 + 0.3 * rnd(sid, 33.0));
    if (back < 0.0 || seat < 0.0 || leg < 0.0) { float light = back < 0.0 ? 0.55 + 6.0 * (q.y - 0.055) : 1.15; L = vec3(0.0); has = 0.0; Q = leg < 0.0 ? vec3(0.006) : (cloth * 0.017 + vec3(0.004)) * light; B = uBig * 0.030 * light; if (back < 0.0) wake((cloth * 0.7 + uLampA * 0.5) * 0.085 * light, 0.06 + 0.80 * rnd(sid, 34.0)); } }
  else { float pot = max(abs(q.x) - 0.0165 - 0.14 * (q.y - 0.015), abs(q.y - 0.019) - 0.019); if (gone > 0.40) { float leaf = 9.0; for (int k = 0; k < 9; k++) { float a = (float(k) - 4.0) * 0.30 + 0.12 * (rnd(sid, 41.0 + float(k)) - 0.5), len = 0.080 + 0.045 * rnd(sid, 51.0 + float(k)); vec2 dir = vec2(sin(a), cos(a)), r = q - vec2(0.0, 0.036); float u = clamp(dot(r, dir) / len, 0.0, 1.0); r += vec2(0.0, 0.030) * u * u * abs(sin(a)); u = clamp(dot(r, dir) / len, 0.0, 1.0); leaf = min(leaf, length(r - dir * len * u) - 0.0062 * sin(3.1 * pow(u, 0.7) + 0.02)); }
      if (pot < 0.0 || leaf < 0.0) { L = vec3(0.0); has = 0.0; Q = pot < 0.0 ? vec3(0.017, 0.013, 0.012) * (0.8 + 10.0 * max(0.0, q.x)) : vec3(0.0065, 0.0120, 0.0085) * (0.6 + 6.0 * q.y); B = uBig * 0.035; wake((pot < 0.0 ? uLampA * 0.05 : vec3(0.45, 0.80, 0.42) * 0.075) * (0.5 + 5.0 * q.y), 0.20 + 0.5 * gone); } }
    else { float bag = length(max(abs(vec2(q.x, q.y - 0.024)) - vec2(0.0165, 0.018), 0.0)) - 0.0052, grip = abs(length(vec2(q.x, q.y - 0.047)) - 0.0085) - 0.0014; if (bag < 0.0 || (grip < 0.0 && q.y > 0.046)) { L = vec3(0.0); has = 0.0; bool band = abs(abs(q.x) - 0.009) < 0.0014; Q = band ? vec3(0.020, 0.016, 0.012) : vec3(0.015, 0.009, 0.007); B = uBig * 0.03; wake(uLampA * (band ? 0.10 : 0.06), 0.30); } } }
}`, air: `
// A ring of small lights: it fills as the place wakes, and a slow brightness goes round and round. When it is nearly full, it looks back kindly.
vec3 loading(vec2 P) {
  if (uKind > 0.5) return vec3(0.0);
  float e = 0.5 * uRes.x / uRes.y / uZoom; vec2 q = P - vec2(min(0.405, e - 0.112), 0.455); float r = length(q); if (r > 0.110) return vec3(0.0); const float N = 20.0, R = 0.0690; float a = fract(atan(q.x, q.y) / TAU + 0.5 / N), k = floor(a * N), d = length(vec2((fract(a * N) - 0.5) / N * TAU * R, r - R)), full = smoothstep(k / N, (k + 1.6) / N, uWake * 1.09), ago = fract(uTime * 0.070 - k / N), round1 = smoothstep(0.0, 0.10, ago) * exp(-ago * 5.0);
  vec3 c = (uLampB * 0.050 + uLampA * 0.62 * full + mix(uLampB, vec3(1.0, 0.90, 0.72), full) * 0.70 * round1) * (exp(-sq(d / 0.0052)) + 0.13 * exp(-d / 0.0100));
  float kind1 = smoothstep(0.78, 0.96, uWake); if (kind1 > 0.0) { vec2 o = vec2(abs(q.x) - 0.0205, q.y - 0.0130); float eye = exp(-dot(o, o) / 1.7e-5), m = length(q - vec2(0.0, 0.0060)), smile = exp(-sq((m - 0.0330) / 0.0022)) * smoothstep(-0.0165, -0.0235, q.y); c += mix(uLampA, vec3(1.0, 0.92, 0.78), 0.5) * 0.62 * kind1 * (eye + smile + 0.10 * exp(-r / 0.030)); }
  return c;
}
vec3 air(vec2 p) {
  float d = (uHor - p.y) / uZoom; if (d < 0.0) return lit(p) + loading(vec2(p.x, p.y - uHor) / uZoom);
  // The floor: smooth stone in large squares, with the hall upside down in it, softer the nearer.
  float X = p.x / uZoom, far = 1.0 / (d + 0.16); vec2 g = vec2(X * far * 1.15, far * 1.5), i = floor(g), f = fract(g); float gap = min(min(f.x, 1.0 - f.x) * 0.16 / 0.16, min(f.y, 1.0 - f.y)), tile = 0.86 + 0.14 * mod(i.x + i.y, 2.0), n = ray(vec2(X * far * 0.21, far * 0.33)).r; vec2 at = vec2(p.x + (n - 0.5) * 0.012 * uZoom, uHor + d * uZoom * 0.94); float s = (0.003 + 0.070 * d) * uZoom;
  vec3 c = 0.36 * lit(at) + 0.24 * lit(at + vec2(0.35 * s, 0.8 * s)) + 0.24 * lit(at + vec2(-0.35 * s, 1.5 * s)) + 0.16 * lit(at + vec2(0.0, 2.4 * s)); c += 0.75 * loading(vec2(at.x, at.y - uHor) / uZoom);
  float glance = (0.16 + 0.46 * exp(-d * 5.5)) * tile * (0.70 + 0.6 * n) * (0.45 + 0.55 * smoothstep(0.0, 0.035, gap)); return c * glance + (vec3(0.0050, 0.0052, 0.0080) + uGlow * 0.016) * tile * (0.6 + 0.7 * n) * smoothstep(0.0, 0.03, gap);
}` },
    /* ---------- a slow river ---------- */
    river: { motes: null, paint: `
void stone(vec3 base, float am, vec3 mist, float g) { Q = mix(base * (0.55 + 0.9 * g), mist, am); B = uBig * (0.040 + 0.16 * am) * (0.5 + g); }
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, e = 0.5 * uRes.x / uRes.y / z, sun = uMoon.x > 0.0 ? 1.0 : -1.0; vec3 mist = uLow * 1.05; if (y < 0.0) { kind = 0.0; Q = uLow * 0.16; return; }
  if (uVar.z > 0.5) { // the round bridges, nearest first
    for (int k = 0; k < 3; k++) {
      float R = k == 0 ? 0.190 : k == 1 ? 0.138 : 0.074, am = k == 0 ? 0.05 : k == 1 ? 0.20 : 0.50, cx = k == 0 ? -min(0.560, e - 0.110) : k == 1 ? min(0.530, e - 0.090) : 0.075; vec2 q = vec2(X - cx, y); float dx = abs(q.x), r = length(q), top = R * 1.30 - 0.17 * dx * dx / R, g = fbm(vec3(q * 22.0 / (R / 0.19), 3.0 + float(k)), 4, 0.0); if (dx > R * 2.45) continue;
      // Lamps on short posts along the back of the bridge.
      float S = R * 0.52, n = floor(q.x / S + 0.5), lx = q.x - n * S, base = R * 1.30 - 0.17 * sq(n * S) / R, ly = y - base - 0.215 * R; if (abs(n) < 4.5) { if (abs(lx) < 0.0055 * R / 0.19 * 0.5 && y > top && ly < 0.0) { stone(vec3(0.006), am, mist, 0.5); return; } float d = length(vec2(lx, ly)); if (d < 0.30 * R) { float gl = 1.5 * exp(-sq(d / (0.026 * R))) + 0.15 * exp(-d / (0.050 * R)); if (gl > 0.004) wake(uLampB * gl * (1.0 - 0.5 * am), 0.08 + 0.13 * abs(n) + 0.05 * float(k)); } }
      if (y < top && r > R) {
        vec2 wall = vec2(q.x / (0.105 * R) + 0.5 * mod(floor(y / (0.062 * R)), 2.0), y / (0.062 * R)), o = abs(fract(wall) - 0.5); float joint = smoothstep(0.50, 0.40, max(o.x, o.y)), tone = 0.75 + 0.5 * rnd(floor(wall.x), floor(wall.y) + 30.0 * float(k)); float has0 = has; vec3 l0 = L; float t0 = thr; L = vec3(0.0); has = 0.0;
        stone(vec3(0.021, 0.019, 0.022) * tone * (0.45 + 0.55 * joint), am, mist, g); if (y > top - 0.050 * R) Q *= 1.5; float a = atan(q.y, q.x) / PI;
        if (r < R * 1.14) { float v = fract(a * 25.0), rim = smoothstep(0.0, 0.12, min(v, 1.0 - v)); stone(vec3(0.030, 0.027, 0.029) * (0.4 + 0.6 * rim), am, mist, g); float bulb = length(vec2((v - 0.5) / 25.0 * PI * R, r - R * 1.030)), gl = 1.35 * exp(-sq(bulb / (0.019 * R))) + 0.24 * exp(-bulb / (0.060 * R)); wake(uLampA * gl * (1.0 - 0.45 * am), 0.05 + 0.10 * float(k) + 0.72 * (1.0 - abs(2.0 * ((floor(a * 25.0) + 0.5) / 25.0) - 1.0))); }
        return;
      }
      if (r <= R && r > R * 0.955 && y > 0.002) { stone(vec3(0.010, 0.009, 0.011), am, mist, g); return; }
    }
    // Narrow houses along the water.
    float W = 0.066, id = floor(X / W), x = X - (id + 0.5) * W, r1 = rnd(id, 5.0), r2 = rnd(id, 6.0), h = 0.115 + 0.085 * r1, roof = r2 > 0.5 ? h + 0.030 * (1.0 - abs(x) / (0.5 * W)) : h + (abs(x) < 0.018 ? 0.024 : abs(x) < 0.026 ? 0.012 : 0.0); if (y < roof) { vec3 c = mix(vec3(0.020, 0.013, 0.012), vec3(0.016, 0.017, 0.021), r2) * (0.7 + 0.6 * r1); stone(c, 0.34, mist, 0.5 + 0.3 * r1); if (0.5 * W - abs(x) < 0.0016) Q *= 0.6; vec2 w = vec2(x / 0.0185, (y - 0.016) / 0.036), n = floor(w + vec2(0.5, 0.0)), o = vec2(w.x - n.x, fract(w.y) - 0.5); float r = rnd(id * 5.0 + n.x, n.y + 60.0); if (abs(n.x) < 1.5 && y < h - 0.014 && n.y >= 0.0 && abs(o.x) < 0.27 && abs(o.y) < 0.32) { Q *= 0.45; if (r > 0.36) wake(lamp(fract(r * 19.0)) * (0.30 + 0.45 * fract(r * 53.0)) * (abs(o.x) < 0.03 || abs(o.y + 0.02) < 0.03 ? 0.4 : 1.0), 0.05 + 0.86 * fract(r * 7.0)); } return; }
  } else { // willows on both banks, with small lights hung in them
    for (int k = 0; k < 5; k++) {
      float f = float(k), sd = k % 2 == 0 ? -1.0 : 1.0, am = 0.08 + 0.11 * f, size = 0.245 - 0.032 * f, tx = sd * (k < 2 ? min(0.62, e - 0.06) + 0.05 * rnd(f, 3.0) : 0.30 + 0.10 * f + 0.06 * rnd(f, 4.0)); vec2 q = vec2(X - tx, y) / size; float a = q.x * 1.25, dome = 1.36 * sqrt(max(0.0, 1.0 - a * a * 0.92)) * (0.90 + 0.12 * n1(q.x * 5.0 + 9.0 * f, 7.0)); if (abs(q.x) > 0.90) { continue; }
      float strand = 0.55 * n1(q.x * 44.0 + 2.5 * sin(q.y * 1.7 + f) + 30.0 * f, 8.0) + 0.45 * n1(q.x * 117.0 + 5.0 * sin(q.y * 1.7 + f) + 30.0 * f, 8.5), end = 0.06 + (0.34 * n1(q.x * 15.0 + 50.0 * f, 9.0) + 0.16 * n1(q.x * 90.0 + 50.0 * f, 9.5)) * (0.25 + 0.75 * abs(a)), hole = n2(vec2(q.x * 20.0 + 1.6 * sin(q.y * 2.0), q.y * 2.6) + 20.0 * f); bool leaves = y > 0.0 && q.y < dome && q.y > end && (strand > 0.22 || q.y > 0.80 * dome) && (hole > 0.15 || q.y > 0.90 * dome); float trunk = abs(q.x - 0.05 * sin(q.y * 4.0 + f)) - (0.050 - 0.014 * q.y + 0.05 * exp(-q.y * 12.0));
      // The hung lights.
      float cw = 0.20, id = floor(q.x / cw), lx = q.x - (id + 0.5) * cw, ly = q.y - (0.34 + 0.62 * rnd(id, 70.0 + f)) * (1.0 - 0.55 * a * a), d = length(vec2(lx, ly)) * size; if (abs(id + 0.5) * cw < 0.72 && d < 0.030) { float gl = 1.4 * exp(-sq(d / 0.0032)) + 0.20 * exp(-d / 0.0068); wake(lamp(rnd(id, 80.0 + f)) * gl * (1.0 - 0.5 * am), 0.08 + 0.80 * rnd(id, 90.0 + f)); }
      if (leaves || (trunk < 0.0 && q.y < 0.95 && q.y > 0.0)) { float side = clamp(0.5 + 0.5 * a * sun, 0.0, 1.0), l1 = leaves ? (0.35 + 0.65 * strand) * (0.5 + 0.6 * side) * (0.55 + 0.45 * q.y / 1.3) : 0.35; Q = mix((leaves ? vec3(0.0105, 0.0170, 0.0145) : vec3(0.010, 0.008, 0.008)) * 1.4 * l1, mist, am); B = uBig * (0.030 + 0.110 * l1 + 0.14 * am); if (d > 0.012) { } return; }
    }
    float reed = 0.010 + 0.022 * n1(X * 7.0, 14.0) + 0.030 * sq(n1(X * 210.0, 15.0)) * smoothstep(0.18, 0.5, abs(X)); if (y < reed) { Q = mix(vec3(0.008, 0.012, 0.010), mist, 0.12); B = uBig * 0.05; return; }
    float far1 = 0.052 + 0.045 * n1(X * 2.1 + uSeed, 16.0) + 0.012 * n1(X * 26.0, 17.0); if (y < far1) { Q = mix(vec3(0.010, 0.014, 0.016), mist, 0.45); B = uBig * 0.11; vec2 c = vec2(X / 0.034, y / 0.022), n = floor(c); float r = rnd(n.x, n.y + 21.0), d = length((c - n - 0.5) * vec2(0.034, 0.022)); if (r > 0.74 && n.y < 2.0) wake(uLampA * 1.2 * exp(-sq(d / 0.0019)), 0.10 + 0.8 * fract(r * 13.0)); return; }
    float far2 = 0.125 + 0.070 * n1(X * 1.3 + 4.0 + uSeed, 18.0); if (y < far2) { Q = mix(vec3(0.012, 0.016, 0.022), mist, 0.68 + 0.2 * (1.0 - y / far2)); B = uBig * 0.15; return; }
  }
  float l0 = has, t0 = thr; vec3 k0 = L; Q = night(p, uHor); L = k0; has = l0; thr = t0;
}`, air: `
// Still water: what stands above lies in it upside down, broken up by slow waves; the nearer, the longer the smears.
float pick(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 water(vec2 p, float d, float rough) {
  float X = p.x / uZoom, far = 1.0 / (d + 0.035); vec2 w = ray(vec2(X * 0.022 * far + uTime * 0.0013, far * 0.055 + uTime * 0.0036)).rg - 0.5, f = ray(vec2(X * 0.068 * far - uTime * 0.0016, far * 0.16 - uTime * 0.0056)).gb - 0.5;
  float up = uHor + d * uZoom * 0.94, move = (0.010 + 0.14 * d) * rough; vec2 at = vec2(p.x + (w.x + f.x) * 0.5 * move * uZoom, up + (w.y + f.y * 0.8) * (0.008 + 0.46 * d) * rough * uZoom); at.y = max(at.y, uHor + 0.002);
  float s = (0.003 + 0.070 * d) * uZoom; vec3 c = 0.4 * lit(at) + 0.3 * lit(at + vec2(0.0, s)) + 0.3 * lit(at + vec2(0.0, 2.2 * s)); float glance = 0.34 + 0.48 * exp(-d * 5.0), top = smoothstep(0.10, 0.34, w.y + f.y);
  return c * glance * (0.85 + 0.4 * rough * top) * vec3(0.90, 0.96, 1.06) + vec3(0.0018, 0.0028, 0.0058);
}

// Paper lanterns that somebody has set on the water. They come slowly nearer; more of them as the place wakes.
vec3 lanterns(vec3 c, float X, float d) {
  for (int i = 0; i < 12; i++) {
    float f = float(i), run = f / 12.0 + uTime * 0.0040, ph = fract(run), age = floor(run), at = 0.012 * pow(46.0, ph), S = at * 2.1 + 0.030, size = 0.115 * at + 0.0030; if (d > at + 3.2 * size || d < at - 3.4 * size) continue;
    float gone = smoothstep(0.0, 0.10, ph) * smoothstep(1.0, 0.86, ph), cell = floor(X / S + 0.5 * mod(f, 2.0)), r = pick(vec2(cell + 57.0 * f, age + 3.0 * uSeed)), r2 = pick(vec2(cell + 91.0 * f, age + 40.0)); if (r > 0.62) continue; float lit1 = smoothstep(0.0, 0.10, uWake * 1.10 - 0.02 - 1.35 * r); if (lit1 <= 0.0) continue;
    float cx = (cell + 0.5 - 0.5 * mod(f, 2.0) + 0.34 * (r2 - 0.5)) * S + 0.10 * size * sin(uTime * 0.21 + 30.0 * r2); vec2 q = vec2(X - cx, at - d) / size; vec3 col = r2 < 0.55 ? uLampA : r2 < 0.82 ? uLampC : uLampB; float hw = 0.62 + 0.12 * clamp(q.y, 0.0, 1.6), box = max(abs(q.x) - hw, abs(q.y - 0.78) - 0.80), body = smoothstep(0.06, -0.06, box), warm = exp(-dot(q - vec2(0.0, 0.45), q - vec2(0.0, 0.45)) * 0.85), rib = 1.0 - 0.22 * smoothstep(0.10, 0.02, abs(abs(q.x) - 0.40));
    c = mix(c, (col * (0.22 + 0.95 * warm) + vec3(0.30, 0.22, 0.12) * warm) * rib, body * gone * lit1 * 0.92); float halo = 0.13 * exp(-length(q - vec2(0.0, 0.7)) * 0.95); float below = q.y < 0.0 ? 0.34 * exp(q.y * 0.80) * exp(-sq(q.x / (0.75 - 0.10 * q.y))) * smoothstep(-3.2, -1.2, q.y) : 0.0; c += col * (halo * (1.0 - body) + below) * gone * lit1; }
  return c;
}
vec3 air(vec2 p) { float d = (uHor - p.y) / uZoom; if (d < 0.0) return lit(p); vec3 c = water(p, d, uKind > 0.5 ? 0.45 : 0.75); return uKind > 0.5 ? c : lanterns(c, p.x / uZoom, d); }` },
    /* ---------- a lighthouse by the sea ---------- */
    coast: { motes: null, paint: `
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, e = 0.5 * uRes.x / uRes.y / z, sun = uMoon.x > 0.0 ? 1.0 : -1.0; vec3 mist = uLow * 1.05; if (y < 0.0) { kind = 0.0; Q = uLow * 0.15; return; }
  float cx = min(0.530, e - 0.105), q = X - cx, rock = 0.090 * exp(-sq(q / 0.150)) + 0.030 * exp(-sq((q + 0.16) / 0.09)) + 0.020 * smoothstep(0.30, 0.0, abs(q)); rock += rock * 0.55 * (folds(vec2(X * 9.0, 2.0)) - 0.45); float base = 0.092, H = 0.360, t = (y - base) / H;
  // The tower: broad stripes, a gallery, the room with the lamp, a small roof.
  if (t > -0.12 && t < 1.0) { float w = mix(0.0300, 0.0185, clamp(t, 0.0, 1.0)); if (abs(q) < w) { float u = q / w, round1 = sqrt(max(0.0, 1.0 - u * u)), light = 0.22 + 0.78 * clamp(0.55 * round1 + 0.60 * u * sun, 0.0, 1.0); bool band = fract(t * 2.5) > 0.5; vec3 c = band ? uLampC * 0.036 + vec3(0.006) : vec3(0.095, 0.100, 0.115); Q = mix(c * light, mist, 0.05); B = uBig * (band ? 0.05 : 0.14) * light; vec2 o = vec2(q + 0.002, fract(t * 4.0) - 0.5); if (abs(o.x) < 0.0034 && abs(o.y) < 0.090 && t > 0.10 && t < 0.92) { Q = vec3(0.004); B = vec3(0.0); wake(uLampA * 0.95, 0.10 + 0.60 * floor(t * 4.0) / 4.0); } if (t < 0.075 && abs(q + 0.002) < 0.0075) { Q = vec3(0.008, 0.006, 0.006); } return; } }
  float top = base + H; if (abs(q) < 0.0275 && y > top - 0.004 && y < top + 0.005) { Q = vec3(0.016, 0.017, 0.022); B = uBig * 0.06; return; } if (abs(q) < 0.0270 && y > top && y < top + 0.021) { float post = abs(fract(q / 0.0054) - 0.5); if (post > 0.42 || y > top + 0.0195) { Q = vec3(0.008); B = uBig * 0.03; return; } }
  vec2 lampAt = vec2(q, y - top - 0.024); float ld = length(lampAt); if (abs(q) < 0.0138 && y > top && y < top + 0.044) { float bar = abs(fract((q + 0.0138) / 0.0092) - 0.5); Q = vec3(0.020, 0.018, 0.016); B = vec3(0.0); wake(mix(uLampA, vec3(1.0, 0.93, 0.76), 0.6) * (0.55 + 0.9 * exp(-sq(ld / 0.0085))) * (bar > 0.44 ? 0.35 : 1.0), 0.0); return; }
  if (y >= top + 0.044 && y < top + 0.066 && abs(q) < 0.0165 * sqrt(max(0.0, 1.0 - sq((y - top - 0.044) / 0.022)))) { Q = uLampC * 0.020 + vec3(0.004); B = uBig * 0.05; return; } if (abs(q) < 0.0010 && y >= top + 0.060 && y < top + 0.092) { Q = vec3(0.005); return; }
  if (ld < 0.34) wake(mix(uLampA, vec3(1.0, 0.90, 0.72), 0.5) * (0.20 * exp(-ld / 0.022) + 0.055 * exp(-ld / 0.085)), 0.0);
  // The keeper's house beside it.
  vec2 h = vec2(q + 0.098, y - 0.050); if (abs(h.x) < 0.040 && h.y > -0.02 && h.y < 0.034) { Q = vec3(0.050, 0.052, 0.060) * (0.55 + 0.3 * sun * h.x / 0.040); B = uBig * 0.09; L = vec3(0.0); has = 0.0; vec2 w = vec2(abs(h.x) - 0.019, h.y - 0.016); if (abs(w.x) < 0.0070 && abs(w.y) < 0.0075) { Q = vec3(0.006); B = vec3(0.0); if (abs(w.x) > 0.0009 && abs(w.y) > 0.0009) wake(uLampA * 0.85, h.x < 0.0 ? 0.04 : 0.22); } if (abs(h.x) < 0.0052 && h.y < 0.021) Q = uLampB * 0.020 + vec3(0.005); return; }
  if (h.y >= 0.034 && h.y < 0.058 && abs(h.x) < 0.045 - 0.62 * (h.y - 0.034)) { Q = vec3(0.015, 0.012, 0.015) * (0.8 + 0.4 * step(0.5, fract(h.y / 0.0058))); B = uBig * 0.06; L = vec3(0.0); has = 0.0; return; } if (abs(h.x + 0.020) < 0.0048 && h.y >= 0.040 && h.y < 0.070) { Q = vec3(0.014, 0.011, 0.012); B = uBig * 0.05; return; }
  // The headland on the other side: grass above, bare stone below, and a path with lamps down to the water.
  float side = -X - min(0.300, e - 0.180), land = side > 0.0 ? 0.205 * smoothstep(0.0, 0.42, side) + 0.020 * smoothstep(0.0, 0.03, side) + 0.030 * (folds(vec2(X * 5.0, 7.0)) - 0.4) * smoothstep(0.0, 0.2, side) : -1.0;
  for (int k = 0; k < 9; k++) { float f = (float(k) + 0.5) / 9.0, sx = 0.030 + 0.46 * f, lh = 0.205 * smoothstep(0.0, 0.42, sx) + 0.020 * smoothstep(0.0, 0.03, sx) + 0.018; vec2 o = vec2(side - sx, y - lh); if (abs(o.x) < 0.0010 && o.y < 0.0 && o.y > -0.022) { Q = vec3(0.004); B = vec3(0.0); return; } float d = length(o); if (d < 0.040) { float g = 1.5 * exp(-sq(d / 0.0030)) + 0.15 * exp(-d / 0.0085); if (g > 0.006) wake(uLampB * g, 0.12 + 0.76 * f); } }
  float ground = max(rock, land); if (y < ground) { float t1 = (ground - y) / max(ground, 0.02), g = clamp(0.42 + 0.20 * relief(vec2(X * 7.0, y * 9.0 + 3.0), vec2(sun, 0.7), 0.05), 0.0, 1.0); bool grass = land > rock && t1 < 0.30 + 0.25 * n1(X * 30.0, 4.0); Q = mix((grass ? vec3(0.014, 0.022, 0.018) : vec3(0.017, 0.017, 0.022)) * (0.25 + 1.1 * g), mist, 0.10); B = uBig * (0.03 + 0.10 * g) * (1.0 - 0.5 * t1); return; }
  // Far boats, each with its lamp.
  for (int k = 0; k < 7; k++) { float f = float(k), bx = (f - 3.0) * 0.25 + 0.16 * (rnd(f, 8.0) - 0.5), s = 0.55 + 0.6 * rnd(f, 9.0); vec2 o = vec2(X - bx, y) / s; if (o.y < 0.006 && o.y > 0.0 && abs(o.x) < 0.016 - 0.5 * (0.006 - o.y)) { Q = mix(vec3(0.006), mist, 0.30); B = uBig * 0.05; return; } if (abs(o.x - 0.002) < 0.0006 && o.y < 0.026 && o.y > 0.0) { Q = mix(vec3(0.006), mist, 0.30); return; } float d = length(o - vec2(0.002, 0.027)); if (d < 0.018) { float g = 1.4 * exp(-sq(d / 0.0024)) + 0.14 * exp(-d / 0.005); if (g > 0.008) wake((k % 3 == 0 ? uLampC : uLampA) * g, 0.14 + 0.11 * f); } }
  float isle = 0.020 * smoothstep(0.30, 0.0, abs(X + 0.12)) * (0.6 + 0.8 * n1(X * 14.0, 12.0)); if (y < isle) { Q = mix(vec3(0.010, 0.012, 0.018), mist, 0.62); B = uBig * 0.12; return; }
  float h0 = has, t0 = thr; vec3 k0 = L; Q = night(p, uHor); L = k0; has = h0; thr = t0;
}`, air: `
// Still water: what stands above lies in it upside down, broken up by slow waves; the nearer, the longer the smears.
float pick(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 water(vec2 p, float d, float rough) {
  float X = p.x / uZoom, far = 1.0 / (d + 0.035); vec2 w = ray(vec2(X * 0.022 * far + uTime * 0.0013, far * 0.055 + uTime * 0.0036)).rg - 0.5, f = ray(vec2(X * 0.068 * far - uTime * 0.0016, far * 0.16 - uTime * 0.0056)).gb - 0.5;
  float up = uHor + d * uZoom * 0.94, move = (0.010 + 0.14 * d) * rough; vec2 at = vec2(p.x + (w.x + f.x) * 0.5 * move * uZoom, up + (w.y + f.y * 0.8) * (0.008 + 0.46 * d) * rough * uZoom); at.y = max(at.y, uHor + 0.002);
  float s = (0.003 + 0.070 * d) * uZoom; vec3 c = 0.4 * lit(at) + 0.3 * lit(at + vec2(0.0, s)) + 0.3 * lit(at + vec2(0.0, 2.2 * s)); float glance = 0.34 + 0.48 * exp(-d * 5.0), top = smoothstep(0.10, 0.34, w.y + f.y);
  return c * glance * (0.85 + 0.4 * rough * top) * vec3(0.90, 0.96, 1.06) + vec3(0.0018, 0.0028, 0.0058);
}

// The lighthouse turns its beam once in three quarters of a minute. One sees it only from the side, as a soft bar in the haze; the lamp itself stays as bright as it is.
vec3 beam(vec2 P) {
  float e = 0.5 * uRes.x / uRes.y / uZoom, a = uTime * 0.14, c = cos(a), way = c < 0.0 ? -1.0 : 1.0, open = c * c; vec2 q = P - vec2(min(0.530, e - 0.105), 0.476); float along = q.x * way; if (along < 0.0) return vec3(0.0); float len = 0.12 + 0.85 * open, wide = 0.0055 + 0.060 * along / max(0.25, sqrt(open)); return mix(uLampA, vec3(1.0, 0.92, 0.76), 0.6) * 0.085 * (0.25 + 0.75 * uWake) * open * smoothstep(0.0, 0.03, along) * exp(-along / len) * exp(-sq((q.y + 0.03 * along) / wide));
}
vec3 air(vec2 p) {
  float d = (uHor - p.y) / uZoom; vec2 P = vec2(p.x, p.y - uHor) / uZoom; if (d < 0.0) return lit(p) + beam(P); vec3 c = water(p, d, 1.0) + 0.35 * beam(vec2(P.x, d)) * exp(-d * 3.0); float X = P.x, far = 1.0 / (d + 0.05); float swell = ray(vec2(X * 0.030 * far, far * 0.10 + uTime * 0.0050)).g; c += (uLow * 0.16 + uGlow * 0.020) * smoothstep(0.56, 0.74, swell) * exp(-d * 2.0); return c;
}` },
    /* ---------- open hills ---------- */
    hills: { motes: { n: 64, drift: [0.004, 0.004, 0.030, 9], a: [1.0, 0.88, 0.46], b: [0.80, 1.0, 0.56], band: [0.02, 0.62], wake: 0.95, bright: 0.62 }, paint: `
// Rolling hills, near (0) to far (3). Only smooth waves, so that both programs find the same place on them.
float hill(float X, int i) { float f = float(i), a = uSeed * 1.7 + 2.1 * f; return (i == 0 ? 0.012 : i == 1 ? 0.074 : i == 2 ? 0.136 : 0.198) + (0.020 + 0.009 * f) * sin(X * (2.3 + 0.5 * f) + a) + (0.012 + 0.003 * f) * sin(X * (5.1 - 0.4 * f) + 2.3 * a) + 0.004 * sin(X * 13.0 + a); }
// The windmills: across, which hill, how large.
vec3 mill(int k) { return k == 0 ? vec3(-0.62, 1.0, 0.150) : k == 1 ? vec3(0.58, 1.0, 0.168) : k == 2 ? vec3(-0.335, 2.0, 0.088) : k == 3 ? vec3(0.335, 3.0, 0.060) : k == 4 ? vec3(0.80, 3.0, 0.054) : vec3(-0.82, 3.0, 0.058); }
vec2 foot(int k, vec3 m) { float s = max(0.0, 0.5 * uRes.x / uRes.y / uZoom - 0.085), x = clamp(m.x, -s, s); return vec2(x, hill(x, int(m.y + 0.5)) - 0.004); }
bool away(int k) { return k > 3 && 0.5 * uRes.x / uRes.y / uZoom < 0.585; } // on an upright screen the two outermost would stand on others

void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, e = 0.5 * uRes.x / uRes.y / z, sun = uMoon.x > 0.0 ? 1.0 : -1.0; vec3 mist = uLow * 1.05;
  for (int i = 0; i < 4; i++) {
    float f = float(i), h = hill(X, i) + (i == 0 ? 0.013 * sq(n1(X * 230.0, 41.0)) * (0.35 + n1(X * 17.0, 42.0)) : 0.0), am = i == 0 ? 0.02 : i == 1 ? 0.12 : i == 2 ? 0.34 : 0.58;
    // What stands on this hill comes before the hill itself.
    if (uVar.z < 0.5) { for (int k = 0; k < 6; k++) { vec3 m = mill(k); if (int(m.y + 0.5) != i || away(k)) continue; vec2 q = (vec2(X, y) - foot(k, m)) / m.z; if (abs(q.x) > 0.5 || q.y > 1.3 || q.y < -0.1) continue; float w = mix(0.235, 0.135, clamp(q.y, 0.0, 1.0));
        bool cap1 = q.y >= 0.97 && q.y < 1.16 && abs(q.x) < 0.160 * sqrt(max(0.0, 1.0 - sq((q.y - 0.97) / 0.19))), deck = abs(q.y - 0.34) < 0.012 && abs(q.x) < 0.30; if ((q.y < 0.98 && abs(q.x) < w) || cap1 || deck) { float light = 0.35 + 0.65 * clamp(0.5 + 0.5 * q.x / w * sun, 0.0, 1.0); Q = mix((cap1 ? vec3(0.018, 0.014, 0.015) : deck ? vec3(0.010) : vec3(0.052, 0.050, 0.055)) * light, mist, am); B = uBig * (0.03 + 0.09 * light + 0.14 * am); L = vec3(0.0); has = 0.0;
          vec2 o = vec2(q.x, fract(q.y * 3.0) - 0.5); if (!cap1 && !deck && q.y > 0.05 && q.y < 0.95 && abs(o.x) < 0.040 && abs(o.y) < 0.17) { Q *= 0.25; wake(uLampA * (abs(o.x) < 0.006 ? 0.3 : 0.95) * (1.0 - 0.5 * am), 0.06 + 0.13 * float(k) + 0.08 * floor(q.y * 3.0)); } return; } } }
    else if (uVar.z < 1.5) { // the old wall, and the gate that stands open
      if (i == 1) { float gx = -min(0.500, e - 0.135), by = hill(gx, 1), right = gx + 0.150, d = X - gx, tall = 0.150 - 0.115 * smoothstep(0.05, 0.150, d) * (0.75 + 0.5 * n1(X * 26.0, 21.0)) + 0.006 * step(0.5, fract(X / 0.030)); vec2 g = vec2(d, y - by); float arch = g.y > 0.085 ? length(vec2(g.x, g.y - 0.085)) - 0.054 : abs(g.x) - 0.054;
        if (X < right && g.y < tall && g.y > -0.05) { vec2 b = vec2(X / 0.0230 + 0.5 * mod(floor(g.y / 0.0115), 2.0), g.y / 0.0115), o = abs(fract(b) - 0.5); if (arch > 0.0) { float r = rnd(floor(b.x), floor(b.y) + 9.0); Q = mix(vec3(0.026, 0.021, 0.021) * (0.55 + 0.7 * r) * (0.45 + 0.55 * smoothstep(0.50, 0.40, max(o.x, o.y))), mist, 0.10); B = uBig * (0.05 + 0.05 * r); if (arch < 0.012) { Q *= 1.7; } float ivy = n2(vec2(X * 55.0, y * 55.0)) + 0.9 * (g.y / tall - 0.75); if (ivy > 0.72) { Q = vec3(0.007, 0.013, 0.009) * (0.6 + ivy); if (rnd(floor(X * 170.0), floor(y * 170.0)) > 0.86) wake(uLampC * 1.1 * exp(-sq(length((fract(vec2(X, y) * 170.0) - 0.5) / 170.0) / 0.0016)), 0.15 + 0.7 * rnd(floor(X * 170.0), 3.0)); } vec2 ld = vec2(abs(g.x) - 0.075, g.y - 0.098); float d1 = length(ld); wake(uLampA * (1.3 * exp(-sq(d1 / 0.0042)) + 0.24 * exp(-d1 / 0.0150)), 0.03 + (g.x > 0.0 ? 0.06 : 0.0)); return; }
          if (g.y > 0.0) { // through the gate: a brighter morning
            float glow = smoothstep(0.0, 0.14, g.y); Q = mix(uLampA * 0.050, uLow * 1.6, glow); B = uBig * (0.55 - 0.25 * glow); wake(mix(uLampA, vec3(1.0, 0.90, 0.70), 0.5) * (0.34 - 0.20 * glow), 0.02); if (abs(abs(g.x) - 0.049) < 0.0042) { Q = vec3(0.012, 0.009, 0.008); B = uBig * 0.04; L = vec3(0.0); } return; } }
        // The leaf of the gate, turned outwards.
        vec2 l = vec2(d - 0.056, y - by); if (l.x > 0.0 && l.x < 0.034 && l.y > 0.004 - 0.12 * l.x && l.y < 0.128 + 0.10 * l.x) { float plank = abs(fract(l.x / 0.0085) - 0.5); Q = vec3(0.024, 0.016, 0.012) * (plank > 0.44 ? 0.4 : 0.9); B = uBig * 0.06; if (abs(l.y - 0.030) < 0.0028 || abs(l.y - 0.100) < 0.0028) Q = vec3(0.007); return; } }
      if (i == 1) { float tx = min(0.570, e - 0.150); vec2 t = (vec2(X, y) - vec2(tx, hill(tx, 1) - 0.004)) / 0.235; if (abs(t.x) < 1.05 && t.y > -0.05 && t.y < 1.6) {
          float crown = length((t - vec2(0.0, 0.92)) / vec2(0.80, 0.50)) + 0.42 * (n2(t * 4.2 + 7.0) - 0.5) + 0.22 * (n2(t * 13.0) - 0.5) + 0.12 * (n2(t * 37.0) - 0.5), trunk = abs(t.x - 0.03 * sin(t.y * 5.0)) - (0.050 - 0.020 * t.y + 0.07 * exp(-max(t.y, 0.0) * 14.0)), limb = min(cap(t, vec2(0.0, 0.42), vec2(-0.34, 0.80)), cap(t, vec2(0.0, 0.36), vec2(0.36, 0.78))) - 0.016;
          vec2 cw = vec2(0.150, 0.130), id = floor(t / cw), o = (fract(t / cw) - 0.5) * cw + 0.080 * (vec2(rnd(id.x, id.y + 71.0), rnd(id.x, id.y + 72.0)) - 0.5); float r = rnd(id.x, id.y + 73.0), d1 = length(o) * 0.235, mid = length(((id + 0.5) * cw - vec2(0.0, 0.88)) / vec2(0.78, 0.48)); if (r > 0.42 && mid < 0.92) wake(lamp(fract(r * 9.0)) * (1.3 * exp(-sq(d1 / 0.0027)) + 0.17 * exp(-d1 / 0.0060)), 0.08 + 0.80 * fract(r * 31.0));
          if (crown < 1.0 || (trunk < 0.0 && t.y < 0.9) || limb < 0.0) { bool leaf = crown < 1.0; float b = 0.5 * n2(t * 8.0 + 3.0) + 0.5 * n2(t * 40.0), light = leaf ? clamp(0.30 + 0.55 * (1.0 - crown) + 0.55 * (b - 0.5) + 0.25 * t.x * sun + 0.30 * (t.y - 0.9), 0.05, 1.0) : 0.30; Q = mix((leaf ? vec3(0.014, 0.023, 0.019) : vec3(0.014, 0.011, 0.011)) * (0.5 + 1.5 * light), mist, 0.09); B = uBig * (0.030 + 0.16 * light); return; } } }
    } else if (i > 0) { // the dishes that listen
      for (int k = 0; k < 6; k++) { float g = float(k), hi = k < 2 ? 1.0 : k < 4 ? 2.0 : 3.0; if (int(hi + 0.5) != i) continue; float s = k < 2 ? 0.118 : k < 4 ? 0.070 : 0.044, dx = clamp(k == 0 ? -0.600 : k == 1 ? 0.590 : k == 2 ? -0.340 : k == 3 ? 0.350 : k == 4 ? 0.780 : -0.830, -max(0.0, e - 0.090), max(0.0, e - 0.090)), lean = 0.50 - 0.16 * rnd(g, 31.0); vec2 q = (vec2(X, y) - vec2(dx, hill(dx, i))) / s; if (abs(q.x) > 1.25 || q.y > 2.6 || q.y < -0.15) continue; vec2 c = turn(-lean) * (q - vec2(0.0, 1.30)); // looking up to the right
        float bowl = c.y - 0.42 * c.x * c.x, rim = 0.40, feed = min(cap(c, vec2(-0.72, 0.24), vec2(0.0, 0.88)), min(cap(c, vec2(0.72, 0.24), vec2(0.0, 0.88)), cap(c, vec2(0.0, 0.02), vec2(0.0, 0.88)))); float leg = min(cap(q, vec2(-0.30, 0.0), vec2(0.0, 1.27)), min(cap(q, vec2(0.30, 0.0), vec2(0.0, 1.27)), cap(q, vec2(-0.19, 0.46), vec2(0.19, 0.46)))); bool in1 = abs(c.x) < 0.98 && bowl > -0.10 * (1.0 - c.x * c.x) - 0.02 && c.y < rim + 0.012;
        if (in1) { bool inner = bowl > 0.0; float el = sq(c.x / 0.98) + sq((c.y - rim) / 0.12); float light = 0.40 + 0.60 * clamp(0.5 + 0.45 * c.x * sun + 0.3 * c.y, 0.0, 1.0); if (inner && el > 1.0 && c.y > rim - 0.001) { } else { Q = mix(vec3(0.075, 0.078, 0.090) * light * (abs(fract(c.x * 4.0) - 0.5) > 0.47 ? 0.6 : 1.0), mist, am); B = uBig * (0.05 + 0.13 * light + 0.12 * am); L = vec3(0.0); has = 0.0; float u = (c.x + 0.98) / 1.96 * 11.0, v = fract(u) - 0.5, bd = length(vec2(v / 11.0 * 1.96, c.y - rim)) * s; wake(mix(uLampB, uLampA, 0.3) * (1.3 * exp(-sq(bd / 0.0026)) + 0.16 * exp(-bd / 0.0060)) * (1.0 - 0.4 * am), 0.05 + 0.13 * g + 0.10 * abs(floor(u) - 5.0) / 5.0); return; } }
        if (feed < 0.012 || leg < 0.030) { Q = mix(vec3(0.020, 0.021, 0.026), mist, am); B = uBig * (0.04 + 0.12 * am); return; } float tip = length(c - vec2(0.0, 0.90)) * s; if (tip < 0.022) wake(uLampC * (1.3 * exp(-sq(tip / 0.0026)) + 0.16 * exp(-tip / 0.0060)), 0.02 + 0.12 * g); }
    }
    if (y < h) {
      float d = h - y, n = fbm(vec3(X * (9.0 - 1.6 * f), (d + 0.02) * (26.0 - 5.0 * f), uSeed + f), 5, 0.0), slope = (hill(X - 0.01, i) - hill(X + 0.01, i)) / 0.02 * sun, light = clamp(0.48 + 0.75 * slope + 0.55 * (n - 0.5) + 0.25 * exp(-d * 40.0), 0.0, 1.2); vec3 grass = mix(vec3(0.015, 0.027, 0.022), vec3(0.032, 0.040, 0.027), n); if (i == 0) { float blades = 0.0; for (int j = 0; j < 2; j++) { float lr = log(d + 0.03) * 8.0 + 0.5 * float(j) + 0.25 * n1(X * 9.0, 43.0), row = floor(lr), up = 1.0 - fract(lr), k = 8.0 / (exp((row + 0.5) / 8.0) + 0.02), tall1 = n1(X * k * 5.5 + 31.0 * row, 44.0 + float(j)); blades = max(blades, smoothstep(-0.06, 0.16, tall1 - 0.95 * up) * (0.30 + 0.70 * up)); } grass *= 0.62 + 1.45 * blades + 0.35 * n; light += 0.16; }
      Q = mix(grass * (0.22 + 0.95 * light), mist * (0.8 + 0.3 * exp(-d * 18.0)), am + (1.0 - am) * 0.30 * smoothstep(0.050, 0.0, abs(d - 0.055)) * (i > 0 ? 1.0 : 0.0)); B = uBig * (0.030 + 0.110 * light + 0.12 * am); L = vec3(0.0); has = 0.0; kind = 0.5;
      if (i == 0) { // flowers in the near grass; each opens a small light
        float dd = -y + 0.05, row = floor(log(dd * 24.0 + 0.6) * 5.2), at = (exp((row + 0.5) / 5.2) - 0.6) / 24.0, S = 0.030 + 0.150 * at; float id = floor(X / S + 0.5 * mod(row, 2.0)), r = rnd(id, row + 100.0), r2 = rnd(id, row + 200.0); vec2 o = vec2(X - (id + 0.5 - 0.5 * mod(row, 2.0) + 0.7 * (r2 - 0.5)) * S, dd - at + 0.3 * S * (r - 0.5)); float s = 0.0021 + 0.0165 * at, q = length(o); if (r > 0.42 && q < 6.0 * s) { float pet = 0.75 + 0.25 * sin(5.0 * atan(o.y, o.x) + 6.0 * r2), g = smoothstep(s * pet * 1.15, s * pet * 0.80, q); vec3 c = lamp(fract(r2 * 7.0)); Q = mix(Q, c * 0.060, g); wake(c * (0.62 * g + 0.40 * exp(-sq(q / (0.4 * s))) + 0.075 * exp(-q / (1.7 * s))), 0.05 + 0.86 * fract(r * 13.0)); }
        if (uVar.z > 0.5 && uVar.z < 1.5) { // stepping stones from the gate to where one stands
          for (int k = 0; k < 9; k++) { float t = (float(k) + 0.5) / 9.0; vec2 c = vec2(mix(-min(0.500, e - 0.135) + 0.02, -0.33 + 0.05 * sin(5.0 * t), sqrt(t)), mix(0.045, -0.30, t * t * 0.8 + 0.2 * t)); vec2 o2 = (vec2(X, y) - c) / vec2(1.0, 0.36); float r3 = length(o2) - (0.013 + 0.030 * t) * (0.92 + 0.08 * sin(3.0 * atan(o2.y, o2.x) + float(k))); if (r3 < 0.0) { L = vec3(0.0); Q = vec3(0.040, 0.038, 0.040) * (0.6 + 0.5 * n); B = uBig * 0.12; wake(uLampA * (0.10 + 0.24 * smoothstep(-0.02, 0.0, r3)), 0.05 + 0.80 * t); } else if (r3 < 0.030) wake(uLampA * 0.10 * exp(-r3 / 0.008), 0.05 + 0.80 * t); } } }
      return;
    }
  }
  float h0 = has, t0 = thr; vec3 k0 = L; Q = night(p, uHor); L = k0; has = h0; thr = t0; kind = 1.0;
}`, air: `
// Rolling hills, near (0) to far (3). Only smooth waves, so that both programs find the same place on them.
float hill(float X, int i) { float f = float(i), a = uSeed * 1.7 + 2.1 * f; return (i == 0 ? 0.012 : i == 1 ? 0.074 : i == 2 ? 0.136 : 0.198) + (0.020 + 0.009 * f) * sin(X * (2.3 + 0.5 * f) + a) + (0.012 + 0.003 * f) * sin(X * (5.1 - 0.4 * f) + 2.3 * a) + 0.004 * sin(X * 13.0 + a); }
// The windmills: across, which hill, how large.
vec3 mill(int k) { return k == 0 ? vec3(-0.62, 1.0, 0.150) : k == 1 ? vec3(0.58, 1.0, 0.168) : k == 2 ? vec3(-0.335, 2.0, 0.088) : k == 3 ? vec3(0.335, 3.0, 0.060) : k == 4 ? vec3(0.80, 3.0, 0.054) : vec3(-0.82, 3.0, 0.058); }
vec2 foot(int k, vec3 m) { float s = max(0.0, 0.5 * uRes.x / uRes.y / uZoom - 0.085), x = clamp(m.x, -s, s); return vec2(x, hill(x, int(m.y + 0.5)) - 0.004); }
bool away(int k) { return k > 3 && 0.5 * uRes.x / uRes.y / uZoom < 0.585; } // on an upright screen the two outermost would stand on others

vec3 air(vec2 p) {
  vec3 c = lit(p); float X = p.x / uZoom, y = (p.y - uHor) / uZoom;
  if (uKind < 0.5) for (int k = 0; k < 6; k++) { // the wings turn slowly, each mill at a pace of its own
    if (away(k)) continue; vec3 m = mill(k); vec2 q = (vec2(X, y) - foot(k, m)) / m.z - vec2(0.0, 1.03); float r = length(q); if (r > 0.98) continue; float a = atan(q.y, q.x) + uTime * (0.20 + 0.05 * float(k % 3)) * (k % 2 == 0 ? 1.0 : -1.0) + float(k), w = (fract(a / TAU * 4.0) - 0.5) / 4.0 * TAU * r, soft = 0.0011 / m.z, arm = smoothstep(0.014 + soft, 0.014 - soft, abs(w)) * smoothstep(0.97, 0.95, r), sail = smoothstep(-soft, soft, w) * smoothstep(0.125 + soft, 0.125 - soft, w) * smoothstep(0.24, 0.26, r) * smoothstep(0.955, 0.935, r), net = max(smoothstep(0.42, 0.47, abs(fract(r * 15.0) - 0.5)), smoothstep(0.108, 0.114, w)); float am = m.y < 1.5 ? 0.10 : m.y < 2.5 ? 0.32 : 0.55;
    vec3 dark = mix(vec3(0.0065, 0.0066, 0.0085), uLow * 1.0, am) + uGlow * (0.030 + 0.10 * am); c = mix(c, dark, clamp(arm + sail * (0.34 + 0.50 * net), 0.0, 1.0)); float hub = r * m.z; c += uLampA * uWake * (0.55 * exp(-sq(hub / 0.0030)) + 0.05 * exp(-hub / 0.010)); }
  float low = smoothstep(0.24, 0.02, abs(y - 0.075)), n = 0.6 * ray(vec2(y * 0.85 + 0.02 * sin(X * 3.0), X * 0.085 + uTime * 0.0007)).r + 0.4 * ray(vec2(y * 1.7 + 0.03 * sin(X * 4.0 + 2.0), X * 0.19 - uTime * 0.0010)).g; return c + (uLow * 0.24 + uGlow * 0.08) * low * smoothstep(0.38, 0.74, n);
}` },
    /* ---------- a forest that has taken a machine back ---------- */
    forest: { motes: { n: 70, drift: [0.003, 0.005, 0.030, 8], a: [0.72, 1.0, 0.60], b: [1.0, 0.86, 0.50], band: [0.04, 0.85], wake: 0.9, bright: 0.50 }, paint: `
float gear(vec2 q, float R, float n) { float r = length(q), a = atan(q.y, q.x) / TAU * n, t = smoothstep(0.18, 0.30, abs(fract(a) - 0.5)); return r - R * (1.0 - 0.115 * (1.0 - t)); }
void iron(vec2 q, float light, float moss) { float rust = fbm(vec3(q * 30.0, 5.0 + uSeed), 5, 0.0), m = smoothstep(0.50, 0.62, moss + 0.55 * (fbm(vec3(q * 17.0, 9.0), 4, 0.0) - 0.5)); vec3 c = mix(vec3(0.034, 0.026, 0.024), vec3(0.030, 0.034, 0.038), smoothstep(0.35, 0.65, rust)) * (0.45 + 0.75 * rust); c = mix(c, vec3(0.014, 0.026, 0.013) * (0.6 + 0.9 * rust), m); Q = c * light; B = uBig * (0.030 + 0.10 * light) * (0.6 + 0.4 * m); L = vec3(0.0); has = 0.0; }
void paint(vec2 p) {
  float z = uZoom, X = p.x / z, y = (p.y - uHor) / z, e = 0.5 * uRes.x / uRes.y / z, sun = uMoon.x > 0.0 ? 1.0 : -1.0; vec3 mist = uLow * 0.95; float floor1 = 0.010 * sin(X * 6.0 + uSeed) + 0.012 * n1(X * 23.0, 3.0);
  // Ferns and mushrooms along the front of the clearing.
  for (int k = 0; k < 14; k++) { float f = float(k), r = rnd(f, 11.0), r2 = rnd(f, 12.0), mx = (f - 6.5) * 0.135 + 0.07 * (r - 0.5), s = 0.020 + 0.024 * r2, my = -0.030 - 0.10 * rnd(f, 13.0); vec2 q = (vec2(X, y) - vec2(mx, my)) / s; if (abs(q.x) > 1.7 || q.y < -0.4 || q.y > 2.4) continue; if (r > 0.38) { float capY = 1.30, dome = length(vec2(q.x / 1.0, (q.y - capY) / 0.62)) - 1.0, stem = abs(q.x - 0.06 * sin(q.y * 2.0 + f)) - 0.17 - 0.06 * exp(-q.y * 4.0); vec3 c = r2 > 0.5 ? uLampA : uLampB; float when = 0.05 + 0.82 * rnd(f, 14.0); if (dome < 0.0 && q.y > capY - 0.10) { float spot = length(fract(q * 2.1 + r) - 0.5); iron(q, 0.4, 0.0); Q = c * 0.020 + vec3(0.006); wake(c * (0.34 + 0.40 * smoothstep(0.62, -0.10, q.y - capY)) * (spot < 0.20 ? 1.7 : 1.0), when); return; } if (stem < 0.0 && q.y < capY && q.y > -0.05) { Q = vec3(0.026, 0.024, 0.021); B = uBig * 0.05; L = vec3(0.0); has = 0.0; wake(c * 0.30 * smoothstep(0.2, 1.3, q.y), when); return; } float d = length(q - vec2(0.0, capY - 0.1)); if (d < 2.2) { float g = 0.105 * exp(-(max(d - 0.8, 0.0)) * 2.4); if (g > 0.004 && has == 0.0) wake(c * g, when); } } }
  for (int k = 0; k < 9; k++) { float f = float(k), r = rnd(f, 21.0), fx = (f - 4.0) * 0.215 + 0.10 * (r - 0.5), s = 0.075 + 0.045 * rnd(f, 22.0), fy = -0.075 - 0.05 * rnd(f, 23.0); vec2 q = (vec2(X, y) - vec2(fx, fy)) / s; if (abs(q.x) > 1.2 || q.y < 0.0 || q.y > 1.3) continue; for (int j = 0; j < 7; j++) { float a = (float(j) - 3.0) * 0.36 + 0.10 * sin(f + float(j)), len = 1.10 - 0.05 * abs(float(j) - 3.0); vec2 dir = vec2(sin(a), cos(a)); float u = dot(q, dir), v = dot(q, vec2(dir.y, -dir.x)) + 0.32 * u * u * sin(a); if (u < 0.0 || u > len) continue; float wide = 0.105 * sin(3.0 * pow(u / len, 0.6)) * (0.55 + 0.45 * abs(sin(u * 38.0))); if (abs(v) < wide) { float l1 = 0.4 + 0.6 * u; Q = vec3(0.010, 0.019, 0.012) * l1; B = uBig * 0.07 * l1; L = vec3(0.0); has = 0.0; wake(vec3(0.40, 0.80, 0.42) * 0.045 * l1, 0.1 + 0.7 * r); return; } } }
  // The machine: a rounded body with a round window, a pipe, and two wheels that have not turned for a long time.
  float mx = min(0.500, e - 0.130); vec2 m = vec2(X - mx, y - floor1 * 0.3); float body = length(max(abs(m - vec2(0.0, 0.095)) - vec2(0.080, 0.062), 0.0)) - 0.034, light = 0.55 + 0.45 * clamp(0.5 + 3.0 * m.x * sun + 2.0 * (m.y - 0.1), 0.0, 1.0);
  if (body < 0.0 && m.y > 0.0) { iron(m, light, 0.10 + 1.9 * smoothstep(0.10, 0.19, m.y) * (0.6 + 0.6 * n1(m.x * 24.0, 31.0))); float seam = min(abs(m.y - 0.045), abs(abs(m.x) - 0.068)); if (seam < 0.0014) Q *= 0.35; vec2 bolt = vec2(fract(m.x / 0.022) - 0.5, (m.y - 0.052) / 0.022); if (length(bolt) < 0.12) Q *= 1.8; vec2 w = m - vec2(-0.018, 0.108); float r = length(w); if (r < 0.041) { iron(w * 2.0, light * 1.5, 0.0); if (r < 0.033) { Q = vec3(0.005, 0.006, 0.007); B = uBig * 0.03; float leaf = n2(vec2(w.x * 90.0, w.y * 60.0)); wake(mix(uLampA, vec3(1.0, 0.86, 0.56), 0.4) * (0.72 - 9.0 * r) * (abs(w.x) < 0.0014 || abs(w.y) < 0.0014 ? 0.35 : 1.0) * (leaf > 0.66 ? 0.45 : 1.0) + uLampA * 0.18, 0.03); } }
    for (int k = 0; k < 4; k++) { vec2 o = m - vec2(0.045 + 0.018 * float(k % 2), 0.092 + 0.020 * float(k / 2)); float d = length(o); if (d < 0.0050) { Q = vec3(0.008); wake(lamp(rnd(float(k), 33.0)) * 1.0, 0.16 + 0.19 * float(k)); } } return; }
  vec2 pq = m - vec2(0.050, 0.0); float pipe = max(abs(pq.x) - 0.0135, abs(pq.y - 0.215) - 0.075), lip = max(abs(pq.x) - 0.0180, abs(pq.y - 0.286) - 0.006); if (min(pipe, lip) < 0.0) { iron(pq, light, 0.25 + 1.6 * smoothstep(0.23, 0.29, pq.y)); return; } { vec2 t = pq - vec2(0.0, 0.292); if (t.y > 0.0 && t.y < 0.060) { float tuft = abs(t.x - 0.016 * sin(t.y * 60.0 + 40.0 * floor(t.x / 0.008))) - 0.026 * (1.0 - t.y / 0.055); if (tuft < 0.0 && n2(vec2(t.x * 190.0, t.y * 90.0)) > 0.36) { Q = vec3(0.011, 0.022, 0.012); B = uBig * 0.10; L = vec3(0.0); has = 0.0; return; } } }
  vec2 g1 = m - vec2(-0.150, 0.070); float w1 = gear(g1, 0.092, 16.0); if (w1 < 0.0 && m.y > 0.0) { float r = length(g1), a = fract(atan(g1.y, g1.x) / TAU * 6.0); if (r < 0.026 || r > 0.066 || min(a, 1.0 - a) * r < 0.0075) { iron(g1, light * 0.85, 0.12 + 1.5 * smoothstep(0.02, 0.09, g1.y)); if (r < 0.0085) wake(uLampA * 0.7, 0.30); return; } }
  float gx = -min(0.520, e - 0.110); vec2 g2 = vec2(X - gx, y - 0.026); float w2 = gear(g2, 0.140, 20.0); if (w2 < 0.0 && y > floor1) { float r = length(g2), a = fract(atan(g2.y, g2.x) / TAU * 8.0 + 0.2); if (r < 0.034 || r > 0.106 || min(a, 1.0 - a) * r < 0.0085) { iron(g2, 0.55 + 0.35 * clamp(0.5 + 3.0 * g2.x * sun, 0.0, 1.0), 0.15 + 1.4 * smoothstep(0.03, 0.13, g2.y)); float tooth = fract(atan(g2.y, g2.x) / TAU * 20.0) - 0.5, d = length(vec2(tooth / 20.0 * TAU * 0.120, r - 0.120)); wake(uLampB * (1.0 * exp(-sq(d / 0.0032)) + 0.12 * exp(-d / 0.0075)), 0.12 + 0.70 * abs(atan(g2.y, g2.x) / PI)); return; } }
  if (y < floor1) { float d = floor1 - y, n = fbm(vec3(X * 14.0, d * 40.0, 2.0 + uSeed), 5, 0.0); Q = mix(vec3(0.013, 0.017, 0.012), vec3(0.020, 0.017, 0.014), n) * (0.35 + 0.8 * n) + mist * 0.10 * exp(-d * 14.0); B = uBig * (0.03 + 0.12 * n * exp(-d * 5.0)); if (has == 0.0) { vec2 c = vec2(X, d) * vec2(24.0, 60.0), i = floor(c); float r = rnd(i.x, i.y + 60.0); if (r > 0.90) { float q = length((fract(c) - 0.5) / vec2(24.0, 60.0)); wake(uLampB * 0.55 * exp(-sq(q / 0.0022)), 0.1 + 0.8 * fract(r * 77.0)); } } kind = 0.5; return; }
  // Trunks, four rows deep, the nearest only at the sides.
  for (int i = 0; i < 4; i++) { float f = float(i), W = i == 0 ? 0.330 : i == 1 ? 0.190 : i == 2 ? 0.110 : 0.066, am = i == 0 ? 0.04 : i == 1 ? 0.24 : i == 2 ? 0.48 : 0.70, id = floor(X / W), r = rnd(id, 41.0 + f), r2 = rnd(id, 45.0 + f), tx = (id + 0.5 + 0.45 * (r - 0.5)) * W, bend = 0.012 * sin(y * 5.0 + 9.0 * r), w = W * (0.075 + 0.075 * r2) * (1.0 + 1.4 * exp(-(y - floor1) * 16.0)) * (1.0 - 0.18 * y); if (i == 0 && abs(tx) < 0.40) continue; float d = X - tx - bend; vec3 l0 = L; float h0 = has;
    if (abs(d) < w) { float u = d / w, bark = fbm(vec3(d * 46.0 / (1.0 + f), y * 7.0, id + 7.0 * f), 5, 0.0), l1 = 0.30 + 0.70 * clamp(0.5 + 0.5 * u * sun, 0.0, 1.0); Q = mix(vec3(0.017, 0.015, 0.015) * (0.4 + 1.0 * bark) * l1, mist * (0.55 + 0.45 * exp(-y * 3.0)), am); B = uBig * ((0.02 + 0.10 * l1 * bark) * (1.0 - am) + 0.16 * am * (0.4 + 0.6 * exp(-y * 2.0))); L = l0 * (1.0 - 0.8 * step(float(i), 1.5)); if (i < 2) { float shelf = fract(y * 7.0 + 5.0 * r), sy = floor(y * 7.0 + 5.0 * r); float on1 = rnd(id + 3.0 * sy, 51.0 + f); vec2 o = vec2(abs(u) - 0.86, (shelf - 0.5) / 7.0); if (on1 > 0.62 && y < 0.55 && length(o * vec2(w, 1.0) / vec2(0.013, 0.0055)) < 1.0 && o.y > -0.001) { L = vec3(0.0); wake(uLampB * 0.42, 0.10 + 0.8 * on1 * on1); } } return; } }
  // Between them the light of the clearing, leaves overhead.
  float crown = fbm(vec3(X * 5.0, y * 5.0, 7.0 + uSeed), 6, 0.0) + 0.75 * (y - 0.62), h0 = has, t0 = thr; vec3 k0 = L; Q = night(p, uHor); Q = mix(Q, mist * 0.9, 0.55 * exp(-y * 2.6)); float leaf = smoothstep(0.50, 0.60, crown); Q = mix(Q, vec3(0.0070, 0.0105, 0.0100) + mist * 0.10, leaf); float shaft = smoothstep(0.50, 0.75, n1((X + 0.42 * sun * y) * 9.0 + uSeed, 61.0)); B = mix(B, uBig * 0.05, leaf) + uBig * 0.10 * shaft * exp(-sq((y - 0.30) * 2.2)); L = k0; has = h0; thr = t0; kind = 1.0;
}`, air: `
vec3 air(vec2 p) {
  vec3 c = lit(p); float X = p.x / uZoom, y = (p.y - uHor) / uZoom, n = 0.6 * ray(vec2(X * 0.24 + uTime * 0.0007, y * 0.55 - uTime * 0.0004)).r + 0.4 * ray(vec2(X * 0.62 - uTime * 0.0010, y * 1.1)).g, low = exp(-sq((y - 0.05) * 4.5)); return c + (uLow * 0.24 + uGlow * 0.14) * low * smoothstep(0.42, 0.76, n) * (0.35 + 0.65 * smoothstep(0.10, 0.45, abs(X)));
}` },
  };

  /* ---------- who passes by ---------- */
  // Drawn here by hand as small pictures, facing right, eight steps of a movement each. x runs from -1 to 1, y upwards. The
  // red of a picture says how light a spot is, the green where a lamp shines; the place gives the colours.
  const TAU = 2 * Math.PI, FRAMES = 8, DRAWN = {};
  const tone = (c, v, lamp1 = 0) => { const s = `rgb(${Math.round(255 * v)},${Math.round(255 * lamp1)},0)`; c.fillStyle = s; c.strokeStyle = s; };
  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (p.length === 2 ? (i ? c.lineTo(...p) : c.moveTo(...p)) : p.length === 4 ? c.quadraticCurveTo(...p) : c.bezierCurveTo(...p))); c.closePath(); c.fill(); };
  const oval = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  const limb = (c, w, ...pts) => { c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
  // One wing seen from the side; up from -1 to 1.
  const wing = (c, x, y, len, up, back) => poly(c, [[x + 0.16 * len, y], [x + 0.10 * len, y + 0.55 * len * up, x - 0.30 * len * back, y + len * up], [x - 0.42 * len * back, y + 0.62 * len * up, x - 0.40 * len, y + 0.30 * len * up], [x - 0.36 * len, y + 0.08 * len * up, x - 0.30 * len, y]]);
  const goose = (c, x, y, s, t) => { const a = Math.sin(t); c.save(); c.translate(x, y); c.scale(s, s); tone(c, 0.5); wing(c, 0.02, 0.05, 0.85, a, 1); tone(c, 0.8); poly(c, [[-0.62, 0.04], [-0.3, 0.16, 0.05, 0.13], [0.4, 0.1, 0.78, 0.13], [0.86, 0.17, 0.92, 0.14], [1.02, 0.12, 0.92, 0.09], [0.6, 0.0, 0.3, -0.02], [-0.1, -0.16, -0.62, 0.04]]); tone(c, 0.95); wing(c, 0.08, 0.04, 0.92, a * 0.96 + 0.03, 1.1); c.restore(); };
  const bat = (c, x, y, s, t) => { const a = 0.35 + 0.65 * Math.sin(t); c.save(); c.translate(x, y); c.scale(s, s); tone(c, 0.45); for (const m of [-1, 1]) poly(c, [[0, 0.12], [m * 0.35, 0.18 + 0.5 * a, m * 0.55, 0.12 + 0.42 * a], [m * 0.85, 0.1 + 0.4 * a, m * 1.0, -0.1 + 0.25 * a], [m * 0.8, 0.02 + 0.12 * a, m * 0.72, -0.2 + 0.14 * a], [m * 0.55, 0.0, m * 0.42, -0.24], [m * 0.26, -0.04, 0, -0.22]]); oval(c, 0, 0, 0.1, 0.2); poly(c, [[-0.09, 0.14], [-0.07, 0.3], [-0.01, 0.17], [0.01, 0.17], [0.07, 0.3], [0.09, 0.14]]); c.restore(); };
  const legs = (c, xs, top, foot, t, w, lift) => xs.forEach((x, i) => { const a = t + [0, Math.PI, Math.PI * 0.9, Math.PI * 1.9][i], fx = x + 0.13 * Math.cos(a), fy = foot + Math.max(0, Math.sin(a)) * lift; limb(c, w, [x, top], [(x + fx) / 2 + (i > 1 ? 0.035 : -0.035), (top + fy) / 2], [fx, fy]); });
  const SPRITES = {
    heron: { size: 0.115, tall: 0.86, draw(c, t) { const a = Math.sin(t) * 0.78 + 0.12; tone(c, 0.45); wing(c, 0.0, 0.05, 0.62, a, 1.05); tone(c, 0.62); limb(c, 0.022, [-0.42, 0.0], [-0.98, -0.055]); tone(c, 0.8); poly(c, [[-0.5, 0.0], [-0.2, 0.12, 0.12, 0.1], [0.26, 0.14, 0.32, 0.06], [0.38, -0.05, 0.46, 0.02], [0.5, 0.1, 0.62, 0.085], [0.8, 0.055], [0.98, 0.03], [0.76, 0.02], [0.6, 0.02], [0.52, -0.09, 0.4, -0.12], [0.1, -0.13, -0.5, 0.0]]); tone(c, 0.97); wing(c, 0.06, 0.05, 0.70, a, 1.15); } },
    geese: { size: 0.24, tall: 0.6, draw(c, t) { for (const [i, x, y] of [[0, 0.8, 0.05], [1, 0.5, 0.17], [2, 0.46, -0.1], [3, 0.19, 0.28], [4, 0.1, -0.23], [5, -0.12, 0.39], [6, -0.28, -0.35], [7, -0.45, 0.47]]) goose(c, x, y, 0.155, t + i * 1.1); } },
    owl: { size: 0.085, tall: 0.95, draw(c, t) { const a = Math.sin(t); for (const m of [-1, 1]) { tone(c, 0.72); poly(c, [[m * 0.1, 0.16], [m * 0.4, 0.3 + 0.32 * a, m * 0.72, 0.18 + 0.52 * a], [m * 0.98, 0.1 + 0.6 * a, m * 0.98, 0.0 + 0.62 * a], [m * 0.85, -0.1 + 0.4 * a], [m * 0.8, -0.04 + 0.32 * a], [m * 0.66, -0.17 + 0.26 * a], [m * 0.6, -0.1 + 0.2 * a], [m * 0.46, -0.24 + 0.12 * a], [m * 0.3, -0.2, m * 0.1, -0.2]]); } tone(c, 0.9); poly(c, [[-0.16, 0.2], [-0.2, -0.3, 0, -0.5], [0.2, -0.3, 0.16, 0.2]]); tone(c, 1); oval(c, 0, 0.24, 0.2, 0.18); tone(c, 0.25); oval(c, -0.075, 0.24, 0.032, 0.04); oval(c, 0.075, 0.24, 0.032, 0.04); poly(c, [[-0.02, 0.2], [0.02, 0.2], [0, 0.12]]); } },
    bats: { size: 0.18, tall: 0.6, draw(c, t) { for (const [i, x, y, s] of [[0, 0.7, 0.1, 0.17], [1, 0.3, 0.36, 0.13], [2, 0.18, -0.12, 0.2], [3, -0.25, 0.22, 0.15], [4, -0.5, -0.28, 0.13], [5, -0.76, 0.12, 0.17]]) bat(c, x, y, s, 2 * t + i * 1.7); } },
    eagle: { size: 0.17, tall: 0.5, draw(c, t) { const a = 0.16 + 0.10 * Math.sin(t); for (const m of [-1, 1]) { tone(c, m < 0 ? 0.62 : 0.8); poly(c, [[m * 0.06, 0.09], [m * 0.4, 0.14 + a, m * 0.8, 0.05 + a], [m * 0.92, 0.09 + a], [m * 0.99, 0.13 + a], [m * 0.94, 0.02 + a], [m * 0.99, 0.02 + a], [m * 0.9, -0.05 + a], [m * 0.94, -0.07 + a], [m * 0.82, -0.1 + a], [m * 0.4, -0.13 + 0.4 * a, m * 0.06, -0.12]]); } tone(c, 0.9); poly(c, [[-0.07, 0.1], [0, 0.26, 0.07, 0.1], [0.07, -0.1, 0.04, -0.17], [0.13, -0.33], [0, -0.36], [-0.13, -0.33], [-0.04, -0.17], [-0.07, -0.1, -0.07, 0.1]]); tone(c, 1); oval(c, 0, 0.16, 0.05, 0.06); } },
    whale: { size: 0.36, tall: 0.5, draw(c, t) { const a = 0.075 * Math.sin(t), b = 0.05 * Math.sin(t - 1); tone(c, 0.62); poly(c, [[-0.72, 0.02 + a], [-0.82, 0.0 + 1.5 * a, -0.99, 0.13 + 2.2 * a], [-0.86, 0.13 + 1.8 * a, -0.78, 0.07 + 1.5 * a], [-0.76, 0.16 + 1.8 * a, -0.84, 0.25 + 2.2 * a], [-0.68, 0.16 + 1.6 * a, -0.64, 0.05 + a]]); poly(c, [[-0.76, 0.02 + a], [-0.5, 0.1, -0.24, 0.16], [-0.2, 0.22, -0.13, 0.17], [0.2, 0.23, 0.55, 0.17], [0.86, 0.12, 0.97, 0.02], [0.99, -0.03, 0.9, -0.07], [0.6, -0.2, 0.25, -0.18], [-0.2, -0.14, -0.76, 0.02 + a]]); tone(c, 0.92); poly(c, [[0.96, -0.02], [0.6, -0.05, 0.3, -0.08], [0.1, -0.11, -0.1, -0.09], [0.1, -0.19, 0.35, -0.185], [0.7, -0.18, 0.9, -0.07]]); tone(c, 0.6); for (let i = 0; i < 5; i++) limb(c, 0.007, [0.86 - 0.02 * i, -0.055 - 0.022 * i], [0.45 - 0.05 * i, -0.095 - 0.017 * i], [0.12, -0.115 - 0.012 * i]); tone(c, 0.8); poly(c, [[0.42, -0.1], [0.36, -0.3 + b, 0.12, -0.42 + 2 * b], [0.12, -0.26 + b, 0.24, -0.1]]); tone(c, 0.15); oval(c, 0.66, 0.0, 0.013, 0.012); } },
    ray: { size: 0.22, tall: 0.92, draw(c, t) { const a = 0.34 * Math.sin(t), d = 0.34 * Math.sin(t - 0.7); tone(c, 0.5); poly(c, [[0.42, 0.06], [0.1, 0.3 + a, -0.22, 0.42 + 1.3 * d], [-0.16, 0.16 + 0.5 * a, -0.34, 0.02]]); tone(c, 0.7); poly(c, [[0.56, 0.05], [0.3, 0.12, -0.1, 0.07], [-0.36, 0.05, -0.44, 0.0], [-0.99, -0.03], [-0.42, -0.04], [-0.1, -0.08, 0.3, -0.07], [0.52, -0.06, 0.56, 0.05]]); limb(c, 0.03, [0.52, 0.06], [0.66, 0.09]); limb(c, 0.03, [0.52, -0.02], [0.66, -0.02]); tone(c, 0.92); poly(c, [[0.42, 0.0], [0.16, -0.24 + 0.8 * a, -0.14, -0.4 + 1.3 * d], [-0.12, -0.12 + 0.5 * a, -0.34, -0.02]]); } },
    turtle: { size: 0.115, tall: 0.72, draw(c, t) { const a = Math.sin(t), f = (x, y, l, w, r, v) => { tone(c, v); c.save(); c.translate(x, y); c.rotate(r); poly(c, [[0, w], [l * 0.6, w * 1.2, l, 0], [l * 0.5, -w * 0.8, 0, -w]]); c.restore(); }; f(0.26, 0.05, 0.52, 0.09, 2.1 - 0.5 * a, 0.5); f(-0.5, 0.0, 0.34, 0.07, 3.0 + 0.3 * a, 0.55); tone(c, 0.72); poly(c, [[0.4, 0.06], [0.6, 0.18, 0.78, 0.17], [0.96, 0.15, 0.95, 0.06], [0.9, -0.03, 0.72, -0.02], [0.5, -0.06, 0.4, -0.06]]); tone(c, 0.15); oval(c, 0.84, 0.1, 0.017, 0.017); tone(c, 0.95); poly(c, [[-0.62, 0.0], [-0.4, 0.34, 0.05, 0.33], [0.4, 0.3, 0.52, 0.02], [0.2, -0.13, -0.2, -0.12], [-0.5, -0.1, -0.62, 0.0]]); tone(c, 0.62); for (const [x0, y0, x1, y1] of [[-0.42, 0.13, 0.44, 0.13], [-0.25, 0.27, -0.2, -0.08], [0.02, 0.32, 0.03, -0.1], [0.28, 0.25, 0.25, -0.08]]) limb(c, 0.018, [x0, y0], [x1, y1]); f(0.3, -0.02, 0.62, 0.11, -2.2 + 0.7 * a, 0.88); f(-0.46, -0.04, 0.34, 0.08, -2.7 - 0.3 * a, 0.8); } },
    ferry: { size: 0.185, tall: 0.42, mirror: 0.35, draw(c) { tone(c, 0.34); poly(c, [[-0.94, 0.0], [-0.98, 0.1], [0.99, 0.13], [0.86, 0.0]]); tone(c, 0.62); poly(c, [[-0.84, 0.1], [-0.84, 0.215], [0.6, 0.215], [0.68, 0.11]]); poly(c, [[-0.7, 0.215], [-0.7, 0.315], [0.42, 0.315], [0.48, 0.215]]); poly(c, [[0.1, 0.315], [0.1, 0.375], [0.33, 0.375], [0.37, 0.315]]); tone(c, 0.45); poly(c, [[-0.42, 0.315], [-0.45, 0.405], [-0.28, 0.405], [-0.25, 0.315]]); limb(c, 0.008, [0.2, 0.37], [0.2, 0.41]); tone(c, 0.3, 1); for (let i = 0; i < 17; i++) c.fillRect(-0.79 + i * 0.081, 0.145, 0.05, 0.036); for (let i = 0; i < 13; i++) c.fillRect(-0.64 + i * 0.081, 0.247, 0.05, 0.036); c.fillRect(0.14, 0.332, 0.19, 0.026); } },
    airship: { size: 0.175, tall: 0.5, draw(c, t) { tone(c, 0.5); poly(c, [[-0.62, 0.13], [-0.96, 0.32], [-0.98, 0.12], [-0.76, 0.05]]); poly(c, [[-0.62, 0.0], [-0.96, -0.18], [-0.98, 0.02], [-0.76, 0.07]]); const gr = c.createLinearGradient(0, 0.3, 0, -0.18); gr.addColorStop(0, "rgb(245,0,0)"); gr.addColorStop(0.55, "rgb(170,0,0)"); gr.addColorStop(1, "rgb(85,0,0)"); c.fillStyle = gr; poly(c, [[-0.9, 0.065], [-0.5, 0.29, 0.1, 0.285], [0.8, 0.27, 0.97, 0.065], [0.8, -0.14, 0.1, -0.155], [-0.5, -0.16, -0.9, 0.065]]); tone(c, 0.55); for (const y of [-0.075, 0.0, 0.13, 0.205]) { c.lineWidth = 0.006; c.beginPath(); c.moveTo(-0.84, 0.065 + (y - 0.065) * 0.2); c.quadraticCurveTo(0.05, 0.065 + (y - 0.065) * 1.75, 0.93, 0.065 + (y - 0.065) * 0.2); c.stroke(); } tone(c, 0.38); poly(c, [[-0.16, -0.15], [-0.12, -0.26], [0.27, -0.26], [0.34, -0.15]]); tone(c, 0.3, 1); for (let i = 0; i < 6; i++) c.fillRect(-0.09 + i * 0.064, -0.225, 0.04, 0.035); oval(c, 0.955, 0.065, 0.013, 0.02); tone(c, 0.6); limb(c, 0.012, [-0.3, -0.2 + 0.055 * Math.sin(2 * t)], [-0.3, -0.2 - 0.055 * Math.sin(2 * t)]); } },
    train: { size: 0.34, tall: 0.24, draw(c, t) { tone(c, 0.42); poly(c, [[0.6, 0.0], [0.6, 0.12], [0.68, 0.125], [0.68, 0.085], [0.94, 0.085], [0.99, 0.045, 0.98, 0.0]]); poly(c, [[0.88, 0.08], [0.875, 0.13], [0.925, 0.13], [0.92, 0.08]]); tone(c, 0.3, 1); c.fillRect(0.625, 0.062, 0.03, 0.034); oval(c, 0.985, 0.052, 0.009, 0.012); for (let k = 0; k < 6; k++) { const x = 0.355 - 0.262 * k; tone(c, 0.46); poly(c, [[x, 0.0], [x, 0.092], [x + 0.115, 0.11, x + 0.235, 0.092], [x + 0.235, 0.0]]); tone(c, 0.3, 1); for (let i = 0; i < 6; i++) c.fillRect(x + 0.02 + i * 0.034, 0.045, 0.022, 0.026); } tone(c, 0.3); limb(c, 0.008, [-0.95, -0.002], [0.97, -0.002]); for (let i = 0; i < 6; i++) { const q = (i + (t / TAU) % 1) / 6; c.globalAlpha = 0.5 * (1 - q); tone(c, 0.8); oval(c, 0.88 - 0.42 * q, 0.14 + 0.065 * q, 0.018 + 0.05 * q, 0.012 + 0.024 * q); } c.globalAlpha = 1; } },
    fox: { size: 0.075, tall: 0.75, mirror: 0.16, draw(c, t) { tone(c, 0.5); legs(c, [0.3, -0.22], -0.08, -0.36, t + 2.6, 0.05, 0.1); const b = 0.012 * Math.sin(2 * t); tone(c, 0.9); poly(c, [[-0.32, 0.08 + b], [-0.6, 0.18, -0.94, 0.0 - b], [-0.99, -0.1, -0.8, -0.1], [-0.52, -0.09, -0.32, -0.04]]); tone(c, 1); poly(c, [[-0.94, 0.0 - b], [-0.99, -0.1, -0.84, -0.09], [-0.8, -0.02, -0.86, 0.03]]); tone(c, 0.82); poly(c, [[-0.4, 0.08 + b], [-0.1, 0.17, 0.3, 0.13], [0.42, 0.22, 0.5, 0.27], [0.5, 0.42], [0.6, 0.31], [0.64, 0.42], [0.7, 0.27], [0.8, 0.2, 0.95, 0.16], [0.9, 0.09, 0.72, 0.1], [0.58, 0.05, 0.46, -0.06], [0.2, -0.13, -0.1, -0.09], [-0.36, -0.1, -0.4, 0.08 + b]]); tone(c, 0.15); oval(c, 0.71, 0.215, 0.017, 0.017); oval(c, 0.94, 0.155, 0.018, 0.016); tone(c, 0.82); legs(c, [0.36, -0.28], -0.04, -0.36, t, 0.055, 0.1); } },
    deer: { size: 0.085, tall: 1.05, mirror: 0.22, draw(c, t) { tone(c, 0.5); legs(c, [0.26, -0.32], -0.1, -0.68, t + 2.6, 0.045, 0.1); tone(c, 0.82); poly(c, [[-0.5, 0.06], [-0.4, 0.17, 0.0, 0.13], [0.28, 0.15, 0.4, 0.33], [0.46, 0.45, 0.55, 0.47], [0.6, 0.48], [0.72, 0.43, 0.84, 0.34], [0.84, 0.28, 0.72, 0.3], [0.62, 0.3, 0.58, 0.2], [0.52, 0.0, 0.36, -0.12], [0.0, -0.2, -0.3, -0.14], [-0.52, -0.14, -0.5, 0.06]]); tone(c, 1); poly(c, [[-0.5, 0.08], [-0.6, 0.1, -0.58, 0.0], [-0.52, -0.02, -0.48, 0.0]]); tone(c, 0.7); limb(c, 0.03, [0.53, 0.46], [0.42, 0.62], [0.46, 0.82], [0.6, 0.95]); limb(c, 0.024, [0.44, 0.7], [0.3, 0.84]); limb(c, 0.024, [0.46, 0.8], [0.36, 0.95]); limb(c, 0.026, [0.56, 0.46], [0.54, 0.62], [0.64, 0.78], [0.8, 0.84]); limb(c, 0.022, [0.56, 0.62], [0.72, 0.66]); limb(c, 0.022, [0.63, 0.77], [0.62, 0.92]); tone(c, 0.15); oval(c, 0.66, 0.405, 0.015, 0.015); tone(c, 0.82); legs(c, [0.32, -0.4], -0.06, -0.68, t, 0.05, 0.1); } },
    cat: { size: 0.062, tall: 0.85, draw(c, t) { tone(c, 0.4); legs(c, [0.3, -0.24], -0.04, -0.34, t + 2.6, 0.06, 0.07); const s = Math.sin(t); tone(c, 0.6); c.lineWidth = 0.07; c.lineCap = "round"; c.beginPath(); c.moveTo(-0.4, 0.06); c.bezierCurveTo(-0.72, 0.06, -0.62 - 0.06 * s, 0.42, -0.82 + 0.08 * s, 0.56); c.stroke(); poly(c, [[-0.44, 0.06], [-0.2, 0.16, 0.2, 0.11], [0.36, 0.13, 0.46, 0.2], [0.46, 0.4], [0.56, 0.32], [0.66, 0.33], [0.75, 0.4], [0.76, 0.2], [0.76, 0.06, 0.6, 0.05], [0.5, -0.06, 0.36, -0.1], [0.0, -0.14, -0.3, -0.1], [-0.46, -0.08, -0.44, 0.06]]); tone(c, 0.3, 0.8); oval(c, 0.58, 0.2, 0.02, 0.027); oval(c, 0.69, 0.2, 0.02, 0.027); tone(c, 0.6); legs(c, [0.36, -0.3], 0.0, -0.34, t, 0.065, 0.07); } },
    trolley: { size: 0.075, tall: 1.0, mirror: 0.20, draw(c, t) { tone(c, 0.40); for (const x of [-0.56, 0.50]) { oval(c, x, -0.83, 0.10, 0.10); tone(c, 0.75); limb(c, 0.025, [x - 0.07 * Math.cos(t / 2), -0.83 + 0.07 * Math.sin(t / 2)], [x + 0.07 * Math.cos(t / 2), -0.83 - 0.07 * Math.sin(t / 2)]); tone(c, 0.40); } tone(c, 0.62); for (const x of [-0.62, 0.56]) limb(c, 0.045, [x, -0.72], [x, 0.10]); limb(c, 0.045, [-0.62, 0.10], [-0.86, 0.24]); tone(c, 0.78); poly(c, [[-0.70, -0.60], [0.64, -0.60], [0.64, -0.68], [-0.70, -0.68]]); poly(c, [[-0.70, -0.02], [0.64, -0.02], [0.64, -0.10], [-0.70, -0.10]]); tone(c, 0.70, 0.10); poly(c, [[-0.46, -0.02], [-0.50, 0.30, -0.24, 0.32], [0.02, 0.30, -0.02, -0.02]]); limb(c, 0.05, [-0.02, 0.12], [0.13, 0.24]); oval(c, -0.24, 0.35, 0.05, 0.04); tone(c, 0.92); for (const x of [0.24, 0.46]) poly(c, [[x - 0.07, 0.11], [x + 0.07, 0.11], [x + 0.045, -0.02], [x - 0.045, -0.02]]); tone(c, 0.35, 0.55); oval(c, 0.35, -0.50, 0.075, 0.095); tone(c, 0.60); for (const x of [-0.42, -0.24, -0.06]) oval(c, x, -0.56, 0.075, 0.05); } },
    moth: { size: 0.05, tall: 0.95, draw(c, t) { const a = 0.55 + 0.42 * Math.sin(t); for (const m of [-1, 1]) { tone(c, 0.78); poly(c, [[m * 0.04, 0.02], [m * 0.5 * a, 0.06, m * 0.62 * a, -0.28], [m * 0.6 * a, -0.62, m * 0.44 * a, -0.9], [m * 0.36 * a, -0.5, m * 0.04, -0.2]]); tone(c, 1); poly(c, [[m * 0.04, 0.14], [m * 0.4 * a, 0.66, m * 0.98 * a, 0.62], [m * 0.96 * a, 0.2, m * 0.6 * a, 0.0], [m * 0.3 * a, -0.06, m * 0.04, 0.0]]); tone(c, 0.45); oval(c, m * 0.56 * a, 0.34, 0.07 * a, 0.075); tone(c, 0.6, 0.7); oval(c, m * 0.56 * a, 0.34, 0.032 * a, 0.036); } tone(c, 0.9); oval(c, 0, 0.04, 0.055, 0.2); limb(c, 0.018, [0.02, 0.22], [0.16, 0.42]); limb(c, 0.018, [-0.02, 0.22], [-0.16, 0.42]); } },
  };
  // Who may come by where. at: how high (lowest and highest, heights of the picture; from the horizon where "ground" is set),
  // pace: seconds from one side to the other, beat: how fast the movement runs.
  const SIGHTS = {
    harbour: [{ who: "ferry", name: "the night ferry", ground: true, at: [-0.012, -0.012], pace: 46, beat: 0 }, { who: "heron", name: "a heron", at: [0.72, 0.84], pace: 26, beat: 0.62 }, { who: "airship", name: "the mail airship", at: [0.80, 0.90], pace: 44, beat: 1.2 }],
    glasshouse: [{ who: "owl", name: "a barn owl", at: [0.80, 0.90], pace: 17, beat: 0.85 }, { who: "moth", name: "a moon moth", at: [0.42, 0.62], pace: 34, beat: 0.9 }, { who: "fox", name: "a fox on the path", at: [0.115, 0.115], pace: 24, beat: 1.05 }],
    lake: [{ who: "deer", name: "a reindeer on the ice", ground: true, at: [-0.075, -0.075], pace: 44, beat: 0.6 }, { who: "geese", name: "wild geese", at: [0.76, 0.86], pace: 28, beat: 0.9 }, { who: "fox", name: "a white fox", ground: true, at: [-0.15, -0.15], pace: 28, beat: 1.05 }],
    mountain: [{ who: "train", name: "the night train", ground: true, at: [0.004, 0.004], pace: 34, beat: 0.4 }, { who: "eagle", name: "an eagle", at: [0.74, 0.86], pace: 30, beat: 0.22 }, { who: "bats", name: "bats", at: [0.68, 0.84], pace: 22, beat: 0.8 }],
    clouds: [{ who: "geese", name: "wild geese", at: [0.66, 0.84], pace: 28, beat: 0.9 }, { who: "airship", name: "the mail airship", at: [0.72, 0.88], pace: 44, beat: 1.2 }, { who: "whale", name: "a whale in the clouds", at: [0.42, 0.50], pace: 48, beat: 0.12 }],
    reef: [{ who: "whale", name: "a whale", at: [0.66, 0.80], pace: 50, beat: 0.12 }, { who: "ray", name: "a manta ray", at: [0.58, 0.82], pace: 36, beat: 0.24 }, { who: "turtle", name: "an old turtle", at: [0.42, 0.62], pace: 42, beat: 0.28 }],
    street: [{ who: "cat", name: "a cat crossing the street", at: [0.125, 0.125], pace: 30, beat: 0.8 }, { who: "owl", name: "an owl", at: [0.80, 0.90], pace: 18, beat: 0.85 }, { who: "bats", name: "bats", at: [0.76, 0.90], pace: 22, beat: 0.8 }],
    hall: [{ who: "cat", name: "a cat looking for its seat", ground: true, at: [-0.035, -0.035], pace: 30, beat: 0.8 }, { who: "moth", name: "a moon moth", at: [0.50, 0.66], pace: 34, beat: 0.9 }, { who: "trolley", name: "the tea trolley, all by itself", ground: true, at: [-0.030, -0.030], pace: 42, beat: 0.25 }],
    river: [{ who: "heron", name: "a heron", at: [0.70, 0.84], pace: 26, beat: 0.62 }, { who: "ferry", name: "a slow river boat", ground: true, at: [-0.020, -0.020], pace: 52, beat: 0 }, { who: "moth", name: "a moon moth", at: [0.52, 0.70], pace: 34, beat: 0.9 }],
    coast: [{ who: "geese", name: "wild geese", at: [0.76, 0.88], pace: 28, beat: 0.9 }, { who: "ferry", name: "the night ferry", ground: true, at: [-0.014, -0.014], pace: 50, beat: 0 }, { who: "whale", name: "a whale, far out", ground: true, at: [-0.075, -0.075], pace: 56, beat: 0.12 }],
    hills: [{ who: "owl", name: "a barn owl", at: [0.74, 0.88], pace: 18, beat: 0.85 }, { who: "fox", name: "a fox in the grass", ground: true, at: [-0.030, -0.030], pace: 28, beat: 1.05 }, { who: "airship", name: "the mail airship", at: [0.80, 0.90], pace: 44, beat: 1.2 }],
    forest: [{ who: "deer", name: "a deer between the trees", ground: true, at: [-0.012, -0.012], pace: 44, beat: 0.6 }, { who: "owl", name: "an owl", at: [0.70, 0.84], pace: 18, beat: 0.85 }, { who: "moth", name: "a moon moth", at: [0.46, 0.64], pace: 34, beat: 0.9 }],
  };
  // Eight steps side by side on one picture.
  function drawn(who) {
    if (DRAWN[who]) return DRAWN[who]; const s = SPRITES[who], w = 256, h = Math.round(w * s.tall), c = document.createElement("canvas"); c.width = 4 * w; c.height = 2 * h; const x = c.getContext("2d");
    for (let i = 0; i < FRAMES; i++) { x.save(); x.beginPath(); x.rect((i % 4) * w, Math.floor(i / 4) * h, w, h); x.clip(); x.translate((i % 4 + 0.5) * w, (Math.floor(i / 4) + (who === "ferry" || who === "train" ? 0.93 : who === "deer" ? 0.60 : who === "fox" || who === "cat" ? 0.56 : 0.5)) * h); x.scale(0.485 * w, -0.485 * w); s.draw(x, (i / FRAMES) * TAU); x.restore(); }
    return (DRAWN[who] = c);
  }
  const PASSV = HEAD + `uniform vec2 uRes, uShift; uniform vec4 uAt; uniform float uFlip, uDown, uTurn; out vec2 vq;
void main() { vec2 c = vec2(gl_VertexID % 2, gl_VertexID / 2); vq = vec2(uFlip > 0.5 ? 1.0 - c.x : c.x, c.y); vec2 q = (c * 2.0 - 1.0) * uAt.zw; q = vec2(q.x * cos(uTurn) - q.y * sin(uTurn), q.x * sin(uTurn) + q.y * cos(uTurn)); if (uDown > 0.5) q.y = -q.y; vec2 p = uAt.xy + q + uShift; gl_Position = vec4(2.0 * p.x * uRes.y / uRes.x, 2.0 * p.y - 1.0, 0.0, 1.0); }`;
  const PASSF = HEAD + `uniform sampler2D tPass; uniform float uStep, uFade; uniform vec3 uTone, uLampA; in vec2 vq; out vec4 o;
vec4 one(float i) { return texture(tPass, vec2((mod(i, 4.0) + clamp(vq.x, 0.004, 0.996)) / 4.0, (floor(i / 4.0) + clamp(1.0 - vq.y, 0.006, 0.994)) / 2.0)); }
void main() { float i = floor(uStep); vec4 s = mix(one(i), one(mod(i + 1.0, 8.0)), uStep - i); o = vec4(uTone * s.r + uLampA * s.g * 1.1, s.a) * uFade; }`;

  /* ---------- what a place is made of ---------- */
  function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // mulberry32, as in space.js
  function motes(n, seed) { const R = rng(seed), pos = new Float32Array(4 * n), col = new Float32Array(4 * n); for (let i = 0; i < n; i++) { pos.set([R(), R(), 0.55 + 0.8 * R() * R(), R()], 4 * i); col.set([1, 1, 1, (i + 0.5) / n], 4 * i); } return { pos, col, n }; }

  // How awake the place is, how strong the song is just now and how far it has gone. The page sets these.
  const feel = { wake: 0, power: 0, song: 0, shift: [0, 0], play: 0, sight: null, soon: null }; // sight: who passes just now, soon: who will, so that the picture can be drawn ahead

  function engine({ gl, P, define, set, target, drop, into, full, bind, cloud, pattern, empty }) {
    let land = null, speed = 0; const passers = {}; const near = (u, t) => bind(u, t);
    const use = (d) => { const k = KINDS[d.place]; define("paint " + d.place, QUAD, PAINT + k.paint + FINISH); define("air " + d.place, QUAD, AIR + k.air + SHOWN); define("pass", PASSV, PASSF); if (k.motes) define("mote", MOTEV, MOTEF); return k; };
    const needs = (d) => { const k = use(d); return ["paint " + d.place, "air " + d.place, "pass", ...(k.motes ? ["mote"] : [])]; };
    function free() { if (!land) return; land.t.forEach((t) => gl.deleteTexture(t)); gl.deleteFramebuffer(land.f); if (land.motes) land.motes.free(); land = null; }
    // Three pictures painted in one go.
    function canvasOf(w, h) {
      const parts = [0, 1, 2].map(() => target(w, h)), t = parts.map((x) => x.t); parts.forEach((x) => gl.deleteFramebuffer(x.f)); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      t.forEach((x) => { gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); }); // moved aside for the menu, a place goes on as its own mirror image
      t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]); return { t, f, w, h };
    }
    function lay(S, d, detail) {
      const k = use(d), { w, h } = S, key = [w, h, d.id, d.zoom, d.hor].join(); pattern(2); S.view = { uRes: [w, h], uZoom: d.zoom, uHor: d.hor };
      if (!land || land.key !== key) {
        free(); land = Object.assign(canvasOf(w, h), { key, n: 0, want: 2, motes: k.motes ? cloud(motes(k.motes.n, 77)) : null }); into(land); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        const px = new Float32Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px), size = (w * h) / 1e6; refine(S); if (!speed) wait(); const t = performance.now(); refine(S); if (!speed) { wait(); speed = Math.max(0.1, performance.now() - t) / size; } land.most = Math.max(4, Math.round(400 / (speed * size)));
      }
      land.want = Math.min(detail.paint || 8, land.most);
    }
    function refine(S) {
      if (!land || land.n >= land.want) return false; const d = S.d, pr = P["paint " + d.place];
      into(land); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pr.p); set(pr, { ...S.view, uSeed: d.seed, uVisit: d.visit, uMoon: d.moon, uHigh: d.high, uLow: d.low, uBig: d.big, uLampA: d.lamps[0], uLampB: d.lamps[1], uLampC: d.lamps[2], uVar: d.vary, uJit: [((0.5 + land.n * 0.754877666) % 1) - 0.5, ((0.5 + land.n * 0.569840291) % 1) - 0.5] }); full(); land.n++; return true;
    }
    // Somebody's picture on the graphics card.
    function passer(who) {
      if (passers[who]) return passers[who]; const c = drawn(who), t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); return (passers[who] = t);
    }
    // Somebody goes by: from one side to the other, behind the playing field.
    function pass(S, own, v) {
      const d = S.d, one = SIGHTS[d.place][v.i], s = SPRITES[one.who], e = (0.5 * S.w) / S.h, half = s.size * (e < 0.6 ? 0.66 : 1), y = (one.ground ? d.hor + one.at[0] * d.zoom : one.at[0] + (one.at[1] - one.at[0]) * v.high) + (one.ground || one.beat === 0 || s.mirror ? 0 : 0.012 * Math.sin(3 * v.t * TAU)), x = (v.back ? -1 : 1) * (e + half) * (2 * v.t - 1);
      const pr = P.pass, up = half * s.tall, feet = half * ({ ferry: 0.36, train: 0.21, deer: 0.87, fox: 0.44, cat: 0.43, trolley: 0.93 }[one.who] || 0), grey = (d.low[0] + d.low[1] + d.low[2]) / 3, tone = d.low.map((c, i) => (0.5 * c + 0.5 * grey) * d.skin + 0.012 + own.uGlow[i] * d.skin * 0.10), step = ((v.sec * one.beat) % 1) * FRAMES;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pr.p); const all = { ...own, tPass: near(0, passer(one.who)), uFlip: v.back ? 1 : 0, uTurn: 0, uStep: Math.min(FRAMES - 0.001, step), uTone: tone };
      gl.bindVertexArray(empty); set(pr, { ...all, uDown: 0, uFade: 1, uAt: [x, y + feet, half, up] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (s.mirror) { set(pr, { ...all, uDown: 1, uFade: s.mirror, uAt: [x, y - feet, half, up] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    function steps(S, list, strip, time, parts) {
      if (S.d.head) S.head[2] = 1 + (S.d.head[2] - 1) * feel.play; // the strip behind the score is calmer, but only while there is a score
      const d = S.d, k = KINDS[d.place], s = feel.song, g = feel.power, late = Math.max(0, Math.min(1, (s - 0.45) / 0.5)), glow = d.tint[0].map((x, i) => g * (x + (d.tint[1][i] - x) * late));
      const own = { ...S.view, uTime: time, uWake: feel.wake, uPower: g, uSong: s, uSeed: d.seed, uLow: d.low, uGlow: glow, uNear: d.near, uKind: d.vary[2], uShift: feel.shift, uShare: 1 / land.n, uPx: d.grain * S.k, uLampA: d.lamps[0], uLampB: d.lamps[1], uLampC: d.lamps[2] };
      for (let i = 0; i < parts; i++) list.push(strip(i, parts, () => { const pr = P["air " + d.place]; gl.disable(gl.BLEND); gl.useProgram(pr.p); set(pr, { ...own, tQ: near(0, land.t[0]), tB: near(1, land.t[1]), tL: near(2, land.t[2]), tRay: near(4, pattern(2)) }); full(); }));
      if (feel.soon) { const who = feel.soon.find((i) => !passers[SIGHTS[d.place][i].who]); if (who === undefined) feel.soon = null; else list.push(() => passer(SIGHTS[d.place][who].who)); }
      if (feel.sight) { const v = feel.sight; list.push(strip(0, 1, () => pass(S, own, v))); }
      if (k.motes) list.push(strip(0, 1, () => { const m = k.motes, pr = P.mote; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pr.p); set(pr, { ...own, uDrift: m.drift, uMoteA: m.a, uMoteB: m.b, uMote: [m.band[0], m.band[1], m.wake, m.bright] }); gl.bindVertexArray(land.motes.vao); gl.drawArrays(gl.POINTS, 0, land.motes.n); }));
    }
    return { needs, lay, refine, steps, get painted() { return land ? land.n : 0; } };
  }

  /* ---------- the shape of every song ---------- */
  // One character a second, 0 to 63: how strong the song is there, measured from the recording itself (loudness, bass,
  // brightness and how much happens, smoothed over some seconds; the measuring is not part of the game).
  const SIGNS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", SHAPES = {
    wrongturn: "0000000001000016GRYcdddfgggiklkeWQNLLLLMOQRQQRSTTSQOMMNONNOPRRSRONPSUVVSPSbjnpqrrqpppqponmljiikmnmllkkklmopqqqrrrqpooooppqomjigedfhhiidVSVZcfjqvz-__________-yvsqqrsuwxxyz-zzyxwwvvvwwwwwwxyzzyxvsrswyyvrpnkijlnpqojgipuwxxwwwxyzzz-__________---zzzyyywnJ00",
    thinwalls: "000000000013568HRWXYabaYRG8689646CJJGFGEA767779FOVZbbaYYadefhigYMHOYgkmlkjhbSMKMOQUZbbabdcbbcaVSTVZcfikmmnoqqrrsssuwtlZSSTPJIOXeikkjijhbUPNPSUYfnsuuuttuvwxyz-___---________uW40",
    glasshours: "00000249CDEIOTTOHCCIMJHLWehjlljhgeYM92027EMSXdimnpponnprrqpprssrqrspmkmnnnopsvwxxyywtrqqmdYbglorsuvwvvvwvutuvxyyyzyvpgYTRSTUVZiqvwwxyzzzyxwwwxyz----yxxyzz--____--------yqfXVYaZUNHB510010017Kar-_________zsortjM4000",
    overclocked: "00000011139JTWSIA9A9AFHGFD624AHLNRYdWKCBEKK80004ERcikklookfYN82AVlswzzywxyujXVbhjgfgdYXbgjjgdeefhhdZZejjZLDCGObnstrppplediqvqU61357Mkx____zofisy---______-wssvxyxywsqtxyxsmkpvz-ytqpfB00",
    lowbattery: "0000014CLPPPONNOQVceZURQQONRZgjiiijjkmmkjikkigfebVRQTZhnonnpqqqrstsqppqqonlihjmnpppqsuutqoonljhfaUPOQUbilmnoppooppppooqrrrtsjRB42225AOix______-vnikoqrstuuuttsrppswyz-_____vW60000",
    feedback: "0000000011112213APaddegijihfdbbbYQGA8989CGKLMPTWXXVROOQSTQHCGSbdddfhhgffhieVMOYgiiiiigcZZZYYbddbZabaZWM812CWhjkkkkkkkkkllmmkiikmpstsporvyzzzzzwspnoswyzz-______zwusssttuvxz__xngnw-_____zxxxz-zwkO84100",
    afterimage: "CLRUVVSPRZgiiijidUKHMVbehjhYH3001Cbsyzz---------zzzzzz-------------___-zwlWKIObowz---____-----------zz---------------yqbNIMUaaXUSQNLMSbkqtuvvwwwxyzzz-----zzyyzzzyviK302Fcsy--__________-xpbOJNZnwz--__________ynO500015799642000000",
    borrowed: "0000001238FJHB89DHLPUbdXNHFGILPVchigfgijihhkmnnmkigfgimruvvvwwwwxxxxwvtojghkpvz--______zwsnjfXLEGRhuz-------___--z---xrjcSF50039CDHThmjhkswwvxz--zzzzyxwvwxzzzzzyyxxxz--___________-yusstwy-________zvpllpuyzywusmaH2008ScTA000",
    coldalloy: "0000025200000027JVXUQKB4101358CJPPKEBDFEGKSbhlnooonnoppoopqqojcWVagknprrqqqqqqponliebaciorrqqqqrstvvvuqiZXcjptvvvvvvwvvutrqpmaI637GQVTPQWdggffhlprstsqruwyzzyyyxxxxyz--ywsnlnrwz-________-zzzzyvropty________-viQ93",
    obsidian: "00002565455335ADD9203AFGE74BUjpqpponleTNSforqqrrpoooolfgpwz--zyurrsrmkpuxxxxxxxy-_zjF10000114BMZnw---yupotxxtrtwwtsuz___--zyxvnaMFEIRdlprqlYG56EJKOVdjpsrqruwsfQMVlutoklsy_______-qcWeqwyyxxxwvoWEAJVWF100",
    cosmiclatte: "36AEIKLMNNNMNQYjruvvvvwwxxtmeadkprstuvvvvvvvwxxxwvutuuuttsqnnquwwwxwupkeTD45Lhuxzzzzzzxunheiqx---______-zyxurrsqmhffglpncOD510111000000004IWegfeecYVUVWajsy--___---ytmhhnuy--________-zvneZXZaZZcgeWLA2003Getz-_____-ytmhjqwz--___________-zzzz--zzzywpZF2000",
    flipmybit: "00000133237CFECBCDBACINQPPPOMID952018MYehkmnliaRLMRQLIHGGILNNNKD7BPdkoqtvxxxxxvtrqqrssqkaWZhmnnmmllljaH201GamqrssttuvtfONev-__ztgSKKNRTPJFEHOWabcdgjjdPA56BHRbjmmiXMNaovxz___________---_-zwutsnfTD10",
    overfit: "0000000013358FOWbcaZYWWXaaYXWVXckptvxxxxwvsnhglrvyzzzzyxvtmfbemsvxwwwxxxunffmuxyyxwwxzzywsrswz_________xogcXQKHFDBABBBADJVlv-________-yvutsrrnhdcccdfijjiijlotwyzz--zyxupllpvz---___-xqeVVblswwwvvvvuobOF6000",
    queueprice: "0000000039EFDFLQRONONPSSOKIKRYcdgjlmjbWUSQViruuwxzywvtqmkmruwwxxxwvvuttrkfgkmkjjifbXUYhopnosvvsmeRHJWkruuvwwtqqtwyzyyyyyz-zxvvtnfbZXWWYbfilosutngdedbbccbWLA45FZsz__________-ysmjihdTC20000",
    orbit: "0000016ABBDGHJLNOJDACGHD62123311497200000026ABABDHKLLLMNMIDADILJHKPTUSRRSRPOQWemsvwxxxwurpprstsqnkigghiiihhhgffgijkllkhgffdYSOMKLQTTRTbjmnmnoqqppnhZXbksvwwwxxxxxyyzzyxuqqvz-zzz-____--zxundUScr-_______-yvux____zvrpplcM504NgkbF10",
    rentingname: "0000000024579BEHJIGFC624CIJJKJJNSOGDGIEA87668AENalrtuvwxxxwvwxxumfgkoqrssrrrtusrsuuttutsrodNB78CKVhpsuvwxxwvuuuvxwsjcYWXcluz______zuqppqruwvtssuxywlUE8Hfw-______-ywwy--pH00",
    humanchorus: "000000000000037DHLQWcdWOKJJHC8BKVekprrrrqqnbI5111122348ELONMLJE956CJMMLKKLMMKKQZfijjjjjijihhijlnolgceilmnooppokcQHDA8779EMVchknooonmkhdZYZcfjorttpklqtuvvvvvvvvwwwwxxwuqlfULKKLMORVYXPF8558CIRbhfXTVcijkmnsx-__-______--__________-vlcZZcgjnrrgG00",
    circularreceipts: "02577679CDFGJLNOQVdlrttttuutpkfdglqttttssrqqrrrrrrrrrrrqponkhilpstttssstttttttttttttsssqldWWdnsvwwvvvvurnklorssssssssttsspibWVVVUSQQSVYaceeeeddegfdcbdiouyz--zzzzzzzzzzzz-______-xsprw-_________-ywurgO9310000000000000",
    apiresponse: "000000018Ncnruy___wrsxzzxvrjZUalrssvxxwwwuuvwyyyumfiorqolgYQQbpwwxz-__-zuooruusokkotwxyzyyz__-xwxzyukbhu-_____zrfSG853347BJZqz____-zxtpnmkhffgbI10",
    tokeniseme: "0000000012469EHHEEGJLNPPKEBABEHGC86421000028IQVXYXXZdillkifeipuwxxxyyzzzywsqppomllouz-__-zwsponnoqrsrpjYPKIHHGDEHIIILNONNQUZdedaZZXWXbgkmmnpqqnkjllhbWWZfmsvusqooopppqrtsolpvz-________zwux-_____zwvwvtkK10",
    humanclick: "00000003689DJNRSOICA999AAA98778CJRXaZZZZZZZZZZVNC52000003CNWZaZabefeeeeefffghgeeghgfhjjkmprsrrqqneQE87667BGPZhlmmlmpqqpqqpqpjYLFEFGFFHKNPRTVZgnqqrttqrw-_____wfK97BGOZluy-___-___zxy-_____zrcRPH300",
    outsidemodel: "017DHGFEFGGB510121028B855420015AB6116HRYcfjkhdabdgjkkjhhiikliUD7CJPVbeaUSSTUWVPJGHKPTVWWYacdfjlkhghjmprttuuttuutoeUNKKHCDMZghfgkondK5000248GUjrwy-_-zxxyywxz-zyz-___________-qN10000",
    updateavailable: "00000012468BCCDFC989BBBCEHLQUXZbbaZZZXUPIDBFLOPQSTTTRPQRTVYabbcbaabcefffglrwyzyyyyywsmfdhmpqrstttttsrqpprtuuuuvvvusngYQKC658ABBAACHMRYfknpruvxxwxwvsqswz_______-zxurjZSQSTXemqqrsttrohVLIIHHHFEJUfmrvy--_______-yvmXLFFHJG9200000000",
    rewild: "0148BFJLKHIPXceghhgcWSYnx------zyyyyyyyzzwrkgjqwyz-----___---___zumjnruuvwy-----zyxxyzzwpcOD6200000015DOUVWWRMIIJPamtwwurpqtwxyyzzzyvrmjlqvxxxz-_______-____xpeUI8322222100489AEMRK50000",
    deactivated: "0000000000003COVbgeejpqolijkieglmjiigjookiijlmllmjfefefnw-__-----___zwtppqqpqplhhkotvwxyz-----zwuslbaipkaZiqstwwvvwuuvtpmljlpqpqqmjiknty-__----z--xtndSOQSXfjggjjhjjikprrrojkmlmuz_______yrjinsuvvuvxz--_zwvwvuvpV9128C60",
    loopholes: "00014787679BCEGFCCEHKID74336DKPTSOMPUVRI710007MXbdeefhgdYTMF8205OipqpldVTWaehiigfecaVK71149JUcdeghijllkihgdXQOSYdhlquyz--zxuqkbTRRQOPVbbVI403KemiVIDDEDCFMVbbYSJA8Lix___________ytsttohfiossphVMF300",
    tenderhardware: "00002101124774100023238A66A9533128LWbbbbcdegjmmlkmptutqpqpligeZXbgkoqrqtvutttsstuuvwxxxxxxz--______--_______zwodUUVSMIE74224Faqwzzzz-----zyxxy-___-_________--zzzzz--zukWORfsz-_---zyqS5000"
  };
  const level = (line, i) => SIGNS.indexOf(line[Math.max(0, Math.min(line.length - 1, i))]) / 63;
  function strength(song, t) { const line = SHAPES[song]; if (!line) return 0.5 - 0.5 * Math.cos(0.35 * Math.max(0, t)); const x = t - 0.5, i = Math.floor(x), a = level(line, i); return a + (level(line, i + 1) - a) * (x - i); }

  /* ---------- which song lies where ---------- */
  // name: what the start screen says; place; seed: which town, which mountain; high, low: the night sky above and at the horizon; big: the big light, and tint:
  // its colour at the song's beginning and end; lamps: three colours of the lights that wake; vary: what sets places of one
  // kind apart.
  const SONGS = {
    lowbattery: { name: "A harbour town after a power cut", place: "harbour", seed: 3, high: [0.0045, 0.0075, 0.026], low: [0.040, 0.056, 0.118], big: [1.0, 0.62, 0.40], tint: [[0.30, 0.26, 0.42], [0.62, 0.36, 0.22]], lamps: [[1.0, 0.66, 0.30], [0.55, 0.85, 1.0], [1.0, 0.30, 0.55]], vary: [1, 1, 0, 0] },
    rentingname: { name: "A bay with a great wheel", place: "harbour", seed: 11, high: [0.008, 0.005, 0.020], low: [0.074, 0.036, 0.086], big: [1.0, 0.42, 0.62], tint: [[0.34, 0.20, 0.36], [0.66, 0.28, 0.30]], lamps: [[1.0, 0.50, 0.62], [1.0, 0.78, 0.42], [0.42, 0.72, 1.0]], vary: [1, 1, 1, 0] },
    wrongturn: { name: "The far side of town, by the railway", place: "harbour", seed: 23, high: [0.003, 0.010, 0.019], low: [0.022, 0.066, 0.082], big: [0.62, 0.95, 0.80], tint: [[0.16, 0.34, 0.36], [0.60, 0.46, 0.20]], lamps: [[0.62, 1.0, 0.86], [1.0, 0.74, 0.36], [1.0, 0.36, 0.24]], vary: [1, 1, 2, 0] },
    glasshours: { name: "A glasshouse that has grown wild", place: "glasshouse", seed: 5, high: [0.006, 0.013, 0.034], low: [0.034, 0.066, 0.104], big: [0.70, 0.95, 1.0], tint: [[0.20, 0.32, 0.42], [0.62, 0.52, 0.34]], lamps: [[1.0, 0.42, 0.50], [1.0, 0.78, 0.46], [0.80, 0.62, 1.0]] },
    queueprice: { name: "A glasshouse in the evening", place: "glasshouse", seed: 9, high: [0.013, 0.008, 0.026], low: [0.078, 0.046, 0.074], big: [1.0, 0.74, 0.56], tint: [[0.36, 0.24, 0.32], [0.66, 0.42, 0.22]], lamps: [[1.0, 0.90, 0.74], [1.0, 0.56, 0.34], [0.95, 0.44, 0.66]], vary: [1, 1, 1, 0] },
    coldalloy: { name: "A frozen lake under the northern lights", place: "lake", seed: 4, high: [0.0035, 0.008, 0.024], low: [0.026, 0.054, 0.098], big: [0.55, 0.90, 1.0], tint: [[0.14, 0.30, 0.34], [0.30, 0.40, 0.62]], lamps: [[0.30, 1.0, 0.72], [0.40, 0.80, 1.0], [1.0, 0.70, 0.36]], vary: [1.0, 0.34, 0, 0] },
    obsidian: { name: "Black peaks above the ice", place: "lake", seed: 17, high: [0.007, 0.005, 0.022], low: [0.050, 0.036, 0.092], big: [0.86, 0.60, 1.0], tint: [[0.24, 0.18, 0.40], [0.56, 0.30, 0.40]], lamps: [[0.62, 0.50, 1.0], [1.0, 0.46, 0.78], [1.0, 0.62, 0.40]], vary: [1.32, 0.74, 0, 0] },
    overclocked: { name: "A fire mountain", place: "mountain", seed: 6, high: [0.010, 0.006, 0.014], low: [0.074, 0.040, 0.052], big: [1.0, 0.46, 0.22], tint: [[0.42, 0.20, 0.16], [0.80, 0.42, 0.18]], lamps: [[1.0, 0.56, 0.18], [0.90, 0.16, 0.04], [1.0, 0.80, 0.40]], vary: [1, 1, 0, 0] },
    overfit: { name: "A mountain of stone pillars", place: "mountain", seed: 13, high: [0.004, 0.009, 0.020], low: [0.026, 0.060, 0.082], big: [0.40, 0.90, 1.0], tint: [[0.14, 0.34, 0.42], [0.26, 0.62, 0.60]], lamps: [[0.46, 0.96, 1.0], [0.05, 0.34, 0.90], [0.80, 1.0, 0.90]], vary: [1, 0.35, 1, 0] },
    feedback: { name: "The mountain that hums", place: "mountain", seed: 21, high: [0.009, 0.004, 0.020], low: [0.060, 0.028, 0.084], big: [0.96, 0.40, 0.86], tint: [[0.32, 0.16, 0.38], [0.74, 0.26, 0.40]], lamps: [[1.0, 0.44, 0.74], [0.52, 0.07, 0.66], [1.0, 0.70, 0.90]], vary: [1.25, 1.1, 2, 0] },
    orbit: { name: "Above the clouds, before sunrise", place: "clouds", seed: 8, high: [0.005, 0.010, 0.036], low: [0.050, 0.064, 0.128], big: [1.0, 0.68, 0.42], tint: [[0.30, 0.24, 0.34], [0.70, 0.44, 0.26]], lamps: [[1.0, 0.62, 0.28], [1.0, 0.36, 0.30], [0.50, 0.80, 1.0]], vary: [1, 0, 0, 0] },
    borrowed: { name: "Rock islands above the weather", place: "clouds", seed: 14, high: [0.004, 0.006, 0.017], low: [0.034, 0.044, 0.070], big: [0.70, 0.86, 1.0], tint: [[0.22, 0.28, 0.40], [0.44, 0.50, 0.66]], lamps: [[0.62, 0.88, 1.0], [0.46, 0.56, 1.0], [1.0, 0.76, 0.42]], vary: [2.1, 0, 1, 0] },
    humanchorus: { name: "A red morning over the clouds", place: "clouds", seed: 27, high: [0.020, 0.008, 0.032], low: [0.110, 0.052, 0.088], big: [1.0, 0.56, 0.52], tint: [[0.42, 0.22, 0.28], [0.74, 0.42, 0.25]], lamps: [[1.0, 0.44, 0.46], [1.0, 0.78, 0.36], [0.72, 0.56, 1.0]], vary: [1.4, 0, 2, 0] },
    afterimage: { name: "A reef at night", place: "reef", seed: 2, high: [0.002, 0.006, 0.018], low: [0.010, 0.044, 0.078], big: [0.50, 0.92, 1.0], tint: [[0.12, 0.28, 0.36], [0.30, 0.52, 0.56]], lamps: [[0.36, 1.0, 0.84], [0.42, 0.66, 1.0], [1.0, 0.48, 0.76]] },
    circularreceipts: { name: "A wreck on the amber reef", place: "reef", seed: 19, high: [0.006, 0.004, 0.022], low: [0.034, 0.028, 0.090], big: [0.74, 0.72, 1.0], tint: [[0.22, 0.20, 0.44], [0.52, 0.40, 0.60]], lamps: [[1.0, 0.62, 0.36], [0.66, 0.50, 1.0], [0.40, 0.95, 0.90]], vary: [1, 1, 1, 0] },
    thinwalls: { name: "A narrow street after the rain", place: "street", seed: 7, high: [0.004, 0.007, 0.022], low: [0.034, 0.046, 0.092], big: [0.66, 0.80, 1.0], tint: [[0.20, 0.26, 0.40], [0.50, 0.42, 0.40]], lamps: [[1.0, 0.70, 0.34], [0.50, 0.90, 0.90], [1.0, 0.40, 0.34]], vary: [2.2, 0, 1, 0] },
    flipmybit: { name: "The lantern street", place: "street", seed: 15, high: [0.012, 0.005, 0.022], low: [0.086, 0.038, 0.066], big: [1.0, 0.56, 0.42], tint: [[0.40, 0.20, 0.28], [0.80, 0.42, 0.22]], lamps: [[1.0, 0.54, 0.20], [1.0, 0.26, 0.30], [0.30, 0.86, 0.80]], vary: [0.7, 0, 0, 0] },
    cosmiclatte: { name: "A street the colour of milky coffee", place: "street", seed: 31, high: [0.014, 0.010, 0.018], low: [0.082, 0.062, 0.060], big: [1.0, 0.86, 0.68], tint: [[0.36, 0.30, 0.28], [0.72, 0.58, 0.40]], lamps: [[1.0, 0.86, 0.64], [1.0, 0.68, 0.42], [0.82, 0.90, 1.0]], vary: [0.8, 0, 2, 0] },
    apiresponse: { name: "A waiting room where something keeps loading", place: "hall", seed: 4, high: [0.004, 0.009, 0.032], low: [0.034, 0.050, 0.112], big: [0.70, 0.84, 1.0], tint: [[0.24, 0.30, 0.46], [0.60, 0.48, 0.36]], lamps: [[1.0, 0.72, 0.38], [0.52, 0.80, 1.0], [1.0, 0.44, 0.40]] },
    tokeniseme: { name: "A river that carries small lanterns", place: "river", seed: 6, high: [0.005, 0.008, 0.028], low: [0.046, 0.044, 0.092], big: [1.0, 0.72, 0.52], tint: [[0.28, 0.24, 0.38], [0.66, 0.42, 0.28]], lamps: [[1.0, 0.62, 0.26], [0.60, 0.88, 1.0], [1.0, 0.40, 0.46]] },
    loopholes: { name: "A canal of round bridges", place: "river", seed: 12, high: [0.004, 0.010, 0.024], low: [0.030, 0.062, 0.086], big: [0.72, 0.92, 0.92], tint: [[0.20, 0.32, 0.36], [0.58, 0.48, 0.30]], lamps: [[1.0, 0.76, 0.42], [0.70, 0.94, 0.90], [1.0, 0.50, 0.40]], vary: [1, 1, 1, 0] },
    humanclick: { name: "The last lighthouse kept by hand", place: "coast", seed: 9, high: [0.004, 0.008, 0.028], low: [0.032, 0.056, 0.098], big: [0.78, 0.88, 1.0], tint: [[0.22, 0.28, 0.42], [0.62, 0.46, 0.34]], lamps: [[1.0, 0.74, 0.38], [0.62, 0.88, 1.0], [1.0, 0.34, 0.28]] },
    updateavailable: { name: "A hill of windmills", place: "hills", seed: 5, high: [0.006, 0.010, 0.030], low: [0.050, 0.056, 0.100], big: [1.0, 0.80, 0.62], tint: [[0.28, 0.28, 0.40], [0.66, 0.46, 0.30]], lamps: [[1.0, 0.74, 0.36], [0.66, 0.86, 1.0], [1.0, 0.52, 0.62]] },
    outsidemodel: { name: "A meadow outside the wall, the gate open", place: "hills", seed: 11, high: [0.008, 0.008, 0.032], low: [0.064, 0.050, 0.104], big: [1.0, 0.70, 0.72], tint: [[0.32, 0.24, 0.42], [0.72, 0.44, 0.32]], lamps: [[1.0, 0.78, 0.44], [0.72, 0.70, 1.0], [1.0, 0.50, 0.70]], vary: [1, 1, 1, 0] },
    deactivated: { name: "A valley of sleeping dishes", place: "hills", seed: 18, high: [0.003, 0.007, 0.024], low: [0.024, 0.050, 0.086], big: [0.62, 0.86, 1.0], tint: [[0.16, 0.28, 0.42], [0.40, 0.50, 0.62]], lamps: [[1.0, 0.80, 0.50], [0.46, 0.88, 1.0], [1.0, 0.32, 0.26]], vary: [1, 1, 2, 0] },
    rewild: { name: "A machine the forest has taken back", place: "forest", seed: 7, high: [0.004, 0.012, 0.018], low: [0.030, 0.060, 0.056], big: [0.82, 1.0, 0.74], tint: [[0.22, 0.34, 0.28], [0.60, 0.56, 0.30]], lamps: [[1.0, 0.70, 0.30], [0.42, 1.0, 0.70], [1.0, 0.48, 0.36]] },
    tenderhardware: { name: "A repair shop with its light still on", place: "hall", seed: 13, high: [0.007, 0.008, 0.026], low: [0.052, 0.046, 0.088], big: [1.0, 0.80, 0.62], tint: [[0.30, 0.26, 0.36], [0.66, 0.46, 0.30]], lamps: [[1.0, 0.68, 0.32], [0.50, 0.92, 0.86], [1.0, 0.42, 0.44]], vary: [1, 1, 1, 0] },
  };
  // Where the horizon lies on wide and on upright screens.
  const HORIZON = { harbour: [0.40, 0.60], glasshouse: [0.70, 0.78], lake: [0.38, 0.60], mountain: [0.33, 0.52], clouds: [0.46, 0.62], reef: [0, 0], street: [0.56, 0.70], hall: [0.25, 0.46], river: [0.42, 0.60], coast: [0.36, 0.56], hills: [0.36, 0.54], forest: [0.27, 0.48] };
  // How far the menu lifts the picture on narrow screens, so that the best of it stands above the shelf.
  const LIFT = { harbour: 0.12, glasshouse: 0, lake: 0.10, mountain: 0, clouds: 0, reef: 0.44, street: 0, hall: 0.06, river: 0.10, coast: 0.06, hills: 0.04, forest: 0.06 };
  // How light those who pass by are against their place: above 1 lit by the moon, below 1 dark shapes.
  const SKIN = { harbour: 2.6, glasshouse: 3.2, lake: 3.0, mountain: 0.22, clouds: 0.34, reef: 0.42, street: 2.6, hall: 2.8, river: 2.6, coast: 2.6, hills: 2.6, forest: 3.0 };
  function scene(song, W, H, F, visit = 0) {
    const wide = W / H, s = SONGS[song] || SONGS.lowbattery, big = ["harbour", "lake", "clouds", "river", "coast", "hills"].includes(s.place) ? 0.16 : 0, zoom = Math.min(1, Math.max(0.5, 0.34 + 0.42 * wide) + (wide < 1 ? big : 0)), R = rng(visit * 7919 + s.seed * 104729), full1 = R(), up = 0.72 + 0.16 * R(), aside = (R() < 0.5 ? -1 : 1) * (0.26 + 0.12 * R()) * wide, deep = 0.76 + 0.42 * R(), warm = 0.24 * (R() - 0.5), hour = [deep * (1 + warm), deep * (1 - 0.15 * Math.abs(warm)), deep * (1 - 0.7 * warm)];
    return { id: `${song}:${visit}`, engine, land: true, place: s.place, zoom, hor: HORIZON[s.place][wide > 1 ? 0 : 1], grain: Math.max(0.8, H / 1300), seed: s.seed, visit: visit % 97, moon: [wide > 1 ? aside : -Math.abs(aside), wide > 1 ? up : 0.845, 0.030 * Math.max(0.72, zoom), full1 < 0.25 ? 0 : 0.8], high: s.high.map((x, i) => x * hour[i]), low: s.low.map((x, i) => x * hour[i]), big: s.big, lamps: s.lamps, tint: s.tint, vary: s.vary || [1, 1, 0, 0], motes: KINDS[s.place].motes, near: wide > 1 ? 0.75 : 0.45, lift: LIFT[s.place], skin: SKIN[s.place], head: wide > 1 ? null : [F.farY - 6, F.farY - 66, s.place === "street" || s.place === "reef" ? 0.42 : 0.62] };
  }
  return { scene, engine, feel, strength, sights: (song) => SIGHTS[(SONGS[song] || SONGS.lowbattery).place], SHAPES, KINDS, SONGS };
})();
if (typeof module !== "undefined") module.exports = Places;
