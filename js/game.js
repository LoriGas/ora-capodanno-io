import { sfx } from './audio.js?v=23';
import { AVATARS, getBoard, getNextSpaceIndices, ITEMS, MAX_PLAYERS, SPACE_STYLE, STAR_COST } from './boardData.js?v=40';
import { BoardRenderer } from './boardRenderer.js?v=40';
import { MINIGAMES, pickRandomMinigame, runPvPMinigame } from './minigames.js?v=43';
import { NetworkManager } from './network.js?v=42';

// ============================================================
// DOM REFERENCES
// ============================================================
const $ = (sel) => document.querySelector(sel);

const screens = {
  home: $('#screen-home'),
  public: $('#screen-public'),
  arcade: $('#screen-arcade'),
  lobby: $('#screen-lobby'),
  board: $('#screen-board'),
  minigame: $('#screen-minigame'),
  podium: $('#screen-podium')
};

const el = {
  btnSound: $('#btn-sound'),
  inputName: $('#input-name'),
  avatarGrid: $('#avatar-grid'),
  btnCreateOnline: $('#btn-create-online'),
  btnOpenPublic: $('#btn-open-public'),
  btnLeavePublic: $('#btn-leave-public'),
  btnRefreshPublic: $('#btn-refresh-public'),
  btnCreatePublic: $('#btn-create-public'),
  publicStatus: $('#public-status'),
  publicRoomsList: $('#public-rooms-list'),
  boardSpectatorBanner: $('#board-spectator-banner'),
  podiumWaitHint: $('#podium-wait-hint'),
  btnPodiumExit: $('#btn-podium-exit'),
  inputRoomCode: $('#input-room-code'),
  btnJoinOnline: $('#btn-join-online'),
  btnPlayLocal: $('#btn-play-local'),
  btnOpenArcade: $('#btn-open-arcade'),
  homeStatus: $('#home-status'),

  btnLeaveArcade: $('#btn-leave-arcade'),
  arcadeGrid: $('#arcade-grid'),

  btnLeaveLobby: $('#btn-leave-lobby'),
  lobbyTitle: $('#lobby-title'),
  lobbyHype: $('#lobby-hype'),
  roomCodeBox: $('#room-code-box'),
  displayRoomCode: $('#display-room-code'),
  btnShareNative: $('#btn-share-native'),
  btnCopyLink: $('#btn-copy-link'),
  btnShowQr: $('#btn-show-qr'),
  lobbyReactions: $('#lobby-reactions'),
  boardReactions: $('#board-reactions'),
  qrContainer: $('#qr-container'),
  qrImage: $('#qr-image'),
  netStatus: $('#net-status'),
  lobbyCount: $('#lobby-count'),
  localAddControls: $('#local-add-controls'),
  onlineBotControls: $('#online-bot-controls'),
  btnAddHuman: $('#btn-add-human'),
  btnAddBot: $('#btn-add-bot'),
  btnOnlineAddBot: $('#btn-online-add-bot'),
  lobbyPlayers: $('#lobby-players'),
  lobbySettings: $('#lobby-settings'),
  boardSelector: $('#board-selector'),
  turnsSelector: $('#turns-selector'),
  btnStartGame: $('#btn-start-game'),
  lobbyHint: $('#lobby-hint'),

  hudTurnBadge: $('#hud-turn-badge'),
  hudPhaseLabel: $('#hud-phase-label'),
  btnLegend: $('#btn-legend'),
  hudPlayers: $('#hud-players'),
  boardCanvas: $('#board-canvas'),
  boardToast: $('#board-toast'),
  diceOverlay: $('#dice-overlay'),
  diceOverlayNum: $('#dice-overlay-num'),
  turnAvatar: $('#turn-avatar'),
  turnPlayerName: $('#turn-player-name'),
  turnInstruction: $('#turn-instruction'),
  btnUseItem: $('#btn-use-item'),
  btnHostSkip: $('#btn-host-skip'),
  btnRollDice: $('#btn-roll-dice'),
  diceFace: $('#dice-face'),

  mgTagLabel: $('#mg-tag-label'),
  mgTitle: $('#mg-title'),
  mgTimer: $('#mg-timer'),
  mgScore: $('#mg-score'),
  mgIntro: $('#mg-intro'),
  mgIntroIcon: $('#mg-intro-icon'),
  mgIntroTitle: $('#mg-intro-title'),
  mgIntroDesc: $('#mg-intro-desc'),
  mgIntroTurn: $('#mg-intro-turn'),
  btnMgReady: $('#btn-mg-ready'),
  mgArena: $('#mg-arena'),
  mgResults: $('#mg-results'),
  mgResultsTitle: $('#mg-results-title'),
  mgRankingList: $('#mg-ranking-list'),
  btnMgContinue: $('#btn-mg-continue'),

  confettiCanvas: $('#confetti-canvas'),
  bonusStarsBox: $('#bonus-stars-box'),
  finalPodium: $('#final-podium'),
  btnPlayAgain: $('#btn-play-again'),

  modal: $('#game-modal'),
  modalIcon: $('#modal-icon'),
  modalTitle: $('#modal-title'),
  modalBody: $('#modal-body'),
  modalActions: $('#modal-actions')
};

// ============================================================
// APP STATE
// ============================================================
let selectedAvatarIdx = Number(localStorage.getItem('sf_avatar') || 0) % AVATARS.length;
let mode = 'local'; // 'local' | 'online' | 'arcade'
let isHost = true;
let isSpectator = false;
let myPlayerId = 'p-host';
let boardRenderer = null;
let toastTimer = null;
let activeMgHandle = null;
let pendingModalResolver = null;
let confettiStop = null;
let wakeLockSentinel = null;

async function acquireWakeLock() {
  if (!navigator.wakeLock || wakeLockSentinel) return;
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
  } catch {}
}

function releaseWakeLock() {
  if (wakeLockSentinel) {
    try { wakeLockSentinel.release(); } catch {}
    wakeLockSentinel = null;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (screens.lobby.classList.contains('active') || screens.board.classList.contains('active') || screens.minigame.classList.contains('active'))) {
      acquireWakeLock();
    }
  });
}

let state = createInitialState();

let mgSession = {
  mg: null,
  scores: {},
  localQueue: [],
  localCurrentPlayer: null,
  timeoutId: null
};

function createInitialState() {
  return {
    phase: 'lobby',
    boardId: 'island',
    maxTurns: 5,
    round: 1,
    currentPlayerIndex: 0,
    starSpace: 9,
    lastMinigameId: null,
    turnBusy: false,
    activeDiceBonus: null,
    mines: {},
    players: [],
    spectators: []
  };
}

function makePlayer({ id, name, avatar, color, isBot = false, peerId = null }) {
  return {
    id,
    name,
    avatar,
    color,
    isBot,
    peerId,
    space: 0,
    coins: 10,
    stars: 0,
    item: null,
    shield: false,
    totalCoinsEarned: 10,
    minigamesWon: 0,
    totalSteps: 0,
    redHits: 0
  };
}

// ============================================================
// NETWORKING (PeerJS)
// ============================================================
const net = new NetworkManager({
  getRoomInfo: () => ({
    hostName: state.players[0]?.name || 'Boss',
    playersCount: state.players.length,
    maxPlayers: MAX_PLAYERS,
    spectatorsCount: (state.spectators || []).length,
    phase: state.phase,
    round: state.round,
    maxTurns: state.maxTurns
  }),
  onStatus: (msg) => {
    el.netStatus.textContent = msg;
  },
  onPeerJoin: () => {
    el.netStatus.textContent = `🟢 ${net.clients.size + 1} dispositivi connessi`;
  },
  onPeerLeave: (peerId) => {
    if (mode !== 'online') return;
    if (!isHost && peerId === 'host') {
      showHomeStatus('Connessione persa con l\'Host.');
      backToHome();
      return;
    }
    if (isHost) {
      // Remove if spectator
      const specIdx = (state.spectators || []).findIndex((s) => s.peerId === peerId);
      if (specIdx >= 0) {
        const sp = state.spectators[specIdx];
        state.spectators.splice(specIdx, 1);
        showToast(`👋 ${sp.name} ha smesso di guardare.`, true);
        syncAll();
        return;
      }
      const p = state.players.find((pl) => pl.peerId === peerId);
      if (p) {
        if (state.phase === 'lobby') {
          state.players = state.players.filter((pl) => pl.peerId !== peerId);
        } else {
          p.isBot = true;
          p.name = p.name + ' (Bot)';
          showToast(`${p.avatar} ${p.name} ha preso il controllo!`, true);
        }
        syncAll();
      }
    }
  },
  onMessage: (senderId, msg) => {
    if (!msg || !msg.type) return;
    if (isHost) handleHostReceive(senderId, msg);
    else handleClientReceive(msg);
  }
});

function syncAll() {
  renderCurrentScreen();
  if (mode === 'online' && isHost) {
    net.broadcast({ type: 'STATE_SYNC', state });
  }
}

function broadcastEvent(type, payload = {}) {
  if (mode === 'online' && isHost) {
    net.broadcast({ type, ...payload });
  }
}

function handleHostReceive(peerId, msg) {
  switch (msg.type) {
    case '__SYNC_REQ': {
      // Client returned from 4G drop or background: resend fresh state immediately!
      net.sendToPeer(peerId, { type: 'STATE_SYNC', state });
      if (state.phase === 'minigame' && state.lastMinigameId) {
        net.sendToPeer(peerId, { type: 'MG_GO', mgId: state.lastMinigameId });
      }
      break;
    }
    case 'HELLO': {
      const joinName = (msg.name || 'Giocatore').slice(0, 12);
      const joinAvatar = msg.avatar || '🐸';
      const joinColor = msg.color || '#4cd4ff';

      // If match already started or room full -> admit as LIVE SPECTATOR!
      if (state.phase !== 'lobby' || state.players.length >= MAX_PLAYERS) {
        const specId = 'spec-' + peerId.slice(-6);
        if (!state.spectators) state.spectators = [];
        if (!state.spectators.find((s) => s.peerId === peerId)) {
          state.spectators.push({ id: specId, name: joinName, avatar: joinAvatar, color: joinColor, peerId });
        }
        net.sendToPeer(peerId, {
          type: 'WELCOME_SPECTATOR',
          spectatorId: specId,
          state,
          activeMgId: state.phase === 'minigame' ? state.lastMinigameId : null
        });
        showToast(`👀 ${joinAvatar} ${joinName} guarda come Spettatore!`, true);
        syncAll();
        return;
      }

      const id = 'p-' + peerId.slice(-6);
      if (!state.players.find((p) => p.peerId === peerId)) {
        state.players.push(
          makePlayer({
            id,
            name: joinName,
            avatar: joinAvatar,
            color: joinColor,
            isBot: false,
            peerId
          })
        );
      }
      net.sendToPeer(peerId, { type: 'WELCOME', playerId: id, state });
      syncAll();
      break;
    }
    case 'ACTION_ROLL': {
      const active = state.players[state.currentPlayerIndex];
      if (active && active.peerId === peerId && !state.turnBusy) {
        executeRollTurn();
      }
      break;
    }
    case 'ACTION_USE_ITEM': {
      const active = state.players[state.currentPlayerIndex];
      if (active && active.peerId === peerId && !state.turnBusy) {
        executeUseItem(active);
      }
      break;
    }
    case 'MODAL_CHOICE': {
      if (pendingModalResolver) {
        const resolve = pendingModalResolver;
        pendingModalResolver = null;
        closeModal();
        resolve(msg.choice);
      }
      break;
    }
    case 'REACTION': {
      spawnFloatingReaction(msg.emoji, msg.senderName);
      broadcastEvent('REACTION', { emoji: msg.emoji, senderName: msg.senderName });
      break;
    }
    case 'MG_INPUT': {
      if (state.phase === 'minigame' && activeMgHandle && msg.playerId) {
        activeMgHandle.receiveInput(msg.playerId, msg.input || {});
      }
      break;
    }
    case 'MG_SCORE': {
      if (state.phase === 'minigame' && msg.playerId) {
        mgSession.scores[msg.playerId] = Number(msg.score) || 0;
        checkOnlineMinigameComplete();
      }
      break;
    }
  }
}

