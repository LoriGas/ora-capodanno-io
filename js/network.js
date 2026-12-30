// Ultra-reliable Serverless Multiplayer via MQTT over WebSocket TLS (WSS)
// Works 100% on static GitHub Pages AND through any iPhone/Android 4G/5G CGNAT or strict Wi-Fi!
// All game logic remains 100% hosted on the Host's device.

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt'
];
const TOPIC_ROOT = 'oracapodanno-v2';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const PUBLIC_SLOTS = [
  { code: 'PUB1', label: '🍾 Piazza Mezzanotte #1' },
  { code: 'PUB2', label: '🧨 Baracca Botti #2' },
  { code: 'PUB3', label: '🥂 Salotto Prosecco #3' },
  { code: 'PUB4', label: '🪩 Disco Capodanno #4' },
  { code: 'PUB5', label: '🔥 Arena Fuochi #5' },
  { code: 'PUB6', label: '👑 Tavolo VIP #6' }
];

export function generateRoomCode(len = 4) {
  let code = '';
  for (let i = 0; i < len; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function makeClientId() {
  return 'u-' + Math.random().toString(36).slice(2, 10);
}

function connectMqttBroker(brokerIdx = 0) {
  return new Promise((resolve, reject) => {
    if (typeof window.mqtt === 'undefined' || !window.mqtt.connect) {
      reject(new Error('Libreria di rete non caricata. Ricarica la pagina.'));
      return;
    }
    const url = BROKERS[brokerIdx] || BROKERS[0];
    const client = window.mqtt.connect(url, {
      clientId: 'oc-' + Math.random().toString(36).slice(2, 10),
      clean: true,
      connectTimeout: 8000,
      reconnectPeriod: 2000,
      keepalive: 25
    });

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { client.end(true); } catch {}
      if (brokerIdx + 1 < BROKERS.length) {
        connectMqttBroker(brokerIdx + 1).then(resolve).catch(reject);
      } else {
        reject(new Error('Impossibile connettersi alla rete. Controlla internet e riprova!'));
      }
    }, 8500);

    client.on('connect', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(client);
    });

    client.on('error', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { client.end(true); } catch {}
      if (brokerIdx + 1 < BROKERS.length) {
        connectMqttBroker(brokerIdx + 1).then(resolve).catch(reject);
      } else {
        reject(new Error('Errore di rete temporaneo. Riprova!'));
      }
    });
  });
}

export class NetworkManager {
  constructor({ onMessage, onPeerJoin, onPeerLeave, onStatus, getRoomInfo }) {
    this.onMessage = onMessage || (() => {});
    this.onPeerJoin = onPeerJoin || (() => {});
    this.onPeerLeave = onPeerLeave || (() => {});
    this.onStatus = onStatus || (() => {});
    this.getRoomInfo = getRoomInfo || (() => null);

    this.client = null;
    this._myId = makeClientId();
    this.isHost = false;
    this.isPublic = false;
    this.roomCode = null;
    this.slotLabel = null;
    this.clients = new Map(); // peerId -> { lastSeen }
    this.heartbeatId = null;
    this.publicAnnounceId = null;
    this.hostConn = null; // compatibility flag ({ open: true }) for game.js
  }

  get myPeerId() {
    return this._myId;
  }

  _roomTopic(sub) {
    return `${TOPIC_ROOT}/room/${this.roomCode}/${sub}`;
  }

  _publicTopic(code) {
    return `${TOPIC_ROOT}/public/${code}`;
  }

  _publish(topic, obj, opts = {}) {
    if (!this.client || !this.client.connected) return;
    try {
      const payload = obj === '' ? '' : JSON.stringify(obj, (_k, v) => (
        typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v
      ));
      this.client.publish(topic, payload, { qos: 0, ...opts });
    } catch {}
  }

  async createPublicRoom() {
    // Check which public slots are currently active and pick the first free one
    const active = await this.scanPublicRooms();
    const used = new Set(active.map((r) => r.code));
    const freeSlot = PUBLIC_SLOTS.find((s) => !used.has(s.code));
    if (!freeSlot) {
      throw new Error('Tutte e 6 le stanze pubbliche sono già attive! Entra in una di esse o crea una stanza privata.');
    }
    const res = await this.createRoom(0, freeSlot.code, freeSlot.label);
    return { ...res, isPublic: true, slotLabel: freeSlot.label };
  }

