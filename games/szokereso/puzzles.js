/* Fixed word search boards. */
(function (root) {
  const puzzles = [
  {
    "id": "hu-01",
    "lang": "hu",
    "difficulty": "easy",
    "title": "A piacon",
    "words": [
      {
        "id": "w1",
        "text": "ALMA",
        "path": [
          40,
          41,
          42,
          43
        ]
      },
      {
        "id": "w2",
        "text": "KÖRTE",
        "path": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "id": "w3",
        "text": "SZILVA",
        "path": [
          7,
          15,
          23,
          31,
          39
        ]
      },
      {
        "id": "w4",
        "text": "BARACK",
        "path": [
          20,
          28,
          36,
          44,
          52,
          60
        ]
      },
      {
        "id": "w5",
        "text": "SZŐLŐ",
        "path": [
          11,
          12,
          13,
          14
        ]
      },
      {
        "id": "w6",
        "text": "RÉPA",
        "path": [
          10,
          18,
          26,
          34
        ]
      },
      {
        "id": "w7",
        "text": "HAGYMA",
        "path": [
          0,
          8,
          16,
          24,
          32
        ]
      },
      {
        "id": "w8",
        "text": "KRUMPLI",
        "path": [
          1,
          9,
          17,
          25,
          33,
          41,
          49
        ]
      },
      {
        "id": "w9",
        "text": "UBORKA",
        "path": [
          56,
          57,
          58,
          59,
          60,
          61
        ]
      },
      {
        "id": "w10",
        "text": "PAPRIKA",
        "path": [
          33,
          34,
          35,
          36,
          37,
          38,
          39
        ]
      }
    ],
    "solution": "Friss ízek a kosárban",
    "width": 8,
    "height": 8,
    "cells": [
      "H",
      "K",
      "Ö",
      "R",
      "T",
      "E",
      "F",
      "SZ",
      "A",
      "R",
      "R",
      "SZ",
      "Ő",
      "L",
      "Ő",
      "I",
      "GY",
      "U",
      "É",
      "R",
      "B",
      "I",
      "S",
      "L",
      "M",
      "M",
      "P",
      "S",
      "A",
      "Í",
      "Z",
      "V",
      "A",
      "P",
      "A",
      "P",
      "R",
      "I",
      "K",
      "A",
      "A",
      "L",
      "M",
      "A",
      "A",
      "E",
      "K",
      "A",
      "K",
      "I",
      "O",
      "S",
      "C",
      "Á",
      "R",
      "B",
      "U",
      "B",
      "O",
      "R",
      "K",
      "A",
      "A",
      "N"
    ],
    "leftover": [
      6,
      19,
      21,
      22,
      27,
      29,
      30,
      45,
      46,
      47,
      48,
      50,
      51,
      53,
      54,
      55,
      62,
      63
    ],
    "signature": "ae6ed8351f48ff86fe682bfd7f5d0a6406452111ab18606623e77b6ff08e07ec"
  },
  {
    "id": "hu-02",
    "lang": "hu",
    "difficulty": "easy",
    "title": "Az erdő ösvényein",
    "words": [
      {
        "id": "w1",
        "text": "TÖLGY",
        "path": [
          28,
          29,
          30,
          31
        ]
      },
      {
        "id": "w2",
        "text": "BÜKK",
        "path": [
          12,
          13,
          14,
          15
        ]
      },
      {
        "id": "w3",
        "text": "FENYŐ",
        "path": [
          34,
          43,
          52,
          61
        ]
      },
      {
        "id": "w4",
        "text": "MOGYORÓ",
        "path": [
          1,
          2,
          3,
          4,
          5,
          6
        ]
      },
      {
        "id": "w5",
        "text": "GOMBA",
        "path": [
          17,
          26,
          35,
          44,
          53
        ]
      },
      {
        "id": "w6",
        "text": "MÓKUS",
        "path": [
          21,
          22,
          23,
          24,
          25
        ]
      },
      {
        "id": "w7",
        "text": "ŐZIKE",
        "path": [
          54,
          55,
          56,
          57,
          58
        ]
      },
      {
        "id": "w8",
        "text": "RÓKA",
        "path": [
          5,
          6,
          7,
          8
        ]
      },
      {
        "id": "w9",
        "text": "BAGOLY",
        "path": [
          36,
          37,
          38,
          39,
          40
        ]
      },
      {
        "id": "w10",
        "text": "ÖSVÉNY",
        "path": [
          48,
          49,
          50,
          51,
          52
        ]
      }
    ],
    "solution": "Csend vár a lombok alatt",
    "width": 9,
    "height": 7,
    "cells": [
      "CS",
      "M",
      "O",
      "GY",
      "O",
      "R",
      "Ó",
      "K",
      "A",
      "E",
      "N",
      "D",
      "B",
      "Ü",
      "K",
      "K",
      "V",
      "G",
      "Á",
      "R",
      "A",
      "M",
      "Ó",
      "K",
      "U",
      "S",
      "O",
      "L",
      "T",
      "Ö",
      "L",
      "GY",
      "O",
      "M",
      "F",
      "M",
      "B",
      "A",
      "G",
      "O",
      "LY",
      "B",
      "O",
      "E",
      "B",
      "K",
      "A",
      "L",
      "Ö",
      "S",
      "V",
      "É",
      "NY",
      "A",
      "Ő",
      "Z",
      "I",
      "K",
      "E",
      "A",
      "T",
      "Ő",
      "T"
    ],
    "leftover": [
      0,
      9,
      10,
      11,
      16,
      18,
      19,
      20,
      27,
      32,
      33,
      41,
      42,
      45,
      46,
      47,
      59,
      60,
      62
    ],
    "signature": "eb13e56fbeeb92c1fb86d4f98d7becfbf6f080e8e318060c343625824b2d25c6"
  },
  {
    "id": "hu-03",
    "lang": "hu",
    "difficulty": "easy",
    "title": "Iskolatáska",
    "words": [
      {
        "id": "w1",
        "text": "FÜZET",
        "path": [
          7,
          16,
          25,
          34,
          43
        ]
      },
      {
        "id": "w2",
        "text": "KÖNYV",
        "path": [
          18,
          27,
          36,
          45
        ]
      },
      {
        "id": "w3",
        "text": "CERUZA",
        "path": [
          1,
          10,
          19,
          28,
          37,
          46
        ]
      },
      {
        "id": "w4",
        "text": "RADÍR",
        "path": [
          17,
          26,
          35,
          44,
          53
        ]
      },
      {
        "id": "w5",
        "text": "VONALZÓ",
        "path": [
          6,
          15,
          24,
          33,
          42,
          51,
          60
        ]
      },
      {
        "id": "w6",
        "text": "TÁBLA",
        "path": [
          23,
          32,
          41,
          50,
          59
        ]
      },
      {
        "id": "w7",
        "text": "KRÉTA",
        "path": [
          18,
          19,
          20,
          21,
          22
        ]
      },
      {
        "id": "w8",
        "text": "TÁSKA",
        "path": [
          55,
          56,
          57,
          58,
          59
        ]
      },
      {
        "id": "w9",
        "text": "OLLÓ",
        "path": [
          2,
          3,
          4,
          5
        ]
      },
      {
        "id": "w10",
        "text": "ECSET",
        "path": [
          11,
          12,
          13,
          14
        ]
      }
    ],
    "solution": "Kezdődik a tanítás",
    "width": 9,
    "height": 7,
    "cells": [
      "K",
      "C",
      "O",
      "L",
      "L",
      "Ó",
      "V",
      "F",
      "E",
      "Z",
      "E",
      "E",
      "CS",
      "E",
      "T",
      "O",
      "Ü",
      "R",
      "K",
      "R",
      "É",
      "T",
      "A",
      "T",
      "N",
      "Z",
      "A",
      "Ö",
      "U",
      "D",
      "Ő",
      "D",
      "Á",
      "A",
      "E",
      "D",
      "NY",
      "Z",
      "I",
      "K",
      "A",
      "B",
      "L",
      "T",
      "Í",
      "V",
      "A",
      "T",
      "A",
      "N",
      "L",
      "Z",
      "Í",
      "R",
      "T",
      "T",
      "Á",
      "S",
      "K",
      "A",
      "Ó",
      "Á",
      "S"
    ],
    "leftover": [
      0,
      8,
      9,
      29,
      30,
      31,
      38,
      39,
      40,
      47,
      48,
      49,
      52,
      54,
      61,
      62
    ],
    "signature": "080a6db2dcd6ebb2a8369ffc566ed99fe4500bac02f7d064f69c24771e4bde19"
  },
  {
    "id": "hu-04",
    "lang": "hu",
    "difficulty": "medium",
    "title": "Süteményes délután",
    "words": [
      {
        "id": "w1",
        "text": "LISZT",
        "path": [
          3,
          4,
          5,
          6
        ]
      },
      {
        "id": "w2",
        "text": "VAJ",
        "path": [
          17,
          25,
          33
        ]
      },
      {
        "id": "w3",
        "text": "CUKOR",
        "path": [
          35,
          28,
          21,
          14,
          7
        ]
      },
      {
        "id": "w4",
        "text": "TOJÁS",
        "path": [
          0,
          9,
          18,
          27,
          36
        ]
      },
      {
        "id": "w5",
        "text": "TEJ",
        "path": [
          50,
          51,
          52
        ]
      },
      {
        "id": "w6",
        "text": "KAKAÓ",
        "path": [
          23,
          31,
          39,
          47,
          55
        ]
      },
      {
        "id": "w7",
        "text": "MÉZ",
        "path": [
          42,
          43,
          44
        ]
      },
      {
        "id": "w8",
        "text": "FAHÉJ",
        "path": [
          16,
          25,
          34,
          43,
          52
        ]
      },
      {
        "id": "w9",
        "text": "DIÓ",
        "path": [
          26,
          19,
          12
        ]
      },
      {
        "id": "w10",
        "text": "MAZSOLA",
        "path": [
          2,
          11,
          20,
          29,
          38,
          47
        ]
      }
    ],
    "solution": "Édes illat a konyhában",
    "width": 8,
    "height": 7,
    "cells": [
      "T",
      "É",
      "M",
      "L",
      "I",
      "SZ",
      "T",
      "R",
      "D",
      "O",
      "E",
      "A",
      "Ó",
      "S",
      "O",
      "I",
      "F",
      "V",
      "J",
      "I",
      "ZS",
      "K",
      "L",
      "K",
      "L",
      "A",
      "D",
      "Á",
      "U",
      "O",
      "A",
      "A",
      "T",
      "J",
      "H",
      "C",
      "S",
      "A",
      "L",
      "K",
      "K",
      "O",
      "M",
      "É",
      "Z",
      "NY",
      "H",
      "A",
      "Á",
      "B",
      "T",
      "E",
      "J",
      "A",
      "N",
      "Ó"
    ],
    "leftover": [
      1,
      8,
      10,
      13,
      15,
      22,
      24,
      30,
      32,
      37,
      40,
      41,
      45,
      46,
      48,
      49,
      53,
      54
    ],
    "signature": "cfac5193c6fc721acc727fa130a7efa0dcf58843fd3d92ec72f3bb0b40146f09"
  },
  {
    "id": "hu-05",
    "lang": "hu",
    "difficulty": "medium",
    "title": "A kertben",
    "words": [
      {
        "id": "w1",
        "text": "TULIPÁN",
        "path": [
          3,
          4,
          5,
          6,
          7,
          8,
          9
        ]
      },
      {
        "id": "w2",
        "text": "RÓZSA",
        "path": [
          29,
          39,
          49,
          59
        ]
      },
      {
        "id": "w3",
        "text": "IBOLYA",
        "path": [
          50,
          51,
          52,
          53,
          54
        ]
      },
      {
        "id": "w4",
        "text": "ÁRVÁCSKA",
        "path": [
          40,
          41,
          42,
          43,
          44,
          45,
          46
        ]
      },
      {
        "id": "w5",
        "text": "KAPOR",
        "path": [
          25,
          26,
          27,
          28,
          29
        ]
      },
      {
        "id": "w6",
        "text": "PETREZSELYEM",
        "path": [
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19
        ]
      },
      {
        "id": "w7",
        "text": "LOCSOLÓ",
        "path": [
          63,
          64,
          65,
          66,
          67,
          68
        ]
      },
      {
        "id": "w8",
        "text": "ÁGYÁS",
        "path": [
          55,
          56,
          57,
          58
        ]
      },
      {
        "id": "w9",
        "text": "KAPA",
        "path": [
          32,
          33,
          34,
          35
        ]
      },
      {
        "id": "w10",
        "text": "ÁSÓ",
        "path": [
          57,
          48,
          39
        ]
      }
    ],
    "solution": "Virág nyílik a kertben",
    "width": 10,
    "height": 7,
    "cells": [
      "V",
      "I",
      "R",
      "T",
      "U",
      "L",
      "I",
      "P",
      "Á",
      "N",
      "P",
      "E",
      "T",
      "R",
      "E",
      "ZS",
      "E",
      "LY",
      "E",
      "M",
      "Á",
      "G",
      "NY",
      "Í",
      "L",
      "K",
      "A",
      "P",
      "O",
      "R",
      "I",
      "K",
      "K",
      "A",
      "P",
      "A",
      "A",
      "K",
      "E",
      "Ó",
      "Á",
      "R",
      "V",
      "Á",
      "CS",
      "K",
      "A",
      "R",
      "S",
      "ZS",
      "I",
      "B",
      "O",
      "LY",
      "A",
      "Á",
      "GY",
      "Á",
      "S",
      "A",
      "T",
      "B",
      "E",
      "L",
      "O",
      "CS",
      "O",
      "L",
      "Ó",
      "N"
    ],
    "leftover": [
      0,
      1,
      2,
      20,
      21,
      22,
      23,
      24,
      30,
      31,
      36,
      37,
      38,
      47,
      60,
      61,
      62,
      69
    ],
    "signature": "50ffaa418be3385cb0877e18174c297aa94c0f25c11d30b37740b954fcdd5cfb"
  },
  {
    "id": "hu-06",
    "lang": "hu",
    "difficulty": "medium",
    "title": "Vízparti nyár",
    "words": [
      {
        "id": "w1",
        "text": "HOMOK",
        "path": [
          33,
          34,
          35,
          36,
          37
        ]
      },
      {
        "id": "w2",
        "text": "KAGYLÓ",
        "path": [
          2,
          3,
          4,
          5,
          6
        ]
      },
      {
        "id": "w3",
        "text": "HULLÁM",
        "path": [
          50,
          51,
          52,
          53,
          54,
          55
        ]
      },
      {
        "id": "w4",
        "text": "CSÓNAK",
        "path": [
          57,
          58,
          59,
          60,
          61
        ]
      },
      {
        "id": "w5",
        "text": "VITORLA",
        "path": [
          12,
          20,
          28,
          36,
          44,
          52,
          60
        ]
      },
      {
        "id": "w6",
        "text": "NÁDAS",
        "path": [
          7,
          15,
          23,
          31,
          39
        ]
      },
      {
        "id": "w7",
        "text": "BÉKA",
        "path": [
          0,
          9,
          18,
          27
        ]
      },
      {
        "id": "w8",
        "text": "SIRÁLY",
        "path": [
          11,
          20,
          29,
          38,
          47
        ]
      },
      {
        "id": "w9",
        "text": "MATRAC",
        "path": [
          16,
          24,
          32,
          40,
          48,
          56
        ]
      },
      {
        "id": "w10",
        "text": "FÜRDŐ",
        "path": [
          42,
          43,
          44,
          45,
          46
        ]
      }
    ],
    "solution": "Lassan ring a csónak",
    "width": 8,
    "height": 8,
    "cells": [
      "B",
      "L",
      "K",
      "A",
      "GY",
      "L",
      "Ó",
      "N",
      "A",
      "É",
      "S",
      "S",
      "V",
      "S",
      "A",
      "Á",
      "M",
      "N",
      "K",
      "R",
      "I",
      "I",
      "N",
      "D",
      "A",
      "G",
      "A",
      "A",
      "T",
      "R",
      "CS",
      "A",
      "T",
      "H",
      "O",
      "M",
      "O",
      "K",
      "Á",
      "S",
      "R",
      "Ó",
      "F",
      "Ü",
      "R",
      "D",
      "Ő",
      "LY",
      "A",
      "N",
      "H",
      "U",
      "L",
      "L",
      "Á",
      "M",
      "C",
      "CS",
      "Ó",
      "N",
      "A",
      "K",
      "A",
      "K"
    ],
    "leftover": [
      1,
      8,
      10,
      13,
      14,
      17,
      19,
      21,
      22,
      25,
      26,
      30,
      41,
      49,
      62,
      63
    ],
    "signature": "bd7d606ae6e43f9eea87583b0af00824d10ca2301769cd3521c602b782057735"
  },
  {
    "id": "hu-07",
    "lang": "hu",
    "difficulty": "medium",
    "title": "Zenél a szoba",
    "words": [
      {
        "id": "w1",
        "text": "HEGEDŰ",
        "path": [
          62,
          53,
          44,
          35,
          26,
          17
        ]
      },
      {
        "id": "w2",
        "text": "ZONGORA",
        "path": [
          63,
          54,
          45,
          36,
          27,
          18,
          9
        ]
      },
      {
        "id": "w3",
        "text": "FUVOLA",
        "path": [
          61,
          52,
          43,
          34,
          25,
          16
        ]
      },
      {
        "id": "w4",
        "text": "GITÁR",
        "path": [
          20,
          21,
          22,
          23,
          24
        ]
      },
      {
        "id": "w5",
        "text": "DOB",
        "path": [
          30,
          40,
          50
        ]
      },
      {
        "id": "w6",
        "text": "HÁRFA",
        "path": [
          42,
          33,
          24,
          15,
          6
        ]
      },
      {
        "id": "w7",
        "text": "KOTTA",
        "path": [
          65,
          56,
          47,
          38,
          29
        ]
      },
      {
        "id": "w8",
        "text": "DALLAM",
        "path": [
          0,
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "id": "w9",
        "text": "RITMUS",
        "path": [
          18,
          28,
          38,
          48,
          58,
          68
        ]
      },
      {
        "id": "w10",
        "text": "ÉNEK",
        "path": [
          39,
          49,
          59,
          69
        ]
      }
    ],
    "solution": "Dallam száll az ablakból",
    "width": 10,
    "height": 7,
    "cells": [
      "D",
      "A",
      "L",
      "L",
      "A",
      "M",
      "A",
      "D",
      "A",
      "A",
      "L",
      "L",
      "A",
      "M",
      "SZ",
      "F",
      "A",
      "Ű",
      "R",
      "Á",
      "G",
      "I",
      "T",
      "Á",
      "R",
      "L",
      "D",
      "O",
      "I",
      "A",
      "D",
      "L",
      "L",
      "Á",
      "O",
      "E",
      "G",
      "A",
      "T",
      "É",
      "O",
      "Z",
      "H",
      "V",
      "G",
      "N",
      "A",
      "T",
      "M",
      "N",
      "B",
      "B",
      "U",
      "E",
      "O",
      "L",
      "O",
      "A",
      "U",
      "E",
      "K",
      "F",
      "H",
      "Z",
      "B",
      "K",
      "Ó",
      "L",
      "S",
      "K"
    ],
    "leftover": [
      7,
      8,
      10,
      11,
      12,
      13,
      14,
      19,
      31,
      32,
      37,
      41,
      46,
      51,
      55,
      57,
      60,
      64,
      66,
      67
    ],
    "signature": "a8844c12dbe26cfcee948118862b466f873f933d8b8896e87ccb4a8bfbfb5a51"
  },
  {
    "id": "hu-08",
    "lang": "hu",
    "difficulty": "hard",
    "title": "Téli kuckó",
    "words": [
      {
        "id": "w1",
        "text": "SAPKA",
        "path": [
          29,
          39,
          49,
          59,
          69
        ]
      },
      {
        "id": "w2",
        "text": "SÁL",
        "path": [
          66,
          56,
          46
        ]
      },
      {
        "id": "w3",
        "text": "KESZTYŰ",
        "path": [
          28,
          27,
          26,
          25,
          24
        ]
      },
      {
        "id": "w4",
        "text": "CSIZMA",
        "path": [
          54,
          53,
          52,
          51,
          50
        ]
      },
      {
        "id": "w5",
        "text": "KABÁT",
        "path": [
          59,
          58,
          57,
          56,
          55
        ]
      },
      {
        "id": "w6",
        "text": "HÓEMBER",
        "path": [
          18,
          17,
          16,
          15,
          14,
          13,
          12
        ]
      },
      {
        "id": "w7",
        "text": "SZÁNKÓ",
        "path": [
          65,
          64,
          63,
          62,
          61
        ]
      },
      {
        "id": "w8",
        "text": "KORCSOLYA",
        "path": [
          32,
          33,
          34,
          35,
          36,
          37,
          38
        ]
      },
      {
        "id": "w9",
        "text": "POKRÓC",
        "path": [
          4,
          5,
          6,
          7,
          8,
          9
        ]
      },
      {
        "id": "w10",
        "text": "KANDALLÓ",
        "path": [
          41,
          42,
          43,
          44,
          45,
          46,
          47,
          48
        ]
      }
    ],
    "solution": "Jó meleg vár idebent",
    "width": 10,
    "height": 7,
    "cells": [
      "J",
      "Ó",
      "M",
      "E",
      "P",
      "O",
      "K",
      "R",
      "Ó",
      "C",
      "L",
      "E",
      "R",
      "E",
      "B",
      "M",
      "E",
      "Ó",
      "H",
      "G",
      "V",
      "Á",
      "R",
      "I",
      "Ű",
      "TY",
      "SZ",
      "E",
      "K",
      "S",
      "D",
      "E",
      "K",
      "O",
      "R",
      "CS",
      "O",
      "LY",
      "A",
      "A",
      "B",
      "K",
      "A",
      "N",
      "D",
      "A",
      "L",
      "L",
      "Ó",
      "P",
      "A",
      "M",
      "Z",
      "I",
      "CS",
      "T",
      "Á",
      "B",
      "A",
      "K",
      "E",
      "Ó",
      "K",
      "N",
      "Á",
      "SZ",
      "S",
      "N",
      "T",
      "A"
    ],
    "leftover": [
      0,
      1,
      2,
      3,
      10,
      11,
      19,
      20,
      21,
      22,
      23,
      30,
      31,
      40,
      60,
      67,
      68
    ],
    "signature": "c0fe735ff2e89514634cb5096f63d41ca5cdd00a7c375c02c219aac20e3d8454"
  },
  {
    "id": "hu-09",
    "lang": "hu",
    "difficulty": "hard",
    "title": "Műhelytitkok",
    "words": [
      {
        "id": "w1",
        "text": "KALAPÁCS",
        "path": [
          18,
          17,
          16,
          15,
          14,
          13,
          12
        ]
      },
      {
        "id": "w2",
        "text": "FOGÓ",
        "path": [
          1,
          2,
          3,
          4
        ]
      },
      {
        "id": "w3",
        "text": "FŰRÉSZ",
        "path": [
          0,
          10,
          20,
          30,
          40
        ]
      },
      {
        "id": "w4",
        "text": "GYALU",
        "path": [
          6,
          15,
          24,
          33
        ]
      },
      {
        "id": "w5",
        "text": "RESZELŐ",
        "path": [
          20,
          21,
          22,
          23,
          24,
          25
        ]
      },
      {
        "id": "w6",
        "text": "CSAVAR",
        "path": [
          48,
          47,
          46,
          45,
          44
        ]
      },
      {
        "id": "w7",
        "text": "ECSET",
        "path": [
          59,
          48,
          37,
          26
        ]
      },
      {
        "id": "w8",
        "text": "MÉRCE",
        "path": [
          9,
          19,
          29,
          39,
          49
        ]
      },
      {
        "id": "w9",
        "text": "RAGASZTÓ",
        "path": [
          58,
          57,
          56,
          55,
          54,
          53,
          52
        ]
      },
      {
        "id": "w10",
        "text": "LÉTRA",
        "path": [
          41,
          42,
          43,
          44,
          45
        ]
      }
    ],
    "solution": "Szorgos kéz alkot",
    "width": 10,
    "height": 6,
    "cells": [
      "F",
      "F",
      "O",
      "G",
      "Ó",
      "SZ",
      "GY",
      "O",
      "R",
      "M",
      "Ű",
      "G",
      "CS",
      "Á",
      "P",
      "A",
      "L",
      "A",
      "K",
      "É",
      "R",
      "E",
      "SZ",
      "E",
      "L",
      "Ő",
      "T",
      "O",
      "S",
      "R",
      "É",
      "K",
      "É",
      "U",
      "Z",
      "A",
      "L",
      "E",
      "K",
      "C",
      "SZ",
      "L",
      "É",
      "T",
      "R",
      "A",
      "V",
      "A",
      "CS",
      "E",
      "O",
      "T",
      "Ó",
      "T",
      "SZ",
      "A",
      "G",
      "A",
      "R",
      "E"
    ],
    "leftover": [
      5,
      7,
      8,
      11,
      27,
      28,
      31,
      32,
      34,
      35,
      36,
      38,
      50,
      51
    ],
    "signature": "b0509b7867dbee3c79a927772eb12e86457b9c0c5811eb42981a890a7311c8fe"
  },
  {
    "id": "hu-10",
    "lang": "hu",
    "difficulty": "hard",
    "title": "Csillagos este",
    "words": [
      {
        "id": "w1",
        "text": "HOLD",
        "path": [
          60,
          51,
          42,
          33
        ]
      },
      {
        "id": "w2",
        "text": "CSILLAG",
        "path": [
          39,
          38,
          37,
          36,
          35,
          34
        ]
      },
      {
        "id": "w3",
        "text": "BOLYGÓ",
        "path": [
          61,
          51,
          41,
          31,
          21
        ]
      },
      {
        "id": "w4",
        "text": "ÜSTÖKÖS",
        "path": [
          9,
          8,
          7,
          6,
          5,
          4,
          3
        ]
      },
      {
        "id": "w5",
        "text": "TELESZKÓP",
        "path": [
          27,
          26,
          25,
          24,
          23,
          22,
          21,
          20
        ]
      },
      {
        "id": "w6",
        "text": "RAKÉTA",
        "path": [
          18,
          17,
          16,
          15,
          14,
          13
        ]
      },
      {
        "id": "w7",
        "text": "ŰRHAJÓ",
        "path": [
          57,
          56,
          55,
          54,
          53,
          52
        ]
      },
      {
        "id": "w8",
        "text": "GALAXIS",
        "path": [
          49,
          48,
          47,
          46,
          45,
          44,
          43
        ]
      },
      {
        "id": "w9",
        "text": "METEOR",
        "path": [
          68,
          67,
          66,
          65,
          64,
          63
        ]
      },
      {
        "id": "w10",
        "text": "PÁLYA",
        "path": [
          10,
          11,
          12,
          13
        ]
      }
    ],
    "solution": "Fény ragyog az égen",
    "width": 10,
    "height": 7,
    "cells": [
      "F",
      "É",
      "NY",
      "S",
      "Ö",
      "K",
      "Ö",
      "T",
      "S",
      "Ü",
      "P",
      "Á",
      "LY",
      "A",
      "T",
      "É",
      "K",
      "A",
      "R",
      "R",
      "P",
      "Ó",
      "K",
      "SZ",
      "E",
      "L",
      "E",
      "T",
      "A",
      "GY",
      "O",
      "G",
      "G",
      "D",
      "G",
      "A",
      "L",
      "L",
      "I",
      "CS",
      "A",
      "LY",
      "L",
      "S",
      "I",
      "X",
      "A",
      "L",
      "A",
      "G",
      "Z",
      "O",
      "Ó",
      "J",
      "A",
      "H",
      "R",
      "Ű",
      "É",
      "G",
      "H",
      "B",
      "E",
      "R",
      "O",
      "E",
      "T",
      "E",
      "M",
      "N"
    ],
    "leftover": [
      0,
      1,
      2,
      19,
      28,
      29,
      30,
      32,
      40,
      50,
      58,
      59,
      62,
      69
    ],
    "signature": "46ae1955afb89e2c8be8f4d8eadc5f3fad684fe0c12c90e726ec8350152da23c"
  },
  {
    "id": "hu-11", "lang": "hu", "difficulty": "easy",
    "title": "Vasárnapi ebéd",
    "words": [
      {"id": "w1", "text": "LEVES", "path": [24, 33, 42, 51, 60]},
      {"id": "w2", "text": "GALUSKA", "path": [7, 16, 25, 34, 43, 52, 61]},
      {"id": "w3", "text": "PÖRKÖLT", "path": [9, 18, 27, 36, 45, 54, 63]},
      {"id": "w4", "text": "SALÁTA", "path": [11, 12, 13, 14, 15, 16]},
      {"id": "w5", "text": "KENYÉR", "path": [2, 3, 4, 5, 6]},
      {"id": "w6", "text": "TÁNYÉR", "path": [20, 29, 38, 47, 56]},
      {"id": "w7", "text": "KANÁL", "path": [21, 30, 39, 48, 57]},
      {"id": "w8", "text": "VILLA", "path": [22, 23, 24, 25, 26]},
      {"id": "w9", "text": "POHÁR", "path": [35, 44, 53, 62, 71]},
      {"id": "w10", "text": "TERÍTŐ", "path": [63, 64, 65, 66, 67, 68]}
    ],
    "solution": "Jó étvágyat mindenkinek",
    "width": 9, "height": 8,
    "cells": ["J", "Ó", "K", "E", "NY", "É", "R", "G", "É", "P", "T", "S", "A", "L", "Á", "T", "A", "V", "Ö", "Á", "T", "K", "V", "I", "L", "L", "A", "R", "GY", "Á", "A", "A", "T", "E", "U", "P", "K", "M", "NY", "N", "I", "N", "V", "S", "O", "Ö", "D", "É", "Á", "E", "N", "E", "K", "H", "L", "K", "R", "L", "I", "N", "S", "A", "Á", "T", "E", "R", "Í", "T", "Ő", "E", "K", "R"],
    "leftover": [0, 1, 8, 10, 17, 19, 28, 31, 32, 37, 40, 41, 46, 49, 50, 55, 58, 59, 69, 70],
    "signature": "f4b86f3512f71a16a73a4afc0716ba344c59fd381ce10e75777a5415d56bc44a"
  },
  {
    "id": "hu-12", "lang": "hu", "difficulty": "easy",
    "title": "A tanyán",
    "words": [
      {"id": "w1", "text": "BOCI", "path": [11, 12, 13, 14]},
      {"id": "w2", "text": "CSIRKE", "path": [0, 1, 2, 3, 4]},
      {"id": "w3", "text": "KACSA", "path": [20, 30, 40, 50]},
      {"id": "w4", "text": "KECSKE", "path": [6, 16, 26, 36, 46]},
      {"id": "w5", "text": "BÁRÁNY", "path": [55, 56, 57, 58, 59]},
      {"id": "w6", "text": "CSIKÓ", "path": [8, 18, 28, 38]},
      {"id": "w7", "text": "PULYKA", "path": [31, 32, 33, 34, 35]},
      {"id": "w8", "text": "KUTYA", "path": [22, 32, 42, 52]},
      {"id": "w9", "text": "NYÚL", "path": [29, 39, 49]},
      {"id": "w10", "text": "GALAMB", "path": [5, 15, 25, 35, 45, 55]}
    ],
    "solution": "Kukorékol már a kakas",
    "width": 10, "height": 6,
    "cells": ["CS", "I", "R", "K", "E", "G", "K", "K", "CS", "U", "K", "B", "O", "C", "I", "A", "E", "O", "I", "R", "K", "É", "K", "K", "O", "L", "CS", "L", "K", "NY", "A", "P", "U", "LY", "K", "A", "K", "M", "Ó", "Ú", "CS", "Á", "TY", "R", "A", "M", "E", "K", "A", "L", "A", "K", "A", "A", "S", "B", "Á", "R", "Á", "NY"],
    "leftover": [7, 9, 10, 17, 19, 21, 23, 24, 27, 37, 41, 43, 44, 47, 48, 51, 53, 54],
    "signature": "efa35bf8ab6df806d83a2d4ffcd5ce9a0362f971d3258d1ed19397b403ca9b10"
  },
  {
    "id": "hu-13", "lang": "hu", "difficulty": "easy",
    "title": "Vonattal",
    "words": [
      {"id": "w1", "text": "MOZDONY", "path": [15, 23, 31, 39, 47, 55]},
      {"id": "w2", "text": "KALAUZ", "path": [26, 27, 28, 29, 30, 31]},
      {"id": "w3", "text": "PERON", "path": [17, 25, 33, 41, 49]},
      {"id": "w4", "text": "JEGY", "path": [9, 10, 11]},
      {"id": "w5", "text": "BŐRÖND", "path": [57, 58, 59, 60, 61, 62]},
      {"id": "w6", "text": "ABLAK", "path": [12, 20, 28, 36, 44]},
      {"id": "w7", "text": "VÁGÁNY", "path": [2, 3, 4, 5, 6]},
      {"id": "w8", "text": "ÁLLOMÁS", "path": [8, 16, 24, 32, 40, 48, 56]},
      {"id": "w9", "text": "ALAGÚT", "path": [13, 21, 29, 37, 45, 53]},
      {"id": "w10", "text": "VÁLTÓ", "path": [50, 51, 52, 53, 54]}
    ],
    "solution": "Jó utat kívánunk",
    "width": 8, "height": 8,
    "cells": ["J", "Ó", "V", "Á", "G", "Á", "NY", "U", "Á", "J", "E", "GY", "A", "A", "T", "M", "L", "P", "A", "T", "B", "L", "K", "O", "L", "E", "K", "A", "L", "A", "U", "Z", "O", "R", "Í", "V", "A", "G", "Á", "D", "M", "O", "N", "U", "K", "Ú", "N", "O", "Á", "N", "V", "Á", "L", "T", "Ó", "NY", "S", "B", "Ő", "R", "Ö", "N", "D", "K"],
    "leftover": [0, 1, 7, 14, 18, 19, 22, 34, 35, 38, 42, 43, 46, 63],
    "signature": "2438ddb0f9fc91897411daaf6a48efa9063fd4f5f02692030adfc744f0d20fdc"
  },
  {
    "id": "hu-14", "lang": "hu", "difficulty": "medium",
    "title": "Volt egyszer egy mese",
    "words": [
      {"id": "w1", "text": "KIRÁLY", "path": [16, 25, 34, 43, 52]},
      {"id": "w2", "text": "SÁRKÁNY", "path": [3, 4, 5, 6, 7, 8]},
      {"id": "w3", "text": "TÜNDÉR", "path": [45, 37, 29, 21, 13, 5]},
      {"id": "w4", "text": "TÁLTOS", "path": [0, 10, 20, 30, 40, 50]},
      {"id": "w5", "text": "PALOTA", "path": [57, 58, 59, 60, 61, 62]},
      {"id": "w6", "text": "KORONA", "path": [6, 15, 24, 33, 42, 51]},
      {"id": "w7", "text": "VARÁZSLÓ", "path": [63, 64, 65, 66, 67, 68, 69]},
      {"id": "w8", "text": "MANÓ", "path": [2, 12, 22, 32]},
      {"id": "w9", "text": "ÓRIÁS", "path": [55, 47, 39, 31, 23]},
      {"id": "w10", "text": "VITÉZ", "path": [17, 26, 35, 44, 53]}
    ],
    "solution": "Itt a vége fuss el véle",
    "width": 9, "height": 8,
    "cells": ["T", "I", "M", "S", "Á", "R", "K", "Á", "NY", "T", "Á", "T", "A", "É", "A", "O", "K", "V", "V", "É", "L", "D", "N", "S", "R", "I", "I", "G", "E", "N", "T", "Á", "Ó", "O", "R", "T", "F", "Ü", "U", "I", "O", "S", "N", "Á", "É", "T", "S", "R", "E", "L", "S", "A", "LY", "Z", "V", "Ó", "É", "P", "A", "L", "O", "T", "A", "V", "A", "R", "Á", "ZS", "L", "Ó", "L", "E"],
    "leftover": [1, 9, 11, 14, 18, 19, 27, 28, 36, 38, 41, 46, 48, 49, 54, 56, 70, 71],
    "signature": "69bd73529c11fd3a2604eded6b5cb415fc06e48c4c59e1c2a30b0ae35f541ef9"
  },
  {
    "id": "hu-15", "lang": "hu", "difficulty": "medium",
    "title": "Őszi séta",
    "words": [
      {"id": "w1", "text": "AVAR", "path": [24, 35, 46, 57]},
      {"id": "w2", "text": "GESZTENYE", "path": [13, 14, 15, 16, 17, 18, 19]},
      {"id": "w3", "text": "MAKK", "path": [20, 30, 40, 50]},
      {"id": "w4", "text": "ESERNYŐ", "path": [54, 45, 36, 27, 18, 9]},
      {"id": "w5", "text": "SZÉL", "path": [22, 33, 44]},
      {"id": "w6", "text": "SÜTŐTÖK", "path": [0, 1, 2, 3, 4, 5, 6]},
      {"id": "w7", "text": "MUST", "path": [23, 34, 45, 56]},
      {"id": "w8", "text": "VARJÚ", "path": [11, 21, 31, 41, 51]},
      {"id": "w9", "text": "SZÜRET", "path": [25, 26, 27, 28, 29]},
      {"id": "w10", "text": "KÖD", "path": [39, 49, 59]}
    ],
    "solution": "Sárgul már a diófa",
    "width": 10, "height": 6,
    "cells": ["S", "Ü", "T", "Ő", "T", "Ö", "K", "S", "Á", "Ő", "R", "V", "G", "G", "E", "SZ", "T", "E", "NY", "E", "M", "A", "SZ", "M", "A", "SZ", "Ü", "R", "E", "T", "A", "R", "U", "É", "U", "V", "E", "L", "M", "K", "K", "J", "Á", "R", "L", "S", "A", "A", "D", "Ö", "K", "Ú", "I", "Ó", "E", "F", "T", "R", "A", "D"],
    "leftover": [7, 8, 10, 12, 32, 37, 38, 42, 43, 47, 48, 52, 53, 55, 58],
    "signature": "2d13f193a49352a09dd9bfa5e483c5ff82a2c3762e32d7960adf3ed37d2ff0f0"
  },
  {
    "id": "hu-16", "lang": "hu", "difficulty": "medium",
    "title": "Megjött a posta",
    "words": [
      {"id": "w1", "text": "BÉLYEG", "path": [0, 9, 18, 27, 36]},
      {"id": "w2", "text": "BORÍTÉK", "path": [0, 1, 2, 3, 4, 5, 6]},
      {"id": "w3", "text": "CSOMAG", "path": [10, 11, 12, 13, 14]},
      {"id": "w4", "text": "KÉPESLAP", "path": [6, 15, 24, 33, 42, 51, 60, 69]},
      {"id": "w5", "text": "CÍMZÉS", "path": [47, 39, 31, 23, 15, 7]},
      {"id": "w6", "text": "ÚJSÁG", "path": [22, 32, 42, 52, 62]},
      {"id": "w7", "text": "PECSÉT", "path": [19, 28, 37, 46, 55]},
      {"id": "w8", "text": "TÁVIRAT", "path": [55, 56, 57, 58, 59, 60, 61]},
      {"id": "w9", "text": "KERÉKPÁR", "path": [64, 65, 66, 67, 68, 69, 70, 71]},
      {"id": "w10", "text": "CSENGŐ", "path": [10, 20, 30, 40, 50]}
    ],
    "solution": "Levél jött egy baráttól",
    "width": 9, "height": 8,
    "cells": ["B", "O", "R", "Í", "T", "É", "K", "S", "L", "É", "CS", "O", "M", "A", "G", "É", "E", "V", "LY", "P", "E", "É", "Ú", "Z", "P", "L", "J", "E", "E", "Ö", "N", "M", "J", "E", "T", "T", "G", "CS", "E", "Í", "G", "GY", "S", "B", "A", "R", "É", "C", "Á", "T", "Ő", "L", "Á", "T", "Ó", "T", "Á", "V", "I", "R", "A", "T", "G", "L", "K", "E", "R", "É", "K", "P", "Á", "R"],
    "leftover": [8, 16, 17, 21, 25, 26, 29, 34, 35, 38, 41, 43, 44, 45, 48, 49, 53, 54, 63],
    "signature": "3944ab05e2d924cb14f5172040ff5e4c15a459215ab14e4d664333e4bfb97e9c"
  },
  {
    "id": "hu-17", "lang": "hu", "difficulty": "medium",
    "title": "Sportnap",
    "words": [
      {"id": "w1", "text": "LABDA", "path": [8, 17, 26, 35, 44]},
      {"id": "w2", "text": "KAPUS", "path": [43, 44, 45, 46, 47]},
      {"id": "w3", "text": "FUTÓPÁLYA", "path": [48, 49, 50, 51, 52, 53, 54, 55]},
      {"id": "w4", "text": "ÚSZÁS", "path": [16, 24, 32, 40]},
      {"id": "w5", "text": "VÍVÁS", "path": [15, 23, 31, 39, 47]},
      {"id": "w6", "text": "KOSÁR", "path": [2, 11, 20, 29, 38]},
      {"id": "w7", "text": "BÍRÓ", "path": [26, 19, 12, 5]},
      {"id": "w8", "text": "ÉREM", "path": [0, 9, 18, 27]},
      {"id": "w9", "text": "SÍP", "path": [25, 33, 41]},
      {"id": "w10", "text": "TORNA", "path": [10, 11, 12, 13, 14]}
    ],
    "solution": "Ma mindenki győz",
    "width": 8, "height": 7,
    "cells": ["É", "M", "K", "A", "M", "Ó", "I", "N", "L", "R", "T", "O", "R", "N", "A", "V", "Ú", "A", "E", "Í", "S", "D", "E", "Í", "SZ", "S", "B", "M", "N", "Á", "K", "V", "Á", "Í", "I", "D", "GY", "Ő", "R", "Á", "S", "P", "Z", "K", "A", "P", "U", "S", "F", "U", "T", "Ó", "P", "Á", "LY", "A"],
    "leftover": [1, 3, 4, 6, 7, 21, 22, 28, 30, 34, 36, 37, 42],
    "signature": "766e05f0bc9110b1e27f6e34b5f82182d6cdc9d54bcd3d02f971e4171aebf2e6"
  },
  {
    "id": "hu-18", "lang": "hu", "difficulty": "hard",
    "title": "Este a színházban",
    "words": [
      {"id": "w1", "text": "FÜGGÖNY", "path": [69, 58, 47, 36, 25, 14]},
      {"id": "w2", "text": "SZÍNPAD", "path": [10, 21, 32, 43, 54, 65]},
      {"id": "w3", "text": "SÚGÓ", "path": [40, 31, 22, 13]},
      {"id": "w4", "text": "JELMEZ", "path": [15, 24, 33, 42, 51, 60]},
      {"id": "w5", "text": "DÍSZLET", "path": [59, 49, 39, 29, 19, 9]},
      {"id": "w6", "text": "TAPS", "path": [48, 38, 28, 18]},
      {"id": "w7", "text": "NÉZŐTÉR", "path": [67, 56, 45, 34, 23, 12, 1]},
      {"id": "w8", "text": "KULISSZA", "path": [62, 53, 44, 35, 26, 17, 8]},
      {"id": "w9", "text": "PÁHOLY", "path": [28, 37, 46, 55, 64]},
      {"id": "w10", "text": "PARÓKA", "path": [3, 4, 5, 6, 7, 8]}
    ],
    "solution": "Kialszanak a fények",
    "width": 10, "height": 7,
    "cells": ["K", "R", "I", "P", "A", "R", "Ó", "K", "A", "T", "SZ", "A", "É", "Ó", "NY", "J", "L", "SZ", "S", "E", "SZ", "Í", "G", "T", "E", "Ö", "S", "A", "P", "L", "N", "Ú", "N", "L", "Ő", "I", "G", "Á", "A", "SZ", "S", "A", "M", "P", "L", "Z", "H", "G", "T", "Í", "K", "E", "A", "U", "A", "O", "É", "F", "Ü", "D", "Z", "É", "K", "NY", "LY", "D", "E", "N", "K", "F"],
    "leftover": [0, 2, 11, 16, 20, 27, 30, 41, 50, 52, 57, 61, 63, 66, 68],
    "signature": "9131b22fa18bf02d033f52b2ad8790294c5e4aae33342a97d284522016f984eb"
  },
  {
    "id": "hu-19", "lang": "hu", "difficulty": "hard",
    "title": "Madárdal",
    "words": [
      {"id": "w1", "text": "GÓLYA", "path": [13, 23, 33, 43]},
      {"id": "w2", "text": "FECSKE", "path": [53, 52, 51, 50, 49]},
      {"id": "w3", "text": "HARKÁLY", "path": [26, 34, 42, 50, 58, 66]},
      {"id": "w4", "text": "CINEGE", "path": [3, 4, 5, 6, 7, 8]},
      {"id": "w5", "text": "RIGÓ", "path": [67, 68, 69, 70]},
      {"id": "w6", "text": "PACSIRTA", "path": [71, 61, 51, 41, 31, 21, 11]},
      {"id": "w7", "text": "FÜLEMÜLE", "path": [64, 56, 48, 40, 32, 24, 16, 8]},
      {"id": "w8", "text": "GERLE", "path": [63, 54, 45, 36, 27]},
      {"id": "w9", "text": "KAKUKK", "path": [2, 11, 20, 29, 38, 47]},
      {"id": "w10", "text": "SÓLYOM", "path": [37, 28, 19, 10, 1]}
    ],
    "solution": "Hallgasd a hajnali dalt",
    "width": 9, "height": 8,
    "cells": ["H", "M", "K", "C", "I", "N", "E", "G", "E", "A", "O", "A", "L", "G", "L", "G", "L", "A", "S", "LY", "K", "T", "D", "Ó", "Ü", "A", "H", "E", "Ó", "U", "H", "R", "M", "LY", "A", "A", "L", "S", "K", "J", "E", "I", "R", "A", "N", "R", "A", "K", "L", "E", "K", "CS", "E", "F", "E", "L", "Ü", "I", "Á", "D", "A", "A", "L", "G", "F", "T", "LY", "R", "I", "G", "Ó", "P"],
    "leftover": [0, 9, 12, 14, 15, 17, 18, 22, 25, 30, 35, 39, 44, 46, 55, 57, 59, 60, 62, 65],
    "signature": "45f5b88881268f2809bebb3cf674368ddd071c34574d9bcebe0db7fd986c8be5"
  },
  {
    "id": "hu-20", "lang": "hu", "difficulty": "hard",
    "title": "Régi mesterek",
    "words": [
      {"id": "w1", "text": "KOVÁCS", "path": [59, 49, 39, 29, 19]},
      {"id": "w2", "text": "TAKÁCS", "path": [6, 14, 22, 30, 38]},
      {"id": "w3", "text": "FAZEKAS", "path": [56, 48, 40, 32, 24, 16, 8]},
      {"id": "w4", "text": "MOLNÁR", "path": [3, 13, 23, 33, 43, 53]},
      {"id": "w5", "text": "PÉK", "path": [47, 46, 45]},
      {"id": "w6", "text": "CIPÉSZ", "path": [4, 12, 20, 28, 36]},
      {"id": "w7", "text": "SZABÓ", "path": [31, 21, 11, 1]},
      {"id": "w8", "text": "BOGNÁR", "path": [57, 49, 41, 33, 25, 17]},
      {"id": "w9", "text": "HALÁSZ", "path": [0, 9, 18, 27, 36]},
      {"id": "w10", "text": "ÓRÁS", "path": [61, 52, 43, 34]}
    ],
    "solution": "Mesterségem címere",
    "width": 9, "height": 7,
    "cells": ["H", "Ó", "M", "M", "C", "E", "T", "S", "S", "A", "T", "B", "I", "O", "A", "E", "A", "R", "L", "CS", "P", "A", "K", "L", "K", "Á", "R", "Á", "É", "Á", "Á", "SZ", "E", "N", "S", "S", "SZ", "É", "CS", "V", "Z", "G", "G", "Á", "E", "K", "É", "P", "A", "O", "M", "C", "R", "R", "Í", "M", "F", "B", "E", "K", "R", "Ó", "E"],
    "leftover": [2, 5, 7, 10, 15, 26, 35, 37, 42, 44, 50, 51, 54, 55, 58, 60, 62],
    "signature": "e274e2fc4df4e0282109c3cde7c9e3cbf2b27007a140c36325f41c175806e37e"
  },
  {
    "id": "en-01",
    "lang": "en",
    "difficulty": "easy",
    "title": "A pot of tea",
    "words": [
      {
        "id": "w1",
        "text": "KETTLE",
        "path": [
          19,
          27,
          35,
          43,
          51,
          59
        ]
      },
      {
        "id": "w2",
        "text": "TEAPOT",
        "path": [
          26,
          27,
          28,
          29,
          30,
          31
        ]
      },
      {
        "id": "w3",
        "text": "BISCUIT",
        "path": [
          8,
          9,
          10,
          11,
          12,
          13,
          14
        ]
      },
      {
        "id": "w4",
        "text": "SAUCER",
        "path": [
          16,
          24,
          32,
          40,
          48,
          56
        ]
      },
      {
        "id": "w5",
        "text": "SPOON",
        "path": [
          21,
          29,
          37,
          45,
          53
        ]
      },
      {
        "id": "w6",
        "text": "MILK",
        "path": [
          1,
          9,
          17,
          25
        ]
      },
      {
        "id": "w7",
        "text": "SUGAR",
        "path": [
          4,
          12,
          20,
          28,
          36
        ]
      },
      {
        "id": "w8",
        "text": "LEMON",
        "path": [
          58,
          59,
          60,
          61,
          62
        ]
      },
      {
        "id": "w9",
        "text": "HONEY",
        "path": [
          22,
          30,
          38,
          46,
          54
        ]
      },
      {
        "id": "w10",
        "text": "MUG",
        "path": [
          41,
          49,
          57
        ]
      }
    ],
    "solution": "Time for a little break",
    "width": 8,
    "height": 8,
    "cells": [
      "T",
      "M",
      "I",
      "M",
      "S",
      "E",
      "F",
      "O",
      "B",
      "I",
      "S",
      "C",
      "U",
      "I",
      "T",
      "R",
      "S",
      "L",
      "A",
      "K",
      "G",
      "S",
      "H",
      "L",
      "A",
      "K",
      "T",
      "E",
      "A",
      "P",
      "O",
      "T",
      "U",
      "I",
      "T",
      "T",
      "R",
      "O",
      "N",
      "T",
      "C",
      "M",
      "L",
      "T",
      "E",
      "O",
      "E",
      "B",
      "E",
      "U",
      "R",
      "L",
      "E",
      "N",
      "Y",
      "A",
      "R",
      "G",
      "L",
      "E",
      "M",
      "O",
      "N",
      "K"
    ],
    "leftover": [
      0,
      2,
      3,
      5,
      6,
      7,
      15,
      18,
      23,
      33,
      34,
      39,
      42,
      44,
      47,
      50,
      52,
      55,
      63
    ],
    "signature": "d106380f47415037e74148df10d4fb183afad38fd037dd33f68a5091df7ed39b"
  },
  {
    "id": "en-02",
    "lang": "en",
    "difficulty": "easy",
    "title": "At the seaside",
    "words": [
      {
        "id": "w1",
        "text": "BEACH",
        "path": [
          27,
          28,
          29,
          30,
          31
        ]
      },
      {
        "id": "w2",
        "text": "SHELL",
        "path": [
          4,
          5,
          6,
          7,
          8
        ]
      },
      {
        "id": "w3",
        "text": "BUCKET",
        "path": [
          14,
          23,
          32,
          41,
          50,
          59
        ]
      },
      {
        "id": "w4",
        "text": "SPADE",
        "path": [
          26,
          35,
          44,
          53,
          62
        ]
      },
      {
        "id": "w5",
        "text": "TOWEL",
        "path": [
          1,
          10,
          19,
          28,
          37
        ]
      },
      {
        "id": "w6",
        "text": "WAVE",
        "path": [
          20,
          29,
          38,
          47
        ]
      },
      {
        "id": "w7",
        "text": "SAND",
        "path": [
          15,
          24,
          33,
          42
        ]
      },
      {
        "id": "w8",
        "text": "PIER",
        "path": [
          34,
          43,
          52,
          61
        ]
      },
      {
        "id": "w9",
        "text": "GULL",
        "path": [
          54,
          55,
          56,
          57
        ]
      },
      {
        "id": "w10",
        "text": "BOAT",
        "path": [
          9,
          10,
          11,
          12
        ]
      }
    ],
    "solution": "Footprints by the water",
    "width": 9,
    "height": 7,
    "cells": [
      "F",
      "T",
      "O",
      "O",
      "S",
      "H",
      "E",
      "L",
      "L",
      "B",
      "O",
      "A",
      "T",
      "T",
      "B",
      "S",
      "P",
      "R",
      "I",
      "W",
      "W",
      "N",
      "T",
      "U",
      "A",
      "S",
      "S",
      "B",
      "E",
      "A",
      "C",
      "H",
      "C",
      "N",
      "P",
      "P",
      "B",
      "L",
      "V",
      "Y",
      "T",
      "K",
      "D",
      "I",
      "A",
      "H",
      "E",
      "E",
      "W",
      "A",
      "E",
      "T",
      "E",
      "D",
      "G",
      "U",
      "L",
      "L",
      "E",
      "T",
      "R",
      "R",
      "E"
    ],
    "leftover": [
      0,
      2,
      3,
      13,
      16,
      17,
      18,
      21,
      22,
      25,
      36,
      39,
      40,
      45,
      46,
      48,
      49,
      51,
      58,
      60
    ],
    "signature": "fedb8832e59ed250d2363d31f092a6e6fb8bce1aacb14eb5e9fcab95320bd76b"
  },
  {
    "id": "en-03",
    "lang": "en",
    "difficulty": "easy",
    "title": "Rainy afternoon",
    "words": [
      {
        "id": "w1",
        "text": "PUDDLE",
        "path": [
          0,
          10,
          20,
          30,
          40,
          50
        ]
      },
      {
        "id": "w2",
        "text": "CLOUD",
        "path": [
          17,
          27,
          37,
          47,
          57
        ]
      },
      {
        "id": "w3",
        "text": "DRIZZLE",
        "path": [
          18,
          28,
          38,
          48,
          58,
          68,
          78
        ]
      },
      {
        "id": "w4",
        "text": "RAINCOAT",
        "path": [
          5,
          15,
          25,
          35,
          45,
          55,
          65,
          75
        ]
      },
      {
        "id": "w5",
        "text": "BOOTS",
        "path": [
          1,
          11,
          21,
          31,
          41
        ]
      },
      {
        "id": "w6",
        "text": "UMBRELLA",
        "path": [
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9
        ]
      },
      {
        "id": "w7",
        "text": "WINDOW",
        "path": [
          51,
          52,
          53,
          54,
          55,
          56
        ]
      },
      {
        "id": "w8",
        "text": "THUNDER",
        "path": [
          19,
          29,
          39,
          49,
          59,
          69,
          79
        ]
      },
      {
        "id": "w9",
        "text": "GUTTER",
        "path": [
          72,
          73,
          74,
          75,
          76,
          77
        ]
      },
      {
        "id": "w10",
        "text": "SPLASH",
        "path": [
          62,
          63,
          64,
          65,
          66,
          67
        ]
      }
    ],
    "solution": "Listen to the raindrops",
    "width": 10,
    "height": 8,
    "cells": [
      "P",
      "B",
      "U",
      "M",
      "B",
      "R",
      "E",
      "L",
      "L",
      "A",
      "U",
      "O",
      "L",
      "I",
      "S",
      "A",
      "T",
      "C",
      "D",
      "T",
      "D",
      "O",
      "E",
      "N",
      "T",
      "I",
      "O",
      "L",
      "R",
      "H",
      "D",
      "T",
      "T",
      "H",
      "E",
      "N",
      "R",
      "O",
      "I",
      "U",
      "L",
      "S",
      "A",
      "I",
      "N",
      "C",
      "D",
      "U",
      "Z",
      "N",
      "E",
      "W",
      "I",
      "N",
      "D",
      "O",
      "W",
      "D",
      "Z",
      "D",
      "R",
      "O",
      "S",
      "P",
      "L",
      "A",
      "S",
      "H",
      "L",
      "E",
      "P",
      "S",
      "G",
      "U",
      "T",
      "T",
      "E",
      "R",
      "E",
      "R"
    ],
    "leftover": [
      12,
      13,
      14,
      16,
      22,
      23,
      24,
      26,
      32,
      33,
      34,
      36,
      42,
      43,
      44,
      46,
      60,
      61,
      70,
      71
    ],
    "signature": "90ff5a6d994d4f0449182b72a1312a1bd2c35aad5a83c38a774c2f80cdf405a0"
  },
  {
    "id": "en-04",
    "lang": "en",
    "difficulty": "medium",
    "title": "The bookshop",
    "words": [
      {
        "id": "w1",
        "text": "NOVEL",
        "path": [
          1,
          2,
          3,
          4,
          5
        ]
      },
      {
        "id": "w2",
        "text": "POETRY",
        "path": [
          60,
          51,
          42,
          33,
          24,
          15
        ]
      },
      {
        "id": "w3",
        "text": "SHELF",
        "path": [
          18,
          28,
          38,
          48,
          58
        ]
      },
      {
        "id": "w4",
        "text": "COVER",
        "path": [
          17,
          27,
          37,
          47,
          57
        ]
      },
      {
        "id": "w5",
        "text": "AUTHOR",
        "path": [
          6,
          16,
          26,
          36,
          46,
          56
        ]
      },
      {
        "id": "w6",
        "text": "PAPER",
        "path": [
          20,
          21,
          22,
          23,
          24
        ]
      },
      {
        "id": "w7",
        "text": "STORY",
        "path": [
          11,
          12,
          13,
          14,
          15
        ]
      },
      {
        "id": "w8",
        "text": "CHAPTER",
        "path": [
          62,
          63,
          64,
          65,
          66,
          67,
          68
        ]
      },
      {
        "id": "w9",
        "text": "SPINE",
        "path": [
          19,
          29,
          39,
          49,
          59
        ]
      },
      {
        "id": "w10",
        "text": "FABLE",
        "path": [
          61,
          52,
          43,
          34,
          25
        ]
      }
    ],
    "solution": "Another world awaits",
    "width": 10,
    "height": 7,
    "cells": [
      "A",
      "N",
      "O",
      "V",
      "E",
      "L",
      "A",
      "N",
      "O",
      "T",
      "H",
      "S",
      "T",
      "O",
      "R",
      "Y",
      "U",
      "C",
      "S",
      "S",
      "P",
      "A",
      "P",
      "E",
      "R",
      "E",
      "T",
      "O",
      "H",
      "P",
      "E",
      "R",
      "W",
      "T",
      "L",
      "O",
      "H",
      "V",
      "E",
      "I",
      "R",
      "L",
      "E",
      "B",
      "D",
      "A",
      "O",
      "E",
      "L",
      "N",
      "W",
      "O",
      "A",
      "A",
      "I",
      "T",
      "R",
      "R",
      "F",
      "E",
      "P",
      "F",
      "C",
      "H",
      "A",
      "P",
      "T",
      "E",
      "R",
      "S"
    ],
    "leftover": [
      0,
      7,
      8,
      9,
      10,
      30,
      31,
      32,
      35,
      40,
      41,
      44,
      45,
      50,
      53,
      54,
      55,
      69
    ],
    "signature": "693235132adddb6eb347fc8cb2763321bc586963d7e4f885833c22173e300e2b"
  },
  {
    "id": "en-05",
    "lang": "en",
    "difficulty": "medium",
    "title": "Garden visitors",
    "words": [
      {
        "id": "w1",
        "text": "ROBIN",
        "path": [
          0,
          1,
          2,
          3,
          4
        ]
      },
      {
        "id": "w2",
        "text": "THRUSH",
        "path": [
          16,
          24,
          32,
          40,
          48,
          56
        ]
      },
      {
        "id": "w3",
        "text": "SPARROW",
        "path": [
          9,
          10,
          11,
          12,
          13,
          14,
          15
        ]
      },
      {
        "id": "w4",
        "text": "FINCH",
        "path": [
          25,
          34,
          43,
          52,
          61
        ]
      },
      {
        "id": "w5",
        "text": "WREN",
        "path": [
          33,
          41,
          49,
          57
        ]
      },
      {
        "id": "w6",
        "text": "BADGER",
        "path": [
          2,
          11,
          20,
          29,
          38,
          47
        ]
      },
      {
        "id": "w7",
        "text": "HEDGEHOG",
        "path": [
          56,
          49,
          42,
          35,
          28,
          21,
          14,
          7
        ]
      },
      {
        "id": "w8",
        "text": "MOTH",
        "path": [
          60,
          53,
          46,
          39
        ]
      },
      {
        "id": "w9",
        "text": "BEETLE",
        "path": [
          22,
          30,
          38,
          46,
          54,
          62
        ]
      },
      {
        "id": "w10",
        "text": "SNAIL",
        "path": [
          18,
          27,
          36,
          45,
          54
        ]
      }
    ],
    "solution": "Leave a corner wild",
    "width": 8,
    "height": 8,
    "cells": [
      "R",
      "O",
      "B",
      "I",
      "N",
      "L",
      "E",
      "G",
      "A",
      "S",
      "P",
      "A",
      "R",
      "R",
      "O",
      "W",
      "T",
      "V",
      "S",
      "E",
      "D",
      "H",
      "B",
      "A",
      "H",
      "F",
      "C",
      "N",
      "E",
      "G",
      "E",
      "O",
      "R",
      "W",
      "I",
      "G",
      "A",
      "R",
      "E",
      "H",
      "U",
      "R",
      "D",
      "N",
      "N",
      "I",
      "T",
      "R",
      "S",
      "E",
      "E",
      "R",
      "C",
      "O",
      "L",
      "W",
      "H",
      "N",
      "I",
      "L",
      "M",
      "H",
      "E",
      "D"
    ],
    "leftover": [
      5,
      6,
      8,
      17,
      19,
      23,
      26,
      31,
      37,
      44,
      50,
      51,
      55,
      58,
      59,
      63
    ],
    "signature": "0954b477fcedfa887aaf1a27228bbfabb0dae566f7b6f55ff67f9653dbad0f16"
  },
  {
    "id": "en-06",
    "lang": "en",
    "difficulty": "medium",
    "title": "Sunday baking",
    "words": [
      {
        "id": "w1",
        "text": "FLOUR",
        "path": [
          46,
          47,
          48,
          49,
          50
        ]
      },
      {
        "id": "w2",
        "text": "YEAST",
        "path": [
          45,
          37,
          29,
          21,
          13
        ]
      },
      {
        "id": "w3",
        "text": "BUTTER",
        "path": [
          0,
          10,
          20,
          30,
          40,
          50
        ]
      },
      {
        "id": "w4",
        "text": "RAISIN",
        "path": [
          6,
          15,
          24,
          33,
          42,
          51
        ]
      },
      {
        "id": "w5",
        "text": "DOUGH",
        "path": [
          58,
          59,
          60,
          61,
          62
        ]
      },
      {
        "id": "w6",
        "text": "OVEN",
        "path": [
          27,
          19,
          11,
          3
        ]
      },
      {
        "id": "w7",
        "text": "TIN",
        "path": [
          32,
          42,
          52
        ]
      },
      {
        "id": "w8",
        "text": "WHISK",
        "path": [
          4,
          14,
          24,
          34,
          44
        ]
      },
      {
        "id": "w9",
        "text": "BOWL",
        "path": [
          54,
          55,
          56,
          57
        ]
      },
      {
        "id": "w10",
        "text": "ICING",
        "path": [
          22,
          23,
          24,
          25,
          26
        ]
      }
    ],
    "solution": "Warm bread on the table",
    "width": 9,
    "height": 7,
    "cells": [
      "B",
      "W",
      "A",
      "N",
      "W",
      "R",
      "R",
      "M",
      "B",
      "R",
      "U",
      "E",
      "E",
      "T",
      "H",
      "A",
      "A",
      "D",
      "O",
      "V",
      "T",
      "S",
      "I",
      "C",
      "I",
      "N",
      "G",
      "O",
      "N",
      "A",
      "T",
      "T",
      "T",
      "S",
      "S",
      "H",
      "E",
      "E",
      "T",
      "A",
      "E",
      "B",
      "I",
      "L",
      "K",
      "Y",
      "F",
      "L",
      "O",
      "U",
      "R",
      "N",
      "N",
      "E",
      "B",
      "O",
      "W",
      "L",
      "D",
      "O",
      "U",
      "G",
      "H"
    ],
    "leftover": [
      1,
      2,
      5,
      7,
      8,
      9,
      12,
      16,
      17,
      18,
      28,
      31,
      35,
      36,
      38,
      39,
      41,
      43,
      53
    ],
    "signature": "eab6ddb30dc24ca337cddd0ff6208b5982ec3214f2d1688b44f7448e16e1b877"
  },
  {
    "id": "en-07",
    "lang": "en",
    "difficulty": "medium",
    "title": "On the railway",
    "words": [
      {
        "id": "w1",
        "text": "ENGINE",
        "path": [
          1,
          2,
          3,
          4,
          5,
          6
        ]
      },
      {
        "id": "w2",
        "text": "PLATFORM",
        "path": [
          72,
          73,
          74,
          75,
          76,
          77,
          78,
          79
        ]
      },
      {
        "id": "w3",
        "text": "TICKET",
        "path": [
          54,
          45,
          36,
          27,
          18,
          9
        ]
      },
      {
        "id": "w4",
        "text": "SIGNAL",
        "path": [
          44,
          45,
          46,
          47,
          48,
          49
        ]
      },
      {
        "id": "w5",
        "text": "TRACK",
        "path": [
          10,
          11,
          12,
          13,
          14
        ]
      },
      {
        "id": "w6",
        "text": "TUNNEL",
        "path": [
          10,
          20,
          30,
          40,
          50,
          60
        ]
      },
      {
        "id": "w7",
        "text": "BRIDGE",
        "path": [
          51,
          42,
          33,
          24,
          15,
          6
        ]
      },
      {
        "id": "w8",
        "text": "CARRIAGE",
        "path": [
          62,
          63,
          64,
          65,
          66,
          67,
          68,
          69
        ]
      },
      {
        "id": "w9",
        "text": "STATION",
        "path": [
          70,
          61,
          52,
          43,
          34,
          25,
          16
        ]
      },
      {
        "id": "w10",
        "text": "GUARD",
        "path": [
          55,
          56,
          57,
          58,
          59
        ]
      }
    ],
    "solution": "The journey begins here",
    "width": 10,
    "height": 8,
    "cells": [
      "T",
      "E",
      "N",
      "G",
      "I",
      "N",
      "E",
      "H",
      "E",
      "T",
      "T",
      "R",
      "A",
      "C",
      "K",
      "G",
      "N",
      "J",
      "E",
      "O",
      "U",
      "U",
      "R",
      "N",
      "D",
      "O",
      "E",
      "K",
      "Y",
      "B",
      "N",
      "E",
      "G",
      "I",
      "I",
      "I",
      "C",
      "N",
      "S",
      "H",
      "N",
      "E",
      "R",
      "T",
      "S",
      "I",
      "G",
      "N",
      "A",
      "L",
      "E",
      "B",
      "A",
      "R",
      "T",
      "G",
      "U",
      "A",
      "R",
      "D",
      "L",
      "T",
      "C",
      "A",
      "R",
      "R",
      "I",
      "A",
      "G",
      "E",
      "S",
      "E",
      "P",
      "L",
      "A",
      "T",
      "F",
      "O",
      "R",
      "M"
    ],
    "leftover": [
      0,
      7,
      8,
      17,
      19,
      21,
      22,
      23,
      26,
      28,
      29,
      31,
      32,
      35,
      37,
      38,
      39,
      41,
      53,
      71
    ],
    "signature": "595dee3aa4254fa9c73a1af96751784c6e9f3eb21e36b1df9ba275f1706372d4"
  },
  {
    "id": "en-08",
    "lang": "en",
    "difficulty": "hard",
    "title": "A country walk",
    "words": [
      {
        "id": "w1",
        "text": "MEADOW",
        "path": [
          46,
          45,
          44,
          43,
          42,
          41
        ]
      },
      {
        "id": "w2",
        "text": "STILE",
        "path": [
          15,
          23,
          31,
          39,
          47
        ]
      },
      {
        "id": "w3",
        "text": "HEDGE",
        "path": [
          59,
          51,
          43,
          35,
          27
        ]
      },
      {
        "id": "w4",
        "text": "FOOTPATH",
        "path": [
          4,
          12,
          20,
          28,
          36,
          44,
          52,
          60
        ]
      },
      {
        "id": "w5",
        "text": "BROOK",
        "path": [
          17,
          18,
          19,
          20,
          21
        ]
      },
      {
        "id": "w6",
        "text": "VALLEY",
        "path": [
          16,
          24,
          32,
          40,
          48,
          56
        ]
      },
      {
        "id": "w7",
        "text": "HILL",
        "path": [
          60,
          61,
          62,
          63
        ]
      },
      {
        "id": "w8",
        "text": "GATE",
        "path": [
          30,
          22,
          14,
          6
        ]
      },
      {
        "id": "w9",
        "text": "FERN",
        "path": [
          34,
          26,
          18,
          10
        ]
      },
      {
        "id": "w10",
        "text": "ACORN",
        "path": [
          2,
          11,
          20,
          29,
          38
        ]
      }
    ],
    "solution": "Take the winding path",
    "width": 8,
    "height": 8,
    "cells": [
      "T",
      "A",
      "A",
      "K",
      "F",
      "E",
      "E",
      "T",
      "H",
      "E",
      "N",
      "C",
      "O",
      "W",
      "T",
      "S",
      "V",
      "B",
      "R",
      "O",
      "O",
      "K",
      "A",
      "T",
      "A",
      "I",
      "E",
      "E",
      "T",
      "R",
      "G",
      "I",
      "L",
      "N",
      "F",
      "G",
      "P",
      "D",
      "N",
      "L",
      "L",
      "W",
      "O",
      "D",
      "A",
      "E",
      "M",
      "E",
      "E",
      "I",
      "N",
      "E",
      "T",
      "G",
      "P",
      "A",
      "Y",
      "T",
      "H",
      "H",
      "H",
      "I",
      "L",
      "L"
    ],
    "leftover": [
      0,
      1,
      3,
      5,
      7,
      8,
      9,
      13,
      25,
      33,
      37,
      49,
      50,
      53,
      54,
      55,
      57,
      58
    ],
    "signature": "6108e8b08f2c1d4c82bb43a5bcf9963ee965ee801e55f03ddfa3d7e259bbe0be"
  },
  {
    "id": "en-09",
    "lang": "en",
    "difficulty": "hard",
    "title": "The night sky",
    "words": [
      {
        "id": "w1",
        "text": "PLANET",
        "path": [
          51,
          41,
          31,
          21,
          11,
          1
        ]
      },
      {
        "id": "w2",
        "text": "COMET",
        "path": [
          19,
          29,
          39,
          49,
          59
        ]
      },
      {
        "id": "w3",
        "text": "ORBIT",
        "path": [
          5,
          4,
          3,
          2,
          1
        ]
      },
      {
        "id": "w4",
        "text": "GALAXY",
        "path": [
          6,
          16,
          26,
          36,
          46,
          56
        ]
      },
      {
        "id": "w5",
        "text": "NEBULA",
        "path": [
          10,
          11,
          12,
          13,
          14,
          15
        ]
      },
      {
        "id": "w6",
        "text": "SATURN",
        "path": [
          37,
          36,
          35,
          34,
          33,
          32
        ]
      },
      {
        "id": "w7",
        "text": "VENUS",
        "path": [
          8,
          18,
          28,
          38,
          48
        ]
      },
      {
        "id": "w8",
        "text": "MARS",
        "path": [
          27,
          36,
          45,
          54
        ]
      },
      {
        "id": "w9",
        "text": "MOON",
        "path": [
          40,
          30,
          20,
          10
        ]
      },
      {
        "id": "w10",
        "text": "STAR",
        "path": [
          58,
          47,
          36,
          25
        ]
      }
    ],
    "solution": "Look up and wonder",
    "width": 10,
    "height": 6,
    "cells": [
      "L",
      "T",
      "I",
      "B",
      "R",
      "O",
      "G",
      "O",
      "V",
      "O",
      "N",
      "E",
      "B",
      "U",
      "L",
      "A",
      "A",
      "K",
      "E",
      "C",
      "O",
      "N",
      "U",
      "P",
      "A",
      "R",
      "L",
      "M",
      "N",
      "O",
      "O",
      "A",
      "N",
      "R",
      "U",
      "T",
      "A",
      "S",
      "U",
      "M",
      "M",
      "L",
      "N",
      "D",
      "W",
      "R",
      "X",
      "T",
      "S",
      "E",
      "O",
      "P",
      "N",
      "D",
      "S",
      "E",
      "Y",
      "R",
      "S",
      "T"
    ],
    "leftover": [
      0,
      7,
      9,
      17,
      22,
      23,
      24,
      42,
      43,
      44,
      50,
      52,
      53,
      55,
      57
    ],
    "signature": "168e9238c69ddb059d9c276faf018ca9b78516008c3dd512bef02d529b2ce9f1"
  },
  {
    "id": "en-10",
    "lang": "en",
    "difficulty": "hard",
    "title": "The craft table",
    "words": [
      {
        "id": "w1",
        "text": "NEEDLE",
        "path": [
          69,
          68,
          67,
          66,
          65,
          64
        ]
      },
      {
        "id": "w2",
        "text": "THREAD",
        "path": [
          5,
          13,
          21,
          29,
          37,
          45
        ]
      },
      {
        "id": "w3",
        "text": "RIBBON",
        "path": [
          7,
          15,
          23,
          31,
          39,
          47
        ]
      },
      {
        "id": "w4",
        "text": "BUTTON",
        "path": [
          2,
          10,
          18,
          26,
          34,
          42
        ]
      },
      {
        "id": "w5",
        "text": "FABRIC",
        "path": [
          9,
          17,
          25,
          33,
          41,
          49
        ]
      },
      {
        "id": "w6",
        "text": "THIMBLE",
        "path": [
          63,
          62,
          61,
          60,
          59,
          58,
          57
        ]
      },
      {
        "id": "w7",
        "text": "SCISSORS",
        "path": [
          48,
          49,
          50,
          51,
          52,
          53,
          54,
          55
        ]
      },
      {
        "id": "w8",
        "text": "PATTERN",
        "path": [
          16,
          17,
          18,
          19,
          20,
          21,
          22
        ]
      },
      {
        "id": "w9",
        "text": "YARN",
        "path": [
          35,
          28,
          21,
          14
        ]
      },
      {
        "id": "w10",
        "text": "BEAD",
        "path": [
          23,
          30,
          37,
          44
        ]
      }
    ],
    "solution": "Make something by hand",
    "width": 8,
    "height": 9,
    "cells": [
      "M",
      "A",
      "B",
      "K",
      "E",
      "T",
      "S",
      "R",
      "O",
      "F",
      "U",
      "M",
      "E",
      "H",
      "N",
      "I",
      "P",
      "A",
      "T",
      "T",
      "E",
      "R",
      "N",
      "B",
      "T",
      "B",
      "T",
      "H",
      "A",
      "E",
      "E",
      "B",
      "I",
      "R",
      "O",
      "Y",
      "N",
      "A",
      "G",
      "O",
      "B",
      "I",
      "N",
      "Y",
      "D",
      "D",
      "H",
      "N",
      "S",
      "C",
      "I",
      "S",
      "S",
      "O",
      "R",
      "S",
      "A",
      "E",
      "L",
      "B",
      "M",
      "I",
      "H",
      "T",
      "E",
      "L",
      "D",
      "E",
      "E",
      "N",
      "N",
      "D"
    ],
    "leftover": [
      0,
      1,
      3,
      4,
      6,
      8,
      11,
      12,
      24,
      27,
      32,
      36,
      38,
      40,
      43,
      46,
      56,
      70,
      71
    ],
    "signature": "880b787098a3aac642ecfbbc1d2afa45c5da2b4518d2faab017b14db14aed712"
  },
  {
    "id": "en-11", "lang": "en", "difficulty": "easy",
    "title": "The breakfast table",
    "words": [
      {"id": "w1", "text": "TOAST", "path": [34, 43, 52, 61, 70]},
      {"id": "w2", "text": "CEREAL", "path": [17, 26, 35, 44, 53, 62]},
      {"id": "w3", "text": "PORRIDGE", "path": [2, 11, 20, 29, 38, 47, 56, 65]},
      {"id": "w4", "text": "MARMALADE", "path": [18, 19, 20, 21, 22, 23, 24, 25, 26]},
      {"id": "w5", "text": "JUICE", "path": [27, 36, 45, 54, 63]},
      {"id": "w6", "text": "PLATE", "path": [67, 68, 69, 70, 71]},
      {"id": "w7", "text": "NAPKIN", "path": [3, 4, 5, 6, 7, 8]},
      {"id": "w8", "text": "CRUMPET", "path": [28, 29, 30, 31, 32, 33, 34]},
      {"id": "w9", "text": "MUESLI", "path": [21, 30, 39, 48, 57, 66]},
      {"id": "w10", "text": "COFFEE", "path": [10, 11, 12, 13, 14, 15]}
    ],
    "solution": "Start the day slowly",
    "width": 9, "height": 8,
    "cells": ["S", "T", "P", "N", "A", "P", "K", "I", "N", "A", "C", "O", "F", "F", "E", "E", "R", "C", "M", "A", "R", "M", "A", "L", "A", "D", "E", "J", "C", "R", "U", "M", "P", "E", "T", "R", "U", "T", "I", "E", "T", "H", "E", "O", "E", "I", "D", "D", "S", "A", "Y", "S", "A", "A", "C", "L", "G", "L", "O", "W", "L", "S", "L", "E", "Y", "E", "I", "P", "L", "A", "T", "E"],
    "leftover": [0, 1, 9, 16, 37, 40, 41, 42, 46, 49, 50, 51, 55, 58, 59, 60, 64],
    "signature": "e056b8191aed40630bfb3cba9b8b406cf207a8ab7bfd894cb3b3aff7474cca2e"
  },
  {
    "id": "en-12", "lang": "en", "difficulty": "easy",
    "title": "On the farm",
    "words": [
      {"id": "w1", "text": "TRACTOR", "path": [53, 54, 55, 56, 57, 58, 59]},
      {"id": "w2", "text": "BARN", "path": [8, 18, 28, 38]},
      {"id": "w3", "text": "SHEEP", "path": [21, 31, 41, 51, 61]},
      {"id": "w4", "text": "GOAT", "path": [22, 32, 42, 52]},
      {"id": "w5", "text": "HAYSTACK", "path": [10, 11, 12, 13, 14, 15, 16, 17]},
      {"id": "w6", "text": "ORCHARD", "path": [9, 19, 29, 39, 49, 59, 69]},
      {"id": "w7", "text": "DUCKLING", "path": [0, 1, 2, 3, 4, 5, 6, 7]},
      {"id": "w8", "text": "PONY", "path": [44, 45, 46, 47]},
      {"id": "w9", "text": "GOOSE", "path": [62, 63, 64, 65, 66]},
      {"id": "w10", "text": "FENCE", "path": [26, 36, 46, 56, 66]}
    ],
    "solution": "Morning comes early",
    "width": 10, "height": 7,
    "cells": ["D", "U", "C", "K", "L", "I", "N", "G", "B", "O", "H", "A", "Y", "S", "T", "A", "C", "K", "A", "R", "M", "S", "G", "O", "R", "N", "F", "I", "R", "C", "N", "H", "O", "G", "C", "O", "E", "M", "N", "H", "E", "E", "A", "S", "P", "O", "N", "Y", "E", "A", "A", "E", "T", "T", "R", "A", "C", "T", "O", "R", "R", "P", "G", "O", "O", "S", "E", "L", "Y", "D"],
    "leftover": [20, 23, 24, 25, 27, 30, 33, 34, 35, 37, 40, 43, 48, 50, 60, 67, 68],
    "signature": "270d6216485592f473ee9429347251ad9a45da56d0d27a6675dc68eeebf6852e"
  },
  {
    "id": "en-13", "lang": "en", "difficulty": "easy",
    "title": "A picnic",
    "words": [
      {"id": "w1", "text": "BLANKET", "path": [47, 48, 49, 50, 51, 52, 53]},
      {"id": "w2", "text": "BASKET", "path": [9, 10, 11, 12, 13, 14]},
      {"id": "w3", "text": "SANDWICH", "path": [55, 56, 57, 58, 59, 60, 61, 62]},
      {"id": "w4", "text": "LEMONADE", "path": [4, 13, 22, 31, 40, 49, 58, 67]},
      {"id": "w5", "text": "CHEESE", "path": [19, 28, 37, 46, 55, 64]},
      {"id": "w6", "text": "CHERRY", "path": [65, 66, 67, 68, 69, 70]},
      {"id": "w7", "text": "APPLE", "path": [16, 25, 34, 43, 52]},
      {"id": "w8", "text": "KITE", "path": [12, 21, 30, 39]},
      {"id": "w9", "text": "SALAD", "path": [2, 3, 4, 5, 6]},
      {"id": "w10", "text": "FLASK", "path": [15, 24, 33, 42, 51]}
    ],
    "solution": "Save a crumb for the birds",
    "width": 9, "height": 8,
    "cells": ["S", "A", "S", "A", "L", "A", "D", "V", "E", "B", "A", "S", "K", "E", "T", "F", "A", "A", "C", "C", "R", "I", "M", "U", "L", "P", "M", "B", "H", "F", "T", "O", "O", "A", "P", "R", "T", "E", "H", "E", "N", "E", "S", "L", "B", "I", "E", "B", "L", "A", "N", "K", "E", "T", "R", "S", "A", "N", "D", "W", "I", "C", "H", "D", "E", "C", "H", "E", "R", "R", "Y", "S"],
    "leftover": [0, 1, 7, 8, 17, 18, 20, 23, 26, 27, 29, 32, 35, 36, 38, 41, 44, 45, 54, 63, 71],
    "signature": "3a19522068114dc2e8a9a663d5cb54fc0e17e193db6d488faa25d59d89fe9e32"
  },
  {
    "id": "en-14", "lang": "en", "difficulty": "medium",
    "title": "At the theatre",
    "words": [
      {"id": "w1", "text": "CURTAIN", "path": [65, 57, 49, 41, 33, 25, 17]},
      {"id": "w2", "text": "STAGE", "path": [20, 30, 40, 50, 60]},
      {"id": "w3", "text": "ACTOR", "path": [55, 47, 39, 31, 23]},
      {"id": "w4", "text": "SCRIPT", "path": [18, 28, 38, 48, 58, 68]},
      {"id": "w5", "text": "COSTUME", "path": [65, 66, 67, 68, 69, 70, 71]},
      {"id": "w6", "text": "PROPS", "path": [27, 36, 45, 54, 63]},
      {"id": "w7", "text": "BALCONY", "path": [9, 10, 11, 12, 13, 14, 15]},
      {"id": "w8", "text": "APPLAUSE", "path": [1, 2, 3, 4, 5, 6, 7, 8]},
      {"id": "w9", "text": "DRAMA", "path": [22, 32, 42, 52, 62]},
      {"id": "w10", "text": "ENCORE", "path": [8, 17, 26, 35, 44, 53]}
    ],
    "solution": "The lights go down",
    "width": 9, "height": 8,
    "cells": ["T", "A", "P", "P", "L", "A", "U", "S", "E", "B", "A", "L", "C", "O", "N", "Y", "H", "N", "S", "E", "S", "L", "D", "R", "I", "I", "C", "P", "C", "G", "T", "O", "R", "A", "H", "O", "R", "T", "R", "T", "A", "T", "A", "S", "R", "O", "G", "C", "I", "R", "G", "O", "M", "E", "P", "A", "D", "U", "P", "O", "E", "W", "A", "S", "N", "C", "O", "S", "T", "U", "M", "E"],
    "leftover": [0, 16, 19, 21, 24, 29, 34, 37, 43, 46, 51, 56, 59, 61, 64],
    "signature": "b484d5f878c339addfce44c21bb0f26325187cd7ca3f7d910ffac8ab66fa77b1"
  },
  {
    "id": "en-15", "lang": "en", "difficulty": "medium",
    "title": "Snow day",
    "words": [
      {"id": "w1", "text": "FLAKE", "path": [21, 31, 41, 51, 61]},
      {"id": "w2", "text": "ICICLE", "path": [18, 28, 38, 48, 58, 68]},
      {"id": "w3", "text": "SCARF", "path": [56, 48, 40, 32, 24]},
      {"id": "w4", "text": "MITTENS", "path": [10, 11, 12, 13, 14, 15, 16]},
      {"id": "w5", "text": "SLEDGE", "path": [16, 25, 34, 43, 52, 61]},
      {"id": "w6", "text": "FROST", "path": [1, 2, 3, 4, 5]},
      {"id": "w7", "text": "CHIMNEY", "path": [54, 46, 38, 30, 22, 14, 6]},
      {"id": "w8", "text": "SHOVEL", "path": [64, 65, 66, 67, 68, 69]},
      {"id": "w9", "text": "COCOA", "path": [8, 17, 26, 35, 44]},
      {"id": "w10", "text": "SKATES", "path": [9, 19, 29, 39, 49, 59]}
    ],
    "solution": "Warm hands and red noses",
    "width": 9, "height": 8,
    "cells": ["W", "F", "R", "O", "S", "T", "Y", "A", "C", "S", "M", "I", "T", "T", "E", "N", "S", "O", "I", "K", "R", "F", "N", "M", "F", "L", "C", "H", "C", "A", "M", "L", "R", "A", "E", "O", "N", "D", "I", "T", "A", "A", "S", "D", "A", "A", "H", "N", "C", "E", "D", "K", "G", "R", "C", "E", "S", "D", "L", "S", "N", "E", "O", "S", "S", "H", "O", "V", "E", "L", "E", "S"],
    "leftover": [0, 7, 20, 23, 27, 33, 36, 37, 42, 45, 47, 50, 53, 55, 57, 60, 62, 63, 70, 71],
    "signature": "7ca23e3f5991ce3cb2b858bac6be8636c58462aec4bf7194168cd0a25b19ae66"
  },
  {
    "id": "en-16", "lang": "en", "difficulty": "medium",
    "title": "The music room",
    "words": [
      {"id": "w1", "text": "VIOLIN", "path": [41, 42, 43, 44, 45, 46]},
      {"id": "w2", "text": "PIANO", "path": [40, 33, 26, 19, 12]},
      {"id": "w3", "text": "TRUMPET", "path": [8, 16, 24, 32, 40, 48, 56]},
      {"id": "w4", "text": "CELLO", "path": [50, 51, 52, 53, 54]},
      {"id": "w5", "text": "FLUTE", "path": [3, 4, 5, 6, 7]},
      {"id": "w6", "text": "HARP", "path": [0, 9, 18, 27]},
      {"id": "w7", "text": "DRUM", "path": [59, 60, 61, 62]},
      {"id": "w8", "text": "CHORUS", "path": [2, 11, 20, 29, 38, 47]},
      {"id": "w9", "text": "MELODY", "path": [58, 51, 44, 37, 30, 23]},
      {"id": "w10", "text": "TRIANGLE", "path": [56, 49, 42, 35, 28, 21, 14, 7]}
    ],
    "solution": "Play it once more",
    "width": 8, "height": 8,
    "cells": ["H", "P", "C", "F", "L", "U", "T", "E", "T", "A", "L", "H", "O", "A", "L", "Y", "R", "I", "R", "N", "O", "G", "T", "Y", "U", "O", "A", "P", "N", "R", "D", "N", "M", "I", "C", "A", "E", "O", "U", "M", "P", "V", "I", "O", "L", "I", "N", "S", "E", "R", "C", "E", "L", "L", "O", "O", "T", "R", "M", "D", "R", "U", "M", "E"],
    "leftover": [1, 10, 13, 15, 17, 22, 25, 31, 34, 36, 39, 55, 57, 63],
    "signature": "be584b4e65a1a566a438a4aedc1392b16a428cea537ad4f279737c15bbc5d594"
  },
  {
    "id": "en-17", "lang": "en", "difficulty": "medium",
    "title": "Down at the harbour",
    "words": [
      {"id": "w1", "text": "ANCHOR", "path": [54, 45, 36, 27, 18, 9]},
      {"id": "w2", "text": "FERRY", "path": [43, 34, 25, 16, 7]},
      {"id": "w3", "text": "ROPE", "path": [39, 49, 59, 69]},
      {"id": "w4", "text": "SAILOR", "path": [2, 12, 22, 32, 42, 52]},
      {"id": "w5", "text": "LIGHTHOUSE", "path": [60, 61, 62, 63, 64, 65, 66, 67, 68, 69]},
      {"id": "w6", "text": "BUOY", "path": [20, 31, 42, 53]},
      {"id": "w7", "text": "TIDE", "path": [24, 35, 46, 57]},
      {"id": "w8", "text": "QUAY", "path": [4, 5, 6, 7]},
      {"id": "w9", "text": "TRAWLER", "path": [10, 11, 12, 13, 14, 15, 16]},
      {"id": "w10", "text": "COMPASS", "path": [8, 18, 28, 38, 48, 58, 68]}
    ],
    "solution": "Fair winds to every boat",
    "width": 10, "height": 7,
    "cells": ["F", "A", "S", "I", "Q", "U", "A", "Y", "C", "R", "T", "R", "A", "W", "L", "E", "R", "R", "O", "W", "B", "I", "I", "N", "T", "R", "D", "H", "M", "S", "T", "U", "L", "O", "E", "I", "C", "E", "P", "R", "V", "E", "O", "F", "R", "N", "D", "Y", "A", "O", "B", "O", "R", "Y", "A", "A", "T", "E", "S", "P", "L", "I", "G", "H", "T", "H", "O", "U", "S", "E"],
    "leftover": [0, 1, 3, 17, 19, 21, 23, 26, 29, 30, 33, 37, 40, 41, 44, 47, 50, 51, 55, 56],
    "signature": "9a7c24be935d4c449c845bb1bfa2b67fb59f3447d02420572d8bb04fd3a81f21"
  },
  {
    "id": "en-18", "lang": "en", "difficulty": "hard",
    "title": "Under the trees",
    "words": [
      {"id": "w1", "text": "TOADSTOOL", "path": [9, 10, 11, 12, 13, 14, 15, 16, 17]},
      {"id": "w2", "text": "BRACKEN", "path": [8, 7, 6, 5, 4, 3, 2]},
      {"id": "w3", "text": "MOSS", "path": [37, 29, 21, 13]},
      {"id": "w4", "text": "FOXGLOVE", "path": [0, 10, 20, 30, 40, 50, 60, 70]},
      {"id": "w5", "text": "BLUEBELL", "path": [8, 17, 26, 35, 44, 53, 62, 71]},
      {"id": "w6", "text": "NETTLE", "path": [63, 55, 47, 39, 31, 23]},
      {"id": "w7", "text": "TWIG", "path": [61, 52, 43, 34]},
      {"id": "w8", "text": "SQUIRREL", "path": [64, 65, 66, 67, 68, 69, 70, 71]},
      {"id": "w9", "text": "ROOT", "path": [33, 41, 49, 57]},
      {"id": "w10", "text": "CLOVER", "path": [18, 28, 38, 48, 58, 68]}
    ],
    "solution": "Tread softly here",
    "width": 9, "height": 8,
    "cells": ["F", "T", "N", "E", "K", "C", "A", "R", "B", "T", "O", "A", "D", "S", "T", "O", "O", "L", "C", "R", "X", "S", "E", "E", "A", "D", "U", "S", "L", "O", "G", "L", "O", "R", "G", "E", "F", "M", "O", "T", "L", "O", "T", "I", "B", "L", "Y", "T", "V", "O", "O", "H", "W", "E", "E", "E", "R", "T", "E", "E", "V", "T", "L", "N", "S", "Q", "U", "I", "R", "R", "E", "L"],
    "leftover": [1, 19, 22, 24, 25, 27, 32, 36, 42, 45, 46, 51, 54, 56, 59],
    "signature": "2257b1426324799963b92a78f49e472ecdeeb9c7057352bc7e9f8bc341c252e6"
  },
  {
    "id": "en-19", "lang": "en", "difficulty": "hard",
    "title": "Round the world",
    "words": [
      {"id": "w1", "text": "ATLAS", "path": [26, 34, 42, 50, 58]},
      {"id": "w2", "text": "GLOBE", "path": [19, 28, 37, 46, 55]},
      {"id": "w3", "text": "RIVER", "path": [10, 11, 12, 13, 14]},
      {"id": "w4", "text": "MOUNTAIN", "path": [70, 61, 52, 43, 34, 25, 16, 7]},
      {"id": "w5", "text": "ISLAND", "path": [69, 68, 67, 66, 65, 64]},
      {"id": "w6", "text": "DESERT", "path": [64, 56, 48, 40, 32, 24]},
      {"id": "w7", "text": "CANYON", "path": [21, 31, 41, 51, 61, 71]},
      {"id": "w8", "text": "GLACIER", "path": [15, 23, 31, 39, 47, 55, 63]},
      {"id": "w9", "text": "LAGOON", "path": [2, 3, 4, 5, 6, 7]},
      {"id": "w10", "text": "EQUATOR", "path": [9, 18, 27, 36, 45, 54, 63]}
    ],
    "solution": "Every road leads home",
    "width": 9, "height": 8,
    "cells": ["E", "V", "L", "A", "G", "O", "O", "N", "E", "E", "R", "I", "V", "E", "R", "G", "I", "R", "Q", "G", "Y", "C", "R", "L", "T", "A", "A", "U", "L", "O", "A", "A", "R", "D", "T", "L", "A", "O", "E", "C", "E", "N", "L", "N", "A", "T", "B", "I", "S", "D", "A", "Y", "U", "S", "O", "E", "E", "H", "S", "O", "M", "O", "E", "R", "D", "N", "A", "L", "S", "I", "M", "N"],
    "leftover": [0, 1, 8, 17, 20, 22, 29, 30, 33, 35, 38, 44, 49, 53, 57, 59, 60, 62],
    "signature": "f0426c5fe821a9241a54932bac07a5837e8111591ec579a39e5930cab94eeba3"
  },
  {
    "id": "en-20", "lang": "en", "difficulty": "hard",
    "title": "The clockmaker",
    "words": [
      {"id": "w1", "text": "PENDULUM", "path": [64, 65, 66, 67, 68, 69, 70, 71]},
      {"id": "w2", "text": "SPRING", "path": [60, 51, 42, 33, 24, 15]},
      {"id": "w3", "text": "GEAR", "path": [58, 57, 56, 55]},
      {"id": "w4", "text": "DIAL", "path": [5, 4, 3, 2]},
      {"id": "w5", "text": "CHIME", "path": [1, 11, 21, 31, 41]},
      {"id": "w6", "text": "NUMERAL", "path": [9, 19, 29, 39, 49, 59, 69]},
      {"id": "w7", "text": "MINUTE", "path": [62, 53, 44, 35, 26, 17]},
      {"id": "w8", "text": "SECOND", "path": [46, 38, 30, 22, 14, 6]},
      {"id": "w9", "text": "WATCH", "path": [18, 27, 36, 45, 54]},
      {"id": "w10", "text": "TWEEZERS", "path": [36, 37, 38, 39, 40, 41, 42, 43]}
    ],
    "solution": "Time keeps its own pace",
    "width": 9, "height": 8,
    "cells": ["T", "C", "L", "A", "I", "D", "D", "I", "M", "N", "E", "H", "K", "E", "N", "G", "E", "E", "W", "U", "P", "I", "O", "S", "N", "I", "T", "A", "T", "M", "C", "M", "S", "I", "O", "U", "T", "W", "E", "E", "Z", "E", "R", "S", "N", "C", "S", "W", "N", "R", "P", "P", "A", "I", "H", "R", "A", "E", "G", "A", "S", "C", "M", "E", "P", "E", "N", "D", "U", "L", "U", "M"],
    "leftover": [0, 7, 8, 10, 12, 13, 16, 20, 23, 25, 28, 32, 34, 47, 48, 50, 52, 61, 63],
    "signature": "95860a1af6411baa1352340c5d863e6ad2463a06ca1c6d031acb72e635a34f84"
  }
];
  if (typeof module === "object" && module.exports) module.exports = puzzles;
  else root.WORDSEARCH_PUZZLES = puzzles;
})(typeof globalThis !== "undefined" ? globalThis : this);