function handleClientReceive(msg) {
  switch (msg.type) {
    case 'REJECT':
      showHomeStatus(msg.reason || 'Impossibile entrare nella stanza.');
      backToHome();
      break;
    case 'WELCOME':
      if (window._helloRetryTimer) { clearInterval(window._helloRetryTimer); window._helloRetryTimer = null; }
      isSpectator = false;
      myPlayerId = msg.playerId;
      state = msg.state;
      showScreen('lobby');
      renderLobby();
      break;
    case 'WELCOME_SPECTATOR':
      if (window._helloRetryTimer) { clearInterval(window._helloRetryTimer); window._helloRetryTimer = null; }
      isSpectator = true;
      myPlayerId = msg.spectatorId;
      state = msg.state;
      if (state.phase === 'minigame' && msg.activeMgId) {
        startClientOnlineMinigame(msg.activeMgId, true);
      } else if (state.phase === 'board') {
        enterBoardScreen();
        showToast('👀 Sei entrato come Spettatore! Giocherai nella prossima partita!');
      } else if (state.phase === 'podium') {
        showScreen('podium');
        el.btnPlayAgain.classList.add('hidden');
        el.podiumWaitHint.classList.remove('hidden');
      } else {
        showScreen('lobby');
        renderLobby();
      }
      break;
    case 'RETURN_LOBBY':
      if (confettiStop) { confettiStop(); confettiStop = null; }
      if (activeMgHandle) { activeMgHandle.cleanup(); activeMgHandle = null; }
      state = msg.state;
      // Check if we were promoted from spectator to player!
      {
        const myPeer = net.myPeerId;
        const promoted = state.players.find((p) => p.id === myPlayerId || (myPeer && p.peerId === myPeer));
        if (promoted) {
          myPlayerId = promoted.id;
          isSpectator = false;
        } else {
          isSpectator = true;
        }
      }
      showScreen('lobby');
      renderLobby();
      break;
    case 'STATE_SYNC':
      state = msg.state;
      if (state.phase === 'board' && !screens.board.classList.contains('active')) {
        enterBoardScreen();
      }
      renderCurrentScreen();
      break;
    case 'TOAST':
      showToast(msg.text);
      break;
    case 'BOARD_FX':
      if (boardRenderer) boardRenderer.spawnEffect(msg.spaceIndex, msg.text, msg.color);
      break;
    case 'DICE_OVERLAY':
      showDiceOverlay(msg.text, msg.show);
      break;
    case 'SFX':
      if (typeof sfx[msg.name] === 'function') sfx[msg.name]();
      break;
    case 'PROMPT_MODAL':
      if (msg.targetPlayerId === myPlayerId) {
        openModal({
          icon: msg.icon,
          title: msg.title,
          body: msg.body,
          htmlBody: Boolean(msg.htmlBody),
          buttons: msg.buttons.map((b) => ({
            label: b.label,
            variant: b.variant,
            onClick: () => {
              closeModal();
              net.sendToHost({ type: 'MODAL_CHOICE', choice: b.value });
            }
          }))
        });
      }
      break;
    case 'REACTION':
      spawnFloatingReaction(msg.emoji, msg.senderName);
      break;
    case 'START_MG':
      startClientOnlineMinigame(msg.mgId);
      break;
    case 'MG_GO':
      if (!screens.minigame.classList.contains('active') && msg.mgId) {
        startClientOnlineMinigame(msg.mgId);
      }
      if (!el.mgIntro.classList.contains('hidden') && typeof el.btnMgReady.onclick === 'function') {
        el.btnMgReady.onclick();
      }
      break;
    case 'MG_SNAP':
      if (activeMgHandle) activeMgHandle.receiveSnapshot(msg.snap);
      break;
    case 'MG_RESULTS':
      if (activeMgHandle) {
        activeMgHandle.cleanup();
        activeMgHandle = null;
      }
      showMinigameResultsUI(msg.ranking, false);
      break;
    case 'SHOW_PODIUM':
      showPodiumScreen(msg.bonuses, msg.ranking);
      break;
  }
}

// ============================================================
// NAVIGATION & UI HELPERS
// ============================================================
function showScreen(name) {
  Object.entries(screens).forEach(([k, node]) => {
    node.classList.toggle('active', k === name);
  });
  if (name === 'board' && boardRenderer) {
    boardRenderer.resize();
    boardRenderer.start();
  } else if (boardRenderer) {
    boardRenderer.stop();
  }
  // Keep phone screen awake during Lobby, Board, and Minigames!
  if (name === 'lobby' || name === 'board' || name === 'minigame') {
    acquireWakeLock();
  } else if (name === 'home') {
    releaseWakeLock();
  }
  // Switch upbeat Mario Party background music per screen!
  if (name === 'home' || name === 'public' || name === 'arcade' || name === 'lobby') {
    sfx.setMusic?.('lobby');
  } else if (name === 'board') {
    sfx.setMusic?.(isFeverRound() ? 'board_fever' : 'board');
  } else if (name === 'minigame') {
    sfx.setMusic?.('minigame');
  } else if (name === 'podium') {
    sfx.setMusic?.('podium');
  }
}

function renderCurrentScreen() {
  if (state.phase === 'lobby') renderLobby();
  else if (state.phase === 'board') renderBoardUI();
}

function showHomeStatus(msg) {
  el.homeStatus.textContent = msg;
}

function showToast(text, broadcast = false) {
  el.boardToast.textContent = text;
  el.boardToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.boardToast.classList.add('hidden');
  }, 2600);
  if (broadcast) broadcastEvent('TOAST', { text });
}

function triggerBoardFX(spaceIndex, text, color = '#ffce32') {
  if (boardRenderer) boardRenderer.spawnEffect(spaceIndex, text, color);
  broadcastEvent('BOARD_FX', { spaceIndex, text, color });
}

function showDiceOverlay(text, show, broadcast = false) {
  el.diceOverlay.classList.toggle('hidden', !show);
  if (show) el.diceOverlayNum.textContent = text;
  if (broadcast) broadcastEvent('DICE_OVERLAY', { text, show });
}

function playSfx(name, broadcast = false) {
  if (typeof sfx[name] === 'function') sfx[name]();
  if (broadcast) broadcastEvent('SFX', { name });
}

function spawnFloatingReaction(emoji, senderName = '') {
  const node = document.createElement('div');
  node.className = 'floating-rx';
  node.innerHTML = `<span>${emoji}</span>${senderName ? `<small>${senderName}</small>` : ''}`;
  const x = 18 + Math.random() * 64;
  node.style.left = `${x}%`;
  node.style.bottom = '96px';
  document.body.appendChild(node);
  sfx.click();
  requestAnimationFrame(() => {
    node.style.transform = `translateY(-220px) rotate(${(Math.random() - 0.5) * 28}deg) scale(1.2)`;
    node.style.opacity = '0';
  });
  setTimeout(() => node.remove(), 1300);
}

function sendReaction(emoji) {
  const me = state.players.find((p) => p.id === myPlayerId);
  const senderName = me ? me.name : getProfile().name;
  spawnFloatingReaction(emoji, senderName);
  if (mode === 'online') {
    if (isHost) broadcastEvent('REACTION', { emoji, senderName });
    else net.sendToHost({ type: 'REACTION', emoji, senderName });
  }
}

function openModal({ icon, title, body, htmlBody = false, buttons }) {
  el.modalIcon.textContent = icon || '⭐';
  el.modalTitle.textContent = title;
  if (htmlBody) el.modalBody.innerHTML = body;
  else el.modalBody.textContent = body;

  el.modalActions.innerHTML = '';
  buttons.forEach((b) => {
    const btn = document.createElement('button');
    btn.className = `btn btn-lg ${b.variant || 'btn-primary'}`;
    btn.textContent = b.label;
    btn.addEventListener('click', () => {
      sfx.click();
      b.onClick();
    });
    el.modalActions.appendChild(btn);
  });
  el.modal.classList.remove('hidden');
}

function closeModal() {
  el.modal.classList.add('hidden');
}

