// Downtown's surfaces: painted walls and windows, ground drawn from the street plan, the sea, and the black hole.
import * as THREE from '../three.module.min.js';
import { ACCENTS } from './town-models.js';

export const U = {
  uHole: { value: new THREE.Vector3(0, 0, 0.5) }, uTime: { value: 0 }, uSwirl: { value: 1 }, uCut: { value: 0 },
  uLit: { value: 0 }, uWet: { value: 0 }, uSkyA: { value: new THREE.Color(0xbfe6ff) }, uSkyB: { value: new THREE.Color(0xffe6c0) }, uFine: { value: 1 },
  uAcc: { value: ACCENTS.map(c => new THREE.Color(c)) },
  // The hole's own light: rim, middle and far colours.
  uHot: { value: new THREE.Vector3(1, .50, .16) }, uMid: { value: new THREE.Vector3(.72, .14, .42) }, uFar: { value: new THREE.Vector3(.20, .06, .42) }, uTint: { value: new THREE.Vector3(.22, .12, .34) },
  // How far the place has changed (0 to 6, following the hole's size), and what that dresses: tops, leaves, heat, underwater light.
  uStage: { value: 0 }, uTopC: { value: new THREE.Color(0xffffff) }, uTopA: { value: 0 }, uLeafA: { value: new THREE.Color(0xd98a3a) }, uLeafB: { value: new THREE.Color(0xc9503a) }, uLeafK: { value: 0 }, uHeat: { value: 0 }, uCaustic: { value: 0 },
};
const NOISE = `
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float caustic(vec2 p, float t){ float a = vn(p * .42 + vec2(t * .21, t * .13)), b = vn(p * .47 - vec2(t * .17, t * .19) + 9.); return smoothstep(.80, 1., 1. - abs(a - b) * 1.9); }
float rect2(vec2 f, vec2 lo, vec2 hi, vec2 aa){ vec2 a = smoothstep(lo-aa, lo+aa, f) * (1. - smoothstep(hi-aa, hi+aa, f)); return a.x*a.y; }
`;

// Swallowing in the vertex shader: whatever is falling bends towards the middle, stretches and narrows with the well.
const BEND = `
  if (aVar > .5 && abs(floor(aDyn.w * 3.999) + 1. - aVar) > .5) transformed *= 0.;
  if (aVar < -.5 && abs(floor(aDyn.w * 3.999) + 1. + aVar) < .5) transformed *= 0.;
  if (aK.y > 9.5 && aK.y < 10.5 && aDyn.z > 0.) {
    float an = sin(aDyn.y) * aDyn.z * aK.w, cy = transformed.y - aK.z, cz = transformed.z;
    transformed.y = aK.z + cy * cos(an) - cz * sin(an); transformed.z = cy * sin(an) + cz * cos(an);
  }
  if (aK.y > 19.5 && aDyn.z > 0.) { float an = sin(aDyn.y * .7) * min(.5, aDyn.z) * .8, cz = transformed.z - aK.z; transformed.x += -cz * sin(an); }
  #ifdef USE_INSTANCING
  if (aK.y > 17.5 && aK.y < 18.5) { // petals open as the hole comes near
    float op = 1. - smoothstep(uHole.z + 3., uHole.z * 1.8 + 16., distance(instanceMatrix[3].xz, uHole.xy)), an = -op * 1.05, ca = cos(aK.w), sa = sin(aK.w);
    float rr = transformed.x * ca + transformed.z * sa, tt = -transformed.x * sa + transformed.z * ca, yy = transformed.y - aK.z, r2 = rr * cos(an) - yy * sin(an);
    transformed.y = aK.z + rr * sin(an) + yy * cos(an); transformed.x = r2 * ca - tt * sa; transformed.z = r2 * sa + tt * ca;
  }
  #endif`;
const PROJECT = `
  vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  wp = modelMatrix * wp;
  float fall = aDyn.x;
  if (fall > 0.) {
    vec2 rel = wp.xz - uHole.xy; float d = length(rel);
    wp.y -= fall * fall * uHole.z * 1.3 * (1. - smoothstep(0., uHole.z * 1.25, d));
    float dep = max(0., -wp.y) / uHole.z;
    if (wp.y < 0.) rel *= min(d, uHole.z * mix(.96, .16, smoothstep(0., 2., dep))) / max(d, 1e-4);
    float sw = fall * min(dep, 2.) * .9, cs = cos(sw), sn = sin(sw);
    wp.xz = uHole.xy + mat2(cs, sn, -sn, cs) * rel;
  }
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;`;