  async createRoom(_attempt = 0, fixedCode = null, slotLabel = null) {
    this.disconnect();
    this._myId = makeClientId();
    this.isHost = true;
    this.isPublic = Boolean(fixedCode);
    this.roomCode = (fixedCode || generateRoomCode(4)).toUpperCase();
    this.slotLabel = slotLabel || `🍾 Stanza ${this.roomCode}`;

    this.onStatus('🔄 Apertura baracca online...');
    const client = await connectMqttBroker(0);
    this.client = client;

    client.subscribe(this._roomTopic('to-host'));

    client.on('message', (_topic, buf) => {
      let env;
      try { env = JSON.parse(buf.toString()); } catch { return; }
      if (!env || !env.from || !env.data) return;

      const peerId = env.from;
      const isNew = !this.clients.has(peerId);
      this.clients.set(peerId, { lastSeen: Date.now() });

      if (env.data.type === '__LEAVE') {
        this.clients.delete(peerId);
        this.onPeerLeave(peerId);
        return;
      }
      if (isNew) this.onPeerJoin(peerId);
      if (env.data.type === '__PING') {
        if (env.data.t) this.sendToPeer(peerId, { type: '__PONG', t: env.data.t });
        return;
      }
      this.onMessage(peerId, env.data);
    });

    client.on('reconnect', () => {
      this.onStatus('🟡 Riconnessione in corso...');
    });
    client.on('connect', () => {
      client.subscribe(this._roomTopic('to-host'));
      this.onStatus(this.isPublic
        ? `🌐 Baracca PUBBLICA (${this.roomCode}) attiva!`
        : `🟢 Baracca attiva (${this.roomCode}) — ${this.clients.size + 1} disp.`);
    });

    // Host heartbeat + stale client cleanup
    this.heartbeatId = setInterval(() => {
      this.broadcast({ type: '__HOST_PING' });
      const now = Date.now();
      for (const [pid, meta] of this.clients.entries()) {
        if (now - meta.lastSeen > 36000) {
          this.clients.delete(pid);
          this.onPeerLeave(pid);
        }
      }
    }, 4500);

    // If public room, announce live room info every 4s AND reply instantly to any public-query scan!
    if (this.isPublic) {
      const announce = () => {
        const info = this.getRoomInfo();
        if (!info) return;
        this._publish(
          this._publicTopic(this.roomCode),
          { code: this.roomCode, label: this.slotLabel, ...info, ts: Date.now() },
          { retain: true }
        );
      };
      const queryTopic = `${TOPIC_ROOT}/public-query`;
      client.subscribe(queryTopic);
      client.on('message', (topic) => {
        if (topic === queryTopic) announce();
      });
      client.on('connect', () => {
        client.subscribe(queryTopic);
      });
      setTimeout(announce, 250);
      this.publicAnnounceId = setInterval(announce, 4000);
    }

    this.onStatus(this.isPublic
      ? `🌐 Baracca PUBBLICA (${this.roomCode}) attiva!`
      : '🟢 Baracca attiva (Host) — 1 dispositivo');

    return { roomCode: this.roomCode, peerId: this._myId, isPublic: this.isPublic };
  }

  async scanPublicRooms() {
    const client = await connectMqttBroker(0);
    return new Promise((resolve) => {
      const found = new Map();
      client.subscribe(`${TOPIC_ROOT}/public/+`, () => {
        // Ask all active public hosts to reply immediately!
        try { client.publish(`${TOPIC_ROOT}/public-query`, '1', { qos: 0 }); } catch {}
      });

      client.on('message', (_topic, buf) => {
        const raw = buf.toString().trim();
        if (!raw) return;
        try {
          const data = JSON.parse(raw);
          if (data && data.code && data.ts && Date.now() - data.ts < 30000) {
            found.set(data.code, data);
          }
        } catch {}
      });

      setTimeout(() => {
        try { client.end(true); } catch {}
        resolve(Array.from(found.values()).sort((a, b) => a.code.localeCompare(b.code)));
      }, 1500);
    });
  }