function askPlayerChoice(player, { icon, title, body, htmlBody = false, buttons }) {
  return new Promise((resolve) => {
    if (mode === 'local' || player.id === myPlayerId) {
      openModal({
        icon,
        title,
        body,
        htmlBody,
        buttons: buttons.map((b) => ({
          label: b.label,
          variant: b.variant,
          onClick: () => {
            closeModal();
            resolve(b.value);
          }
        }))
      });
    } else if (mode === 'online' && isHost && player.peerId) {
      pendingModalResolver = resolve;
      net.sendToPeer(player.peerId, {
        type: 'PROMPT_MODAL',
        targetPlayerId: player.id,
        icon,
        title,
        body,
        htmlBody,
        buttons
      });
    } else {
      resolve(buttons[0].value);
    }
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ============================================================
// HOME, ARCADE & LOBBY
// ============================================================
function initHome() {
  // Prevent pinch-to-zoom & double-tap zoom on ALL devices (iOS, Android, iPad, desktop trackpad)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => {
    document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  });
  document.addEventListener('dblclick', (e) => {
    if (e.target && e.target.tagName !== 'INPUT') e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  let lastTouchEndTs = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    const isInteractive = e.target && e.target.closest('button, input, a, .arcade-card, .avatar-btn, .seg-btn');
    if (now - lastTouchEndTs < 320 && !isInteractive) {
      e.preventDefault();
    }
    lastTouchEndTs = now;
  }, { passive: false });
  document.addEventListener('wheel', (e) => {
    if (e.ctrlKey) e.preventDefault();
  }, { passive: false });

  el.inputName.value = localStorage.getItem('sf_name') || '';

  el.avatarGrid.innerHTML = '';
  AVATARS.forEach((av, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'avatar-btn' + (i === selectedAvatarIdx ? ' selected' : '');
    btn.textContent = av.emoji;
    btn.title = av.name;
    btn.addEventListener('click', () => {
      sfx.click();
      selectedAvatarIdx = i;
      localStorage.setItem('sf_avatar', String(i));
      el.avatarGrid.querySelectorAll('.avatar-btn').forEach((b, idx) => {
        b.classList.toggle('selected', idx === i);
      });
    });
    el.avatarGrid.appendChild(btn);
  });

  sfx.setMusic?.('lobby');

  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  if (urlRoom) {
    el.inputRoomCode.value = urlRoom.toUpperCase().slice(0, 6);
    showHomeStatus(`Stanza ${urlRoom.toUpperCase()} pronta! Inserisci il tuo nome e premi "Entra".`);
  }
}

function getProfile() {
  const name = (el.inputName.value.trim() || 'Giocatore').slice(0, 12);
  localStorage.setItem('sf_name', name);
  const av = AVATARS[selectedAvatarIdx] || AVATARS[0];
  return { name, avatar: av.emoji, color: av.color };
}

function getUnusedAvatar() {
  const used = new Set(state.players.map((p) => p.avatar));
  return AVATARS.find((a) => !used.has(a.emoji)) || AVATARS[state.players.length % AVATARS.length];
}

function renderArcade() {
  el.arcadeGrid.innerHTML = '';
  MINIGAMES.forEach((mg) => {
    const best = Number(localStorage.getItem(`sf_best_${mg.id}`) || 0);
    const card = document.createElement('button');
    card.className = 'arcade-card';
    card.innerHTML = `
      <span class="arcade-card-icon">${mg.icon}</span>
      <span class="arcade-card-title">${mg.title}</span>
      <span class="arcade-card-best">🏆 Record: ${best} pt</span>
    `;
    card.addEventListener('click', () => {
      sfx.click();
      startArcadeMinigame(mg);
    });
    el.arcadeGrid.appendChild(card);
  });
}

function startArcadeMinigame(mg) {
  mode = 'arcade';
  const profile = getProfile();
  el.mgTagLabel.textContent = '🕹️ SALA MINIGIOCHI';
  showScreen('minigame');
  el.mgTitle.textContent = mg.title;
  el.mgTimer.textContent = String(mg.duration);
  el.mgScore.textContent = '0';
  el.mgArena.innerHTML = '';
  el.mgResults.classList.add('hidden');
  el.mgIntro.classList.remove('hidden');

  el.mgIntroIcon.textContent = mg.icon;
  el.mgIntroTitle.textContent = mg.title;
  el.mgIntroDesc.textContent = mg.desc;
  el.mgIntroTurn.classList.add('hidden');

  el.btnMgReady.onclick = () => {
    sfx.click();
    el.mgIntro.classList.add('hidden');
    if (activeMgHandle) activeMgHandle.cleanup();

    const soloPlayer = { id: 'arcade-me', name: profile.name, color: profile.color, isBot: false };
    activeMgHandle = runPvPMinigame(mg.id, el.mgArena, {
      players: [soloPlayer],
      myPlayerId: soloPlayer.id,
      isAuthority: true,
      addArcadeRivals: true,
      onTimer: (t) => (el.mgTimer.textContent = String(t)),
      onScore: (s) => (el.mgScore.textContent = String(s)),
      onFinish: (finalScore) => {
        activeMgHandle = null;
        const key = `sf_best_${mg.id}`;
        const prevBest = Number(localStorage.getItem(key) || 0);
        const isNewRecord = finalScore > prevBest;
        if (isNewRecord) localStorage.setItem(key, String(finalScore));
        sfx.fanfare();

        el.mgResultsTitle.textContent = isNewRecord ? '🎉 NUOVO RECORD!' : '🏁 Fine Scontro 3D';
        el.mgRankingList.innerHTML = `
          <div class="rank-row">
            <span class="rank-pos">${profile.avatar}</span>
            <span class="rank-name">${profile.name}</span>
            <span class="rank-reward">${finalScore} pt</span>
          </div>
          <div class="rank-row">
            <span class="rank-pos">🏆</span>
            <span class="rank-name">Record personale</span>
            <span class="rank-reward">${Math.max(prevBest, finalScore)} pt</span>
          </div>
        `;
        el.mgResults.classList.remove('hidden');
        el.btnMgContinue.classList.remove('hidden');
        el.btnMgContinue.textContent = 'Torna alla Sala Giochi 3D';
        el.btnMgContinue.onclick = () => {
          sfx.click();
          renderArcade();
          showScreen('arcade');
        };
      }
    });

    if (isSpectator) {
      el.mgArena.querySelectorAll('.touch-joy-zone, .touch-action-btn').forEach((n) => n.classList.add('hidden'));
      const pill = document.createElement('div');
      pill.className = 'mg-spectator-pill';
      pill.textContent = '👀 MODALITÀ SPETTATORE — Giocherai nella prossima partita!';
      el.mgArena.appendChild(pill);
    }
  };
}

function renderLobby() {
  el.lobbyCount.textContent = String(state.players.length);
  el.lobbyPlayers.innerHTML = '';

  const HYPE_LINES = [
    '🚨 AVVISO: chi arriva ultimo paga lo spumante a tutti! 🍾',
    '🧨 Zero pietà, solo stelle rubate e amicizie finite!',
    '🥂 Scalda il pollice: a fine giro scattano i minigiochi!',
    '🔥 Chi vince diventa ufficialmente RE DEL CAPODANNO!'
  ];
  if (el.lobbyHype) {
    el.lobbyHype.textContent = HYPE_LINES[state.players.length % HYPE_LINES.length];
  }

  state.players.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'player-row';
    row.style.borderLeftColor = p.color;
    const tag = p.isBot ? '🤖 Bot Ubriaco' : idx === 0 && mode === 'online' ? '👑 Boss Stanza' : '🥳 Festaiolo';
    row.innerHTML = `
      <span class="p-avatar">${p.avatar}</span>
      <span class="p-name">${p.name}</span>
      <span class="p-tag">${tag}</span>
    `;
    if (isHost && idx > 0) {
      const rm = document.createElement('button');
      rm.className = 'p-remove';
      rm.textContent = '✕';
      rm.title = 'Rimuovi dalla baracca';
      rm.addEventListener('click', () => {
        sfx.click();
        if (mode === 'online' && p.peerId) net.kickPeer(p.peerId);
        state.players.splice(idx, 1);
        syncAll();
      });
      row.appendChild(rm);
    }
    el.lobbyPlayers.appendChild(row);
  });

  el.roomCodeBox.classList.toggle('hidden', mode !== 'online');
  el.localAddControls.classList.toggle('hidden', mode !== 'local');
  el.onlineBotControls.classList.toggle('hidden', !(mode === 'online' && isHost));
  el.lobbySettings.classList.toggle('hidden', !isHost);
  el.btnStartGame.classList.toggle('hidden', !isHost);

  if (mode === 'online' && !isHost) {
    el.lobbyHint.textContent = 'In attesa che l\'Host avvii la partita...';
  } else if (state.players.length < 2) {
    el.lobbyHint.textContent = 'Aggiungi almeno 1 amico o 1 Bot per iniziare!';
  } else {
    el.lobbyHint.textContent = '';
  }

  el.btnStartGame.disabled = state.players.length < 2;

  el.boardSelector.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.board === state.boardId);
  });
  el.turnsSelector.querySelectorAll('.seg-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.turns) === state.maxTurns);
  });
}

function backToHome() {
  net.disconnect();
  if (activeMgHandle) {
    activeMgHandle.cleanup();
    activeMgHandle = null;
  }
  if (confettiStop) {
    confettiStop();
    confettiStop = null;
  }
  closeModal();
  isSpectator = false;
  state = createInitialState();
  showScreen('home');
}

// ============================================================
// BOARD GAMEPLAY
// ============================================================
function isFeverRound() {
  return state.round >= Math.max(2, state.maxTurns - 1);
}

function getStarCost() {
  return isFeverRound() ? 15 : STAR_COST;
}

function enterBoardScreen() {
  showScreen('board');
  if (!boardRenderer) {
    boardRenderer = new BoardRenderer(el.boardCanvas, {
      onSpaceClick: (sp, hasStar) => {
        sfx.click();
        const st = SPACE_STYLE[sp.type] || SPACE_STYLE.blue;
        const msg = hasStar
          ? `⭐ QUI C'È LA STELLA! Passaci sopra con ${getStarCost()} 🪙!`
          : `${st.icon} ${st.title}`;
        showToast(msg);
      }
    });
  }
  boardRenderer.setState(state);
  boardRenderer.resize();
  boardRenderer.start();
  renderBoardUI();
}

