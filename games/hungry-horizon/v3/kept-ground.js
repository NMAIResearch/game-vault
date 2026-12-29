// Phones only: the ground, painted once and kept.
// The ground's own program (streets, sand, fields, craters) is by far the dearest part of a frame on a phone. Most of it never
// moves, so it is painted tile by tile into a picture that lies on the world, and each frame looks the picture up. Whatever
// does move (water, the wet edge of a beach) is marked in the picture and still drawn live, by the very same program, and so is
// any spot the picture does not hold yet. The picture therefore never decides what you see, only what it costs.
import * as THREE from '../three.module.min.js';
import { U } from './town-shaders.js';

const TILE = 128;          // pixels along one tile
const CELLS = 128, CELL = 3; // the coarse map of what moves: cells, and metres along one
const RATIO = 1.25;        // one zoom step of the picture
const DEEP = 1.25;         // pixels are a quarter longer in depth: the view is slanted
const FULL = 1.1;          // a new picture is this much coarser than the middle of the screen, or up to RATIO times that

// The same noise as the computer's program, number for number, with the four corners worked out together.
const VN = `float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 x = fract(vec2(i.x, i.x + 1.) * .1031).xyxy, y = fract(vec2(i.y, i.y + 1.) * .1031).xxyy, d = x * (y + 33.33) + y * (x + 33.33) + x * (x + 33.33), h = fract((x + y + 2. * d) * (x + d)); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`;
export const quickNoise = glsl => glsl.replace(/float vn\(vec2 p\)\{.*\}(?=\n)/, VN);

// A soft look at the shadow picture instead of seventeen: nine points of it, blended over two of its pixels, so that no edge shows its steps.
// Five of them decide for nearly all of the screen, where all is lit or all is dark; the other four are asked only along an edge.
const SHADOW = `#ifdef USE_SHADOWMAP
#if NUM_DIR_LIGHT_SHADOWS > 0
  uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS]; varying vec4 vDirectionalShadowCoord[NUM_DIR_LIGHT_SHADOWS];
  struct DirectionalLightShadow { float shadowIntensity; float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; };
  uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];
#endif
float lit4(sampler2D m, vec2 uv, float z){ return step(z, unpackRGBAToDepth(texture2D(m, uv))); }
float getShadow(sampler2D m, vec2 size, float strength, float bias, float radius, vec4 c){
  c.xyz /= c.w; c.z += bias; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
  vec2 g = c.xy * size, f = fract(g), t = 1. / size, a = (floor(g) + .5) * t;
  float o = lit4(m, a, c.z), k0 = lit4(m, a - t, c.z), k1 = lit4(m, a + vec2(t.x, -t.y), c.z), k2 = lit4(m, a + vec2(-t.x, t.y), c.z), k3 = lit4(m, a + t, c.z), n = o + k0 + k1 + k2 + k3;
  if (n < .5) return 1. - strength; if (n > 4.5) return 1.;
  float e0 = lit4(m, a - vec2(0., t.y), c.z), e1 = lit4(m, a - vec2(t.x, 0.), c.z), e2 = lit4(m, a + vec2(t.x, 0.), c.z), e3 = lit4(m, a + vec2(0., t.y), c.z);
  vec2 l = .5 * (1. - f), r = .5 * f;
  return mix(1., l.y * (l.x * k0 + .5 * e0 + r.x * k1) + .5 * (l.x * e1 + .5 * o + r.x * e2) + r.y * (l.x * k2 + .5 * e3 + r.x * k3), strength); }
#endif`;
export const quickShadow = glsl => glsl.replace('#include <shadowmap_pars_fragment>', SHADOW);