export function townObjectMaterial() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `attribute vec4 aK; attribute float aVar; attribute vec4 aDyn; uniform vec3 uHole; uniform vec3 uAcc[6];
      varying vec4 vK; varying float vSeed; varying float vFall; varying vec3 vW; varying vec3 vO;\n` + sh.vertexShader
      .replace('#include <color_vertex>', `vColor = color;
        #ifdef USE_INSTANCING_COLOR
          if (aK.x > 1.5) vColor *= uAcc[int(fract(aDyn.w * 7.31) * 5.999)]; else vColor *= mix(vec3(1.), instanceColor, aK.x);
        #endif
        vK = aK; vSeed = aDyn.w; vFall = aDyn.x; vO = position;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + BEND)
      .replace('#include <project_vertex>', PROJECT + '\nvW = wp.xyz;')
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = wp;');
    sh.fragmentShader = `uniform vec3 uHole; uniform float uTime, uCut, uLit, uWet, uFine, uTopA, uLeafK, uHeat, uCaustic; uniform vec3 uSkyA, uSkyB, uTopC, uLeafA, uLeafB, uHot, uFar;
      varying vec4 vK; varying float vSeed; varying float vFall; varying vec3 vW; varying vec3 vO;\n` + NOISE + sh.fragmentShader
      .replace('void main() {', `void main() {
        if (uCut > 0.) { float k = (distance(vW, cameraPosition) / uCut - .55) / .45;
          if (k < 1.) { vec2 c = mod(floor(gl_FragCoord.xy), 2.); if (k < 0. || (c.x * 2. + c.y + .5) / 4. > k) discard; } }`)
      .replace('#include <emissivemap_fragment>', `
        vec3 base = diffuseColor.rgb; float kd = floor(vK.y + .5);
        vec3 V = normalize(vViewPosition), Nw = inverseTransformDirection(normal, viewMatrix), Vw = inverseTransformDirection(V, viewMatrix);
        float fres = pow(1. - clamp(dot(normal, V), 0., 1.), 3.);
        vec3 skyRef = mix(uSkyB, uSkyA, smoothstep(-.35, .75, reflect(-Vw, Nw).y + .22 * vn(vW.xz * .16 + vW.y * .13)));
        vec3 warm = vec3(1., .62, .22);
        // Contact shade: everything is a little darker where it meets the ground.
        float ao = mix(.62, 1., smoothstep(0., 1., clamp(vO.y / .55, 0., 1.))) * mix(.86, 1., smoothstep(0., 5., vO.y));
        if (kd == 1. || kd == 2. || kd == 3.) {
          vec2 uv = vK.zw, c = floor(uv), f = uv - c, aa = max(fwidth(uv) * .75, vec2(1e-3));
          float fade = 1. - smoothstep(.22, .6, max(aa.x, aa.y)), r1 = h21(c + floor(vSeed * 97.)), r2 = h21(c.yx * 1.7 + floor(vSeed * 53.));
          float on = step(1. - uLit * .72, r1);
          if (kd == 1.) {
            float fr = rect2(f, vec2(.21, .17), vec2(.79, .87), aa), gl = rect2(f, vec2(.27, .23), vec2(.73, .81), aa), sill = rect2(f, vec2(.15, .1), vec2(.85, .17), aa);
            float bar = max(1. - smoothstep(.012, .012 + aa.x, abs(f.x - .5)), 1. - smoothstep(.012, .012 + aa.y, abs(f.y - .56)));
            float shut = step(.55, fract(vSeed * 5.7)) * (rect2(f, vec2(.05, .19), vec2(.19, .85), aa) + rect2(f, vec2(.81, .19), vec2(.95, .85), aa));
            vec3 trim = mix(base, vec3(1., .95, .84), .75);
            vec3 pane = mix(vec3(.10, .15, .25), skyRef, .30 + .45 * fres) * mix(.55, 1., smoothstep(.82, .55, f.y));
            pane = mix(pane, vec3(.93, .84, .68), .55 * step(.62, r2) * step(.5, f.y + .25 * r1));
            base *= mix(1., .80, rect2(f, vec2(.21, .02), vec2(.83, .11), aa) * fade);
            base = mix(base, base * vec3(.42, .55, .62), clamp(shut, 0., 1.) * fade);
            vec3 win = mix(trim, pane, gl * (1. - bar * .85));
            base = mix(mix(base, pane, .26), mix(base, win, max(fr, sill)), fade);
            totalEmissiveRadiance += warm * on * (gl * (1. - bar) * fade + .24 * (1. - fade)) * (1. + .6 * r2);
          } else if (kd == 2.) {
            float gl = rect2(f, vec2(.05, .16), vec2(.95, .97), aa);
            vec3 pane = mix(base * (.42 + .28 * r2), skyRef, .34 + .5 * fres);
            base = mix(mix(base * .8, pane, .7), mix(mix(base, vec3(1., .96, .88), .45), pane, gl), fade);
            totalEmissiveRadiance += warm * on * (gl * fade + .5 * (1. - fade)) * .7;
          } else {
            float gl = rect2(f, vec2(.07, .1), vec2(.93, .92), aa);
            float goods = step(f.y, .16 + .42 * h21(floor(vec2(uv.x * 5., 3.)) + floor(vSeed * 31.)));
            vec3 room = mix(vec3(.96, .74, .44), vec3(.36, .20, .20), smoothstep(.15, .95, f.y)); room = mix(room, vec3(.27, .20, .33), goods * .8);
            vec3 pane = mix(room, skyRef, .16 + .5 * fres);
            base = mix(mix(vec3(.16, .17, .28), pane, .8), mix(vec3(.16, .17, .28), pane, gl), fade);
            totalEmissiveRadiance += room * gl * (.12 + .85 * uLit);
          }
        } else if (kd == 4.) totalEmissiveRadiance += base * (.22 + 1.5 * uLit);
        else if (kd == 5.) {
          float n = vn(vO.xz * 3.1 + vO.y * 2.3 + vSeed * 40.), n2 = vn(vO.xy * 7. + vO.z * 5.);
          base *= .80 + .26 * n + .16 * n2 * uFine; base += base * vec3(.30, .26, .02) * smoothstep(.1, .9, Nw.y); base *= mix(.72, 1.08, smoothstep(-.8, .7, Nw.y));
        } else if (kd == 6.) base = mix(base, skyRef, .35 + .55 * fres);
        else if (kd == 7.) {
          vec2 uv = vK.zw; float row = floor(uv.y * 1.4), fy = fract(uv.y * 1.4), fx = fract(uv.x + .5 * mod(row, 2.)); vec2 aa = fwidth(vec2(uv.x, uv.y * 1.4)); float fade = 1. - smoothstep(.3, .8, max(aa.x, aa.y));
          base *= 1. - fade * (.24 * (1. - smoothstep(.0, .22, fy)) + .10 * (1. - smoothstep(.0, .09, fx))) + fade * .12 * (h21(vec2(floor(uv.x + .5 * mod(row, 2.)), row)) - .5);
        } else if (kd == 8.) { float a = fwidth(vK.w), y = fract(vK.w); base *= 1. - .22 * (1. - smoothstep(.5, 1., a)) * (1. - smoothstep(.06, .06 + a, min(y, 1. - y))); }
        else if (kd == 9.) { float n = vn(vO.xz * 4. + vec2(uTime * .5, -uTime * .3) + vO.y); base = mix(base, vec3(.92, 1., .97), smoothstep(.55, .85, n) * .6) + .1 * fres; }
        else if (kd == 11.) { base = mix(base, vec3(1., .86, .5), .4 * fres + .5 * smoothstep(.6, .95, Nw.y * .6 + .5 * vn(vO.xy * 2.))); totalEmissiveRadiance += base * .16; }
        else if (kd == 12.) { float g = vn(vO.xy * 1.1 + vO.z + vSeed * 20.); base = mix(base * (.62 + .5 * g), skyRef, .16 + .5 * fres); totalEmissiveRadiance += vColor * (.10 + .75 * uLit) * (.35 + .65 * g); }
        else if (kd == 13.) { vec3 q = vO * vK.z; float n = vn(q.xz * 1.1 + q.y * .9 + vSeed * 30.), n2 = vn(q.xy * 3.7 + q.z * 2.9); base *= .70 + .42 * n + .22 * n2 * uFine; base *= 1. - .10 * smoothstep(.35, .5, abs(fract(q.y * .55 + n * .5) - .5)); }
        else if (kd == 14.) { vec2 g = vK.zw; g.x += .5 * mod(floor(g.y), 2.); vec2 c = floor(g), f = fract(g), a = fwidth(g); float fd = 1. - smoothstep(.25, .7, max(a.x, a.y)); float j = max(1. - smoothstep(.02, .02 + a.x, min(f.x, 1. - f.x)), 1. - smoothstep(.02, .02 + a.y, min(f.y, 1. - f.y))); base *= 1. + fd * (.12 * (h21(c + floor(vSeed * 50.)) - .5) - .24 * j); base = mix(base, skyRef, .10 + .35 * fres); }
        else if (kd == 15.) { float a = fwidth(vK.z); base *= .84 + .34 * mix(.5, vn(vec2(vK.z * 7., vK.w * 1.3)), 1. - smoothstep(.1, .5, a)); }
        else if (kd == 16.) { float n = vn(vO.xz * .9 + vec2(uTime * .10, vO.y)); base = mix(base * .35, vColor, uHeat); totalEmissiveRadiance += vColor * uHeat * (.45 + .8 * n); }
        else if (kd == 17.) totalEmissiveRadiance += base * uSkyB * .14;
        else if (kd == 18.) { base *= .85 + .3 * vn(vO.xz * 2.4 + vO.y * 1.7); totalEmissiveRadiance += vColor * (.05 + .30 * uLit); }
        else if (kd == 19. || kd == 20.) { vec3 q = vO * (kd == 19. ? vK.z : 2.); float n = vn(q.xz * 2.1 + q.y * 1.3 + vSeed * 40.); base *= 1. - .30 * smoothstep(.55, .62, n) * smoothstep(-.1, .5, Nw.y); base = mix(base, base * .4 + vec3(.52, .46, .34), .75 * smoothstep(-.05, -.75, Nw.y)); }
        if (kd == 5. && uLeafK > 0.) { vec3 lc = mix(uLeafA, uLeafB, smoothstep(.46, .54, fract(vSeed * 9.7))); base = mix(base, lc * (dot(base, vec3(.45)) + .55), uLeafK); }
        if (uTopA > 0. && kd != 4. && kd != 16. && kd != 9.) base = mix(base, uTopC, uTopA * smoothstep(.42, .80, Nw.y + .5 * (vn(vW.xz * 1.9 + vW.y) - .5)));
        base *= ao;
        if (uCaustic > 0.) base *= 1. + uCaustic * (caustic(vW.xz + vW.y * .35, uTime) - .22) * smoothstep(-.2, .7, Nw.y);
        base = mix(base, skyRef, uWet * .16 * smoothstep(.5, 1., Nw.y));
        totalEmissiveRadiance += base * uSkyA * fres * .16;
        // Going under: the light fades to violet, with a warm edge just below the rim.
        if (vW.y < 0.) { float dp = -vW.y / uHole.z; base *= exp(-dp * 1.5); totalEmissiveRadiance *= exp(-dp * 1.6); totalEmissiveRadiance += uHot * vec3(1., .84, .75) * .30 * exp(-dp * 5.) + uFar * vec3(1.1, 1.17, .833) * .35 * exp(-dp * 1.1); }
        diffuseColor.rgb = base;`);
  };
  mat.customProgramCacheKey = () => 'town-object';
  return mat;
}
// The same shapes for the shadow pass, so hidden variants and falling things cast the right shadow.
export function townDepthMaterial() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec4 aK; attribute float aVar; attribute vec4 aDyn; uniform vec3 uHole;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + BEND).replace('#include <project_vertex>', PROJECT);
  };
  mat.customProgramCacheKey = () => 'town-depth';
  return mat;
}

// ---------------------------------------------------------------- ground
// Streets, kerbs, paving, lawns and ponds come from the street plan, so the ground is sharp at every zoom.
export const GROUND_KIND = { plaza: 0, downtown: 1, commercial: 2, park: 3, residential: 4, oldquarter: 5, works: 6, market: 7, gardens: 8 };
export function townGroundMaterial(map) {
  const n = map.centres.length, kinds = new Float32Array(25), turn = new Float32Array(25);
  map.blocks.forEach((b, i) => { kinds[i] = GROUND_KIND[b.kind]; turn[i] = b.turn || 0; });
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uKind: { value: kinds }, uTurn: { value: turn }, uPlan: { value: new THREE.Vector4(map.half, map.pitch, n, map.edge) } });
    sh.vertexShader = 'varying vec3 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position;');
    sh.fragmentShader = `uniform vec3 uHole, uSkyA, uSkyB; uniform vec4 uPlan; uniform float uKind[25]; uniform float uTurn[25]; uniform float uWet, uLit, uFine, uTime; varying vec3 vG;\n` + NOISE + `
      float line(float x, float w, float a){ return 1. - smoothstep(w, w + a, abs(x)); }
      vec3 paveGrid(vec2 q, float s, vec3 a, vec3 b, float fw){ vec2 g = q / s, c = floor(g), f = fract(g); float w = fw / s, fd = 1. - smoothstep(.25, .7, w); float j = max(line(min(f.x, 1. - f.x), .012, w), line(min(f.y, 1. - f.y), .012, w)); vec3 col = mix(a, b, h21(c)); return mix(mix(a, b, .5), col * (1. - .17 * j), fd); }
      vec3 bricks(vec2 q, vec2 s, vec3 a, vec3 b, float fw){ vec2 g = q / s; g.x += .5 * mod(floor(g.y), 2.); vec2 c = floor(g), f = fract(g); vec2 w = vec2(fw) / s; float fd = 1. - smoothstep(.25, .7, max(w.x, w.y)); float j = max(line(min(f.x, 1. - f.x), .03, w.x), line(min(f.y, 1. - f.y), .05, w.y)); return mix(mix(a, b, .5), mix(a, b, h21(c)) * (1. - .2 * j), fd); }
      vec3 lawn(vec2 q, float fw, vec3 a, vec3 b){ float s = smoothstep(-.1, .1, sin(q.x * 1.05)); vec3 c = mix(a, b, .35 * s + .5 * vn(q * .35)); return c * (1. + uFine * (1. - smoothstep(.02, .12, fw)) * .22 * (vn(q * vec2(9., 5.)) - .5)); }
      vec4 ground(vec2 p, float fw){
        float half_ = uPlan.x, P = uPlan.y, N = uPlan.z, edge = uPlan.w, road = 10., wet = .25;
        vec2 far = abs(p) - edge; float out_ = max(far.x, far.y);
        if (out_ > 0.) { // the quay wall and its walk
          float u = abs(p.x) > abs(p.y) ? p.y : p.x;
          vec3 c = paveGrid(vec2(u, out_), 1.5, vec3(.80, .68, .54), vec3(.87, .76, .61), fw);
          c *= 1. - .35 * line(out_ - 2.9, .12, fw); c = mix(c, vec3(.96, .88, .72), smoothstep(3.0, 3.0 + fw, out_)); 
          return vec4(c * (1. - .25 * line(out_, .1, fw)), .5);
        }
        vec2 g = (p + half_) / P, id = floor(g + .5), rl = (g - id) * P; // offset to the nearest street line each way
        vec2 ar = abs(rl) - road * .5; float onRoad = min(ar.x, ar.y);
        float grain = (vn(p * 3.) - .5) * .05 + uFine * (h21(floor(p * 26.)) - .5) * .045 * (1. - smoothstep(.02, .08, fw));
        if (onRoad < 0.) {
          bool ax = ar.y < 0., az = ar.x < 0.; vec3 tar = vec3(.435, .405, .465) + grain; tar += .022 * (vn(p * .22) - .5);
          vec3 paint = vec3(.96, .90, .76);
          if (ax != az) {
            float along = ax ? rl.x : rl.y, across = ax ? rl.y : rl.x, w = ax ? p.x : p.y, toX = abs(along) - road * .5;
            float worn = .72 + .28 * vn(p * 5.);
            if (toX > 3.4) { float dash = step(.5, fract(w / 4.)); tar = mix(tar, paint, dash * line(across, .11, fw) * .85 * worn); }
            float stripe = fract((across + .6) / 1.2); if (toX > .75 && toX < 2.55 && abs(across) < 4.4) tar = mix(tar, paint, smoothstep(0., fw / 1.2, stripe - .0) * (1. - smoothstep(.5, .5 + fw / 1.2, stripe)) * .92 * worn);
            tar = mix(tar, paint, line(toX - 3.1, .11, fw) * step(0., across * (ax ? 1. : -1.) * -sign(along)) * .8 * worn);
            tar *= 1. - .10 * exp(-pow((abs(across) - 2.5) / .55, 2.)); // wheel tracks
            vec2 mh = vec2(fract(w / 23.) * 23. - 11., across - 1.1); float md = length(mh); tar *= 1. - .35 * line(md - .42, .04, fw) - .16 * (1. - smoothstep(.40, .42, md));
          }
          float gut = smoothstep(-.55, 0., onRoad); tar *= 1. - .30 * gut;
          return vec4(tar, 1.);
        }
        vec2 b = floor(g), q = p + half_ - (b + .5) * P; int ix = int(b.x * N + b.y + .5); float kind = uKind[ix];
        if (uTurn[ix] > .5) q = vec2(q.y, -q.x);
        float e = 22. - max(abs(q.x), abs(q.y)); // distance in from the kerb
        if (e < .30) return vec4(mix(vec3(.62, .55, .55), vec3(.99, .93, .80), smoothstep(.05, .05 + fw, e)), .3);
        vec3 walkA = vec3(.86, .74, .59), walkB = vec3(.91, .80, .65);
        if (kind == 6.) { walkA = vec3(.72, .67, .64); walkB = vec3(.77, .72, .67); } if (kind == 5. || kind == 7.) { walkA = vec3(.80, .62, .52); walkB = vec3(.87, .70, .57); }
        vec3 col; float wt = .4;
        if (e < 3.0) { col = paveGrid(q, 1.5, walkA, walkB, fw) + grain * .7; col *= 1. - .24 * line(e - 3., .08, fw); col *= 1. - .12 * (1. - smoothstep(.3, .9, e)); return vec4(col, wt); }
        float r = length(q), a = atan(q.y, q.x);
        if (kind == 0.) { // the square: rings and rays around the fountain
          float ring = floor(r / 1.6), sec = floor((a / 6.28318 + .5) * (8. + ring * 5.)); vec3 A = mix(vec3(.93, .80, .62), vec3(.88, .66, .50), mod(ring, 2.)); col = A * (.94 + .10 * h21(vec2(ring, sec)));
          float jr = line(fract(r / 1.6) * 1.6, .03, fw), fd = 1. - smoothstep(.3, 1., fw); col *= 1. - .18 * jr * fd;
          float star = cos(a * 8.) * 1.6 + 7.4; col = mix(col, vec3(.25, .47, .49), (1. - smoothstep(star, star + fw, r)) * .85); col = mix(col, vec3(.95, .86, .68), 1. - smoothstep(4.6, 4.6 + fw, r));
          col = mix(col, vec3(.79, .42, .34), line(r - 15.4, .28, fw));
        } else if (kind == 1.) { col = paveGrid(q, 3., vec3(.76, .72, .72), vec3(.83, .78, .75), fw); vec2 z = abs(fract(q / 12.) - .5) * 12.; col = mix(col, vec3(.35, .45, .52), line(min(z.x, z.y), .16, fw) * .6); }
        else if (kind == 2.) { vec2 z = mod(floor(q.x / 2.) + floor(q.y / 2.), 2.) < .5 ? q : q.yx; col = bricks(z, vec2(1., .5), vec3(.85, .60, .47), vec3(.93, .73, .56), fw); }
        else if (kind == 3. || kind == 8.) {
          col = lawn(q, fw, vec3(.36, .60, .42), vec3(.56, .73, .43)); wt = .1;
          float path; if (kind == 3.) path = min(abs(q.y - 5. * sin(q.x * .16)), abs(q.x - 4.5 * sin(q.y * .17 + 1.))) - 1.3; else path = min(min(abs(q.x), abs(q.y)) - 1.4, abs(r - 13.2) - 1.1);
          float pond = kind == 8. ? r - 9. : 9.;
          col *= 1. - .22 * smoothstep(.5, 0., path) ; col = mix(paveGrid(q, 1.1, vec3(.92, .80, .60), vec3(.96, .86, .67), fw), col, smoothstep(0., fw + .06, path));
          if (kind == 8.) { col = mix(vec3(.93, .84, .69), col, smoothstep(.55, .55 + fw, pond)); if (pond < 0.) { float n = vn(q * 1.1 + vec2(uTime * .12, uTime * .07)); col = mix(vec3(.10, .40, .44), vec3(.24, .62, .60), smoothstep(-6., 0., pond) * .7 + .3 * n); col = mix(col, vec3(.90, .98, .92), smoothstep(.74, .80, n) * .35); col *= 1. - .35 * smoothstep(-.7, 0., pond); wt = 1.; } }
          col *= 1. - .16 * (1. - smoothstep(3., 3.9, e));
        } else if (kind == 4.) { col = lawn(q.yx, fw, vec3(.43, .64, .42), vec3(.62, .75, .45)); wt = .1; vec2 lot = abs(fract(q / 12.4) - .5) * 12.4; float d = min(lot.x, lot.y) - .75; col = mix(paveGrid(q, 1., vec3(.89, .77, .60), vec3(.94, .83, .66), fw), col, smoothstep(0., fw + .05, d)); }
        else if (kind == 5.) { col = bricks(q, vec2(.62, .44), vec3(.66, .54, .54), vec3(.80, .67, .61), fw); col = mix(col, bricks(q.yx, vec2(.9, .45), vec3(.80, .50, .41), vec3(.88, .60, .46), fw), line(max(abs(q.x), abs(q.y)) - 8.4, .55, fw)); }
        else if (kind == 6.) { col = paveGrid(q, 4.6, vec3(.60, .57, .59), vec3(.67, .63, .62), fw) + grain; col *= 1. - .16 * smoothstep(.55, .8, vn(q * .3 + 7.)); float hz = max(abs(q.x), abs(q.y)); col = mix(col, vec3(.93, .69, .27), line(hz - 17.6, .22, fw) * step(.5, fract((q.x + q.y) * .45))); }
        else { col = bricks(q, vec2(.8, .8), vec3(.84, .69, .52), vec3(.93, .79, .60), fw); vec2 z = abs(fract(q / 7.) - .5) * 7.; col = mix(col, vec3(.72, .38, .33), line(min(z.x, z.y), .2, fw) * .75); }
        return vec4(col + grain * .5, wt);
      }\n` + sh.fragmentShader
      .replace('void main() {', `void main() {
        vec2 rel = vG.xz - uHole.xy; float hd = length(rel), hx = hd / uHole.z; if (hx < .995) discard;`)
      .replace('#include <emissivemap_fragment>', `
        // The ground bends round the hole: near the rim you see street from farther out, turned and squeezed.
        float pull = exp(-(hx - 1.) * 3.2), tw = pull * .75, ct = cos(tw), st = sin(tw); vec2 gp = uHole.xy + mat2(ct, st, -st, ct) * rel * (1. + .55 * pull);
        float fw = max(length(vec2(dFdx(vG.x), dFdy(vG.z))), length(vec2(dFdy(vG.x), dFdx(vG.z)))) * (1. + pull * 2.) * .8;
        vec4 gr = ground(gp, fw); vec3 gc = pow(max(gr.rgb, 0.), vec3(2.2));
        gc *= .93 + .14 * vn(vG.xz * .045);
        gc = mix(gc, gc * vec3(.22, .12, .34), min(1., pull * 1.1));
        vec3 Vw = normalize(cameraPosition - vG);
        if (uWet > 0.) { float pud = smoothstep(.42, .62, vn(vG.xz * .28) * .7 + .3 * vn(vG.xz * 1.1)) * gr.a; gc *= 1. - uWet * (.22 + .18 * gr.a); float f = pow(1. - Vw.y, 2.2); gc = mix(gc, mix(uSkyB, uSkyA, .5), uWet * clamp(f * 1.1 + .10, 0., .7) * (.25 * gr.a + .75 * pud)); }
        diffuseColor.rgb = gc;`);
  };
  mat.customProgramCacheKey = () => 'town-ground';
  return mat;
}

export function townSeaMaterial(edge) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uEdge: { value: edge + 9 } });
    sh.vertexShader = 'varying vec3 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position;');
    sh.fragmentShader = 'uniform vec3 uHole, uSkyA, uSkyB; uniform float uEdge, uTime; varying vec3 vG;\n' + NOISE + sh.fragmentShader
      .replace('void main() {', 'void main() {\n if (distance(vG.xz, uHole.xy) < uHole.z) discard;')
      .replace('#include <emissivemap_fragment>', `
        float d = max(abs(vG.x), abs(vG.z)) - uEdge, u = abs(vG.x) > abs(vG.z) ? vG.z : vG.x;
        float n = vn(vG.xz * .11 + vec2(uTime * .06, 0.)) * .6 + vn(vG.xz * .33 - vec2(0., uTime * .09)) * .4;
        vec3 c = mix(vec3(.10, .40, .43), vec3(.03, .15, .24), smoothstep(0., 60., d)); c = mix(c, c * 1.5, smoothstep(.5, .72, n) * .5);
        float foam = 1. - smoothstep(.0, .5, abs(d - 1.2 - 1.1 * n)); foam = max(foam, (1. - smoothstep(.0, .22, abs(d - 4.2 - 2.4 * n))) * .5);
        c = mix(c, vec3(.80, .92, .86), foam * .7); c *= 1. - .45 * (1. - smoothstep(0., 1.4, d));
        vec3 Vw = normalize(cameraPosition - vG); diffuseColor.rgb = mix(c, mix(uSkyB, uSkyA, .6), .5 * pow(1. - Vw.y, 2.5));`);
  };
  mat.customProgramCacheKey = () => 'town-sea';
  return mat;
}

// The ground of every other world: its look file writes 'vec4 ground(vec2 p, float fw)' (colour, wetness; above 1.5 is water)
// and may set gN, the slope of the ground, and gE, light it gives off. One sheet runs out to the horizon.
export function placeGroundMaterial(key, glsl, uniforms) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, uniforms);
    sh.vertexShader = 'varying vec3 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position;');
    sh.fragmentShader = `uniform vec3 uHole, uSkyA, uSkyB, uTint; uniform float uWet, uLit, uFine, uTime, uStage, uCaustic, uTopA, uHeat, uLeafK; uniform vec3 uTopC, uLeafA; varying vec3 vG; vec3 gN = vec3(0., 1., 0.), gE = vec3(0.);\n` + NOISE + `
      float line(float x, float w, float a){ return 1. - smoothstep(w, w + a, abs(x)); }
      float fbm(vec2 p){ return .55 * vn(p) + .29 * vn(p * 2.13 + 7.) + .16 * vn(p * 4.7 + 3.); }
      float grit(vec2 p, float fw){ return uFine * (h21(floor(p * 24.)) - .5) * (1. - smoothstep(.02, .09, fw)); }
      vec3 planks(vec2 q, float w, float len, vec3 a, vec3 b, float fw){ float r = floor(q.x / w); vec2 g = vec2(q.x / w, q.y / len + h21(vec2(r, 3.)) * 5.), c = floor(g), f = fract(g); vec2 aa = vec2(fw / w, fw / len); float fd = 1. - smoothstep(.25, .8, aa.x); float j = max(line(min(f.x, 1. - f.x), .035, aa.x), line(min(f.y, 1. - f.y), .012, aa.y)); return mix(mix(a, b, .5), mix(a, b, h21(c)) * (.94 + .12 * vn(vec2(q.x * 9., q.y * 1.2))) * (1. - .42 * j), fd); }
      vec3 cobble(vec2 q, float s, vec3 a, vec3 b, float fw){ vec2 g = q / s; g.x += .5 * mod(floor(g.y), 2.); vec2 c = floor(g), f = fract(g) - .5; float w = fw / s, fd = 1. - smoothstep(.25, .7, w), d = max(abs(f.x), abs(f.y)) * .7 + length(f) * .4; return mix(mix(a, b, .45), mix(a, b, h21(c)) * (1. - .30 * smoothstep(.40, .52, d)), fd); }
      vec3 sea(vec2 p, float depth, vec3 shallow, vec3 deep, float fw){ float t = uTime; float n = fbm(p * .10 + vec2(t * .035, t * .022)), m = vn(p * .42 - vec2(t * .10, t * .07)); vec3 c = mix(shallow, deep, clamp(depth, 0., 1.)); c *= .90 + .24 * n; c = mix(c, c * 1.28 + .03, smoothstep(.62, .82, m) * .45 * (1. - smoothstep(.3, 1.2, fw)));
        float e = .35; gN = normalize(vec3((vn((p + vec2(e, 0.)) * .8 + t * .15) - vn((p - vec2(e, 0.)) * .8 + t * .15)) * .35, 1., (vn((p + vec2(0., e)) * .8 + t * .15) - vn((p - vec2(0., e)) * .8 + t * .15)) * .35)); return c; }
      ` + glsl + '\n' + sh.fragmentShader
      .replace('void main() {', `void main() {
        vec2 rel = vG.xz - uHole.xy; float hd = length(rel), hx = hd / uHole.z; if (hx < .995) discard;`)
      .replace('#include <emissivemap_fragment>', `
        float pull = exp(-(hx - 1.) * 3.2), tw = pull * .75, ct = cos(tw), st = sin(tw); vec2 gp = uHole.xy + mat2(ct, st, -st, ct) * rel * (1. + .55 * pull);
        float fw = max(length(vec2(dFdx(vG.x), dFdy(vG.z))), length(vec2(dFdy(vG.x), dFdx(vG.z)))) * (1. + pull * 2.) * .8;
        vec4 gr = ground(gp, fw); vec3 gc = pow(max(gr.rgb, 0.), vec3(2.2)); vec3 Vw = normalize(cameraPosition - vG);
        gc *= .93 + .14 * vn(vG.xz * .045);
        if (uCaustic > 0.) gc *= 1. + uCaustic * (caustic(gp, uTime) - .22) * (1. - smoothstep(.25, 1.1, fw));
        gc = mix(gc, gc * uTint, min(1., pull * 1.1)); gE *= 1. - min(1., pull);
        float gl = pow(1. - Vw.y, 2.2);
        if (gr.a > 1.5) gc = mix(gc, mix(uSkyB, uSkyA, .55), clamp(.10 + gl * .9, 0., .6) * .75);
        else if (uWet > 0.) { float pud = smoothstep(.42, .62, vn(vG.xz * .28) * .7 + .3 * vn(vG.xz * 1.1)) * gr.a; gc *= 1. - uWet * (.22 + .18 * gr.a); gc = mix(gc, mix(uSkyB, uSkyA, .5), uWet * clamp(gl * 1.1 + .10, 0., .7) * (.25 * gr.a + .75 * pud)); }
        normal = normalize((viewMatrix * vec4(normalize(gN), 0.)).xyz); totalEmissiveRadiance += gE;
        diffuseColor.rgb = gc;`);
  };
  mat.customProgramCacheKey = () => 'place-' + key;
  return mat;
}

// ---------------------------------------------------------------- the black hole
const POLAR = `${NOISE}
  float swirl(float a, float r, float k, float t){ // seamless noise round the circle
    vec2 d = vec2(cos(a), sin(a)); return .6 * vn(d * k + vec2(r * 3. - t, r * 2.)) + .4 * vn(d * k * 2.3 + vec2(-r * 5., r * 6. - t * 1.4)); }`;
export function townHole() {
  const group = new THREE.Group();
  const pts = [[1, 0], [0.985, -0.12], [0.93, -0.4], [0.82, -0.8], [0.66, -1.25], [0.47, -1.7], [0.28, -2.1], [0.1, -2.4], [0, -2.45]].map(([x, y]) => new THREE.Vector2(x, y));
  const well = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uSwirl; uniform vec3 uHot, uMid, uFar; varying vec3 vP; ${POLAR}
      void main(){
        float d = -vP.y / 2.45, a = atan(vP.z, vP.x), t = uTime * .55 * uSwirl;
        float tw = a + d * 3.4 + t * .8; float s = swirl(tw, d * 1.3, 2.6, t);
        float arms = pow(.5 + .5 * sin(tw * 3. + s * 4.), 2.);
        vec3 hot = mix(uHot, uMid, smoothstep(.0, .22, d)); hot = mix(hot, uFar, smoothstep(.14, .5, d));
        vec3 c = hot * (.10 + 1.0 * arms * s) * exp(-d * 4.6) * 1.7;
        c += mix(uHot, vec3(1.), vec3(0., .44, .2619)) * exp(-d * 34.) * (.55 + .5 * s);
        // Far stars, deep in the well, slowly turning.
        vec2 st = vec2((a + d * 2. + t * .25) * 9., d * 26.); vec2 ci = floor(st), f = fract(st) - .5; float h = h21(ci); c += vec3(.75, .70, 1.) * step(.93, h) * smoothstep(.16, .0, length(f)) * smoothstep(.18, .4, d) * (1. - smoothstep(.75, .95, d)) * .7;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  const disk = new THREE.Mesh(new THREE.RingGeometry(0.975, 2.5, 128, 1).rotateX(-Math.PI / 2).translate(0, 0.045, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uSwirl; uniform vec3 uHot, uMid, uFar; varying vec2 vP; ${POLAR}
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x), x = (r - 1.) / 1.5, t = uTime * .5 * uSwirl;
        float tw = a - log(max(r, .9)) * 5.5 + t * 1.3, s = swirl(tw, r, 3.2, t * .8);
        float edge = 1. - smoothstep(.62, 1., x);
        float ringW = exp(-pow((r - 1.018) / .020, 2.)), halo = exp(-max(x, 0.) * 11.);
        float streak = smoothstep(.34, .80, s) * exp(-max(x, 0.) * 4.2) * edge;
        // The side turning towards you is brighter, as light from a spinning disc is.
        float beam = .78 + .34 * cos(a + 2.3);
        vec3 col = mix(uHot, vec3(1.), vec3(0., .8, .61905)) * ringW * 1.25 + mix(uHot * vec3(1., 1.12, 1.125), uMid * vec3(1.1944, 1.42857, 1.047619), smoothstep(.0, .22, x)) * halo * .85 * beam;
        col += mix(uHot * vec3(1., .92, 1.25), uFar * vec3(1.7, 2.33333, 1.571428), smoothstep(.03, .36, x)) * streak * mix(.95, .42, smoothstep(.05, .5, x)) * beam;
        float al = clamp(exp(-max(x, 0.) * 3.1) * .90 + streak * .55, 0., .95) * edge * step(.995, r) + ringW * .6;
        gl_FragColor = vec4(col, min(al, 1.));
        #include <colorspace_fragment>
      }`,
  }));
  disk.renderOrder = 2; group.add(well, disk);
  return { group, disk };
}
