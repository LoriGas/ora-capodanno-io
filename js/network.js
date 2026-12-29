// Serverless WebRTC multiplayer via PeerJS (works 100% on static GitHub Pages)
// Configured with public STUN servers, heartbeat keepalive, and zero-backend Public Room Slots!
const ROOM_PREFIX = 'ora-capodanno-v1-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const PUBLIC_SLOTS = [
  { code: 'PUB1', label: '🍾 Piazza Mezzanotte #1' },
  { code: 'PUB2', label: '🧨 Baracca Botti #2' },
  { code: 'PUB3', label: '🥂 Salotto Prosecco #3' },
  { code: 'PUB4', label: '🪩 Disco Capodanno #4' },
  { code: 'PUB5', label: '🔥 Arena Fuochi #5' },
  { code: 'PUB6', label: '👑 Tavolo VIP #6' }
];

const PEER_CONFIG = {
  debug: 1,
  config: {
    iceTransportPolicy: 'all',
    iceCandidatePoolSize: 6,
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
      // Public OpenRelay TURN servers (UDP + TCP + 443) so 4G/5G Symmetric NAT smartphones can always connect!
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      },
      {
        urls: 'turn:openrelay.metered.ca:443?transport=tcp',
        username: 'openrelayproject',
        credential: 'openrelayproject'
      }
    ]
  }
};

