// Phones: which step of the picture this phone can hold, found out in the menu before play begins, and kept on the device.
// In play it goes down quickly when frames come late, two steps at once when they come very late, and up once in a long while.
// Sharpness goes last. First the real shadows are only cast by large things and small shapes get plainer, then the shadows are painted
// ones, and only then are fewer points drawn. The lowest step costs about what the plain first version of this game cost at 2 points.
export const STEPS = [[2, 2, 0], [1, 2, 0], [1, 2, 1], [0, 2, 1], [0, 1.75, 1], [0, 1.5, 1], [0, 1.25, 1]]; // detail, points per CSS pixel, 1: plainer shapes
const COST = [1.4, 1, 0.96, 0.87, 0.7, 0.55, 0.42];  // what a step costs, measured against step 1
const FIRST = 1, LAST = STEPS.length - 1;
const SCREENS = [30, 60, 72, 75, 90, 120, 144, 165, 240]; // pictures a second

export class Pace {
  // read and write keep one number on the device. slow: a device that says it is a small one.
  constructor({ read, write, slow = false }) {
    this.write = write; this.first = slow ? 5 : FIRST; const kept = read(); this.known = Number.isInteger(kept) && kept >= 0 && kept <= LAST;
    this.step = this.known ? kept : this.first; this.gaps = []; this.times = []; this.rounds = this.seen = 0; this.sure = false; this.was = true; this.hz = 60; this.every = 1; this.drawn = 0; this.top = 0; this.fell = []; this.held = this.known ? kept : Infinity; this.rest(); // held: the step the device keeps; none yet counts as lower than all
  }
  rest() { this.late = this.very = this.calm = 0; this.wait = 3; }
  // Called for every picture the screen offers; says whether to draw this one. On a fast screen that this phone cannot fill, as many
  // are left out as make about sixty come evenly. It goes by the time and not by counting, since screens change their rate.
  due(now, menu = false) {
    if (this.lastCall !== undefined) { this.gaps.push(now - this.lastCall); if (this.gaps.length === 40) this.screen(menu); }
    this.lastCall = now; if (this.every > 1 && now - this.drawn < 1000 / 60 - 3) return false; this.drawn = now; return true;
  }
  // The rate of the screen, from forty gaps: the mean of the short ones, for browsers round their times, and a late frame only makes a
  // gap longer. A lower rate than before is believed in the menu alone, and only when a frame there is known to take less than half
  // of the gap. Otherwise it is not the screen that is slow but this phone.
  screen(menu) {
    const g = this.gaps.sort((a, b) => a - b), low = g[8], near = g.filter(x => x > low * 0.8 && x < low * 1.2); this.gaps = []; if (!(low > 0)) return;
    let hz = Math.min(240, 1000 * near.length / near.reduce((a, b) => a + b, 0)); for (const s of SCREENS) if (Math.abs(hz - s) < s * 0.04) hz = s;
    if (hz > this.hz || (menu && this.ms * COST[this.step] / COST[this.msAt] < 500 / hz)) { this.hz = hz; this.even(); }
  }
  even() { this.every = this.hz > 100 && !(this.ms < 5.5) ? Math.max(2, Math.round(this.hz / 60)) : 1; }
  get rate() { return Math.min(this.hz / this.every, 120); }
  get need() { return Math.min(this.rate, 60); } // sixty a second are enough: a screen that offers 90 does not have to be filled at the price of a coarse picture
  get room() { return 950 / 60; } // milliseconds one frame may take, script and drawing one after the other

  // In the menu: how long one whole frame took. Returns a step to go to, or null. It goes to the step the first look asks for,
  // looks once more there, and may then come down, but not up again. While the world is still being painted (settled is false) a
  // frame says only whether this phone is far too slow, or hopelessly; the first few, in which programs are made, say nothing.
  gauge(ms, settled = true) {
    if (this.sure || this.seen++ < 3) return null;
    this.times.push(ms); if (settled !== this.was) { this.times = [ms]; this.was = settled; }
    if (this.times.length < 4) return null;
    const best = Math.min(...this.times.slice(1)), here = this.step; this.times = []; this.ms = best; this.msAt = here;
    if (!settled) { if (best < this.room * 4 || here > 3 || this.known) return null; this.step = best > this.room * 12 ? 5 : this.step + 2; return this.step; }
    this.even(); let to = LAST; for (let i = 0; i <= LAST; i++) if (best * COST[i] / COST[here] <= this.room * (i === 0 ? 0.45 : 1)) { to = i; break; }
    if (this.known && to < here) to = here - 1; // it once had to come down to this step: no more than one up in a visit
    if (this.rounds++ && to < here) to = here;
    this.sure = to === here || this.rounds > 2; this.keep(to); return to === here ? null : to;
  }
  // After lost graphics everything is made anew, and the first frames say nothing again.
  anew() { this.times = []; this.seen = 0; }
  keep(step) { this.step = this.held = step; this.write(step); }
  // The player has changed a setting: the step is looked for anew, from the one this device keeps. What was too much before may not be now.
  again(step) { this.known = Number.isInteger(step) && step >= 0 && step <= LAST; this.step = this.known ? step : this.first; this.held = this.known ? step : Infinity; this.sure = false; this.rounds = this.top = 0; this.fell = []; this.anew(); this.rest(); }

  // In play, every half second: frames per second. Returns a step to go to, or null.
  watch(fps) {
    if (this.wait > 0) { this.wait--; return null; }
    if (this.hz > 100 && this.every === 1 && fps > 55 && fps < this.hz * 0.85) { this.ms = Infinity; this.even(); this.rest(); return null; } // not all of a fast screen's pictures: sixty even ones do
    const part = fps / this.need; this.late = part < 0.85 ? this.late + 1 : 0; this.very = part < 0.45 ? this.very + 1 : 0; this.calm = part < 0.85 ? 0 : part > 0.93 ? this.calm + 1 : this.calm;
    // A frame that only just comes too late already halves the rate, so far off means less than that: only then two steps at once.
    // Two late half seconds are enough to give up shadows or shapes. Fewer points are drawn only after four, so that one hitch does not cost the sharpness.
    const next = Math.min(LAST, this.step + (this.very >= 2 ? 2 : 1));
    if (this.step < LAST && this.late >= (STEPS[next][1] < STEPS[this.step][1] ? 4 : 2)) {
      const from = this.step; this.fell[from] = (this.fell[from] || 0) + 1; this.top = Math.max(this.top, this.fell[from] > 1 ? from + 1 : from); this.sure = true; this.rest(); this.keep(next); return next; // what play has shown counts for more than the menu
    }
    // Half a minute without a late frame: one step up. A step that was too much once gets one more try, after a whole minute, and no third.
    if (this.calm >= 60 && this.step < this.held) this.keep(this.step);
    if (this.step > Math.max(this.top, FIRST) && this.calm >= (this.fell[this.step - 1] ? 120 : 60)) { const to = this.step - 1; this.rest(); this.step = to; return to; }
    return null;
  }
}
