import {
  startBumper3D,
  startColorMatch3D,
  startCrown3D,
  startGoldRush3D,
  startHexFall3D,
  startHotPotato3D,
  startJumpClub3D,
  startPaintWar3D
} from './minigamesArena.js?v=39';
import {
  startFallGauntlet3D,
  startRacePvP3D,
  startRedLight3D,
  startShockDrop3D,
  startSnowball3D,
  startSoccerChaos3D,
  startTiltPlatform3D,
  startTreasureBrawl3D
} from './minigamesAction.js?v=38';
import {
  startBombKick3D,
  startBookSquirm3D,
  startBossCannon3D,
  startHotRope3D,
  startPushyPenguins3D
} from './minigamesParty.js?v=39';

export const MINIGAMES = [
  {
    id: 'bumper_3d',
    title: 'Autoscontro 3D',
    icon: '💥',
    duration: 26,
    desc: 'Respingenti da flipper, potenziamento GIGANTE 🟣 & TURBO ⚡! Spintona gli amici giù dal ghiaccio che si restringe!'
  },
  {
    id: 'crown_3d',
    title: 'Ruba la Corona 3D',
    icon: '👑',
    duration: 26,
    desc: 'Muri di copertura, 2 PORTALI TELETRASPORTO 🌀 e serie x3! Insegui il leader e tamponalo per rubargli la corona!'
  },
  {
    id: 'hot_potato_3d',
    title: 'Patata Bollente 3D',
    icon: '💣',
    duration: 26,
    desc: 'Pilastri, molle di salto 🦘 e bonus BRIVIDO (+10) se passi la bomba a meno di 1.2s dall\'esplosione!'
  },
  {
    id: 'hex_fall_3d',
    title: 'Pavimento che Crolla 3D',
    icon: '🌈',
    duration: 28,
    desc: '2 PIANI VERTICALI stile Fall Guys Hex-a-Gone! Piastrelle d\'oro (+8) e salto sopra i buchi per sopravvivere!'
  },
  {
    id: 'gold_rush_3d',
    title: 'Rissa per l\'Oro 3D',
    icon: '🪙',
    duration: 24,
    desc: 'Mega-diamanti (+15) e meteore annunciati da cerchi a terra! Premi 💥 RUBA! per far cadere le monete ai rivali!'
  },
  {
    id: 'race_pvp_3d',
    title: 'Gara Drift PvP 3D',
    icon: '🏎️',
    duration: 24,
    desc: 'Traffico mobile, RAMPE DI SALTO 🚀 e NITRO MANUALE ⚡ caricabile sulle pedane azzurro neon!'
  },
  {
    id: 'jump_club_3d',
    title: 'Jump Club 3D',
    icon: '🎡',
    duration: 26,
    desc: '8 spicchi che crollano nel vuoto + INVERSIONE 🔄 improvvisa delle barre rotanti! Salta al momento giusto!'
  },
  {
    id: 'color_match_3d',
    title: 'Colore Giusto 3D',
    icon: '🚨',
    duration: 26,
    desc: 'Corri sul colore salvo, spintona gli amici nella lava e rischia per il CRISTALLO ORO (+10) sulle isole in crollo!'
  },
  {
    id: 'red_light_3d',
    title: '1-2-3 Stella 3D',
    icon: '🚦',
    duration: 26,
    desc: 'Laser 3D dagli occhi del robot gigante! Usa il joystick per correre col VERDE o nasconderti dietro i MURI di copertura!'
  },
  {
    id: 'fall_gauntlet_3d',
    title: 'Corsa Pendoli 3D',
    icon: '🌊',
    duration: 26,
    desc: 'Percorso 4 FASI stile Fall Guys: pendoli giganti, barre rotanti da saltare, pistoni laterali e pedane turbo!'
  },
  {
    id: 'shock_drop_3d',
    title: 'Onde Shock 3D',
    icon: '⚡',
    duration: 25,
    desc: 'Torre Tesla Boss: salta le onde elettriche, schiva i fulmini mirati a terra e raccogli celle energia (+6)!'
  },
  {
    id: 'snowball_3d',
    title: 'Palle di Fuoco 3D',
    icon: '🔥',
    duration: 25,
    desc: '4 pilastri di copertura + 3 Power-Up al centro (TRIPLO SPARO 🔥, SCUDO 🛡️, MEGA-PALLE 💣) e serie combo!'
  },
  {
    id: 'treasure_brawl_3d',
    title: 'Spacca-Forzieri 3D',
    icon: '🎁',
    duration: 24,
    desc: 'Forziere Boss da 3 colpi (colpo finale +10 e pioggia d\'oro!) mentre schivi 2 seghe rotanti di pattuglia!'
  },
  {
    id: 'tilt_platform_3d',
    title: 'Tavola Ballerina 3D',
    icon: '🌪️',
    duration: 25,
    desc: 'La tavola si inclina davvero in base al PESO dei giocatori! 2 sfere spinate rotolanti e stelle bonus (+8) sui bordi!'
  },
  {
    id: 'paint_war_3d',
    title: 'Vernicia Tutto 3D',
    icon: '🎨',
    duration: 24,
    desc: 'Colora più piastrelle 3D di tutti! Lancia la BOMBA VERNICE 3x3 🎨 e prendi il Mega Secchio per dipingere un\'intera croce!'
  },
  {
    id: 'soccer_chaos_3d',
    title: 'Calcio Caos 3D',
    icon: '⚽',
    duration: 28,
    desc: 'Stadio 3D completo con 4 porte con rete, pallone d\'ORO (+18) e 3° pallone FEVER! Premi 💥 TIRA! per fare GOOOL!'
  },
  {
    id: 'book_squirm_3d',
    title: 'Pagine Schiacciatutto 3D',
    icon: '📚',
    duration: 28,
    desc: 'Stile Mario Party Booksquirm! Corri nei buchi luminosi prima che la pagina gigante ti schiacci e spintona via i rivali!'
  },
  {
    id: 'pushy_penguins_3d',
    title: 'Pinguini Valanga 3D',
    icon: '🐧',
    duration: 26,
    desc: 'Stile Mario Party Pushy Penguins! Infilati tra le ondate di pinguini 3D e Pinguini Reali giganti sul ghiaccio!'
  },
  {
    id: 'bomb_kick_3d',
    title: 'Calcia-Bombe 3D',
    icon: '💣',
    duration: 26,
    desc: 'Bob-ombe camminanti ti inseguono sull\'isola! Premi 💥 CALCIA! per spararle contro gli amici prima del BOOM!'
  },
  {
    id: 'hot_rope_3d',
    title: 'Corda Infuocata 3D',
    icon: '🔥',
    duration: 28,
    desc: 'Stile Mario Party Hot Rope Jump! Salta la corda di fuoco 3D quando passa a terra e occhio alle finte VELOCE / LENTA!'
  },
  {
    id: 'boss_cannon_3d',
    title: 'Boss 1 contro Tutti 3D',
    icon: '🤖',
    duration: 24,
    desc: 'Stile Mario Party 1-vs-Tutti! Un giocatore diventa il BOSS GIGANTE col cannone laser al centro, gli altri devono sopravvivere!'
  }
];