  async joinRoom(code) {
    this.disconnect();
    this._myId = makeClientId();
    this.isHost = false;
    this.roomCode = code.trim().toUpperCase();
    this.isPublic = PUBLIC_SLOTS.some((s) => s.code === this.roomCode);

    this.onStatus(`🔄 Connessione alla stanza ${this.roomCode}...`);
    const client = await connectMqttBroker(0);
    this.client = client;
    this.hostConn = { open: true };

    const bcastTopic = this._roomTopic('broadcast');
    const directTopic = this._roomTopic(`to/${this._myId}`);
    client.subscribe([bcastTopic, directTopic]);

    client.on('message', (_topic, buf) => {
      let env;
      try { env = JSON.parse(buf.toString()); } catch { return; }
      if (!env || !env.data) return;
      if (env.data.type === '__HOST_PING') return;
      if (env.data.type === '__PONG' && env.data.t) {
        const rtt = Math.max(1, Date.now() - env.data.t);
        const dot = rtt < 120 ? '🟢' : rtt < 260 ? '🟡' : '🔴';
        this.onStatus(`${dot} Connesso a ${this.roomCode} (${rtt} ms)`);
        return;
      }
      if (env.data.type === '__HOST_CLOSED') {
        this.onStatus('🔴 Il Boss ha chiuso la baracca.');
        this.onPeerLeave('host');
        return;
      }
      this.onMessage('host', env.data);
    });

    client.on('reconnect', () => {
      this.onStatus('🟡 Riconnessione in corso...');
    });
    let hasConnectedOnce = false;
    client.on('connect', () => {
      client.subscribe([bcastTopic, directTopic]);
      this.onStatus(`🟢 Connesso alla baracca ${this.roomCode}`);
      if (hasConnectedOnce) {
        // Auto-resync state after temporary 4G/Wi-Fi drop!
        this.sendToHost({ type: '__SYNC_REQ' });
      }
      hasConnectedOnce = true;
    });

    // Also request instant state sync when returning from background/WhatsApp on mobile
    this._visHandler = () => {
      if (!document.hidden && this.client && this.client.connected && !this.isHost) {
        this.sendToHost({ type: '__SYNC_REQ' });
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._visHandler);
    }

    this.heartbeatId = setInterval(() => {
      this.sendToHost({ type: '__PING', t: Date.now() });
    }, 4500);

    this.onStatus(`🟢 Connesso alla baracca ${this.roomCode}`);
    return { roomCode: this.roomCode, peerId: this._myId };
  }

  kickPeer(peerId) {
    this.sendToPeer(peerId, { type: 'REJECT', reason: 'Sei stato rimosso dalla baracca dal Boss.' });
    this.clients.delete(peerId);
  }

  sendToHost(payload) {
    if (!this.roomCode) return;
    this._publish(this._roomTopic('to-host'), { from: this._myId, data: payload });
  }

  sendToPeer(peerId, payload) {
    if (!this.roomCode || !peerId) return;
    this._publish(this._roomTopic(`to/${peerId}`), { data: payload });
  }

  broadcast(payload) {
    if (!this.roomCode) return;
    this._publish(this._roomTopic('broadcast'), { data: payload });
  }

  disconnect() {
    if (this.heartbeatId) {
      clearInterval(this.heartbeatId);
      this.heartbeatId = null;
    }
    if (this.publicAnnounceId) {
      clearInterval(this.publicAnnounceId);
      this.publicAnnounceId = null;
    }
    if (this._visHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._visHandler);
      this._visHandler = null;
    }
    if (this.client && this.roomCode) {
      if (this.isHost) {
        this.broadcast({ type: '__HOST_CLOSED' });
        if (this.isPublic) {
          this._publish(this._publicTopic(this.roomCode), '', { retain: true });
        }
      } else {
        this.sendToHost({ type: '__LEAVE' });
      }
      const c = this.client;
      setTimeout(() => { try { c.end(true); } catch {} }, 120);
    }
    this.client = null;
    this.hostConn = null;
    this.clients.clear();
    this.roomCode = null;
    this.slotLabel = null;
    this.isHost = false;
    this.isPublic = false;
  }
}