// out: changes to a ground's program for painting. gW = 9 says 'this always moves', for what drifts so slowly that a few looks
// at different times would miss it. Things that move everywhere in a world are left out of the picture and laid over it instead,
// so that they still move (lay).
const OVER = {
  town: { out: [['if (pond < 0.) { float n', 'if (pond < 0.) { gW = 9.; float n']] },
  jurassic: { out: [['float rip = vn(', 'gW = 9.; float rip = vn('], ['float slow = ', 'if (max(cr, core) * reach * rock * uHeat > .02) gW = 9.; float slow = ']] },
  alien: { out: [['return vec4(c, .1); }', 'gW = 9.; return vec4(c, .1); }']] },
  farm: { // wind in the wheat
    out: [['float w = sin(q.x * .32 + q.y * .22 + uTime * .5 + 3. * vn(q * .06)); f *= 1. + .06 * w * (1. - se(3.2, 4.1));', 'gW = 1. - se(3.2, 4.1);'], ['col = mix(grass, f, verge);', 'col = mix(grass, f, verge); gW *= verge;'], ['col = mix(col, dirt, on);', 'col = mix(col, dirt, on); gW *= 1. - on;']],
    lay: 'if (a1.b > .02) { vec2 q = gp * uRiv2.yz; gr.rgb *= 1. + .06 * a1.b * sin(q.x * .32 + q.y * .22 + uTime * .5 + 3. * vn(q * .06)); }',
  },
  atlantis: { // the current, winding in towards the hole
    out: [['float cur = smoothstep(1.7, 2.6, uStage) * uFl.w;', 'float cur = 0.;'], ['sin(uTime * .3) * .3', '0.'], ['if (rim > -5.) {', 'if (rim > -5.) { gW = 9.;']],
    lay: 'float cur = smoothstep(1.7, 2.6, uStage) * uFl.w; if (cur > 0.) { vec2 h = gp - uHole.xy; float hr = length(h) / uHole.z; if (hr < 3.4) { float a = atan(h.y, h.x) + 1.5 * log(max(hr, 1.)), s = vn(vec2(a * 5.1, hr * 1.2 + uTime * .55)); gr.rgb = mix(gr.rgb, vec3(.86, 1., .97), smoothstep(.62, .80, s) * smoothstep(3.3, 2.2, hr) * smoothstep(1.05, 1.5, hr) * cur * .28); } }',
  },
};
const once = when => `if (${when})`;
const STILL = new Set(['moonbase']), GLOWS = new Set(['moonbase', 'jurassic', 'alien', 'atlantis']);

// What a ground material adds to three.js's own program: its functions, and its uniforms.
function source(mat) {
  const p = { uniforms: {}, vertexShader: '', fragmentShader: 'void main() {\n#include <emissivemap_fragment>\n}' }; mat.onBeforeCompile(p);
  return { head: p.fragmentShader.slice(0, p.fragmentShader.indexOf('void main() {')), uniforms: p.uniforms };
}
const steady = head => 'float gT = 0., gW = 0.;\n#define uTime gT\n#define uFine 1.\n' + quickNoise(head).replace(/uniform float [^;]*;/g, m => m.replace(/, uTime\b/, '').replace(/, uFine\b/, '')).replace('varying vec3 vG;', '');

function surveyor(mat, key) {
  const { head, uniforms } = source(mat), town = key === 'town'; let g = steady(head); for (const [from, to] of OVER[key]?.out || []) g = g.replace(from, to); const reset = town ? '' : 'gN = vec3(0., 1., 0.); gE = vec3(0.);';
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms, vertexShader: 'void main(){ gl_Position = vec4(position.xy * 2. - 1., 0., 1.); }',
    fragmentShader: `layout(location = 0) out vec4 o0;\n${g}
      void main(){ float live = 0.; for (int k = 0; k < 9; k++) { vec2 p = (gl_FragCoord.xy + (vec2(float(k % 3), float(k / 3)) - 1.) / 3. - ${CELLS / 2}.) * ${CELL}.; vec4 a = vec4(0.); ${town ? '' : 'vec3 e = vec3(0.);'} for (int i = 0; i < 3; i++) { gT = float(i) * 5.; ${reset} gW = 0.; vec4 b = ground(p, .5); if (b.a > 1.5 || gW > 5.) live = 1.; if (i == 0) { a = b; ${town ? '' : 'e = gE;'} } vec3 d = abs(b.rgb - a.rgb); if (max(max(d.x, d.y), d.z) > .025) live = 1.; ${town ? '' : 'd = abs(gE - e); if (max(max(d.x, d.y), d.z) > .07) live = 1.;'} } } o0 = vec4(live, 1., 0., 1.); }` });
}
// Where two kinds of ground meet, or a line is drawn, the colour of one painted pixel is the mean of four places in it. Otherwise the
// curves of a square or a shore show steps, and larger ones than the screen's own, since the picture is coarser than the screen.
const looks = reset => `vec2 px = uTileM / ${TILE}. * .25; vec3 c1, c2, c3, c0 = a.rgb; ${reset} c1 = ground(vP + px * vec2(1., -.4), uFw).rgb; vec3 far_ = max(abs(c1 - c0), fwidth(c0));
        if (max(max(far_.x, far_.y), far_.z) > .012) { ${reset} c2 = ground(vP + px * vec2(-1., .4), uFw).rgb; ${reset} c3 = ground(vP + px * vec2(.4, 1.), uFw).rgb; ${reset} smooth_ = .25 * (c1 + c2 + c3 + ground(vP - px * vec2(.4, 1.), uFw).rgb); }`;
