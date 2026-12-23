(function () {
  'use strict';
  const C = window.Crossword;
  const puzzles = window.CROSSWORD_PUZZLES;
  const $ = id => document.getElementById(id);
  const PREFS = C.PREFIX + 'preferences:v1';
  const ZOOM_KEY = C.PREFIX + 'zoom:v1';
  const ROOM_KEY = C.PREFIX + 'room:v1';
  const ZOOM_LEVELS = ['overview', 'compact', 'reading'];
  const PLAYLIST = [
    { src: 'music/beautiful-interference.mp3', title: 'Beautiful Interference' },
    { src: 'music/csillagosveny.mp3', title: 'Csillagösvény' },
    { src: 'music/hangsulyvaltas.mp3', title: 'Hangsúlyváltás' }
  ];
  const strings = {
    hu: {
      title: 'Keresztrejtvény', vault: 'Játék Széf', eyebrow: 'A JÁTÉKOS MELLÉKLET', edition: 'KIS SZÜNET',
      subtitle: 'Egy kis csend. Egy jó rejtvény.', how: 'Hogyan játsszak?', skip: 'Ugrás a rejtvényhez',
      puzzle: 'Rejtvény', puzzleNav: 'Rejtvényválasztó', previousPuzzle: 'Előző rejtvény', nextPuzzle: 'Következő rejtvény',
      easy: 'Könnyű', medium: 'Közepes', overview: 'Áttekintés', compact: 'Közepes', reading: 'Olvasóméret',
      zoomOut: 'Kicsinyítés', zoomIn: 'Nagyítás', zoomLabel: 'Rácsméret', backToPage: '← Vissza a laphoz',
      musicPlay: 'Zene indítása', musicPause: 'Zene szüneteltetése', musicUnavailable: 'A zene most nem játszható le. Újrapróbáláshoz nyomd meg a zenegombot.',
      musicCredit: 'Zene: az NMAI Research Beautiful Interference, Csillagösvény és Hangsúlyváltás című dalai, Suno standard v6 Pro modellel generálva. A felvételek licence: CC BY-NC 4.0.',
      dayEdition: 'NAPPALI KIADÁS', nightEdition: 'ÉJSZAKAI KIADÁS',
      guide: 'Koppints a szürke meghatározásra. A nyíl után írd a választ.',
      guideClue: 'Meghatározás', guideWrite: 'Ide írsz', guidePhrase: 'Megfejtés, számsorrendben',
      panHint: 'Húzd a rácsot a többi mezőhöz. A sávban a teljes meghatározás látszik.',
      across: 'Vízszintes', down: 'Függőleges', cells: 'mező', switchDirection: 'Másik szó a kereszteződésben',
      solution: 'A rejtett megfejtés', phraseHelp: 'A számozott, árnyalt mezők betűit olvasd számsorrendben.',
      solved: 'Megfejtetted!', solvedMark: 'megfejtve', another: 'Jöhet a következő →', yourPencil: 'A ceruzád mellé',
      check: 'Ellenőrzés', revealLetter: 'Egy betű', revealWord: 'A teljes szó', clear: 'Újrakezdés',
      allClues: 'Minden meghatározás', note: 'Nincs időmérő. Csak te, a betűk és egy kis kíváncsiság.',
      keyboard: 'Betűk', keyboardLabel: 'Képernyő-billentyűzet', hideKeys: 'Elrejtés', showKeys: 'Billentyűzet',
      multiKeys: 'CS, GY, SZ… egy mezőbe', prevWord: '‹ Előző szó', nextWord: 'Következő ›', advance: 'Tovább →', largerGrid: 'Nagyobb rács', largerKeys: 'Nagyobb gombok',
      privacy: 'A haladásod ezen az eszközön marad.', care: 'Karbantartás: Claude Opus 5.6, 2026. december', close: 'Bezárás',
      clearTitle: 'Újrakezded ezt a rejtvényt?', clearBody: 'Csak ennek a rejtvénynek a betűi és segítségjelölései törlődnek. A többi rejtvény megmarad.',
      cancel: 'Mégse', clearConfirm: 'Igen, újrakezdem',
      help1: 'Koppints egy üres mezőre, és gépeld be a betűt. A nyilas mezőkben rövid meghatározás van; a teljes szöveg a rács feletti sávban jelenik meg. A válasz a nyíl utáni mezőben kezdődik, jobbra vagy lefelé halad.',
      help2: 'A CS, DZ, DZS, GY, LY, NY, SZ, TY és ZS egy-egy mezőt foglal. Gépeld sorban a betűiket, időkorlát nélkül, vagy használd a külön gombjaikat. Ha egy összetett betű betűit külön mezőbe szánod, nyomj köztük szóközt. Például: S, Z → SZ egy mezőben; S, szóköz, Z → két mező.',
      help3: 'Az ékezetes és ékezet nélküli bevitel is jó: például O helyett Ó, Ö vagy Ő is elfogadható. A megfejtés végén az eredeti írásmód jelenik meg.',
      help4: 'Az Ellenőrzés felkiáltójellel jelöli a hibás betűket, a helyes választ nem írja be. Az Egy betű és A teljes szó segítséget ad; a megadott mezőket kis sarokjel mutatja. Az Újrakezdés megerősítést kér.',
      help5: 'A számozott, szürke mezők adják a rejtett kifejezést. Olvasd őket számsorrendben; alul összegyűjtve is láthatók. A játék akkor gratulál, ha a teljes rács helyes. Telefonon egy mezőre koppintva a meghatározás, a rács és a billentyűzet együtt látszik. A betűk alatt választhatsz a nagyobb rács és a nagyobb gombok között. A Vissza a laphoz gombbal éred el a többi vezérlőt. A − és + gombbal három rácsméret közül választhatsz; a kezdőméret a középső. Az Áttekintés az egész rácsot mutatja. Ha a szöveg túl kicsi lenne vagy nem férne el, csak a szürke mező és a nyíl látszik. Koppints rá vagy a szóra: a teljes meghatározás a felső sávban olvasható. A rács húzással mozgatható.',
      helpKeyboard: 'Billentyűzettel: nyilak = mozgás a rácsban; Enter = másik szó a kereszteződésben; szóköz = következő mező; Home / End = a szó eleje / vége; Backspace = törlés; Delete = a kijelölt mező törlése. A Tab szabadon kilép a rácsból. A Minden meghatározás listából is választhatsz szót.',
      helpStorage: 'Automatikus mentés ebben a böngészőben. Másik eszközre nem kerül át. A böngésző adatainak törlése vagy a privát ablak bezárása elveszítheti a mentést. Ha nem lehet menteni, figyelmeztetés jelenik meg; a játék akkor is folytatható.',
      gridInstructions: 'A nyilakkal lépkedhetsz. Enter: másik szó a kereszteződésben. Szóköz: következő mező. Tab: kilépés a rácsból.',
      grid: 'Rejtvényrács', row: 'sor', column: 'oszlop', empty: 'üres', wrong: 'hibás', revealed: 'segítséggel megadva',
      shadeNumber: 'megfejtésbetű', backspace: 'Betű törlése', keyLabel: 'Betű', dark: 'Éjszakai kiadás', light: 'Nappali kiadás',
      saved: '✓ Mentve ebben a böngészőben', cannotSave: 'A mentés nem érhető el. Az új betűk csak a lap bezárásáig maradnak meg.',
      corrupt: 'A régi mentés nem olvasható ehhez a rejtvényhez. Üres rács nyílt meg.',
      intro: 'Koppints egy meghatározásra vagy egy fehér mezőre.', composeHint: 'Szóköz: következő mező · Enter: irányváltás',
      composing: 'Folytatható', separate: 'Külön betűhöz: szóköz.',
      letterGiven: 'Egy betű megadva. A kis sarokjel mutatja a segítséget.', wordGiven: 'A kijelölt szó megadva.',
      cleared: 'Üres rács, új kezdet.', noErrors: 'A beírt betűk jók.', allCorrect: 'Minden betű helyes!',
      wrongCount: 'Hibás mezők', emptyCount: 'Üres mezők', filled: 'kitöltve', hintsUsed: 'Segítséggel jelölt mezők',
      noHints: 'Minden mezőt segítségjel nélkül töltöttél ki.', confirmed: 'A teljes rács helyes.'
    },
    en: {
      title: 'Arrowwords', vault: 'Game Vault', eyebrow: 'THE PUZZLE SUPPLEMENT', edition: 'A LITTLE PAUSE',
      subtitle: 'A quiet moment. A good puzzle.', how: 'How to play', skip: 'Skip to the puzzle',
      puzzle: 'Puzzle', puzzleNav: 'Choose a puzzle', previousPuzzle: 'Previous puzzle', nextPuzzle: 'Next puzzle',
      easy: 'Easy', medium: 'Medium', overview: 'Overview', compact: 'Compact', reading: 'Reading size',
      zoomOut: 'Zoom out', zoomIn: 'Zoom in', zoomLabel: 'Grid size', backToPage: '← Back to page',
      musicPlay: 'Play music', musicPause: 'Pause music', musicUnavailable: 'Music is unavailable. Press the music button to try again.',
      musicCredit: 'Music: Beautiful Interference, Csillagösvény and Hangsúlyváltás by NMAI Research, generated with Suno standard v6 Pro. Recordings licensed CC BY-NC 4.0.',
      dayEdition: 'DAY EDITION', nightEdition: 'NIGHT EDITION',
      guide: 'Choose a grey clue. Write its answer after the arrow.',
      guideClue: 'Clue', guideWrite: 'Write here', guidePhrase: 'Shaded numbers spell the phrase',
      panHint: 'Pan the grid to see more cells. Read the full clue in the bar above.',
      across: 'Across', down: 'Down', cells: 'cells', switchDirection: 'Switch word at this crossing',
      solution: 'The hidden phrase', phraseHelp: 'Read the numbered shaded cells in numerical order.',
      solved: 'You solved it!', solvedMark: 'solved', another: 'Try the next puzzle →', yourPencil: 'Beside your pencil',
      check: 'Check', revealLetter: 'Reveal letter', revealWord: 'Reveal word', clear: 'Start again',
      allClues: 'All the clues', note: 'No ticking clock. Just you, the letters and a little curiosity.',
      keyboard: 'Letters', keyboardLabel: 'On-screen keyboard', hideKeys: 'Hide', showKeys: 'Show keyboard',
      multiKeys: 'CS, GY, SZ… in one cell', prevWord: '‹ Previous', nextWord: 'Next word ›', advance: 'Next cell →', largerGrid: 'Larger grid', largerKeys: 'Larger keys',
      privacy: 'Your progress stays on this device.', care: 'Looked after by Claude Opus 5.6, December 2026', close: 'Close',
      clearTitle: 'Start this puzzle again?', clearBody: 'Only the letters and hint marks in this puzzle will be cleared. Your other puzzles will stay as they are.',
      cancel: 'Cancel', clearConfirm: 'Yes, start again',
      help1: 'Select an empty cell and type a letter. The arrow cells contain short clues; the full clue appears in the bar above the grid. Each answer starts immediately after its arrow and runs right or down.',
      help2: 'English puzzles use one letter per cell. Hungarian puzzles also use CS, DZ, DZS, GY, LY, NY, SZ, TY and ZS as single cells. In Hungarian, type those letters in sequence without a time limit, or use their dedicated keys. Use Space between letters that would otherwise combine but belong in separate cells.',
      help3: 'Letters with or without accents count as matches. For example, O, Ó, Ö and Ő are treated alike. The final phrase is shown with its original spelling.',
      help4: 'Check marks incorrect letters with an exclamation mark without entering the answer. Reveal letter and Reveal word add help; small corner marks identify revealed cells. Start again asks for confirmation.',
      help5: 'The numbered grey cells spell a hidden phrase. Read them in numerical order; they are also collected below the grid. The whole grid must be correct before the puzzle is confirmed. On a phone, tapping a cell brings the clue, grid and keyboard into one view. Below the letters you can choose between a larger grid and larger keys. Back to page returns to the other controls. Use − and + to choose from three grid sizes, starting at Compact. Overview shows the whole grid. If text would be too small or would not fit, the grey clue cell shows only its arrow. Tap it or its word to read the full clue in the bar above. Pan the grid to see more cells.',
      helpKeyboard: 'Keyboard: arrows = move around the grid; Enter = switch word at a crossing; Space = next cell; Home / End = start / end of the word; Backspace = erase; Delete = erase the selected cell. Tab leaves the grid freely. You can also select a word from All the clues.',
      helpStorage: 'Progress saves automatically in this browser. It does not move between devices. Clearing browser data or closing a private window may remove saves. If saving is unavailable, a warning appears; you can still play.',
      gridInstructions: 'Use arrow keys to move. Enter switches word at a crossing. Space moves to the next cell. Tab leaves the grid.',
      grid: 'Crossword grid', row: 'row', column: 'column', empty: 'empty', wrong: 'incorrect', revealed: 'revealed',
      shadeNumber: 'phrase letter', backspace: 'Erase letter', keyLabel: 'Letter', dark: 'Night edition', light: 'Day edition',
      saved: '✓ Saved in this browser', cannotSave: 'Saving is unavailable. New letters will only last until you close this page.',
      corrupt: 'The old save could not be read for this puzzle. A blank grid was opened.',
      intro: 'Choose a clue or a white cell to begin.', composeHint: 'Space: next cell · Enter: switch direction',
      composing: 'Continue with', separate: 'For a separate letter, press Space.',
      letterGiven: 'One letter revealed. A small corner mark shows the help.', wordGiven: 'The selected word has been revealed.',
      cleared: 'A clean grid, a fresh start.', noErrors: 'The letters entered are correct.', allCorrect: 'Every letter is correct!',
      wrongCount: 'Incorrect cells', emptyCount: 'Empty cells', filled: 'filled', hintsUsed: 'Cells marked as revealed',
      noHints: 'Every cell is filled without a reveal mark.', confirmed: 'The whole grid is correct.'
    }
  };
  // On a first visit the language follows the vault page the player came from, or else the browser; a choice once made is kept.
  function firstLanguage(guessed) {
    try {
      const from = new URL(document.referrer), vault = new URL('../../', location.href);
      if (from.origin === vault.origin && from.pathname.startsWith(vault.pathname)) {
        const page = from.pathname.slice(vault.pathname.length);
        if (/^hu\/((index|rate)\.html)?$/.test(page)) return 'hu';
        if (/^((index|rate)\.html)?$/.test(page)) return 'en';
      }
    } catch { /* No page before this one. */ }
    return guessed || (/^hu\b/i.test(navigator.language || '') ? 'hu' : 'en');
  }
  let storage;
  try { storage = window.localStorage; } catch { storage = null; }
  const prefRead = C.readStorage(storage, PREFS);
  const raw = prefRead.value;
  // A language that was only guessed gives way to the vault page the player comes from next time (languageChosen: whether a button was pressed).
  const kept = ['hu', 'en'].includes(raw?.language) ? raw.language : null, chosen = Boolean(kept) && raw.languageChosen !== false;
  const prefs = { language: chosen ? kept : firstLanguage(kept), languageChosen: chosen,
    theme: ['light', 'dark'].includes(raw?.theme) ? raw.theme : 'system',
    last: { hu: typeof raw?.last?.hu === 'string' ? raw.last.hu : 'hu-01', en: typeof raw?.last?.en === 'string' ? raw.last.en : 'en-01' } };
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let game, currentLanguage = prefs.language, nodes = [], phraseNodes = [], clueNodes = [], listNodes = [];
  let keysVisible = true, saveOK = prefRead.ok, completedBefore = false;
  const smallScreen = window.matchMedia('(max-width: 1100px)');
  const zoomRead = C.readStorage(storage, ZOOM_KEY);
  let zoom = ZOOM_LEVELS.includes(zoomRead.value) ? zoomRead.value : smallScreen.matches ? 'compact' : 'reading';
  let playing = false;
  // On phones: which of the two gets more room. Until the player chooses, it is shared as it always was.
  const roomRead = C.readStorage(storage, ROOM_KEY);
  let room = ['grid', 'keys'].includes(roomRead.value) ? roomRead.value : '';
  const player = $('music-player');
  let musicWanted = false, musicPlaying = false, musicIndex = 0, musicAttempt = 0, musicUnavailable = false;
  const failedTracks = new Set();
  const t = key => strings[currentLanguage][key];
  const text = (node, value) => { if (node.textContent !== value) node.textContent = value; };
  function notice(message, error = false) { text($('feedback'), message); $('feedback').classList.toggle('error', error); }
  function saveStatus() {
    text($('save-status'), t(saveOK ? 'saved' : 'cannotSave'));
    $('save-status').classList.toggle('error', !saveOK);
  }
  // What the browser cannot keep stays in memory until the page is closed, so that changing puzzles loses nothing.
  const unkept = new Map();
  // The letters of each puzzle as this page last read or wrote them. What differs from that in the browser was changed in another tab.
  const seen = new Map();
  let spoilt = false; // the save of this puzzle could not be read: it stays until there is a letter to keep, or the player starts again
  function readPuzzle(p) {
    const key = C.keyFor(p);
    return unkept.has(key) ? { ok: true, value: unkept.get(key).serialise() } : C.readStorage(storage, key);
  }
  // Takes in the letters another tab has written or cleared since. Where both changed the same cell, the letter written here stands.
  function join(key, g) {
    const theirs = new C.Game(g.puzzle, C.readStorage(storage, key).value), before = seen.get(key) || [];
    if (theirs.restoreStatus !== 'restored') return;
    theirs.values.forEach((value, i) => {
      const was = before[i] || '';
      if (value === was || g.values[i] !== was) return;
      g.values[i] = value; g.errors.delete(i); g.revealed.delete(i);
      if (theirs.revealed.has(i)) g.revealed.add(i);
      if (i === g.cell) g.pending = null;
    });
    seen.set(key, theirs.values);
  }
  // Writes this puzzle and every one that could not be kept before; true when nothing is left over.
  function writePuzzle() {
    if (spoilt && !game.filled) return !unkept.size;
    spoilt = false;
    unkept.set(C.keyFor(game.puzzle), game);
    for (const [key, g] of unkept) {
      join(key, g);
      if (C.writeStorage(storage, key, g.serialise())) { unkept.delete(key); seen.set(key, g.values.slice()); }
    }
    return !unkept.size;
  }
  const isSolved = p => {
    try { return (p.id === game.puzzle.id ? game : new C.Game(p, readPuzzle(p).value)).complete; } catch { return false; }
  };
  // What was chosen (colours, size of the grid, larger grid or keys) and could not be kept is tried again each time something is saved.
  const owed = new Set();
  function writeChoices(...keys) {
    const values = { [PREFS]: prefs, [ZOOM_KEY]: zoom, [ROOM_KEY]: room };
    for (const key of new Set([...keys, ...owed])) C.writeStorage(storage, key, values[key]) ? owed.delete(key) : owed.add(key);
    return !owed.size;
  }
  function save() { const letters = writePuzzle(); saveOK = writeChoices() && letters; saveStatus(); }
  function savePrefs(key = PREFS) { saveOK = writeChoices(key) && !unkept.size; saveStatus(); }
  function applyTheme() {
    const dark = prefs.theme === 'dark' || prefs.theme === 'system' && systemTheme.matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('theme').setAttribute('aria-label', t(dark ? 'light' : 'dark'));
    $('theme').title = t(dark ? 'light' : 'dark');
    text($('edition-label'), t(dark ? 'nightEdition' : 'dayEdition'));
  }
  function labels() {
    document.documentElement.lang = currentLanguage === 'hu' ? 'hu' : 'en-GB';
    document.title = t('title') + ' | Game Vault';
    document.querySelector('meta[name="description"]').content = t('subtitle');
    document.querySelectorAll('[data-text]').forEach(node => text(node, t(node.dataset.text)));
    $('vault-link').setAttribute('href', currentLanguage === 'hu' ? '../../hu/' : '../../');
    $('lang-hu').setAttribute('aria-pressed', String(currentLanguage === 'hu'));
    $('lang-en').setAttribute('aria-pressed', String(currentLanguage === 'en'));
    for (const [id, key] of [['puzzle-nav', 'puzzleNav'], ['previous-puzzle', 'previousPuzzle'], ['next-puzzle', 'nextPuzzle'],
      ['board-panel', 'puzzle'], ['grid', 'grid'], ['keyboard-panel', 'keyboardLabel'], ['switch-direction', 'switchDirection']]) $(id).setAttribute('aria-label', t(key));
    $('switch-direction').title = t('switchDirection');
    $('multigraphs').hidden = currentLanguage !== 'hu';
    text($('keyboard-toggle'), t(keysVisible ? 'hideKeys' : 'showKeys'));
    zoomLabels(); roomLabel(); musicLabels();
    applyTheme();
  }
  // The list of puzzles, with a tick for each one that is solved in this browser.
  function picker() {
    $('puzzle').replaceChildren(...puzzles.filter(p => p.lang === currentLanguage).map((p, i) => {
      const option = document.createElement('option'); option.value = p.id;
      option.textContent = String(i + 1).padStart(2, '0') + ' · ' + p.title + (isSolved(p) ? ' · ✓ ' + t('solvedMark') : '');
      option.selected = p.id === game.puzzle.id; return option;
    }));
  }
  function loadPuzzle(id, language = currentLanguage) {
    currentLanguage = language;
    prefs.language = language;
    const group = puzzles.filter(p => p.lang === language);
    const puzzle = group.find(p => p.id === id) || group[0];
    prefs.last[language] = puzzle.id;
    const saved = readPuzzle(puzzle);
    game = new C.Game(puzzle, saved.value);
    completedBefore = game.complete;
    spoilt = !saved.ok && saved.reason === 'corrupt' || game.restoreStatus === 'invalid';
    if (!unkept.has(C.keyFor(puzzle))) seen.set(C.keyFor(puzzle), game.values.slice());
    labels();
    picker();
    text($('edition-number'), puzzle.id.slice(-2));
    text($('difficulty'), t(puzzle.difficulty));
    text($('phrase-hint'), puzzle.hint);
    buildGrid(); buildPhrase(); buildKeyboard(); buildClueList();
    render(); sizeGrid(); keepCellInView();
    notice(spoilt ? t('corrupt') : t('intro'));
    savePrefs(); // looking at a puzzle writes only the preferences
  }
  function zoomLabels() {
    const at = ZOOM_LEVELS.indexOf(zoom);
    $('grid-scroll').dataset.zoom = zoom;
    $('zoom-out').disabled = at === 0;
    $('zoom-in').disabled = at === ZOOM_LEVELS.length - 1;
    $('zoom-controls').setAttribute('aria-label', t('zoomLabel'));
    for (const [id, label] of [['zoom-out', 'zoomOut'], ['zoom-in', 'zoomIn']]) {
      $(id).setAttribute('aria-label', t(label)); $(id).title = t(label);
    }
    text($('zoom-label'), t(zoom));
  }
  function sizeGrid() {
    if (!game) return;
    const scroll = $('grid-scroll'), p = game.puzzle;
    const width = Math.max(1, scroll.clientWidth - 5);
    const fit = Math.min(width / p.width, smallScreen.matches ? Math.max(1, scroll.clientHeight - 5) / p.height : Infinity);
    const cell = zoom === 'overview' ? Math.min(42, fit) : zoom === 'compact' ? 54 : Math.max(60, smallScreen.matches ? 60 : width / p.width);
    $('grid').style.setProperty('--cell-size', cell + 'px');
    scroll.dataset.clueText = cell < 48 ? 'hidden' : 'fit';
    for (const button of clueNodes) {
      const label = button.querySelector('.clue-text');
      label.hidden = cell < 48;
      if (label.hidden) continue;
      const split = button.parentElement.classList.contains('split');
      let font = zoom === 'compact' ? (split ? 10 : 11) : (split ? 11.5 : 13);
      button.style.setProperty('--clue-font-size', font + 'px');
      // Measure visible type with the current font, including its authored optional hyphens.
      const fits = () => {
        const b = button.getBoundingClientRect(), r = label.getBoundingClientRect();
        return label.scrollWidth <= label.clientWidth + 0.5 && label.scrollHeight <= label.clientHeight + 0.5 &&
          r.left >= b.left + 1 && r.right <= b.right - 1 && r.top >= b.top + 0.5 && r.bottom <= b.bottom - 0.5;
      };
      while (!fits() && font > 10) { font = Math.max(10, font - 0.5); button.style.setProperty('--clue-font-size', font + 'px'); }
      label.hidden = !fits();
    }
  }
  function changeZoom(step) {
    const at = ZOOM_LEVELS.indexOf(zoom), next = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, at + step));
    if (next === at) return;
    zoom = ZOOM_LEVELS[next]; zoomLabels(); sizeGrid(); keepCellInView();
    savePrefs(ZOOM_KEY);
  }
  function roomLabel() {
    document.documentElement.dataset.room = room;
    text($('room'), t(room === 'grid' ? 'largerKeys' : 'largerGrid'));
  }
  function changeRoom() {
    room = room === 'grid' ? 'keys' : 'grid';
    roomLabel(); sizeGrid(); keepCellInView();
    savePrefs(ROOM_KEY);
    if (byKeys) nodes[game.cell].button.focus({ preventScroll: true }); // whoever types goes on in the cell
  }
  function setKeys(visible) {
    keysVisible = visible; $('keyboard-keys').hidden = !visible;
    $('keyboard-toggle').setAttribute('aria-expanded', String(visible));
    text($('keyboard-toggle'), t(visible ? 'hideKeys' : 'showKeys'));
  }
  function playView(active) {
    const next = active && smallScreen.matches, changed = next !== playing;
    playing = next;
    document.documentElement.dataset.playing = String(playing);
    if (playing) { setKeys(true); if (changed) window.scrollTo(0, 0); }
    if (changed) sizeGrid();
  }
  function musicLabels() {
    $('music').setAttribute('aria-pressed', String(musicWanted));
    $('music').setAttribute('aria-label', t(musicWanted ? 'musicPause' : 'musicPlay'));
    $('music').title = t(musicWanted ? 'musicPause' : 'musicPlay');
    $('music-title').hidden = !musicPlaying;
    text($('music-title'), musicPlaying ? PLAYLIST[musicIndex].title : '');
    text($('music-status'), musicUnavailable ? t('musicUnavailable') : '');
  }
  function stopMusic(unavailable = false) {
    musicAttempt++; musicWanted = false; musicPlaying = false; musicUnavailable = unavailable;
    player.pause(); musicLabels();
  }
  function nextTrack() {
    for (let step = 1; step <= PLAYLIST.length; step++) {
      const next = (musicIndex + step) % PLAYLIST.length;
      if (!failedTracks.has(next)) { musicIndex = next; playMusic(); return; }
    }
    stopMusic(true);
  }
  function trackFailed(attempt) {
    if (!musicWanted || attempt !== musicAttempt || failedTracks.has(musicIndex)) return;
    failedTracks.add(musicIndex); nextTrack();
  }
  function playMusic() {
    const attempt = ++musicAttempt;
    musicPlaying = false; musicLabels();
    // Assign a source only after a user has requested playback.
    if (player.getAttribute('src') !== PLAYLIST[musicIndex].src) player.src = PLAYLIST[musicIndex].src;
    const rejected = error => {
      if (!musicWanted || attempt !== musicAttempt) return;
      if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') stopMusic(true);
      else trackFailed(attempt);
    };
    try { const pending = player.play(); if (pending) pending.catch(rejected); } catch (error) { rejected(error); }
  }
  $('music').addEventListener('click', () => {
    if (musicWanted) { stopMusic(); return; }
    if (failedTracks.size === PLAYLIST.length) { failedTracks.clear(); musicIndex = 0; }
    musicWanted = true; musicUnavailable = false; playMusic();
  });
  player.addEventListener('playing', () => {
    if (!musicWanted) { player.pause(); return; }
    musicPlaying = true; musicLabels();
  });
  player.addEventListener('pause', () => { musicPlaying = false; musicLabels(); });
  player.addEventListener('ended', () => { if (musicWanted) nextTrack(); });
  player.addEventListener('error', () => { if (player.error) trackFailed(musicAttempt); });
  function cellLabel(i) {
    const p = game.puzzle, c = p.cells[i];
    const parts = [t('row') + ' ' + (Math.floor(i / p.width) + 1), t('column') + ' ' + (i % p.width + 1), game.values[i] || t('empty')];
    if (c.number) parts.push(t('shadeNumber') + ' ' + c.number);
    if (game.errors.has(i)) parts.push(t('wrong'));
    if (game.revealed.has(i)) parts.push(t('revealed'));
    game.members[i].forEach(id => { const e = game.words.get(id); parts.push(t(e.dir) + ': ' + e.clue); });
    return parts.join('. ');
  }
  function buildGrid() {
    const p = game.puzzle;
    nodes = []; clueNodes = [];
    $('grid').replaceChildren();
    $('grid').style.setProperty('--columns', p.width);
    $('grid').setAttribute('aria-rowcount', p.height);
    $('grid').setAttribute('aria-colcount', p.width);
    for (let r = 0; r < p.height; r++) {
      const row = document.createElement('div'); row.className = 'grid-row'; row.setAttribute('role', 'row'); row.setAttribute('aria-rowindex', r + 1);
      for (let col = 0; col < p.width; col++) {
        const i = r * p.width + col, cell = p.cells[i];
        const wrapper = document.createElement('div'); wrapper.className = 'grid-cell ' + cell.type;
        wrapper.setAttribute('role', 'gridcell'); wrapper.setAttribute('aria-colindex', col + 1);
        if (cell.type === 'letter') {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'letter'; b.dataset.cell = i; b.tabIndex = -1;
          const value = document.createElement('span'); value.className = 'cell-value'; value.setAttribute('aria-hidden', 'true'); b.append(value);
          value.style.setProperty('--tilt', ((i * 17 % 5) - 2) * 0.35 + 'deg');
          value.style.setProperty('--nudge', ((i * 11 % 3) - 1) * 0.35 + 'px');
          if (cell.number) { const number = document.createElement('span'); number.className = 'cell-number'; number.textContent = cell.number; number.setAttribute('aria-hidden', 'true'); b.append(number); }
          const mark = document.createElement('span'); mark.className = 'cell-mark'; mark.setAttribute('aria-hidden', 'true'); b.append(mark);
          nodes[i] = { button: b, value, wrapper, mark }; wrapper.append(b);
        } else if (cell.type === 'clue') {
          const box = document.createElement('div'); box.className = 'clue-cell' + (cell.entries.length > 1 ? ' split' : '');
          const ordered = cell.entries.slice().sort((a, b) => Number(game.words.get(a).dir === 'down') - Number(game.words.get(b).dir === 'down'));
          for (const id of ordered) {
            const e = game.words.get(id), b = document.createElement('button');
            b.type = 'button'; b.className = 'clue'; b.dataset.entry = id; b.dataset.direction = e.dir; b.tabIndex = -1;
            const label = t(e.dir) + ': ' + e.clue + ' (' + e.path.length + ' ' + t('cells') + ')';
            b.setAttribute('aria-label', label); b.title = label;
            const short = document.createElement('span'); short.className = 'clue-text'; short.textContent = e.short; short.setAttribute('aria-hidden', 'true');
            const arrow = document.createElement('span'); arrow.className = 'clue-arrow'; arrow.textContent = e.dir === 'across' ? '→' : '↓'; arrow.setAttribute('aria-hidden', 'true');
            b.append(short, arrow); box.append(b); clueNodes.push(b);
          }
          wrapper.append(box);
        } else wrapper.setAttribute('aria-label', currentLanguage === 'hu' ? 'Zárt mező' : 'Blocked cell');
        row.append(wrapper);
      }
      $('grid').append(row);
    }
  }
  function buildPhrase() {
    const p = game.puzzle; let at = 0;
    phraseNodes = []; $('phrase').replaceChildren();
    for (const length of p.phraseLengths) {
      const word = document.createElement('div'); word.className = 'phrase-word';
      for (let j = 0; j < length; j++, at++) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'phrase-cell'; b.dataset.phrase = p.extraction[at];
        const number = document.createElement('span'); number.className = 'cell-number'; number.textContent = at + 1; number.setAttribute('aria-hidden', 'true');
        const value = document.createElement('span'); value.className = 'cell-value'; value.setAttribute('aria-hidden', 'true');
        b.append(number, value); word.append(b); phraseNodes.push({ button: b, value, cell: p.extraction[at], number: at + 1 });
      }
      $('phrase').append(word);
    }
  }
  function key(value) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'key'; b.dataset.key = value;
    b.textContent = value; b.setAttribute('aria-label', t('keyLabel') + ' ' + value); return b;
  }
  function buildKeyboard() {
    $('keyboard').replaceChildren(); $('multigraph-keys').replaceChildren();
    const rows = currentLanguage === 'hu' ? ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM', 'ÁÉÍÓÖŐÚÜŰ'] : ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    rows.forEach((letters, i) => {
      const row = document.createElement('div'); row.className = 'key-row';
      for (const letter of letters) row.append(key(letter));
      if (i === 2) {
        const b = key('⌫'); b.dataset.action = 'backspace'; delete b.dataset.key; b.classList.add('backspace'); b.setAttribute('aria-label', t('backspace')); row.append(b);
      }
      $('keyboard').append(row);
    });
    C.MULTI.slice().sort((a, b) => a.localeCompare(b, 'hu')).forEach(token => $('multigraph-keys').append(key(token)));
  }
  function buildClueList() {
    listNodes = []; $('clue-list').replaceChildren();
    for (const e of game.puzzle.entries) {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.dataset.entry = e.id;
      b.textContent = (e.dir === 'across' ? '→ ' : '↓ ') + e.clue + ' (' + e.path.length + ')';
      b.setAttribute('aria-label', t(e.dir) + ': ' + e.clue + '. ' + e.path.length + ' ' + t('cells'));
      listNodes.push(b); li.append(b); $('clue-list').append(li);
    }
  }
  function render() {
    const p = game.puzzle, e = game.entry, inWord = new Set(e.path);
    p.cells.forEach((c, i) => {
      if (c.type !== 'letter') return;
      const n = nodes[i], value = game.values[i];
      text(n.value, value); text(n.mark, game.errors.has(i) ? '!' : '');
      n.button.className = ['letter', c.number ? 'shaded' : '', inWord.has(i) ? 'in-word' : '',
        i === game.cell ? 'selected' : '', value.length > 1 ? 'multi' : '', game.errors.has(i) ? 'wrong' : '',
        game.revealed.has(i) ? 'revealed' : ''].filter(Boolean).join(' ');
      n.button.tabIndex = i === game.cell ? 0 : -1;
      n.button.setAttribute('aria-label', cellLabel(i));
      n.wrapper.setAttribute('aria-selected', String(i === game.cell));
    });
    clueNodes.forEach(b => { const active = b.dataset.entry === game.entryId; b.classList.toggle('chosen', active); b.setAttribute('aria-pressed', String(active)); });
    listNodes.forEach(b => b.setAttribute('aria-current', String(b.dataset.entry === game.entryId)));
    text($('clue-direction'), e.dir === 'across' ? '→' : '↓');
    text($('clue-meta'), t(e.dir) + ' · ' + e.path.length + ' ' + t('cells'));
    text($('clue-text'), e.clue);
    $('switch-direction').disabled = game.members[game.cell].length < 2;
    const letters = p.cells.filter(c => c.type === 'letter').length;
    text($('progress'), game.filled + ' / ' + letters + ' ' + t('filled'));
    const possible = game.pending ? C.MULTI.filter(token => token.startsWith(game.pending) && token !== game.pending) : [];
    text($('compose'), possible.length ? game.pending + ' · ' + t('composing') + ': ' + possible.join(', ') + '. ' + t('separate') : t('composeHint'));
    phraseNodes.forEach(n => {
      const value = game.values[n.cell]; text(n.value, value);
      n.button.classList.toggle('multi', value.length > 1);
      n.button.classList.toggle('revealed', game.revealed.has(n.cell));
      n.button.setAttribute('aria-label', t('shadeNumber') + ' ' + n.number + ': ' + (value || t('empty')));
    });
    const complete = game.complete;
    $('solved').hidden = !complete;
    if (complete) {
      text($('solved-phrase'), p.phrase);
      text($('solved-detail'), t('confirmed') + ' ' + (game.revealed.size ? t('hintsUsed') + ': ' + game.revealed.size + '.' : t('noHints')));
      if (!completedBefore) { notice(t('allCorrect')); playView(false); }
    }
    if (complete !== completedBefore) picker();
    completedBefore = complete;
  }
  function keepCellInView() {
    const box = nodes[game.cell].button.getBoundingClientRect(), scroll = $('grid-scroll'), bounds = scroll.getBoundingClientRect();
    if (box.left < bounds.left) scroll.scrollLeft -= bounds.left - box.left + 4;
    else if (box.right > bounds.right) scroll.scrollLeft += box.right - bounds.right + 4;
    if (box.top < bounds.top) scroll.scrollTop -= bounds.top - box.top + 4;
    else if (box.bottom > bounds.bottom) scroll.scrollTop += box.bottom - bounds.bottom + 4;
  }
  // Where the page itself scrolls, it follows the cell while you work with a keyboard, and the bar with the full clue stays
  // above it. Presses on the page do not move it, so that no button slips away from under a finger.
  let followed = -Infinity, byKeys = false;
  window.addEventListener('keydown', () => { byKeys = true; }, true);
  window.addEventListener('pointerdown', () => { byKeys = false; }, true);
  function keepPageInView() {
    if (playing) return;
    const box = nodes[game.cell].button.getBoundingClientRect(), bar = document.querySelector('.clue-bar').getBoundingClientRect().height + 8;
    const by = box.top < bar ? box.top - bar : box.bottom > window.innerHeight - 12 ? box.bottom - window.innerHeight + 12 : 0;
    if (!by) return;
    // Keys in quick succession are followed at once, so that no earlier glide ends after a later step.
    const now = performance.now(), quick = now - followed < 400 || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    followed = now;
    window.scrollBy({ top: by, behavior: quick ? 'instant' : 'smooth' });
  }
  function focusCell(enterPlay = true) {
    if (enterPlay && !game.complete) playView(true);
    nodes[game.cell].button.focus({ preventScroll: true });
    keepCellInView();
    if (byKeys) keepPageInView();
  }
  function act(fn, message = '', enterPlay = true) { fn(); notice(message); save(); render(); focusCell(enterPlay); }
  function chooseEntry(id) { act(() => game.select(id)); }
  function changePuzzle(step) {
    const group = puzzles.filter(p => p.lang === currentLanguage), index = group.findIndex(p => p.id === game.puzzle.id);
    loadPuzzle(group[(index + step + group.length) % group.length].id);
  }
  $('grid').addEventListener('click', event => {
    const b = event.target.closest('button'); if (!b) return;
    if (b.dataset.entry) chooseEntry(b.dataset.entry);
    else if (b.dataset.cell !== undefined) act(() => game.selectCell(Number(b.dataset.cell), undefined, true));
  });
  $('clue-list').addEventListener('click', event => { const b = event.target.closest('[data-entry]'); if (b) chooseEntry(b.dataset.entry); });
  $('phrase').addEventListener('click', event => { const b = event.target.closest('[data-phrase]'); if (b) act(() => game.selectCell(Number(b.dataset.phrase))); });
  $('keyboard-panel').addEventListener('click', event => {
    const b = event.target.closest('button'); if (!b) return;
    if (b.dataset.key) act(() => game.type(b.dataset.key, b.dataset.key.length > 1));
    else if (b.dataset.action === 'backspace') act(() => game.backspace());
  });
  function spatialMove(dr, dc) {
    const p = game.puzzle, r = Math.floor(game.cell / p.width), c = game.cell % p.width;
    game.pending = null;
    for (let nr = r + dr, nc = c + dc; nr >= 0 && nr < p.height && nc >= 0 && nc < p.width; nr += dr, nc += dc) {
      const i = nr * p.width + nc;
      if (p.cells[i].type === 'letter') { game.selectCell(i, dr ? 'down' : 'across'); break; }
    }
  }
  $('grid').addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    let action;
    if (event.key === 'ArrowRight') action = () => spatialMove(0, 1);
    else if (event.key === 'ArrowLeft') action = () => spatialMove(0, -1);
    else if (event.key === 'ArrowDown') action = () => spatialMove(1, 0);
    else if (event.key === 'ArrowUp') action = () => spatialMove(-1, 0);
    else if (event.key === 'Enter') action = () => game.selectCell(game.cell, undefined, true);
    else if (event.key === ' ') action = () => game.move(1);
    else if (event.key === 'Backspace') action = () => game.backspace();
    else if (event.key === 'Delete') action = () => game.erase();
    else if (event.key === 'Home') action = () => game.select(game.entryId, game.entry.path[0]);
    else if (event.key === 'End') action = () => game.select(game.entryId, game.entry.path.at(-1));
    else if (Array.from(event.key).length === 1 && C.SINGLE.includes(C.normalise(event.key))) action = () => game.type(event.key);
    if (action) { event.preventDefault(); act(action); }
  });
  $('check').addEventListener('click', () => {
    const result = game.check();
    notice(result.complete ? t('allCorrect') : result.wrong
      ? t('wrongCount') + ': ' + result.wrong + '. ' + t('emptyCount') + ': ' + result.empty + '.'
      : t('noErrors') + ' ' + t('emptyCount') + ': ' + result.empty + '.', result.wrong > 0);
    save(); render(); focusCell(false);
  });
  $('reveal-letter').addEventListener('click', () => act(() => game.reveal(), t('letterGiven'), false));
  $('reveal-word').addEventListener('click', () => act(() => game.reveal('word'), t('wordGiven'), false));
  $('switch-direction').addEventListener('click', () => act(() => game.selectCell(game.cell, undefined, true)));
  $('advance').addEventListener('click', () => act(() => game.move(1)));
  $('previous-word').addEventListener('click', () => act(() => game.nextWord(-1)));
  $('next-word').addEventListener('click', () => act(() => game.nextWord(1)));
  $('puzzle').addEventListener('change', event => loadPuzzle(event.target.value));
  $('previous-puzzle').addEventListener('click', () => changePuzzle(-1));
  $('next-puzzle').addEventListener('click', () => changePuzzle(1));
  $('another').addEventListener('click', () => { changePuzzle(1); $('puzzle').focus(); });
  for (const language of ['hu', 'en']) $('lang-' + language).addEventListener('click', () => {
    prefs.languageChosen = true;
    if (language !== currentLanguage) loadPuzzle(prefs.last[language], language); else savePrefs();
  });
  // Another tab has played on: its letters are joined to those on this page, and the ticks follow.
  window.addEventListener('storage', event => {
    if (!event.key) return;
    if (event.key === C.keyFor(game.puzzle)) { join(event.key, game); render(); }
    else if (puzzles.some(p => C.keyFor(p) === event.key)) picker();
  });
  $('theme').addEventListener('click', () => { prefs.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(); savePrefs(); });
  systemTheme.addEventListener('change', () => { if (prefs.theme === 'system') applyTheme(); });
  $('help-open').addEventListener('click', () => $('help').showModal());
  $('help-close').addEventListener('click', () => $('help').close());
  $('clear-open').addEventListener('click', () => $('clear-dialog').showModal());
  $('clear-cancel').addEventListener('click', () => $('clear-dialog').close());
  $('clear-confirm').addEventListener('click', () => { $('clear-dialog').close(); spoilt = false; act(() => game.clear(), t('cleared'), false); });
  $('room').addEventListener('click', changeRoom);
  $('zoom-out').addEventListener('click', () => changeZoom(-1));
  $('zoom-in').addEventListener('click', () => changeZoom(1));
  $('play-exit').addEventListener('click', () => { playView(false); $('puzzle').focus({ preventScroll: true }); });
  $('keyboard-toggle').addEventListener('click', () => { setKeys(!keysVisible); sizeGrid(); });
  $('multigraphs').addEventListener('toggle', () => { sizeGrid(); keepCellInView(); });
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault(); focusCell();
    if (!playing) $('grid-scroll').scrollIntoView({ block: 'center' });
  });
  const resized = () => {
    if (!smallScreen.matches) playView(false);
    sizeGrid(); keepCellInView();
  };
  window.addEventListener('resize', resized);
  if (window.ResizeObserver) new ResizeObserver(() => { sizeGrid(); keepCellInView(); }).observe($('grid-scroll'));
  document.fonts?.ready.then(() => { sizeGrid(); keepCellInView(); });
  loadPuzzle(prefs.last[currentLanguage]);
})();
