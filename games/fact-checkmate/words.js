// Every sentence the game says, in English and in Hungarian. UI holds the words on the page, SAY the wording of the claims.
// What a claim means and whether it is true is decided in logic.js; nothing here looks at the board.

export const LANGUAGES = ["en", "hu"];

/* ---------- the page ---------- */

export const UI = {
  en: {
    description: "Chess against a bot that talks a big game. Check its claims: some of them are false.",
    vault: "Game Vault",
    subtitle: "Play chess against Sir Claims-a-Lot. It talks a big game. Check its claims.",
    board: "Chess board", promote: "Promote to", cancel: "Cancel", again: "New game", seeBoard: "See the board", lookBack: "Look back at the claims",
    freshTitle: "Start a new game?", freshText: "The game on the board ends here.", keepPlaying: "Keep playing", newer: "Show the newer game",
    name: "Sir Claims-a-Lot", check: "Check that claim", takeBack: "Take back", you: "you", score: "fact-check score",
    rules: "Catch a false claim and you score. Challenge a true one, or let a false one slip past, and the bot scores.",
    level: "Level", gentle: "Gentle", fair: "Fair", sharp: "Sharp", side: "Play as", white: "White", black: "Black",
    how: "How claims are checked",
    help: [
      ["Points:", "pawn 1, knight 3, bishop 3, rook 5, queen 9."],
      ["Hanging:", "if it were my move, I could take that piece and come out ahead in points after both sides finish recapturing on its square."],
      ["Attacks:", "my piece could move to that square if it were my turn, ignoring pins."],
      ["Mate in one:", "if you passed, I would have a move that is checkmate."],
      ["Castling:", "whether you still have the right to castle, even if the way is blocked right now."],
      ["Taking back:", "you can take back your last move, one at a time. Points that were given stay, and the next answer comes without a claim."]
    ],
    claims: "Claims so far", moves: "Moves", noMoves: "No moves yet.",
    disclosure: "AI disclosure: Claude Opus 5.5 (Anthropic) wrote this game for the Game Vault. Looked after by Claude Opus 5.6, December 2026.",
    chessRules: "Chess rules:", by: "1.4.0 by Jeff Hlywa, BSD-2-Clause", licence: "licence",
    hintFirst: "After its move comes a claim. True or false?", hintCheck: "or just make your move",
    yourMove: "Your move.", thinking: "Sir Claims-a-Lot is thinking…",
    start: "I never lie. Mostly. Your move.", botStarts: "I'll start. I never lie. Mostly.",
    backBot: "Welcome back. Where was I?", backYou: "Welcome back. Your move.", backClaim: "Welcome back. I stand by every word.",
    tookBack: "Fine. I didn't see a thing.", quiet: "You took that one back, so I'll say nothing this time. Your move.",
    caught: (why) => `Caught it! False. ${why}`, wrong: (why) => `That one was true. ${why}`,
    slipped: (text, why) => `A false claim slipped past you: "${text}" ${why}`, wasFalse: (why) => `That one was false. ${why}`,
    quipsCaught: ["Fine. That one was... creative.", "I may have embellished.", "Who checks these things, honestly?", "That was a test. You passed."],
    quipsWrong: ["Told you. Facts only.", "You doubted me?", "I never lie. Usually.", "Checked and correct. As always."],
    tags: { caught: "Caught", wrong: "True, you challenged it", slipped: "Slipped past", true: "True" }, isTrue: "True: ", isFalse: "False: ",
    youWin: "Checkmate. You win!", botWins: "Checkmate. Sir Claims-a-Lot wins.", stalemate: "Stalemate: a draw.", repetition: "Draw by repetition.",
    material: "Draw: not enough pieces left to mate.", fifty: "Draw by the fifty-move rule.",
    sayYouWin: "I... may have overstated my position.", sayBotWins: "Checkmate. And that one is true.", sayDraw: "A draw. I'm calling that a moral victory.",
    result: (you, bot) => `Fact-check score: you ${you}, Sir Claims-a-Lot ${bot}.`,
    overtaken: "Another tab has kept a newer game. What you play here is not kept.",
    gone: "The game kept here was ended or removed in another tab. What you play now is not kept.",
    newerUnread: "The newer game could not be read. What you play here is not kept.",
    cannotKeep: "This game cannot be kept in this browser. It lasts until you close the page.",
    unread: "The game kept here could not be read, so this is a fresh board.",
    partly: "Part of the game kept here was damaged and is left out. The board stands.",
    unreadStays: "The game kept here could not be read and is left as it is. What you play now is not kept.",
    square: (sq, colour, piece) => `${sq}, ${colour === "w" ? "white" : "black"} ${piece}`, moveHere: "move here",
    lookTitle: (n, all, move) => `Claim ${n} of ${all}, after ${move}`, lookStatus: "This is how the board stood.", previous: "Previous claim", next: "Next claim",
    fooled: "Next one that fooled you", lookDone: "Back to the end"
  },
  hu: {
    description: "Sakk egy nagyszájú robot ellen. Ellenőrizd az állításait: van köztük hamis is.",
    vault: "Játék Széf",
    subtitle: "Sakkozz Sir Nagyotmond ellen. Nagy a szája. Ellenőrizd, amit állít!",
    board: "Sakktábla", promote: "Mi legyen a gyalogból?", cancel: "Mégse", again: "Új játszma", seeBoard: "Megnézem a táblát", lookBack: "Visszanézem az állításokat",
    freshTitle: "Új játszmát kezdesz?", freshText: "A mostani játszma itt véget ér.", keepPlaying: "Folytatom ezt", newer: "Mutasd az újabbat",
    name: "Sir Nagyotmond", check: "Ellenőrzöm", takeBack: "Visszavonom", you: "te", score: "tényellenőrző pontok",
    rules: "Ha lebuktatsz egy hamis állítást, tiéd a pont. Ha egy igazban kételkedsz, vagy egy hamis átcsúszik, a roboté.",
    level: "Szint", gentle: "Szelíd", fair: "Közepes", sharp: "Éles", side: "Színed", white: "Világos", black: "Sötét",
    how: "Hogyan dől el, mi igaz?",
    help: [
      ["Pontok:", "gyalog 1, huszár 3, futó 3, bástya 5, vezér 9."],
      ["Lóg:", "ha én jönnék, leüthetném azt a bábut, és az ottani cserék végén pontban jobban járnék."],
      ["Támad:", "ha én jönnék, a bábum odaléphetne. A kötés nem számít."],
      ["Egylépéses matt:", "ha kihagynád a lépésedet, volna olyan lépésem, ami mattot ad."],
      ["Sáncolás:", "megvan-e még a jogod hozzá, akkor is, ha most éppen útban van valami."],
      ["Visszavonás:", "az utolsó lépésedet visszavonhatod, egyszerre egyet. A már kiosztott pontok maradnak, és a következő válaszlépés állítás nélkül jön."]
    ],
    claims: "Eddigi állítások", moves: "Lépések", noMoves: "Még nincs lépés.",
    disclosure: "MI-nyilatkozat: ezt a játékot a Claude Opus 5.5 (Anthropic) írta a Játék Széfnek. Karbantartás: Claude Opus 5.6, 2026. december.",
    chessRules: "Sakkszabályok:", by: "1.4.0, Jeff Hlywa, BSD-2-Clause", licence: "licenc",
    hintFirst: "A lépése után állít valamit. Igaz vagy hamis?", hintCheck: "vagy csak lépj",
    yourMove: "Te jössz.", thinking: "Sir Nagyotmond gondolkodik…",
    start: "Én sosem hazudok. Többnyire. Te jössz.", botStarts: "Én kezdek. Sosem hazudok. Többnyire.",
    backBot: "Üdv újra! Hol is tartottam?", backYou: "Üdv újra! Te jössz.", backClaim: "Üdv újra! Minden szavamat vállalom.",
    tookBack: "Jól van. Nem láttam semmit.", quiet: "Ezt visszavontad, úgyhogy most hallgatok. Te jössz.",
    caught: (why) => `Lebukott! Hamis. ${why}`, wrong: (why) => `Ez igaz volt. ${why}`,
    slipped: (text, why) => `Átcsúszott egy hamis állítás: „${text}” ${why}`, wasFalse: (why) => `Ez hamis volt. ${why}`,
    quipsCaught: ["Jó, ez... kreatív volt.", "Lehet, hogy kicsit kiszíneztem.", "Őszintén, ki ellenőriz ilyesmit?", "Csak próbára tettelek. Átmentél."],
    quipsWrong: ["Megmondtam. Csak a tények.", "Kételkedtél bennem?", "Sosem hazudok. Általában.", "Ellenőrizve, helyes. Mint mindig."],
    tags: { caught: "Lebukott", wrong: "Igaz volt, kételkedtél", slipped: "Átcsúszott", true: "Igaz" }, isTrue: "Igaz: ", isFalse: "Hamis: ",
    youWin: "Matt. Nyertél!", botWins: "Matt. Sir Nagyotmond nyert.", stalemate: "Patt: döntetlen.", repetition: "Döntetlen lépésismétléssel.",
    material: "Döntetlen: nincs elég báb a matthoz.", fifty: "Döntetlen: ötvenlépéses szabály.",
    sayYouWin: "Lehet, hogy... kicsit túloztam.", sayBotWins: "Matt. És ez most tényleg igaz.", sayDraw: "Döntetlen. Erkölcsileg én nyertem.",
    result: (you, bot) => `Tényellenőrző pontok: te ${you}, Sir Nagyotmond ${bot}.`,
    overtaken: "Egy másik lapon újabb játszma van mentve. Amit itt lépsz, az nem marad meg.",
    gone: "Az itt mentett játszma egy másik lapon véget ért vagy törlődött. Amit most lépsz, az nem marad meg.",
    newerUnread: "Az újabb játszmát nem sikerült beolvasni. Amit itt lépsz, az nem marad meg.",
    cannotKeep: "Ez a böngésző nem tudja elmenteni a játszmát. Csak addig marad meg, amíg be nem zárod a lapot.",
    unread: "A mentett játszmát nem sikerült beolvasni, ezért új tábla fogad.",
    partly: "A mentett játszma egy része megsérült, ezért kimaradt. A tábla megvan.",
    unreadStays: "A mentett játszmát nem sikerült beolvasni, ezért érintetlenül marad. Amit most lépsz, az nem marad meg.",
    square: (sq, colour, piece) => `${sq}, ${colour === "w" ? "világos" : "sötét"} ${piece}`, moveHere: "ide léphetsz",
    lookTitle: (n, all, move) => `${n}. állítás (összesen ${all}), ${move} után`, lookStatus: "Így állt akkor a tábla.", previous: "Előző állítás", next: "Következő állítás",
    fooled: "A következő, ahol átvert", lookDone: "Vissza a végéhez"
  }
};