function renderBoardUI() {
  if (boardRenderer) boardRenderer.setState(state);

  const fever = isFeverRound();
  el.hudTurnBadge.textContent = fever
    ? `🔥 Turno ${state.round}/${state.maxTurns} FEVER`
    : `Turno ${state.round}/${state.maxTurns}`;
  el.hudPhaseLabel.textContent = fever
    ? `⭐ Stella SCONTATA: ${getStarCost()} 🪙!`
    : `⭐ Stella: ${getStarCost()} 🪙`;

  el.hudPlayers.innerHTML = '';
  let activeCard = null;
  state.players.forEach((p, idx) => {
    const card = document.createElement('div');
    const isActive = idx === state.currentPlayerIndex;
    card.className = 'hud-p' + (isActive ? ' active-turn' : '');
    const shieldIcon = p.shield ? '🛡️' : '';
    card.innerHTML = `
      <div class="hud-p-top"><span>${p.avatar}${shieldIcon}</span><span>${p.name}</span></div>
      <div class="hud-p-stats"><span>⭐${p.stars}</span><span>🪙${p.coins}</span></div>
    `;
    el.hudPlayers.appendChild(card);
    if (isActive) activeCard = card;
  });
  if (activeCard) {
    activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  const active = state.players[state.currentPlayerIndex];
  if (!active) return;

  el.turnAvatar.textContent = active.avatar;
  el.turnPlayerName.textContent = `Tocca a ${active.name}`;

  const canAct =
    !isSpectator &&
    !state.turnBusy &&
    !active.isBot &&
    (mode === 'local' || active.id === myPlayerId);

  el.boardSpectatorBanner.classList.toggle('hidden', !isSpectator);
  el.btnRollDice.classList.toggle('hidden', isSpectator);

  if (isSpectator) {
    el.turnInstruction.textContent = `👀 Spettatore — tifa con le emoji qui sotto!`;
  } else if (active.isBot) {
    el.turnInstruction.textContent = 'Il Bot sta calcolando la malefatta...';
  } else if (canAct) {
    el.turnInstruction.textContent = state.activeDiceBonus
      ? '🔥 Oggetto carico! Spara il dado!'
      : '🍾 Tocca a te! Spara il dado o usa un oggetto!';
  } else {
    el.turnInstruction.textContent = `⏳ Aspetta che ${active.name} combini guai...`;
  }

  el.btnRollDice.disabled = !canAct;
  // Let Host force-roll if a remote human is AFK!
  const showHostSkip =
    mode === 'online' && isHost && !state.turnBusy && !active.isBot && active.id !== myPlayerId;
  el.btnHostSkip.classList.toggle('hidden', !showHostSkip);

  if (canAct && active.item && !state.activeDiceBonus) {
    const it = ITEMS.find((x) => x.id === active.item);
    el.btnUseItem.textContent = `${it ? it.icon : '🎒'} ${it ? it.name : 'Oggetto'}`;
    el.btnUseItem.classList.remove('hidden');
  } else {
    el.btnUseItem.classList.add('hidden');
  }
}

async function startTurn() {
  if (!isHost) return;
  state.turnBusy = false;
  state.activeDiceBonus = null;
  syncAll();

  const active = state.players[state.currentPlayerIndex];
  if (!active) return;

  if (active.isBot) {
    await sleep(700);
    if (state.phase !== 'board') return;
    if (active.item) {
      await executeUseItem(active);
      await sleep(600);
    }
    executeRollTurn();
  }
}

async function executeUseItem(player) {
  if (!isHost || !player.item) return;
  const board = getBoard(state.boardId);
  const itemId = player.item;
  player.item = null;

  if (itemId === 'ghost_boo') {
    const rivals = state.players.filter((p) => p.id !== player.id);
    if (rivals.length === 0) return;
    rivals.sort((a, b) => b.stars - a.stars || b.coins - a.coins);
    let target = rivals[0];

    if (!player.isBot && rivals.length > 1) {
      const pickedId = await askPlayerChoice(player, {
        icon: '👻',
        title: 'FANTASMA LADRO! Scegli la vittima!',
        body: 'Scegli a chi mandare il Fantasma per rubare monete o una Stella!',
        buttons: rivals.slice(0, 4).map((r) => ({
          label: `${r.avatar} ${r.name} (⭐${r.stars} • 🪙${r.coins})`,
          value: r.id,
          variant: 'btn-secondary'
        }))
      });
      target = rivals.find((r) => r.id === pickedId) || rivals[0];
    }

    let stealStar = target.stars > 0 && player.coins >= 20;
    if (!player.isBot && stealStar) {
      const modeChoice = await askPlayerChoice(player, {
        icon: '👻',
        title: `Cosa rubi a ${target.name}?`,
        body: `Hai ${player.coins} 🪙. Il Fantasma può soffiare 1 STELLA (costa 20 🪙) o fino a 8 🪙 gratis!`,
        buttons: [
          { label: '⭐ RUBA 1 STELLA! (-20 🪙)', value: 'star', variant: 'btn-primary' },
          { label: '🪙 Ruba 8 monete (gratis)', value: 'coins', variant: 'btn-secondary' }
        ]
      });
      stealStar = modeChoice === 'star';
    }

    if (target.shield) {
      target.shield = false;
      playSfx('bad', true);
      triggerBoardFX(target.space, '🛡️ FANTASMA PARATO!', '#4cd4ff');
      showToast(`🛡️ Lo Scudo di ${target.name} scaccia il Fantasma Ladro!`, true);
    } else if (stealStar && target.stars > 0 && player.coins >= 20) {
      player.coins -= 20;
      target.stars -= 1;
      player.stars += 1;
      playSfx('horn', true);
      triggerBoardFX(player.space, '👻⭐ STELLA RUBATA!', '#ff006e');
      showToast(`👻 CLAMOROSO! ${player.name} RUBA 1 STELLA a ${target.name}! 😱`, true);
    } else {
      const stolen = Math.min(8, target.coins);
      target.coins -= stolen;
      player.coins += stolen;
      player.totalCoinsEarned += stolen;
      playSfx('coin', true);
      triggerBoardFX(player.space, `👻 +${stolen} 🪙!`, '#c77dff');
      showToast(`👻 ${player.name} manda il Fantasma e ruba ${stolen} 🪙 a ${target.name}!`, true);
    }
    syncAll();
    return;
  }

  if (itemId === 'mine') {
    if (!state.mines) state.mines = {};
    state.mines[player.space] = { ownerId: player.id, ownerName: player.name };
    playSfx('boom', true);
    triggerBoardFX(player.space, '💣 MINA PIAZZATA!', '#ff006e');
    showToast(`💣 ${player.name} piazza una MINA sulla casella! Chi ci passa paga 6 🪙!`, true);
    syncAll();
    return;
  }

  if (itemId === 'magnet') {
    const rivals = state.players.filter((p) => p.id !== player.id && p.coins > 0);
    rivals.sort((a, b) => b.coins - a.coins);
    if (rivals.length > 0) {
      const target = rivals[0];
      if (target.shield) {
        target.shield = false;
        playSfx('bad', true);
        triggerBoardFX(target.space, '🛡️ BLOCCATO!', '#4cd4ff');
        showToast(`🛡️ Lo Scudo di ${target.name} blocca la Calamita!`, true);
      } else {
        const stolen = Math.min(5, target.coins);
        target.coins -= stolen;
        player.coins += stolen;
        player.totalCoinsEarned += stolen;
        playSfx('coin', true);
        triggerBoardFX(player.space, `+${stolen} 🪙`, '#ffce32');
        showToast(`🧲 ${player.name} ruba ${stolen} 🪙 a ${target.name}!`, true);
      }
    } else {
      showToast(`🧲 Nessuna moneta da rubare!`, true);
    }
  } else if (itemId === 'shield') {
    player.shield = true;
    playSfx('star', true);
    triggerBoardFX(player.space, '🛡️ SCUDO!', '#4cd4ff');
    showToast(`🛡️ ${player.name} attiva lo Scudo Party!`, true);
  } else if (itemId === 'warp') {
    const len = board.mainLoopLength || board.spaces.length;
    player.space = (state.starSpace - 2 + len) % len;
    playSfx('star', true);
    triggerBoardFX(player.space, '🔮 WARP!', '#c77dff');
    showToast(`🔮 ${player.name} si teletrasporta vicino alla Stella!`, true);
  } else {
    state.activeDiceBonus = itemId;
    const it = ITEMS.find((x) => x.id === itemId);
    playSfx('star', true);
    triggerBoardFX(player.space, it.icon, '#ffce32');
    showToast(`${it.icon} ${player.name} attiva ${it.name}!`, true);
  }
  syncAll();
}

async function executeRollTurn() {
  if (!isHost || state.turnBusy) return;
  state.turnBusy = true;
  syncAll();

  const board = getBoard(state.boardId);
  const player = state.players[state.currentPlayerIndex];
  el.diceFace.classList.add('rolling');
  sfx.vibrate(20);

  const faces = ['1', '2', '3', '4', '5', '6'];
  for (let i = 0; i < 8; i++) {
    const f = faces[Math.floor(Math.random() * 6)];
    el.diceFace.textContent = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][Number(f) - 1];
    showDiceOverlay(f, true, true);
    playSfx('diceTick', true);
    await sleep(75);
  }
  el.diceFace.classList.remove('rolling');

  let steps = 1 + Math.floor(Math.random() * 6);
  let rollText = `${player.avatar} ${player.name} ha tirato ${steps}!`;

  if (state.activeDiceBonus === 'double_dice') {
    const d2 = 1 + Math.floor(Math.random() * 6);
    steps += d2;
    rollText = `🎲🎲 ${player.name} tira DOPPIO: ${steps} passi!`;
  } else if (state.activeDiceBonus === 'triple_dice') {
    const d2 = 1 + Math.floor(Math.random() * 6);
    const d3 = 1 + Math.floor(Math.random() * 6);
    steps += d2 + d3;
    rollText = `🎲🎲🎲 ${player.name} tira TRIPLO: ${steps} PASSI! 🚀`;
  } else if (state.activeDiceBonus === 'turbo') {
    steps += 3;
    rollText = `🍄 ${player.name} vola con Turbo: ${steps} passi!`;
  }
  state.activeDiceBonus = null;
  player.totalSteps = (player.totalSteps || 0) + steps;

  el.diceFace.textContent = String(steps);
  showDiceOverlay(String(steps), true, true);
  showToast(rollText, true);
  await sleep(600);
  showDiceOverlay('', false, true);

  // Move step-by-step (with strategic Mario Party junctions!)
  for (let s = 0; s < steps; s++) {
    const curSp = board.spaces[player.space];
    let nextIdx;
    if (curSp && Array.isArray(curSp.branches) && curSp.branches.length > 1) {
      const rem = steps - s;
      if (!player.isBot) {
        const picked = await askPlayerChoice(player, {
          icon: '🧭',
          title: 'BIVIO! Scegli la strada!',
          body: `Ti restano ${rem} ${rem === 1 ? 'passo' : 'passi'}. Vuoi il giro sicuro o la scorciatoia rischiosa?`,
          buttons: curSp.branches.map((b, bi) => ({
            label: b.label,
            value: String(b.to),
            variant: bi === 0 ? 'btn-secondary' : 'btn-accent'
          }))
        });
        nextIdx = Number(picked);
        if (!Number.isFinite(nextIdx) || !board.spaces[nextIdx]) nextIdx = curSp.branches[0].to;
      } else {
        // Bot takes shortcut if Star is in the second half of the board!
        const takeShortcut = state.starSpace >= 13 && Math.random() < 0.72;
        nextIdx = takeShortcut ? curSp.branches[1].to : curSp.branches[0].to;
        showToast(`🧭 ${player.name} sceglie ${takeShortcut ? 'la SCORCIATOIA ⚡!' : 'il giro sicuro!'}`, true);
      }
    } else {
      nextIdx = getNextSpaceIndices(board, player.space)[0];
    }

    player.space = nextIdx;
    playSfx('step', true);
    syncAll();
    await sleep(260);

    // Check Mine trap on this space!
    const trap = state.mines && state.mines[player.space];
    if (trap && trap.ownerId !== player.id) {
      delete state.mines[player.space];
      const owner = state.players.find((p) => p.id === trap.ownerId);
      if (player.shield) {
        player.shield = false;
        playSfx('star', true);
        triggerBoardFX(player.space, '🛡️ MINA DISINNESCATA!', '#4cd4ff');
        showToast(`🛡️ Lo Scudo di ${player.name} disinnesca la mina di ${trap.ownerName}!`, true);
      } else {
        const penalty = Math.min(6, player.coins);
        player.coins -= penalty;
        if (owner) {
          owner.coins += penalty;
          owner.totalCoinsEarned += penalty;
        }
        playSfx('boom', true);
        triggerBoardFX(player.space, `💣 BOOM -${penalty} 🪙!`, '#ff006e');
        showToast(`💣 BOOM! ${player.name} salta sulla mina di ${trap.ownerName} (-${penalty} 🪙)!`, true);
      }
      syncAll();
      await sleep(750);
    }

    if (player.space === state.starSpace) {
      await handleStarEncounter(player, board);
    }
  }

  // Rival Bump: landing on the same space as a rival steals coins!
  const sameSpaceRivals = state.players.filter((p) => p.id !== player.id && p.space === player.space && p.coins > 0);
  if (sameSpaceRivals.length > 0) {
    const victim = sameSpaceRivals[0];
    if (victim.shield) {
      victim.shield = false;
      playSfx('bad', true);
      triggerBoardFX(victim.space, '🛡️ PARATA!', '#4cd4ff');
      showToast(`🛡️ ${victim.name} para la spallata di ${player.name}!`, true);
    } else {
      const bumpAmt = Math.min(isFeverRound() ? 5 : 3, victim.coins);
      victim.coins -= bumpAmt;
      player.coins += bumpAmt;
      player.totalCoinsEarned += bumpAmt;
      playSfx('boom', true);
      triggerBoardFX(player.space, `💥 +${bumpAmt} 🪙!`, '#ff006e');
      showToast(`💥 SPALLATA! ${player.name} tampona ${victim.name} e gli ruba ${bumpAmt} 🪙!`, true);
    }
    syncAll();
    await sleep(650);
  }

  await resolveSpaceEffect(player, board.spaces[player.space], board);

  await sleep(650);
  await advanceToNextPlayerOrMinigame();
}

async function handleStarEncounter(player, board) {
  const cost = getStarCost();
  if (player.coins < cost) {
    showToast(`⭐ ${player.name} passa dalla Stella ma servono ${cost} 🪙!`, true);
    await sleep(800);
    return;
  }

  let buy = true;
  if (!player.isBot) {
    const choice = await askPlayerChoice(player, {
      icon: '⭐',
      title: isFeverRound() ? '🔥 STELLA IN SCONTO FEVER!' : 'Hai trovato la Stella!',
      body: `Vuoi comprare 1 Stella per ${cost} monete? (Hai ${player.coins} 🪙)`,
      buttons: [
        { label: `⭐ Compra Stella (-${cost} 🪙)`, value: 'buy', variant: 'btn-primary' },
        { label: 'No, risparmio', value: 'skip', variant: 'btn-outline' }
      ]
    });
    buy = choice === 'buy';
  }

  if (buy) {
    player.coins -= cost;
    player.stars += 1;
    triggerBoardFX(player.space, '⭐ +1 STELLA!', '#ffce32');
    const choices = board.starCandidates.filter((idx) => idx !== state.starSpace);
    state.starSpace = choices[Math.floor(Math.random() * choices.length)];
    playSfx('star', true);
    sfx.vibrate([40, 30, 80]);
    showToast(`🌟 ${player.name} conquista una STELLA!`, true);
    syncAll();
    await sleep(1000);
  }
}

