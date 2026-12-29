// Serverless WebRTC multiplayer via PeerJS (works 100% on static GitHub Pages)
// Configured with public STUN servers + heartbeat keepalive for mobile 4G/5G stability
const ROOM_PREFIX = 'ora-capodanno-v1-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

const PEER_CONFIG = {
  debug: 1,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' }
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
  constructor({ onMessage, onPeerJoin, onPeerLeave, onStatus }) {
    this.onMessage = onMessage || (() => {});
    this.onPeerJoin = onPeerJoin || (() => {});
    this.onPeerLeave = onPeerLeave || (() => {});
    this.onStatus = onStatus || (() => {});

    this.peer = null;
    this.isHost = false;
    this.roomCode = null;
    this.hostConn = null;
    this.clients = new Map(); // peerId -> DataConnection
    this.heartbeatId = null;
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

  async createRoom(attempt = 0) {
    this.ensurePeerJS();
    this.disconnect();
    this.isHost = true;
    this.roomCode = generateRoomCode(4);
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
        this.onStatus('🟢 Baracca attiva (Host) — 1 dispositivo');
        resolve({ roomCode: this.roomCode, peerId: id });
      });

      peer.on('connection', (conn) => {
        conn.on('open', () => {
          this.clients.set(conn.peer, conn);
          this.onPeerJoin(conn.peer);
        });
        conn.on('data', (data) => {
          if (data && data.type === '__PING') return;
          this.onMessage(conn.peer, data);
        });
        conn.on('close', () => {
          this.clients.delete(conn.peer);
          this.onPeerLeave(conn.peer);
        });
        conn.on('error', () => {
          this.clients.delete(conn.peer);
          this.onPeerLeave(conn.peer);
        });
      });

      peer.on('disconnected', () => {
        this.onStatus('🟡 Segnale debole, riconnessione...');
        try { peer.reconnect(); } catch {}
      });

      peer.on('error', (err) => {
        clearTimeout(timer);
        if (err.type === 'unavailable-id' && attempt < 2) {
          this.createRoom(attempt + 1).then(resolve).catch(reject);
        } else {
          this.onStatus('🔴 Errore rete: ' + err.type);
          reject(new Error('Errore connessione: ' + err.type));
        }
      });
    });
  }

  async joinRoom(code) {
    this.ensurePeerJS();
    this.disconnect();
    this.isHost = false;
    this.roomCode = code.trim().toUpperCase();
    const hostPeerId = ROOM_PREFIX + this.roomCode;

    return new Promise((resolve, reject) => {
      const peer = new window.Peer(undefined, PEER_CONFIG);
      this.peer = peer;

      const timer = setTimeout(() => {
        reject(new Error('Baracca non trovata o Boss irraggiungibile.'));
      }, 12000);

      peer.on('open', (myId) => {
        const conn = peer.connect(hostPeerId, { reliable: true });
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
  }
}
