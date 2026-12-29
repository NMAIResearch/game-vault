// Everything drawn: city ground, instanced objects, the hole, falling animation, markers, particles, looks.
import * as THREE from '../three.module.min.js';
import { paintPlace } from './place-ground.js';
import { TYPES, TIERS, MAPS } from './logic.js';
import { placeInfo } from './maps.js';
import { hasLook, lookOf, loadLook, loadRest } from './looks.js';
import { townModel, townSpeck, TOWN_TINTS, TOWN_SPECK, light } from './town-models.js';
import { Makes } from './makes.js';
import { upTo } from './look-kit.js';
import { U as townU } from './town-shaders.js';
import { TownLook, DETAIL } from './town-look.js';
import { Skin } from './skins.js';
import { modelFor, speckModel, makeObjectMaterial, TINTS, SPECK_COLOURS, cutU } from './models.js';
import { ENDGAME_LEFT, CUT_RANGE, viewDistance, frameCamera, viewFrustum, shouldDraw, inView, speckMode, screenSize } from './view.js';

const holeU = { value: new THREE.Vector3(0, 0, 0.5) };
const timeU = { value: 0 };
const swirlU = { value: 1 };
const rimW = { value: 0.435 };

// Cut a round hole in ground-level surfaces where the black hole is.
function withHoleCut(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uHole = holeU;
    sh.vertexShader = 'varying vec3 vHoleW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hw = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        hw = instanceMatrix * hw;
      #endif
      vHoleW = (modelMatrix * hw).xyz;`);
    sh.fragmentShader = 'uniform vec3 uHole;\nvarying vec3 vHoleW;\n' +
      sh.fragmentShader.replace('void main() {', 'void main() {\n  if (distance(vHoleW.xz, uHole.xy) < uHole.z) discard;');
  };
  return mat;
}

class InstSet {
  // With dyn, each instance also carries how far it has fallen, its step, its stride and its seed.
  constructor(geo, mat, cap, key, dyn = false) {
    if (dyn) {
      const own = new THREE.BufferGeometry(); for (const n of Object.keys(geo.attributes)) own.setAttribute(n, geo.attributes[n]);
      own.boundingSphere = geo.boundingSphere; own.userData = geo.userData; this.dyn = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cap) * 4), 4).setUsage(THREE.DynamicDrawUsage);
      own.setAttribute('aDyn', this.dyn); geo = own;
    }
    this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, cap));
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.key = key; this.owners = []; this.dirty = false; this.cap = cap;
  }
  add(o, color) {
    if (this.mesh.count >= this.cap) return -1;
    const i = this.mesh.count++;
    this.owners[i] = o; o[this.key] = i;
    if (color) { this.mesh.setColorAt(i, color); this.mesh.instanceColor.needsUpdate = true; }
    if (this.dyn) { this.dyn.array.set([0, 0, 0, o.v || 0], i * 4); this.dyn.needsUpdate = true; }
    return i;
  }
  set(o, m) { const i = o[this.key]; if (i >= 0) { this.mesh.setMatrixAt(i, m); this.dirty = true; } }
  move(o, fall, phase, stride) { const i = o[this.key]; if (i >= 0) { const a = this.dyn.array; a[i * 4] = fall; a[i * 4 + 1] = phase; a[i * 4 + 2] = stride; this.dyn.needsUpdate = true; } }
  remove(o) {
    const i = o[this.key];
    if (i === undefined || i < 0) return;
    const last = this.mesh.count - 1;
    if (i !== last) {
      const a = this.mesh.instanceMatrix.array; a.copyWithin(i * 16, last * 16, last * 16 + 16);
      if (this.mesh.instanceColor) { const c = this.mesh.instanceColor.array; c.copyWithin(i * 3, last * 3, last * 3 + 3); this.mesh.instanceColor.needsUpdate = true; }
      if (this.dyn) { const d = this.dyn.array; d.copyWithin(i * 4, last * 4, last * 4 + 4); this.dyn.needsUpdate = true; }
      const mv = this.owners[last]; this.owners[i] = mv; mv[this.key] = i;
    }
    this.owners[last] = undefined;
    this.mesh.count = last; o[this.key] = -1; this.dirty = true;
  }
  // Phones: the same things in another make of their shape. A make carries its plainer self for the shadow behind it.
  wear(form) {
    const g = this.mesh.geometry, u = g.userData = form.userData; for (const n of Object.keys(form.attributes)) g.setAttribute(n, form.attributes[n]);
    g.boundingSphere = form.boundingSphere; form.sent = true; this.form = form; this.show = u.main; g.setDrawRange(0, u.main);
    this.mesh.onBeforeShadow = () => g.setDrawRange(u.main, u.shade); this.mesh.onAfterShadow = () => g.setDrawRange(0, this.show);
  }
  clear() { for (let i = 0; i < this.mesh.count; i++) if (this.owners[i]) this.owners[i][this.key] = -1; this.mesh.count = 0; this.owners.length = 0; }
  // Gives back what this set alone holds on the graphics chip. The shapes themselves are shared and stay, unless a world is left
  // for good: then they hang on one of its sets under other names (Makes.giveBack) and go with it.
  release() {
    this.mesh.dispose(); if (!this.dyn) return; const g = this.mesh.geometry;
    for (const n of Object.keys(g.attributes)) if (n !== 'aDyn' && !n.startsWith('old')) g.deleteAttribute(n); g.dispose();
  }
  // Only the part in use is sent to the graphics chip.
  flush() {
    const m = this.mesh; if (this.dirty) { const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, m.count) * 16); a.needsUpdate = true; this.dirty = false; }
    if (this.dyn) { this.dyn.clearUpdateRanges(); this.dyn.addUpdateRange(0, Math.max(1, m.count) * 4); }
  }
}

function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- ground

const GROUND_SPAN = 300, GROUND_PX = 2048;
function drawGround(map) {
  return canvasTex(GROUND_PX, (g, S) => {
    if (map.shaped) { paintPlace(g, S, map); return; }
    const k = S / GROUND_SPAN, X = x => (x + GROUND_SPAN / 2) * k;
    const rect = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), X(z0), (x1 - x0) * k, (z1 - z0) * k); };
    rect(-150, -150, 150, 150, '#5fb4d6');
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2;
    for (let n = 0; n < 220; n++) { const x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y); g.stroke(); }
    rect(-map.edge - 6, -map.edge - 6, map.edge + 6, map.edge + 6, '#ecdcae');
    rect(-map.edge - 2.5, -map.edge - 2.5, map.edge + 2.5, map.edge + 2.5, '#5c9a48');
    rect(-map.edge, -map.edge, map.edge, map.edge, '#4b5059');
    const half = map.road / 2;
    // Lane dashes
    g.fillStyle = '#e9e4cf';
    for (const L of map.lines) {
      for (let p = -map.edge; p < map.edge; p += 4) {
        if (map.lines.some(c => Math.abs(p + 1 - c) < half + 1.5)) continue;
        g.fillRect(X(p), X(L - 0.12), 2 * k, 0.24 * k);
        g.fillRect(X(L - 0.12), X(p), 0.24 * k, 2 * k);
      }
    }
    // Zebra crossings next to each intersection
    g.fillStyle = '#f2efe6';
    for (const A of map.lines) for (const B of map.lines) {
      for (const sgn of [-1, 1]) {
        const c = A + sgn * (half + 1.6);
        if (Math.abs(c) > map.edge) continue;
        for (let w = -half + 0.6; w < half - 0.4; w += 1.2) {
          g.fillRect(X(c - 0.9), X(B + w), 1.8 * k, 0.6 * k);
          g.fillRect(X(B + w), X(c - 0.9), 0.6 * k, 1.8 * k);
        }
      }
    }
    for (const b of map.blocks) {
      const { cx, cz, half: bh, inner } = b;
      rect(cx - bh, cz - bh, cx + bh, cz + bh, '#8d8a85');
      rect(cx - bh + 0.25, cz - bh + 0.25, cx + bh - 0.25, cz + bh - 0.25, '#d3cfc6');
      // sidewalk slabs
      g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 1;
      for (let p = -bh; p <= bh; p += 1.5) {
        g.beginPath(); g.moveTo(X(cx + p), X(cz - bh)); g.lineTo(X(cx + p), X(cz + bh)); g.stroke();
        g.beginPath(); g.moveTo(X(cx - bh), X(cz + p)); g.lineTo(X(cx + bh), X(cz + p)); g.stroke();
      }
      const i0 = inner + 0.4;
      const fill = { plaza: '#e4d8c2', downtown: '#cdc6ba', commercial: '#d6cdbd', park: '#7cc05c', residential: '#94cf70' }[b.kind];
      rect(cx - i0, cz - i0, cx + i0, cz + i0, fill);
      if (b.kind === 'plaza' || b.kind === 'downtown' || b.kind === 'commercial') {
        g.strokeStyle = 'rgba(80,60,40,0.10)';
        for (let p = -i0; p <= i0; p += 2.5) {
          g.beginPath(); g.moveTo(X(cx + p), X(cz - i0)); g.lineTo(X(cx + p), X(cz + i0)); g.stroke();
          g.beginPath(); g.moveTo(X(cx - i0), X(cz + p)); g.lineTo(X(cx + i0), X(cz + p)); g.stroke();
        }
      }
      if (b.kind === 'plaza') {
        g.fillStyle = '#d2c3a8';
        g.beginPath(); g.arc(X(cx), X(cz), 7.5 * k, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#bfae90'; g.lineWidth = 0.4 * k;
        for (const r of [9, 13, 17]) { g.beginPath(); g.arc(X(cx), X(cz), r * k, 0, Math.PI * 2); g.stroke(); }
      }
      if (b.kind === 'park' || b.kind === 'residential') {
        g.strokeStyle = b.kind === 'park' ? '#e2d4b0' : '#c9c0ad'; g.lineWidth = (b.kind === 'park' ? 2.2 : 1.4) * k; g.lineCap = 'round';
        g.beginPath(); g.moveTo(X(cx - i0), X(cz)); g.bezierCurveTo(X(cx - 6), X(cz - 10), X(cx + 6), X(cz + 10), X(cx + i0), X(cz)); g.stroke();
        g.beginPath(); g.moveTo(X(cx), X(cz - i0)); g.bezierCurveTo(X(cx + 10), X(cz - 4), X(cx - 10), X(cz + 4), X(cx), X(cz + i0)); g.stroke();
      }
    }
    // Soft speckle so big flat areas are not dead flat
    for (let n = 0; n < 9000; n++) {
      const x = Math.random() * S, y = Math.random() * S;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      g.fillRect(x, y, 2, 2);
    }
  });
}

// ---------------------------------------------------------------- hole visuals

function holeMeshes() {
  const group = new THREE.Group();
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.7, 64, 1, true).translate(0, -0.85, 0), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uTime: timeU, uSwirl: swirlU },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform float uSwirl; varying vec2 vUv;
      void main(){
        float d = 1.0 - vUv.y;
        vec3 top = vec3(0.20, 0.09, 0.34);
        float band = 0.5 + 0.5 * sin(vUv.x * 6.2831 * 10.0 + d * 9.0 - uTime * 2.2 * uSwirl);
        vec3 c = mix(top, vec3(0.0), pow(d, 0.55)) + vec3(0.10, 0.04, 0.16) * band * (1.0 - d);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.02, 64).rotateX(-Math.PI / 2).translate(0, -1.7, 0), new THREE.ShaderMaterial({
    uniforms: { uTime: timeU, uSwirl: swirlU },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform float uSwirl; varying vec2 vP;
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x);
        float arms = smoothstep(0.2, 1.0, sin(a * 3.0 + r * 9.0 - uTime * 1.6 * uSwirl));
        float ring = smoothstep(0.12, 0.5, r) * (1.0 - smoothstep(0.85, 1.02, r));
        vec3 c = vec3(0.30, 0.10, 0.52) * arms * ring * 0.75 + vec3(0.05, 0.18, 0.35) * ring * 0.35;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.985, 2.0, 96, 1).rotateX(-Math.PI / 2).translate(0, 0.03, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: timeU, uSwirl: swirlU, uW: rimW },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform float uSwirl; uniform float uW; varying vec2 vP;
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x);
        float t = (r - 0.985) / uW;
        float streak = 0.75 + 0.25 * sin(a * 7.0 - uTime * 2.5 * uSwirl + t * 9.0);
        float glow = exp(-t * 9.0) * 1.1 + exp(-t * 3.0) * 0.28 * streak;
        vec3 c = mix(vec3(0.62, 0.32, 1.0), vec3(0.32, 0.86, 1.0), 0.5 + 0.5 * sin(a * 2.0 + uTime * 0.6 * uSwirl));
        gl_FragColor = vec4(c * glow, 1.0);
      }`,
  }));
  rim.renderOrder = 2;
  group.add(well, floor, rim);
  return { group, rim };
}

