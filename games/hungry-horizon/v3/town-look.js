// Downtown's light: five skies, a shadow that follows the view, lamplight pools, rain, and detail levels for phones.
import * as THREE from '../three.module.min.js';
import { KeptGround, quicken } from './kept-ground.js';
import { U, townObjectMaterial, townDepthMaterial, townGroundMaterial, townSeaMaterial, placeGroundMaterial, townHole } from './town-shaders.js';

const HOLE = { hot: [1, 0.50, 0.16], mid: [0.72, 0.14, 0.42], far: [0.20, 0.06, 0.42], tint: [0.22, 0.12, 0.34] };

// Sun direction, sun and sky light, haze colour, and how far lamps and windows are lit.
const SKY = {
  dawn: { sun: [0.80, 0.62, 0.30], sunC: 0xffc9a0, sunI: 2.7, up: 0xb4c4ea, down: 0x94758f, hemi: 1.4, haze: 0xf0d3c6, a: 0xb9d3ea, b: 0xffd9bd, lit: 0.10, wet: 0, fog: 0.85, exp: 1.06 },
  noon: { sun: [-0.42, 1.0, 0.36], sunC: 0xfff0d2, sunI: 3.0, up: 0xb9d6f2, down: 0x94808e, hemi: 1.25, haze: 0xcfe6ea, a: 0x9fd0ea, b: 0xf6ecd6, lit: 0, wet: 0, fog: 1.1, exp: 1.0 },
  golden: { sun: [-0.86, 0.66, 0.34], sunC: 0xffcb94, sunI: 3.25, up: 0xb0bcec, down: 0x86688c, hemi: 1.4, haze: 0xf2bd96, a: 0xa9b6de, b: 0xffc890, lit: 0.16, wet: 0, fog: 1.0, exp: 1.04 },
  rain: { sun: [-0.35, 1.0, 0.30], sunC: 0xdfe6f0, sunI: 1.35, up: 0xbccad8, down: 0x8a8496, hemi: 2.25, haze: 0xb3bfca, a: 0xa9bccb, b: 0xd8dcdc, lit: 0.42, wet: 1, fog: 0.8, exp: 1.02 },
  dusk: { sun: [0.62, 0.80, -0.30], sunC: 0xa3b0ea, sunI: 1.5, up: 0x8a92cc, down: 0x6a5078, hemi: 1.9, haze: 0x56558f, a: 0x5a6cb0, b: 0xc9839a, lit: 1, wet: 0, fog: 0.95, exp: 1.12 },
};
export const DETAIL = [
  { name: 'light', shadow: 0, pr: 1.25, fine: 0, speck: 0.42 },
  { name: 'medium', shadow: 1024, pr: 1.5, fine: 1, speck: 0.5 },
  { name: 'full', shadow: 2048, pr: 2, fine: 1, speck: 0.62 },
];

