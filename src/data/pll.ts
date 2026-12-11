import { CFOPCase } from '../cube/types';

export const PLL_CASES: CFOPCase[] = [
  // Apenas Permutação de Meios (4)
  {
    id: 'pll-ua',
    stage: 'PLL',
    code: 'Ua',
    name: 'PLL Ua',
    category: 'Apenas Permutação de Meios',
    setup: "(M2' U' M) U2 (M' U' M2')",
    algorithms: [
      { notation: "(M2' U M) U2 (M' U M2')", isMain: true },
      { notation: "(R U' R U) R U (R U' R' U') R2" },
      { notation: "y2 M2' U M' U2 M U M2'" },
      { notation: "y2 (R2 U' R' U') (R U R U) (R U' R)" },
      { notation: "y2 (R U R' U) (R' U' R2 U') (R' U R' U) R" },
    ],
  },
  {
    id: 'pll-ub',
    stage: 'PLL',
    code: 'Ub',
    name: 'PLL Ub',
    category: 'Apenas Permutação de Meios',
    setup: "(M2' U M) U2 (M' U M2')",
    algorithms: [
      { notation: "(M2' U' M) U2 (M' U' M2')", isMain: true },
      { notation: "R2 U (R U R' U') R' U' (R' U R')" },
      { notation: "y2 M2' U' M' U2 M U' M2'" },
      { notation: "y2 (R' U R' U') R' U' (R' U R U) R2'" },
    ],
  },
  {
    id: 'pll-h',
    stage: 'PLL',
    code: 'H',
    name: 'PLL H',
    category: 'Apenas Permutação de Meios',
    setup: "(M2' U M2') U2 (M2' U M2')",
    algorithms: [
      { notation: "(M2' U M2') U2 (M2' U M2')", isMain: true },
      { notation: "(M2 U' M2) U2 (M2 U' M2)" },
    ],
  },
  {
    id: 'pll-z',
    stage: 'PLL',
    code: 'Z',
    name: 'PLL Z',
    category: 'Apenas Permutação de Meios',
    setup: "(M2' U M2' U) (M' U2) (M2' U2 M')",
    algorithms: [
      { notation: "(M2' U M2' U) (M' U2) (M2' U2 M')", isMain: true },
      { notation: "y M' U (M2' U M2') U (M' U2 M2')" },
    ],
  },

  // Apenas Permutação de Cantos (3)
  {
    id: 'pll-aa',
    stage: 'PLL',
    code: 'Aa',
    name: 'PLL Aa',
    category: 'Apenas Permutação de Cantos',
    setup: "x R2' D2 (R U R') D2 (R U' R) x'",
    algorithms: [
      { notation: "x (R' U R') D2 (R U' R') D2 R2 x'", isMain: true },
      { notation: "y x' R2 D2 (R' U' R) D2 (R' U R') x" },
    ],
  },
  {
    id: 'pll-ab',
    stage: 'PLL',
    code: 'Ab',
    name: 'PLL Ab',
    category: 'Apenas Permutação de Cantos',
    setup: "x (R' U R') D2 (R U' R') D2 R2 x'",
    algorithms: [
      { notation: "x R2' D2 (R U R') D2 (R U' R) x'", isMain: true },
      { notation: "y x' (R U' R) D2 (R' U R) D2 R2' x" },
    ],
  },
  {
    id: 'pll-e',
    stage: 'PLL',
    code: 'E',
    name: 'PLL E',
    category: 'Apenas Permutação de Cantos',
    setup: "x' (R U' R' D) (R U R' D') (R U R' D) (R U' R' D') x",
    algorithms: [
      { notation: "x' (R U' R' D) (R U R' D') (R U R' D) (R U' R' D') x", isMain: true },
    ],
  },

  // Trocar um Conjunto de Cantos Adjacentes (6)
  {
    id: 'pll-ra',
    stage: 'PLL',
    code: 'Ra',
    name: 'PLL Ra',
    category: 'Trocar um Conjunto de Cantos Adjacentes',
    setup: "(R U R' F') (R U2' R' U2') (R' F R U) (R U2' R') U'",
    algorithms: [
      { notation: "(R U R' F') (R U2' R' U2') (R' F R U) (R U2' R')", isMain: true },
      { notation: "(R U' R' U') (R U R D) (R' U' R D') (R' U2 R')" },
      { notation: "y' (L U2 L' U2) L F' (L' U' L U) L F L2'" },
    ],
  },
  {
    id: 'pll-rb',
    stage: 'PLL',
    code: 'Rb',
    name: 'PLL Rb',
    category: 'Trocar um Conjunto de Cantos Adjacentes',
    setup: "(R' U2 R U2') R' F (R U R' U') R' F' R2 U'",
    algorithms: [
      { notation: "(R' U2 R U2') R' F (R U R' U') R' F' R2", isMain: true },
      { notation: "(R' U2 R' D') (R U' R' D) (R U R U') (R' U' R)" },
    ],
  },
  {
    id: 'pll-ja',
    stage: 'PLL',
    code: 'Ja',
    name: 'PLL Ja',
    category: 'Trocar um Conjunto de Cantos Adjacentes',
    setup: "x R2' (F R F' R) U2' (Rw' U Rw U2') x'",
    algorithms: [
      { notation: "x R2' (F R F' R) U2' (Rw' U Rw U2')", isMain: true },
      { notation: "y' (R' U L' U2) (R U' R' U2 L) R" },
      { notation: "y2 L' U' L F L' U' L U L F' L2 U L" },
    ],
  },
  {
    id: 'pll-jb',
    stage: 'PLL',
    code: 'Jb',
    name: 'PLL Jb',
    category: 'Trocar um Conjunto de Cantos Adjacentes',
    setup: "(R U R' F') (R U R' U') R' (F R2 U' R') U'",
    algorithms: [
      { notation: "(R U R' F') (R U R' U') R' (F R2 U' R')", isMain: true },
    ],
  },
  {
    id: 'pll-t',
    stage: 'PLL',
    code: 'T',
    name: 'PLL T',
    category: 'Trocar um Conjunto de Cantos Adjacentes',
    setup: "(R U R' U') (R' F R2 U') R' U' (R U R' F')",
    algorithms: [
      { notation: "(R U R' U') (R' F R2 U') R' U' (R U R' F')", isMain: true },
    ],
  },
  {
    id: 'pll-f',
    stage: 'PLL',
    code: 'F',
    name: 'PLL F',
    category: 'Trocar um Conjunto de Cantos Adjacentes',
    setup: "(R' U' F') (R U R' U') (R' F R2 U') (R' U' R) (U R' U R)",
    algorithms: [
      { notation: "(R' U' F') (R U R' U') (R' F R2 U') (R' U' R) (U R' U R)", isMain: true },
    ],
  },

  // Trocar um Conjunto de Cantos Opostos (4)
  {
    id: 'pll-v',
    stage: 'PLL',
    code: 'V',
    name: 'PLL V',
    category: 'Trocar um Conjunto de Cantos Opostos',
    setup: "(R' U R' U') (R D' R' D) (R' U D') (R2 U' R2') D R2",
    algorithms: [
      { notation: "(R' U R' U') (R D' R' D) (R' U D') (R2 U' R2') D R2", isMain: true },
      { notation: "(R' U R' U') y (R' F' R2 U') (R' U R' F) R F" },
    ],
  },
  {
    id: 'pll-y',
    stage: 'PLL',
    code: 'Y',
    name: 'PLL Y',
    category: 'Trocar um Conjunto de Cantos Opostos',
    setup: "F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')",
    algorithms: [
      { notation: "F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')", isMain: true },
    ],
  },
  {
    id: 'pll-na',
    stage: 'PLL',
    code: 'Na',
    name: 'PLL Na',
    category: 'Trocar um Conjunto de Cantos Opostos',
    setup: "(R U R' U) (R U R' F') (R U R' U') (R' F R2 U') R' U2 (R U' R')",
    algorithms: [
      { notation: "(R U R' U) (R U R' F') (R U R' U') (R' F R2 U') R' U2 (R U' R')", isMain: true },
    ],
  },
  {
    id: 'pll-nb',
    stage: 'PLL',
    code: 'Nb',
    name: 'PLL Nb',
    category: 'Trocar um Conjunto de Cantos Opostos',
    setup: "Rw' D' F Rw U' Rw' F' D Rw2 U Rw' U' Rw' F Rw F'",
    algorithms: [
      { notation: "Rw' D' F Rw U' Rw' F' D Rw2 U Rw' U' Rw' F Rw F'", isMain: true },
      { notation: "z (D' R U' R2) (D R' U D') (R U' R2 D) R' U" },
      { notation: "(R' U R U') (R' F' U' F) (R U R' F) R' F' (R U' R)" },
    ],
  },

  // Permutações G (Ciclos Duplos) (4)
  {
    id: 'pll-ga',
    stage: 'PLL',
    code: 'Ga',
    name: 'PLL Ga',
    category: 'Permutações G (Ciclos Duplos)',
    setup: "(R' U' R) {U D'} (R2 U R' U) (R U' R U') R2' D",
    algorithms: [
      { notation: "R2 U (R' U R' U') (R U' R2) {D U'} (R' U R D')", isMain: true },
      { notation: "R2 Uw (R' U R' U') R Uw' R2 y' (R' U R)" },
    ],
  },
  {
    id: 'pll-gb',
    stage: 'PLL',
    code: 'Gb',
    name: 'PLL Gb',
    category: 'Permutações G (Ciclos Duplos)',
    setup: "R2 U (R' U R' U') (R U' R2) {D U'} (R' U R D')",
    algorithms: [
      { notation: "(R' U' R) {U D'} (R2 U R' U) (R U' R U') R2' D", isMain: true },
      { notation: "(R' U' R) y (R2 Uw R' U) (R U' R Uw') R2'" },
    ],
  },
  {
    id: 'pll-gc',
    stage: 'PLL',
    code: 'Gc',
    name: 'PLL Gc',
    category: 'Permutações G (Ciclos Duplos)',
    setup: "(R U R') {U' D} (R2 U' R U') (R' U R' U) R2 D'",
    algorithms: [
      { notation: "R2' U' (R U' R U) (R' U R2) {D' U} (R U' R' D)", isMain: true },
      { notation: "y2 R2' F2 (R U2 R U2') R' F (R U R' U') R' F R2" },
    ],
  },
  {
    id: 'pll-gd',
    stage: 'PLL',
    code: 'Gd',
    name: 'PLL Gd',
    category: 'Permutações G (Ciclos Duplos)',
    setup: "R2' U' (R U' R U) (R' U R2) {D' U} (R U' R' D)",
    algorithms: [
      { notation: "(R U R') {U' D} (R2 U' R U') (R' U R' U) R2 D'", isMain: true },
      { notation: "(R U R') y' (R2 Uw' R U') (R' U R' Uw) R2" },
    ],
  },
];