// ---------------------------------------------------------------- renderer

const SUN = new THREE.Vector3(-0.55, 1, 0.42).normalize();

export class Renderer {
  constructor(canvas, { phone = false } = {}) {
    this.canvas = canvas; this.phone = phone;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.gl.setClearColor(0xbfe6ff);
    this.maxPR = Math.min(window.devicePixelRatio || 1, phone ? 3 : 2); // a phone goes above 2 only when its player asks for it
    this.pr = Math.min(this.maxPR, 2); this.plain = this.bigShade = 0;
    this.gl.setPixelRatio(this.pr);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbfe6ff);
    this.scene.fog = new THREE.Fog(0xbfe6ff, 60, 260);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.3, 3000);
    const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x7a8a5a, 1.55);
    const sun = new THREE.DirectionalLight(0xfff3dc, 1.9); sun.position.copy(SUN).multiplyScalar(100);
    this.plainLight = new THREE.Group(); this.plainLight.add(hemi, sun); this.scene.add(this.plainLight);
    this.town = null; this.townLook = new TownLook(this.gl, this.scene, phone); this.detail = 2; this.makes = phone ? new Makes() : null; this.tick = 0; this.real = 1;

    const { group, rim } = holeMeshes();
    this.holeGroup = group; this.rim = rim; this.scene.add(group);
    this.lookGroup = new THREE.Group(); this.scene.add(this.lookGroup);
    this.look = null;

    this.objMat = makeObjectMaterial();
    this.sets = [];
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.q3 = new THREE.Quaternion();
    this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.ax = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    this.col = new THREE.Color();
    this.fallers = []; this.wobblers = new Set(); this.particles = [];
    this.calm = false;
    this.rv = 0.55; this.dist = 18; this.camX = 0; this.camZ = 0;
    this.markerTimer = 0; this.markedEdible = []; this.markedSoon = [];
    this.shock = null; this.menuAngle = 0;
    this.buildShared();
    if (phone) this.gl.debug.checkShaderErrors = false; // asking each new program for its messages halts the game
    if (phone) canvas.addEventListener('webglcontextrestored', () => { this.townLook.kept.forget(); this.lightReady = false; this.lightToDo = null; this.tick = 0; }); // the graphics come back empty
  }

  buildShared() {
    const shadowRound = canvasTex(64, (g, S) => {
      const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
    });
    const shadowSquare = canvasTex(64, (g, S) => {
      g.filter = 'blur(5px)'; g.fillStyle = '#000'; g.fillRect(10, 10, S - 20, S - 20);
    });
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const decal = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
    const smat = tex => withHoleCut(new THREE.MeshBasicMaterial({ ...decal, map: tex, opacity: 0.3, color: 0x1a2030 }));
    this.shadowR = new InstSet(plane, smat(shadowRound), 4000, '_shr');
    this.shadowS = new InstSet(plane, smat(shadowSquare), 400, '_shs');
    this.shadowR.mesh.renderOrder = 1; this.shadowS.mesh.renderOrder = 1;
    this.scene.add(this.shadowR.mesh, this.shadowS.mesh);

    // Readability markers: a solid ring with inward arrows means "fits now"; a dashed ring means "fits at the next size".
    const edibleTex = canvasTex(128, (g, S) => {
      const c = S / 2;
      g.lineWidth = 13; g.strokeStyle = 'rgba(20,30,40,0.55)'; g.beginPath(); g.arc(c, c, 48, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 7; g.strokeStyle = '#d8ffe6'; g.beginPath(); g.arc(c, c, 48, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 4; i++) {
        g.save(); g.translate(c, c); g.rotate(i * Math.PI / 2);
        g.fillStyle = 'rgba(20,30,40,0.55)'; g.beginPath(); g.moveTo(-13, -63); g.lineTo(13, -63); g.lineTo(0, -46); g.closePath(); g.fill();
        g.fillStyle = '#d8ffe6'; g.beginPath(); g.moveTo(-9, -61); g.lineTo(9, -61); g.lineTo(0, -49); g.closePath(); g.fill();
        g.restore();
      }
    });
    const soonTex = canvasTex(128, (g, S) => {
      const c = S / 2;
      g.setLineDash([14, 12]);
      g.lineWidth = 11; g.strokeStyle = 'rgba(40,25,0,0.5)'; g.beginPath(); g.arc(c, c, 50, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 6; g.strokeStyle = '#ffd36b'; g.beginPath(); g.arc(c, c, 50, 0, Math.PI * 2); g.stroke();
    });
    // Lamplight on the ground and headlights, for the darker skies.
    const glowTex = canvasTex(64, (g, S) => { const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, '#7a7a7a'); gr.addColorStop(.7, '#1d1d1d'); gr.addColorStop(1, '#000000'); g.fillStyle = gr; g.fillRect(0, 0, S, S); });
    this.glow = new InstSet(plane, withHoleCut(new THREE.MeshBasicMaterial({ ...decal, map: glowTex, color: 0xff9a45, blending: THREE.AdditiveBlending, fog: false })), 400, '_glow');
    this.glow.mesh.renderOrder = 1; this.scene.add(this.glow.mesh);
    const mmat = tex => withHoleCut(new THREE.MeshBasicMaterial({ ...decal, polygonOffsetUnits: -4, map: tex, opacity: 0.92 }));
    this.markTex = { plain: [edibleTex, soonTex], town: [
      canvasTex(128, (g, S) => {
        const c = S / 2; g.lineCap = 'round';
        for (const [w, col] of [[9, 'rgba(38,20,56,0.55)'], [4.5, '#fff3d6']]) { g.lineWidth = w; g.strokeStyle = col; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.arc(c, c, 52, a + 0.42, a + Math.PI / 2 - 0.42); g.stroke(); g.beginPath(); g.moveTo(c + Math.cos(a) * 59, c + Math.sin(a) * 59); g.lineTo(c + Math.cos(a) * 49, c + Math.sin(a) * 49); g.stroke(); } }
      }),
      canvasTex(128, (g, S) => { const c = S / 2; g.lineCap = 'round'; g.setLineDash([3, 17]); for (const [w, col] of [[9, 'rgba(38,20,56,0.5)'], [5.5, '#ffb84a']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(c, c, 53, 0, Math.PI * 2); g.stroke(); } }),
    ] };
    this.edibleM = new InstSet(plane, mmat(edibleTex), 220, '_me');
    this.soonM = new InstSet(plane, mmat(soonTex), 220, '_ms');
    this.edibleM.mesh.renderOrder = 3; this.soonM.mesh.renderOrder = 3;
    this.scene.add(this.edibleM.mesh, this.soonM.mesh);

    // Panic "!" above fleeing people and animals
    const bang = new THREE.BufferGeometry();
    const g1 = new THREE.BoxGeometry(0.16, 0.5, 0.16).translate(0, 0.42, 0).toNonIndexed(), g2 = new THREE.BoxGeometry(0.16, 0.16, 0.16).toNonIndexed();
    bang.setAttribute('position', new THREE.Float32BufferAttribute([...g1.attributes.position.array, ...g2.attributes.position.array], 3));
    this.bang = new InstSet(bang, new THREE.MeshBasicMaterial({ color: 0xff4757 }), 80, '_bang');
    this.scene.add(this.bang.mesh);

    // Particles
    this.parts = new InstSet(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 360, '_pi');
    this.scene.add(this.parts.mesh);
    if (this.phone) this.parts.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); // so that the first sparks need no new program
    this.partCols = [0xc59bff, 0x7fe0ff, 0xffffff, 0xff9ad5].map(c => new THREE.Color(c));

    // Beacons over the last few objects
    this.beacons = new InstSet(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, 0.5, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), ENDGAME_LEFT + 4, '_bc');
    this.scene.add(this.beacons.mesh);

    // Tier-up shock ring
    this.shockMesh = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xd9c2ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.shockMesh.position.y = 0.05; this.shockMesh.visible = false; this.scene.add(this.shockMesh);
  }

  // What the hole wears (skins.js).
  setLook(id) {
    if (this.look) { this.lookGroup.remove(this.look.group); this.look.dispose(); }
    this.look = new Skin(id || 'classic'); this.look.dress(this.townLook);
    this.lookGroup.add(this.look.group);
  }

  setCalm(c) { this.calm = c; swirlU.value = c ? 0.3 : 1; }

  // Detail 0 to 2. The lightest keeps the same shapes and colours and swaps real shadows for soft painted ones.
  setDetail(i) {
    this.detail = Math.max(0, Math.min(2, i)); if (!this.phone) this.townLook.setLevel(this.detail); else if (this.detail || !this.town || this.view?.menu !== false) { if (this.town && this.view?.menu === false && !this.real) this.real = 0.01; else this.real = this.detail ? 1 : 0; this.townLook.setLevel(this.detail); }
    if (this.town) this.setPixelRatio(Math.min(this.pr, this.prCap));
    this.painted();
  }
  /** True as soon as the graphics are away. The browser's own notice comes later, and a picture drawn in between would fail. */
  get gone() { return this.gl.getContext().isContextLost(); }
  // On a computer a lighter detail also draws fewer points, unless the player has chosen the shadows. On a phone the two are separate steps.
  get prCap() { return this.town && !this.phone && !this.free ? Math.min(this.maxPR, DETAIL[this.detail].pr) : this.maxPR; }
  // Phones: plainer shapes, and real shadows from large things only.
  setPlain(shapes, bigShade) { this.plain = shapes; this.bigShade = bigShade; }
  // Phones: when a step takes the real shadows away or brings them back in play, they fade within a second while the painted ones
  // take over, so that nothing jumps.
  fade(dt) {
    const L = this.townLook, to = this.detail ? 1 : 0; if (this.real === to) return; if (!to && !this.lightReady) { this.readyForLight(); return; }
    this.real = to > this.real ? Math.min(1, this.real + dt) : Math.max(0, this.real - dt); L.sun.shadow.intensity = this.real || 1; if (!this.real) L.setLevel(0); this.painted();
  }
  // Their programs are made ahead, one thing a frame, and by the browser beside the game where it can. Until all are there the real
  // shadows stay, whatever the step says.
  readyForLight() {
    const L = this.townLook.sun; if (!this.town || !L.castShadow || this.lightReady) return;
    if (!this.lightToDo) { const seen = new Set(); this.lightToDo = []; this.lightMade = []; this.scene.traverse(o => { const key = o.material && `${o.material.id}:${!!o.instanceColor}`; if (key && !seen.has(key)) { seen.add(key); this.lightToDo.push(o); } }); }
    const o = this.lightToDo.pop(); if (!o) { this.lightReady = this.lightMade.every(p => p.isReady()); return; }
    L.castShadow = false; for (const m of this.gl.compile(o, this.camera, this.scene)) this.lightMade.push(this.gl.properties.get(m).currentProgram); L.castShadow = true;
  }
  painted() { const o = this.town ? (this.phone ? 0.34 - 0.18 * this.real : this.detail ? 0.16 : 0.34) : 0.3; for (const s of [this.shadowR, this.shadowS]) { s.mesh.material.opacity = o; s.mesh.material.color.setHex(this.town ? 0x2a1638 : 0x1a2030); } }

  // map: its look file, or null for Downtown, whose look is always here.
  enterTown(map, style) {
    if (this.ground) { this.scene.remove(this.ground, this.outer); this.ground.material.map.dispose(); this.ground.geometry.dispose(); this.ground.material.dispose(); this.outer.geometry.dispose(); this.outer.material.dispose(); this.ground = this.outer = null; }
    this.town = placeInfo(map.id, map.seed); this.style = style; this.townLook.enter(map, this.skyOverride || this.town.sky, style); this.townLook.setLevel(this.detail);
    this.look?.dress(this.townLook); this.lightReady = false; this.lightToDo = null; this.glows = style ? style.glows : { lamp: 8.5, kiosk: 6.5 };
    this.plainLight.visible = false; this.holeGroup.visible = false; this.glow.mesh.material.color.setHex(this.townLook.sky.lamp ?? 0xff9a45).multiplyScalar(this.townLook.sky.lit * 0.75);
  }
  marks() { const m = this.markTex[this.town ? 'town' : 'plain']; this.edibleM.mesh.material.map = m[0]; this.soonM.mesh.material.map = m[1]; }
  // In a quiet moment, fetch the other worlds' looks so opening one is immediate.
  fetchRest(quiet = () => true) { setTimeout(() => (globalThis.requestIdleCallback || setTimeout)(() => loadRest(quiet)), 4000); }
  leaveTown() { if (this.town) { this.town = null; this.townLook.leave(); this.plainLight.visible = true; this.holeGroup.visible = true; } }

  setWorld(world) {
    this.world = world;
    const map = world.map;
    // A world's look is fetched when it is first opened. Until it is here the last picture stays and no round starts (main.js).
    // If it cannot be had, looking resolves to false, and setting the world again tries again.
    const style = map.id === 'downtown' ? null : lookOf(map.id);
    if (style === undefined && hasLook(map.id)) {
      this.idle = true;
      this.looking = loadLook(map.id).then(here => { if (here && this.world === world) this.setWorld(world); return here; });
      return;
    }
    this.idle = false;
    if (map.id === 'downtown' || style) { const key = `${map.id}:${map.seed}`; if (this.mapKey !== key || !this.town) { this.mapKey = key; this.enterTown(map, style); } this.townLook.settle(world); }
    else this.leaveTown();
    this.painted(); this.marks();
    if (this.mapKey !== `${map.id}:${map.seed}`) {
      this.mapKey = `${map.id}:${map.seed}`;
      const theme = MAPS[map.id];
      this.scene.background.setHex(theme.sky ?? 0xbfe6ff);
      this.scene.fog.color.copy(this.scene.background);
      if (this.ground) {
        this.scene.remove(this.ground, this.outer); this.ground.material.map.dispose();
        this.ground.geometry.dispose(); this.ground.material.dispose(); this.outer.geometry.dispose(); this.outer.material.dispose();
      }
      const tex = drawGround(map);
      tex.anisotropy = Math.min(8, this.gl.capabilities.getMaxAnisotropy());
      this.ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND_SPAN, GROUND_SPAN).rotateX(-Math.PI / 2), withHoleCut(new THREE.MeshLambertMaterial({ map: tex })));
      // The open sea is a frame around the island ground, not a second plane under it, so the two never overlap.
      const sea = new THREE.Shape([[-4000, -4000], [4000, -4000], [4000, 4000], [-4000, 4000]].map(([x, y]) => new THREE.Vector2(x, y)));
      const g = GROUND_SPAN / 2 - 0.5;
      sea.holes.push(new THREE.Path([[-g, -g], [-g, g], [g, g], [g, -g]].map(([x, y]) => new THREE.Vector2(x, y))));
      this.outer = new THREE.Mesh(new THREE.ShapeGeometry(sea).rotateX(-Math.PI / 2), withHoleCut(new THREE.MeshLambertMaterial({ color: theme.outer ?? (map.shaped ? 0x35bad1 : 0x5fb4d6) })));
      this.outer.position.y = -0.05;
      this.scene.add(this.ground, this.outer);
    }
    if (this.makes && this.makes.key !== (style ? map.id : 'town')) this.makes.giveBack();
    for (const s of this.specks ? [...this.sets, this.specks] : this.sets) { this.scene.remove(s.mesh); s.release(); }
    const town = this.town, look = this.townLook, tints = town ? (style ? { ...TOWN_TINTS, ...style.tints } : TOWN_TINTS) : TINTS, specks = town ? (style ? { ...TOWN_SPECK, ...style.speck } : TOWN_SPECK) : SPECK_COLOURS, model = style ? id => style.model(id) : townModel;
    this.sets = TYPES.map((t, i) => {
      const n = world.objs.filter(o => o.type === i).length;
      const plain = !n || this.makes, set = town ? new InstSet(plain ? townSpeck() : model(t.id), look.mat, n, '_slot', true) : new InstSet(n ? modelFor(t.id) : speckModel(), this.objMat, n, '_slot');
      if (town) { set.mesh.castShadow = set.mesh.receiveShadow = true; set.mesh.customDepthMaterial = look.depth; }
      set.mesh.visible = n > 0; this.scene.add(set.mesh);
      return set;
    });
    if (this.makes) { this.gl.shadowMap.autoUpdate = !town; if (town) this.makes.enter(this.sets, model, style ? map.id : 'town', look); }
    this.specks = town ? new InstSet(townSpeck(), this.makes ? look.matFor(0) : look.mat, world.objs.length, '_spk', true) : new InstSet(speckModel(), this.objMat, world.objs.length, '_spk');
    this.scene.add(this.specks.mesh);
    for (const s of [this.shadowR, this.shadowS, this.edibleM, this.soonM, this.bang, this.parts, this.beacons, this.glow]) s.clear();
    this.fallers.length = 0; this.wobblers.clear(); this.particles.length = 0; this.markedEdible = []; this.markedSoon = [];
    for (const o of world.objs) {
      const t = TYPES[o.type], pal = tints[t.id];
      o._col = new THREE.Color(pal ? pal[Math.floor(o.v * pal.length) % pal.length] : 0xffffff);
      o._sq = t.h > 5 && t.id !== 'lamp' && !t.id.includes('tree');
      o._spc = specks[t.id] !== undefined ? new THREE.Color(specks[t.id]) : o._col;
      o._slot = -1; o._spk = -1;
    }
    this.rv = world.hole.r;
    this.camX = world.hole.x; this.camZ = world.hole.z;
  }

  // Everything alive inside the view is drawn, whatever its size; in the endgame every leftover is drawn.
  // (Round one skipped small things while zoomed out, so leftovers vanished as the hole grew.)
  cull(t) {
    const w = this.world, fr = viewFrustum(this.camera), c = this.camera.position;
    const f = this.h / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2));
    for (const o of w.objs) {
      if (!o.alive || o.asleep) continue;
      const vis = shouldDraw(o, fr, w.left) || (this.town && this.detail > 0 && TYPES[o.type].h > 5 && inView(o, fr, 26));
      const full = o._slot >= 0, speck = o._spk >= 0;
      if (!vis) {
        if (full || speck) { this.sets[o.type].remove(o); this.specks.remove(o); this.shadowR.remove(o); this.shadowS.remove(o); this.glow.remove(o); }
        continue;
      }
      // The shaped maps pack more props into view. Use rendered pixels for their distant detail threshold.
      const detailScale = this.town ? DETAIL[this.detail].speck : w.map.shaped ? Math.min(1, this.pr) : 1;
      const wantSpeck = speckMode(screenSize(o, c.x, c.y, c.z, f) * detailScale, speck, w.left);
      if (wantSpeck && !speck) { this.sets[o.type].remove(o); this.specks.add(o, o._spc); }
      else if (!wantSpeck && !full) { this.specks.remove(o); this.sets[o.type].add(o, o._col); }
      else if (full || speck) continue;
      if (!(o._shr >= 0) && !(o._shs >= 0)) {
        (o._sq ? this.shadowS : this.shadowR).add(o);
        if (this.town && this.townLook.sky.lit > 0.3 && (o.mover === 'car' || this.glows[TYPES[o.type].id])) this.glow.add(o);
      }
      this.placeObject(o, t); this.placeShadow(o);
    }
  }

  placeObject(o, t, tilt = null) {
    const ty = TYPES[o.type], k = o.s / ty.s;
    let y = 0, roll = 0, pitch = 0;
    if (o.mover) {
      if (o.hop > 0) {
        const ph = t * 15 + o.id;
        y = o.mover === 'bird' ? 0.5 + 0.3 * Math.sin(ph) : Math.abs(Math.sin(ph)) * (o.mover === 'car' ? 0.25 : 0.35);
        if (o.mover === 'walker') roll = Math.sin(ph * 1.3) * 0.3;
      } else if (o.mover === 'walker' || o.mover === 'animal') {
        const sp = Math.hypot(o.vx, o.vz);
        if (sp > 0.1) y = this.style?.lope ? Math.abs(Math.sin(t * 3 + o.id)) * this.style.lope : Math.abs(Math.sin(t * 9 + o.id)) * 0.06; // long, slow strides on the Moon
      }
    }
    if (o.bump > -9 && this.world) {
      const a = this.world.t - o.bump;
      if (a < 0.7) { const amp = 0.09 / (1 + ty.h / 8); roll += Math.sin(a * 26) * amp * (1 - a / 0.7); pitch += Math.cos(a * 21) * amp * 0.6 * (1 - a / 0.7); }
    }
    let kx = k, ky = k;
    if (this.town) {
      // Arrivals pop up, or come down from the sky.
      if (o.woke !== undefined) { const a = this.world.t - o.woke; if (ty.sky) y += 26 * Math.pow(1 - Math.min(1, a / 5), 2); else { const u = Math.min(1, a / 0.7); kx = ky = k * Math.max(0.01, 1 - Math.pow(1 - u, 3)); } if (a > 5) o.woke = undefined; }
      const swim = this.style?.swim?.[ty.id]; if (swim) y += swim * (0.5 + 0.5 * Math.sin(t * 1.1 + o.id * 1.7)); // sea creatures hang in the water
      if (o._slot >= 0 && (o.mover === 'walker' || o.mover === 'animal')) { const sp = Math.hypot(o.vx, o.vz); this.sets[o.type].move(o, 0, t * (3.4 + sp * 2.2) + o.id, Math.min(0.75, sp * 0.34)); if (o.hop > 0) { roll *= 0.35; y *= 0.3; } }
    }
    this.q.setFromAxisAngle(this.up, o.rot);
    if (roll || pitch) { this.q2.setFromEuler(new THREE.Euler(pitch, 0, roll)); this.q.premultiply(this.q2); }
    if (tilt) this.q.premultiply(tilt);
    this.p.set(o.x, y, o.z);
    if (o._spk >= 0) { this.s.set(o.s * 1.1, ty.h * k * 0.8, o.s * 1.1); this.m.compose(this.p, this.q, this.s); this.specks.set(o, this.m); return; }
    this.s.set(kx, ky, kx);
    this.m.compose(this.p, this.q, this.s);
    this.sets[o.type].set(o, this.m);
  }

  // Things that fit lean towards the hole as it draws them in.
  lean(o) {
    const h = this.world.hole, dx = h.x - o.x, dz = h.z - o.z, d = Math.hypot(dx, dz) || 1, a = 0.42 * Math.max(0, 1 - (d - h.r) / (0.6 + 0.35 * h.r + o.s));
    return this.q3.setFromAxisAngle(this.ax.set(dz / d, 0, -dx / d), a);
  }

  placeShadow(o) {
    const ty = TYPES[o.type];
    const sq = o._sq;
    const h = Math.min(ty.h, 30) * (o.s / ty.s);
    if (o._glow >= 0) {
      const car = o.mover === 'car', r = car ? 3.6 : this.glows[TYPES[o.type].id], f = car ? ty.s * 1.25 + 1.6 : 0;
      this.p.set(o.x + Math.sin(o.rot) * f, 0.025, o.z + Math.cos(o.rot) * f); this.q.setFromAxisAngle(this.up, o.rot); this.s.set(r * (car ? 0.8 : 1), 1, r * (car ? 1.6 : 1)); this.m.compose(this.p, this.q, this.s); this.glow.set(o, this.m);
    }
    const off = this.town && this.detail ? 0 : sq ? h * 0.22 : Math.min(h * 0.12, o.s * 0.6);
    const w = sq ? o.s * 1.45 : o.s * (o.mover === 'car' ? 1.6 : 1.5);
    this.p.set(o.x + 0.6 * off, 0.02, o.z - 0.5 * off);
    this.q.setFromAxisAngle(this.up, sq ? o.rot : 0);
    this.s.set(w + off * 0.6, 1, w + off * 0.6);
    this.m.compose(this.p, this.q, this.s);
    (sq ? this.shadowS : this.shadowR).set(o, this.m);
  }

  // Events from World.step
  onEvents(events, t) {
    if (this.idle) return;
    for (const e of events) {
      if (e.type === 'eat') {
        const o = e.o;
        this.shadowR.remove(o); this.shadowS.remove(o);
        this.edibleM.remove(o); this.soonM.remove(o); this.bang.remove(o); this.specks.remove(o); this.glow.remove(o);
        this.wobblers.delete(o);
        if (!(o._slot >= 0)) continue;
        const h = this.world.hole;
        const dx = o.x - h.x, dz = o.z - h.z, l = Math.hypot(dx, dz);
        const ax = l > 1e-3 ? new THREE.Vector3(-dz / l, 0, dx / l) : new THREE.Vector3(1, 0, 0);
        const rel = Math.min(1, o.s / h.r);
        this.fallers.push({ o, t0: t, dur: this.town ? 0.6 + 0.75 * rel : 0.45 + 0.5 * rel, dx, dz, ax, h: TYPES[o.type].h * (o.s / TYPES[o.type].s) });
        this.burst(o.x, o.z, o.s, this.calm ? 2 : 3 + Math.min(5, Math.round(o.s * 2)));
        if (this.look) this.look.ate(t);
      } else if (e.type === 'bump') {
        this.wobblers.add(e.o);
      } else if (e.type === 'tier') {
        this.shock = { t0: t };
        this.burst(this.world.hole.x, this.world.hole.z, this.world.hole.r, this.calm ? 6 : 16);
      }
    }
  }

  burst(x, z, s, n) {
    const h = this.world.hole;
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= 340) break;
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 2.5;
      const p = { x: x + (Math.random() - 0.5) * s, y: 0.3 + Math.random() * s, z: z + (Math.random() - 0.5) * s,
        vx: Math.cos(a) * sp, vy: 2 + Math.random() * 3, vz: Math.sin(a) * sp, life: 0.9 + Math.random() * 0.4, age: 0,
        size: Math.max(0.05, Math.min(0.5, 0.08 + h.r * 0.035)) };
      this.parts.add(p, this.partCols[i % 4]);
      this.particles.push(p);
    }
  }

  // A new size empties the picture. A phone therefore takes it on only when the next frame is about to be drawn, so that no empty
  // one is ever shown.
  resize(w, h) {
    if (this.phone) this.newSize = true; else this.gl.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
  }

  setPixelRatio(pr) {
    pr = Math.max(0.5, Math.min(this.prCap, pr));
    if (Math.abs(pr - this.pr) < 0.01) return;
    this.pr = pr; if (this.phone) { this.newSize = true; return; }
    this.gl.setPixelRatio(pr); this.gl.setSize(this.w, this.h, false);
  }

  viewDistance(r) { return viewDistance(r, this.camera.aspect); }

  // Read-only numbers for the play-test: alive objects in view that are not drawn must always be 0.
  diagnostics() {
    const w = this.world, fr = viewFrustum(this.camera);
    let drawn = 0, missedInView = 0, leftoverNotDrawn = 0;
    for (const o of w.objs) {
      if (!o.alive || o.asleep) continue;
      if (o._slot >= 0 || o._spk >= 0) drawn++;
      else { if (inView(o, fr, 0)) missedInView++; if (w.left <= ENDGAME_LEFT) leftoverNotDrawn++; }
    }
    return { alive: w.left, drawn, specks: this.specks.mesh.count, missedInView, leftoverNotDrawn, near: +this.camera.near.toFixed(2), far: Math.round(this.camera.far), dist: +this.dist.toFixed(1) };
  }

  // Screen position of a world point on the ground, in CSS pixels.
  project(x, z, y = 0) {
    this.p.set(x, y, z).project(this.camera);
    return { x: (this.p.x * 0.5 + 0.5) * this.w, y: (-this.p.y * 0.5 + 0.5) * this.h, behind: this.p.z > 1 };
  }

  // Phones: whether the last frame was an ordinary one, with nothing being painted or built ahead, and waiting for it to be drawn.
  get settled() { return !this.townLook.kept || !this.town || this.townLook.kept.still; }
  finish() { const g = this.gl.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, this.one ||= new Uint8Array(4)); }
  // Phones: which ground is on the screen, and how far one of its pixels reaches.
  groundView(h, mode, to) {
    const v = this.view ||= { next: {} }, c = this.camera.position, m = this.camera.matrixWorld.elements, half = THREE.MathUtils.degToRad(this.camera.fov) / 2;
    v.cam = this.camera; v.menu = mode === 'menu'; v.dist = this.dist; v.to = to; v.px = this.h * this.pr / (2 * Math.tan(half)); v.hx = h.x; v.hz = h.z; v.rect = null;
    if (v.menu) { v.next.dist = this.viewDistance(h.r) * 1.6; v.next.x = h.x; v.next.z = h.z - 0.04 * v.next.dist; return v; }
    // The four corners of the screen, followed down to the ground.
    const up = Math.tan(half), side = up * this.camera.aspect, r = v.rect = [Infinity, Infinity, -Infinity, -Infinity];
    for (const a of [-side, side]) for (const b of [-up, up]) { const y = m[1] * a + m[5] * b - m[9], k = y < -0.02 ? Math.min(6 * this.dist, -c.y / y) : 6 * this.dist, x = c.x + (m[0] * a + m[4] * b - m[8]) * k, z = c.z + (m[2] * a + m[6] * b - m[10]) * k; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], z); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], z); }
    const e2 = 0.01 * this.dist; r[0] -= e2; r[1] -= e2; r[2] += e2; r[3] += e2; v.x = (r[0] + r[2]) / 2; v.z = (r[1] + r[3]) / 2;
    return v;
  }

  frame(dt, t, mode) {
    const w = this.world, h = w.hole; if (this.townLook.kept) this.townLook.kept.hold = this.hold;
    if (this.idle) return;
    if (this.newSize) { this.newSize = false; this.gl.setPixelRatio(this.pr); this.gl.setSize(this.w, this.h, false); if (this.town) this.townLook.dots?.(); }
    timeU.value = t;
    // Visual radius eases quickly so growth is felt, not snapped.
    this.rv += (h.r - this.rv) * (1 - Math.exp(-dt * 7));
    holeU.value.set(h.x, h.z, this.rv * 0.995);
    rimW.value = Math.min(1, Math.max(0.435, 0.5 / this.rv));
    if (this.town) {
      const L = this.townLook; L.grow(dt, w); townU.uTime.value = t; townU.uSwirl.value = swirlU.value; townU.uHole.value.set(h.x, h.z, this.rv * 0.995);
      L.hole.position.set(h.x, 0, h.z); L.hole.scale.setScalar(this.rv);
    }
    this.holeGroup.position.set(h.x, 0, h.z);
    this.holeGroup.scale.setScalar(this.rv);
    this.lookGroup.position.copy(this.holeGroup.position);
    this.lookGroup.scale.setScalar(this.rv);
    this.animateLook(dt, t);

    // Camera: follows the hole exactly (no lag); only the zoom eases.
    const want = mode === 'menu' ? (this.town ? 92 : 46) : this.viewDistance(h.r);
    this.dist += (want - this.dist) * (1 - Math.exp(-dt * (this.calm ? 1.2 : 2.2)));
    if (mode === 'menu' && !this.calm) this.menuAngle += dt * 0.06;
    frameCamera(this.camera, h, this.dist, w.map.edge, mode, this.menuAngle, this.touchBias || 0, this.town ? 0.62 : 0.78);
    this.scene.fog.near = this.dist * 1.6; this.scene.fog.far = this.dist * 5.5 + 60;
    if (this.town) {
      const f = this.townLook.sky.fog; this.scene.fog.near = this.dist * 1.05 * f; this.scene.fog.far = (this.dist * 3.4 + 45) * f;
      const c = this.camera.position, aim = mode === 'menu' ? 0 : this.dist * 0.10; this.townLook.follow(mode === 'menu' ? h.x : c.x, mode === 'menu' ? h.z : c.z - Math.cos(0.93) * this.dist - aim, this.dist, this.camera.aspect);
      if (this.townLook.kept) this.townLook.keep(this.groundView(h, mode, want), w, dt);
    }
    // Tall things right in front of the lens fade out in a fine stipple instead of filling the screen or being sliced.
    cutU.value = mode === 'menu' ? 0 : this.dist * CUT_RANGE; townU.uCut.value = this.dist * (mode === 'menu' ? 0.3 : CUT_RANGE);

    // Objects
    if (!this.makes || !this.town || this.tick < 4 || this.tick % 2 || mode === 'menu') this.cull(t); // a phone looks for what enters the view on every second frame
    for (const m of w.movers) if (m.alive && !m.asleep && (m._slot >= 0 || m._spk >= 0)) { this.placeObject(m, t); this.placeShadow(m); }
    for (const o of w.objs) if (o.pulled) { o.pulled = false; if (o.alive && (o._slot >= 0 || o._spk >= 0)) { this.placeObject(o, t, this.town ? this.lean(o) : null); this.placeShadow(o); } }
    for (const o of w.objs) if (o.woke !== undefined && o.alive && (o._slot >= 0 || o._spk >= 0)) this.placeObject(o, t);
    for (const o of this.wobblers) {
      if (!o.alive) { this.wobblers.delete(o); continue; }
      this.placeObject(o, t);
      if (w.t - o.bump > 0.7) this.wobblers.delete(o);
    }
    this.updateFallers(t);
    this.updateMarkers(dt, t, mode);
    this.updateParticles(dt);
    this.updateBeacons(t, mode);
    if (this.shock) {
      const u = (t - this.shock.t0) / 1.3;
      if (u >= 1) { this.shock = null; this.shockMesh.visible = false; }
      else {
        this.shockMesh.visible = true;
        this.shockMesh.position.set(h.x, 0.05, h.z);
        this.shockMesh.scale.setScalar(this.rv * (1.1 + (this.calm ? 0.5 : 2.4 * (1 - (1 - u) ** 2)))); // in Calm view it only fades
        this.shockMesh.material.opacity = 0.55 * (1 - u);
      }
    }
    for (const s of this.sets) s.flush();
    this.specks.flush();
    for (const s of [this.shadowR, this.shadowS, this.edibleM, this.soonM, this.bang, this.parts, this.beacons, this.glow]) s.flush();
    if (this.town) {
      // From high up, small things in the new worlds keep their painted shadow, skip the real one, and drop parts thinner than a pixel.
      if (this.phone) { this.fade(dt); if (this.tick < 3) { this.shockMesh.visible = this.tick < 2; this.shockMesh.material.opacity = 0; } } // the ring of a new size is made ready unseen
      if (this.makes) { this.makes.pick(this.dist, this.h, this.pr, THREE.MathUtils.degToRad(this.camera.fov) / 2, mode === 'menu' && !this.hold, this.plain, this.bigShade); this.gl.shadowMap.needsUpdate = this.tick++ % 2 === 0 || !this.townLook.sun.shadow.map; } // a shadow picture made anew is drawn at once
      else if (this.style) { const px = this.h / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) / this.dist; this.sets.forEach((s, i) => { s.mesh.castShadow = TYPES[i].h * px > 22; const g = s.mesh.geometry; if (g.userData.cuts && s.mesh.count) g.setDrawRange(0, upTo(g.userData.cuts, 1.1 / px)); }); }
      // three.js uploads moved things in the shadow pass. Counting a frame here makes it check again in the main pass, so
      // nothing is drawn from an old position when a shadow is switched off.
      this.gl.info.render.frame++;
    }
    this.gl.render(this.scene, this.camera);
  }

  updateFallers(t) {
    const h = this.world.hole;
    for (let i = this.fallers.length - 1; i >= 0; i--) {
      const f = this.fallers[i], o = f.o;
      const u = Math.min(1, (t - f.t0) / f.dur);
      const ease = 1 - (1 - u) * (1 - u);
      const ty = TYPES[o.type], k = o.s / ty.s * (1 - (this.town ? 0.35 : 0.6) * u);
      if (this.town) { this.plunge(f, o, u, k); if (u >= 1) { this.sets[o.type].remove(o); this.fallers.splice(i, 1); } continue; }
      this.q2.setFromAxisAngle(f.ax, -1.25 * Math.min(1, u * 1.6));
      this.q.setFromAxisAngle(this.up, o.rot + u * 1.2).premultiply(this.q2);
      const depth = (f.h + this.rv * 1.7) * u * u * 1.15;
      this.p.set(h.x + f.dx * (1 - ease), -depth + (u < 0.15 ? u * 0.6 : 0), h.z + f.dz * (1 - ease));
      this.s.set(k, k, k);
      this.m.compose(this.p, this.q, this.s);
      this.sets[o.type].set(o, this.m);
      if (u >= 1) { this.sets[o.type].remove(o); this.fallers.splice(i, 1); }
    }
  }

  // Downtown's fall: the near side loses its footing, the thing tips in, stretches and goes down the well.
  plunge(f, o, u, k) {
    const h = this.world.hole, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const slide = sm(0, 0.75, u), tip = 1.45 * Math.min(1, 1.5 * this.rv / f.h) * sm(0, 0.55, u), sink = (f.h * 0.9 + this.rv * 2.1) * Math.pow(u, 2.6);
    this.q2.setFromAxisAngle(f.ax, tip); this.q.setFromAxisAngle(this.up, o.rot + u * u * 1.6).premultiply(this.q2);
    this.p.set(h.x + f.dx * (1 - slide), -sink, h.z + f.dz * (1 - slide));
    const long = 1 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * Math.min(1, 7 / f.h), thin = 1 / Math.sqrt(long);
    this.s.set(k * thin, k * long, k * thin); this.m.compose(this.p, this.q, this.s);
    const set = this.sets[o.type]; set.set(o, this.m); set.move(o, u, 0, 0);
  }

  updateMarkers(dt, t, mode) {
    const w = this.world, h = w.hole;
    this.markerTimer -= dt;
    if (mode === 'menu') { this.edibleM.clear(); this.soonM.clear(); this.bang.clear(); return; }
    if (this.markerTimer <= 0) {
      this.markerTimer = 0.12;
      const reach = this.dist * 0.85;
      const near = w.grid.query(h.x, h.z, reach, []);
      const ed = [], soon = [];
      for (const o of near) {
        if (!o.alive || o.spared) continue;
        const d = (o.x - h.x) ** 2 + (o.z - h.z) ** 2;
        if (d > reach * reach) continue;
        if (o.s <= h.r) { if (o.s >= h.r * 0.2) ed.push([d, o]); }
        else if (o.tier === h.tier + 1) soon.push([d, o]);
      }
      ed.sort((a, b) => a[0] - b[0]); soon.sort((a, b) => a[0] - b[0]);
      this.edibleM.clear(); this.soonM.clear();
      this.markedEdible = ed.slice(0, 200).map(x => x[1]);
      this.markedSoon = soon.slice(0, 200).map(x => x[1]);
      for (const o of this.markedEdible) this.edibleM.add(o);
      for (const o of this.markedSoon) this.soonM.add(o);
    }
    const spin = this.calm ? 0 : t * 0.8;
    for (const o of this.markedEdible) if (o.alive) {
      this.q.setFromAxisAngle(this.up, spin); this.p.set(o.x, 0.035, o.z); const sz = Math.max(0.5, o.s * 2.5); this.s.set(sz, 1, sz);
      this.m.compose(this.p, this.q, this.s); this.edibleM.set(o, this.m);
    }
    for (const o of this.markedSoon) if (o.alive) {
      this.q.identity(); this.p.set(o.x, 0.03, o.z); const sz = o.s * 2.5; this.s.set(sz, 1, sz);
      this.m.compose(this.p, this.q, this.s); this.soonM.set(o, this.m);
    }
    // Panic marks
    this.bang.clear();
    for (const m of w.movers) {
      if (!m.alive || m.panic <= 0 || m.mover === 'bird') continue;
      if (this.bang.add(m) < 0) break;
      const ty = TYPES[m.type], k = m.s / ty.s;
      this.q.setFromAxisAngle(this.up, this.calm ? 0 : t * 3 + m.id);
      this.p.set(m.x, ty.h * k + 0.5 + (this.calm ? 0 : Math.abs(Math.sin(t * 10 + m.id)) * 0.25), m.z);
      const bs = Math.max(0.8, k * (m.mover === 'car' ? 2.2 : 1));
      this.s.set(bs, bs, bs);
      this.m.compose(this.p, this.q, this.s); this.bang.set(m, this.m);
    }
  }

  updateParticles(dt) {
    const h = this.world.hole;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      const ax = h.x - p.x, az = h.z - p.z;
      p.vx += ax * 6 * dt; p.vz += az * 6 * dt; p.vy -= 9 * dt;
      p.vx *= 1 - 2 * dt; p.vz *= 1 - 2 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const inside = Math.hypot(ax, az) < this.rv;
      if (p.y < 0 && !inside) { p.y = 0; p.vy = Math.abs(p.vy) * 0.3; }
      const u = p.age / p.life;
      if (u >= 1 || p.y < -this.rv * 1.5) { this.parts.remove(p); this.particles.splice(i, 1); continue; }
      const sz = p.size * (1 - u * 0.7);
      this.q.setFromAxisAngle(this.up, p.age * 6); this.p.set(p.x, p.y, p.z); this.s.set(sz, sz, sz);
      this.m.compose(this.p, this.q, this.s); this.parts.set(p, this.m);
    }
  }

  // A soft column of light over every leftover in the endgame, wide enough to see from high above.
  updateBeacons(t, mode) {
    const w = this.world;
    this.beacons.clear();
    if (mode === 'menu' || w.left > ENDGAME_LEFT || w.left === 0) { this.lastLeft = null; return; }
    if (this.lastLeft !== w.left) { this.lastLeft = w.left; this.beaconList = w.remaining(); }
    const minR = this.dist * 0.0045, tall = Math.min(60, 10 + this.dist * 0.2);
    for (const o of this.beaconList) {
      if (!o.alive) continue;
      this.beacons.add(o);
      const r = Math.max(0.6 + o.s * 0.6, minR);
      this.q.identity(); this.p.set(o.x, 0, o.z); this.s.set(r, tall, r);
      this.m.compose(this.p, this.q, this.s); this.beacons.set(o, this.m);
    }
  }

  animateLook(dt, t) { if (this.look) this.look.move(t, dt, this.world.hole, this.calm, this.burpT); }
}
