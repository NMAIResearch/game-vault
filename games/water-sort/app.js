(function () {
  'use strict';
  const C = window.WaterSort, levels = window.WaterSortLevels, WORDS = window.WaterSortWords;
  const $ = id => document.getElementById(id);
  const STORAGE = 'game-vault-water-sort-v1';
  const theme = window.WaterSortTheme;
  const canVibrate = typeof navigator.vibrate === 'function';
  const PULSE = {pour: 15, refused: 30, win: 45};
  const PULSE_GAP = 400;
  const MUSIC = {src: 'music/quiet-margins.mp3', title: 'Quiet Margins'};
  const colours = [
    {hex:'#7ebbd4', symbol:'●'},
    {hex:'#e79788', symbol:'▲'},
    {hex:'#e7c878', symbol:'◆'},
    {hex:'#b2a2d5', symbol:'■'},
    {hex:'#8cc3a2', symbol:'✚'},
    {hex:'#dba2be', symbol:'✦'},
    {hex:'#e7ad71', symbol:'≋'},
    {hex:'#79c9c5', symbol:'○'}
  ];
  let session = C.newSession(levels[0], 0), finished = new Set();
  let symbols = false, sound = false, selected = null, hinted = null;
  let busy = false, hintPending = false, revision = 0, audio = null;
  let saveAvailable = true, bootMessage = '', language = 'en', message = ['welcome'], saveMessage = 'stays';
  // The words of the language chosen; colour n by its name.
  const t = (key, ...about) => typeof WORDS[language][key] === 'function' ? WORDS[language][key](...about) : WORDS[language][key];
  const name = colour => WORDS[language].colours[colour];
  // Until the player chooses a language, it follows the vault page they came from, or else the browser. Whoever has played here in English stays with it.
  function firstLanguage(known, guessed = null) {
    try {
      const from = new URL(document.referrer), vault = new URL('../../', location.href);
      if (from.origin === vault.origin && from.pathname.startsWith(vault.pathname)) {
        const page = from.pathname.slice(vault.pathname.length);
        if (/^hu\/((index|rate)\.html)?$/.test(page)) return 'hu';
        if (/^((index|rate)\.html)?$/.test(page)) return 'en';
      }
    } catch (error) { /* No page before this one. */ }
    return guessed || (!known && /^hu\b/i.test(navigator.language || '') ? 'hu' : 'en');
  }
  let vibration = true, themeFallback = 'system', pulseTimer = 0, lastPulse = -Infinity, celebrationTimer = 0;
  let storedText = null;
  const player = $('music-player');
  let musicWanted = false, musicPlaying = false, musicAttempt = 0, musicUnavailable = false;
  let known = null; // the record as this page last read or wrote it; if the browser holds another one, a second tab has played on
  try { storedText = known = localStorage.getItem(STORAGE); }
  catch (error) {
    saveAvailable = false;
    bootMessage = 'noStorage';
  }
  // A language that was only guessed gives way to the vault page the player comes from next time (languageChosen: whether the button was pressed).
  let languageChosen = false;
  { const raw = parsed(storedText), kept = ['en', 'hu'].includes(raw?.language) ? raw.language : null;
    languageChosen = Boolean(kept) && raw.languageChosen !== false; language = languageChosen ? kept : firstLanguage(Boolean(storedText), kept); }
  if (storedText) {
    let raw = null;
    try { if (storedText.length < 600000) raw = JSON.parse(storedText); }
    catch (error) { /* An unreadable save does not make storage unavailable. */ }
    const progress = C.restoreProgress(raw, levels);
    const saved = C.restore(raw, levels);
    const settings = C.restoreSettings(raw);
    vibration = settings.vibration; themeFallback = settings.theme;
    if (progress) {
      finished = new Set(progress.finished); symbols = progress.symbols; sound = progress.sound;
    }
    if (saved) {
      session = saved.session;
      bootMessage = 'back';
    } else if (progress && raw.session === null) {
      bootMessage = 'limit';
    } else bootMessage = 'unread';
  }

  // A record that cannot be read whole is put aside, byte for byte, before anything is written over it. Where there is no room for that, it stays, and nothing is saved.
  // Whole: reading it gives back exactly what stands in it. Earlier versions wrote fewer preferences.
  function whole(raw) {
    const p = C.restoreProgress(raw, levels), s = C.restoreSettings(raw), as = (key, ...values) => [undefined, ...values].includes(raw[key]);
    return Boolean(p) && JSON.stringify([raw.finished, raw.symbols, raw.sound]) === JSON.stringify([p.finished, p.symbols, p.sound]) &&
      as('vibration', s.vibration) && as('theme', s.theme) && as('language', 'en', 'hu') && as('languageChosen', true, false) && (raw.session === null || Boolean(C.restore(raw, levels)));
  }
  let checked = null; // the last record that was written, found whole or put aside here: it is not read through again
  function putAside(text) {
    if (text === null || text === checked) return;
    if (whole(parsed(text))) { checked = text; return; }
    let key = STORAGE + ':unread';
    for (let n = 2; ![null, text].includes(localStorage.getItem(key)); n++) key = STORAGE + ':unread' + n;
    localStorage.setItem(key, text); checked = text;
  }

  // The preferences as this page last read or wrote them. What another tab has chosen since is taken over, unless it was changed here too.
  let themeKept = theme ? theme.choice() : themeFallback;
  const preferences = () => ({symbols, sound, vibration, themeKept, language, languageChosen});
  let agreed = preferences();
  function adopt(raw) {
    const mine = preferences(), settings = C.restoreSettings(raw), was = language;
    if (mine.symbols === agreed.symbols) symbols = raw.symbols === true;
    if (mine.sound === agreed.sound) sound = raw.sound === true;
    if (mine.vibration === agreed.vibration) vibration = settings.vibration;
    if (mine.themeKept === agreed.themeKept) themeKept = settings.theme; // seen here when the page is opened again
    if (mine.language === agreed.language && mine.languageChosen === agreed.languageChosen && ['en', 'hu'].includes(raw.language) && raw.languageChosen !== false) { language = raw.language; languageChosen = true; }
    if (language !== was) { translate(); renderMusic(); if (!busy) render(); }
  }

  function parsed(text) {
    try { return text && text.length < 600000 ? JSON.parse(text) : null; } catch (error) { return null; }
  }

  // Shows what another tab has saved since, so that both go on from the same place. True when the puzzle here is another one now. Moves that could not be saved here stay.
  let unsaved = false;
  function catchUp() {
    if (busy) return false;
    let text = null;
    try { text = localStorage.getItem(STORAGE); } catch (error) { return false; }
    if (text === null || text === known) return false;
    const raw = parsed(text), progress = C.restoreProgress(raw, levels), saved = C.restore(raw, levels);
    if (!progress) return false;
    known = text; progress.finished.forEach(level => finished.add(level));
    adopt(raw); agreed = preferences();
    // Where the puzzle is the same, the other tab has only changed a preference, and nothing here is disturbed.
    const other = !unsaved && saved && JSON.stringify(saved.session) !== JSON.stringify(session);
    if (other) { stopCelebration(); cancelHint(); $('restart-dialog').close(); selected = null; session = saved.session; say('elsewhere'); }
    render();
    return Boolean(other);
  }

  // A change of a preference (progress: false) leaves the puzzle as another tab has saved it since.
  function save(progress = true) {
    const resumeLimited = session.history.length >= 5000;
    try {
      const now = localStorage.getItem(STORAGE), raw = now !== known ? parsed(now) : null, other = C.restoreProgress(raw, levels);
      putAside(now);
      if (other) { other.finished.forEach(level => finished.add(level)); adopt(raw); }
      const theirs = !progress && !unsaved && other && C.restore(raw, levels);
      const text = JSON.stringify({version:1, session:theirs ? theirs.session : resumeLimited ? null : session, finished:[...finished], symbols, sound,
        vibration, theme: themeKept, language, languageChosen});
      localStorage.setItem(STORAGE, text); checked = text; if (!theirs) known = text; // else catchUp still has something to show
      saveAvailable = true; unsaved = false; agreed = preferences();
    } catch (error) { saveAvailable = false; unsaved ||= progress; }
    saveMessage = !saveAvailable ? 'unsaved' : resumeLimited ? 'tooLong' : 'saved';
    $('save-status').textContent = t(saveMessage);
  }

  // Names a sentence and what it is about, so that it can be said again in the other language. A colour is given as {colour}.
  function say(...what) { message = what; repeat(); }
  function repeat() { $('status').textContent = t(message[0], ...message.slice(1).map(x => typeof x === 'object' ? name(x.colour) : x)); }

  function translate() {
    document.documentElement.lang = language;
    document.querySelector('meta[name="description"]').content = t('description');
    document.querySelectorAll('[data-t]').forEach(node => { node.textContent = t(node.dataset.t); });
    document.querySelectorAll('[data-html]').forEach(node => { node.innerHTML = t(node.dataset.html); });
    document.querySelectorAll('[data-label]').forEach(node => node.setAttribute('aria-label', t(node.dataset.label)));
    document.querySelectorAll('[data-tip]').forEach(node => { node.title = t(node.dataset.tip); });
    $('back').setAttribute('href', language === 'hu' ? '../../hu/' : '../../');
    $('language').textContent = t('other'); $('language').lang = t('otherCode');
    labelLevels();
    $('save-status').textContent = t(saveMessage);
    repeat();
  }

  function labelLevels() { [...$('level-grid').children].forEach((button, i) => button.setAttribute('aria-label', t('levelLabel', i + 1, levels[i].colours, finished.has(i)))); }

  function cancelHint() {
    revision++; hinted = null; hintPending = false;
  }

  // One short pulse per game event, sent after the move has been handled. Pour and refused pulses closer than
  // PULSE_GAP to the previous pulse are dropped; the win pulse waits for the gap instead, rounded up a millisecond.
  function pulse(kind) {
    if (!canVibrate || !vibration) return;
    if (pulseTimer) { if (kind !== 'win') return; clearTimeout(pulseTimer); }
    const wait = kind === 'win' ? Math.max(0, Math.ceil(lastPulse + PULSE_GAP - performance.now()) + 1) : 0;
    pulseTimer = window.setTimeout(() => {
      pulseTimer = 0;
      const now = performance.now();
      if (!vibration || document.hidden || (kind !== 'win' && now - lastPulse < PULSE_GAP)) return;
      lastPulse = now;
      try { navigator.vibrate(PULSE[kind]); } catch (error) { /* Vibration is optional. */ }
    }, wait);
  }

  function stopPulses() {
    clearTimeout(pulseTimer); pulseTimer = 0;
    if (canVibrate && performance.now() - lastPulse < 100) {
      try { navigator.vibrate(0); } catch (error) { /* Vibration is optional. */ }
    }
  }

  // Droplets in the solved colours rise from the finished tubes once, then are removed; none with reduced motion.
  function celebrate() {
    stopCelebration();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = $('celebration'), frame = layer.getBoundingClientRect();
    const tubes = [...$('board').children].filter(button => C.complete(session.board[Number(button.dataset.tube)]));
    const each = Math.max(2, Math.min(4, Math.floor(18 / Math.max(1, tubes.length))));
    const drops = [];
    tubes.forEach((button, t) => {
      const glass = button.querySelector('.glass').getBoundingClientRect();
      const colour = colours[session.board[Number(button.dataset.tube)][0]].hex;
      for (let k = 0; k < each; k++) {
        const drop = document.createElement('span'), n = t * each + k;
        drop.className = 'droplet';
        drop.style.left = (glass.left - frame.left + glass.width * (k + 1) / (each + 1)) + 'px';
        drop.style.top = (glass.top - frame.top + 6) + 'px';
        drop.style.setProperty('--colour', colour);
        drop.style.setProperty('--drift', ((n * 37) % 41 - 20) + 'px');
        drop.style.animationDelay = ((n * 53) % 350) + 'ms';
        drops.push(drop);
      }
    });
    layer.append(...drops);
    $('win').classList.add('celebrate');
    celebrationTimer = window.setTimeout(stopCelebration, 1900);
  }

  function stopCelebration() {
    clearTimeout(celebrationTimer); celebrationTimer = 0;
    $('celebration').replaceChildren();
    $('win').classList.remove('celebrate');
  }

  function tone(victory = false) {
    if (!sound) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw new Error('Audio unavailable');
      if (!audio) audio = new Context();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const notes = victory ? [523.25,659.25,783.99] : [420,610];
      notes.forEach((frequency, i) => {
        const osc = audio.createOscillator(), gain = audio.createGain();
        const start = audio.currentTime + i * (victory ? .12 : .065);
        osc.type = 'sine'; osc.frequency.setValueAtTime(frequency, start);
        osc.frequency.exponentialRampToValueAtTime(frequency * .72, start + .19);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(.04, start + .015);
        gain.gain.exponentialRampToValueAtTime(.001, start + .23);
        osc.connect(gain); gain.connect(audio.destination);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); };
        osc.start(start); osc.stop(start + .25);
      });
    } catch (error) {
      sound = false; save(false); renderPreferences(); say('noSound');
    }
  }

  // The song plays once from the Music button, separate from the Sound tones, and its end turns the music off. Its
  // source is set on the first press, so nothing is downloaded before it; the choice lasts for this visit only.
  function renderMusic() {
    $('music').setAttribute('aria-pressed', String(musicWanted));
    $('music').innerHTML = '<span aria-hidden="true">♪</span> ' + t('music', musicWanted);
    $('music').title = t('musicTip', musicWanted, MUSIC.title);
    const line = $('music-title');
    const html = musicUnavailable ? t('musicMissing')
      : musicPlaying ? '<span aria-hidden="true">♪</span> ' + MUSIC.title : '';
    if (line.innerHTML !== html) line.innerHTML = html;
    line.hidden = !html;
  }

  function stopMusic(unavailable = false) {
    musicAttempt++; musicWanted = false; musicPlaying = false; musicUnavailable = unavailable;
    player.pause(); renderMusic();
  }

  function playMusic() {
    const attempt = ++musicAttempt;
    musicPlaying = false; renderMusic();
    if (player.error || player.getAttribute('src') !== MUSIC.src) player.src = MUSIC.src;
    const failed = () => { if (musicWanted && attempt === musicAttempt) stopMusic(true); };
    try { const pending = player.play(); if (pending) pending.catch(failed); } catch (error) { failed(); }
  }

  function toggleMusic() {
    if (musicWanted) { stopMusic(); return; }
    musicWanted = true; musicUnavailable = false; playMusic();
  }

  function renderPreferences() {
    document.body.classList.toggle('show-symbols', symbols);
    $('symbols').setAttribute('aria-pressed', String(symbols));
    $('sound').setAttribute('aria-pressed', String(sound));
    $('sound').innerHTML = '<span aria-hidden="true">♫</span> ' + t('sound', sound);
    $('vibration').hidden = !canVibrate;
    $('vibration').setAttribute('aria-pressed', String(vibration));
    $('vibration').innerHTML = '<span aria-hidden="true">∿</span> ' + t('vibration', vibration);
    $('theme').hidden = !theme;
    if (theme) {
      const target = theme.current() === 'day' ? 'night' : 'day';
      $('theme').innerHTML = '<span aria-hidden="true">' + (target === 'day' ? '☀' : '☾') + '</span> ' + t(target);
      $('theme').setAttribute('aria-label', t(target === 'day' ? 'toDay' : 'toNight'));
      $('theme').title = t(target === 'day' ? 'toDay' : 'toNight');
    }
  }

  function fillWater(water, tube) {
    water.replaceChildren();
    for (const colour of tube) {
      const layer = document.createElement('span');
      layer.className = 'liquid'; layer.style.setProperty('--colour', colours[colour].hex);
      const symbol = document.createElement('span');
      symbol.className = 'symbol'; symbol.textContent = colours[colour].symbol;
      layer.append(symbol); water.append(layer);
    }
  }

  function render() {
    const won = C.won(session.board);
    $('level-title').textContent = t('level', String(session.level + 1).padStart(2, '0'));
    $('chapter').textContent = t('chapters')[session.level < 8 ? 0 : session.level < 22 ? 1 : session.level < 36 ? 2 : 3];
    $('moves').textContent = session.moves;
    $('sorted').textContent = session.board.filter(C.complete).length;
    $('total').textContent = ' / ' + levels[session.level].colours;
    const board = $('board');
    board.classList.toggle('many', session.board.length > 5);
    while (board.children.length > session.board.length) board.lastElementChild.remove();
    session.board.forEach((tube, i) => {
      let button = board.children[i];
      if (!button) {
        button = document.createElement('button'); button.type = 'button';
        button.className = 'tube'; button.dataset.tube = i;
        button.innerHTML = '<span class="glass" aria-hidden="true"><span class="water"></span></span><span class="tube-number" aria-hidden="true"></span>';
        button.addEventListener('click', () => selectTube(i));
        board.append(button);
      }
      button.disabled = busy;
      button.classList.toggle('selected', selected === i);
      button.classList.toggle('complete', C.complete(tube));
      button.classList.toggle('empty', tube.length === 0);
      button.classList.toggle('hint-from', hinted?.[0] === i);
      button.classList.toggle('hint-to', hinted?.[1] === i);
      button.setAttribute('aria-pressed', String(selected === i));
      button.setAttribute('aria-label', t('tube', i + 1, tube.slice().reverse().map(name), C.complete(tube)));
      fillWater(button.querySelector('.water'), tube);
      button.querySelector('.tube-number').textContent = String(i + 1).padStart(2, '0');
    });
    $('undo').disabled = busy || !session.history.length;
    $('hint').disabled = busy || won || hintPending;
    $('hint').querySelector('span:not(.action-icon)').textContent = t(hintPending ? 'thinking' : 'hint');
    $('extra').disabled = busy || won || Boolean(session.extra);
    $('extra').querySelector('span:not(.action-icon)').textContent = t(session.extra ? 'spareAdded' : 'spare');
    $('restart-open').disabled = busy;
    $('levels-open').disabled = busy;
    $('next').disabled = busy;
    $('win').hidden = !won || busy;
    $('instructions').hidden = won && !busy;
    board.setAttribute('aria-describedby', won && !busy ? 'status' : 'instructions status');
    if (won) {
      $('win-title').textContent = t(session.level === levels.length - 1 ? 'wonLast' : 'won');
      $('win-detail').textContent = t('wonDetail', session.moves, levels[session.level].fewest, Boolean(session.extra));
      $('next').innerHTML = session.level === levels.length - 1 ? t('explore') + ' <span aria-hidden="true">▦</span>' : t('next') + ' <span aria-hidden="true">→</span>';
    }
    renderPreferences();
  }

  async function animatePour(from, to, colour, oldBoard) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
    const source = $('board').children[from].querySelector('.glass');
    const target = $('board').children[to].querySelector('.glass');
    const a = source.getBoundingClientRect(), b = target.getBoundingClientRect();
    const ghost = source.cloneNode(true); ghost.classList.add('pour-ghost');
    Object.assign(ghost.style, {left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',opacity:'1'});
    const waterHeight = source.querySelector('.water').getBoundingClientRect().height;
    ghost.querySelector('.water').style.height = waterHeight + 'px';
    const angle = b.left >= a.left ? 68 : -68;
    const radians = angle * Math.PI / 180;
    const x = b.left + b.width / 2 - a.width / 2 - Math.sin(radians) * a.height * .3;
    const y = b.top - 22 - a.height * .3 * (1 - Math.cos(radians));
    const translate = 'translate(' + (x-a.left) + 'px,' + (y-a.top) + 'px) rotate(' + angle + 'deg)';
    const stream = document.createElement('span'); stream.className = 'pour-stream';
    Object.assign(stream.style, {left:(b.left+b.width/2-2)+'px',top:(b.top-22)+'px',height:(b.height+14-oldBoard[to].length*waterHeight/4)+'px',background:colours[colour].hex});
    $('pour-layer').append(ghost,stream); source.style.opacity = '.16';
    const movement = ghost.animate([{transform:'none',offset:0},{transform:translate,offset:.28},{transform:translate,offset:.7},{transform:'none',offset:1}],{duration:700,easing:'ease-in-out'});
    const flow = stream.animate([{opacity:0,offset:0},{opacity:0,offset:.28},{opacity:.85,offset:.34},{opacity:.85,offset:.64},{opacity:0,offset:.72},{opacity:0,offset:1}],{duration:700});
    const mid = window.setTimeout(() => {
      fillWater(ghost.querySelector('.water'), session.board[from]);
      render();
    },390);
    try { await Promise.all([movement.finished,flow.finished]); }
    catch (error) { /* Cancellation leaves the committed board intact. */ }
    finally { clearTimeout(mid); ghost.remove();stream.remove();source.style.opacity=''; }
  }

  async function selectTube(index) {
    if (busy) return;
    if (catchUp()) return; // the board has just changed under the finger
    if (C.won(session.board)) { say('allSorted'); return; }
    const tube = session.board[index];
    if (selected === null) {
      if (!tube.length) { say('chooseFull'); return; }
      cancelHint(); selected = index; render();
      say('selected', index + 1, {colour: tube.at(-1)}); return;
    }
    if (selected === index) { selected = null; cancelHint(); render();say('cleared');return; }
    const from = selected, oldBoard = session.board, count = C.amount(oldBoard, from, index);
    const next = C.step(session, from, index);
    if (!next) {
      const button = $('board').children[index];button.classList.remove('invalid');void button.offsetWidth;button.classList.add('invalid');
      say(tube.length === 4 ? 'full' : 'mismatch');
      pulse('refused');return;
    }
    const colour = oldBoard[from].at(-1);
    const returnFocus = document.activeElement === $('board').children[index];
    cancelHint(); selected = null; session = next; busy = true;
    if (C.won(session.board)) finished.add(session.level);
    save(); tone(C.won(session.board));
    $('board').querySelectorAll('button').forEach(b => { b.disabled = true; });
    ['undo','hint','extra','restart-open','levels-open'].forEach(id => { $(id).disabled=true; });
    if (!C.won(session.board)) pulse('pour');
    try { await animatePour(from,index,colour,oldBoard); }
    finally {
      busy = false; render();
      if (returnFocus && (document.activeElement === document.body || document.activeElement === $('board').children[index])) {
        (C.won(session.board) ? $('next') : $('board').children[index]).focus({preventScroll:true});
      }
      if (C.won(session.board)) say('complete'); else say('poured', count, {colour});
      if (C.won(session.board)) {
        showWin(); celebrate(); pulse('win');
      }
      catchUp(); // what another tab has saved during the pour
    }
  }

  const glide = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  function showWin() { $('win').scrollIntoView({block:'nearest', behavior:glide()}); }

  function startLevel(index) {
    stopCelebration(); cancelHint(); selected = null; session = C.newSession(levels[index],index);
    render();save();say('fresh');
    $('board').children[0].focus({preventScroll:true});
    $('board').children[0].scrollIntoView({block:'nearest', behavior:glide()});
  }

  function openDialog(id) {
    if (busy) return;
    stopCelebration();cancelHint();render();
    if (id === 'levels-dialog') {
      const grid = $('level-grid');grid.replaceChildren();
      levels.forEach((level, i) => {
        const button = document.createElement('button');button.type='button';button.textContent=String(i+1).padStart(2,'0');
        button.className = (i===session.level?'current ':'') + (finished.has(i)?'finished':'');
        if (i===session.level) button.setAttribute('aria-current','true');
        button.addEventListener('click',()=>{$('levels-dialog').close();startLevel(i);});grid.append(button);
      });
      labelLevels();
    }
    $(id).showModal();
  }

  async function hint() {
    if (busy || hintPending || C.won(session.board)) return;
    const returnFocus = document.activeElement === $('hint');
    cancelHint();selected=null;hintPending=true;
    const token=revision;render();say('searching');
    const focusTarget = returnFocus ? $('board').children[0] : null;
    if (focusTarget) focusTarget.focus({preventScroll:true});
    let path=null;
    let checkpoint=C.copy(levels[session.level].board);
    const known=levels[session.level].solution;
    for(let i=0;i<known.length;i++) {
      if(C.same(checkpoint,session.board)){path=known.slice(i);break;}
      checkpoint=C.pour(checkpoint,...known[i]);
    }
    let result;
    if (!path) {
      const iterator=C.search(session.board,40000);
      let step;
      do {
        await new Promise(resolve=>setTimeout(resolve,0));
        if (token!==revision) return;
        step=iterator.next();
      } while(!step.done);
      result=step.value;path=result.path;
    }
    if (token!==revision) return;
    hintPending=false;
    if(path?.length){
      hinted=path[0];selected=path[0][0];render();
      if (focusTarget && document.activeElement === focusTarget) $('board').children[path[0][0]].focus({preventScroll:true});
      say('tryThis',path[0][0]+1,path[0][1]+1);
    }else{
      render();
      say(result?.status==='unsolvable'?'dead':'noHint',Boolean(session.extra));
    }
  }

  $('undo').addEventListener('click',()=>{
    if(busy||catchUp())return;
    const previous=C.undo(session);if(!previous)return;
    const returnFocus = document.activeElement === $('undo');
    const panelHadFocus = Boolean(document.activeElement?.closest('.game-panel'));
    stopCelebration();cancelHint();selected=null;session=previous;render();save();say('undone');
    const focusNow = document.activeElement;
    if (panelHadFocus && ((returnFocus && $('undo').disabled) || !focusNow || focusNow === document.body ||
        !focusNow.isConnected || !focusNow.getClientRects().length)) $('board').children[0].focus({preventScroll:true});
  });
  $('extra').addEventListener('click',()=>{
    if(busy||catchUp())return;const next=C.addTube(session);if(!next)return;
    const returnFocus = document.activeElement === $('extra');
    cancelHint();selected=null;session=next;render();save();say('spareReady');
    if (returnFocus) $('board').lastElementChild.focus({preventScroll:true});
  });
  $('hint').addEventListener('click',hint);
  $('next').addEventListener('click',()=>{if(!busy){if(session.level===levels.length-1)openDialog('levels-dialog');else startLevel(session.level+1);}});
  $('help-open').addEventListener('click',()=>openDialog('help'));
  $('levels-open').addEventListener('click',()=>openDialog('levels-dialog'));
  $('restart-open').addEventListener('click',()=>{if(!catchUp())openDialog('restart-dialog');});
  $('restart-confirm').addEventListener('click',()=>{if(catchUp())return;$('restart-dialog').close();startLevel(session.level);});
  document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.close).close()));
  $('language').addEventListener('click',()=>{language=language==='en'?'hu':'en';languageChosen=true;translate();render();renderMusic();save(false);});
  $('symbols').addEventListener('click',()=>{symbols=!symbols;renderPreferences();save(false);});
  $('sound').addEventListener('click',()=>{sound=!sound;renderPreferences();save(false);if(sound)tone();});
  $('music').addEventListener('click',toggleMusic);
  player.addEventListener('playing',()=>{if(!musicWanted){player.pause();return;}musicPlaying=true;renderMusic();});
  player.addEventListener('pause',()=>{musicPlaying=false;renderMusic();});
  player.addEventListener('ended',()=>{if(musicWanted)stopMusic();});
  player.addEventListener('error',()=>{if(player.error&&musicWanted)stopMusic(true);});
  $('vibration').addEventListener('click',()=>{vibration=!vibration;if(!vibration)stopPulses();renderPreferences();save(false);});
  $('theme').addEventListener('click',()=>{if(!theme)return;theme.toggle();themeKept=theme.choice();renderPreferences();save(false);});
  if(theme)theme.follow(renderPreferences);
  document.addEventListener('keydown',event=>{
    if(document.querySelector('dialog[open]')||event.altKey||event.ctrlKey||event.metaKey||event.repeat)return;
    if(event.target.isContentEditable || event.target.closest('input,textarea,select,[role="textbox"]'))return;
    const key=event.key.toLowerCase();
    if(key==='escape'){cancelHint();selected=null;render();say('cleared');}
    else if(['u','h','r'].includes(key) && event.target.closest('.game-panel')){
      event.preventDefault();$(key==='u'?'undo':key==='h'?'hint':'restart-open').click();
    } else if(event.target.dataset.tube!==undefined&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();const delta=event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1;
      $('board').children[(Number(event.target.dataset.tube)+delta+session.board.length)%session.board.length].focus();
    }
  });
  // Every move and every choice is saved when it is made, so leaving the page saves nothing.
  window.addEventListener('storage',event=>{if(event.key===STORAGE)catchUp();});
  window.addEventListener('pageshow',event=>{if(event.persisted)catchUp();});
  window.addEventListener('pagehide',()=>{stopPulses();if(audio)audio.suspend().catch(()=>{});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPulses();if(audio)audio.suspend().catch(()=>{});}else catchUp();});
  if(C.won(session.board))finished.add(session.level);
  saveMessage=saveAvailable?'stays':'unsaved';
  translate();render();renderMusic();
  if(bootMessage)say(bootMessage);
  if(C.won(session.board))showWin();
})();