async function resolveSpaceEffect(player, space, board) {
  const fever = isFeverRound();
  switch (space.type) {
    case 'blue':
    case 'start': {
      const gain = (space.type === 'start' ? 5 : 3) + (fever ? 3 : 0);
      player.coins += gain;
      player.totalCoinsEarned += gain;
      playSfx('coin', true);
      triggerBoardFX(player.space, `+${gain} 🪙`, '#4cd4ff');
      showToast(`${fever ? '🔥' : '🪙'} ${player.name} guadagna +${gain} monete!`, true);
      syncAll();

      // Classic Mario Party Hidden Block (~12% chance on Blue spaces!)
      if (space.type === 'blue' && Math.random() < 0.12) {
        await sleep(700);
        const hb = Math.random();
        if (hb < 0.22) {
          player.stars += 1;
          playSfx('fanfare', true);
          triggerBoardFX(player.space, '📦⭐ STELLA SEGRETA!', '#ffd60a');
          showToast(`📦 INCREDIBILE! ${player.name} trova un BLOCCO SEGRETO con +1 STELLA GRATIS ⭐!`, true);
        } else if (hb < 0.6 && !player.item) {
          const gift = ITEMS[Math.floor(Math.random() * ITEMS.length)];
          player.item = gift.id;
          playSfx('star', true);
          triggerBoardFX(player.space, `📦 ${gift.icon}!`, '#c77dff');
          showToast(`📦 BLOCCO SEGRETO! ${player.name} trova ${gift.icon} ${gift.name} gratis!`, true);
        } else {
          player.coins += 10;
          player.totalCoinsEarned += 10;
          playSfx('star', true);
          triggerBoardFX(player.space, '📦 +10 🪙!', '#ffd60a');
          showToast(`📦 BLOCCO SEGRETO! ${player.name} trova +10 🪙 nascoste!`, true);
        }
        syncAll();
      }
      break;
    }
    case 'red': {
      player.redHits = (player.redHits || 0) + 1;
      if (player.shield) {
        player.shield = false;
        playSfx('star', true);
        triggerBoardFX(player.space, '🛡️ SALVO!', '#4cd4ff');
        showToast(`🛡️ Lo Scudo protegge ${player.name} dalla Casella Rossa!`, true);
      } else {
        const lost = Math.min(fever ? 6 : 3, player.coins);
        player.coins -= lost;
        playSfx('bad', true);
        triggerBoardFX(player.space, `-${lost} 🪙`, '#ff5468');
        showToast(`💥 Casella Rossa${fever ? ' FEVER' : ''}! ${player.name} perde ${lost} monete!`, true);
      }
      syncAll();
      break;
    }
    case 'duel': {
      // Classic Mario Party DICE DUEL! Pick rival, both roll a die, winner takes 8 coins (10 in Fever)!
      const rivals = state.players.filter((p) => p.id !== player.id && p.coins > 0);
      const stake = fever ? 10 : 8;
      if (rivals.length > 0) {
        rivals.sort((a, b) => b.stars - a.stars || b.coins - a.coins);
        let target = rivals[0];
        if (!player.isBot && rivals.length > 1) {
          const topRivals = rivals.slice(0, 4);
          const pickedId = await askPlayerChoice(player, {
            icon: '⚔️',
            title: 'DUELLO A DADI! Scegli chi sfidare!',
            body: `Sfida a colpo di dado per ${stake} 🪙! Chi fa il numero più alto vince!`,
            buttons: topRivals.map((r) => ({
              label: `${r.avatar} ${r.name} (⭐${r.stars} • 🪙${r.coins})`,
              value: r.id,
              variant: 'btn-secondary'
            }))
          });
          target = rivals.find((r) => r.id === pickedId) || rivals[0];
        }
        if (target.shield) {
          target.shield = false;
          playSfx('bad', true);
          triggerBoardFX(target.space, '🛡️ SFIDA PARATA!', '#4cd4ff');
          showToast(`🛡️ ${target.name} rifiuta il duello con lo Scudo!`, true);
        } else {
          let r1 = 1 + Math.floor(Math.random() * 6);
          let r2 = 1 + Math.floor(Math.random() * 6);
          if (r1 === r2) r1 = (r1 % 6) + 1; // clean tiebreaker
          playSfx('diceTick', true);
          showToast(`⚔️ DUELLO! ${player.name} tira 🎲${r1} vs ${target.name} 🎲${r2}!`, true);
          await sleep(1100);
          if (r1 > r2) {
            const won = Math.min(stake, target.coins);
            target.coins -= won;
            player.coins += won;
            player.totalCoinsEarned += won;
            playSfx('fanfare', true);
            triggerBoardFX(player.space, `⚔️ +${won} 🪙!`, '#ff8a2b');
            showToast(`🏆 ${player.name} VINCE il duello (${r1} vs ${r2}) e prende ${won} 🪙 a ${target.name}!`, true);
          } else {
            const lost = Math.min(Math.floor(stake / 2), player.coins);
            player.coins -= lost;
            target.coins += lost;
            target.totalCoinsEarned += lost;
            playSfx('bad', true);
            triggerBoardFX(target.space, `⚔️ +${lost} 🪙!`, '#38e58d');
            showToast(`💥 ${target.name} RIBALTA il duello (${r2} vs ${r1}) e vince ${lost} 🪙!`, true);
          }
        }
      } else {
        player.coins += 4;
        player.totalCoinsEarned += 4;
        playSfx('coin', true);
        triggerBoardFX(player.space, '+4 🪙', '#ffce32');
        showToast(`⚔️ Nessun rivale con monete: +4 🪙 bonus!`, true);
      }
      syncAll();
      break;
    }
    case 'event': {
      const roll = Math.floor(Math.random() * 6);
      if (roll === 0) {
        player.coins += 7;
        player.totalCoinsEarned += 7;
        playSfx('star', true);
        triggerBoardFX(player.space, '+7 🪙!', '#38e58d');
        showToast(`🎁 Forziere segreto! ${player.name} trova +7 🪙!`, true);
      } else if (roll === 1) {
        state.players.forEach((p) => {
          p.coins += 3;
          p.totalCoinsEarned += 3;
        });
        playSfx('coin', true);
        triggerBoardFX(player.space, '🎉 +3 TUTTI!', '#ffce32');
        showToast(`🎉 Brindisi per tutti! Ogni giocatore riceve +3 🪙!`, true);
      } else if (roll === 2) {
        const sorted = [...state.players].sort((a, b) => a.stars - b.stars || a.coins - b.coins);
        const last = sorted[0];
        last.coins += 7;
        last.totalCoinsEarned += 7;
        playSfx('coin', true);
        triggerBoardFX(last.space, '+7 🪙 💖', '#ff5d8f');
        showToast(`💖 Regalo della fortuna! ${last.name} riceve +7 🪙!`, true);
      } else if (roll === 3) {
        for (let k = 0; k < 3; k++) {
          player.space = getNextSpaceIndices(board, player.space)[0];
        }
        playSfx('step', true);
        triggerBoardFX(player.space, '🌪️ +3!', '#4cd4ff');
        showToast(`🌪️ Vento Turbo! ${player.name} avanza di +3 caselle!`, true);
      } else if (roll === 4) {
        // Swap position with a random other player!
        const others = state.players.filter((p) => p.id !== player.id);
        if (others.length > 0) {
          const target = others[Math.floor(Math.random() * others.length)];
          const tmp = player.space;
          player.space = target.space;
          target.space = tmp;
          playSfx('horn', true);
          triggerBoardFX(player.space, '🔄 SCAMBIO!', '#c77dff');
          triggerBoardFX(target.space, '🔄 SCAMBIO!', '#c77dff');
          showToast(`🔄 CAOS! ${player.name} e ${target.name} si scambiano di posto!`, true);
        }
      } else {
        // Free surprise item (or +7 coins if bag full)
        if (!player.item) {
          const gift = ITEMS[Math.floor(Math.random() * ITEMS.length)];
          player.item = gift.id;
          playSfx('star', true);
          triggerBoardFX(player.space, `${gift.icon} GRATIS!`, '#ffd60a');
          showToast(`🎒 REGALO! ${player.name} riceve ${gift.icon} ${gift.name} gratis!`, true);
        } else {
          player.coins += 7;
          player.totalCoinsEarned += 7;
          playSfx('coin', true);
          triggerBoardFX(player.space, '+7 🪙!', '#ffd60a');
          showToast(`🎁 Zaino pieno: ${player.name} incassa +7 🪙!`, true);
        }
      }
      syncAll();
      break;
    }
    case 'boss': {
      // NETANYAHU SPACE (Bowser Space!) — 5 chaotic events!
      player.redHits = (player.redHits || 0) + 1;
      playSfx('horn', true);
      triggerBoardFX(player.space, '😈 NETANYAHU!', '#ff006e');
      showToast(`😈 ${player.name} finisce da NETANYAHU!`, true);
      await sleep(950);

      const chaos = Math.floor(Math.random() * 5);
      if (chaos === 0) {
        // BOWSER REVOLUTION / COMUNISMO DI CAPODANNO!
        const total = state.players.reduce((sum, p) => sum + p.coins, 0);
        const share = Math.floor(total / Math.max(1, state.players.length));
        state.players.forEach((p) => { p.coins = share; });
        playSfx('boom', true);
        triggerBoardFX(player.space, `☭ TUTTI A ${share} 🪙!`, '#ff006e');
        showToast(`😈 COMUNISMO DI CAPODANNO! Tutte le monete divise equamente: ${share} 🪙 a testa! 😱`, true);
      } else if (chaos === 1) {
        // TASSA SPUMANTE (-5 a tutti tranne chi ha scudo!)
        state.players.forEach((p) => {
          if (p.shield) {
            p.shield = false;
            triggerBoardFX(p.space, '🛡️ SALVO!', '#4cd4ff');
          } else {
            p.coins = Math.max(0, p.coins - 5);
          }
        });
        playSfx('bad', true);
        triggerBoardFX(player.space, '🍾 TASSA -5 🪙!', '#ff3b5c');
        showToast(`😈 TASSA SPUMANTE! Tutti pagano -5 🪙 a Netanyahu!`, true);
      } else if (chaos === 2) {
        // MISCHIA TOTALE DELLE POSIZIONI!
        const positions = state.players.map((p) => p.space);
        positions.push(positions.shift());
        state.players.forEach((p, idx) => {
          p.space = positions[idx];
          triggerBoardFX(p.space, '🌪️ MESCOLATO!', '#c77dff');
        });
        playSfx('horn', true);
        showToast(`😈 CAOS TOTALE! Netanyahu mescola le posizioni di TUTTI! 🌪️`, true);
      } else if (chaos === 3) {
        // FUGA DELLA STELLA!
        const choices = board.starCandidates.filter((idx) => idx !== state.starSpace);
        state.starSpace = choices[Math.floor(Math.random() * choices.length)];
        playSfx('bad', true);
        triggerBoardFX(state.starSpace, '⭐ SCAPPATA QUI!', '#ffd60a');
        showToast(`😈 FUGA DELLA STELLA! Netanyahu sposta la Stella dall'altra parte!`, true);
      } else {
        // PENALITÀ PERSONALE (-7 o +10 per pietà se hai 0!)
        if (player.shield) {
          player.shield = false;
          playSfx('star', true);
          triggerBoardFX(player.space, '🛡️ PARATO!', '#4cd4ff');
          showToast(`🛡️ Lo Scudo salva ${player.name} dalla furia di Netanyahu!`, true);
        } else if (player.coins === 0) {
          player.coins += 10;
          player.totalCoinsEarned += 10;
          playSfx('star', true);
          triggerBoardFX(player.space, '😈 +10 PIETÀ!', '#ffd60a');
          showToast(`😈 Netanyahu ha pietà di ${player.name} (0 🪙) e gli regala +10 🪙!`, true);
        } else {
          const lost = Math.min(7, player.coins);
          player.coins -= lost;
          playSfx('boom', true);
          triggerBoardFX(player.space, `😈 -${lost} 🪙!`, '#ff006e');
          showToast(`😈 Netanyahu confisca -${lost} 🪙 a ${player.name}!`, true);
        }
      }
      syncAll();
      break;
    }
    case 'don': {
      // DON GIANFRANCO SPACE — Blessed Lucky Space with 4 hilarious gifts!
      playSfx('star', true);
      triggerBoardFX(player.space, '⛪ DON GIANFRANCO!', '#ffd60a');
      showToast(`⛪ ${player.name} incontra DON GIANFRANCO!`, true);
      await sleep(850);

      const blessing = Math.floor(Math.random() * 4);
      if (blessing === 0) {
        player.coins += 10;
        player.totalCoinsEarned += 10;
        playSfx('coin', true);
        triggerBoardFX(player.space, '⛪ +10 🪙!', '#ffd60a');
        showToast(`⛪ Don Gianfranco benedice ${player.name} con +10 🪙! 🙏`, true);
      } else if (blessing === 1) {
        if (!player.shield) {
          player.shield = true;
          playSfx('star', true);
          triggerBoardFX(player.space, '🛡️ SCUDO BENEDETTO!', '#4cd4ff');
          showToast(`⛪ Don Gianfranco dona uno Scudo Party 🛡️ a ${player.name}!`, true);
        } else {
          player.coins += 8;
          player.totalCoinsEarned += 8;
          playSfx('coin', true);
          triggerBoardFX(player.space, '⛪ +8 🪙!', '#ffd60a');
          showToast(`⛪ Scudo già attivo: Don Gianfranco regala +8 🪙 a ${player.name}!`, true);
        }
      } else if (blessing === 2) {
        if (!player.item) {
          const gift = ITEMS[Math.floor(Math.random() * ITEMS.length)];
          player.item = gift.id;
          playSfx('star', true);
          triggerBoardFX(player.space, `${gift.icon} IN SACRESTIA!`, '#c77dff');
          showToast(`⛪ Don Gianfranco tira fuori dalla sacrestia ${gift.icon} ${gift.name} per ${player.name}!`, true);
        } else {
          player.coins += 9;
          player.totalCoinsEarned += 9;
          playSfx('coin', true);
          triggerBoardFX(player.space, '⛪ +9 🪙!', '#ffd60a');
          showToast(`⛪ Zaino pieno: Don Gianfranco offre +9 🪙 a ${player.name}!`, true);
        }
      } else {
        player.coins += 5;
        player.totalCoinsEarned += 5;
        const sorted = [...state.players].sort((a, b) => a.stars - b.stars || a.coins - b.coins);
        const last = sorted[0];
        if (last) {
          last.coins += 10;
          last.totalCoinsEarned += 10;
          triggerBoardFX(last.space, '🙏 +10 CARITÀ!', '#38e58d');
        }
        playSfx('fanfare', true);
        showToast(`⛪ Colletta di Don Gianfranco! +5 🪙 a ${player.name} e +10 🪙 all'ultimo (${last?.name})! 🙏`, true);
      }
      syncAll();
      break;
    }
    case 'miriam': {
      // MIRIAM VA IN ERASMUS — Gifts coins to EVERYONE!
      const giftAmt = fever ? 8 : 6;
      state.players.forEach((p) => {
        p.coins += giftAmt;
        p.totalCoinsEarned += giftAmt;
        triggerBoardFX(p.space, `✈️ +${giftAmt} 🪙!`, '#00f5d4');
      });
      playSfx('fanfare', true);
      showToast(`✈️ MIRIAM VA IN ERASMUS! Saluti dall'estero: +${giftAmt} 🪙 a TUTTI! 🥂🎓`, true);
      syncAll();
      break;
    }
    case 'sara': {
      // SARA NEL BOSCO — Everyone loses coins to go look for her!
      const loss = fever ? 6 : 4;
      state.players.forEach((p) => {
        if (p.shield) {
          p.shield = false;
          triggerBoardFX(p.space, '🛡️ SALVO!', '#4cd4ff');
        } else {
          const actual = Math.min(loss, p.coins);
          p.coins -= actual;
          triggerBoardFX(p.space, `🌲 -${actual} 🪙!`, '#74c69d');
        }
      });
      playSfx('bad', true);
      showToast(`🌲 SARA SI È PERSA NEL BOSCO! Tutti spendono -${loss} 🪙 per andarla a cercare! 🔦😂`, true);
      syncAll();
      break;
    }
    case 'casino': {
      // CASINÒ CAPODANNO — Bet 5 coins for a 50/50 shot at +12 coins!
      if (player.coins < 5) {
        showToast(`🎰 Casinò: servono almeno 5 🪙 per puntare!`, true);
        break;
      }
      let bet = Math.random() < 0.7;
      if (!player.isBot) {
        const ch = await askPlayerChoice(player, {
          icon: '🎰',
          title: 'CASINÒ CAPODANNO!',
          body: `Vuoi scommettere 5 🪙? 50% vinci +12 🪙, 50% perdi la puntata! (Hai ${player.coins} 🪙)`,
          buttons: [
            { label: '🎰 SCOMMETTI 5 🪙!', value: 'bet', variant: 'btn-primary' },
            { label: 'No, passo', value: 'skip', variant: 'btn-outline' }
          ]
        });
        bet = ch === 'bet';
      }
      if (bet) {
        if (Math.random() < 0.5) {
          player.coins += 12;
          player.totalCoinsEarned += 12;
          playSfx('fanfare', true);
          triggerBoardFX(player.space, '🎰 JACKPOT +12!', '#ffd60a');
          showToast(`🎰 JACKPOT! ${player.name} sbanca il Casinò: +12 🪙! 🤑`, true);
        } else {
          player.coins = Math.max(0, player.coins - 5);
          playSfx('bad', true);
          triggerBoardFX(player.space, '🎰 -5 🪙!', '#ff3b5c');
          showToast(`🎰 Sfortuna al Casinò! ${player.name} perde 5 🪙!`, true);
        }
        syncAll();
      }
      break;
    }
    case 'shop': {
      if (player.item) {
        showToast(`🎒 ${player.name} ha già uno zaino pieno!`, true);
        return;
      }
      const affordable = ITEMS.filter((it) => player.coins >= it.cost);
      if (affordable.length === 0) {
        showToast(`🎒 Negozio: servono almeno 6 🪙 per comprare!`, true);
        return;
      }

      if (player.isBot) {
        const pick = affordable[Math.floor(Math.random() * affordable.length)];
        player.coins -= pick.cost;
        player.item = pick.id;
        playSfx('coin', true);
        triggerBoardFX(player.space, pick.icon, '#c77dff');
        showToast(`🎒 ${player.name} compra ${pick.icon} ${pick.name}!`, true);
        syncAll();
        return;
      }

      const buttons = affordable.map((it) => ({
        label: `${it.icon} ${it.name} (${it.cost} 🪙)`,
        value: it.id,
        variant: 'btn-secondary'
      }));
      buttons.push({ label: 'Esci dal negozio', value: 'none', variant: 'btn-outline' });

      const catalogHtml = affordable
        .map(
          (it) =>
            `<div style="background:rgba(255,255,255,0.08);border:2px solid #090314;border-radius:10px;padding:6px 8px;text-align:left">` +
            `<div><strong>${it.icon} ${it.name}</strong> <span style="color:#ffd60a">(${it.cost} 🪙)</span></div>` +
            `<div style="font-size:0.78rem;color:#e6d8ff;margin-top:2px">${it.desc}</div></div>`
        )
        .join('');

      const choice = await askPlayerChoice(player, {
        icon: '🎒',
        title: `Negozio Party (Hai ${player.coins} 🪙)`,
        body: `<div style="display:flex;flex-direction:column;gap:6px;max-height:34dvh;overflow-y:auto;margin-bottom:4px">${catalogHtml}</div>`,
        htmlBody: true,
        buttons
      });

      if (choice && choice !== 'none') {
        const bought = ITEMS.find((it) => it.id === choice);
        if (bought && player.coins >= bought.cost) {
          player.coins -= bought.cost;
          player.item = bought.id;
          playSfx('coin', true);
          triggerBoardFX(player.space, bought.icon, '#c77dff');
          showToast(`🎒 ${player.name} compra ${bought.icon} ${bought.name}!`, true);
          syncAll();
        }
      }
      break;
    }
  }
}

