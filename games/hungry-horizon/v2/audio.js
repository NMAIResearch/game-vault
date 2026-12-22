// Sound effects made with WebAudio and a repeating playlist. Playback begins after a tap or click.
export const MUSIC_TRACKS = ['soundtrack.mp3', 'long-read.mp3', 'reed-boat-at-low-water.mp3'];

// Each place answers a bite in its own voice: scale, pitch, how the note bends, and the rush of air, water or leaves behind it.
const VOICES = {
  downtown: { scale: [0, 2, 4, 7, 9], base: 300, wave: 'sine', bend: [1.5, 0.75], rush: [1500, 220, 'bandpass', 1], ring: ['lamp', 'glasstower', 'greenhouse', 'bicycle', 'kiosk', 'cafe'] },
  farm: { scale: [0, 2, 4, 5, 7], base: 280, wave: 'triangle', bend: [1.4, 0.8], rush: [3200, 700, 'bandpass', 0.9], ring: ['churn', 'lamp', 'well'], creak: ['barn', 'haycart', 'windmill', 'granary', 'logpile'] },
  harbour: { scale: [0, 2, 4, 7, 9], base: 330, wave: 'sine', bend: [0.8, 1.55], rush: [2600, 420, 'bandpass', 1.25], ring: ['buoy', 'curio-bell', 'lamp', 'lighthouse'], creak: ['rowboat', 'dinghy', 'boathouse', 'beachhut', 'barrel', 'wreck', 'liner'] },
  // Heard through a helmet: soft pips, and a low thump carried by the ground.
  moonbase: { scale: [0, 3, 7, 10, 12], base: 392, wave: 'sine', bend: [1.02, 0.98], rush: [520, 90, 'lowpass', 1.5], ring: ['sample', 'beacon', 'battery', 'dish', 'rocket', 'lander', 'probe'] },
  // Wood and water: hollow log notes, leaves rushing in, and low calls from the big animals.
  jurassic: { scale: [0, 3, 5, 7, 10], base: 247, wave: 'triangle', bend: [1.7, 0.72], rush: [1900, 260, 'bandpass', 1.15], ring: ['fossil', 'beetle', 'spore'], creak: ['triceratops', 'stegosaurus', 'longneck', 'parasaur', 'log', 'kapok'] },
  // Glass and light: a floating scale, each bite trailing a high shimmer.
  alien: { scale: [0, 2, 4, 6, 9], base: 330, wave: 'sine', bend: [0.9, 1.35], rush: [2600, 1100, 'bandpass', 0.6], shimmer: true, ring: ['crystal', 'spire', 'stardust', 'snail', 'saucer', 'dewdrop', 'reed'] },
  // Under water: muffled, bubbling, with old bells for old things.
  atlantis: { scale: [0, 2, 5, 7, 9], base: 294, wave: 'sine', bend: [0.72, 1.45], rush: [760, 170, 'lowpass', 1.4], bubbles: true, ring: ['pearl', 'amphora', 'chest', 'sealamp', 'statue', 'rotunda', 'temple'], creak: ['column', 'arch'] },
};

export class Audio {
  constructor() {
    this.ctx = null; this.sfxOn = true; this.musicOn = true;
    this.music = null; this.last = {}; this.track = 0;
  }