function painter(mat, key) {
  const { head, uniforms } = source(mat), town = key === 'town'; let g = steady(head); for (const [from, to] of OVER[key]?.out || []) { if (!g.includes(from)) return null; g = g.replace(from, to); }
  const reset = town ? '' : 'gN = vec3(0., 1., 0.); gE = vec3(0.);', glow = GLOWS.has(key);
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: { ...uniforms, uTileM: { value: new THREE.Vector2() }, uGrid: { value: new THREE.Vector2() }, uFw: { value: 1 } },
    vertexShader: 'attribute vec4 aTile; attribute float aBare; uniform vec2 uTileM, uGrid; varying vec2 vP; varying float vBare; void main(){ vP = (aTile.zw + position.xy) * uTileM; vBare = aBare; gl_Position = vec4((aTile.xy + position.xy) / uGrid * 2. - 1., 0., 1.); }',
    fragmentShader: `layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; ${glow ? 'layout(location = 2) out vec4 o2;' : ''}
      varying vec2 vP; varying float vBare; uniform float uFw; uniform vec2 uTileM;\n${g}
      void main(){
        if (vBare > .5) { o0 = vec4(.5, .5, .5, 1.); o1 = vec4(.5, .5, .5, 0.); ${glow ? 'o2 = vec4(0.);' : ''} return; }
        vec4 a = ground(vP, uFw); float live = max(step(1.5, a.a), step(5., gW)), w = gW > 5. ? 0. : gW; ${town ? 'vec3 n = vec3(0., 1., 0.);' : 'vec3 n = gN, e = gE;'}
        vec3 smooth_ = a.rgb; ${looks(reset)}
        ${STILL.has(key) ? '' : `for (int i = 1; i < 3; i++) { gT = float(i) * 5.; ${reset} vec4 b = ground(vP, uFw); vec3 d = abs(b.rgb - a.rgb); live = max(live, max(step(1.5, b.a), step(.03, max(max(d.x, d.y), d.z)))); ${town ? '' : 'd = abs(gE - e); live = max(live, step(.08, max(max(d.x, d.y), d.z)));'} }`}
        o0 = vec4(clamp(smooth_, 0., 1.) * pow(.93 + .14 * vn(vP * .045), .454545), live);
        o1 = vec4(n.xz * .5 + .5, w, min(a.a, 1.3) / 1.3); ${glow ? 'o2 = vec4(sqrt(clamp(e * .5, 0., 1.)), 1.);' : ''}
      }` });
}

// The ground as drawn each frame. The lean sheet shows the picture and nothing else; the live one, which carries the ground's
// whole program, is laid over it only where something moves or nothing is painted yet.
const PIC = (glow, n, at) => `vec4 ${n}0 = texture2D(uK${n}[0], ${at}), ${n}1 = texture2D(uK${n}[1], ${at}); ${glow ? `vec4 ${n}2 = texture2D(uK${n}[2], ${at});` : ''}`;
const HEAD = glow => `uniform sampler2D uKa[${glow ? 3 : 2}], uKb[${glow ? 3 : 2}]; uniform vec2 uPera, uPerb; uniform vec4 uIna, uInb; uniform float uMix;\n`;
function swap(sh, from, to) { if (!sh.fragmentShader.includes(from)) throw new Error('kept ground: ' + from); sh.fragmentShader = sh.fragmentShader.replace(from, to); }
const fine = glsl => '#define uFine 1.\n' + quickShadow(quickNoise(glsl)).replace(/uniform float [^;]*;/g, m => m.replace(/, uFine\b/, ''));