async function advanceToNextPlayerOrMinigame() {
  if (!isHost) return;
  const nextIdx = state.currentPlayerIndex + 1;
  if (nextIdx < state.players.length) {
    state.currentPlayerIndex = nextIdx;
    await startTurn();
  } else {
    state.currentPlayerIndex = 0;
    startMinigamePhase();
  }
}

// ============================================================
// MINIGAME ORCHESTRATION
// ============================================================
function startMinigamePhase() {
  const mg = pickRandomMinigame(state.lastMinigameId);
  state.lastMinigameId = mg.id;
  state.phase = 'minigame';
  state.turnBusy = false;

  mgSession = {
    mg,
    scores: {},
    localQueue: state.players.filter((p) => !p.isBot),
    localCurrentPlayer: null,
    timeoutId: null
  };

  syncAll();

  if (mode === 'online') {
    broadcastEvent('START_MG', { mgId: mg.id });
    openMinigameIntroForPlayer(
      state.players.find((p) => p.id === myPlayerId) || state.players[0],
      mg
    );
  } else {
    nextLocalMinigamePlayer();
  }
}

function startClientOnlineMinigame(mgId, autoStart = false) {
  const mg = MINIGAMES.find((m) => m.id === mgId) || MINIGAMES[0];
  mgSession.mg = mg;
  const me = isSpectator
    ? { id: '__spectator__', name: 'Spettatore', avatar: '👀', isBot: false }
    : (state.players.find((p) => p.id === myPlayerId) || state.players[0]);
  openMinigameIntroForPlayer(me, mg);
  if (autoStart && typeof el.btnMgReady.onclick === 'function') {
    el.btnMgReady.onclick();
  }
}

function nextLocalMinigamePlayer() {
  if (mgSession.localQueue.length === 0) {
    finalizeMinigameScores();
    return;
  }
  const nextPlayer = mgSession.localQueue.shift();
  mgSession.localCurrentPlayer = nextPlayer;
  openMinigameIntroForPlayer(nextPlayer, mgSession.mg, true);
}

function openMinigameIntroForPlayer(player, mg, showPassLabel = false) {
  el.mgTagLabel.textContent = '🎮 MINIGIOCO PARTY';
  showScreen('minigame');
  el.mgTitle.textContent = mg.title;
  el.mgTimer.textContent = String(mg.duration);
  el.mgScore.textContent = '0';
  el.mgArena.innerHTML = '';
  el.mgResults.classList.add('hidden');
  el.mgIntro.classList.remove('hidden');

  el.mgIntroIcon.textContent = '🎰';
  el.mgIntroTitle.textContent = 'ROULETTE MINIGIOCO...';
  el.mgIntroDesc.textContent = 'Estrazione del prossimo scontro 3D!';

  if (showPassLabel && state.players.filter((p) => !p.isBot).length > 1) {
    el.mgIntroTurn.textContent = `📱 Passa il telefono a ${player.avatar} ${player.name}!`;
    el.mgIntroTurn.classList.remove('hidden');
  } else {
    el.mgIntroTurn.classList.add('hidden');
  }

  // Mario Party-style rapid Minigame Roulette spin before revealing the chosen game!
  el.btnMgReady.disabled = true;
  el.btnMgReady.textContent = '🎰 ESTRAZIONE...';
  let spinStep = 0;
  const spinTotal = 10;
  const spinTimer = setInterval(() => {
    spinStep++;
    if (spinStep < spinTotal) {
      const rnd = MINIGAMES[Math.floor(Math.random() * MINIGAMES.length)];
      el.mgIntroIcon.textContent = rnd.icon;
      el.mgIntroTitle.textContent = rnd.title;
      sfx.diceTick();
    } else {
      clearInterval(spinTimer);
      el.mgIntroIcon.textContent = mg.icon;
      el.mgIntroTitle.textContent = mg.title;
      el.mgIntroDesc.textContent = mg.desc;
      sfx.horn();
      if (mode === 'online' && isSpectator) {
        el.btnMgReady.disabled = true;
        el.btnMgReady.textContent = '👀 Modalità Spettatore — Attendi il via...';
      } else if (mode === 'online' && !isHost) {
        el.btnMgReady.disabled = true;
        el.btnMgReady.textContent = '⏳ In attesa del Boss Stanza...';
      } else {
        el.btnMgReady.disabled = false;
        el.btnMgReady.textContent = 'DAJE, PRONTO! 🔥';
      }
    }
  }, 85);

  el.btnMgReady.onclick = () => {
    sfx.click();
    if (mode === 'online' && isHost) {
      broadcastEvent('MG_GO', { mgId: mg.id });
    }
    el.mgIntro.classList.add('hidden');
    if (activeMgHandle) activeMgHandle.cleanup();

    const singleLocalHuman = mode === 'local' && state.players.filter((p) => !p.isBot).length === 1;
    const isAuth = mode === 'local' || isHost;

    // In multi-human local pass&play, other humans are temporarily simulated by AI so everyone is in the 3D arena!
    const arenaPlayers = state.players.map((p) => ({
      ...p,
      isBot: mode === 'local' ? p.id !== player.id : p.isBot
    }));

    // Network bandwidth guards: delta-filter client inputs & cap host snapshot rate (~13 Hz) to prevent 4G bufferbloat!
    let lastSentInput = { ix: 99, iz: 99, ts: 0 };
    let lastSnapSentTs = 0;

    activeMgHandle = runPvPMinigame(mg.id, el.mgArena, {
      players: arenaPlayers,
      myPlayerId: isSpectator ? '__spectator__' : player.id,
      isAuthority: isAuth,
      onSendInput: (input) => {
        if (mode === 'online' && !isHost && !isSpectator) {
          const now = performance.now();
          const ix = Math.round((Number(input.ix) || 0) * 100) / 100;
          const iz = Math.round((Number(input.iz) || 0) * 100) / 100;
          const dash = Boolean(input.dash);
          const changed = dash || Math.abs(ix - lastSentInput.ix) > 0.04 || Math.abs(iz - lastSentInput.iz) > 0.04;
          if (!changed && now - lastSentInput.ts < 260) return;
          lastSentInput = { ix, iz, ts: now };
          net.sendToHost({ type: 'MG_INPUT', playerId: myPlayerId, input: { ix, iz, dash } });
        }
      },
      onBroadcastSnap: (snap) => {
        if (mode === 'online' && isHost) {
          const now = performance.now();
          if (now - lastSnapSentTs < 76) return;
          lastSnapSentTs = now;
          broadcastEvent('MG_SNAP', { snap });
        }
      },
      onTimer: (t) => (el.mgTimer.textContent = String(t)),
      onScore: (s) => (el.mgScore.textContent = String(s)),
      onFinish: (finalScore, allScoresMap) => {
        activeMgHandle = null;
        if (mode === 'local') {
          if (singleLocalHuman && allScoresMap) {
            mgSession.scores = { ...allScoresMap };
            finalizeMinigameScores();
          } else {
            mgSession.scores[player.id] = finalScore;
            // Record bot scores from the arena if not yet set
            if (allScoresMap) {
              state.players.filter((p) => p.isBot).forEach((b) => {
                if (allScoresMap[b.id] !== undefined) mgSession.scores[b.id] = allScoresMap[b.id];
              });
            }
            nextLocalMinigamePlayer();
          }
        } else if (isHost) {
          mgSession.scores = allScoresMap ? { ...allScoresMap } : { [player.id]: finalScore };
          finalizeOnlineMinigame();
        } else {
          showWaitingForOthersUI();
        }
      }
    });

    if (isSpectator) {
      el.mgArena.querySelectorAll('.touch-joy-zone, .touch-action-btn').forEach((n) => n.classList.add('hidden'));
      const pill = document.createElement('div');
      pill.className = 'mg-spectator-pill';
      pill.textContent = '👀 MODALITÀ SPETTATORE — Giocherai nella prossima partita!';
      el.mgArena.appendChild(pill);
    }
  };
}