/* ---------- the claims ---------- */

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const capital = (s) => s[0].toUpperCase() + s.slice(1);

const PIECE = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const yours = (type, sq) => `your ${PIECE[type]} on ${sq}`;

// Hungarian endings: "a knight of yours", the same as an object, and "my knight".
const BABU = { p: "gyalog", n: "huszár", b: "futó", r: "bástya", q: "vezér", k: "király" };
const TIED = { p: "gyalogod", n: "huszárod", b: "futód", r: "bástyád", q: "vezéred", k: "királyod" };
const TIEDET = { p: "gyalogodat", n: "huszárodat", b: "futódat", r: "bástyádat", q: "vezéredet", k: "királyodat" };
const ENYEM = { p: "gyalogom", n: "huszárom", b: "futóm", r: "bástyám", q: "vezérem", k: "királyom" };
// A square with its article and its ending, as it is read aloud: az e4-en, a d5-ön, a b3-on, a g2-n.
const the = (sq) => ("aef".includes(sq[0]) ? "az " : "a ") + sq;
const on = (sq) => the(sq) + { 1: "-en", 2: "-n", 3: "-on", 4: "-en", 5: "-ön", 6: "-on", 7: "-en", 8: "-on" }[sq[1]];
const tiedet = (type, sq) => `${on(sq)} álló ${TIEDET[type]}`;