function lean(mat, key, S, wet, light) {
  const glow = GLOWS.has(key), town = key === 'town', own = mat.onBeforeCompile, old = mat.customProgramCacheKey;
  mat.onBeforeCompile = sh => {
    own(sh); Object.assign(sh.uniforms, S); const at = sh.fragmentShader.indexOf('#define LAMBERT'), head = sh.fragmentShader.slice(0, at);
    // Of the ground's own functions only the noise stays, and the uniforms.
    sh.fragmentShader = (head.match(/uniform [^;]*;/g) || []).join(' ') + ' varying vec3 vG; vec3 gN = vec3(0., 1., 0.), gE = vec3(0.);\n' + (head.match(/float h21\(vec2 p\)\{.*\}\n/) || [''])[0] + VN + '\nfloat caustic(vec2 p, float t){ float a = vn(p * .42 + vec2(t * .21, t * .13)), b = vn(p * .47 - vec2(t * .17, t * .19) + 9.); return smoothstep(.80, 1., 1. - abs(a - b) * 1.9); }\n' + (key === 'farm' ? 'float se(float a, float b){ return smoothstep(a, b, uStage); }\n' : '') + sh.fragmentShader.slice(at);
    swap(sh, 'vec4 gr = ground(gp, fw);', `${PIC(glow, 'a', 'gp * uPera')} if (uMix > 0.) { ${PIC(glow, 'b', 'gp * uPerb')} a0 = mix(a0, b0, uMix); a1 = mix(a1, b1, uMix); ${glow ? 'a2 = mix(a2, b2, uMix);' : ''} }
        vec4 gr = vec4(a0.rgb, a1.a * 1.3); ${town ? '' : 'vec2 sl = a1.xy * 2. - 1.; gN = vec3(sl.x, sqrt(max(.01, 1. - dot(sl, sl))), sl.y);'} ${glow ? 'gE = a2.rgb * a2.rgb * 2.;' : ''} ${OVER[key]?.lay || ''}`);
    swap(sh, 'gc *= .93 + .14 * vn(vG.xz * .045);', ''); if (!town && !light) swap(sh, 'if (uCaustic > 0.) gc *=', '// ');
    if (!wet) sh.fragmentShader = sh.fragmentShader.replace(/(else )?if \(uWet > 0\.\) \{ float pud.*\}(?=\n)/, '');
    sh.fragmentShader = HEAD(glow) + fine(sh.fragmentShader);
  };
  mat.customProgramCacheKey = () => old() + `-lean${wet ? 'w' : ''}${light ? 'c' : ''}`;
}
// It lies six millimetres above the picture. On the very same plane the two would fight over depth, and at some distances whole tiles
// of it would lose to what is not painted yet.
function alive(mat, S, glow) {
  const own = mat.onBeforeCompile, old = mat.customProgramCacheKey;
  mat.onBeforeCompile = sh => {
    own(sh); Object.assign(sh.uniforms, S); sh.vertexShader = 'attribute vec4 aRect;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(mix(aRect.x, aRect.z, position.x), .006, mix(aRect.y, aRect.w, position.z));').replace(' vG = position;', ' vG = transformed;');
    swap(sh, 'vec4 gr = ground(gp, fw);', `
        float held = gp.x > uIna.x && gp.y > uIna.y && gp.x < uIna.z && gp.y < uIna.w ? texture2D(uKa[0], gp * uPera).a : 1.; if (uMix > 0.) held = max(held, gp.x > uInb.x && gp.y > uInb.y && gp.x < uInb.z && gp.y < uInb.w ? texture2D(uKb[0], gp * uPerb).a : 1.); if (held < .02) discard;
        vec4 gr = ground(gp, fw);`);
    sh.fragmentShader = HEAD(glow) + fine(sh.fragmentShader);
  };
  mat.customProgramCacheKey = () => old() + '-alive'; mat.polygonOffset = true; mat.polygonOffsetFactor = -0.5; mat.polygonOffsetUnits = -1; mat.depthWrite = false;
}

