import { CFOPCase } from '../cube/types';

export const OLL_CASES: CFOPCase[] = [
  // Todos os Meios Orientados (7)
  {
    id: 'oll-27',
    stage: 'OLL',
    code: 'OLL 27',
    name: 'Sune',
    category: 'Todos os Meios Orientados',
    setup: "R U2 R' U' R U' R'",
    algorithms: [
      { notation: "R U R' U R U2' R'", isMain: true },
      { notation: "y' R' U2' R U R' U R" },
    ],
  },
  {
    id: 'oll-26',
    stage: 'OLL',
    code: 'OLL 26',
    name: 'Anti-Sune',
    category: 'Todos os Meios Orientados',
    setup: "R U R' U R U2' R'",
    algorithms: [
      { notation: "R U2 R' U' R U' R'", isMain: true },
      { notation: "y' R' U' R U' R' U2 R" },
      { notation: "y L' U' L U' L' U2 L" },
    ],
  },
  {
    id: 'oll-21',
    stage: 'OLL',
    code: 'OLL 21',
    name: 'H',
    category: 'Todos os Meios Orientados',
    setup: "F (R U R' U')3 F'",
    algorithms: [
      { notation: "y (R U R' U) (R U' R' U) (R U2' R')", isMain: true },
      { notation: "(R U2 R') (U' R U R') (U' R U' R')" },
      { notation: "F (R U R' U')3 F'" },
    ],
  },
  {
    id: 'oll-22',
    stage: 'OLL',
    code: 'OLL 22',
    name: 'Pi',
    category: 'Todos os Meios Orientados',
    setup: "R U2' R2' U' R2 U' R2' U2' R",
    algorithms: [
      { notation: "R U2' R2' U' R2 U' R2' U2' R", isMain: true },
    ],
  },
  {
    id: 'oll-24',
    stage: 'OLL',
    code: 'OLL 24',
    name: 'T (OCLL)',
    category: 'Todos os Meios Orientados',
    setup: "F' (Rw U R' U') Rw' F R U2",
    algorithms: [
      { notation: "(Rw U R' U') (Rw' F R F')", isMain: true },
      { notation: "y2 Lw' U' L U R U' Rw' F" },
      { notation: "y (R U R D) (R' U' R D') R2'" },
    ],
  },
  {
    id: 'oll-25',
    stage: 'OLL',
    code: 'OLL 25',
    name: 'L (OCLL)',
    category: 'Todos os Meios Orientados',
    setup: "(Rw U R' U') (Rw' F R F') U",
    algorithms: [
      { notation: "F' (Rw U R' U') Rw' F R", isMain: true },
      { notation: "y' F R' F' Rw U R U' Rw'", note: "Corrigido do PDF (y → y') para manter o mesmo ângulo do setup" },
    ],
  },
  {
    id: 'oll-23',
    stage: 'OLL',
    code: 'OLL 23',
    name: 'U (Headlights)',
    category: 'Todos os Meios Orientados',
    setup: "R U2 R D R' U2 R D' R2'",
    algorithms: [
      { notation: "R2 D (R' U2 R) D' (R' U2 R')", isMain: true },
      { notation: "y2 R2' D' (R U2 R') D (R U2 R)" },
    ],
  },

  // Formatos de T (2)
  {
    id: 'oll-45',
    stage: 'OLL',
    code: 'OLL 45',
    name: 'Formato de T 1',
    category: 'Formatos de T',
    setup: "F (U R U' R') F'",
    algorithms: [
      { notation: "F R U R' U' F'", isMain: true },
      { notation: "y2 Fw U R U' R' Fw'" },
      { notation: "y R' F' U' F U R" },
    ],
  },
  {
    id: 'oll-33',
    stage: 'OLL',
    code: 'OLL 33',
    name: 'Formato de T 2',
    category: 'Formatos de T',
    setup: "(F R' F' R) (U R U' R')",
    algorithms: [
      { notation: "(R U R' U') (R' F R F')", isMain: true },
      { notation: "y2 L' U' L U L F' L' F" },
    ],
  },

  // Squares - "quadrados" (2)
  {
    id: 'oll-05',
    stage: 'OLL',
    code: 'OLL 5',
    name: 'Square 1',
    category: 'Squares - "quadrados"',
    setup: "(Rw U R' U R U2' Rw')",
    algorithms: [
      { notation: "(Rw U2 R' U' R U' Rw')", isMain: true },
      { notation: "y2 Lw U2' L' U' L U' Lw'" },
    ],
  },
  {
    id: 'oll-06',
    stage: 'OLL',
    code: 'OLL 6',
    name: 'Square 2',
    category: 'Squares - "quadrados"',
    setup: "(Rw' U' R U' R' U2 Rw)",
    algorithms: [
      { notation: "(Rw' U2' R U R' U Rw)", isMain: true },
      { notation: "y2 Lw' U2 L U L' U Lw" },
    ],
  },

  // Formato de C (2)
  {
    id: 'oll-34',
    stage: 'OLL',
    code: 'OLL 34',
    name: 'Formato de C 1',
    category: 'Formato de C',
    setup: "F U R' U' R' F' R U R2 U' R'",
    algorithms: [
      { notation: "(R U R2' U') (R' F R U) R U' F'", isMain: true },
      { notation: "y2 F R U R' U' R' F' Rw U R U' Rw'", note: "Adicionado y2 (omitido no PDF) para alinhar com o setup" },
    ],
  },
  {
    id: 'oll-46',
    stage: 'OLL',
    code: 'OLL 46',
    name: 'Formato de C 2',
    category: 'Formato de C',
    setup: "R' U' F R' F' R U R",
    algorithms: [
      { notation: "R' U' (R' F R F') U R", isMain: true },
    ],
  },

  // Formato de W (2)
  {
    id: 'oll-36',
    stage: 'OLL',
    code: 'OLL 36',
    name: 'Formato de W 1',
    category: 'Formato de W',
    setup: "F' L F L' U' L' U' L U L' U L U2",
    algorithms: [
      { notation: "y2 L' U' L U' L' U L U L F' L' F", isMain: true },
      { notation: "(R' U' R U') (R' U R U) Lw U' R' U x" },
    ],
  },
  {
    id: 'oll-38',
    stage: 'OLL',
    code: 'OLL 38',
    name: 'Formato de W 2',
    category: 'Formato de W',
    setup: "F R' F' R U R U R' U' R U' R'",
    algorithms: [
      { notation: "(R U R' U) (R U' R' U') (R' F R F')", isMain: true },
    ],
  },

  // Cantos Corretos, Meio Invertidos (2)
  {
    id: 'oll-28',
    stage: 'OLL',
    code: 'OLL 28',
    name: 'Cantos Corretos 1',
    category: 'Cantos Corretos, Meio Invertidos',
    setup: "(R U R' U') M' (U R U' Rw')",
    algorithms: [
      { notation: "(Rw U R' U') (Rw' R) (U R U' R')", isMain: true },
    ],
  },
  {
    id: 'oll-57',
    stage: 'OLL',
    code: 'OLL 57',
    name: 'Cantos Corretos 2',
    category: 'Cantos Corretos, Meio Invertidos',
    setup: "(Rw U R' U') (Rw' R) (U R U' R')",
    algorithms: [
      { notation: "(R U R' U') M' (U R U' Rw')", isMain: true },
    ],
  },

  // Formato de P (4)
  {
    id: 'oll-31',
    stage: 'OLL',
    code: 'OLL 31',
    name: 'Formato de P 1',
    category: 'Formato de P',
    setup: "R' F R U R' U' F' U R",
    algorithms: [
      { notation: "(R' U' F) (U R U' R') F' R", isMain: true },
    ],
  },
  {
    id: 'oll-32',
    stage: 'OLL',
    code: 'OLL 32',
    name: 'Formato de P 2',
    category: 'Formato de P',
    setup: "R B' R' U' R U B U' R'",
    algorithms: [
      { notation: "R U B' (U' R' U) (R B R')", isMain: true },
      { notation: "S (R U R' U') (R' F R Fw')" },
    ],
  },
  {
    id: 'oll-43',
    stage: 'OLL',
    code: 'OLL 43',
    name: 'Formato de P 3',
    category: 'Formato de P',
    setup: "R' F' U' F U R",
    algorithms: [
      { notation: "R' U' F' U F R", isMain: true },
    ],
  },
  {
    id: 'oll-44',
    stage: 'OLL',
    code: 'OLL 44',
    name: 'Formato de P 4',
    category: 'Formato de P',
    setup: "F (R U R' U') F'",
    algorithms: [
      { notation: "F (U R U' R') F'", isMain: true },
      { notation: "y2 Fw (R U R' U') Fw'" },
    ],
  },

  // Formato de I - "linha" (4)
  {
    id: 'oll-51',
    stage: 'OLL',
    code: 'OLL 51',
    name: 'Linha 1',
    category: 'Formato de I - "linha"',
    setup: "F (R U R' U')2 F' U2",
    algorithms: [
      { notation: "Fw (R U R' U')2 Fw'", isMain: true },
      { notation: "y2 F (U R U' R')2 F'" },
    ],
  },
  {
    id: 'oll-56',
    stage: 'OLL',
    code: 'OLL 56',
    name: 'Linha 2',
    category: 'Formato de I - "linha"',
    setup: "Rw U Rw' (R U R' U')2 (Rw U' Rw')",
    algorithms: [
      { notation: "(Rw U Rw') (U R U' R')2 (Rw U' Rw')", isMain: true },
    ],
  },
  {
    id: 'oll-52',
    stage: 'OLL',
    code: 'OLL 52',
    name: 'Linha 3',
    category: 'Formato de I - "linha"',
    setup: "R' U' R U' R' U F' U F R",
    algorithms: [
      { notation: "R' (F' U' F U') (R U R' U) R", isMain: true },
      { notation: "y2 R U R' U R U' B U' B' R'" },
    ],
  },
  {
    id: 'oll-55',
    stage: 'OLL',
    code: 'OLL 55',
    name: 'Linha 4',
    category: 'Formato de I - "linha"',
    setup: "R U' R' U' R U R2' F R2 U R' U' R' F' R",
    algorithms: [
      { notation: "(R' F R U) (R U' R2' F') R2 U' R' (U R U R')", isMain: true },
    ],
  },

  // Formatos Fish - "peixe" (4)
  {
    id: 'oll-09',
    stage: 'OLL',
    code: 'OLL 9',
    name: 'Peixe 1',
    category: 'Formatos Fish - "peixe"',
    setup: "F U R U' R2' F' R U R U' R'",
    algorithms: [
      { notation: "(R U R' U') R' F (R2 U R' U') F'", isMain: true },
    ],
  },
  {
    id: 'oll-10',
    stage: 'OLL',
    code: 'OLL 10',
    name: 'Peixe 2',
    category: 'Formatos Fish - "peixe"',
    setup: "R U2 R' F R' F' R U' R U' R'",
    algorithms: [
      { notation: "(R U R' U) (R' F R F') (R U2' R')", isMain: true },
    ],
  },
  {
    id: 'oll-35',
    stage: 'OLL',
    code: 'OLL 35',
    name: 'Peixe 3',
    category: 'Formatos Fish - "peixe"',
    setup: "R U2' R' F R' F' R2 U2' R'",
    algorithms: [
      { notation: "(R U2') (R2' F R F') (R U2' R')", isMain: true },
    ],
  },
  {
    id: 'oll-37',
    stage: 'OLL',
    code: 'OLL 37',
    name: 'Peixe 4',
    category: 'Formatos Fish - "peixe"',
    setup: "(R U R' U') (R' F R F')",
    algorithms: [
      { notation: "(F R' F' R) (U R U' R')", isMain: true },
      { notation: "F (R U' R' U') (R U R' F')" },
    ],
  },

  // Knight Move - "movimento do cavalo" (xadrez) (4)
  {
    id: 'oll-13',
    stage: 'OLL',
    code: 'OLL 13',
    name: 'Cavalo 1',
    category: 'Knight Move - "movimento do cavalo"',
    setup: "R U R' U' R' F R2 U R' U' F'",
    algorithms: [
      { notation: "(Rw U' Rw') (U' Rw U Rw') (F' U F)", isMain: true },
      { notation: "F U R U' R2' F' R U (R U' R')" },
    ],
  },
  {
    id: 'oll-14',
    stage: 'OLL',
    code: 'OLL 14',
    name: 'Cavalo 2',
    category: 'Knight Move - "movimento do cavalo"',
    setup: "F U F' R' F R U' R' F' R",
    algorithms: [
      { notation: "(R' F R) (U R' F' R) (F U' F')", isMain: true },
    ],
  },
  {
    id: 'oll-15',
    stage: 'OLL',
    code: 'OLL 15',
    name: 'Cavalo 3',
    category: 'Knight Move - "movimento do cavalo"',
    setup: "Rw U Rw' U R U' R' Rw U' Rw'",
    algorithms: [
      { notation: "(Rw U Rw') (R U R' U') (Rw U' Rw')", isMain: true },
    ],
  },
  {
    id: 'oll-16',
    stage: 'OLL',
    code: 'OLL 16',
    name: 'Cavalo 4',
    category: 'Knight Move - "movimento do cavalo"',
    setup: "Rw' U' Rw U' R' U R Rw' U Rw",
    algorithms: [
      { notation: "(Rw' U' Rw) (R' U' R U) (Rw' U Rw)", isMain: true },
    ],
  },

  // Formatos Estranhos (4)
  {
    id: 'oll-29',
    stage: 'OLL',
    code: 'OLL 29',
    name: 'Estranho 1',
    category: 'Formatos Estranhos',
    setup: "R U' R' F' U F R U R' U R U' R'",
    algorithms: [
      { notation: "(R U R' U') (R U' R') (F' U' F) (R U R')", isMain: true },
    ],
  },
  {
    id: 'oll-30',
    stage: 'OLL',
    code: 'OLL 30',
    name: 'Estranho 2',
    category: 'Formatos Estranhos',
    setup: "F U R U2' R' U R U2' R' U' F'",
    algorithms: [
      { notation: "F U (R U2 R' U') (R U2 R' U') F'", isMain: true },
    ],
  },
  {
    id: 'oll-41',
    stage: 'OLL',
    code: 'OLL 41',
    name: 'Estranho 3',
    category: 'Formatos Estranhos',
    setup: "F U R U' R' F' R U2 R' U' R U' R'",
    algorithms: [
      { notation: "(R U R' U R U2' R') F (R U R' U') F'", isMain: true },
    ],
  },
  {
    id: 'oll-42',
    stage: 'OLL',
    code: 'OLL 42',
    name: 'Estranho 4',
    category: 'Formatos Estranhos',
    setup: "F U R U' R' F' R' U2 R U R' U R",
    algorithms: [
      { notation: "(R' U' R U' R' U2 R) F (R U R' U') F'", isMain: true },
      { notation: "y (R' F R F') (R' F R F') (R U R' U') (R U R')" },
    ],
  },

  // Formatos de L (6)
  {
    id: 'oll-48',
    stage: 'OLL',
    code: 'OLL 48',
    name: 'Formato de L 1',
    category: 'Formatos de L',
    setup: "F (U R U' R')2 F'",
    algorithms: [
      { notation: "F (R U R' U')2 F'", isMain: true },
    ],
  },
  {
    id: 'oll-47',
    stage: 'OLL',
    code: 'OLL 47',
    name: 'Formato de L 2',
    category: 'Formatos de L',
    setup: "F' (U' L' U L)2 F",
    algorithms: [
      { notation: "F' (L' U' L U)2 F", isMain: true },
      { notation: "y' (F R' F' R) U2 R U' R' U R U2' R'" },
    ],
  },
  {
    id: 'oll-49',
    stage: 'OLL',
    code: 'OLL 49',
    name: 'Formato de L 3',
    category: 'Formatos de L',
    setup: "Rw' U Rw2 U' Rw2' U' Rw2 U Rw'",
    algorithms: [
      { notation: "Rw U' Rw2' U Rw2 U Rw2' U' Rw", isMain: true },
    ],
  },
  {
    id: 'oll-50',
    stage: 'OLL',
    code: 'OLL 50',
    name: 'Formato de L 4',
    category: 'Formatos de L',
    setup: "Rw U' Rw2' U Rw2 U Rw2' U' Rw",
    algorithms: [
      { notation: "Rw' U Rw2 U' Rw2' U' Rw2 U Rw'", isMain: true },
    ],
  },
  {
    id: 'oll-53',
    stage: 'OLL',
    code: 'OLL 53',
    name: 'Formato de L 5',
    category: 'Formatos de L',
    setup: "(Rw U R' U) (R U' R' U) R U2' Rw' U",
    algorithms: [
      { notation: "(Rw U R' U) (R U' R' U) R U2' Rw'", isMain: true },
    ],
  },
  {
    id: 'oll-54',
    stage: 'OLL',
    code: 'OLL 54',
    name: 'Formato de L 6',
    category: 'Formatos de L',
    setup: "(Rw' U' R U') (R' U R U') R' U2 Rw U'",
    algorithms: [
      { notation: "(Rw' U' R U') (R' U R U') R' U2 Rw", isMain: true },
    ],
  },

  // Formato de Relâmpago (6)
  {
    id: 'oll-07',
    stage: 'OLL',
    code: 'OLL 7',
    name: 'Relâmpago 1',
    category: 'Formato de Relâmpago',
    setup: "(Rw U2 R' U' R U' Rw')",
    algorithms: [
      { notation: "(Rw U R' U R U2' Rw')", isMain: true },
    ],
  },
  {
    id: 'oll-08',
    stage: 'OLL',
    code: 'OLL 8',
    name: 'Relâmpago 2',
    category: 'Formato de Relâmpago',
    setup: "(Rw' U2' R U R' U Rw)",
    algorithms: [
      { notation: "(Rw' U' R U' R' U2 Rw)", isMain: true },
      { notation: "y2 Lw' U' L U' L' U2 Lw" },
    ],
  },
  {
    id: 'oll-11',
    stage: 'OLL',
    code: 'OLL 11',
    name: 'Relâmpago 3',
    category: 'Formato de Relâmpago',
    setup: "M U' R U2' R' U' R U' R2' Rw",
    algorithms: [
      { notation: "Rw' (R2 U R' U R U2' R') U M'", isMain: true },
    ],
  },
  {
    id: 'oll-12',
    stage: 'OLL',
    code: 'OLL 12',
    name: 'Relâmpago 4',
    category: 'Formato de Relâmpago',
    setup: "Rw R' U R' U2 R U R' U R2 Rw'",
    algorithms: [
      { notation: "Rw R2' (U' R U' R' U2 R) U' R Rw'", isMain: true },
    ],
  },
  {
    id: 'oll-39',
    stage: 'OLL',
    code: 'OLL 39',
    name: 'Relâmpago 5',
    category: 'Formato de Relâmpago',
    setup: "L U F' U' L' U L F L'",
    algorithms: [
      { notation: "(L F') (L' U' L U) F U' L'", isMain: true },
    ],
  },
  {
    id: 'oll-40',
    stage: 'OLL',
    code: 'OLL 40',
    name: 'Relâmpago 6',
    category: 'Formato de Relâmpago',
    setup: "R' U' F U R U' R' F' R",
    algorithms: [
      { notation: "(R' F) (R U R' U') F' U R", isMain: true },
    ],
  },

  // Sem Meios Orientados Corretamente - "ponto" (8)
  {
    id: 'oll-01',
    stage: 'OLL',
    code: 'OLL 1',
    name: 'Ponto 1',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "F R' F' R U2 F R' F' R2 U2' R'",
    algorithms: [
      { notation: "(R U2') (R2' F R F') U2' (R' F R F')", isMain: true },
    ],
  },
  {
    id: 'oll-02',
    stage: 'OLL',
    code: 'OLL 2',
    name: 'Ponto 2',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "F (R U R' U') F' Fw (R U R' U') Fw' U2'",
    algorithms: [
      { notation: "F (R U R' U') F' Fw (R U R' U') Fw'", isMain: true },
      { notation: "y L F L' (U2 R U2' R' U2) L F' L'" },
    ],
  },
  {
    id: 'oll-03',
    stage: 'OLL',
    code: 'OLL 3',
    name: 'Ponto 3',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "F U R U' R' F' U Fw U R U' R' Fw'",
    algorithms: [
      { notation: "Fw (R U R' U') Fw' U' F (R U R' U') F'", isMain: true },
    ],
  },
  {
    id: 'oll-04',
    stage: 'OLL',
    code: 'OLL 4',
    name: 'Ponto 4',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "F U R U' R' F' U' Fw U R U' R' Fw'",
    algorithms: [
      { notation: "Fw (R U R' U') Fw' U F (R U R' U') F'", isMain: true },
    ],
  },
  {
    id: 'oll-17',
    stage: 'OLL',
    code: 'OLL 17',
    name: 'Ponto 5',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "Rw U R' U' R Rw' U2 F R' F' R2 U2' R'",
    algorithms: [
      { notation: "R U2' (R2' F R F') U2' Rw (R' U R U' Rw')", isMain: true },
    ],
  },
  {
    id: 'oll-18',
    stage: 'OLL',
    code: 'OLL 18',
    name: 'Ponto 6',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "F R' F' R2 Rw' U R U' R' U' R' Rw",
    algorithms: [
      { notation: "Rw' R U (R U R' U') Rw (R2' F R F')", isMain: true },
    ],
  },
  {
    id: 'oll-19',
    stage: 'OLL',
    code: 'OLL 19',
    name: 'Ponto 7',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "F R' F' R U2 F R' F' R U' R U' R'",
    algorithms: [
      { notation: "(R U R' U) (R' F R F') U2' (R' F R F')", isMain: true },
      { notation: "y2 F R' F' R2 Rw' (U R U' R') U' M'" },
    ],
  },
  {
    id: 'oll-20',
    stage: 'OLL',
    code: 'OLL 20',
    name: 'Ponto 8',
    category: 'Sem Meios Orientados - "ponto"',
    setup: "Rw' R U (R U R' U') Rw2 R2' (U R U' Rw')",
    algorithms: [
      { notation: "Rw' R U (R U R' U') Rw2 R2' (U R U' Rw')", isMain: true },
    ],
  },
];
