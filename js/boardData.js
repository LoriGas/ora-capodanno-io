export const MAX_PLAYERS = 12;

export const AVATARS = [
  { emoji: '🦊', name: 'Volpe', color: '#ff8c42' },
  { emoji: '🐸', name: 'Rana', color: '#38e58d' },
  { emoji: '🐙', name: 'Polpo', color: '#c77dff' },
  { emoji: '🐉', name: 'Drago', color: '#4cd4ff' },
  { emoji: '🐱', name: 'Gatto', color: '#ffce32' },
  { emoji: '🐻', name: 'Orso', color: '#e09f6d' },
  { emoji: '🐧', name: 'Pinguino', color: '#6ea8fe' },
  { emoji: '👾', name: 'Alieno', color: '#ff5d8f' },
  { emoji: '🦄', name: 'Unicorno', color: '#ff70d9' },
  { emoji: '🦁', name: 'Leone', color: '#ffb703' },
  { emoji: '🐵', name: 'Scimmia', color: '#fb8500' },
  { emoji: '🤖', name: 'Robot', color: '#00f5d4' }
];

export const ITEMS = [
  {
    id: 'turbo',
    name: 'Fungo Turbo',
    icon: '🍄',
    cost: 6,
    desc: 'Aggiunge +3 passi al risultato del tuo prossimo dado (4–9 passi totali).'
  },
  {
    id: 'shield',
    name: 'Scudo Party',
    icon: '🛡️',
    cost: 7,
    desc: 'Resta attivo finché non ti salva da una Casella Rossa, Spallata, Calamita o Fantasma!'
  },
  {
    id: 'double_dice',
    name: 'Dado Doppio',
    icon: '🎲🎲',
    cost: 8,
    desc: 'Tiri 2 dadi insieme in questo turno (da 2 a 12 passi!).'
  },
  {
    id: 'magnet',
    name: 'Calamita Monete',
    icon: '🧲',
    cost: 10,
    desc: 'Ruba subito 5 monete al rivale più ricco in classifica!'
  },
  {
    id: 'triple_dice',
    name: 'Dado Triplo',
    icon: '🎲🎲🎲',
    cost: 12,
    desc: 'Tiri 3 DADI insieme in questo turno (da 3 a 18 passi! Perfetto per correre alla Stella).'
  },
  {
    id: 'warp',
    name: 'Teletrasporto ⭐',
    icon: '🔮',
    cost: 14,
    desc: 'Ti teletrasporta all\'istante a sole 2 caselle prima della Stella!'
  },
  {
    id: 'ghost_boo',
    name: 'Fantasma Ladro',
    icon: '👻',
    cost: 15,
    desc: 'Scegli una vittima: rubi 8 🪙 gratis OPPURE 1 STELLA ⭐ (se hai 20 🪙 in tasca)!'
  }
];

export const STAR_COST = 20;

export const SPACE_STYLE = {
  start: { fill: '#ffe269', stroke: '#ffffff', icon: '🏁', title: 'Partenza (+5 🪙)' },
  blue:  { fill: '#2c9cff', stroke: '#9cd7ff', icon: '+3', title: 'Casella Blu (+3 🪙)' },
  red:   { fill: '#f2445b', stroke: '#ff9aa8', icon: '-3', title: 'Casella Rossa (-3 🪙)' },
  event: { fill: '#31d687', stroke: '#a8f7ce', icon: '?!', title: 'Evento Party casuale' },
  duel:  { fill: '#ff8a2b', stroke: '#ffd0a1', icon: '⚔️', title: 'Sfida (scegli chi derubare!)' },
  shop:  { fill: '#9f63ff', stroke: '#dfc7ff', icon: '🎒', title: 'Negozio Oggetti' },
  boss:  { fill: '#1c0524', stroke: '#ff006e', icon: '😈', title: 'Netanyahu! (Roulette Disastri!)' },
  don:   { fill: '#fff3b0', stroke: '#ffd60a', icon: '⛪', title: 'Don Gianfranco! (Benedizione & Regali!)' },
  miriam:{ fill: '#00f5d4', stroke: '#ffffff', icon: '✈️', title: 'Miriam va in Erasmus! (+6 🪙 a TUTTI!)' }
};