export class TownLook {
  constructor(gl, scene, phone = false) {
    this.kept = phone ? new KeptGround(gl) : null;
    this.gl = gl; this.scene = scene; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.6);
    this.sun.shadow.camera.near = 1; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05; this.sun.shadow.radius = 2.2;
    this.group.add(this.sun, this.sun.target, this.hemi);
    this.mat = townObjectMaterial(); this.mats = {}; if (phone) quicken(this.mat, {}); this.depth = townDepthMaterial();
    const { group, disk } = townHole(); this.hole = group; this.disk = disk; this.group.add(group);
    this.dir = new THREE.Vector3(0, 1, 0); this.span = 0; this.level = 2;
    this.ax = new THREE.Vector3(); this.ay = new THREE.Vector3(); this.c = new THREE.Vector3();
    // Rain: thin strokes that fall round the view, low in contrast.
    const n = 420, p = new Float32Array(n * 6), s = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); p.set([x, y, z, x, y, z], i * 6); s[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(s, 1));
    this.rainU = { uTime: U.uTime, uSpan: { value: 20 }, uAt: { value: new THREE.Vector3() }, uSwirl: U.uSwirl };
    this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.rainU,
      vertexShader: 'attribute float aEnd; uniform float uTime, uSpan, uSwirl; uniform vec3 uAt; varying float vA; void main(){ vec3 q = position; q.y = fract(q.y - uTime * (.55 + .2 * q.x) * uSwirl); vec3 w = uAt + (vec3(q.x, 0., q.z) - vec3(.5, 0., .5)) * uSpan * 1.6; w.y = (q.y + aEnd * .045) * uSpan * .8; w.x += w.y * .08; vA = .20 * smoothstep(0., .15, q.y) * (1. - smoothstep(.6, .95, q.y)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(.93, .97, 1., vA); }' }));
    // Motes: pollen, dust, embers, bubbles, spores. Soft dots that drift slowly round the view.
    const mn = 240, mp = new Float32Array(mn * 3); for (let i = 0; i < mn * 3; i++) mp[i] = Math.random();
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    this.moteU = { uTime: U.uTime, uSpan: this.rainU.uSpan, uAt: this.rainU.uAt, uSwirl: U.uSwirl, uVel: { value: new THREE.Vector3() }, uSize: { value: 3 }, uCol: { value: new THREE.Color(0xffffff) }, uAlpha: { value: 0.3 } };
    this.motes = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.moteU,
      vertexShader: 'uniform float uTime, uSpan, uSwirl, uSize; uniform vec3 uAt, uVel; varying float vA; void main(){ vec3 q = position; vec3 v = uVel * (.6 + .8 * fract(position.x * 7.3)); q = fract(q + v * uTime * uSwirl + .02 * sin(uTime * .3 + position.yzx * 40.)); vec3 w = uAt + (vec3(q.x, 0., q.z) - vec3(.5, 0., .5)) * uSpan * 1.7; w.y = q.y * uSpan * .55 + .2; vec2 e = min(q.xz, 1. - q.xz); vA = smoothstep(0., .1, min(e.x, e.y)) * smoothstep(0., .12, q.y) * (1. - smoothstep(.7, 1., q.y)); gl_PointSize = uSize * (.5 + fract(position.z * 13.7)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
      fragmentShader: 'uniform vec3 uCol; uniform float uAlpha; varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uCol, uAlpha * vA * smoothstep(.5, .12, d)); }' }));
    if (this.kept) this.group.add(this.kept.over);
    this.motes.frustumCulled = false; this.motes.renderOrder = 6; this.motes.visible = false; this.group.add(this.motes);
    this.rain.frustumCulled = false; this.rain.renderOrder = 6; this.group.add(this.rain);
  }

  // Phones: the material for things made of these kinds of surface, under this sky.
  sort(level) { return { level, wet: this.sky.wet > 0, caustic: (this.sky.caustic || 0) > 0, tops: /uTopA/.test(String(this.style?.grow)) }; }
  matFor(level) { const o = this.sort(level); return this.mats[JSON.stringify(o)] ||= quicken(townObjectMaterial(), o); }
  setLevel(i) {
    this.level = i; const d = DETAIL[i]; U.uFine.value = d.fine;
    const on = d.shadow > 0; this.sun.castShadow = on;
    if (on && this.sun.shadow.mapSize.x !== d.shadow) { this.sun.shadow.mapSize.set(d.shadow, d.shadow); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
  }

  // Which stage the hole's size has brought the place to. It eases there over many seconds, so nothing jumps.
  settle(world) { this.stage = world.hole.tier; this.apply(world.map); this.kept?.settle(this.stage); }
  grow(dt, world) {
    const to = world.hole.tier, d = to - this.stage; if (!this.style || Math.abs(d) < 1e-4) return;
    this.stage += Math.sign(d) * Math.min(Math.abs(d), dt / 9); this.apply(world.map);
  }
  apply(map, stage = this.stage) { U.uStage.value = stage; if (this.style?.grow) this.style.grow(stage, U, this, map); }
  // Phones: bring the kept picture of the ground up to date for this view, before the frame is drawn.
  keep(view, world, dt) { this.kept?.update(view, this.stage, world.hole.tier, dt, 6); }

  enter(map, sky, style = null) {
    this.style = style;
    const table = style ? style.skies : SKY, k = this.sky = table[sky] || Object.values(table)[0], hole = { ...HOLE, ...(style && style.hole) };
    U.uHot.value.set(...hole.hot); U.uMid.value.set(...hole.mid); U.uFar.value.set(...hole.far); U.uTint.value.set(...hole.tint);
    U.uTopA.value = U.uLeafK.value = U.uHeat.value = 0; U.uCaustic.value = k.caustic || 0;
    const mo = k.motes; this.motes.visible = !!mo; if (mo) { this.moteU.uVel.value.set(...mo.vel); this.moteU.uSize.value = mo.size * this.gl.getPixelRatio(); this.moteU.uCol.value.set(mo.col); this.moteU.uAlpha.value = mo.alpha; }
    this.group.visible = true; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.gl.toneMappingExposure = k.exp;
    this.sun.color.setHex(k.sunC); this.sun.intensity = k.sunI; this.hemi.color.setHex(k.up); this.hemi.groundColor.setHex(k.down); this.hemi.intensity = k.hemi;
    this.dir.set(...k.sun).normalize(); this.span = 0;
    this.scene.background.setHex(k.haze); this.scene.fog.color.setHex(k.haze);
    U.uSkyA.value.setHex(k.a); U.uSkyB.value.setHex(k.b); U.uLit.value = k.lit; U.uWet.value = k.wet; this.rain.visible = k.wet > 0;
    this.drop();
    if (style) {
      const { key, glsl, uniforms } = style.ground(map);
      const make = () => placeGroundMaterial(key, glsl, uniforms);
      this.ground = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), this.kept ? this.kept.enter(make, key, stage => this.apply(map, stage ?? undefined), k) : make()); this.ground.receiveShadow = true;
      this.group.add(this.ground); return;
    }
    const inner = new THREE.PlaneGeometry(map.edge * 2 + 18, map.edge * 2 + 18).rotateX(-Math.PI / 2);
    this.ground = new THREE.Mesh(inner, this.kept ? this.kept.enter(() => townGroundMaterial(map), 'town', null, k, map.edge + 9) : townGroundMaterial(map)); this.ground.receiveShadow = true;
    const g = map.edge + 9, F = 3000, sea = new THREE.Shape([[-F, -F], [F, -F], [F, F], [-F, F]].map(([x, y]) => new THREE.Vector2(x, y)));
    sea.holes.push(new THREE.Path([[-g, -g], [-g, g], [g, g], [g, -g]].map(([x, y]) => new THREE.Vector2(x, y))));
    this.sea = new THREE.Mesh(new THREE.ShapeGeometry(sea).rotateX(-Math.PI / 2), townSeaMaterial(map.edge)); if (this.kept) quicken(this.sea.material); this.sea.position.y = -0.05; this.sea.receiveShadow = true;
    this.group.add(this.ground, this.sea);
  }
  drop() { for (const m of [this.ground, this.sea]) if (m) { this.group.remove(m); m.geometry.dispose(); m.material.dispose(); } this.ground = this.sea = null; }
  // Motes keep their size on the screen when more or fewer points are drawn.
  dots() { const mo = this.sky?.motes; if (mo) this.moteU.uSize.value = mo.size * this.gl.getPixelRatio(); }
  leave() { this.drop(); this.group.visible = false; this.gl.shadowMap.enabled = false; this.gl.toneMapping = THREE.NoToneMapping; this.gl.toneMappingExposure = 1; }

  // The shadow box grows in steps and moves by whole texels, so shadow edges do not crawl as you move.
  follow(x, z, dist, aspect) {
    const want = dist * (aspect < 1 ? 0.92 : 0.60 + 0.34 * Math.min(aspect, 2)), step = 1.18, span = Math.pow(step, Math.ceil(Math.log(want) / Math.log(step)));
    const cam = this.sun.shadow.camera, reach = 90 + span;
    if (span !== this.span) { this.span = span; cam.left = -span; cam.right = span; cam.top = span; cam.bottom = -span; cam.far = reach * 2 + 60; cam.updateProjectionMatrix(); this.sun.shadow.normalBias = 0.02 + span * 0.0011; }
    const texel = span * 2 / this.sun.shadow.mapSize.x;
    this.ax.set(this.dir.z, 0, -this.dir.x).normalize(); this.ay.crossVectors(this.dir, this.ax).normalize();
    const u = Math.round((x * this.ax.x + z * this.ax.z) / texel) * texel, v = Math.round((x * this.ay.x + z * this.ay.z) / texel) * texel;
    // Back from light axes to a point on the ground plane's neighbourhood; its depth along the light does not matter.
    this.c.copy(this.ax).multiplyScalar(u).addScaledVector(this.ay, v);
    this.c.addScaledVector(this.dir, x * this.dir.x + z * this.dir.z);
    this.sun.target.position.copy(this.c); this.sun.position.copy(this.c).addScaledVector(this.dir, reach); this.sun.target.updateMatrixWorld();
    this.rainU.uSpan.value = dist; this.rainU.uAt.value.set(x, 0, z);
  }
}