class Sheet {
  constructor(nx, nz, count) {
    this.nx = nx; this.nz = nz; this.at = new Int32Array(nx * nz * 2); this.state = new Uint8Array(nx * nz); // 0 nothing, 1 painted, 2 known to be empty
    this.rt = new THREE.WebGLRenderTarget(nx * TILE, nz * TILE, { count, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    for (let i = 1; i < count; i++) this.rt.textures[i].minFilter = THREE.LinearMipmapNearestFilter; // only the colours need the finer look-up
    this.s = 0; this.stage = 0; this.i = this.j = 0; this.fresh = false; this.missing = 1;
  }
  begin(s, stage) { this.s = s; this.stage = stage; this.state.fill(0); this.fresh = true; this.missing = 1; }
}

export class KeptGround {
  constructor(gl) {
    this.gl = gl; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.ready = false; this.key = null; this.turn = 0;
    const max = 256, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], 3));
    this.tile = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); this.bare = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aTile', this.tile); g.setAttribute('aBare', this.bare); this.max = max; this.mesh = new THREE.Mesh(g, null); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
    this.S = { uKa: { value: [] }, uKb: { value: [] }, uPera: { value: new THREE.Vector2() }, uPerb: { value: new THREE.Vector2() }, uIna: { value: new THREE.Vector4() }, uInb: { value: new THREE.Vector4() }, uMix: { value: 0 } };
    this.col = new THREE.Color();
    // The live sheet: rectangles of ground laid over the picture.
    const o = new THREE.InstancedBufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1], 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    this.rects = new THREE.InstancedBufferAttribute(new Float32Array(1200 * 4), 4).setUsage(THREE.DynamicDrawUsage); o.setAttribute('aRect', this.rects); this.over = new THREE.Mesh(o, new THREE.MeshBasicMaterial()); this.over.frustumCulled = false; this.over.renderOrder = 0.5; this.over.receiveShadow = true; this.over.visible = false;
    // Where anything moves is found out once for each stage of a world, in the menu: a coarse map, read back without waiting.
    this.map = new THREE.WebGLRenderTarget(CELLS, CELLS, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.mapScene = new THREE.Scene();
    this.mapMesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', g.attributes.position), null); this.mapMesh.frustumCulled = false; this.mapScene.add(this.mapMesh); this.moves = [];
  }
  // A new ground. make() builds the material a computer would use; what comes back is the one to draw it with here.
  // grow(stage) dresses the shared colours for one stage of the world.
  enter(make, key, grow, sky, edge = 1300) {
    this.edge = edge;
    this.leave(); const mat = make(), paint = painter(make(), key); if (!paint) return mat;
    const live = make(); lean(mat, key, this.S, sky.wet > 0, (sky.caustic || 0) > 0); alive(live, this.S, GLOWS.has(key)); this.over.material = live;
    this.mapMesh.material = surveyor(make(), key); this.moves = []; this.missed = 0; this.turn++; this.asking = false;
    this.key = key; this.grow = grow; this.paint = this.mesh.material = paint; this.count = GLOWS.has(key) ? 3 : 2; this.ready = true; this.S.uMix.value = 0; this.playing = false;
    if (this.front && this.front.rt.textures.length !== this.count) this.free(); else this.forget(); return mat;
  }
  leave() { if (this.ready) { this.paint.dispose(); this.over.material.dispose(); this.mapMesh.material.dispose(); } this.ready = this.over.visible = false; }
  free() { for (const s of [this.front, this.back]) s?.rt.dispose(); this.front = this.back = null; this.S.uKa.value = this.S.uKb.value = []; }
  forget() { for (const s of [this.front, this.back]) if (s) { s.begin(0, 0); s.proved = false; } this.playing = false; this.turn++; this.asking = false; } // the graphics came back empty
  // The world stands at another stage at once: a new round, or a saved one. Pictures of other stages go; nothing stays half blended.
  settle(stage) { stage = this.grow ? stage : 0; for (const s of [this.front, this.back]) if (s?.s && Math.abs(s.stage - stage) > 0.01) s.begin(0, 0); this.S.uMix.value = 0; }

  // How wide and how deep the ground on the screen is, for a camera one unit away: as it is in play, or as it will be.
  size({ rect, dist, cam }) { if (rect) return { w: (rect[2] - rect[0]) / dist, d: (rect[3] - rect[1]) / dist }; const h = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2); return { w: 2 * h * cam.aspect * 1.55, d: 1.33 }; }
  fit(px, view) {
    const { w, d } = this.size(view), nx = Math.min(13, Math.ceil(w * px / TILE + 0.9)), nz = Math.min(13, Math.ceil(d * px / DEEP / TILE + 0.9));
    if (this.front && this.front.nx >= nx && this.front.nz >= nz) return; // a lighter step keeps the larger picture: making another would halt the game
    this.free(); this.front = new Sheet(nx, nz, this.count); this.back = new Sheet(nx, nz, this.count);
  }
  // How large one pixel of the picture should be, in metres.
  scale(dist, view, room = 1) { const { w, d } = this.size(view), px = view.px, f = this.front, least = Math.max(w * dist / ((f.nx - 0.7) * TILE), d * dist / ((f.nz - 0.7) * TILE * DEEP)); return Math.pow(RATIO, Math.ceil(Math.log(Math.max(dist / px * FULL * room, least)) / Math.log(RATIO))); }

  // view: { x, z: middle of the ground in view, dist, to: where the distance is heading, px: pixels one distance unit away covers, menu, cam }
  update(view, stage, tier, dt, budget) {
    this.still = true; if (!this.ready) return; const S = this.S, { menu, rect } = view; this.fit(view.px, view); let f = this.front, b = this.back;
    const goal = this.grow ? tier : 0; stage = this.grow ? stage : 0;
    if (menu) {
      if (!f.s || f.menu !== true || Math.abs(f.stage - stage) > 0.01) { f.begin(Math.max(300 / (f.nx * TILE), 560 / (f.nz * TILE * DEEP)), stage); f.menu = true; b.begin(0, 0); }
      this.playing = false; S.uMix.value = 0; this.place(f, view.hx, view.hz); this.fill(f, null, budget);
      if (!f.missing && view.next) { const n = view.next; if (!b.s || Math.abs(b.stage - stage) > 0.01) { b.begin(this.scale(n.dist, view), stage); b.menu = false; } this.place(b, n.x, n.z); this.fill(b, null, budget); }
      this.set(f, 'a'); this.lay(null, f, null); return;
    }
    if (!this.playing) { this.playing = true; if (b.s && !b.menu) { [this.front, this.back] = [b, f]; f = this.front; b = this.back; } b.begin(0, 0); S.uMix.value = 0; }
    const far = Math.max(view.dist, Math.min(view.to, view.dist * 1.15)), ideal = far / view.px;
    if (!f.s || f.menu || (S.uMix.value === 0 && Math.abs(f.stage - stage) > 1.01)) { f.begin(this.scale(far, view), stage); f.menu = false; b.begin(0, 0); S.uMix.value = 0; }
    // The next picture: for a new size of the place, or for a new zoom.
    const grown = Math.abs(goal - f.stage) > 0.01, zoom = f.s < ideal || f.s > ideal * FULL * RATIO * 1.12;
    if (!b.s && (grown || zoom)) { b.begin(this.scale(far, view, grown ? 1.12 : 1), grown ? goal : f.stage); b.menu = false; }
    this.place(f, view.x, view.z); this.fill(f, rect, budget);
    if (b.s) {
      this.place(b, view.x, view.z); if (!f.missing || f.s < ideal) this.fill(b, rect, budget);
      if (!b.missing) {
        const to = b.stage === f.stage ? 1 : Math.min(1, Math.max(0, (stage - f.stage) / (b.stage - f.stage)));
        S.uMix.value = Math.min(1, S.uMix.value + Math.min(Math.max(0, to - S.uMix.value), dt * (b.stage === f.stage ? 3 : 0.5)));
        if (S.uMix.value > 0.999) { [this.front, this.back] = [b, f]; f.begin(0, 0); S.uMix.value = 0; f = this.front; b = this.back; }
      }
    }
    this.set(f, 'a'); if (b.s) this.set(b, 'b'); this.lay(rect, f, S.uMix.value > 0 ? b : null);
  }
  place(s, x, z) { s.i = Math.round(x / (TILE * s.s) - s.nx / 2); s.j = Math.round(z / (TILE * s.s * DEEP) - s.nz / 2); }
  set(s, n) { const S = this.S; if (this.broken) { S.uKa.value = S.uKb.value = []; S.uIna.value.set(1, 1, 0, 0); S.uMix.value = 0; return; } const tx = TILE * s.s, tz = tx * DEEP, e = 3 * s.s; S['uK' + n].value = s.rt.textures; S['uPer' + n].value.set(1 / (s.nx * tx), 1 / (s.nz * tz)); S['uIn' + n].value.set(s.i * tx + e, s.j * tz + e, (s.i + s.nx) * tx - e, (s.j + s.nz) * tz - e); }

  // Paint up to budget tiles of a picture, nearest first; the rest are marked empty, so nothing is shown from another place.
  fill(s, rect, budget) {
    const { nx, nz } = s, tx = TILE * s.s, tz = tx * DEEP, todo = []; s.missing = 0;
    for (let J = s.j; J < s.j + nz; J++) for (let I = s.i; I < s.i + nx; I++) {
      const a = ((I % nx) + nx) % nx, c = ((J % nz) + nz) % nz, k = c * nx + a, here = s.at[k * 2] === I && s.at[k * 2 + 1] === J; if (here && s.state[k] === 1) continue;
      const seen = !rect || (I * tx < rect[2] && (I + 1) * tx > rect[0] && J * tz < rect[3] && (J + 1) * tz > rect[1]); if (seen) s.missing++;
      const u = I + .5 - s.i - nx / 2, v = J + .5 - s.j - nz / 2; todo.push([(seen ? 0 : 1000) + u * u + v * v * .5, a, c, I, J, k, here && s.state[k] === 2]);
    }
    if (!todo.length && !s.fresh) return;
    this.still = false;
    todo.sort((p, q) => p[0] - q[0]); let n = 0, painted = 0;
    for (const q of todo) {
      const paint = painted < budget && (painted < 2 || q[0] < 1000); if (!paint && (s.fresh || q[6] || s.state[q[5]] === 0)) { s.at[q[5] * 2] = q[3]; s.at[q[5] * 2 + 1] = q[4]; s.state[q[5]] = 2; continue; }
      if (n >= this.max) break; this.tile.array.set([q[1], q[2], q[3], q[4]], n * 4); this.bare.array[n++] = paint ? 0 : 1; s.at[q[5] * 2] = q[3]; s.at[q[5] * 2 + 1] = q[4]; s.state[q[5]] = paint ? 1 : 2; if (paint) painted++;
    }
    this.tile.needsUpdate = this.bare.needsUpdate = true; this.mesh.geometry.instanceCount = n;
    const gl = this.gl, m = this.paint.uniforms, auto = gl.autoClear, alpha = gl.getClearAlpha(); gl.getClearColor(this.col); m.uTileM.value.set(tx, tz); m.uGrid.value.set(nx, nz); m.uFw.value = .75 * .8 * s.s * Math.hypot(1, DEEP);
    this.grow?.(s.stage); gl.autoClear = false; gl.info.render.frame++; gl.setRenderTarget(s.rt); if (s.fresh) { gl.setClearColor(0x808080, 1); gl.clear(true, false, false); s.fresh = false; this.prove(s); }
    if (n) gl.render(this.scene, this.cam); gl.setRenderTarget(null); gl.autoClear = auto; gl.setClearColor(this.col, alpha); this.grow?.(null);
  }
  // A picture that this phone could not make room for must not be shown: then all of the ground stays live.
  // Asked once for each, as the answer halts the game.
  prove(s) {
    if (s.proved) return; const g = this.gl.getContext(); if (g.isContextLost()) return; s.proved = true;
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) this.broken = true; for (let i = 0, e; i < 9 && (e = g.getError()) !== g.NO_ERROR; i++) if (e === g.OUT_OF_MEMORY) this.broken = true;
  }
  // One stage of the map of what moves. Until it is there, the live sheet covers everything.
  survey(stage) {
    if (this.asking || this.moves[stage]) return; if (STILL.has(this.key)) { this.moves[stage] = new Uint8Array(CELLS * CELLS); return; }
    this.asking = true; this.still = false; const gl = this.gl, turn = this.turn, out = new Uint8Array(CELLS * CELLS * 4), g = gl.getContext();
    this.grow?.(stage); gl.info.render.frame++; gl.setRenderTarget(this.map); gl.render(this.mapScene, this.cam); gl.setRenderTarget(null); this.grow?.(null);
    const answer = gl.readRenderTargetPixelsAsync(this.map, 0, 0, CELLS, CELLS, out); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); // three.js leaves its buffer bound while it waits
    answer.then(() => { if (this.turn !== turn) return; this.asking = false; if (out[1] !== 255) { this.asking = ++this.missed > 3; return; } // nothing came: it is asked again, but not for ever
      this.moves[stage] = Uint8Array.from({ length: CELLS * CELLS }, (_, k) => { const x = k % CELLS, z = k / CELLS | 0; for (let c = Math.max(0, z - 1); c <= Math.min(CELLS - 1, z + 1); c++) for (let a = Math.max(0, x - 1); a <= Math.min(CELLS - 1, x + 1); a++) if (out[(c * CELLS + a) * 4]) return 1; return 0; }); this.moves[stage].rim = this.moves[stage].some((v, k) => v && (k < CELLS || k >= CELLS * (CELLS - 1) || k % CELLS % (CELLS - 1) === 0)); }, () => { if (this.turn === turn) this.asking = false; });
  }
  // The rectangles the live sheet has to cover: tiles that move, tiles not painted yet, and everything round the picture.
  lay(rect, ...sheets) {
    if (!this.asking) { const now = Math.round(sheets[0]?.stage || 0); for (let n = 0; n <= (this.grow ? 6 : 0); n++) { const want = (now + n) % 7; if (!this.moves[want]) { if (n === 0 || (!this.hold && (n < 2 || !rect))) this.survey(want); break; } } }
    const a = this.rects.array; let n = 0; const F = this.edge, add = (x0, z0, x1, z1) => { x0 = Math.max(-F, x0); z0 = Math.max(-F, z0); x1 = Math.min(F, x1); z1 = Math.min(F, z1); if (x0 >= x1 || z0 >= z1) return; if (n < 1200) a.set([x0, z0, x1, z1], n * 4); n++; };
    if (this.broken) { add(-F, -F, F, F); sheets = []; }
    for (const s of sheets) if (s && s.s) {
      const tx = TILE * s.s, tz = tx * DEEP, e = 3 * s.s, x0 = s.i * tx + e, z0 = s.j * tz + e, x1 = (s.i + s.nx) * tx - e, z1 = (s.j + s.nz) * tz - e;
      if (!rect || rect[0] < x0 || rect[1] < z0 || rect[2] > x1 || rect[3] > z1) { add(-F, -F, F, z0); add(-F, z1, F, F); add(-F, z0, x0, z1); add(x1, z0, F, z1); }
      for (let J = s.j; J < s.j + s.nz; J++) for (let I = s.i; I < s.i + s.nx; I++) {
        const k = (((J % s.nz) + s.nz) % s.nz) * s.nx + ((I % s.nx) + s.nx) % s.nx; if (rect && !(I * tx < rect[2] && (I + 1) * tx > rect[0] && J * tz < rect[3] && (J + 1) * tz > rect[1])) continue;
        if (s.state[k] !== 1) add(I * tx - e, J * tz - e, (I + 1) * tx + e, (J + 1) * tz + e); // a little over its neighbours, so that no seam shows
      }
      const m = this.moves[Math.round(s.stage)], half = CELLS * CELL / 2, lo = v => Math.max(0, Math.floor((v + half) / CELL)), hi = v => Math.min(CELLS - 1, Math.floor((v + half) / CELL)), view = rect || [x0, z0, x1, z1];
      if (!m) { add(Math.max(x0, view[0]), Math.max(z0, view[1]), Math.min(x1, view[2]), Math.min(z1, view[3])); continue; }
      if (m.rim) { // the map ends 192 metres out: what moves along its rim moves beyond it too
        const l = Math.max(x0, view[0]), t = Math.max(z0, view[1]), r = Math.min(x1, view[2]), b = Math.min(z1, view[3]); add(l, t, r, Math.min(b, -half)); add(l, Math.max(t, half), r, b); add(l, Math.max(t, -half), Math.min(r, -half), Math.min(b, half)); add(Math.max(l, half), Math.max(t, -half), r, Math.min(b, half));
      }
      for (let c = lo(Math.max(z0, view[1])); c <= hi(Math.min(z1, view[3])); c++) for (let a = lo(Math.max(x0, view[0])), end = hi(Math.min(x1, view[2])); a <= end; a++) if (m[c * CELLS + a]) { const from = a; while (a <= end && m[c * CELLS + a]) a++; add(from * CELL - half, c * CELL - half, a * CELL - half, (c + 1) * CELL - half); }
    }
    if (n > 1200) { a.set([-F, -F, F, F], 0); n = 1; } // too many small ones: all of the ground, live
    this.rects.needsUpdate = true; this.over.geometry.instanceCount = n; this.over.visible = n > 0; this.laid = n;
  }
}

