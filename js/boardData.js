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
    desc: 'Resta attivo finché non ti salva da Casella Rossa, Mina, Spallata, Sara o Fantasma!'
  },
  {
    id: 'double_dice',
    name: 'Dado Doppio',
    icon: '🎲🎲',
    cost: 8,
    desc: 'Tiri 2 dadi insieme in questo turno (da 2 a 12 passi!).'
  },
  {
    id: 'mine',
    name: 'Mina da Tabellone',
    icon: '💣',
    cost: 9,
    desc: 'Piazza una mina sulla tua casella attuale: il prossimo rivale che ci passa salta in aria e ti cede 6 🪙!'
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
  start:  { fill: '#ffe269', stroke: '#ffffff', icon: '🏁', title: 'Partenza (+5 🪙)' },
  blue:   { fill: '#2c9cff', stroke: '#9cd7ff', icon: '+3', title: 'Casella Blu (+3 🪙 • 📦 Blocco Segreto!)' },
  red:    { fill: '#f2445b', stroke: '#ff9aa8', icon: '-3', title: 'Casella Rossa (-3 🪙)' },
  event:  { fill: '#31d687', stroke: '#a8f7ce', icon: '?!', title: 'Evento Party casuale' },
  duel:   { fill: '#ff8a2b', stroke: '#ffd0a1', icon: '⚔️', title: 'Duello a Dadi (vinci 8 🪙!)' },
  shop:   { fill: '#9f63ff', stroke: '#dfc7ff', icon: '🎒', title: 'Negozio Oggetti (8 oggetti!)' },
  casino: { fill: '#ffbe0b', stroke: '#ff006e', icon: '🎰', title: 'Casinò Capodanno (Scommetti 5 🪙 -> +12 🪙!)' },
  boss:   { fill: '#1c0524', stroke: '#ff006e', icon: '😈', title: 'Netanyahu! (Roulette Disastri!)' },
  don:    { fill: '#fff3b0', stroke: '#ffd60a', icon: '⛪', title: 'Don Gianfranco! (Benedizione & Regali!)' },
  miriam: { fill: '#00f5d4', stroke: '#ffffff', icon: '✈️', title: 'Miriam va in Erasmus! (+6 🪙 a TUTTI!)' },
  sara:   { fill: '#1b4332', stroke: '#74c69d', icon: '🌲', title: 'Sara nel bosco! (-4 🪙 a TUTTI!)' }
};

