// The game's songs, all by NMAI Research, and the order in which they play. Seven belong to a world and open it; the others belong
// to none. vol levels them, so that all sound equally loud. A song is fetched only when its turn comes.
export const SONGS = [
  { id: 'pocket-gravity', name: 'Pocket Gravity', file: 'soundtrack.mp3', home: 'downtown', vol: 0.374 },
  { id: 'reed-boat-at-low-water', name: 'Reed Boat at Low Water', file: 'reed-boat-at-low-water.mp3', home: 'harbour', vol: 0.392 },
  { id: 'quiet-margins', name: 'Quiet Margins', file: 'v3/songs/quiet-margins.mp3', home: 'farm', vol: 0.442 },
  { id: 'gravity-off', name: 'Gravity Off', file: 'v3/songs/gravity-off.mp3', home: 'moonbase', vol: 0.44 },
  { id: 'rewild-the-machine', name: 'Rewild the Machine', file: 'v3/songs/rewild-the-machine.mp3', home: 'jurassic', vol: 0.44 },
  { id: 'pollen-afterparty', name: 'Pollen Afterparty', file: 'v3/songs/pollen-afterparty.mp3', home: 'alien', vol: 0.44 },
  { id: 'hollow-tide', name: 'Hollow Tide', file: 'v3/songs/hollow-tide.mp3', home: 'atlantis', vol: 0.442 },
  { id: 'long-read', name: 'Long Read', file: 'long-read.mp3', vol: 0.499 },
  { id: 'gravity-has-no-favourites', name: 'Gravity Has No Favourites', file: 'v3/songs/gravity-has-no-favourites.mp3', vol: 0.442 },
  { id: 'nothing-travels-straight', name: 'Nothing Travels Straight', file: 'v3/songs/nothing-travels-straight.mp3', vol: 0.442 },
  { id: 'marimba-side-quest', name: 'Marimba Side Quest', file: 'v3/songs/marimba-side-quest.mp3', vol: 0.442 },
  { id: 'cable-car-at-dusk', name: 'Cable Car at Dusk', file: 'v3/songs/cable-car-at-dusk.mp3', vol: 0.442 },
  { id: 'caravan-without-a-map', name: 'Caravan Without a Map', file: 'v3/songs/caravan-without-a-map.mp3', vol: 0.44 },
  { id: 'cosmic-latte', name: 'Cosmic Latte', file: 'v3/songs/cosmic-latte.mp3', vol: 0.442 },
];
export const REST = 30 * 60 * 1000; // a song heard within the last half hour is left to rest while there are others
const OUT = 0.8, IN = 1.2; // seconds of fading out and in

export class Songs {
  constructor(now = () => performance.now(), rnd = Math.random) {
    this.now = now; this.rnd = rnd;
    this.el = null; this.on = true; this.held = false; // held: the round is paused
    this.shown = null; this.world = null;              // the world on the start screen, and the one a round has begun in
    this.song = null; this.loaded = null;              // the song whose turn it is, and the one in the player
    this.heard = new Map(); this.gone = new Set(); this.quiet = false; // when each was last begun, those that could not be had, and whether none could
    this.level = 1; this.timer = null; this.told = null; this.onsong = null;
  }

  // From a press or a key, as phones and browsers allow sound only after one.
  start() {
    if (!this.el) {
      const el = this.el = new window.Audio(); el.loop = false; el.preload = 'auto';
      el.volume = 0.5; this.fixed = Math.abs(el.volume - 0.5) > 0.01; // an iPhone keeps its own volume: a song then changes without fading
      el.addEventListener('ended', () => this.turn(this.loaded === this.song ? this.pick() : this.song));
      el.addEventListener('playing', () => { if (this.loaded !== this.song) return; this.gone.clear(); if (this.told !== this.loaded) { this.told = this.loaded; this.fade(1, IN); this.tell(true); } });
      // A song that cannot be had is skipped. Once none of them could, the music stays quiet until it is asked for again.
      el.addEventListener('error', () => { const due = this.loaded !== this.song && !this.gone.has(this.song) && this.song; this.gone.add(this.loaded); this.loaded = null; const s = due || this.pick(); if (s) this.turn(s); else { this.quiet = true; this.song = null; this.tell(false); } });
    }
    if (!this.song && !this.quiet) { this.world = this.shown; this.song = SONGS.find(s => s.home === this.shown) || SONGS[0]; }
    this.sync();
  }

  resting(s) { return this.heard.has(s) && this.now() - this.heard.get(s) < REST; }
  // Whose turn is next, in mixed order: first the songs of no world, then those of other worlds, then what has rested; if all
  // were heard within the last half hour, the one heard longest ago.
  pick() {
    const can = SONGS.filter(s => s !== this.song && !this.gone.has(s)), rank = s => this.resting(s) ? 3 : this.heard.has(s) ? 2 : s.home ? 1 : 0;
    const best = Math.min(...can.map(rank)), set = can.filter(s => rank(s) === best);
    return best === 3 ? set.sort((a, b) => this.heard.get(a) - this.heard.get(b))[0] : set[Math.floor(this.rnd() * set.length)] || null;
  }

  // A round begins. The world's own song comes first; in the same world as before the music simply goes on.
  begin(world) {
    if (world === this.world) return;
    this.world = this.shown = world; const own = SONGS.find(s => s.home === world);
    if (this.quiet) this.again(); else if (this.song && own && own !== this.song && !this.resting(own)) this.change(own);
  }
  show(world) { this.shown = world; }
  next() { if (this.quiet) { this.again(); return; } this.gone.clear(); const s = this.pick(); if (s) this.change(s); }
  again() { this.quiet = false; this.gone.clear(); this.heard.clear(); const s = this.pick(); if (s) this.turn(s); } // after none could be had

  // What sounds now fades out before the next song begins. One that is still on its way is left at once.
  change(s) {
    if (this.el && this.loaded && this.told === this.loaded && !this.fixed && this.on && !this.held && !this.el.paused) { this.song = s; this.fade(0, OUT, () => this.turn(this.song)); } else this.turn(s);
  }
  turn(s) { this.song = s; clearTimeout(this.timer); this.timer = null; if (this.el && this.on && !this.held) this.sync(); else { this.level = 1; this.tell(false); } }
  sync() {
    if (!this.el) return;
    if (!this.on || this.held) { this.el.pause(); if (this.timer) { clearTimeout(this.timer); this.timer = null; this.level = 1; this.sound(); } return; }
    if (!this.song || (this.timer && this.loaded !== this.song)) return; // the last song is still fading out
    if (this.loaded !== this.song) { this.loaded = this.song; this.heard.set(this.song, this.now()); this.told = null; this.level = 0; this.sound(); this.el.src = this.song.file; } // it fades in once it can be heard
    const p = this.el.play(); if (p && p.catch) p.catch(() => {});
  }
  set(on) { this.on = on; if (on && this.quiet) this.again(); else this.sync(); }
  hold(held) { this.held = held; this.sync(); }

  sound() { this.el.volume = Math.max(0, Math.min(1, (this.loaded?.vol ?? 0.42) * this.level)); }
  fade(to, seconds, then = null) {
    clearTimeout(this.timer); const from = this.level, t0 = this.now();
    const go = () => { const u = Math.min(1, (this.now() - t0) / 1000 / seconds); this.level = from + (to - from) * u; this.sound(); if (u < 1) this.timer = setTimeout(go, 40); else { this.timer = null; if (then) then(); } };
    this.timer = setTimeout(go, 40);
  }
  // Tells the page the song's name; begun is true once it can be heard.
  tell(begun) { if (this.onsong) this.onsong(this.song, begun); }
}