// Phones: the same surfaces with less work. Only what shines works out what it reflects, and each point looks up its noise once,
// at the place its own kind of surface asks for.
const NOISES = [ // kind, where it looks (first noise, second noise)
  ['5.', 'vO.xz * 3.1 + vO.y * 2.3 + vSeed * 40.', 'vO.xy * 7. + vO.z * 5.'], ['9.', 'vO.xz * 4. + vec2(uTime * .5, -uTime * .3) + vO.y'], ['11.', 'vO.xy * 2.'], ['12.', 'vO.xy * 1.1 + vO.z + vSeed * 20.'],
  ['13.', 'q.xz * 1.1 + q.y * .9 + vSeed * 30.', 'q.xy * 3.7 + q.z * 2.9'], ['15.', 'vec2(vK.z * 7., vK.w * 1.3)'], ['16.', 'vO.xz * .9 + vec2(uTime * .10, vO.y)'], ['18.', 'vO.xz * 2.4 + vO.y * 1.7'], ['19. || kd == 20.', 'q.xz * 2.1 + q.y * 1.3 + vSeed * 40.'],
];
// Three programs instead of one, so that a plain thing does not carry the windows and the noise of all the others along:
// 0 has neither, 1 has noise, 2 has everything.
const NOISY = [5, 9, 11, 12, 13, 15, 16, 18, 19, 20], PANES = [1, 2, 3]; // as in makes.js
function quickKinds(glsl, { level = 2, wet = true, caustic = true, tops = true } = {}) {
  const need = (from, to) => { if (!glsl.includes(from)) throw new Error('quick surface: ' + from); glsl = glsl.replace(from, to); };
  const pick = 'vec3 q0 = vO * (kd == 20. ? 2. : vK.z); vec2 c1 = vec2(0.), c2 = vec2(0.); float n1 = 0., n2_ = 0.; ' + NOISES.map(([k, a, b]) => `if (kd == ${k}) { c1 = ${a.replace(/\bq\b/g, 'q0')}; ${b ? `c2 = ${b.replace(/\bq\b/g, 'q0')};` : ''} }`).join(' ')
    + ` ${once('kd > 4.5 && kd != 6. && kd != 7. && kd != 8. && kd != 14.')} n1 = vn(c1); ${once('uFine > 0. && (kd == 5. || kd == 13.)')} n2_ = vn(c2);`;
  for (const [, a, b] of NOISES) { need(`vn(${a})`, 'n1'); if (b) need(`vn(${b})`, 'n2_'); }
  need('if (kd == 1. || kd == 2. || kd == 3.) {', `${pick}\n ${once('pane_')} {`);
  need('} else if (kd == 4.) totalEmissiveRadiance', '} if (pane_) {} else if (kd == 4.) totalEmissiveRadiance');
  if (!wet) glsl = glsl.replace(/uWet > 0\./g, 'false').replace(/base = mix\(base, skyRef, uWet \* .*\n/, '\n'); if (!caustic) need('uCaustic > 0.', 'false'); if (!tops) need('uTopA > 0.', 'false');
  glsl = glsl.replace(/vec3 skyRef = (.*);(?=\n)/, `vec3 skyRef = vec3(0.); ${once('pane_ || kd == 6. || kd == 12. || kd == 14.' + (wet ? ' || uWet > 0.' : ''))} skyRef = $1;`).replace('float fres = pow(', 'bool pane_ = kd == 1. || kd == 2. || kd == 3.; float fres = pow(');
  for (const k of [...(level < 2 ? PANES : []), ...(level < 1 ? NOISY : [])]) glsl = glsl.replace(new RegExp(`kd == ${k}\\.(?!\\d)`, 'g'), 'false');
  return level ? glsl : glsl.replace('kd > 4.5 && kd != 6.', 'false && kd != 6.');
}
export function quicken(mat, objects = null) {
  const own = mat.onBeforeCompile, old = mat.customProgramCacheKey;
  mat.onBeforeCompile = sh => { own(sh); let f = sh.fragmentShader; if (objects) f = quickKinds(f, objects); sh.fragmentShader = quickShadow(quickNoise(f)); };
  mat.customProgramCacheKey = () => old() + '-quick' + (objects ? JSON.stringify(objects) : '');
  return mat;
}