export const BOARDS = {
  island: {
    id: 'island',
    name: 'Piazza Mezzanotte',
    icon: '🍾',
    subtitle: '29 Caselle • Classica & Spumeggiante',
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
    starCandidates: [4, 7, 10, 12, 15, 18, 21, 23, 25],
    mainLoopLength: 26,
    spaces: [
      { id: 0,  x: 500, y: 895, type: 'start' },
      { id: 1,  x: 400, y: 890, type: 'blue' },
      { id: 2,  x: 300, y: 865, type: 'blue' },
      { id: 3,  x: 215, y: 815, type: 'miriam' },
      { id: 4,  x: 150, y: 740, type: 'event' },
      { id: 5,  x: 110, y: 650, type: 'blue' },
      { id: 6,  x: 95,  y: 550, type: 'shop' },
      {
        id: 7, x: 115, y: 450, type: 'blue',
        branches: [
          { to: 8, label: '🛣️ Giro Esterno (Blu & Sicuro)' },
          { to: 26, label: '⚡ Scorciatoia (-8 caselle • 🔴+🎰)' }
        ]
      },
      { id: 8,  x: 110, y: 345, type: 'blue' },
      { id: 9,  x: 150, y: 245, type: 'sara' },
      { id: 10, x: 225, y: 165, type: 'duel' },
      { id: 11, x: 320, y: 115, type: 'blue' },
      { id: 12, x: 420, y: 95,  type: 'boss' },
      { id: 13, x: 520, y: 105, type: 'blue' },
      { id: 14, x: 620, y: 105, type: 'casino' },
      { id: 15, x: 720, y: 135, type: 'event' },
      { id: 16, x: 805, y: 195, type: 'shop' },
      { id: 17, x: 865, y: 280, type: 'blue' },
      { id: 18, x: 895, y: 380, type: 'red' },
      { id: 19, x: 890, y: 480, type: 'don' },
      { id: 20, x: 880, y: 580, type: 'blue' },
      { id: 21, x: 845, y: 680, type: 'duel' },
      { id: 22, x: 785, y: 765, type: 'blue' },
      { id: 23, x: 700, y: 830, type: 'blue' },
      { id: 24, x: 605, y: 875, type: 'blue' },
      { id: 25, x: 550, y: 820, type: 'red', next: 0 },
      // Balanced Risk/Reward shortcut: Red -> Casino -> Event (saves 8 spaces!)
      { id: 26, x: 285, y: 345, type: 'red', next: 27, isShortcut: true },
      { id: 27, x: 500, y: 280, type: 'casino', next: 28, isShortcut: true },
      { id: 28, x: 715, y: 345, type: 'event', next: 18, isShortcut: true }
    ]
  },
  cosmos: {
    id: 'cosmos',
    name: 'Botti Galattici',
    icon: '🧨',
    subtitle: '29 Caselle • Caos, Boschi & Duelli!',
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
    starCandidates: [3, 6, 9, 12, 15, 18, 21, 24],
    mainLoopLength: 26,
    spaces: [
      { id: 0,  x: 500, y: 895, type: 'start' },
      { id: 1,  x: 395, y: 880, type: 'blue' },
      { id: 2,  x: 295, y: 845, type: 'event' },
      { id: 3,  x: 205, y: 785, type: 'duel' },
      { id: 4,  x: 135, y: 700, type: 'blue' },
      { id: 5,  x: 100, y: 600, type: 'shop' },
      {
        id: 6, x: 105, y: 495, type: 'blue',
        branches: [
          { to: 7, label: '🛣️ Giro Esterno (Blu & Shop)' },
          { to: 26, label: '⚡ Scorciatoia Caos (😈 + ⚔️)' }
        ]
      },
      { id: 7,  x: 105, y: 390, type: 'red' },
      { id: 8,  x: 135, y: 285, type: 'blue' },
      { id: 9,  x: 200, y: 195, type: 'miriam' },
      { id: 10, x: 290, y: 135, type: 'blue' },
      { id: 11, x: 390, y: 105, type: 'duel' },
      { id: 12, x: 500, y: 95,  type: 'casino' },
      { id: 13, x: 610, y: 105, type: 'boss' },
      { id: 14, x: 710, y: 140, type: 'shop' },
      { id: 15, x: 795, y: 205, type: 'don' },
      { id: 16, x: 860, y: 295, type: 'blue' },
      { id: 17, x: 895, y: 395, type: 'sara' },
      { id: 18, x: 895, y: 500, type: 'duel' },
      { id: 19, x: 875, y: 605, type: 'blue' },
      { id: 20, x: 830, y: 705, type: 'red' },
      { id: 21, x: 760, y: 790, type: 'event' },
      { id: 22, x: 670, y: 850, type: 'blue' },
      { id: 23, x: 585, y: 885, type: 'event' },
      { id: 24, x: 545, y: 805, type: 'casino' },
      { id: 25, x: 455, y: 805, type: 'red', next: 0 },
      // High-risk Chaos shortcut: Boss -> Blue -> Duel (saves 8 spaces!)
      { id: 26, x: 285, y: 350, type: 'boss', next: 27, isShortcut: true },
      { id: 27, x: 500, y: 285, type: 'blue', next: 28, isShortcut: true },
      { id: 28, x: 715, y: 350, type: 'duel', next: 17, isShortcut: true }
    ]
  },
  prosecco: {
    id: 'prosecco',
    name: 'Isola Prosecco',
    icon: '🥂',
    subtitle: '29 Caselle • Monete, Casinò & Shop!',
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
    starCandidates: [3, 6, 9, 12, 15, 18, 21, 24],
    mainLoopLength: 26,
    spaces: [
      { id: 0,  x: 500, y: 895, type: 'start' },
      { id: 1,  x: 400, y: 880, type: 'blue' },
      { id: 2,  x: 300, y: 855, type: 'miriam' },
      { id: 3,  x: 205, y: 800, type: 'blue' },
      { id: 4,  x: 135, y: 715, type: 'shop' },
      { id: 5,  x: 105, y: 615, type: 'blue' },
      {
        id: 6, x: 100, y: 510, type: 'blue',
        branches: [
          { to: 7, label: '🛣️ Giro Esterno (Tante Blu)' },
          { to: 26, label: '⚡ Scorciatoia VIP (🔴 + 🎒 + 🌲)' }
        ]
      },
      { id: 7,  x: 110, y: 405, type: 'blue' },
      { id: 8,  x: 150, y: 305, type: 'event' },
      { id: 9,  x: 220, y: 215, type: 'duel' },
      { id: 10, x: 310, y: 145, type: 'blue' },
      { id: 11, x: 410, y: 105, type: 'shop' },
      { id: 12, x: 515, y: 100, type: 'casino' },
      { id: 13, x: 620, y: 115, type: 'blue' },
      { id: 14, x: 715, y: 160, type: 'don' },
      { id: 15, x: 800, y: 230, type: 'blue' },
      { id: 16, x: 865, y: 320, type: 'boss' },
      { id: 17, x: 895, y: 425, type: 'blue' },
      { id: 18, x: 890, y: 530, type: 'blue' },
      { id: 19, x: 860, y: 635, type: 'miriam' },
      { id: 20, x: 805, y: 730, type: 'blue' },
      { id: 21, x: 725, y: 805, type: 'duel' },
      { id: 22, x: 635, y: 855, type: 'casino' },
      { id: 23, x: 560, y: 810, type: 'event' },
      { id: 24, x: 465, y: 790, type: 'blue' },
      { id: 25, x: 420, y: 830, type: 'red', next: 0 },
      // Balanced VIP shortcut: Red -> Secret Shop -> Sara nel bosco (saves 8 spaces!)
      { id: 26, x: 285, y: 345, type: 'red', next: 27, isShortcut: true },
      { id: 27, x: 500, y: 280, type: 'shop', next: 28, isShortcut: true },
      { id: 28, x: 715, y: 345, type: 'sara', next: 17, isShortcut: true }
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