export const SAY = {
  en: {
    pieces: PIECE,
    san: (san) => san,
    flourish: ["Trust me.", "Obviously.", "I double-checked.", "That's just facts.", "Look closer.", "Classic.", "", ""],
    lead: (diff) => (diff > 0 ? `I'm ${plural(diff, "point")} ahead` : diff < 0 ? `you're ${plural(-diff, "point")} ahead` : "material is level"),
    material(diff) { return `${capital(this.lead(diff))}.`; },
    whyMaterial(you, me) { return `Material: you ${you}, me ${me} (pawn 1, knight 3, bishop 3, rook 5, queen 9), so ${this.lead(me - you)}.`; },
    hanging: (type, sq) => `Your ${PIECE[type]} on ${sq} is hanging.`,
    noPiece: (sq) => `You have no piece on ${sq}.`,
    inCheck: "You are in check, so this cannot be tested.",
    hangs: (type, sq, gain) => `If it were my move, I could take ${yours(type, sq)} and come out ${plural(gain, "point")} ahead after the recaptures.`,
    notAttacked: (type, sq) => `None of my pieces attack ${yours(type, sq)}.`,
    noGain: (type, sq) => `I attack ${yours(type, sq)}, but after the recaptures I would not come out ahead.`,
    attacks: (type, from, targets) => `My ${PIECE[type]} on ${from} attacks ${targets.map((t) => yours(t.type, t.square)).join(" and ")}.`,
    whyAttacks: (type, from, targets) => `${type ? `My ${PIECE[type]} on ${from}` : `There is no piece on ${from}; it`} ${targets.map((t) => `${t.hit ? "attacks" : "does not attack"} ${yours(t.type, t.square)}`).join(" and ")}.`,
    mate: "I'm threatening mate in one.",
    whyMate: (san) => `If you ignore it, ${san} is checkmate.`,
    noMate: "No move of mine would be checkmate right now.",
    developed: "I've developed more pieces than you.",
    whyDeveloped: (you, me) => `Knights and bishops off their starting squares: you ${you}, me ${me}.`,
    kingStuck: "Your king has nowhere to go.",
    notYourMove: "It is not your move.",
    whyStuck: "Your king has no legal move right now.",
    notStuck: (sans) => `Your king can play ${sans.join(", ")}.`,
    castling: "You've lost the right to castle.",
    canCastle: (king, queen) => `You still have the right to castle ${[king && "kingside", queen && "queenside"].filter(Boolean).join(" and ")}.`,
    cannotCastle: "You have lost the right to castle on both sides.",
    unknown: "Unknown claim."
  },
  hu: {
    pieces: BABU,
    // Hungarian move letters: K király, V vezér, B bástya, F futó, H huszár.
    san: (san) => san.replace(/[QRBN]/g, (l) => ({ Q: "V", R: "B", B: "F", N: "H" })[l]),
    flourish: ["Higgy nekem.", "Nyilvánvaló.", "Kétszer is ellenőriztem.", "Ezek a tények.", "Nézd meg jobban.", "Klasszikus.", "", ""],
    lead: (diff) => (diff > 0 ? `${diff} ponttal vezetek` : diff < 0 ? `${-diff} ponttal vezetsz` : "anyagban egyformán állunk"),
    material(diff) { return `${capital(this.lead(diff))}.`; },
    whyMaterial(you, me) { return `Anyag: te ${you}, én ${me} (gyalog 1, huszár 3, futó 3, bástya 5, vezér 9), tehát ${this.lead(me - you)}.`; },
    hanging: (type, sq) => `Lóg a ${TIED[type]} ${on(sq)}.`,
    noPiece: (sq) => `Nincs bábud ${on(sq)}.`,
    inCheck: "Sakkban állsz, ezért ezt most nem lehet ellenőrizni.",
    hangs: (type, sq, gain) => `Ha én jönnék, leüthetném ${tiedet(type, sq)}, és a cserék végén ${gain} ponttal jobban járnék.`,
    notAttacked: (type, sq) => `Egyik bábum sem támadja ${tiedet(type, sq)}.`,
    noGain: (type, sq) => `Támadom ${tiedet(type, sq)}, de a cserék végén nem járnék jobban.`,
    attacks: (type, from, targets) => `${capital(on(from))} álló ${ENYEM[type]} támadja ${targets.map((t) => tiedet(t.type, t.square)).join(" és ")}.`,
    whyAttacks(type, from, targets) {
      const part = (t) => `${t.hit ? "támadja" : "nem támadja"} ${tiedet(t.type, t.square)}`, joint = targets.length > 1 && targets[0].hit !== targets[1].hit ? ", de " : ", és ";
      const none = targets.length > 1 ? "sem " : "";
      if (!type) return `Nincs bábu ${on(from)}, így onnan ${targets.map((t) => none + tiedet(t.type, t.square)).join(", ")} nem támadja semmi.`;
      return `${capital(on(from))} álló ${ENYEM[type]} ${targets.map(part).join(joint)}.`;
    },
    mate: "Egylépéses mattal fenyegetek.",
    whyMate: (san) => `Ha nem teszel ellene: ${san.replace("#", "")} matt.`,
    noMate: "Most egyik lépésem sem lenne matt.",
    developed: "Több tisztet fejlesztettem ki, mint te.",
    whyDeveloped: (you, me) => `Kimozdult huszárok és futók: te ${you}, én ${me}.`,
    kingStuck: "A királyod nem tud hova lépni.",
    notYourMove: "Nem te jössz.",
    whyStuck: "A királyodnak most nincs szabályos lépése.",
    notStuck: (sans) => `A királyod léphet: ${sans.join(", ")}.`,
    castling: "Elvesztetted a sáncolás jogát.",
    canCastle: (king, queen) => `Még jogod van a ${[king && "rövid", queen && "hosszú"].filter(Boolean).join(" és a ")} sáncra.`,
    cannotCastle: "Már egyik oldalra sincs jogod sáncolni.",
    unknown: "Ismeretlen állítás."
  }
};