export const BOARDS = {
  island: {
    id: 'island',
    name: 'Piazza Mezzanotte',
    icon: '🍾',
    subtitle: 'Classica & Spumeggiante',
    theme: {
      skyTop: '#1b0542',
      skyBot: '#090218',
      centerInner: '#7209b7',
      centerMid: '#3a0ca3',
      centerOuter: '#1b0542',
      shore: '#ffd60a',
      pathBase: '#0b031c',
      pathGlow: '#ffd60a',
      accent: '#00f5d4',
      decor: ['🍾', '🎆', '🥂', '🪩']
    },
    starCandidates: [3, 6, 8, 9, 12, 13, 16, 18, 19, 20],
    mainLoopLength: 22,
    spaces: [
      { id: 0,  x: 500, y: 865, type: 'start' },
      { id: 1,  x: 375, y: 855, type: 'blue' },
      { id: 2,  x: 255, y: 815, type: 'miriam' },
      { id: 3,  x: 165, y: 740, type: 'event' },
      { id: 4,  x: 120, y: 635, type: 'red' },
      { id: 5,  x: 125, y: 520, type: 'shop' },
      {
        id: 6, x: 175, y: 420, type: 'blue',
        branches: [
          { to: 7, label: '🛣️ Giro Esterno (Sicuro)' },
          { to: 22, label: '⚡ Scorciatoia (😈 Netanyahu!)' }
        ]
      },
      { id: 7,  x: 135, y: 305, type: 'blue' },
      { id: 8,  x: 185, y: 195, type: 'duel' },
      { id: 9,  x: 295, y: 135, type: 'blue' },
      { id: 10, x: 420, y: 125, type: 'boss' },
      { id: 11, x: 535, y: 165, type: 'event' },
      { id: 12, x: 645, y: 125, type: 'blue' },
      { id: 13, x: 765, y: 145, type: 'blue' },
      { id: 14, x: 855, y: 225, type: 'shop' },
      { id: 15, x: 880, y: 340, type: 'red' },
      { id: 16, x: 820, y: 445, type: 'blue' },
      { id: 17, x: 875, y: 555, type: 'don' },
      { id: 18, x: 860, y: 675, type: 'blue' },
      { id: 19, x: 785, y: 775, type: 'duel' },
      { id: 20, x: 685, y: 830, type: 'blue' },
      { id: 21, x: 590, y: 855, type: 'red', next: 0 },
      { id: 22, x: 335, y: 335, type: 'boss', next: 23, isShortcut: true },
      { id: 23, x: 665, y: 335, type: 'event', next: 15, isShortcut: true }
    ]
  },
  cosmos: {
    id: 'cosmos',
    name: 'Botti Galattici',
    icon: '🧨',
    subtitle: 'Caos, Eventi & Sfide!',
    theme: {
      skyTop: '#2b0518',
      skyBot: '#090212',
      centerInner: '#c9184a',
      centerMid: '#590d22',
      centerOuter: '#1c0519',
      shore: '#00f5d4',
      pathBase: '#0b031c',
      pathGlow: '#00f5d4',
      accent: '#ff006e',
      decor: ['🧨', '💥', '🪩', '🔥']
    },
    starCandidates: [3, 5, 7, 10, 12, 14, 16, 19, 21],
    mainLoopLength: 22,
    spaces: [
      { id: 0,  x: 500, y: 870, type: 'start' },
      { id: 1,  x: 365, y: 840, type: 'blue' },
      { id: 2,  x: 240, y: 780, type: 'event' },
      { id: 3,  x: 145, y: 685, type: 'duel' },
      { id: 4,  x: 115, y: 560, type: 'shop' },
      {
        id: 5, x: 175, y: 450, type: 'blue',
        branches: [
          { to: 6, label: '🛣️ Giro Esterno (Sfide)' },
          { to: 22, label: '⚡ Scorciatoia Caos (😈 Boss!)' }
        ]
      },
      { id: 6,  x: 120, y: 335, type: 'red' },
      { id: 7,  x: 175, y: 215, type: 'event' },
      { id: 8,  x: 290, y: 145, type: 'miriam' },
      { id: 9,  x: 410, y: 195, type: 'duel' },
      { id: 10, x: 500, y: 120, type: 'blue' },
      { id: 11, x: 595, y: 195, type: 'boss' },
      { id: 12, x: 715, y: 145, type: 'shop' },
      { id: 13, x: 830, y: 220, type: 'don' },
      { id: 14, x: 880, y: 340, type: 'blue' },
      { id: 15, x: 815, y: 455, type: 'duel' },
      { id: 16, x: 880, y: 575, type: 'blue' },
      { id: 17, x: 845, y: 700, type: 'red' },
      { id: 18, x: 755, y: 790, type: 'event' },
      { id: 19, x: 635, y: 845, type: 'blue' },
      { id: 20, x: 565, y: 865, type: 'duel' },
      { id: 21, x: 500, y: 780, type: 'shop', next: 0 },
      { id: 22, x: 340, y: 345, type: 'boss', next: 23, isShortcut: true },
      { id: 23, x: 660, y: 345, type: 'duel', next: 14, isShortcut: true }
    ]
  },
  prosecco: {
    id: 'prosecco',
    name: 'Isola Prosecco',
    icon: '🥂',
    subtitle: 'Ricca di Monete & Negozi!',
    theme: {
      skyTop: '#062c43',
      skyBot: '#041224',
      centerInner: '#00b4d8',
      centerMid: '#0077b6',
      centerOuter: '#03045e',
      shore: '#9ef01a',
      pathBase: '#051024',
      pathGlow: '#9ef01a',
      accent: '#ffd60a',
      decor: ['🥂', '🌴', '💎', '⭐']
    },
    starCandidates: [2, 5, 8, 11, 14, 17, 19],
    mainLoopLength: 20,
    spaces: [
      { id: 0,  x: 500, y: 875, type: 'start' },
      { id: 1,  x: 360, y: 810, type: 'blue' },
      { id: 2,  x: 200, y: 825, type: 'miriam' },
      { id: 3,  x: 135, y: 690, type: 'shop' },
      { id: 4,  x: 220, y: 565, type: 'event' },
      {
        id: 5, x: 110, y: 450, type: 'blue',
        branches: [
          { to: 6, label: '🛣️ Giro Esterno (Sicuro)' },
          { to: 20, label: '⚡ Scorciatoia VIP (😈 + 🎒 Shop!)' }
        ]
      },
      { id: 6,  x: 165, y: 300, type: 'blue' },
      { id: 7,  x: 295, y: 265, type: 'duel' },
      { id: 8,  x: 345, y: 125, type: 'blue' },
      { id: 9,  x: 500, y: 175, type: 'shop' },
      { id: 10, x: 655, y: 125, type: 'blue' },
      { id: 11, x: 705, y: 265, type: 'don' },
      { id: 12, x: 835, y: 300, type: 'blue' },
      { id: 13, x: 890, y: 450, type: 'boss' },
      { id: 14, x: 780, y: 565, type: 'blue' },
      { id: 15, x: 865, y: 690, type: 'shop' },
      { id: 16, x: 800, y: 825, type: 'blue' },
      { id: 17, x: 640, y: 810, type: 'duel' },
      { id: 18, x: 565, y: 745, type: 'event' },
      { id: 19, x: 435, y: 745, type: 'blue', next: 0 },
      { id: 20, x: 335, y: 350, type: 'boss', next: 21, isShortcut: true },
      { id: 21, x: 665, y: 350, type: 'shop', next: 13, isShortcut: true }
    ]
  }
};

export function getBoard(boardId) {
  return BOARDS[boardId] || BOARDS.island;
}

export function getNextSpaceIndices(board, spaceIdx) {
  const sp = board.spaces[spaceIdx];
  if (!sp) return [0];
  if (Array.isArray(sp.branches) && sp.branches.length > 0) {
    return sp.branches.map((b) => b.to);
  }
  if (typeof sp.next === 'number') return [sp.next];
  const loopLen = board.mainLoopLength || board.spaces.length;
  return [(spaceIdx + 1) % loopLen];
}