export function pickRandomMinigame(lastId) {
  const pool = MINIGAMES.filter((m) => m.id !== lastId);
  return pool[Math.floor(Math.random() * pool.length)] || MINIGAMES[0];
}

export function simulateBotScore() {
  return 25 + Math.floor(Math.random() * 45);
}

export function runPvPMinigame(mgId, arenaEl, config) {
  const {
    players, myPlayerId, isAuthority = true, addArcadeRivals = false,
    onSendInput, onBroadcastSnap, onTimer, onScore, onFinish
  } = config;

  arenaEl.innerHTML = '';

  let roster = players.map((p) => ({ ...p }));
  if (addArcadeRivals && roster.length < 4) {
    const extraBots = [
      { id: 'rival-1', name: 'Zio Peppe', color: '#ff006e', isBot: true },
      { id: 'rival-2', name: 'Nonna Turbo', color: '#00f5d4', isBot: true },
      { id: 'rival-3', name: 'Cugino Max', color: '#9ef01a', isBot: true },
      { id: 'rival-4', name: 'DJ Spumante', color: '#c77dff', isBot: true },
      { id: 'rival-5', name: 'Re Botti', color: '#ff7b00', isBot: true }
    ];
    for (const eb of extraBots) {
      if (roster.length >= 6) break;
      roster.push(eb);
    }
  }

  const remoteInputs = new Map();
  let latestSnapshot = null;

  const handle = {
    cleanup: () => {},
    receiveInput(playerId, input) {
      const prev = remoteInputs.get(playerId) || { ix: 0, iz: 0, dash: false };
      remoteInputs.set(playerId, {
        ix: Number(input.ix) || 0,
        iz: Number(input.iz) || 0,
        dash: prev.dash || Boolean(input.dash)
      });
    },
    receiveSnapshot(snap) { latestSnapshot = snap; }
  };

  const ctxObj = {
    roster, myPlayerId, isAuthority, remoteInputs,
    getSnapshot: () => latestSnapshot,
    onSendInput: onSendInput || (() => {}),
    onBroadcastSnap: onBroadcastSnap || (() => {}),
    onTimer: onTimer || (() => {}),
    onScore: onScore || (() => {}),
    onFinish: onFinish || (() => {})
  };

  const runners = {
    bumper_3d: startBumper3D,
    crown_3d: startCrown3D,
    hot_potato_3d: startHotPotato3D,
    hex_fall_3d: startHexFall3D,
    gold_rush_3d: startGoldRush3D,
    race_pvp_3d: startRacePvP3D,
    jump_club_3d: startJumpClub3D,
    color_match_3d: startColorMatch3D,
    red_light_3d: startRedLight3D,
    fall_gauntlet_3d: startFallGauntlet3D,
    shock_drop_3d: startShockDrop3D,
    snowball_3d: startSnowball3D,
    treasure_brawl_3d: startTreasureBrawl3D,
    tilt_platform_3d: startTiltPlatform3D,
    paint_war_3d: startPaintWar3D,
    soccer_chaos_3d: startSoccerChaos3D,
    book_squirm_3d: startBookSquirm3D,
    pushy_penguins_3d: startPushyPenguins3D,
    bomb_kick_3d: startBombKick3D,
    hot_rope_3d: startHotRope3D,
    boss_cannon_3d: startBossCannon3D
  };

  const startFn = runners[mgId] || startBumper3D;
  handle.cleanup = startFn(arenaEl, ctxObj);
  return handle;
}