function showWaitingForOthersUI() {
  el.mgArena.innerHTML = `
    <div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:24px">
      <div style="font-size:3rem">⏳</div>
      <h3 style="margin:0">Ottimo punteggio!</h3>
      <p style="margin:0;color:#c8c2f0">In attesa degli altri giocatori...</p>
    </div>
  `;
}

function checkOnlineMinigameComplete() {
  if (!isHost) return;
  const allDone = state.players.every((p) => mgSession.scores[p.id] !== undefined);
  if (allDone) finalizeOnlineMinigame();
}

function finalizeOnlineMinigame() {
  if (state.phase !== 'minigame') return;
  clearTimeout(mgSession.timeoutId);
  state.players.forEach((p) => {
    if (mgSession.scores[p.id] === undefined) mgSession.scores[p.id] = 0;
  });
  finalizeMinigameScores();
}

function finalizeMinigameScores() {
  const rewards = [12, 9, 7, 5, 4, 3, 2, 2, 1, 1, 1, 1];
  const ranking = state.players
    .map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: mgSession.scores[p.id] || 0
    }))
    .sort((a, b) => b.score - a.score);

  ranking.forEach((entry, idx) => {
    const reward = rewards[idx] ?? 1;
    entry.reward = reward;
    const player = state.players.find((p) => p.id === entry.id);
    if (player) {
      player.coins += reward;
      player.totalCoinsEarned += reward;
      if (idx === 0) player.minigamesWon += 1;
    }
  });

  playSfx('fanfare', true);
  broadcastEvent('MG_RESULTS', { ranking });
  showMinigameResultsUI(ranking, isHost);
}

function showMinigameResultsUI(ranking, canContinue) {
  el.mgIntro.classList.add('hidden');
  el.mgResults.classList.remove('hidden');
  el.mgResultsTitle.textContent = '🏆 Classifica Minigioco';
  const medals = ['🥇', '🥈', '🥉'];
  el.mgRankingList.innerHTML = ranking
    .map(
      (r, i) => `
      <div class="rank-row">
        <span class="rank-pos">${medals[i] || `${i + 1}°`}</span>
        <span style="font-size:1.3rem">${r.avatar}</span>
        <span class="rank-name">${r.name} <small style="opacity:0.7">(${r.score} pt)</small></span>
        <span class="rank-reward">+${r.reward} 🪙</span>
      </div>
    `
    )
    .join('');

  el.btnMgContinue.textContent = 'Torna al Tabellone';
  el.btnMgContinue.classList.toggle('hidden', !canContinue);
  el.btnMgContinue.onclick = () => {
    sfx.click();
    finishRoundAndProceed();
  };
}

function finishRoundAndProceed() {
  if (!isHost) return;
  if (state.round >= state.maxTurns) {
    finishGameWithBonusStars();
    return;
  }
  state.round += 1;
  state.phase = 'board';
  state.currentPlayerIndex = 0;
  enterBoardScreen();
  syncAll();
  if (state.round === Math.max(2, state.maxTurns - 1)) {
    playSfx('horn', true);
    showToast('🔥 ULTIMI 2 TURNI FEVER! Blu +6🪙, Rosse -6🪙, Stelle in sconto a 15🪙!', true);
  }
  startTurn();
}

// ============================================================
// END GAME: BONUS STARS & PODIUM
// ============================================================
function finishGameWithBonusStars() {
  state.phase = 'podium';

  const richest = [...state.players].sort((a, b) => b.totalCoinsEarned - a.totalCoinsEarned)[0];
  richest.stars += 1;

  const champ = [...state.players].sort((a, b) => b.minigamesWon - a.minigamesWon)[0];
  champ.stars += 1;

  const walker = [...state.players].sort((a, b) => (b.totalSteps || 0) - (a.totalSteps || 0))[0];
  walker.stars += 1;

  const bonuses = [
    `🍾 <strong>Stella Prosecco d'Oro (+1 ⭐):</strong> ${richest.avatar} ${richest.name} (${richest.totalCoinsEarned} monete!)`,
    `🧨 <strong>Stella Fenomeno Minigiochi (+1 ⭐):</strong> ${champ.avatar} ${champ.name} (${champ.minigamesWon} vittorie!)`,
    `🏃 <strong>Stella Maratoneta (+1 ⭐):</strong> ${walker.avatar} ${walker.name} (${walker.totalSteps || 0} passi!)`
  ];

  const unlucky = [...state.players].sort((a, b) => (b.redHits || 0) - (a.redHits || 0))[0];
  if (unlucky && (unlucky.redHits || 0) > 0) {
    unlucky.stars += 1;
    bonuses.push(`💥 <strong>Stella Caselle Rosse (+1 ⭐):</strong> ${unlucky.avatar} ${unlucky.name} (${unlucky.redHits} caselle rosse!)`);
  }

  const ranking = [...state.players].sort((a, b) => b.stars - a.stars || b.coins - a.coins);

  playSfx('fanfare', true);
  broadcastEvent('SHOW_PODIUM', { bonuses, ranking });
  showPodiumScreen(bonuses, ranking);
}

function showPodiumScreen(bonuses, ranking) {
  showScreen('podium');
  el.bonusStarsBox.innerHTML = bonuses.map((b) => `<div>${b}</div>`).join('');

  const medals = ['👑', '🥈', '🥉'];
  el.finalPodium.innerHTML = ranking
    .map(
      (p, i) => `
      <div class="podium-item ${i === 0 ? 'winner' : ''}">
        <span style="font-size:1.6rem">${medals[i] || `${i + 1}°`}</span>
        <span style="font-size:1.8rem">${p.avatar}</span>
        <div style="flex:1;text-align:left">
          <div style="font-weight:800;font-size:1.05rem">${p.name}</div>
          <div style="font-size:0.85rem;color:#c8c2f0">⭐ ${p.stars} Stelle • 🪙 ${p.coins} Monete</div>
        </div>
      </div>
    `
    )
    .join('');

  el.btnPlayAgain.classList.toggle('hidden', mode === 'online' && !isHost);
  el.podiumWaitHint.classList.toggle('hidden', !(mode === 'online' && !isHost));
  startConfetti();
}

function returnToLobby() {
  if (confettiStop) { confettiStop(); confettiStop = null; }
  if (activeMgHandle) { activeMgHandle.cleanup(); activeMgHandle = null; }
  if (mode === 'online' && !isHost) return;

  // Reset all current players for a fresh match
  state.players.forEach((p) => {
    p.space = 0;
    p.coins = 10;
    p.stars = 0;
    p.item = null;
    p.shield = false;
    p.totalCoinsEarned = 10;
    p.minigamesWon = 0;
    p.totalSteps = 0;
    p.redHits = 0;
  });

  // Automatically promote waiting spectators into players (up to MAX_PLAYERS)!
  const waitingSpecs = state.spectators || [];
  const stillSpectating = [];
  for (const sp of waitingSpecs) {
    if (state.players.length < MAX_PLAYERS && !state.players.find((p) => p.peerId === sp.peerId)) {
      state.players.push(
        makePlayer({
          id: 'p-' + (sp.peerId ? sp.peerId.slice(-6) : Date.now()),
          name: sp.name,
          avatar: sp.avatar,
          color: sp.color,
          isBot: false,
          peerId: sp.peerId
        })
      );
    } else {
      stillSpectating.push(sp);
    }
  }
  state.spectators = stillSpectating;
  state.mines = {};
  state.phase = 'lobby';
  state.round = 1;
  state.currentPlayerIndex = 0;
  state.turnBusy = false;
  state.activeDiceBonus = null;
  isSpectator = false;

  if (boardRenderer) boardRenderer.resetVisualPositions();
  showScreen('lobby');
  renderLobby();

  if (mode === 'online' && isHost) {
    broadcastEvent('RETURN_LOBBY', { state });
    syncAll();
  }
}

function startConfetti() {
  if (confettiStop) confettiStop();
  const canvas = el.confettiCanvas;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const palette = ['#ffce32', '#4cd4ff', '#ff5d8f', '#38e58d', '#c77dff'];
  const pieces = Array.from({ length: 85 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * -canvas.height,
    w: 7 + Math.random() * 6,
    h: 10 + Math.random() * 8,
    vy: 1.8 + Math.random() * 3.2,
    vx: (Math.random() - 0.5) * 1.6,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.14,
    color: palette[Math.floor(Math.random() * palette.length)]
  }));

  let raf = null;
  let running = true;
  function tick() {
    if (!running) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const c of pieces) {
      c.y += c.vy;
      c.x += c.vx;
      c.rot += c.vr;
      if (c.y > canvas.height + 20) {
        c.y = -20;
        c.x = Math.random() * canvas.width;
      }
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  confettiStop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
}

// ============================================================
// EVENT LISTENERS
// ============================================================
el.btnSound.addEventListener('click', () => {
  const on = sfx.toggle();
  el.btnSound.textContent = on ? '🔊' : '🔇';
});

el.btnOpenArcade.addEventListener('click', () => {
  sfx.click();
  renderArcade();
  showScreen('arcade');
});

el.btnLeaveArcade.addEventListener('click', () => {
  sfx.click();
  showScreen('home');
});

