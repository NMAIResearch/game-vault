/* The pen of the playing field: small pictures, lines, rings, ribbons of light and text. On the graphics card everything of
   one picture is gathered into one list and drawn with a single order, which is what keeps a phone cool and the notes
   smooth. Where that is not possible the same pen draws on an ordinary canvas, with the same calls.
   Lengths are CSS pixels. Colours are "#rrggbb". glow = true adds light instead of covering. */
"use strict";
const Pen = (() => {
  const SHEET = 2048, MOST = 8000, TAU = 2 * Math.PI, PAD = 6, NONE = Object.freeze({});
  const shades = new Map(), shade = (hex) => { let c = shades.get(hex); if (!c) { const n = parseInt(hex.slice(1), 16); shades.set(hex, (c = [n >> 16, (n >> 8) & 255, n & 255])); } return c; };
  // A small picture made by paint(context), w by h picture points; on the canvas given, or on a new one.
  const paper = (w, h, paint, on = null) => { const c = on || document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d", { willReadFrequently: !!on })); return c; };

  // Letters are small pictures too, each with its own soft shadow, so that no shadow has to be worked out while playing.
  // Every way of writing keeps the letters it has made, until forget() is called because the small pictures are gone.
  function letters(picture, scale) {
    const measure = document.createElement("canvas").getContext("2d"), widths = new Map(), sets = new Map();
    const set = (font, size, colour, soft) => { let a = sets.get(font); if (!a) sets.set(font, (a = new Map())); let b = a.get(size); if (!b) a.set(size, (b = new Map())); let c = b.get(colour); if (!c) b.set(colour, (c = [null, null])); const i = soft ? 1 : 0; return c[i] || (c[i] = new Map()); };
    function glyph(font, size, colour, soft, ch) {
      const name = font + size + ch; let w = widths.get(name); if (w === undefined) { measure.font = `${font} ${size}px system-ui, sans-serif`; widths.set(name, (w = measure.measureText(ch).width)); }
      const pad = soft ? 9 : 2, W = Math.ceil((w + 2 * pad) * scale()), H = Math.ceil((size * 1.5 + 2 * pad) * scale());
      const p = ch === " " ? null : picture(`${name}${colour}${soft}`, W, H, (x) => { x.scale(scale(), scale()); x.font = `${font} ${size}px system-ui, sans-serif`; x.textBaseline = "alphabetic"; if (soft) { x.shadowColor = "rgba(0,0,0,0.9)"; x.shadowBlur = 8 * scale(); } x.fillStyle = colour; x.fillText(ch, pad, pad + size * 1.12); });
      return { p, w, pad, W: W / scale(), H: H / scale(), up: pad + size * 1.12 };
    }
    return { set, glyph, forget: () => sets.clear() };
  }
  // The shared part of both pens: text, set letter by letter. align 0 left, 0.5 middle, 1 right. most: widest it may get.
  function writer(pen, { set, glyph }, snap) {
    return (text, x, y, { font = "600", size = 13, colour = "#ffffff", align = 0, a = 1, soft = true, most = Infinity } = NONE) => {
      text = String(text); const own = set(font, size, colour, soft); let w = 0, at = 0;
      for (let i = 0; i < text.length; ) { const ch = text.codePointAt(i) > 0xffff ? text.slice(i, i + 2) : text[i]; i += ch.length; let q = own.get(ch); if (!q) { q = glyph(font, size, colour, soft, ch); if (q.p || ch === " ") own.set(ch, q); } w += q.w; } const k = Math.min(1, most / (w || 1)); let x0 = x - w * k * align; y = snap(y); x0 = snap(x0);
      for (let i = 0; i < text.length; ) { const ch = text.codePointAt(i) > 0xffff ? text.slice(i, i + 2) : text[i]; i += ch.length; const q = own.get(ch); if (!q) { at += glyph(font, size, colour, soft, ch).w; continue; } if (q.p) { const X = k === 1 ? snap(x0 + at) : x0 + at * k; pen.image(q.p, X - q.pad * k, y - q.up, X - q.pad * k + q.W * k, y - q.up + q.H, a, false); } at += q.w; } return w * k;
    };
  }

  /* ---------- on the graphics card ---------- */
  function card(gl) {
    const V = `#version 300 es
layout(location = 0) in vec2 aAt; layout(location = 1) in vec4 aIn; layout(location = 2) in vec4 aCol; uniform vec2 uSize; out vec4 v; out vec4 c;
void main() { v = aIn; c = aCol; gl_Position = vec4(2.0 * aAt.x / uSize.x - 1.0, 1.0 - 2.0 * aAt.y / uSize.y, 0.0, 1.0); }`, F = `#version 300 es
precision highp float; in vec4 v; in vec4 c; uniform sampler2D t; uniform float uDpr; out vec4 o; // v: place in the sheet, or (way across, -, soft?, half width) of a line
void main() { vec4 s = texture(t, v.xy); if (v.w > 0.0) { float d = abs(v.x); s = vec4(v.z > 0.5 ? exp(-d * d / (v.w * v.w) * 4.5) : clamp((v.w - d) * uDpr + 0.5, 0.0, 1.0)); } o = s * c; }`;
    const BV = `#version 300 es
out vec2 uv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); uv = 0.5 * p + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`, BF = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D a, b, f; uniform float uMix, uShow, uField; out vec4 o; // the space, one picture melting into the other; over it the still parts of the field
void main() { vec4 s = texture(f, vec2(uv.x, 1.0 - uv.y)) * uField; o = vec4(mix(texture(a, uv).rgb, texture(b, uv).rgb, uMix) * uShow * (1.0 - s.a) + s.rgb, 1.0); }`;
    const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); return p; };
    const P = make(V, F), B = make(BV, BF); for (const p of [P, B]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("pen: " + gl.getProgramInfoLog(p)); const at = (p, n) => gl.getUniformLocation(p, n), u = { size: at(P, "uSize"), dpr: at(P, "uDpr"), a: at(B, "a"), b: at(B, "b"), f: at(B, "f"), mix: at(B, "uMix"), show: at(B, "uShow"), field: at(B, "uField"), t: at(P, "t") };
    const raw = new ArrayBuffer(MOST * 4 * 28), f = new Float32Array(raw), c = new Uint32Array(raw), order = new Uint16Array(MOST * 6), empty = gl.createVertexArray(); let n = 0, W = 1, H = 1, dpr = 1;
    for (let i = 0; i < MOST; i++) order.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    // Four buffers used in turn, so that the card is never made to wait for a list it is still reading.
    const indices = gl.createBuffer(), lists = Array.from({ length: 4 }, () => {
      const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, raw.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); return { v, b };
    }); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW); gl.bindVertexArray(null); let turn = 0;
    const sheet = gl.createTexture(), smooth = (t, small) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
    gl.bindTexture(gl.TEXTURE_2D, sheet); gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, SHEET, SHEET); smooth(sheet, gl.LINEAR_MIPMAP_LINEAR); const pictures = new Map(), shelves = new Map(), scratch = document.createElement("canvas"); let used = 0, wipes = 0, full = false, fresh = false, base = null;
    const dark = gl.createTexture(); smooth(dark, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const load = (go) => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); go(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); };
    // The small pictures stand on shelves, each shelf for pictures of about the same height, so that little room is lost. If
    // the sheet is ever full, the picture is left out this once and the sheet is cleared before the next one.
    function picture(key, w, h, paint) {
      let p = pictures.get(key); if (p) return p; const tall = Math.ceil((h + PAD) / 16) * 16; let s = shelves.get(tall);
      if (!s || s.x + w + PAD > SHEET) { if (used + tall > SHEET) { full = true; return null; } shelves.set(tall, (s = { x: 0, y: used })); used += tall; } const px = s.x, py = s.y; s.x += w + PAD;
      const img = paper(w, h, paint, scratch); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet); load(() => gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, img)); p = { w, h, u0: px / SHEET, v0: py / SHEET, u1: (px + w) / SHEET, v1: (py + h) / SHEET }; pictures.set(key, p); fresh = true; return p;
    }
    const type = letters(picture, () => dpr);
    // Forgets all small pictures; they are made again as they are needed.
    function wipe() { pictures.clear(); shelves.clear(); type.forget(); used = 0; full = false; wipes++; const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); fresh = true; }
    const ink = (col, a, glow) => { const s = shade(col), k = a < 0 ? 0 : a > 1 ? 1 : a; return ((glow ? 0 : (k * 255) | 0) << 24) | (((s[2] * k) | 0) << 16) | (((s[1] * k) | 0) << 8) | ((s[0] * k) | 0); };
    const put = (i, x, y, p, q, r, s, col) => { const k = (n * 4 + i) * 7; f[k] = x; f[k + 1] = y; f[k + 2] = p; f[k + 3] = q; f[k + 4] = r; f[k + 5] = s; c[k + 6] = col; };
    function flush() { if (!n) return; gl.useProgram(P); gl.uniform2f(u.size, W, H); gl.uniform1f(u.dpr, dpr); gl.uniform1i(u.t, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const q = lists[(turn = (turn + 1) & 3)]; gl.bindVertexArray(q.v); gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f, 0, n * 28); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0); n = 0; }
    const pen = {
      fast: true, picture, wipe, get count() { return n; }, get sheet() { return { used: used / SHEET, wipes, pictures: [...pictures.values()].map((p) => [p.w, p.h]) }; },
      size(w, h, k) { if (k !== dpr) wipe(); W = w; H = h; dpr = k; },
      // Begins a picture: the space behind (two pictures of it, one melting into the other) and, if field says so, the still
      // parts of the field over it.
      begin(back, field) {
        if (full) wipe(); n = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
        const b = back && back.show > 0.002 ? back : null, s = field && base; if (!b && !s) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
        gl.useProgram(B); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1i(u.f, 2); gl.uniform1f(u.mix, b ? b.mix : 0); gl.uniform1f(u.show, b ? b.show : 0); gl.uniform1f(u.field, s ? 1 : 0);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, s || dark); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b ? b.b : dark); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b ? b.a : dark); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      still(img) { if (!base) base = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); smooth(base, gl.LINEAR); load(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img)); },
      end() { if (fresh) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.generateMipmap(gl.TEXTURE_2D); fresh = false; } flush(); gl.bindVertexArray(null); },
      image(p, x0, y0, x1, y1, a = 1, glow = false) { if (!p || n >= MOST || a <= 0.003) return; const k = ink("#ffffff", a, glow); put(0, x0, y0, p.u0, p.v0, 1, -1, k); put(1, x1, y0, p.u1, p.v0, 1, -1, k); put(2, x0, y1, p.u0, p.v1, 1, -1, k); put(3, x1, y1, p.u1, p.v1, 1, -1, k); n++; },
      // The same picture stretched from (x, y), where it is w wide, to the point (x1, y1), its upper edge.
      slant(p, x, y, w, x1, y1, a = 1, glow = true) { if (!p || n >= MOST || a <= 0.003) return; const k = ink("#ffffff", a, glow), h = w / 2; put(0, x1 - h, y1, p.u0, p.v0, 1, -1, k); put(1, x1 + h, y1, p.u1, p.v0, 1, -1, k); put(2, x - h, y, p.u0, p.v1, 1, -1, k); put(3, x + h, y, p.u1, p.v1, 1, -1, k); n++; },
      line(x1, y1, x2, y2, w, col, a1, a2 = a1, glow = false, soft = false) { if (n >= MOST) return; const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, h = w / 2, e = soft ? h : h + 1, ox = (-dy / l) * e, oy = (dx / l) * e, k1 = ink(col, a1, glow), k2 = ink(col, a2, glow), s = soft ? 1 : 0; put(0, x1 + ox, y1 + oy, e, 0, s, h, k1); put(1, x1 - ox, y1 - oy, -e, 0, s, h, k1); put(2, x2 + ox, y2 + oy, e, 0, s, h, k2); put(3, x2 - ox, y2 - oy, -e, 0, s, h, k2); n++; },
      // A ring, or a part of one (angles from a0 to a1); squeezed in height by flat. fade(angle) gives its strength there.
      ring(x, y, r, w, col, a, glow = false, soft = false, { a0 = 0, a1 = TAU, flat = 1, fade = null } = NONE) { if (a <= 0.003) return; const m = Math.max(10, Math.min(96, Math.ceil((Math.sqrt(r * dpr) * 4.4 * (a1 - a0)) / TAU + 6))), h = w / 2, e = soft ? h : h + 1, s = soft ? 1 : 0, flatly = fade ? 0 : ink(col, a, glow); let px = 0, py = 0, qx = 0, qy = 0, k0 = 0; for (let i = 0; i <= m; i++) { const t = a0 + ((a1 - a0) * i) / m, C = Math.cos(t), S = Math.sin(t), ax = x + C * (r + e), ay = y + S * (r * flat + e), bx = x + C * (r - e), by = y + S * (r * flat - e), k = fade ? ink(col, a * fade(t), glow) : flatly; if (i && n < MOST) { put(0, px, py, e, 0, s, h, k0); put(1, qx, qy, -e, 0, s, h, k0); put(2, ax, ay, e, 0, s, h, k); put(3, bx, by, -e, 0, s, h, k); n++; } px = ax; py = ay; qx = bx; qy = by; k0 = k; } },
      // A band along points [x, y, sideways x, sideways y, strength]; k scales its width.
      band(pts, k, col, a, glow = false, soft = false) { const s = soft ? 1 : 0; for (let i = 1; i < pts.length && n < MOST; i++) { const A = pts[i - 1], B = pts[i], h0 = Math.hypot(A[2], A[3]) * k, h1 = Math.hypot(B[2], B[3]) * k; if (h0 + h1 < 0.02) continue; const m0 = soft || !h0 ? k : (k * (h0 + 1)) / h0, m1 = soft || !h1 ? k : (k * (h1 + 1)) / h1, e0 = soft ? h0 : h0 + 1, e1 = soft ? h1 : h1 + 1, c0 = ink(col, a * (A[4] ?? 1), glow), c1 = ink(col, a * (B[4] ?? 1), glow), w0 = Math.max(h0, 0.02), w1 = Math.max(h1, 0.02); put(0, A[0] + A[2] * m0, A[1] + A[3] * m0, e0, 0, s, w0, c0); put(1, A[0] - A[2] * m0, A[1] - A[3] * m0, -e0, 0, s, w0, c0); put(2, B[0] + B[2] * m1, B[1] + B[3] * m1, e1, 0, s, w1, c1); put(3, B[0] - B[2] * m1, B[1] - B[3] * m1, -e1, 0, s, w1, c1); n++; } },
      box(x0, y0, x1, y1, col, a) { if (n >= MOST) return; const k = ink(col, a, false); put(0, x0, y0, 0, 0, 0, 1e4, k); put(1, x1, y0, 0, 0, 0, 1e4, k); put(2, x0, y1, 0, 0, 0, 1e4, k); put(3, x1, y1, 0, 0, 0, 1e4, k); n++; },
    };
    pen.text = writer(pen, type, (x) => Math.round(x * dpr) / dpr); return pen;
  }

  /* ---------- on an ordinary canvas ---------- */
  function plain(canvas) {
    const g = canvas.getContext("2d"), pictures = new Map(); let W = 1, H = 1, dpr = 1, base = null; const css = (col, a) => { const s = shade(col); return `rgba(${s[0]},${s[1]},${s[2]},${a < 0 ? 0 : a > 1 ? 1 : a})`; }, mode = (glow) => { const m = glow ? "lighter" : "source-over"; if (g.globalCompositeOperation !== m) g.globalCompositeOperation = m; };
    const layers = (soft) => (soft ? [[1, 0.22], [0.62, 0.34], [0.3, 0.5]] : [[1, 1]]);
    const picture = (key, w, h, paint) => { let p = pictures.get(key); if (!p) { p = { img: paper(w, h, paint), w, h }; pictures.set(key, p); } return p; };
    const type = letters(picture, () => dpr), pen = {
      fast: false, picture, wipe() { pictures.clear(); type.forget(); }, count: 0, size(w, h, k) { if (k !== dpr) pen.wipe(); W = w; H = h; dpr = k; g.setTransform(dpr, 0, 0, dpr, 0, 0); }, begin(back, field) { g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H); g.lineCap = "butt"; if (field && base) g.drawImage(base, 0, 0, W, H); }, still(img) { base = img; }, end() { g.globalAlpha = 1; mode(false); },
      image(p, x0, y0, x1, y1, a = 1, glow = false) { if (a <= 0.003) return; mode(glow); g.globalAlpha = Math.min(1, a); g.drawImage(p.img, x0, y0, x1 - x0, y1 - y0); g.globalAlpha = 1; },
      slant(p, x, y, w, x1, y1, a = 1, glow = true) { if (a <= 0.003) return; mode(glow); g.globalAlpha = Math.min(1, a); g.save(); g.transform(w, 0, x - x1, y - y1, x1, y1); g.drawImage(p.img, -0.5, 0, 1, 1); g.restore(); g.globalAlpha = 1; },
      line(x1, y1, x2, y2, w, col, a1, a2 = a1, glow = false, soft = false) { mode(glow); for (const [k, m] of layers(soft)) { if (a1 === a2) g.strokeStyle = css(col, a1 * m); else { const q = g.createLinearGradient(x1, y1, x2, y2); q.addColorStop(0, css(col, a1 * m)); q.addColorStop(1, css(col, a2 * m)); g.strokeStyle = q; } g.lineWidth = w * k; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } },
      ring(x, y, r, w, col, a, glow = false, soft = false, { a0 = 0, a1 = TAU, flat = 1, fade = null } = NONE) { if (a <= 0.003) return; mode(glow); const parts = fade ? 8 : 1; for (const [k, m] of layers(soft)) for (let i = 0; i < parts; i++) { const s = a0 + ((a1 - a0) * i) / parts, e = a0 + ((a1 - a0) * (i + 1)) / parts; g.strokeStyle = css(col, a * m * (fade ? fade((s + e) / 2) : 1)); g.lineWidth = w * k; g.beginPath(); g.ellipse(x, y, Math.max(0.1, r), Math.max(0.1, r * flat), 0, s, e); g.stroke(); } },
      band(pts, k, col, a, glow = false, soft = false) { mode(glow); const A = pts[0], B = pts[pts.length - 1], a0 = A[4] ?? 1, a1 = B[4] ?? 1; for (const [q, m] of layers(soft)) { if (a0 === a1) g.fillStyle = css(col, a * m * a0); else { const f = g.createLinearGradient(A[0], A[1], B[0], B[1]); f.addColorStop(0, css(col, a * m * a0)); f.addColorStop(1, css(col, a * m * a1)); g.fillStyle = f; } g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] + p[2] * k * q, p[1] + p[3] * k * q) : g.moveTo(p[0] + p[2] * k * q, p[1] + p[3] * k * q))); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] - pts[i][2] * k * q, pts[i][1] - pts[i][3] * k * q); g.closePath(); g.fill(); } },
      box(x0, y0, x1, y1, col, a) { mode(false); g.fillStyle = css(col, a); g.fillRect(x0, y0, x1 - x0, y1 - y0); },
    };
    pen.text = writer(pen, type, (x) => Math.round(x * dpr) / dpr); return pen;
  }
  return { card, plain };
})();
if (typeof module !== "undefined") module.exports = Pen;