export function generateRoomCode(len = 4) {
  let code = '';
  for (let i = 0; i < len; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export class NetworkManager {
  constructor({ onMessage, onPeerJoin, onPeerLeave, onStatus, getRoomInfo }) {
    this.onMessage = onMessage || (() => {});
    this.onPeerJoin = onPeerJoin || (() => {});
    this.onPeerLeave = onPeerLeave || (() => {});
    this.onStatus = onStatus || (() => {});
    this.getRoomInfo = getRoomInfo || (() => null);

    this.peer = null;
    this.isHost = false;
    this.isPublic = false;
    this.roomCode = null;
    this.hostConn = null;
    this.clients = new Map(); // peerId -> DataConnection
    this.heartbeatId = null;

    // Reconnect PeerJS signaling automatically when returning from WhatsApp / background on iPhone!
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && this.peer && this.peer.disconnected && !this.peer.destroyed) {
          this.onStatus('🟡 Ripristino segnale dopo cambio app...');
          try { this.peer.reconnect(); } catch {}
        }
      });
    }
  }

  get myPeerId() {
    return this.peer ? this.peer.id : null;
  }

  ensurePeerJS() {
    if (typeof window.Peer !== 'function') {
      throw new Error('PeerJS non caricato. Controlla la connessione internet.');
    }
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatId = setInterval(() => {
      if (this.isHost) {
        this.broadcast({ type: '__PING' });
      } else if (this.hostConn && this.hostConn.open) {
        this.hostConn.send({ type: '__PING' });
      }
    }, 6000);
  }

  stopHeartbeat() {
    if (this.heartbeatId) {
      clearInterval(this.heartbeatId);
      this.heartbeatId = null;
    }
  }

  async createPublicRoom() {
    this.ensurePeerJS();
    for (const slot of PUBLIC_SLOTS) {
      try {
        const res = await this.createRoom(0, slot.code);
        this.isPublic = true;
        return { ...res, isPublic: true, slotLabel: slot.label };
      } catch (err) {
        if (err && err.code === 'unavailable-id') continue;
        throw err;
      }
    }
    throw new Error('Tutte e 6 le stanze pubbliche sono già occupate! Entra in una di esse o crea una stanza privata.');
  }

  async createRoom(attempt = 0, fixedCode = null) {
    this.ensurePeerJS();
    this.disconnect();
    this.isHost = true;
    this.isPublic = Boolean(fixedCode);
    this.roomCode = fixedCode || generateRoomCode(4);
    const peerId = ROOM_PREFIX + this.roomCode;

    return new Promise((resolve, reject) => {
      const peer = new window.Peer(peerId, PEER_CONFIG);
      this.peer = peer;

      const timer = setTimeout(() => {
        reject(new Error('Timeout creazione baracca. Riprova!'));
      }, 12000);

      peer.on('open', (id) => {
        clearTimeout(timer);
        this.startHeartbeat();
        this.onStatus(this.isPublic
          ? `🌐 Baracca PUBBLICA (${this.roomCode}) attiva!`
          : '🟢 Baracca attiva (Host) — 1 dispositivo');
        resolve({ roomCode: this.roomCode, peerId: id, isPublic: this.isPublic });
      });

      peer.on('connection', (conn) => {
        let isProbe = false;
        conn.on('open', () => {
          this.clients.set(conn.peer, conn);
          this.onPeerJoin(conn.peer);
        });
        conn.on('data', (data) => {
          if (!data) return;
          if (data.type === '__PING') return;
          if (data.type === '__PROBE') {
            isProbe = true;
            this.clients.delete(conn.peer);
            const info = this.getRoomInfo();
            try { conn.send({ type: '__PROBE_RES', code: this.roomCode, info }); } catch {}
            setTimeout(() => { try { conn.close(); } catch {} }, 350);
            return;
          }
          this.onMessage(conn.peer, data);
        });
        conn.on('close', () => {
          this.clients.delete(conn.peer);
          if (!isProbe) this.onPeerLeave(conn.peer);
        });
        conn.on('error', () => {
          this.clients.delete(conn.peer);
          if (!isProbe) this.onPeerLeave(conn.peer);
        });
      });

      peer.on('disconnected', () => {
        this.onStatus('🟡 Segnale debole, riconnessione...');
        try { peer.reconnect(); } catch {}
      });

      peer.on('error', (err) => {
        clearTimeout(timer);
        if (err.type === 'unavailable-id') {
          if (!fixedCode && attempt < 2) {
            this.createRoom(attempt + 1).then(resolve).catch(reject);
          } else {
            const e = new Error('Stanza già occupata.');
            e.code = 'unavailable-id';
            try { peer.destroy(); } catch {}
            reject(e);
          }
        } else {
          this.onStatus('🔴 Errore rete: ' + err.type);
          reject(new Error('Errore connessione: ' + err.type));
        }
      });
    });
  }

  // Zero-backend live scanner for the 6 Public Room slots!
  async scanPublicRooms() {
    this.ensurePeerJS();
    return new Promise((resolve) => {
      const results = [];
      let done = false;
      const probePeer = new window.Peer(undefined, { ...PEER_CONFIG, debug: 0 });

      const finish = () => {
        if (done) return;
        done = true;
        try { probePeer.destroy(); } catch {}
        resolve(results);
      };

      const hardTimer = setTimeout(finish, 3400);

      probePeer.on('open', () => {
        let pending = PUBLIC_SLOTS.length;
        const markDone = () => {
          pending -= 1;
          if (pending <= 0) {
            clearTimeout(hardTimer);
            finish();
          }
        };

        PUBLIC_SLOTS.forEach((slot) => {
          let settled = false;
          const settle = () => {
            if (settled) return;
            settled = true;
            markDone();
          };
          const slotTimer = setTimeout(settle, 2600);
          try {
            const conn = probePeer.connect(ROOM_PREFIX + slot.code, { reliable: true, serialization: 'json' });
            conn.on('open', () => {
              try { conn.send({ type: '__PROBE' }); } catch {}
            });
            conn.on('data', (data) => {
              if (data && data.type === '__PROBE_RES' && data.info) {
                results.push({ code: slot.code, label: slot.label, ...data.info });
                clearTimeout(slotTimer);
                try { conn.close(); } catch {}
                settle();
              }
            });
            conn.on('error', () => { clearTimeout(slotTimer); settle(); });
            conn.on('close', () => { clearTimeout(slotTimer); settle(); });
          } catch {
            clearTimeout(slotTimer);
            settle();
          }
        });
      });

      probePeer.on('error', () => {
        // peer-unavailable errors happen normally for empty public slots; ignore them
      });
    });
  }

  async joinRoom(code) {
    this.ensurePeerJS();
    this.disconnect();
    this.isHost = false;
    this.roomCode = code.trim().toUpperCase();
    this.isPublic = PUBLIC_SLOTS.some((s) => s.code === this.roomCode);
    const hostPeerId = ROOM_PREFIX + this.roomCode;

    return new Promise((resolve, reject) => {
      const peer = new window.Peer(undefined, PEER_CONFIG);
      this.peer = peer;

      const timer = setTimeout(() => {
        reject(new Error('Baracca non trovata o Boss irraggiungibile (controlla che l\'Host sia nella schermata Lobby).'));
      }, 20000);

      peer.on('open', (myId) => {
        this.onStatus('🔗 Negoziazione connessione con il Boss...');
        // serialization: 'json' avoids a well-known iOS Safari binarypack DataChannel stall in PeerJS!
        const conn = peer.connect(hostPeerId, { reliable: true, serialization: 'json' });
        this.hostConn = conn;

        conn.on('open', () => {
          clearTimeout(timer);
          this.startHeartbeat();
          this.onStatus('🟢 Connesso alla baracca ' + this.roomCode);
          resolve({ roomCode: this.roomCode, peerId: myId });
        });

        conn.on('data', (data) => {
          if (data && data.type === '__PING') return;
          this.onMessage('host', data);
        });

        conn.on('close', () => {
          this.onStatus('🔴 Disconnesso dal Boss');
          this.onPeerLeave('host');
        });

        conn.on('error', () => {
          clearTimeout(timer);
          reject(new Error('Connessione alla baracca fallita.'));
        });
      });

      peer.on('disconnected', () => {
        this.onStatus('🟡 Riconnessione in corso...');
        try { peer.reconnect(); } catch {}
      });

      peer.on('error', (err) => {
        clearTimeout(timer);
        reject(new Error('Impossibile connettersi: ' + err.type));
      });
    });
  }

  kickPeer(peerId) {
    const conn = this.clients.get(peerId);
    if (conn) {
      try { conn.send({ type: 'REJECT', reason: 'Sei stato rimosso dalla baracca dal Boss.' }); } catch {}
      try { conn.close(); } catch {}
      this.clients.delete(peerId);
    }
  }

  sendToHost(payload) {
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(payload);
    }
  }

  sendToPeer(peerId, payload) {
    const conn = this.clients.get(peerId);
    if (conn && conn.open) {
      conn.send(payload);
    }
  }

  broadcast(payload) {
    for (const conn of this.clients.values()) {
      if (conn.open) {
        conn.send(payload);
      }
    }
  }

  disconnect() {
    this.stopHeartbeat();
    for (const conn of this.clients.values()) {
      try { conn.close(); } catch {}
    }
    this.clients.clear();
    if (this.hostConn) {
      try { conn.close(); } catch {}
      this.hostConn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }
    this.roomCode = null;
    this.isHost = false;
    this.isPublic = false;
  }
}