el.btnLegend.addEventListener('click', () => {
  sfx.click();
  const lines = Object.values(SPACE_STYLE)
    .map((s) => `<div><strong>${s.icon}</strong> — ${s.title}</div>`)
    .join('');
  const itemLines = ITEMS
    .map((it) => `<div><strong>${it.icon} ${it.name} (${it.cost} 🪙)</strong> — ${it.desc}</div>`)
    .join('');
  openModal({
    icon: '🗺️',
    title: 'Guida Caselle & Oggetti',
    body: `<div style="text-align:left;display:flex;flex-direction:column;gap:5px;max-height:52dvh;overflow-y:auto;font-size:0.84rem">` +
      `<div style="color:#ffd60a;font-weight:900">🗺️ CASELLE</div>${lines}` +
      `<div style="margin-top:4px"><strong>⭐ Stella</strong> — Costa ${getStarCost()} 🪙 (${isFeverRound() ? 'SCONTO FEVER!' : '15 🪙 negli ultimi 2 turni!'})</div>` +
      `<div style="color:#00f5d4;font-weight:900;margin-top:8px">🎒 OGGETTI NEGOZIO</div>${itemLines}` +
      `</div>`,
    htmlBody: true,
    buttons: [{ label: 'Capito!', variant: 'btn-primary', onClick: closeModal }]
  });
});

el.btnCreateOnline.addEventListener('click', async () => {
  sfx.click();
  const profile = getProfile();
  showHomeStatus('Creazione stanza online...');
  el.btnCreateOnline.disabled = true;

  try {
    const { roomCode, peerId } = await net.createRoom();
    mode = 'online';
    isHost = true;
    myPlayerId = 'p-host';
    state = createInitialState();
    state.players.push(
      makePlayer({
        id: myPlayerId,
        name: profile.name,
        avatar: profile.avatar,
        color: profile.color,
        isBot: false,
        peerId
      })
    );

    el.lobbyTitle.textContent = '🥂 BARACCA ONLINE';
    el.displayRoomCode.textContent = roomCode;
    el.qrContainer.classList.add('hidden');
    showHomeStatus('');
    showScreen('lobby');
    renderLobby();
  } catch (err) {
    showHomeStatus(err.message || 'Errore nella creazione della stanza.');
  } finally {
    el.btnCreateOnline.disabled = false;
  }
});

async function joinOnlineRoomByCode(code, statusFn = showHomeStatus) {
  const cleanCode = code.trim().toUpperCase();
  if (cleanCode.length < 4) {
    statusFn('Inserisci il codice stanza di 4 caratteri.');
    return;
  }
  const profile = getProfile();
  statusFn(`Connessione a ${cleanCode}...`);

  try {
    await net.joinRoom(cleanCode);
    mode = 'online';
    isHost = false;
    isSpectator = false;
    el.lobbyTitle.textContent = `🥂 STANZA ${cleanCode}`;
    el.displayRoomCode.textContent = cleanCode;
    const helloPayload = {
      type: 'HELLO',
      name: profile.name,
      avatar: profile.avatar,
      color: profile.color
    };
    net.sendToHost(helloPayload);
    statusFn('👋 Connesso! Attendo conferma dal Boss...');
    // Retry HELLO up to 5 times in case iOS Safari DataChannel dropped the very first packet
    if (window._helloRetryTimer) clearInterval(window._helloRetryTimer);
    let helloTries = 0;
    window._helloRetryTimer = setInterval(() => {
      helloTries++;
      if (helloTries >= 5 || !net.hostConn || !net.hostConn.open) {
        clearInterval(window._helloRetryTimer);
        window._helloRetryTimer = null;
        return;
      }
      net.sendToHost(helloPayload);
    }, 1500);
  } catch (err) {
    statusFn(err.message || 'Stanza non trovata.');
  }
}

async function refreshPublicRooms() {
  el.publicStatus.textContent = '🔍 Cerco feste aperte in giro...';
  el.publicRoomsList.innerHTML = '';
  el.btnRefreshPublic.disabled = true;

  try {
    const rooms = await net.scanPublicRooms();
    el.publicStatus.textContent = rooms.length
      ? `🎉 Trovate ${rooms.length} stanze pubbliche attive!`
      : '';

    if (rooms.length === 0) {
      el.publicRoomsList.innerHTML = `
        <div class="public-empty-box">
          😴 Nessuna stanza pubblica aperta al momento.<br/>
          Premi <strong>"➕ APRI NUOVA STANZA PUBBLICA"</strong> qui sopra per iniziare la festa!
        </div>
      `;
    } else {
      rooms.forEach((r) => {
        const card = document.createElement('div');
        card.className = 'public-room-card';
        const inLobby = r.phase === 'lobby' && r.playersCount < r.maxPlayers;
        const statusText = inLobby
          ? `🟢 In Lobby • ${r.playersCount}/${r.maxPlayers} giocatori`
          : `👀 In corso (Turno ${r.round}/${r.maxTurns}) • ${r.playersCount}/${r.maxPlayers}`;
        card.innerHTML = `
          <div class="public-room-info">
            <div class="public-room-title">${r.label}</div>
            <div class="public-room-meta">👑 ${r.hostName} • ${statusText}</div>
          </div>
          <button class="btn ${inLobby ? 'btn-lime' : 'btn-accent'} btn-sm">
            ${inLobby ? 'ENTRA! 🚀' : '👀 GUARDA'}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          sfx.click();
          joinOnlineRoomByCode(r.code, (m) => { el.publicStatus.textContent = m; });
        });
        el.publicRoomsList.appendChild(card);
      });
    }
  } catch (err) {
    el.publicStatus.textContent = err.message || 'Errore nella ricerca stanze.';
  } finally {
    el.btnRefreshPublic.disabled = false;
  }
}

el.btnOpenPublic.addEventListener('click', () => {
  sfx.click();
  showScreen('public');
  refreshPublicRooms();
});

el.btnLeavePublic.addEventListener('click', () => {
  sfx.click();
  showScreen('home');
});

el.btnRefreshPublic.addEventListener('click', () => {
  sfx.click();
  refreshPublicRooms();
});

el.btnCreatePublic.addEventListener('click', async () => {
  sfx.click();
  const profile = getProfile();
  el.publicStatus.textContent = '🌐 Apertura stanza pubblica...';
  el.btnCreatePublic.disabled = true;

  try {
    const { roomCode, peerId, slotLabel } = await net.createPublicRoom();
    mode = 'online';
    isHost = true;
    isSpectator = false;
    myPlayerId = 'p-host';
    state = createInitialState();
    state.players.push(
      makePlayer({
        id: myPlayerId,
        name: profile.name,
        avatar: profile.avatar,
        color: profile.color,
        isBot: false,
        peerId
      })
    );

    el.lobbyTitle.textContent = `🌐 ${slotLabel || 'PUBBLICA'}`;
    el.displayRoomCode.textContent = roomCode;
    el.qrContainer.classList.add('hidden');
    el.publicStatus.textContent = '';
    showScreen('lobby');
    renderLobby();
  } catch (err) {
    el.publicStatus.textContent = err.message || 'Impossibile aprire una stanza pubblica.';
  } finally {
    el.btnCreatePublic.disabled = false;
  }
});

el.btnJoinOnline.addEventListener('click', async () => {
  sfx.click();
  el.btnJoinOnline.disabled = true;
  await joinOnlineRoomByCode(el.inputRoomCode.value, showHomeStatus);
  el.btnJoinOnline.disabled = false;
});

el.btnPlayLocal.addEventListener('click', () => {
  sfx.click();
  const profile = getProfile();
  mode = 'local';
  isHost = true;
  myPlayerId = 'p-1';
  state = createInitialState();
  state.players.push(
    makePlayer({
      id: 'p-1',
      name: profile.name,
      avatar: profile.avatar,
      color: profile.color,
      isBot: false
    })
  );
  const botAv = getUnusedAvatar();
  state.players.push(
    makePlayer({
      id: 'bot-1',
      name: `Bot ${botAv.name}`,
      avatar: botAv.emoji,
      color: botAv.color,
      isBot: true
    })
  );

  el.lobbyTitle.textContent = '🧨 SALA D\'ATTESA';
  showScreen('lobby');
  renderLobby();
});

el.btnLeaveLobby.addEventListener('click', () => {
  sfx.click();
  backToHome();
});

el.btnShareNative.addEventListener('click', async () => {
  sfx.click();
  const url = `${window.location.origin}${window.location.pathname}?room=${net.roomCode}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'ORA CAPODANNO IO 🍾',
        text: `Entra nella baracca! Codice stanza: ${net.roomCode} 🍾🔥`,
        url
      });
      return;
    } catch {}
  }
  try {
    await navigator.clipboard.writeText(url);
    el.btnShareNative.textContent = '✅ COPIATO!';
    setTimeout(() => (el.btnShareNative.textContent = '📤 INVITA'), 1800);
  } catch {
    prompt('Condividi questo link:', url);
  }
});

[el.lobbyReactions, el.boardReactions].forEach((bar) => {
  if (!bar) return;
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-rx]');
    if (btn) sendReaction(btn.dataset.rx);
  });
});

el.btnHostSkip.addEventListener('click', () => {
  if (isHost && !state.turnBusy) {
    sfx.click();
    executeRollTurn();
  }
});

el.btnCopyLink.addEventListener('click', async () => {
  sfx.click();
  const url = `${window.location.origin}${window.location.pathname}?room=${net.roomCode}`;
  try {
    await navigator.clipboard.writeText(url);
    el.btnCopyLink.textContent = '✅ Copiato!';
    setTimeout(() => (el.btnCopyLink.textContent = '📋 Link'), 1800);
  } catch {
    prompt('Copia questo link:', url);
  }
});

el.btnShowQr.addEventListener('click', () => {
  sfx.click();
  const url = `${window.location.origin}${window.location.pathname}?room=${net.roomCode}`;
  el.qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;
  el.qrContainer.classList.toggle('hidden');
});

el.btnAddHuman.addEventListener('click', () => {
  sfx.click();
  if (state.players.length >= MAX_PLAYERS) return;
  const av = getUnusedAvatar();
  const num = state.players.length + 1;
  state.players.push(
    makePlayer({
      id: 'p-' + Date.now(),
      name: `Giocatore ${num}`,
      avatar: av.emoji,
      color: av.color,
      isBot: false
    })
  );
  renderLobby();
});

function addBotToLobby() {
  sfx.click();
  if (state.players.length >= MAX_PLAYERS) return;
  const av = getUnusedAvatar();
  state.players.push(
    makePlayer({
      id: 'bot-' + Date.now(),
      name: `Bot ${av.name}`,
      avatar: av.emoji,
      color: av.color,
      isBot: true
    })
  );
  syncAll();
}

el.btnAddBot.addEventListener('click', addBotToLobby);
el.btnOnlineAddBot.addEventListener('click', addBotToLobby);

el.boardSelector.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn || !isHost) return;
  sfx.click();
  state.boardId = btn.dataset.board || 'island';
  syncAll();
});

el.turnsSelector.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn || !isHost) return;
  sfx.click();
  state.maxTurns = Number(btn.dataset.turns) || 5;
  syncAll();
});

el.btnStartGame.addEventListener('click', () => {
  if (!isHost || state.players.length < 2) return;
  sfx.fanfare();
  const board = getBoard(state.boardId);
  state.phase = 'board';
  state.round = 1;
  state.currentPlayerIndex = 0;
  state.starSpace = board.starCandidates[Math.floor(Math.random() * board.starCandidates.length)];
  if (boardRenderer) boardRenderer.resetVisualPositions();
  enterBoardScreen();
  syncAll();
  startTurn();
});

el.btnRollDice.addEventListener('click', () => {
  sfx.click();
  if (mode === 'online' && !isHost) {
    net.sendToHost({ type: 'ACTION_ROLL' });
  } else {
    executeRollTurn();
  }
});

el.btnUseItem.addEventListener('click', () => {
  sfx.click();
  if (mode === 'online' && !isHost) {
    net.sendToHost({ type: 'ACTION_USE_ITEM' });
  } else {
    const active = state.players[state.currentPlayerIndex];
    executeUseItem(active);
  }
});

el.btnPlayAgain.addEventListener('click', () => {
  sfx.click();
  returnToLobby();
});

el.btnPodiumExit.addEventListener('click', () => {
  sfx.click();
  backToHome();
});

initHome();
