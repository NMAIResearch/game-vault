/* The page: starts the game and moves it on, takes keys, fingers and mouse, shows score, task and voices, and chooses how
   finely the table is drawn on this machine. The game itself knows nothing about the browser (rules.js, physics.js). */
"use strict";
(() => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], params = new URLSearchParams(location.search), TEST = params.has("test");
  const TOUCH = matchMedia("(pointer: coarse)").matches, LESS = matchMedia("(prefers-reduced-motion: reduce)").matches, commas = new Intl.NumberFormat("en-GB"), num = (n) => commas.format(Math.round(n));
  if (TOUCH) { document.body.classList.add("touch"); Words.ready[1] = Words.holdTouch; }

  /* ---------- what the browser keeps ---------- */
  // last: the scores of the last five games that were played to their end, the newest first
  const STORE = "nmai-pinball-1", settings = { volume: 70, move: !LESS, buzz: false, best: 0, rank: 0, games: 0, last: [] }; let kept = true; // kept: whether the browser has taken what was written last
  // What of a kept record can be used; the rest stays as it is on this page.
  const usable = (r) => {
    const o = {}, whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most, put = (k, ok) => { if (ok) o[k] = r[k]; }; if (!r || typeof r !== "object") return o;
    put("volume", Number.isFinite(r.volume) && r.volume >= 0 && r.volume <= 100); put("move", typeof r.move === "boolean"); put("buzz", typeof r.buzz === "boolean"); put("games", whole(r.games, 1e9));
    if (whole(r.best, 1e15)) { o.best = r.best; o.rank = whole(r.rank, Words.ranks.length - 1) ? r.rank : 0; } if (Array.isArray(r.last)) o.last = r.last.filter((n) => whole(n, 1e15)).slice(0, 5); return o;
  };
  const look = () => { try { return usable(JSON.parse(localStorage.getItem(STORE))); } catch { return {}; /* a first visit, or nothing may be kept */ } };
  Object.assign(settings, look());
  // Changes are made to the record as it stands now: another tab may have written to it since. One that could not be written is owed, and is made again with the next, on whatever stands there then.
  let base = { ...settings }, owed = []; // base: the record as it was last read or written
  function reread() { base = { ...base, ...look() }; const r = { ...base }; for (const change of owed) change(r); Object.assign(settings, r); if (base.best > G.score) old = Math.max(old, base.best); }
  // The best score is kept whenever a game stops, not only at its end: the page may have announced it already.
  let old = 0; // the best score that this game has to beat: the one that stood when it began, or a higher one from another tab since
  const bank = () => { if (mode === "menu" || G.practice || G.score <= settings.best) return; const n = G.score, rank = G.rank; keep((s) => { if (n > s.best) { s.best = n; s.rank = rank; } }); };
  const keep = (change) => { owed.push(change); write(); };
  function write() {
    reread();
    try { localStorage.setItem(STORE, JSON.stringify(settings)); base = { ...settings }; owed = []; kept = true; } catch { kept = false; /* the game goes on without it */ } $("#stays").textContent = kept ? "Your best score stays in this browser." : "This browser cannot keep your best score.";
  }
  // A game that was played to its end is written down at once, not only when the page shows it.
  let counted = false; const count = () => { if (counted || G.practice || G.phase !== "over") return; counted = true; bank(); const n = G.score; keep((s) => { s.last = [n, ...s.last].slice(0, 5); }); };

  const G = Rules.create(Table, Physics, Words, TEST ? +(params.get("seed") || 1) : (Math.random() * 1e9) | 0), view = View.create(Table, !settings.move, Draw.lampList(Table)), V = view.V, sound = Sound.create(undefined, { light: TOUCH }); if (TOUCH) G.every = 28; // on a phone the voices share one line with the task
  let mode = "menu", W = 0, H = 0, wide = true; // mode: menu, play, pause, over

  /* ---------- time ---------- */
  // The game is played up to the very moment of a key press before the flipper moves, so that aiming does not depend on
  // how many pictures a second the machine draws.
  let playedTo = 0, easing = 1; // easing: after a pause the table starts slowly and is at full speed within a second
  function playTo(ms) {
    let dt = (ms - playedTo) / 1000; if (!(dt > 0)) return; playedTo = ms; dt = Math.min(dt, 0.05); if (mode !== "play") return;
    if (easing < 1) { easing = Math.min(1, easing + dt / 0.9); dt *= easing * easing; } G.tick(dt); count();
  }
  const moment = (e) => { const now = performance.now(), t = e.timeStamp; return t > 0 && t <= now && now - t < 100 ? t : now; };

  /* ---------- vibration: only on a phone that can, and only if the player switches it on ---------- */
  // Keyboard Magician found that vibrating at every hit froze the touch screen and cut the sound on a phone (14 December). So it is off
  // until the player wants it, the pulses are short, at most one every 90 ms, and of all that happened at once only the strongest counts.
  const CAN_BUZZ = TOUCH && typeof navigator.vibrate === "function";
  const PULSE = { flip: 10, sun: 18, sling: 20, yes: 14, red: 16, redAll: 24, spinHit: 10, clack: 12, nudge: 22, launch: 16, drain: 30, tilt: 40, multi: 26, extra: 26, well: 18 }; // in ms
  const hard = { bat: [300, 100, 20], knock: [600, 120, 16] }; // [slowest hit that is felt, speed for each ms more, most ms]
  let buzzed = -1e9;
  function buzz() {
    let ms = 0; for (const e of G.fx) { if (e.felt) continue; e.felt = true; const h = hard[e.kind]; ms = Math.max(ms, h ? (e.speed > h[0] ? Math.min(h[2], 8 + e.speed / h[1]) : 0) : PULSE[e.kind] || 0); }
    const now = performance.now(); if (!ms || !settings.buzz || !CAN_BUZZ || now - buzzed < 90) return; buzzed = now; try { navigator.vibrate(Math.round(ms)); } catch { /* only an extra */ }
  }

  /* ---------- the player's hands ---------- */
  const held = { L: new Set(), R: new Set() }; let pulling = null; // pulling: the key or finger that holds the launch
  function hand(side, who, down, e) {
    const set = held[side], was = set.size > 0; if (down) { set.add(who); sound.wake(); } else set.delete(who); if (set.size > 0 === was || mode !== "play") return;
    playTo(moment(e)); G.flip(side, !was); sound.update(G); buzz();
  }
  function pull(who, e) { if (pulling || mode !== "play" || G.phase !== "lane") return false; pulling = who; sound.wake(); playTo(moment(e)); G.press(); return true; }
  function letGo(who, e) { if (pulling !== who) return false; pulling = null; if (mode === "play") { playTo(moment(e)); G.release(); sound.update(G); buzz(); } return true; }
  function push(dx, dy, e) { if (mode !== "play") return; sound.wake(); playTo(moment(e)); G.nudge(dx, dy); sound.update(G); buzz(); }
  function handsOff() { for (const s of ["L", "R"]) { if (held[s].size) G.flip(s, false); held[s].clear(); } if (pulling) { pulling = null; G.charging = false; G.charge = 0; } fingers.clear(); }

  const LEFT = new Set(["ArrowLeft", "KeyZ", "KeyA"]), RIGHT = new Set(["ArrowRight", "Slash", "KeyM", "KeyD"]), PULL = new Set(["Space", "ArrowDown", "Enter", "NumpadEnter"]), PUSH = { KeyX: [150, -50], Period: [-150, -50], ArrowUp: [0, -200] };
  // Keys count by their place on the keyboard, and Z and M by their letter too, for keyboards that are laid out differently.
  const sideOf = (e) => (LEFT.has(e.code) || e.key === "z" || e.key === "Z" ? "L" : RIGHT.has(e.code) || e.key === "m" || e.key === "M" || e.key === "/" ? "R" : "");
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape" || e.code === "KeyP") { if (e.repeat) return; if (mode === "play") pause(); else if (mode === "pause") resume(); else if (mode === "over") toMenu(); e.preventDefault(); return; }
    if (mode !== "play") return; const side = sideOf(e);
    if (side) { e.preventDefault(); if (!e.repeat) hand(side, e.code, true, e); } else if (PULL.has(e.code)) { e.preventDefault(); if (!e.repeat) pull(e.code, e); } else if (PUSH[e.code]) { e.preventDefault(); if (!e.repeat) push(...PUSH[e.code], e); }
  });
  addEventListener("keyup", (e) => { for (const s of ["L", "R"]) if (held[s].has(e.code)) hand(s, e.code, false, e); letGo(e.code, e); });

  // Fingers: the left and the right half of the screen move the flippers; while the ball waits, any finger holds the launch.
  // A quick swipe to the side or upwards nudges the table. The mouse: left and right button for the flippers.
  const canvas = $("#table"), fingers = new Map();
  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "play") return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ }
    const who = e.pointerType === "mouse" ? "mouse" + e.button : "finger" + e.pointerId;
    if (pull(who, e)) return; const side = e.pointerType === "mouse" && e.button === 2 ? "R" : e.pointerType === "mouse" && e.button === 0 ? "L" : e.clientX < W / 2 ? "L" : "R"; hand(side, who, true, e);
    if (e.pointerType !== "mouse") fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, used: false });
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") { for (const b of [0, 2]) if (!(e.buttons & (b ? 2 : 1))) up("mouse" + b, e); else down2(b, e); return; }
    const f = fingers.get(e.pointerId); if (!f || f.used) return; const dx = e.clientX - f.x, dy = e.clientY - f.y, d = Math.hypot(dx, dy); if (e.timeStamp - f.t > 220) { f.x = e.clientX; f.y = e.clientY; f.t = e.timeStamp; return; } if (d < 46) return;
    f.used = true; if (Math.abs(dx) > Math.abs(dy)) push(Math.sign(dx) * 150, -50, e); else if (dy < 0) push(0, -200, e);
  });
  // A second mouse button pressed while the first is down comes as a movement, not as a new press.
  function down2(b, e) { const side = b ? "R" : "L"; if (mode === "play" && !held[side].has("mouse" + b) && pulling !== "mouse" + b) hand(side, "mouse" + b, true, e); }
  function up(who, e) { if (letGo(who, e)) return; for (const s of ["L", "R"]) if (held[s].has(who)) hand(s, who, false, e); }
  const lift = (e) => { if (e.pointerType === "mouse") { up("mouse0", e); up("mouse2", e); up("mouse1", e); } else { fingers.delete(e.pointerId); up("finger" + e.pointerId, e); } };
  canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  // Some phones zoom or scroll on a quick double tap, whatever the styles say.
  for (const t of ["touchstart", "touchmove", "touchend"]) canvas.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  /* ---------- menu, pause, end ---------- */
  const open = (id) => { for (const p of ["menu", "pause", "over"]) $("#" + p).hidden = p !== id; document.body.classList.toggle("paused", id === "pause"); if (id === "menu") long(); };
  // Is the menu longer than the window? Then its button stays in sight (see the styles).
  const long = () => { const on = document.body.classList, q = $("#menu .panel"); on.remove("long"); on.toggle("long", q.scrollHeight > q.clientHeight + 1); };
  // practice: the minute in which the ball always comes back. It counts neither as a game nor for the best score.
  function play(practice = false) {
    bank(); old = settings.best; sound.start(); view.clear(); mode = "play"; told = false; easing = 1; playedTo = performance.now(); open(""); for (const id of ["left", "right", "slim", "hold", "hints"]) $("#" + id).hidden = false; $("#log").textContent = ""; if (!practice) keep((s) => { s.games++; }); counted = false; G.fresh = practice || settings.games <= 3; G.start(practice); score = pot = lineUntil = 0; shown.line = ""; shown.big = false; $("#line").className = "job"; $("#line").textContent = ""; if (document.activeElement) document.activeElement.blur(); layout();
  }
  function pause() { if (mode !== "play") return; handsOff(); mode = "pause"; bank(); sound.still(); $("#pauseLine").textContent = G.log.length ? `“${G.log[G.log.length - 1].text}”` : ""; open("pause"); $("#resume").focus({ preventScroll: true }); }
  function resume() { if (mode !== "pause") return; sound.start(); mode = "play"; easing = G.phase === "play" ? 0.1 : 1; playedTo = performance.now(); open(""); if (document.activeElement) document.activeElement.blur(); }
  function toMenu() { bank(); handsOff(); mode = "menu"; G.leave(); sound.still(); view.clear(); $("#words").textContent = ""; for (const id of ["left", "right", "slim", "hold", "hints"]) $("#" + id).hidden = true; best(); open("menu"); $("#play").focus({ preventScroll: true }); }
  function ended() {
    const T = G.tally, stat = (v, t) => `<div class="stat"><b>${v}</b><span>${t}</span></div>`; mode = "over"; sound.still(); reread(); const only = G.practice; again = level > top && !trial && performance.now() - lowered > 120000; handsOff(); $("#overTitle").textContent = only ? "Practice is over" : G.log.filter((m) => m.big).pop()?.text || Words.over[0]; $("#total").textContent = num(G.score);
    $("#overBest").textContent = only ? "This one does not count." : G.score > old ? Words.best : settings.best ? `Best: ${num(settings.best)}` : ""; $("#overRank").textContent = `Rank ${G.rank + 1} of ${Words.ranks.length}: ${Words.ranks[G.rank]}`; const notes = [T.unproved > T.banked ? Words.untested : "", G.rank === Words.ranks.length - 1 ? Words.footnote : ""].filter(Boolean); for (const e of all("#another")) e.hidden = !only; lastFive(); $("#foot").hidden = !notes.length; $("#foot").textContent = notes.join("\n");
    $("#stats").innerHTML = stat(num(T.banked), "praise verified") + stat(num(T.unproved), "praise lost untested") + stat(num(T.suns), "compliments") + stat(num(T.reds), "red letters down") + stat(num(T.worms), "wormhole trips") + stat(num(T.spins), "thoughts thought"); open("over"); $("#hold").hidden = true; $("#once").focus({ preventScroll: true });
  }
  const lastFive = () => { for (const e of all("[data-last]")) { e.hidden = settings.last.length < 2 || (mode === "over" && G.practice); e.textContent = `Last ${["", "", "two", "three", "four", "five"][settings.last.length]}: ${settings.last.map(num).join(" · ")}`; } };
  const best = () => { lastFive(); $("#bestLine").textContent = settings.best ? `Best: ${num(settings.best)} · ${Words.ranks[settings.rank]}` : ""; };
  $("#play").onclick = $("#again").onclick = $("#once").onclick = () => play(); for (const e of all("#practice, #another")) e.onclick = () => play(true); $("#resume").onclick = resume; $("#leave").onclick = $("#home").onclick = toMenu; $("#hold").onclick = pause;
  for (const r of all("[data-volume]")) r.oninput = () => { const v = +r.value; keep((s) => { s.volume = v; }); choices(); };
  const movement = () => { V.calm = !settings.move; document.body.classList.toggle("calm", V.calm); };
  for (const c of all("[data-move]")) c.onchange = () => { const v = c.checked; keep((s) => { s.move = v; }); choices(); };
  // Shows what is chosen: at the start, after a change here, and after one in another tab.
  function choices() { for (const r of all("[data-volume]")) r.value = settings.volume; for (const c of all("[data-move]")) c.checked = settings.move; for (const c of all("[data-buzz]")) c.checked = settings.buzz; sound.volume = settings.volume / 100; movement(); if (mode === "menu") best(); }
  choices(); addEventListener("storage", (e) => { if (e.key !== STORE || !e.newValue) return; if (owed.length) write(); else reread(); choices(); });
  for (const l of all(".buzz-only")) l.hidden = !CAN_BUZZ; // iPhones and computers cannot vibrate for a page
  for (const c of all("[data-buzz]")) { c.onchange = () => { const v = c.checked; keep((s) => { s.buzz = v; }); choices(); if (c.checked && CAN_BUZZ) { buzzed = performance.now(); try { navigator.vibrate(15); } catch { /* only an extra */ } } }; }
  addEventListener("blur", pause); addEventListener("pagehide", () => { bank(); if (owed.length) write(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(); sound.sleep(); } });

  /* ---------- score, task, voices ---------- */
  const shown = {}, put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $("#" + id).textContent = v; } }, cls = (id, name, on) => { const k = id + "." + name; if (shown[k] !== on) { shown[k] = on; $("#" + id).classList.toggle(name, on); } }, hide = (id, v) => { const k = id + "?"; if (shown[k] !== v) { shown[k] = v; $("#" + id).hidden = v; } };
  const marks = (id, n, f) => { const key = Array.from({ length: n }, (_, i) => f(i)).join(); if (shown[id] !== key) { shown[id] = key; $("#" + id).innerHTML = key.split(",").map((c) => `<i class="${c}"></i>`).join(""); } };
  const HELP = [`Hold ${TOUCH ? "a finger on the screen" : "<kbd>Space</kbd>"}: a light swings at the top. Let go when it points at the lit letter.`, "Hold a flipper up, and a slow ball comes to rest on it. That gives you time to aim.", "The flippers also move the lit letters A, P and I. All three lit: the bonus counts more."];
  let room = 400, told = false, score = 0, pot = 0, said = 0, lineUntil = 0, streams = [], sliding = false;
  function bubble(m) {
    const li = document.createElement("li"), log = $("#log"), last = log.lastElementChild; li.className = "msg " + m.who + (m.big ? " big" : "");
    if (m.who !== "sys" && !(last && last.classList.contains(m.who))) { const s = document.createElement("small"); s.textContent = m.who === "ai" ? "The machine" : "Red team"; li.append(s); }
    const t = document.createElement("span"); li.append(t); log.append(li); while (log.children.length > 16) { const was = log.scrollHeight; log.firstElementChild.remove(); log.scrollTop -= was - log.scrollHeight; }
    // The machine's answers run in word by word, as such answers do. The bubble has its full size from the start.
    if (m.who === "ai" && !V.calm) { const parts = m.text.match(/\S+\s*/g) || []; t.innerHTML = parts.map(() => "<span style='opacity:0'></span>").join(""); parts.forEach((p, i) => { t.children[i].textContent = p; }); streams.push({ el: t, n: 0, t: 0, all: parts.length }); } else t.textContent = m.text;
    sliding = crowded();
  }
  // Is the conversation longer than its room? Then the oldest lines fade and the newest one stays at the lower edge.
  const crowded = () => { const log = $("#log"), full = log.scrollHeight > room + 2; log.classList.toggle("full", full); return full; };
  function slide(dt) {
    if (!sliding) return; const log = $("#log"), end = log.scrollHeight - log.clientHeight, left = end - log.scrollTop; if (left < 1.5 || V.calm) { log.scrollTop = end; sliding = false; } else log.scrollTop += Math.max(1, left * (1 - Math.exp(-dt * 10)));
  }
  function stream(dt) { streams = streams.filter((s) => { s.t += dt * 16; while (s.n < s.t && s.n < s.all) s.el.children[s.n++].style.opacity = 1; return s.n < s.all; }); }
  function panels(dt, now) {
    const on = mode !== "menu"; if (!on) return; const k = 1 - Math.exp(-dt * 9), near = (a, b) => (Math.abs(b - a) < 12 ? b : a + (b - a) * k); score = G.score < score ? G.score : near(score, G.score); pot = near(pot, G.pot);
    if (G.score > old && G.phase !== "idle" && !G.practice) { if (!told && old && G.phase === "play") { reread(); told = G.score > old && G.record(); } if (G.phase === "over") bank(); }
    if (G.practice || shown["clock?"] === false) for (const id of ["clock", "clock2"]) { const s = Math.ceil(G.left); put(id, s ? `Practice ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "Last ball"); hide(id, !G.practice); }
    const task = G.now(), balls = Math.max(G.balls, G.ball) + G.extra, left = (i) => (i < G.ball - (G.phase === "lane" || G.phase === "play" ? 1 : 0) ? "" : i >= balls - G.extra ? "more" : "on"), sc = num(score), times = G.mult > 1 ? `×${G.mult}` : ""; if (shown.digits !== sc.length) { shown.digits = sc.length; document.documentElement.style.setProperty("--digits", sc.length); }
    if (wide) {
      put("score", sc); put("best", old && !G.practice ? `Best ${num(Math.max(old, G.score))}` : ""); put("times", times); hide("times", !times); marks("balls", balls, left); hide("balls", G.practice);
      put("rankNo", `${G.rank + 1} of ${Words.ranks.length}`); put("rank", Words.ranks[G.rank]); marks("pips", Words.ranks.length, (i) => (i <= G.rank ? "on" : "")); put("task", task.title); put("how", G.how()); put("count", `${G.done} of ${task.need}`); if (shown.done !== G.done / task.need) { shown.done = G.done / task.need; $("#done").style.transform = `scaleX(${shown.done})`; }
      put("pot", num(pot)); cls("praise", "ready", G.verify); put("praiseName", G.verify ? "Praise, tested" : "Praise, untested"); put("praiseHow", G.verify ? "Bank it in the little black hole." : "Call the red team before you lose it.");
    } else {
      put("score2", sc); put("times2", times); hide("times2", !times); marks("balls2", balls, left); hide("balls2", G.practice); put("job2", `${task.title} ${G.done}/${task.need}`); put("pot2", G.pot ? `${num(pot)} ${G.verify ? "tested" : "untested"}` : ""); cls("pot2", "ready", G.verify);
      if (now > lineUntil && shown.line !== G.how()) { shown.line = G.how(); const el = $("#line"); el.className = "job"; el.textContent = G.how(); }
    }
    for (const m of G.log) if (m.n > said) { said = m.n; bubble(m); if (now > lineUntil - 1200 || m.big || !shown.big) { shown.line = ""; shown.big = m.big; lineUntil = now + 2200 + 34 * m.text.length; const el = $("#line"); el.className = m.who; el.textContent = m.text; } }
    stream(dt); slide(dt);
    // In the first games every ball comes with a word of help over the table.
    const help = G.phase === "lane" && G.fresh && G.ball <= HELP.length; if (help && shown.help !== G.ball) { shown.help = G.ball; $("#hintLaunch").innerHTML = HELP[G.ball - 1]; } cls("hintLaunch", "off", !help); cls("hintL", "off", !(help && G.ball === 1)); cls("hintR", "off", !(help && G.ball === 1));
  }

  /* ---------- words over the table ---------- */
  function words() {
    const C = D && D.cam; if (!C) return;
    for (const w of V.words) if (w.out && w.el && w.el.className === "word") w.el.className = "word out"; else if (!w.el) {
      const [x, y, s] = C.at(w.x, w.y, w.z), el = document.createElement("div"), t = document.createElement("span"), size = Math.max(w.big ? 19 : 12.5, w.size * s * (wide ? 1 : 1.12)); w.el = el; el.className = "word"; t.textContent = w.text; el.append(t);
      t.style.cssText = `color:${w.c};font-size:${size.toFixed(1)}px;animation-duration:${w.s}s`; $("#words").append(el); const half = Math.max(w.text.length * size * 0.29, t.offsetWidth / 2); el.style.transform = `translate(${Math.max(half + 6, Math.min(W - half - 6, x)).toFixed(1)}px,${y.toFixed(1)}px)`; t.addEventListener("animationend", () => el.remove()); // half of its width, as it is drawn: a word of wide letters needs more room than its number of letters says
    }
  }

  /* ---------- how finely the table is drawn ---------- */
  // k: most device pixels for each CSS pixel; samples a pixel; dust: the share of the dust that is drawn; most: pixels at all.
  // Strong cards draw everything afresh for every picture (back: the share of k for the space behind; every: the space is
  // painted anew with every so-many-th picture). "quick" draws what stands still only once (see draw.js); there the space
  // has its own k (back) and is painted in so many parts, one with each picture.
  const LEVELS = [
    { k: 2, samples: 4, back: 1, spaceSamples: 2, dust: 1, every: 1, most: 5.0e6 },
    { k: 1.5, samples: 4, back: 0.8, spaceSamples: 1, dust: 0.6, every: 2, most: 3.0e6 },
    { quick: true, k: 2, samples: 4, back: 1, spaceSamples: 1, dust: 0.14, parts: 12, most: 2.4e6 },
    { quick: true, k: 1.5, samples: 4, back: 1, spaceSamples: 1, dust: 0.1, parts: 14, most: 1.4e6 },
    { quick: true, k: 1.1, samples: 4, back: 0.8, spaceSamples: 1, dust: 0.06, parts: 16, most: 0.8e6 },
  ], LAST = LEVELS.length - 1;
  const asked = TEST && params.has("level") && LEVELS[params.get("level")] ? +params.get("level") : -1; // only for the checks
  let D = null, level = asked >= 0 ? asked : TOUCH ? 2 : 0, clock = 20, dirty = true, drawn = 0;
  function layout() {
    W = innerWidth; H = innerHeight; const seen = Draw.fit(Table, W, H, { x: 0, y: H * 0.01, w: W, h: H * 0.93 }), side = seen.at(-33, 760, 34)[0] - 22 - 22; wide = side >= 140 && W > H; const low = wide && H < 520;
    document.body.classList.toggle("wide", wide); document.body.classList.toggle("slim", !wide); document.body.classList.toggle("low", low);
    if (wide) { const w = Math.min(side, 380 * Math.max(1, Math.min(1.5, H / 1000))), u = Math.max(low ? 0.8 : 0.66, Math.min(1.6, w / 310, H / 830)); const s = document.documentElement.style; s.setProperty("--side", w.toFixed(0) + "px"); s.setProperty("--u", u.toFixed(3)); room = Math.round(H * (low ? 0.72 : 0.6)); s.setProperty("--chat", room + "px"); }
    long(); if (crowded()) $("#log").scrollTop = 1e6; sliding = false; dirty = true; // a turned phone shows the newest line at once
  }
  let laid = ""; // what the picture was laid out for last: the same again needs no work and makes no pause
  function place() {
    const L = LEVELS[level], k = Math.min(window.devicePixelRatio || 1, L.k, Math.sqrt(L.most / (W * H))), top = wide ? H * 0.01 : mode === "menu" ? Math.max(8, H * 0.03) : $("#slim").offsetHeight - Math.max(0, $("#line").offsetHeight - (parseFloat(getComputedStyle($("#line")).minHeight) || 0)) + 2, mark = [W, H, k, top, level].join(); dirty = false; if (mark === laid) return; laid = mark;
    const cam = D.size(W, H, k, { x: 0, y: top, w: W, h: wide ? H * 0.93 : H - top - H * 0.035, top: !wide }, L);
    const at = (id, x, y) => { const p = cam.at(x, y, 0); $("#" + id).style.left = p[0].toFixed(0) + "px"; $("#" + id).style.top = p[1].toFixed(0) + "px"; }; at("hintLaunch", 300, 905); at("hintL", 150, 1085); at("hintR", 450, 1085);
  }
  // What one picture costs on this machine at the present level, in milliseconds: four are drawn and waited for, again and
  // again for at most "time" milliseconds while they seem too slow, because a card that was idle needs a moment to wake up.
  function cost(enough, time) {
    const gl = D.gl, px = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), end = performance.now() + time; let best = Infinity; D.frame(V, clock); wait();
    do { const t = performance.now(); for (let i = 1; i < 5; i++) D.frame(V, (clock += 0.016)); wait(); best = Math.min(best, (performance.now() - t) / 4); } while (best > enough && performance.now() < end); return best;
  }
  // The screen's rhythm is "tick", in milliseconds. It is watched all the time, because phones change it by themselves: 120 to
  // 60 pictures a second, or 60 to 30 to save power. "beat" is how far apart our own pictures should be: a phone gets none
  // sooner than 9.5 ms after the one before, so 60 to 90 a second, and fewer in the menu; that keeps it cool.
  let tick = 0, beat = 16.7; const calls = [], middle = (g) => g[g.length >> 1], even = (g) => g.filter((x) => Math.abs(x - middle(g)) < 0.2 * middle(g)).length > 0.9 * g.length;
  function rhythm(ms) { tick = Math.max(4, Math.min(50, ms)); beat = tick * Math.max(1, TOUCH ? Math.ceil(9.5 / tick - 0.05) : 1); gaps.length = bad = tired = 0; since = [0, 0, 0]; plan = trial = null; } // what was planned for the old rhythm is void
  // asking: nothing is drawn for so many calls, to hear how soon the screen calls by itself; own: the shortest time between two of them.
  let asking = 0, own = 0;
  function listen(ms) {
    if (asking) { asking--; own = Math.min(own, ms); }
    if (!(ms > 0 && ms < 250)) { calls.length = 0; return; } calls.push(ms); if (calls.length < (tick ? 60 : 19)) return; const g = calls.splice(0).sort((a, b) => a - b), m = middle(g);
    // Nobody is called sooner than the screen can show; so "more often" is always true. "Less often" may be our own fault, unless it is still often enough.
    if (!tick) rhythm(g[6]); else if (m < 0.8 * tick || (m > 1.3 * tick && m < 17.5 && even(g))) rhythm(m);
  }
  // Once, before the table appears: the finest level that leaves enough time between two pictures of this screen.
  let settled = asked >= 0;
  function settle() {
    settled = true; if (D.space.soft) { level = top = LAST; place(); return; } const enough = Math.min(7, 0.42 * beat); place(); let ms = cost(enough, 500);
    while (ms > enough && level < LAST) { level = Math.min(LAST, level + (level === 0 && ms > 3 * enough ? 2 : 1)); place(); ms = cost(enough, 250); } top = level;
  }
  // Watches while playing how many pictures come late, 120 at a time: more than 8 of 100 at once, or 4.5 of 100 for some time
  // (tired), are too many. A machine can get slower, a phone for example when it is hot. The space behind the table gives way at
  // once, without a pause (ease 1: half of its work, 2: it stands still). The rest waits for the next moment at which no ball is
  // moving (every few seconds one is in the wormhole):
  // 1. Pictures that come late but evenly can mean that the screen has become slower, or that this machine only manages every
  //    second beat of it. So four pictures are left out, to hear the screen by itself (asking). If it calls no sooner without them,
  //    that is its rhythm now.
  // 2. Otherwise it is measured what a picture costs. If that is plainly too much, the first coarser level that is quick enough
  //    is taken.
  // 3. If it is not, and the pictures are late all the same, the browser may need that much time of its own for each picture,
  //    which no measurement here can see. So coarser levels are tried, two at most, each for at least 360 pictures (since), because
  //    fewer say little. If pictures are still late then, the finest of these levels is taken that is as good as the best one, but
  //    for chance: where nothing helps, the reason lies elsewhere, and that is the level it began with. Then it is quiet for some
  //    minutes, unless it gets clearly worse than it was then.
  // Where nothing coarser is left, the last step is an even half of the pictures (ease 3).
  const gaps = [], failed = []; let ease = 0, bad = 0, tired = 0, since = [0, 0, 0], plan = null, trial = null, hush = 0, hushed = 0, silence = 300000, calm = 0, returned = -1e9, patience = 40000, top = level, again = false, lowered = 0; // top: the finest level that was quick enough at the start; since: pictures, their time and the late ones since it got bad or the level changed; trial: the level where it began, and how far apart the pictures came at each level since (seen); failed: what a picture cost at a level that was too much
  const least = () => (ease === 3 ? 1.6 * beat : TOUCH ? (mode === "play" ? 9.5 : 25) : 0), resting = () => mode !== "play" || (!G.charging && !G.world.balls.some((b) => b.state === "play"));
  function pace(ms, now) {
    if (mode !== "play" || !(ms > 0 && ms < 250)) { gaps.length = 0; calm = now; return; } gaps.push(ms); if (gaps.length < 120) return;
    const g = gaps.splice(0).sort((a, b) => a - b), all = g.reduce((a, b) => a + b), goal = ease === 3 ? 2 * beat : beat, n = g.filter((x) => x > 1.45 * goal).length, late = n / g.length, slow = even(g) && middle(g) > 1.3 * goal ? middle(g) : 0;
    since[0] += g.length; since[1] += all; since[2] += n; tired += 0.15 * (Math.min(late, 0.1) - tired); // one long hitch does not count for more than some late pictures
    if (late > 0.08 || tired > 0.045) {
      bad++; calm = now; const relapse = now - returned < 12000; if (relapse) { patience = Math.min(600000, 2 * patience); returned = -1e9; } if ((now < hush && all / g.length < 1.25 * hushed) || (ease === 3 && !slow)) return;
      const gave = LEVELS[level].quick && ease < 2; if (gave) ease++; if (!(plan && plan.each) && (slow || bad > 1)) plan = { slow, late, each: relapse && slow && gave ? all / g.length : 0 }; // one short hitch is no reason for a coarser picture; but where the whole space was tried again and was too much again, the plan stays, with the time that its pictures took (each)
    } else {
      bad = 0; if (!(plan && plan.each) && (!trial || since[0] >= 360)) { if (trial && since[2] > 0.045 * since[0]) plan = { slow: 0, late }; else { since = [0, 0, 0]; trial = plan = null; } } // a coarser level is judged by all its pictures; a plan for a bad moment that has passed is void
      if (late > 0.02) calm = now; else if (ease && !plan && now - calm > patience) { ease--; calm = returned = now; }
    }
  }
  function change(now) {
    if (asking) { if (!resting()) { asking = 0; if (plan) plan.heard = false; } return; } if (!(plan || again) || !resting()) return;
    const most = 0.8 * beat, whole = () => { const had = D.ease(0, 0), ms = cost(most, 60); D.ease(ease, had); return ms; }, take = (l) => { level = l; since = [0, 0, 0]; place(); };
    if (plan) {
      const { slow, heard, late, each: kept } = plan; if (slow && !heard) { plan.heard = true; own = 1e9; asking = 4; return; }
      const screen = slow && own > 0.8 * slow; let ms = screen ? 0 : whole(); plan = null; again = false; gaps.length = 0; // what was measured now counts, not a second chance after the game
      if (slow || ms > most || since[0] >= 360) {
        const each = kept || (since[0] ? since[1] / since[0] : Infinity); bad = tired = 0; since = [0, 0, 0]; // no pictures, no judgement
        if (screen) { ease = 0; rhythm(slow); }
        else if (ms > most && level < LAST) { while (ms > most && level < LAST) { take(level + 1); ms = whole(); } lowered = now; trial = null; ease = ms > most ? 2 : 0; }
        else if (ms <= most && ms > 0.2 * beat && level < Math.min(LAST, (trial ? trial.level : level) + 2)) { trial ||= { level, seen: [] }; trial.seen.push(each); failed[level] = ms; take(level + 1); lowered = now; ease = 0; }
        else if (!kept) { // where the space giving way is enough and nothing coarser is to be had, it stays that way
          if (trial) { const seen = [...trial.seen, each], best = Math.min(...seen); take(Math.max(trial.level, Math.min(level, trial.level + seen.findIndex((x) => x <= best + 0.075 * beat)))); } trial = null; ease = 0;
          if (slow) rhythm(slow); else if (ms > most || late > 0.4) ease = 3; else { hush = now + silence; hushed = each; silence = Math.min(1800000, 2 * silence); }
        }
      }
      before = performance.now(); // the time this took is not a late picture
    } else if (again && !trial && mode === "over") { // after a game a finer level gets a second chance: the machine may be quicker again (not while coarser levels are still being tried: that would mix up what was seen at each)
      again = false; take(level - 1); const ms = whole(); if (ms > 0.5 * beat || ms > 0.8 * (failed[level] || Infinity)) { if (failed[level]) failed[level] *= 1.1; take(level + 1); } before = performance.now(); // what failed before gets its chance after some more games
    }
  }
  function begin() { try { D = Draw.create(canvas, Table, Space, Shapes, { rest: () => View.rest(Table) }); if (!D) sorry(); } catch (err) { sorry(err); } dirty = true; laid = ""; drawn = 0; }
  // This machine cannot draw the table. Some cards say so only when a part is drawn for the first time.
  function sorry(err) { if (TEST && err) console.error(String(err)); D = null; toMenu(); $("#menu").hidden = true; $("#sorry").hidden = false; $("#sorry a").focus({ preventScroll: true }); }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); D = null; pause(); }); canvas.addEventListener("webglcontextrestored", begin);
  addEventListener("resize", () => { clearTimeout(layout.wait); layout.wait = setTimeout(layout, 120); });

  // With ?speed at the end of the address three lines at the lower edge (a fourth on a phone that can vibrate) say how the pictures come while playing, to look into a slow
  // phone: the last two seconds, this game, and what the screen and the drawing do. Nothing is sent anywhere.
  const meter = params.has("speed") && (() => {
    const box = document.createElement("pre"); box.style.cssText = "position:fixed;left:4px;bottom:4px;margin:0;padding:3px 6px;font:11px/14px monospace;color:#dfe8ff;background:rgba(0,0,0,0.7);pointer-events:none;z-index:9"; document.body.append(box);
    let part = [0, 0, 0, 0], game = part, number = 0, next = 0; const say = ([n, ms, late, longest]) => (n ? `${((1000 * n) / ms).toFixed(1)} a second, ${((100 * late) / n).toFixed(1)} of 100 late, longest ${Math.round(longest)} ms` : "-"); // pictures, their time, late ones, the longest
    return (gap, now) => {
      if (mode === "play" && gap < 250) { if (number !== settings.games) { number = settings.games; game = [0, 0, 0, 0]; } for (const a of [part, game]) { a[0]++; a[1] += gap; if (gap > 1.45 * (ease === 3 ? 2 : 1) * beat) a[2]++; a[3] = Math.max(a[3], gap); } }
      if (now > next) { next = now + 2000; box.textContent = `now:  ${say(part)}\ngame: ${say(game)}\nscreen ${Math.round(1000 / tick)} a second, level ${level}, ease ${ease}, ${canvas.width} by ${canvas.height}${CAN_BUZZ ? `\nvibration ${settings.buzz ? "on" : "off"}` : ""}`; part = [0, 0, 0, 0]; }
    };
  })();

  /* ---------- one picture ---------- */
  let before = 0, called = 0, overAt = 0;
  function frame(now) {
    requestAnimationFrame(frame); listen(now - called); called = now; if (settled && !dirty && now - before < least()) return;
    const gap = now - before, dt = Math.min(0.05, Math.max(0, gap / 1000)); before = now; if (settings.move) clock += dt;
    playTo(now); if (mode !== "pause") view.update(G, dt); sound.update(G); buzz(); panels(dt, now); words(); G.fx.length = 0;
    if (mode === "play" && G.phase === "over") { overAt ||= now; if (now - overAt > 1500) { overAt = 0; ended(); } } else if (mode !== "play") overAt = 0;
    if (tick && D) try { picture(now, gap); } catch (err) { if (D.gl.isContextLost()) D = null; else sorry(err); } // a lost context is given back, see begin
  }
  function picture(now, gap) {
    if (!D.able(!settled || LEVELS[level].quick)) return; if (!settled) settle(); else if (dirty) place(); if (!asking) pace(gap, now); change(now); if (asking) return; if (meter) meter(gap, now); D.ease(Math.min(2, ease)); D.frame(V, D.space.soft ? 20 : clock); if (++drawn === 2) canvas.classList.add("on");
  }
  for (const a of all(".home")) a.hidden = location.protocol === "file:"; // a copy on the disk has no vault above it
  layout(); begin(); requestAnimationFrame(frame); $("#play").focus({ preventScroll: true });
  if (TEST) window.__pin = { G, V, view, sound, settings, play, pause, resume, toMenu, layout, playTo, hand, get D() { return D; }, get mode() { return mode; }, get tick() { return tick; }, get beat() { return beat; }, get ease() { return ease; }, get clock() { return clock; }, cost, get level() { return level; }, set level(v) { level = v; laid = ""; dirty = true; }, LEVELS, get wide() { return wide; }, CAN_BUZZ, get plan() { return !!plan; }, get trial() { return trial ? { level: trial.level, seen: trial.seen.length } : null; } };
})();