  // Call from a user gesture.
  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          this.ctx = new AC();
          this.master = this.ctx.createGain(); this.master.gain.value = 0.55;
          this.comp = this.ctx.createDynamicsCompressor();
          this.master.connect(this.comp); this.comp.connect(this.ctx.destination);
        }
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.music) {
      this.music = new window.Audio(MUSIC_TRACKS[this.track]);
      this.music.loop = false; this.music.volume = 0.42; this.music.preload = 'auto';
      this.music.addEventListener('ended', () => {
        this.nextTrack();
      });
      // A song that cannot be had is skipped. Once none of them could, the music stays quiet.
      this.music.addEventListener('playing', () => { this.missing = 0; });
      this.music.addEventListener('error', () => {
        this.missing = (this.missing || 0) + 1;
        if (this.missing < MUSIC_TRACKS.length) this.nextTrack();
      });
    }
    this.syncMusic();
  }

  nextTrack() {
    this.track = (this.track + 1) % MUSIC_TRACKS.length;
    this.music.src = MUSIC_TRACKS[this.track];
    this.syncMusic();
  }
  setMusic(on) { this.musicOn = on; this.syncMusic(); }
  setSfx(on) { this.sfxOn = on; }
  duck(paused) { this.paused = paused; this.syncMusic(); }
  syncMusic() {
    if (!this.music || this.missing >= MUSIC_TRACKS.length) return;
    if (this.musicOn && !this.paused) { const p = this.music.play(); if (p && p.catch) p.catch(() => {}); }
    else this.music.pause();
  }

  ok(name, gap) {
    if (!this.ctx || !this.sfxOn) return false;
    const now = this.ctx.currentTime;
    if (gap && this.last[name] !== undefined && now - this.last[name] < gap) return false;
    this.last[name] = now;
    return true;
  }

  tone({ type = 'sine', f0, f1, dur, vol = 0.2, delay = 0, attack = 0.008 }) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // A breath of filtered noise: air rushing in, or masonry going down.
  rush({ from, to, dur, vol, type = 'bandpass', q = 1.2, delay = 0 }) {
    const c = this.ctx, t = c.currentTime + delay;
    if (!this.noise) { const n = c.sampleRate; this.noise = c.createBuffer(1, n, n); const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.09, dur * 0.35)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  }
  // Downtown: quick bites climb a five-note scale, big things pull air and drop low, glass and metal ring.
  gulp(rel, size, id, place) {
    const V = VOICES[place] || VOICES.downtown, now = this.ctx.currentTime;
    this.streak = now - (this.lastGulp ?? -9) < 0.9 ? Math.min(14, (this.streak || 0) + 1) : 0; this.lastGulp = now;
    const step = V.scale[this.streak % 5] + 12 * Math.floor(this.streak / 5), f = V.base / Math.pow(1 + size, 0.5) * Math.pow(2, step / 12), big = Math.min(1, size / 9);
    this.tone({ type: V.wave, f0: f * V.bend[0], f1: f * V.bend[1], dur: 0.13 + 0.16 * rel, vol: 0.10 + 0.06 * rel });
    this.tone({ type: 'triangle', f0: f * 3, f1: f * 1.4, dur: 0.08, vol: 0.035 });
    this.rush({ from: V.rush[0] * (1 - 0.6 * big), to: V.rush[1] * (1 - 0.59 * big), type: V.rush[2], dur: 0.16 + 0.35 * rel + 0.5 * big, vol: (0.05 + 0.10 * rel) * V.rush[3] });
    if (V.creak?.includes(id) && this.ok('creak', 0.3)) this.tone({ type: 'sawtooth', f0: 150 / (1 + big), f1: 95 / (1 + big), dur: 0.35 + 0.3 * big, vol: 0.035, delay: 0.04, attack: 0.05 });
    if (V.bubbles && this.ok('bubbles', 0.1)) [0, 0.05, 0.12].forEach((d, i) => this.tone({ f0: 280 + 160 * i + Math.random() * 90, f1: 620 + 260 * i, dur: 0.09, vol: 0.035, delay: d, attack: 0.01 }));
    if (V.shimmer) this.tone({ f0: f * 3.01, f1: f * 3.4, dur: 0.4 + 0.3 * big, vol: 0.022, attack: 0.05 });
    if (size > 2.2 && this.ok('drop', 0.16)) this.tone({ f0: 120 - 50 * big, f1: 34, dur: 0.45 + 0.6 * big, vol: 0.14 + 0.12 * big, delay: 0.10, attack: 0.03 });
    if (size > 4 && this.ok('crumble', 0.2)) { this.rush({ from: 420, to: 70, dur: 0.9 + 0.5 * big, vol: 0.20, type: 'lowpass', q: 0.6, delay: 0.08 }); }
    if (V.ring.includes(id) && this.ok('ring', 0.12)) [0, 0.05, 0.11].forEach((d, i) => this.tone({ f0: [2100, 2790, 3480][i] * (0.95 + Math.random() * 0.1), dur: 0.22, vol: 0.014, delay: d, attack: 0.003 }));
  }
  arrive() { if (this.ok('arrive', 1)) [0, 5, 9].forEach((s, i) => this.tone({ type: 'triangle', f0: 392 * Math.pow(2, s / 12), dur: 0.4, vol: 0.07, delay: i * 0.12, attack: 0.03 })); }
  curio() { if (this.ok('curio', 1)) [0, 4, 7, 11, 14].forEach((s, i) => this.tone({ f0: 523 * Math.pow(2, s / 12), dur: 0.9, vol: 0.06, delay: i * 0.09, attack: 0.02 })); }

  // Soft bloop; bigger things sound lower and longer. Many swallows in one frame make one sound.
  swallow(rel, size, id = null, place = 'downtown') {
    if (!this.ok('swallow', 0.045)) return;
    if (id) { this.gulp(Math.min(1, rel), size, id, place); return; }
    const base = 520 / Math.pow(1 + size, 0.45);
    const f = base * (0.92 + Math.random() * 0.16);
    this.tone({ f0: f * 1.6, f1: f * 0.55, dur: 0.12 + 0.18 * Math.min(1, rel), vol: 0.12 + 0.1 * Math.min(1, rel) });
    if (size > 4 && this.ok('rumble', 0.25)) this.tone({ type: 'triangle', f0: 70, f1: 38, dur: 0.6, vol: 0.18 });
  }

  tierUp(tier) {
    if (!this.ok('tier')) return;
    const root = 262 * Math.pow(2, (tier % 5) / 12 * 2);
    [0, 4, 7, 12].forEach((s, i) => this.tone({ type: 'triangle', f0: root * Math.pow(2, s / 12), dur: 0.5, vol: 0.12, delay: i * 0.07, attack: 0.02 }));
  }

  bump() { if (this.ok('bump', 0.35)) this.tone({ type: 'sine', f0: 140, f1: 230, dur: 0.18, vol: 0.12 }); }
  yelp() { if (this.ok('yelp', 0.5)) { const f = 700 + Math.random() * 300; this.tone({ type: 'square', f0: f, f1: f * 1.5, dur: 0.12, vol: 0.035 }); } }
  bark() { if (this.ok('bark', 0.6)) { this.tone({ type: 'sawtooth', f0: 320, f1: 180, dur: 0.08, vol: 0.04 }); this.tone({ type: 'sawtooth', f0: 330, f1: 190, dur: 0.08, vol: 0.04, delay: 0.13 }); } }
  honk() { if (this.ok('honk', 0.7)) { this.tone({ type: 'square', f0: 392, dur: 0.16, vol: 0.035 }); this.tone({ type: 'square', f0: 494, dur: 0.16, vol: 0.03 }); } }
  coo() { if (this.ok('coo', 0.8)) this.tone({ type: 'sine', f0: 420, f1: 300, dur: 0.15, vol: 0.05 }); }
  burp() { if (this.ok('burp', 1)) { this.tone({ type: 'sawtooth', f0: 95, f1: 60, dur: 0.45, vol: 0.09 }); this.tone({ type: 'sine', f0: 140, f1: 80, dur: 0.4, vol: 0.12 }); } }
  click() { if (this.ok('click', 0.05)) this.tone({ f0: 880, f1: 660, dur: 0.06, vol: 0.06 }); }
  fanfare() {
    if (!this.ok('fanfare')) return;
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone({ type: 'triangle', f0: 330 * Math.pow(2, s / 12), dur: 0.45, vol: 0.1, delay: i * 0.09, attack: 0.02 }));
  }
}
