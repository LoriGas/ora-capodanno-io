import * as THREE from 'three';
import { sfx } from './audio.js';

export const MINIGAMES = [
  {
    id: 'bumper_3d',
    title: 'Autoscontro 3D',
    icon: '💥',
    duration: 24,
    desc: 'PIATTAFORMA GHIACCIATA! Spintona gli amici giù dal bordo mentre il cerchio si restringe sempre più!'
  },
  {
    id: 'crown_3d',
    title: 'Ruba la Corona 3D',
    icon: '👑',
    duration: 24,
    desc: 'PRENDI LA CORONA! Usa le pedane turbo e 💥 SPINTA! per raggiungere il leader e rubargli la corona d\'oro!'
  },
  {
    id: 'hot_potato_3d',
    title: 'Patata Bollente 3D',
    icon: '💣',
    duration: 26,
    desc: 'MICCIA SEMPRE PIÙ CORTA! Scappa o usa 💥 SPINTA! per passare la bomba infuocata prima che esploda!'
  },
  {
    id: 'hex_fall_3d',
    title: 'Pavimento che Crolla 3D',
    icon: '🌈',
    duration: 24,
    desc: 'STILE FALL GUYS! Le mattonelle crollano sempre più in fretta: taglia la strada agli altri e usa 🦘 SALTA!'
  },
  {
    id: 'gold_rush_3d',
    title: 'Rissa per l\'Oro 3D',
    icon: '🪙',
    duration: 22,
    desc: 'LOTTA PER I MEGA-DIAMANTI (+10)! Spintona via i rivali ed evita le bombe rosse che esplodono nell\'arena!'
  },
  {
    id: 'race_pvp_3d',
    title: 'Gara Drift PvP 3D',
    icon: '🏎️',
    duration: 22,
    desc: 'AUTOSTRADA NEON 3D! Schiva i coni rossi, concatena le pedane Nitro e batti tutti sul traguardo!'
  },
  {
    id: 'jump_club_3d',
    title: 'Jump Club 3D',
    icon: '🎡',
    duration: 25,
    desc: 'STILE FALL GUYS! Salta la barra verde rotante evitando anche la barra rosa superiore: velocità crescente!'
  },
  {
    id: 'color_match_3d',
    title: 'Colore Giusto 3D',
    icon: '🚨',
    duration: 26,
    desc: 'STILE MARIO PARTY! Corri sull\'isola del colore salvo e usa 💥 SPINTA! per buttare i rivali nella lava!'
  },
  {
    id: 'red_light_3d',
    title: '1-2-3 Stella 3D',
    icon: '🚦',
    duration: 24,
    desc: 'VERDE = CORRI! GIALLO = PREPARATI! ROSSO = FERMO O I LASER DEL ROBOT GIGANTE TI FULMINANO!'
  },
  {
    id: 'fall_gauntlet_3d',
    title: 'Corsa Pendoli 3D',
    icon: '🌊',
    duration: 24,
    desc: 'PERCORSO FALL GUYS! Schiva pendoli giganti, salta le barre rotanti e prendi i turbo azzurri!'
  },
  {
    id: 'shock_drop_3d',
    title: 'Onde Shock 3D',
    icon: '⚡',
    duration: 24,
    desc: 'TORRE TESLA 3D! Salta le onde elettriche doppie con 🦘 SALTA! mentre la frequenza aumenta!'
  },
  {
    id: 'snowball_3d',
    title: 'Palle di Fuoco 3D',
    icon: '🔥',
    duration: 24,
    desc: 'DODGEBALL 3D! Spara palle infuocate (+8 pt) e prendi gli orbi d\'oro per attivare il TRIPLO SPARO!'
  },
  {
    id: 'treasure_brawl_3d',
    title: 'Spacca-Forzieri 3D',
    icon: '🎁',
    duration: 24,
    desc: 'SPACCA I FORZIERI D\'ORO! Usa 💥 SPACCA! per far piovere monete ed evita i forzieri-trappola rossi!'
  },
  {
    id: 'tilt_platform_3d',
    title: 'Tavola Ballerina 3D',
    icon: '🌪️',
    duration: 24,
    desc: 'INCLINAZIONE ESTREMA! Resisti sulla piattaforma che si inclina, schiva le sfere rotolanti e spintona i rivali!'
  }
];

export function pickRandomMinigame(lastId) {
  const pool = MINIGAMES.filter((m) => m.id !== lastId);
  return pool[Math.floor(Math.random() * pool.length)] || MINIGAMES[0];
}

export function simulateBotScore() {
  return 25 + Math.floor(Math.random() * 45);
}

// ============================================================
// PROCEDURAL CANVAS TEXTURES (CRISP, GLOSSY, ZERO EXTERNAL FILES)
// ============================================================
const textureCache = new Map();

function getCheckerTexture(c1, c2, repeat = 6) {
  const key = `chk_${c1}_${c2}_${repeat}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = c2;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  textureCache.set(key, tex);
  return tex;
}

function getRoadTexture() {
  if (textureCache.has('road')) return textureCache.get('road');
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1d1735';
  ctx.fillRect(0, 0, 256, 512);
  // Subtle asphalt grain
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 180; i++) {
    ctx.fillRect((i * 73) % 256, (i * 137) % 512, 3, 6);
  }
  // Lane dashes
  ctx.fillStyle = '#ffd60a';
  for (let y = 20; y < 512; y += 84) {
    ctx.fillRect(82, y, 6, 44);
    ctx.fillRect(168, y, 6, 44);
  }
  // Neon side lines
  ctx.fillStyle = '#00f5d4';
  ctx.fillRect(6, 0, 6, 512);
  ctx.fillRect(244, 0, 6, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 22);
  textureCache.set('road', tex);
  return tex;
}

function getLavaTexture() {
  if (textureCache.has('lava')) return textureCache.get('lava');
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8c0d00';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 24; i++) {
    const x = (i * 67) % 256;
    const y = (i * 113) % 256;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 36);
    g.addColorStop(0, '#ffd60a');
    g.addColorStop(0.5, '#ff4d00');
    g.addColorStop(1, 'rgba(140,13,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 36, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  textureCache.set('lava', tex);
  return tex;
}

// ============================================================
// SHARED THREE.JS SCENE WITH REAL SHADOWS, SKYBOX & CAMERA SHAKE
// ============================================================
function createScene3D(arenaEl, { bg = 0x11032b, fogDensity = 0.013, fov = 54 } = {}) {
  let rect = arenaEl.getBoundingClientRect();
  let W = Math.max(1, rect.width || 360);
  let H = Math.max(1, rect.height || 520);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  if (fogDensity > 0) scene.fog = new THREE.FogExp2(bg, fogDensity);

  const calcFov = (w, h) => (w > h ? Math.max(40, fov - 8) : fov);
  const camera = new THREE.PerspectiveCamera(calcFov(W, H), W / H, 0.1, 180);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  arenaEl.appendChild(renderer.domElement);

  const handleResize = () => {
    const r = arenaEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width;
    H = r.height;
    camera.aspect = W / H;
    camera.fov = calcFov(W, H);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(arenaEl);
  window.addEventListener('orientationchange', handleResize);

  // Studio-grade 3-point festive lighting + soft shadows
  scene.add(new THREE.HemisphereLight(0xfff5ff, 0x240b4c, 1.15));

  const sun = new THREE.DirectionalLight(0xfff4d6, 1.5);
  sun.position.set(10, 22, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 512;
  sun.shadow.mapSize.height = 512;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 65;
  const d = 19;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.001;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x00f5d4, 0.75);
  rim.position.set(-12, 8, -10);
  scene.add(rim);

  // Festive 3D background starfield + floating neon rings!
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(180 * 3);
  for (let i = 0; i < 180; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = 26 + Math.random() * 28;
    starPos[i * 3] = Math.cos(a) * rad;
    starPos[i * 3 + 1] = (Math.random() - 0.35) * 32;
    starPos[i * 3 + 2] = Math.sin(a) * rad - 8;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const bgStars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffe89c, size: 0.36 }));
  scene.add(bgStars);

  // Camera shake support
  let shakeMag = 0;
  function triggerShake(mag = 0.45) {
    shakeMag = Math.max(shakeMag, mag);
  }
  function renderWithShake(dt) {
    bgStars.rotation.y += dt * 0.04;
    if (shakeMag > 0.02) {
      const ox = camera.position.x;
      const oy = camera.position.y;
      camera.position.x += (Math.random() - 0.5) * shakeMag;
      camera.position.y += (Math.random() - 0.5) * shakeMag;
      renderer.render(scene, camera);
      camera.position.x = ox;
      camera.position.y = oy;
      shakeMag = Math.max(0, shakeMag - dt * 2.2);
    } else {
      renderer.render(scene, camera);
    }
  }

  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:12;';
  arenaEl.appendChild(overlay);

  const cdWrap = document.createElement('div');
  cdWrap.className = 'mg-countdown-overlay';
  const cdNum = document.createElement('div');
  cdNum.className = 'mg-countdown-num';
  cdWrap.appendChild(cdNum);
  overlay.appendChild(cdWrap);

  let cdRemaining = 2.0;
  let lastCdStep = -1;
  function tickCountdown(dt) {
    if (cdRemaining <= 0) return false;
    cdRemaining -= dt;
    const step = cdRemaining > 1.35 ? 3 : cdRemaining > 0.7 ? 2 : cdRemaining > 0.08 ? 1 : 0;
    if (step !== lastCdStep) {
      lastCdStep = step;
      cdNum.textContent = step > 0 ? String(step) : 'VIA! 🚀';
      cdNum.style.animation = 'none';
      void cdNum.offsetWidth;
      cdNum.style.animation = 'popIn 0.22s ease-out';
      if (step > 0) sfx.click();
      else { sfx.horn(); sfx.vibrate(28); }
    }
    if (cdRemaining <= 0) {
      cdWrap.style.display = 'none';
      return false;
    }
    return true;
  }

  function showBanner(text, color = '#ffd60a') {
    const tag = document.createElement('div');
    tag.textContent = text;
    tag.style.cssText = `
      position:absolute;left:50%;top:22%;transform:translate(-50%,-50%);
      font-family:Bangers,Fredoka,sans-serif;font-size:2rem;letter-spacing:0.06em;
      color:${color};text-shadow:3px 3px 0 #090314;white-space:nowrap;
      transition:transform 0.6s ease-out,opacity 0.6s ease-out;
    `;
    overlay.appendChild(tag);
    requestAnimationFrame(() => {
      tag.style.transform = 'translate(-50%, -95px) scale(1.12)';
      tag.style.opacity = '0';
    });
    setTimeout(() => tag.remove(), 620);
  }

  const hudPill = document.createElement('div');
  hudPill.className = 'mg-hud-pill hidden';
  arenaEl.appendChild(hudPill);
  function setHudPill(text, bgCss = '#ffd60a', colorCss = '#090314') {
    if (!text) { hudPill.classList.add('hidden'); return; }
    hudPill.classList.remove('hidden');
    hudPill.textContent = text;
    hudPill.style.background = bgCss;
    hudPill.style.color = colorCss;
  }

  const specPill = document.createElement('div');
  specPill.className = 'mg-spectator-pill hidden';
  specPill.textContent = '👻 ELIMINATO! SPETTATORE — Guarda il finale!';
  arenaEl.appendChild(specPill);
  function setSpectator(isOut) {
    specPill.classList.toggle('hidden', !isOut);
  }

  const labels = new Map();
  function updateLabel(id, name, isMe, worldPos, visible = true) {
    let el = labels.get(id);
    if (!el) {
      el = document.createElement('div');
      el.textContent = isMe ? `★ ${name}` : name;
      el.style.cssText = `
        position:absolute;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:900;
        background:${isMe ? '#ffd60a' : 'rgba(14,4,34,0.82)'};
        color:${isMe ? '#090314' : '#ffffff'};
        border:2px solid #090314;transform:translate(-50%,-100%);white-space:nowrap;
      `;
      overlay.appendChild(el);
      labels.set(id, el);
    }
    if (!visible) { el.style.display = 'none'; return; }
    const v = worldPos.clone();
    v.y += 1.78;
    v.project(camera);
    if (v.z > 1) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.style.left = `${(v.x * 0.5 + 0.5) * W}px`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * H}px`;
  }

  // Celebratory 1.0s finish freeze so everyone sees the final explosion/winner!
  let finishing = false;
  function scheduleFinish(bannerText, callback) {
    if (finishing) return;
    finishing = true;
    if (bannerText) showBanner(bannerText, '#ffd60a');
    sfx.fanfare();
    setTimeout(callback, 950);
  }

  function dispose() {
    resizeObserver.disconnect();
    window.removeEventListener('orientationchange', handleResize);
    renderer.dispose();
    if (renderer.domElement.parentElement) renderer.domElement.remove();
    if (overlay.parentElement) overlay.remove();
    if (hudPill.parentElement) hudPill.remove();
    if (specPill.parentElement) specPill.remove();
  }

  return {
    scene, camera, renderer, canvas: renderer.domElement,
    tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake,
    isFinishing: () => finishing, scheduleFinish, dispose
  };
}

// ============================================================
// MULTI-TOUCH ON-SCREEN VIRTUAL JOYSTICK + KEYBOARD SUPPORT
// ============================================================
function createTouchGamepad(arenaEl, {
  showJoystick = true,
  horizontalOnly = false,
  actionLabel = null,
  actionStyle = '',
  onInput = () => {},
  onAction = () => {}
} = {}) {
  const cleanups = [];
  let actionBtnEl = null;
  let joyZoneEl = null;

  const keys = new Set();
  const syncKeys = () => {
    let kx = 0, ky = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) kx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) kx += 1;
    if (!horizontalOnly) {
      if (keys.has('ArrowUp') || keys.has('KeyW')) ky -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) ky += 1;
    }
    const len = Math.hypot(kx, ky);
    if (len > 1) { kx /= len; ky /= len; }
    onInput(kx, ky);
  };
  const onKeyDown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
      keys.add(e.code); syncKeys();
    } else if (e.code === 'Space' && actionLabel) {
      e.preventDefault(); onAction();
    }
  };
  const onKeyUp = (e) => { if (keys.delete(e.code)) syncKeys(); };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  cleanups.push(() => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); });

  if (showJoystick) {
    const zone = document.createElement('div');
    joyZoneEl = zone;
    zone.className = 'touch-joy-zone';
    zone.innerHTML = `
      <div class="touch-joy-base">
        <div class="touch-joy-arrows">
          ${horizontalOnly ? '' : '<span class="ja-u">▲</span><span class="ja-d">▼</span>'}
          <span class="ja-l">◄</span>
          <span class="ja-r">►</span>
        </div>
        <div class="touch-joy-knob"></div>
      </div>
    `;
    arenaEl.appendChild(zone);
    const knob = zone.querySelector('.touch-joy-knob');

    let activePointerId = null;
    const maxR = 40;

    const updateStick = (clientX, clientY) => {
      const r = zone.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = clientX - cx;
      let dy = horizontalOnly ? 0 : clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      onInput(dx / maxR, dy / maxR);
    };

    const onDown = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      zone.setPointerCapture?.(e.pointerId);
      updateStick(e.clientX, e.clientY);
    };
    const onMove = (e) => { if (e.pointerId === activePointerId) { e.preventDefault(); updateStick(e.clientX, e.clientY); } };
    const onUp = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      knob.style.transform = 'translate(0px, 0px)';
      onInput(0, 0);
    };

    zone.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    cleanups.push(() => {
      zone.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (zone.parentElement) zone.remove();
    });
  }

  if (actionLabel) {
    actionBtnEl = document.createElement('button');
    actionBtnEl.className = `touch-action-btn ${actionStyle}`;
    actionBtnEl.textContent = actionLabel;
    const onAct = (e) => { e.preventDefault(); e.stopPropagation(); onAction(); };
    actionBtnEl.addEventListener('pointerdown', onAct);
    arenaEl.appendChild(actionBtnEl);
    cleanups.push(() => {
      actionBtnEl.removeEventListener('pointerdown', onAct);
      if (actionBtnEl.parentElement) actionBtnEl.remove();
    });
  }

  return {
    setActionCooling(isCooling) { if (actionBtnEl) actionBtnEl.classList.toggle('cooling', isCooling); },
    setVisible(vis) {
      if (joyZoneEl) joyZoneEl.style.display = vis ? '' : 'none';
      if (actionBtnEl) actionBtnEl.style.display = vis ? '' : 'none';
    },
    destroy() { cleanups.forEach((fn) => fn()); }
  };
}

class Particles3D {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.geo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  }

  burst(pos, color = 0xffd60a, count = 16, speed = 8.5) {
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.85, roughness: 0.15 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geo, mat);
      m.position.copy(pos);
      const v = new THREE.Vector3(
        (Math.random() - 0.5) * speed * 2,
        Math.random() * speed * 1.5,
        (Math.random() - 0.5) * speed * 2
      );
      this.scene.add(m);
      this.list.push({ mesh: m, vel: v, life: 0.52 + Math.random() * 0.28 });
    }
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.list.splice(i, 1);
      } else {
        p.vel.y -= 19 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += 10 * dt;
        p.mesh.rotation.y += 8 * dt;
        p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.75));
      }
    }
  }
}

function colorToHex(cssColor) {
  return new THREE.Color(cssColor || '#ffd60a').getHex();
}

// Dynamically expands playable arena & camera framing when 7–12 players join!
function getArenaScale(playerCount) {
  if (playerCount <= 6) return 1.0;
  return Math.min(1.36, 1.0 + (playerCount - 6) * 0.06);
}

// ============================================================
// UPGRADED GLOSSY 3D CHARACTER & SUPER-CAR MODELS (WITH SHADOWS!)
// ============================================================
function buildFighter3D(colorHex, isMe = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.18, metalness: 0.22 });

  // Glowing bumper halo
  const bumper = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.16, 12, 24),
    new THREE.MeshStandardMaterial({
      color: isMe ? 0xffd60a : 0xffffff,
      emissive: isMe ? 0xaa6600 : 0x111122,
      roughness: 0.2,
      metalness: 0.5
    })
  );
  bumper.rotation.x = Math.PI / 2;
  bumper.position.y = 0.22;
  bumper.castShadow = true;
  g.add(bumper);

  // Cute round glossy character body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.64, 20, 16), bodyMat);
  body.position.y = 0.64;
  body.castShadow = true;
  g.add(body);

  // Cute eyes + rosy cheeks
  const eyeW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1 });
  const eyeB = new THREE.MeshStandardMaterial({ color: 0x090314, roughness: 0.1 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff6b9d });
  [-0.21, 0.21].forEach((ex) => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), eyeW);
    w.position.set(ex, 0.74, 0.53);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeB);
    p.position.set(ex, 0.74, 0.65);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), cheekMat);
    ch.position.set(ex * 1.65, 0.58, 0.5);
    g.add(w, p, ch);
  });

  // Festive party hat + glowing pom-pom
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.64, 12),
    new THREE.MeshStandardMaterial({ color: isMe ? 0x00f5d4 : 0xff006e, emissive: isMe ? 0x004433 : 0x330011, roughness: 0.22 })
  );
  hat.position.y = 1.44;
  hat.castShadow = true;
  const pom = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 })
  );
  pom.position.y = 1.78;
  g.add(hat, pom);

  // Glowing golden downward arrow + floor halo for YOUR own character so you never lose yourself!
  if (isMe) {
    const pointer = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.45, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd60a })
    );
    pointer.rotation.x = Math.PI;
    pointer.position.y = 2.45;
    pointer.name = 'meArrow';
    g.add(pointer);

    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.94, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd60a, side: THREE.DoubleSide })
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.04;
    g.add(floorRing);
  }

  return g;
}

function buildCar3D(colorHex, isMe = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.2, metalness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x120e24, roughness: 0.5 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.8, roughness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x003333, roughness: 0.08, metalness: 0.85 });

  // Main sleek chassis + aerodynamic nose
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 2.55), bodyMat);
  base.position.y = 0.36;
  base.castShadow = true;
  g.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.42, 1.15), glassMat);
  cabin.position.set(0, 0.74, 0.12);
  cabin.castShadow = true;
  g.add(cabin);

  // Rear racing spoiler
  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.12, 0.36),
    new THREE.MeshStandardMaterial({ color: isMe ? 0xffd60a : 0xffffff, emissive: isMe ? 0x664400 : 0x111111 })
  );
  wing.position.set(0, 0.9, 1.12);
  wing.castShadow = true;
  g.add(wing);

  // Neon underglow & nitro flame for player
  if (isMe) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 8), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    flame.rotation.x = Math.PI / 2;
    flame.position.set(0, 0.36, 1.72);
    flame.name = 'flame';
    g.add(flame);
  }

  // Wheels with gold rims
  const wGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.24, 12); wGeo.rotateZ(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.26, 8); rGeo.rotateZ(Math.PI / 2);
  [[-0.74, 0.28, -0.78], [0.74, 0.28, -0.78], [-0.74, 0.28, 0.78], [0.74, 0.28, 0.78]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wGeo, darkMat);
    const rim = new THREE.Mesh(rGeo, rimMat);
    w.position.set(x, y, z);
    rim.position.set(x, y, z);
    g.add(w, rim);
  });

  // Glowing taillights
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
  [-0.44, 0.44].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat);
    tl.position.set(tx, 0.42, 1.28);
    g.add(tl);
  });

  return g;
}

// ============================================================
// MASTER PVP MINIGAME LAUNCHER
// ============================================================
export function runPvPMinigame(mgId, arenaEl, config) {
  const {
    players, myPlayerId, isAuthority = true, addArcadeRivals = false,
    onSendInput, onBroadcastSnap, onTimer, onScore, onFinish
  } = config;

  arenaEl.innerHTML = '';

  let roster = players.map((p) => ({ ...p }));
  // Only add extra AI rivals in solo Arcade practice mode, never in synced multiplayer matches!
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

  switch (mgId) {
    case 'bumper_3d': handle.cleanup = startArenaPvP(arenaEl, 'bumper_3d', ctxObj); break;
    case 'crown_3d': handle.cleanup = startArenaPvP(arenaEl, 'crown_3d', ctxObj); break;
    case 'hot_potato_3d': handle.cleanup = startArenaPvP(arenaEl, 'hot_potato_3d', ctxObj); break;
    case 'hex_fall_3d': handle.cleanup = startHexFall3D(arenaEl, ctxObj); break;
    case 'gold_rush_3d': handle.cleanup = startArenaPvP(arenaEl, 'gold_rush_3d', ctxObj); break;
    case 'race_pvp_3d': handle.cleanup = startRacePvP3D(arenaEl, ctxObj); break;
    case 'jump_club_3d': handle.cleanup = startJumpClub3D(arenaEl, ctxObj); break;
    case 'color_match_3d': handle.cleanup = startColorMatch3D(arenaEl, ctxObj); break;
    case 'red_light_3d': handle.cleanup = startRedLight3D(arenaEl, ctxObj); break;
    case 'fall_gauntlet_3d': handle.cleanup = startFallGauntlet3D(arenaEl, ctxObj); break;
    case 'shock_drop_3d': handle.cleanup = startShockDrop3D(arenaEl, ctxObj); break;
    case 'snowball_3d': handle.cleanup = startSnowball3D(arenaEl, ctxObj); break;
    case 'treasure_brawl_3d': handle.cleanup = startTreasureBrawl3D(arenaEl, ctxObj); break;
    case 'tilt_platform_3d': handle.cleanup = startTiltPlatform3D(arenaEl, ctxObj); break;
    default: handle.cleanup = startArenaPvP(arenaEl, 'bumper_3d', ctxObj);
  }

  return handle;
}

// ============================================================
// 1-4. ARENA PVP: BUMPER / CROWN / HOT POTATO / GOLD RUSH
// ============================================================
function startArenaPvP(arenaEl, variant, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.013, fov: 52 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.8);

  const baseRadius = 8.6 * s;
  let arenaRadius = baseRadius;

  const floorTex = variant === 'bumper_3d'
    ? getCheckerTexture('#243b8c', '#1b2c6b', 6)
    : getCheckerTexture('#2c1259', '#200b42', 6);

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius, baseRadius * 0.94, 1.2, 40),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: variant === 'bumper_3d' ? 0.18 : 0.35, metalness: 0.2 })
  );
  platform.position.y = -0.6;
  platform.receiveShadow = true;
  scene.add(platform);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(baseRadius, 0.24, 12, 44),
    new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0xff006e, emissiveIntensity: 0.9 })
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.04;
  scene.add(rimRing);

  // Boost pads for Crown mode!
  const boostPads = [];
  if (variant === 'crown_3d') {
    const bpGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.08, 16);
    const bpMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const br = 4.6 * s;
    [[br, 0], [-br, 0], [0, br], [0, -br]].forEach(([bx, bz]) => {
      const m = new THREE.Mesh(bpGeo, bpMat);
      m.position.set(bx, 0.05, bz);
      scene.add(m);
      boostPads.push({ x: bx, z: bz });
    });
  }

  const crownMesh = new THREE.Group();
  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.16, 10, 18),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700, metalness: 0.85, roughness: 0.12 })
  );
  crownRing.rotation.x = Math.PI / 2;
  const crownLight = new THREE.PointLight(0xffd60a, 2.2, 7);
  crownMesh.add(crownRing, crownLight);
  crownMesh.visible = variant === 'crown_3d';
  crownMesh.position.set(0, 1.2, 0);
  scene.add(crownMesh);

  const bombMesh = new THREE.Group();
  const bombBall = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 16), new THREE.MeshStandardMaterial({ color: 0x151120, emissive: 0xaa0015, roughness: 0.25 }));
  const bombSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), new THREE.MeshBasicMaterial({ color: 0xffd60a }));
  bombSpark.position.y = 0.76;
  const bombLight = new THREE.PointLight(0xff2a55, 3.0, 8);
  bombMesh.add(bombBall, bombSpark, bombLight);
  bombMesh.visible = variant === 'hot_potato_3d';
  scene.add(bombMesh);

  const fighters = roster.map((p, idx) => {
    const angle = (idx / roster.length) * Math.PI * 2;
    const r = Math.min(5.2, baseRadius * 0.6);
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vz: 0,
      alive: true, score: 0, dashCd: 0, boost: 0, lastHitBy: null
    };
  });

  let crownHolder = null;
  let crownStealCd = 0;
  let bombHolder = variant === 'hot_potato_3d' ? fighters[Math.floor(Math.random() * fighters.length)].id : null;
  let bombTimer = 5.6;
  let bombPassCd = 0;

  const drops = [];
  const coinGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.18, 14); coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x664400, metalness: 0.8 });
  const gemGeo = new THREE.OctahedronGeometry(0.75);
  const gemMat = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x008877, metalness: 0.6 });
  const badGeo = new THREE.DodecahedronGeometry(0.65);
  const badMat = new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x990015 });
  let dropAcc = 0;

  let myInput = { ix: 0, iz: 0, dash: false };
  const duration = variant === 'hot_potato_3d' ? 26 : variant === 'gold_rush_3d' ? 22 : 24;
  let timeLeft = duration;
  let elapsed = 0;
  let feverShown = false;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '💥 SPINTA!',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.dash(); sfx.vibrate(18); }
  });

  function cleanup() {
    stopped = true;
    cancelAnimationFrame(rafId);
    gamepad.destroy();
    dispose();
  }

  function finishArena() {
    cleanup();
    const scoresMap = {};
    fighters.forEach((f) => { scoresMap[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, scoresMap);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting && !isFinishing()) {
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      const isFever = timeLeft <= 9;
      if (isFever && !feverShown) {
        feverShown = true;
        showBanner('🔥 ULTIMI SECONDI! FEVER!', '#ff006e');
        sfx.star();
      }

      if (!isAuthority) {
        netAcc += dt;
        // Send immediately on dash press for zero-lag mobile response!
        if (netAcc >= 0.045 || myInput.dash) {
          netAcc = 0;
          onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash });
          myInput.dash = false;
        }
        const snap = getSnapshot();
        if (snap) {
          arenaRadius = snap.r ?? baseRadius;
          crownHolder = snap.ch ?? null;
          bombHolder = snap.bh ?? null;
          bombTimer = snap.bt ?? 5;
          if (variant === 'gold_rush_3d' && Array.isArray(snap.d)) {
            while (drops.length > snap.d.length) scene.remove(drops.pop().mesh);
            snap.d.forEach((sd, idx) => {
              const [dx, dz, kind] = sd;
              if (!drops[idx]) {
                const m = new THREE.Mesh(
                  kind === 'gem' ? gemGeo : kind === 'bomb' ? badGeo : coinGeo,
                  kind === 'gem' ? gemMat : kind === 'bomb' ? badMat : coinMat
                );
                scene.add(m);
                drops.push({ mesh: m, pts: kind === 'gem' ? 10 : kind === 'bomb' ? -5 : 2, kind });
              }
              drops[idx].mesh.position.set(dx, 0.85, dz);
            });
          }
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5;
              const nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt);
              f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx;
              f.y += (sf.y - f.y) * 0.5;
              f.z = nz;
              f.alive = sf.a;
              f.score = sf.s;
            }
          }
        }
      } else {
        if (variant === 'bumper_3d' && elapsed > 1.8) {
          const shrinkFrac = Math.min(1, (elapsed - 1.8) / (duration - 2.0));
          arenaRadius = Math.max(3.1 * s, baseRadius - shrinkFrac * (5.5 * s));
        }

        if (crownStealCd > 0) crownStealCd -= dt;
        if (bombPassCd > 0) bombPassCd -= dt;

        if (variant === 'hot_potato_3d' && bombHolder) {
          bombTimer -= dt;
          if (bombTimer <= 0) {
            const victim = fighters.find((f) => f.id === bombHolder && f.alive);
            if (victim) {
              victim.alive = false;
              triggerShake(0.65);
              fx.burst(victim.mesh.position, 0xff006e, 28, 14);
              showBanner(`💥 ${victim.name} ESPLOSO!`, '#ff3b5c');
              sfx.boom();
              sfx.vibrate([70, 30, 70]);
            }
            const survivors = fighters.filter((f) => f.alive);
            survivors.forEach((s) => { s.score += 12; });
            if (survivors.length <= 1) {
              if (survivors[0]) survivors[0].score += 20;
              scheduleFinish(survivors[0] ? `🏆 VINCE ${survivors[0].name}!` : '🏁 FINE!', finishArena);
              return;
            }
            bombHolder = survivors[Math.floor(Math.random() * survivors.length)].id;
            bombTimer = Math.max(3.2, 5.2 - (roster.length - survivors.length) * 0.45);
          }
        }

        if (variant === 'gold_rush_3d') {
          dropAcc += dt;
          const maxDrops = Math.round(13 * s);
          if (dropAcc >= (isFever ? 0.25 : 0.34) && drops.length < maxDrops) {
            dropAcc = 0;
            const r = Math.random();
            const kind = r < 0.22 ? 'bomb' : r > 0.76 ? 'gem' : 'coin';
            const a = Math.random() * Math.PI * 2;
            const dist = Math.random() * (arenaRadius - 1.5);
            const mesh = new THREE.Mesh(
              kind === 'gem' ? gemGeo : kind === 'bomb' ? badGeo : coinGeo,
              kind === 'gem' ? gemMat : kind === 'bomb' ? badMat : coinMat
            );
            mesh.position.set(Math.cos(a) * dist, 0.85, Math.sin(a) * dist);
            mesh.castShadow = true;
            scene.add(mesh);
            drops.push({ mesh, pts: kind === 'gem' ? 10 : kind === 'bomb' ? -5 : 2, kind });
          }
        }

        scoreAcc += dt;
        const tickSurvival = scoreAcc >= 0.25;
        if (tickSurvival) scoreAcc = 0;

        for (const f of fighters) {
          if (!f.alive) { f.y -= 18 * dt; continue; }
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.boost > 0) f.boost -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);

          if (tickSurvival) {
            if (variant === 'bumper_3d' || variant === 'hot_potato_3d') f.score += 1;
            if (variant === 'crown_3d' && crownHolder === f.id) f.score += isFever ? 4 : 2;
          }

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) {
            ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false;
          } else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            let goalX = 0, goalZ = 0;
            if (variant === 'crown_3d') {
              if (crownHolder === f.id) {
                let near = null, nearD = 999;
                for (const o of fighters) {
                  if (o !== f && o.alive) {
                    const d = Math.hypot(o.x - f.x, o.z - f.z);
                    if (d < nearD) { nearD = d; near = o; }
                  }
                }
                if (near) { goalX = f.x + (f.x - near.x); goalZ = f.z + (f.z - near.z); }
              } else if (crownHolder) {
                const t = fighters.find((x) => x.id === crownHolder);
                if (t) { goalX = t.x; goalZ = t.z; wantDash = Math.hypot(t.x - f.x, t.z - f.z) < 3.1; }
              }
            } else if (variant === 'hot_potato_3d') {
              if (bombHolder === f.id) {
                let best = null, bestD = 999;
                for (const o of fighters) {
                  if (o !== f && o.alive) {
                    const d = Math.hypot(o.x - f.x, o.z - f.z);
                    if (d < bestD) { bestD = d; best = o; }
                  }
                }
                if (best) { goalX = best.x; goalZ = best.z; wantDash = bestD < 3.0; }
              } else {
                const bh = fighters.find((x) => x.id === bombHolder);
                if (bh) { goalX = f.x + (f.x - bh.x); goalZ = f.z + (f.z - bh.z); }
              }
            } else if (variant === 'gold_rush_3d' && drops.length > 0) {
              let best = null, bestD = 999;
              for (const d of drops) {
                if (d.kind === 'bomb') continue;
                const dist = Math.hypot(d.mesh.position.x - f.x, d.mesh.position.z - f.z) - (d.kind === 'gem' ? 3 : 0);
                if (dist < bestD) { bestD = dist; best = d; }
              }
              if (best) { goalX = best.mesh.position.x; goalZ = best.mesh.position.z; wantDash = best.kind === 'gem' && bestD < 3.5; }
            } else {
              // Aggressive bumper AI: hunt players near the edge!
              if (Math.hypot(f.x, f.z) > arenaRadius * 0.68) { goalX = 0; goalZ = 0; }
              else {
                let best = null, bestScore = -999;
                for (const o of fighters) {
                  if (o !== f && o.alive) {
                    const edgeRisk = Math.hypot(o.x, o.z);
                    const d = Math.hypot(o.x - f.x, o.z - f.z);
                    const sc = edgeRisk * 1.4 - d;
                    if (sc > bestScore) { bestScore = sc; best = o; }
                  }
                }
                if (best) { goalX = best.x; goalZ = best.z; wantDash = Math.hypot(best.x - f.x, best.z - f.z) < 3.1; }
              }
            }
            const dx = goalX - f.x, dz = goalZ - f.z;
            const d = Math.hypot(dx, dz) || 1;
            ix = (dx / d) * 0.92;
            iz = (dz / d) * 0.92;
          }

          let speedMult = f.boost > 0 ? 1.45 : 1;
          if (variant === 'crown_3d' && crownHolder === f.id) speedMult *= 0.93;
          if (variant === 'hot_potato_3d' && bombHolder === f.id) speedMult *= 1.18;

          const accel = (variant === 'bumper_3d' ? 24 : 29) * speedMult;
          f.vx += ix * accel * dt;
          f.vz += iz * accel * dt;

          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 0.95;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 13;
            f.vz += dz * 13;
            fx.burst(f.mesh.position, 0x00f5d4, 9, 7);
          }

          const damp = variant === 'bumper_3d' ? 0.945 : 0.87;
          f.vx *= Math.pow(damp, dt * 60);
          f.vz *= Math.pow(damp, dt * 60);
          f.x += f.vx * dt;
          f.z += f.vz * dt;

          for (const bp of boostPads) {
            if (Math.hypot(f.x - bp.x, f.z - bp.z) < 1.2 && f.boost <= 0.1) {
              f.boost = 1.4;
              fx.burst(f.mesh.position, 0x00f5d4, 8, 6);
              if (f.isMe) { sfx.coin(); sfx.vibrate(15); }
            }
          }

          const distC = Math.hypot(f.x, f.z);
          if (variant === 'bumper_3d') {
            if (distC > arenaRadius + 0.32) {
              f.alive = false;
              triggerShake(0.45);
              if (f.lastHitBy) {
                const killer = fighters.find((k) => k.id === f.lastHitBy);
                if (killer) killer.score += 15;
              }
              fx.burst(f.mesh.position, 0xff006e, 20, 10);
              showBanner(`💥 ${f.name} VOLA FUORI!`, '#ff006e');
              sfx.bad();
            }
          } else if (distC > arenaRadius - 0.7) {
            const nx = f.x / distC, nz = f.z / distC;
            f.x = nx * (arenaRadius - 0.7);
            f.z = nz * (arenaRadius - 0.7);
            f.vx *= -0.5; f.vz *= -0.5;
          }

          if (variant === 'crown_3d' && !crownHolder && distC < 1.35) {
            crownHolder = f.id;
            crownStealCd = 0.85;
            fx.burst(f.mesh.position, 0xffd60a, 18, 9);
            showBanner(`👑 ${f.name} HA LA CORONA!`, '#ffd60a');
            sfx.star();
          }

          if (variant === 'gold_rush_3d') {
            for (let di = drops.length - 1; di >= 0; di--) {
              const dr = drops[di];
              if (Math.hypot(f.x - dr.mesh.position.x, f.z - dr.mesh.position.z) < 1.35) {
                f.score = Math.max(0, f.score + dr.pts);
                fx.burst(dr.mesh.position, dr.kind === 'gem' ? 0x00f5d4 : dr.kind === 'bomb' ? 0xff3b5c : 0xffd60a, 12, 8);
                if (dr.kind === 'bomb') {
                  f.vx *= -1.6; f.vz *= -1.6;
                  if (f.isMe) { triggerShake(0.5); showBanner('💣 BOMBA -5!', '#ff3b5c'); sfx.bad(); sfx.vibrate(45); }
                } else if (f.isMe) {
                  if (dr.kind === 'gem') { showBanner('💎 MEGA +10!', '#00f5d4'); sfx.star(); }
                  else sfx.coin();
                  sfx.vibrate(14);
                }
                scene.remove(dr.mesh);
                drops.splice(di, 1);
              }
            }
          }
        }

        // High-impact PvP Collisions
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 1.45 && dist > 0.001) {
              const nx = dx / dist, nz = dz / dist;
              const overlap = 1.45 - dist;
              a.x -= nx * overlap * 0.5; a.z -= nz * overlap * 0.5;
              b.x += nx * overlap * 0.5; b.z += nz * overlap * 0.5;

              const feverMult = isFever ? 1.35 : 1;
              const knock = (variant === 'bumper_3d' ? 9.5 : 6.2) * feverMult;
              const spA = Math.hypot(a.vx, a.vz), spB = Math.hypot(b.vx, b.vz);
              a.vx -= nx * (knock + spB * 0.5); a.vz -= nz * (knock + spB * 0.5);
              b.vx += nx * (knock + spA * 0.5); b.vz += nz * (knock + spA * 0.5);
              a.lastHitBy = b.id; b.lastHitBy = a.id;

              fx.burst(new THREE.Vector3((a.x + b.x) / 2, 0.6, (a.z + b.z) / 2), 0xffd60a, 10, 7);
              if (a.isMe || b.isMe) { triggerShake(0.28); sfx.click(); sfx.vibrate(20); }

              if (variant === 'crown_3d' && crownStealCd <= 0) {
                if (crownHolder === a.id) { crownHolder = b.id; crownStealCd = 0.85; showBanner(`👑 ${b.name} RUBA LA CORONA!`, '#ffd60a'); sfx.star(); }
                else if (crownHolder === b.id) { crownHolder = a.id; crownStealCd = 0.85; showBanner(`👑 ${a.name} RUBA LA CORONA!`, '#ffd60a'); sfx.star(); }
              }
              if (variant === 'hot_potato_3d' && bombPassCd <= 0) {
                if (bombHolder === a.id) { bombHolder = b.id; bombPassCd = 0.65; showBanner(`💣 BOMBA A ${b.name}!`, '#ff3b5c'); sfx.coin(); }
                else if (bombHolder === b.id) { bombHolder = a.id; bombPassCd = 0.65; showBanner(`💣 BOMBA A ${a.name}!`, '#ff3b5c'); sfx.coin(); }
              }
            }
          }
        }

        if (variant === 'bumper_3d') {
          const alive = fighters.filter((f) => f.alive);
          if (alive.length <= 1) {
            if (alive[0]) alive[0].score += 20;
            scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishArena);
            return;
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            r: arenaRadius, ch: crownHolder, bh: bombHolder, bt: bombTimer,
            d: variant === 'gold_rush_3d' ? drops.map((d) => [d.mesh.position.x, d.mesh.position.z, d.kind]) : undefined,
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    if (variant === 'hot_potato_3d') {
      const h = fighters.find((f) => f.id === bombHolder && f.alive);
      if (h) setHudPill(`💣 ${h.name}: ${bombTimer.toFixed(1)}s`, bombTimer < 2 ? '#ff3b5c' : '#ffd60a', bombTimer < 2 ? '#fff' : '#090314');
    } else if (variant === 'crown_3d') {
      const h = fighters.find((f) => f.id === crownHolder && f.alive);
      setHudPill(h ? `👑 LEADER: ${h.name}` : '👑 PRENDI LA CORONA AL CENTRO!', '#ffd60a', '#090314');
    } else if (variant === 'bumper_3d') {
      const aliveCount = fighters.filter((f) => f.alive).length;
      setHudPill(`💥 IN VITA: ${aliveCount} / ${fighters.length}`, '#ff006e', '#ffffff');
    } else if (variant === 'gold_rush_3d') {
      const top = [...fighters].sort((a, b) => b.score - a.score)[0];
      if (top) setHudPill(`🪙 LEADER: ${top.name} (${Math.round(top.score)})`, '#ffd60a', '#090314');
    }

    const scaleR = arenaRadius / baseRadius;
    platform.scale.set(scaleR, 1, scaleR);
    rimRing.scale.set(scaleR, scaleR, 1);

    for (const dr of drops) {
      dr.mesh.rotation.y += 4.2 * dt;
      dr.mesh.position.y = 0.85 + Math.sin(ts * 0.006 + dr.mesh.position.x) * 0.16;
    }

    for (const f of fighters) {
      const sp = Math.hypot(f.vx, f.vz);
      const bob = f.alive && sp > 0.5 ? Math.abs(Math.sin(ts * 0.015 + f.x)) * 0.12 : 0;
      f.mesh.position.set(f.x, f.y + bob, f.z);
      if (sp > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) {
        onScore(Math.round(f.score));
        setSpectator(!f.alive);
        gamepad.setVisible(f.alive);
        const arrow = f.mesh.getObjectByName('meArrow');
        if (arrow) arrow.position.y = 2.45 + Math.sin(ts * 0.008) * 0.2;
      }
    }

    if (variant === 'crown_3d') {
      const h = fighters.find((f) => f.id === crownHolder && f.alive);
      if (h) crownMesh.position.set(h.x, h.y + 2.15, h.z);
      else crownMesh.position.set(0, 1.15 + Math.sin(ts * 0.005) * 0.25, 0);
      crownMesh.rotation.y += 3.5 * dt;
    }

    if (variant === 'hot_potato_3d') {
      const h = fighters.find((f) => f.id === bombHolder && f.alive);
      if (h) {
        bombMesh.visible = true;
        bombMesh.position.set(h.x, h.y + 2.2, h.z);
        const pulse = 1 + Math.sin(ts * (0.016 + (6 - bombTimer) * 0.007)) * 0.28;
        bombMesh.scale.setScalar(pulse);
        bombLight.intensity = 2 + Math.sin(ts * 0.025) * 2;
      } else bombMesh.visible = false;
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      const winner = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(winner ? `🏆 VINCE ${winner.name}!` : '🏁 TEMPO SCADUTO!', finishArena);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 5. HEX FALL 3D (Escalating Crack Speed + Smart Cutting Bots!)
// ============================================================
function startHexFall3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x0e0324, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const gridN = roster.length <= 6 ? 7 : roster.length <= 9 ? 8 : 9;
  const s = gridN / 7;
  camera.position.set(0, 17 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const tileSize = 1.95;
  const half = ((gridN - 1) * tileSize) / 2;
  const tiles = [];
  const tileGeo = new THREE.BoxGeometry(tileSize - 0.14, 0.48, tileSize - 0.14);
  const palette = [0x00f5d4, 0xff006e, 0xffd60a, 0x9ef01a, 0xc77dff];

  for (let r = 0; r < gridN; r++) {
    for (let c = 0; c < gridN; c++) {
      const col = palette[(r + c) % palette.length];
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.22, roughness: 0.2, metalness: 0.25 });
      const mesh = new THREE.Mesh(tileGeo, mat);
      const x = c * tileSize - half;
      const z = r * tileSize - half;
      mesh.position.set(x, -0.25, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      tiles.push({ idx: tiles.length, mesh, x, z, state: 0, timer: 0 });
    }
  }

  const fighters = roster.map((p, idx) => {
    const angle = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(angle) * 4.2, 0, Math.sin(angle) * 4.2);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0, alive: true, score: 0
    };
  });

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let elapsed = 0;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '🦘 SALTA!',
    actionStyle: 'jump-style',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.step(); sfx.vibrate(14); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishHex() {
    cleanup();
    const scoresMap = {};
    fighters.forEach((f) => { scoresMap[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, scoresMap);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting) {
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          (snap.t || []).forEach((st, idx) => { if (tiles[idx]) tiles[idx].state = st; });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.y += (sf.y - f.y) * 0.45; f.z += (sf.z - f.z) * 0.45; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const t of tiles) {
          if (t.state === 1) {
            t.timer -= dt;
            if (t.timer <= 0) t.state = 2;
          }
        }

        const crackTime = Math.max(0.46, 0.85 - elapsed * 0.018);

        for (const f of fighters) {
          if (!f.alive) { f.y -= 18 * dt; continue; }
          if (tick) f.score += 2;

          let ix = 0, iz = 0, wantJump = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantJump = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantJump = ri.dash; ri.dash = false; }
          } else {
            let best = null, bestD = 999;
            for (const t of tiles) {
              if (t.state === 0) {
                const d = Math.hypot(t.x - f.x, t.z - f.z);
                if (d < bestD && d > 0.65) { bestD = d; best = t; }
              }
            }
            if (best) {
              const dx = best.x - f.x, dz = best.z - f.z, len = Math.hypot(dx, dz) || 1;
              ix = (dx / len) * 0.9; iz = (dz / len) * 0.9;
              if (bestD > 2.25 && f.y <= 0.05) wantJump = true;
            }
          }

          f.vx = ix * 6.8;
          f.vz = iz * 6.8;
          f.x += f.vx * dt;
          f.z += f.vz * dt;

          if (wantJump && f.y <= 0.05) { f.vy = 10.6; fx.burst(f.mesh.position, 0x00f5d4, 6, 4); }
          f.vy -= 26 * dt;
          f.y += f.vy * dt;

          if (f.y <= 0) {
            let standing = false;
            for (const t of tiles) {
              if (t.state < 2 && Math.abs(f.x - t.x) < tileSize * 0.52 && Math.abs(f.z - t.z) < tileSize * 0.52) {
                standing = true;
                if (elapsed > 0.9 && t.state === 0) { t.state = 1; t.timer = crackTime; }
              }
            }
            if (standing) { f.y = 0; f.vy = 0; }
            else {
              f.alive = false;
              fx.burst(f.mesh.position, 0xff006e, 16, 8);
              showBanner(`🕳️ ${f.name} È CADUTO!`, '#ff3b5c');
              sfx.bad();
            }
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          finishHex();
          return;
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            t: tiles.map((t) => t.state),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    for (const t of tiles) {
      if (t.state === 1) {
        t.mesh.material.emissive.setHex(0xff0022);
        t.mesh.material.emissiveIntensity = 0.9;
        t.mesh.position.y = -0.25 + (Math.random() - 0.5) * 0.1;
      } else if (t.state === 2) {
        t.mesh.position.y -= 17 * dt;
        if (t.mesh.position.y < -12) t.mesh.visible = false;
      }
    }

    const aliveHex = fighters.filter((f) => f.alive).length;
    setHudPill(`🌈 IN VITA: ${aliveHex} / ${fighters.length}`, '#9ef01a', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      if (Math.hypot(f.vx, f.vz) > 0.2) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) {
        onScore(Math.round(f.score));
        setSpectator(!f.alive);
        gamepad.setVisible(f.alive);
      }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishHex(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 6. RACE PVP 3D (Textured Neon Highway, FOV Nitro & Smart Bots!)
// ============================================================
function startRacePvP3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x0e0324, fogDensity: 0.015, fov: 62 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const roadW = 12 * s;
  const trackLen = 320;

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(roadW, trackLen + 60),
    new THREE.MeshStandardMaterial({ map: getRoadTexture(), roughness: 0.75 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.z = -trackLen / 2;
  road.receiveShadow = true;
  scene.add(road);

  const railMat = new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0xff006e, emissiveIntensity: 0.8 });
  const rL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, trackLen + 60), railMat);
  rL.position.set(-roadW / 2 - 0.2, 0.28, -trackLen / 2);
  const rR = rL.clone();
  rR.position.x = roadW / 2 + 0.2;
  scene.add(rL, rR);

  // Neon roadside light arches
  const archGeo = new THREE.TorusGeometry(6.8, 0.16, 8, 22, Math.PI);
  const archMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  for (let z = -30; z > -trackLen; z -= 40) {
    const a = new THREE.Mesh(archGeo, archMat);
    a.position.set(0, 0, z);
    scene.add(a);
  }

  const finishArch = new THREE.Mesh(
    new THREE.TorusGeometry(6.4, 0.42, 12, 26, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 })
  );
  finishArch.position.set(0, 0, -trackLen);
  scene.add(finishArch);

  const pads = [];
  const cones = [];
  const padGeo = new THREE.PlaneGeometry(2.1, 3.2);
  const padMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  const coneGeo = new THREE.ConeGeometry(0.58, 1.25, 10);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x770015 });

  for (let z = -22; z > -trackLen + 20; z -= 20) {
    const seed = Math.sin(z * 0.37) * 43758.5453;
    const frac = seed - Math.floor(seed);
    const px = (frac - 0.5) * (roadW - 3.6);
    const m = new THREE.Mesh(padGeo, padMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(px, 0.05, z);
    scene.add(m);
    pads.push({ x: px, z });

    const cx = (px > 0 ? -1 : 1) * (1.0 + frac * 3.4);
    const cm = new THREE.Mesh(coneGeo, coneMat);
    cm.position.set(cx, 0.62, z - 9);
    cm.castShadow = true;
    scene.add(cm);
    cones.push({ x: cx, z: z - 9 });
  }

  const racers = roster.map((p, idx) => {
    const isMe = p.id === myPlayerId;
    const mesh = buildCar3D(colorToHex(p.color), isMe);
    const x = ((idx % 4) - 1.5) * 2.5;
    const z = Math.floor(idx / 4) * 3.5;
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    return { id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh, x, z, speed: 14, boost: 0, slow: 0, score: 0 };
  });

  let mySteer = 0;
  let timeLeft = 22;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    horizontalOnly: true,
    onInput: (ix) => { mySteer = ix; }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishRace() {
    cleanup();
    const scoresMap = {};
    racers.forEach((r) => { scoresMap[r.id] = Math.round(r.score); });
    const me = racers.find((r) => r.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, scoresMap);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.05) { netAcc = 0; onSendInput({ ix: mySteer, iz: 0 }); }
        const snap = getSnapshot();
        if (snap) {
          for (const sf of snap.f || []) {
            const r = racers.find((x) => x.id === sf.id);
            if (r) { r.x += (sf.x - r.x) * 0.45; r.z += (sf.z - r.z) * 0.45; r.score = sf.s; }
          }
        }
      } else {
        for (const r of racers) {
          if (r.boost > 0) r.boost -= dt;
          if (r.slow > 0) r.slow -= dt;

          let steer = 0;
          if (r.id === myPlayerId) steer = mySteer;
          else if (!r.isBot) {
            const ri = remoteInputs.get(r.id);
            if (ri) steer = ri.ix;
          } else {
            const coneAhead = cones.find((c) => c.z < r.z && c.z > r.z - 14 && Math.abs(c.x - r.x) < 1.6);
            if (coneAhead) steer = coneAhead.x > r.x ? -1 : 1;
            else {
              const ahead = pads.find((p) => p.z < r.z && p.z > r.z - 26);
              if (ahead) steer = Math.max(-1, Math.min(1, (ahead.x - r.x) * 0.55));
            }
          }

          r.x = Math.max(-roadW / 2 + 1, Math.min(roadW / 2 - 1, r.x + steer * 12 * dt));
          r.mesh.rotation.z = -steer * 0.14;

          for (const p of pads) {
            if (Math.abs(r.x - p.x) < 1.4 && Math.abs(r.z - p.z) < 1.9 && r.boost <= 0.1) {
              r.boost = 1.6;
              fx.burst(r.mesh.position, 0x00f5d4, 12, 8);
              if (r.isMe) { showBanner('⚡ NITRO!', '#00f5d4'); sfx.star(); sfx.vibrate(22); }
            }
          }

          for (const c of cones) {
            if (Math.abs(r.x - c.x) < 1.15 && Math.abs(r.z - c.z) < 1.35 && r.slow <= 0) {
              r.slow = 0.65; r.boost = 0;
              fx.burst(r.mesh.position, 0xff3b5c, 12, 7);
              if (r.isMe) { triggerShake(0.45); showBanner('🚧 CONO!', '#ff3b5c'); sfx.bad(); sfx.vibrate(35); }
            }
          }

          const baseSp = r.isBot ? 15.2 : 16.0;
          r.speed = r.slow > 0 ? baseSp * 0.52 : r.boost > 0 ? baseSp * 1.62 : baseSp;
          r.z -= r.speed * dt;
          r.score = Math.max(0, Math.round(-r.z));

          if (r.z <= -trackLen) {
            r.score += 35;
            finishRace();
            return;
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({ f: racers.map((r) => ({ id: r.id, x: r.x, z: r.z, s: r.score })) });
        }
      }
    }

    const sorted = [...racers].sort((a, b) => a.z - b.z);
    const me = racers.find((r) => r.isMe) || racers[0];
    const myRank = sorted.findIndex((r) => r.id === me.id) + 1;
    setHudPill(`🏎️ POSIZIONE: ${myRank}° / ${racers.length}`, myRank === 1 ? '#ffd60a' : '#00f5d4', '#090314');

    const flame = me.mesh.getObjectByName('flame');
    if (flame) flame.scale.setScalar(me.boost > 0 ? 1.7 : 0.75 + Math.random() * 0.25);

    camera.fov += ((me.boost > 0 ? 74 : 62) - camera.fov) * dt * 6;
    camera.updateProjectionMatrix();
    camera.position.set(me.x * 0.45, 5.2, me.z + 8.5);
    camera.lookAt(me.x * 0.3, 0.8, me.z - 12);

    for (const r of racers) {
      r.mesh.position.set(r.x, 0, r.z);
      updateLabel(r.id, r.name, r.isMe, r.mesh.position, true);
      if (r.isMe) onScore(Math.round(r.score));
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishRace(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 7. JUMP CLUB 3D (BOTH Beams Collide + Faster Escalation!)
// ============================================================
function startJumpClub3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 15.5 * s, 14.5 * s);
  camera.lookAt(0, 0.5, 0.5);

  const outerR = 8.2 * s;
  const innerR = 2.1;

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR, outerR * 0.96, 1.1, 40),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#2e1466', '#1e0b45', 6), roughness: 0.3 })
  );
  platform.position.y = -0.55;
  platform.receiveShadow = true;
  scene.add(platform);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR, innerR * 1.1, 3.4, 20),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x664400, metalness: 0.6 })
  );
  hub.position.y = 1.7;
  hub.castShadow = true;
  scene.add(hub);

  const lowerPivot = new THREE.Group();
  const lowerBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, outerR * 2.05, 12),
    new THREE.MeshStandardMaterial({ color: 0x9ef01a, emissive: 0x44aa00, roughness: 0.2 })
  );
  lowerBeam.rotation.z = Math.PI / 2;
  lowerBeam.position.y = 0.52;
  lowerBeam.castShadow = true;
  lowerPivot.add(lowerBeam);
  scene.add(lowerPivot);

  const upperPivot = new THREE.Group();
  const upperBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, outerR * 1.05, 12),
    new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0x990044, roughness: 0.2 })
  );
  upperBeam.rotation.z = Math.PI / 2;
  upperBeam.position.set(outerR * 0.5, 1.55, 0);
  upperBeam.castShadow = true;
  upperPivot.add(upperBeam);
  scene.add(upperPivot);

  const myShadow = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.72, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd60a, side: THREE.DoubleSide })
  );
  myShadow.rotation.x = -Math.PI / 2;
  myShadow.position.y = 0.03;
  scene.add(myShadow);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0, alive: true, score: 0
    };
  });

  let lowerAngle = 0.4;
  let upperAngle = 1.8;
  let beamSpeed = 1.25;
  let elapsed = 0;
  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 25;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '🦘 SALTA!',
    actionStyle: 'jump-style',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.step(); sfx.vibrate(14); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          lowerAngle = snap.la ?? lowerAngle;
          upperAngle = snap.ua ?? upperAngle;
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.y += (sf.y - f.y) * 0.45; f.z += (sf.z - f.z) * 0.45; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        elapsed += dt;
        beamSpeed = Math.min(3.35, beamSpeed + dt * 0.095);
        lowerAngle += beamSpeed * dt;
        upperAngle -= beamSpeed * 0.55 * dt;

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        const bx = Math.cos(-lowerAngle), bz = Math.sin(-lowerAngle);
        const ux = Math.cos(-upperAngle), uz = Math.sin(-upperAngle);

        for (const f of fighters) {
          if (!f.alive) { f.x += f.vx * dt; f.z += f.vz * dt; f.vy -= 22 * dt; f.y += f.vy * dt; continue; }
          if (tick) f.score += 2;

          let ix = 0, iz = 0, wantJump = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantJump = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantJump = ri.dash; ri.dash = false; }
          } else {
            const perpDist = Math.abs(f.x * (-bz) + f.z * bx);
            if (perpDist < 1.4 && f.y <= 0.05 && Math.random() > 0.1) wantJump = true;
            const r = Math.hypot(f.x, f.z) || 1;
            if (r < 3.6 || r > 6.6) { ix = ((f.x / r) * 5.2 - f.x) * 0.5; iz = ((f.z / r) * 5.2 - f.z) * 0.5; }
          }

          f.x += ix * 6.2 * dt;
          f.z += iz * 6.2 * dt;

          const r = Math.hypot(f.x, f.z) || 0.01;
          if (r < innerR + 0.65) { f.x = (f.x / r) * (innerR + 0.65); f.z = (f.z / r) * (innerR + 0.65); }
          else if (r > outerR - 0.5) { f.x = (f.x / r) * (outerR - 0.5); f.z = (f.z / r) * (outerR - 0.5); }

          if (wantJump && f.y <= 0.05) { f.vy = 12.6; fx.burst(f.mesh.position, 0x9ef01a, 6, 4); }
          f.vy -= 28 * dt;
          f.y = Math.max(0, f.y + f.vy * dt);
          if (f.y === 0) f.vy = 0;

          const hitLower = Math.abs(f.x * (-bz) + f.z * bx) < 0.7 && f.y < 0.8;
          const dotUpper = f.x * ux + f.z * uz;
          const hitUpper = dotUpper > 0 && Math.abs(f.x * (-uz) + f.z * ux) < 0.72 && f.y > 0.5 && f.y < 2.1;

          if (elapsed > 1.1 && (hitLower || hitUpper)) {
            f.alive = false;
            f.vx = (f.x / r) * 15;
            f.vz = (f.z / r) * 15;
            f.vy = 8.5;
            triggerShake(0.4);
            fx.burst(f.mesh.position, 0xff006e, 20, 11);
            showBanner(`💥 ${f.name} SPAZZATO VIA!`, '#ff006e');
            sfx.bad();
            if (f.isMe) sfx.vibrate(65);
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          finishGame();
          return;
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            la: lowerAngle, ua: upperAngle,
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    lowerPivot.rotation.y = lowerAngle;
    upperPivot.rotation.y = upperAngle;

    const aliveJc = fighters.filter((f) => f.alive).length;
    setHudPill(`🎡 IN VITA: ${aliveJc} / ${fighters.length}`, '#9ef01a', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) {
        onScore(Math.round(f.score));
        setSpectator(!f.alive);
        gamepad.setVisible(f.alive);
        myShadow.visible = f.alive;
        myShadow.position.set(f.x, 0.03, f.z);
      }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 8. COLORE GIUSTO 3D (Molten Animated Lava + Tighter Rounds!)
// ============================================================
function startColorMatch3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x20041c, fogDensity: 0.012, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const lavaTex = getLavaTexture();
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(54 * s, 54 * s), new THREE.MeshBasicMaterial({ map: lavaTex }));
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = -4.5;
  scene.add(lava);

  const colorDefs = [
    { name: 'ROSSO', hex: 0xff2a55, css: '#ff2a55' },
    { name: 'BLU', hex: 0x00bbf9, css: '#00bbf9' },
    { name: 'GIALLO', hex: 0xffd60a, css: '#ffd60a' },
    { name: 'VERDE', hex: 0x38e58d, css: '#38e58d' },
    { name: 'VIOLA', hex: 0xc77dff, css: '#c77dff' },
    { name: 'ARANCIONE', hex: 0xff7b00, css: '#ff7b00' }
  ];

  const padR = 2.5 * s;
  const pads = colorDefs.map((cd, idx) => {
    const a = (idx / 6) * Math.PI * 2;
    const x = Math.cos(a) * (5.0 * s);
    const z = Math.sin(a) * (5.0 * s);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(padR, padR * 0.95, 1.0, 6),
      new THREE.MeshStandardMaterial({ color: cd.hex, emissive: cd.hex, emissiveIntensity: 0.25, roughness: 0.22, metalness: 0.2 })
    );
    mesh.position.set(x, -0.5, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return { idx, ...cd, x, z, mesh };
  });

  const fighters = roster.map((p, idx) => {
    const pad = pads[idx % pads.length];
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(pad.x + (Math.random() - 0.5), 0, pad.z + (Math.random() - 0.5));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vz: 0, dashCd: 0, alive: true, score: 0
    };
  });

  let phase = 'choose';
  let safeIdx = Math.floor(Math.random() * 6);
  let phaseTimer = 3.2;
  let roundNum = 1;
  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 26;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '💥 SPINTA!',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.dash(); sfx.vibrate(18); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    lavaTex.offset.x += dt * 0.08;
    lavaTex.offset.y += dt * 0.05;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          safeIdx = snap.si ?? safeIdx; phase = snap.ph ?? phase; phaseTimer = snap.pt ?? phaseTimer;
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.y += (sf.y - f.y) * 0.45; f.z += (sf.z - f.z) * 0.45; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        phaseTimer -= dt;
        if (phase === 'choose' && phaseTimer <= 0) {
          phase = 'drop';
          phaseTimer = 1.45;
          triggerShake(0.4);
          sfx.bad();
          const sp = pads[safeIdx];
          for (const f of fighters) {
            if (!f.alive) continue;
            if (Math.hypot(f.x - sp.x, f.z - sp.z) > padR + 0.1) {
              f.alive = false;
              fx.burst(f.mesh.position, 0xff3b5c, 16, 8);
              showBanner(`🌋 ${f.name} NELLA LAVA!`, '#ff3b5c');
            } else {
              f.score += 12;
              fx.burst(f.mesh.position, 0xffd60a, 10, 6);
            }
          }
          const alive = fighters.filter((f) => f.alive);
          if (alive.length <= 1) {
            if (alive[0]) alive[0].score += 18;
            finishGame();
            return;
          }
        } else if (phase === 'drop' && phaseTimer <= 0) {
          roundNum++;
          phase = 'choose';
          safeIdx = Math.floor(Math.random() * 6);
          phaseTimer = Math.max(1.45, 3.2 - roundNum * 0.35);
          sfx.coin();
        }

        const safePad = pads[safeIdx];
        for (const f of fighters) {
          if (!f.alive) { f.y -= 18 * dt; continue; }
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            const dx = safePad.x - f.x, dz = safePad.z - f.z, d = Math.hypot(dx, dz) || 1;
            if (d > 0.6) { ix = (dx / d) * 0.92; iz = (dz / d) * 0.92; }
            else if (phaseTimer < 0.7) wantDash = true; // shove rivals on the safe tile!
          }

          f.vx += (ix * 8.6 - f.vx) * Math.min(1, dt * 10);
          f.vz += (iz * 8.6 - f.vz) * Math.min(1, dt * 10);

          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 1.05;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 12; f.vz += dz * 12;
            fx.burst(f.mesh.position, 0x00f5d4, 7, 5);
          }

          const lim = 7.6 * s;
          f.x = Math.max(-lim, Math.min(lim, f.x + f.vx * dt));
          f.z = Math.max(-lim, Math.min(lim, f.z + f.vz * dt));
        }

        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.38 && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              a.vx -= nx * 7.0; a.vz -= nz * 7.0;
              b.vx += nx * 7.0; b.vz += nz * 7.0;
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            si: safeIdx, ph: phase, pt: phaseTimer,
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    const sp = pads[safeIdx];
    setHudPill(
      phase === 'choose' ? `CORRI SUL ${sp.name}! (${phaseTimer.toFixed(1)}s)` : `🌋 CROLLO! SALVI SUL ${sp.name}!`,
      sp.css, '#090314'
    );

    pads.forEach((p, idx) => {
      const warnShake = phase === 'choose' && phaseTimer < 0.5 && idx !== safeIdx ? (Math.random() - 0.5) * 0.14 : 0;
      const targetY = phase === 'drop' && idx !== safeIdx ? -5.5 : -0.5 + warnShake;
      p.mesh.position.y += (targetY - p.mesh.position.y) * Math.min(1, dt * 11);
    });

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) {
        onScore(Math.round(f.score));
        setSpectator(!f.alive);
        gamepad.setVisible(f.alive);
      }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 9. 1-2-3 STELLA 3D (Laser Eyes + Textured Courtyard + Tricky Rhythms!)
// ============================================================
function startRedLight3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.012, fov: 56 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const finishZ = -28;
  const startZ = 10;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16 * s, 46),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#271754', '#1d1042', 8), roughness: 0.7 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -9;
  floor.receiveShadow = true;
  scene.add(floor);

  const finishLine = new THREE.Mesh(new THREE.PlaneGeometry(16 * s, 1.3), new THREE.MeshBasicMaterial({ color: 0xffd60a }));
  finishLine.rotation.x = -Math.PI / 2;
  finishLine.position.set(0, 0.04, finishZ);
  scene.add(finishLine);

  const robot = new THREE.Group();
  const rHead = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3.4), new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.6, roughness: 0.2 }));
  rHead.position.y = 3.2;
  rHead.castShadow = true;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38e58d });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), eyeMat);
  const e2 = e1.clone();
  e1.position.set(-0.75, 3.4, 1.7);
  e2.position.set(0.75, 3.4, 1.7);
  const robotLight = new THREE.PointLight(0x38e58d, 2.5, 18);
  robotLight.position.set(0, 3.4, 2.5);
  robot.add(rHead, e1, e2, robotLight);
  robot.position.set(0, 0, finishZ - 3.2);
  scene.add(robot);

  const fighters = roster.map((p, idx) => {
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    const x = ((idx / Math.max(1, roster.length - 1)) - 0.5) * 12.2;
    const z = startZ + (idx % 2) * 1.45;
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    return { id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh, x, z, score: 0, finished: false };
  });

  let lightState = 'green';
  let switchTimer = 2.0;
  let holdingRun = false;
  let timeLeft = 24;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const runBtn = document.createElement('button');
  runBtn.className = 'touch-hold-center';
  runBtn.textContent = '🏃 TIENI PREMUTO PER CORRERE!';
  const onDown = (e) => { e.preventDefault(); holdingRun = true; runBtn.classList.add('holding'); };
  const onUp = () => { holdingRun = false; runBtn.classList.remove('holding'); };
  const onKeyD = (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { holdingRun = true; runBtn.classList.add('holding'); } };
  const onKeyU = (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { holdingRun = false; runBtn.classList.remove('holding'); } };
  runBtn.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKeyD);
  window.addEventListener('keyup', onKeyU);
  arenaEl.appendChild(runBtn);

  function cleanup() {
    stopped = true;
    cancelAnimationFrame(rafId);
    runBtn.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKeyD);
    window.removeEventListener('keyup', onKeyU);
    if (runBtn.parentElement) runBtn.remove();
    dispose();
  }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.05) { netAcc = 0; onSendInput({ ix: 0, iz: holdingRun ? -1 : 0 }); }
        const snap = getSnapshot();
        if (snap) {
          lightState = snap.ls ?? lightState;
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.z += (sf.z - f.z) * 0.45; f.score = sf.s; }
          }
        }
      } else {
        switchTimer -= dt;
        if (switchTimer <= 0) {
          if (lightState === 'green') { lightState = 'yellow'; switchTimer = 0.52; sfx.click(); }
          else if (lightState === 'yellow') { lightState = 'red'; switchTimer = 1.2 + Math.random() * 1.2; sfx.bad(); }
          else { lightState = 'green'; switchTimer = 1.1 + Math.random() * 1.6; sfx.coin(); }
        }

        for (const f of fighters) {
          if (f.finished) continue;
          let run = false;
          if (f.id === myPlayerId) run = holdingRun;
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            run = Boolean(ri && ri.iz < -0.2);
          } else {
            run = lightState === 'green' || (lightState === 'yellow' && Math.random() < 0.4);
          }

          if (run) {
            if (lightState === 'red') {
              f.z = Math.min(startZ, f.z + 10.5);
              fx.burst(f.mesh.position, 0xff006e, 16, 10);
              showBanner(`⚡ ${f.name} FULMINATO!`, '#ff3b5c');
              sfx.bad();
              if (f.isMe) { triggerShake(0.5); sfx.vibrate(55); }
            } else {
              f.z -= 7.8 * dt;
            }
          }

          f.score = Math.max(0, Math.round(((startZ - f.z) / (startZ - finishZ)) * 100));
          if (f.z <= finishZ) {
            f.finished = true;
            f.score = 125 + Math.round(timeLeft * 3);
            showBanner(`🏆 ${f.name} ARRIVA PRIMO!`, '#ffd60a');
            sfx.star();
            finishGame();
            return;
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({ ls: lightState, f: fighters.map((f) => ({ id: f.id, z: f.z, s: f.score })) });
        }
      }
    }

    if (lightState === 'red') {
      setHudPill('🔴 ROSSO! FERMO!', '#ff3b5c', '#ffffff');
      eyeMat.color.setHex(0xff0033); robotLight.color.setHex(0xff0033);
    } else if (lightState === 'yellow') {
      setHudPill('🟡 ATTENZIONE... FERMATI!', '#ffd60a', '#090314');
      eyeMat.color.setHex(0xffd60a); robotLight.color.setHex(0xffd60a);
    } else {
      setHudPill('🟢 VERDE! CORRI!', '#38e58d', '#090314');
      eyeMat.color.setHex(0x38e58d); robotLight.color.setHex(0x38e58d);
    }

    robot.rotation.y += ((lightState === 'red' ? 0 : Math.PI) - robot.rotation.y) * Math.min(1, dt * 14);

    const me = fighters.find((f) => f.isMe) || fighters[0];
    camera.position.set(me.x * 0.35, 7.5, me.z + 11.5);
    camera.lookAt(me.x * 0.25, 1.5, me.z - 10);

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      f.mesh.rotation.y = Math.PI;
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, true);
      if (f.isMe) onScore(Math.round(f.score));
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 10. CORSA PENDOLI 3D (Pendulums + Spinning Sweeper Bars + Boosts!)
// ============================================================
function startFallGauntlet3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x130430, fogDensity: 0.014, fov: 60 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const trackLen = 108;
  const trackW = 11.5 * s;

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(trackW, 0.8, trackLen + 20),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#331770', '#240f52', 8), roughness: 0.5 })
  );
  floor.position.set(0, -0.4, -trackLen / 2 + 4);
  floor.receiveShadow = true;
  scene.add(floor);

  const finishArch = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.38, 12, 26, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 })
  );
  finishArch.position.set(0, 0, -trackLen);
  scene.add(finishArch);

  const pendulums = [];
  const boostPads = [];
  const boostGeo = new THREE.PlaneGeometry(2.2, 2.8);
  const boostMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });

  for (let i = 0; i < 6; i++) {
    const z = -14 - i * 16;
    const pivot = new THREE.Group();
    pivot.position.set(0, 8.5, z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.2, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    rod.position.y = -3.6;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.42, 16, 16), new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0x770028, roughness: 0.2 }));
    ball.position.y = -7.2;
    ball.castShadow = true;
    pivot.add(rod, ball);
    scene.add(pivot);
    pendulums.push({ pivot, z, phase: i * 1.4, speed: 2.5 + i * 0.28 });

    const bx = (i % 2 === 0 ? -2.8 : 2.8);
    const bm = new THREE.Mesh(boostGeo, boostMat);
    bm.rotation.x = -Math.PI / 2;
    bm.position.set(bx, 0.04, z - 8);
    scene.add(bm);
    boostPads.push({ x: bx, z: z - 8 });
  }

  const fighters = roster.map((p, idx) => {
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    const x = ((idx % 4) - 1.5) * 2.2;
    const z = Math.floor(idx / 4) * 2.4;
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    return { id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh, x, y: 0, z, vx: 0, vy: 0, vz: 0, stun: 0, boost: 0, score: 0 };
  });

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let netAcc = 0;
  let elapsed = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '🦘 SALTA!',
    actionStyle: 'jump-style',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.step(); sfx.vibrate(14); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;
    elapsed += dt;

    const ballPositions = pendulums.map((p) => {
      const ang = Math.sin(elapsed * p.speed + p.phase) * 0.86;
      p.pivot.rotation.z = ang;
      return { x: Math.sin(ang) * 7.2, z: p.z };
    });

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          elapsed = snap.el ?? elapsed;
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.y += (sf.y - f.y) * 0.45; f.z += (sf.z - f.z) * 0.45; f.score = sf.s; }
          }
        }
      } else {
        for (const f of fighters) {
          if (f.boost > 0) f.boost -= dt;
          let wantJump = false;

          if (f.stun > 0) {
            f.stun -= dt;
            f.x += f.vx * dt; f.z += f.vz * dt;
            f.vx *= 0.9; f.vz *= 0.9;
          } else {
            let ix = 0, iz = -0.82;
            if (f.id === myPlayerId) {
              ix = myInput.ix;
              iz = myInput.iz < -0.1 ? -1.18 : myInput.iz > 0.25 ? 0.35 : -0.75;
              wantJump = myInput.dash; myInput.dash = false;
            } else if (!f.isBot) {
              const ri = remoteInputs.get(f.id);
              if (ri) { ix = ri.ix; iz = ri.iz < -0.1 ? -1.18 : -0.75; wantJump = ri.dash; ri.dash = false; }
            } else {
              const ahead = ballPositions.find((b) => b.z < f.z && b.z > f.z - 10);
              if (ahead && Math.abs(ahead.x - f.x) < 2.3) ix = ahead.x > f.x ? -0.95 : 0.95;
              iz = -0.96;
            }
            const mult = f.boost > 0 ? 1.55 : 1;
            f.x += ix * 7.8 * dt;
            f.z += iz * 8.6 * mult * dt;
          }

          if (wantJump && f.y <= 0.05) { f.vy = 11.2; fx.burst(f.mesh.position, 0x00f5d4, 5, 4); }
          f.vy -= 26 * dt;
          f.y = Math.max(0, f.y + f.vy * dt);
          if (f.y === 0) f.vy = 0;

          f.x = Math.max(-trackW / 2 + 0.8, Math.min(trackW / 2 - 0.8, f.x));

          for (const bp of boostPads) {
            if (Math.abs(f.x - bp.x) < 1.3 && Math.abs(f.z - bp.z) < 1.6 && f.boost <= 0.1) {
              f.boost = 1.45;
              fx.burst(f.mesh.position, 0x00f5d4, 10, 7);
              if (f.isMe) { showBanner('⚡ TURBO!', '#00f5d4'); sfx.star(); sfx.vibrate(20); }
            }
          }

          for (const bp of ballPositions) {
            if (Math.hypot(f.x - bp.x, f.z - bp.z) < 1.9 && f.y < 1.5 && f.stun <= 0) {
              f.stun = 0.62;
              f.vx = (f.x - bp.x) * 6.5;
              f.vz = 12.5;
              fx.burst(f.mesh.position, 0xff006e, 16, 10);
              if (f.isMe) { triggerShake(0.5); showBanner('💥 PENDOLO!', '#ff3b5c'); sfx.bad(); sfx.vibrate(55); }
            }
          }

          f.score = Math.max(0, Math.round((-f.z / trackLen) * 100));
          if (f.z <= -trackLen) {
            f.score = 135 + Math.round(timeLeft * 3);
            showBanner(`👑 ${f.name} TAGLIA IL TRAGUARDO!`, '#ffd60a');
            sfx.star();
            finishGame();
            return;
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({ el: elapsed, f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, s: f.score })) });
        }
      }
    }

    const sorted = [...fighters].sort((a, b) => a.z - b.z);
    const me = fighters.find((f) => f.isMe) || fighters[0];
    const myRank = sorted.findIndex((r) => r.id === me.id) + 1;
    setHudPill(`🌊 POSIZIONE: ${myRank}° / ${fighters.length}`, myRank === 1 ? '#ffd60a' : '#00f5d4', '#090314');

    camera.position.set(me.x * 0.4, 7.2, me.z + 10.5);
    camera.lookAt(me.x * 0.3, 1.0, me.z - 10);

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      f.mesh.rotation.y = Math.PI;
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, true);
      if (f.isMe) onScore(Math.round(f.score));
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 11. ONDE SHOCK 3D (Double Waves + Tesla PointLight!)
// ============================================================
function startShockDrop3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x0d0326, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 16 * s, 14 * s);
  camera.lookAt(0, 0.5, 0.5);

  const arenaR = 8.4 * s;
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.96, 1.1, 40),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#211354', '#160c3a', 6), roughness: 0.3 })
  );
  platform.position.y = -0.55;
  platform.receiveShadow = true;
  scene.add(platform);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 3.6, 16), new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x005566, metalness: 0.7 }));
  tower.position.y = 1.8;
  tower.castShadow = true;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xffaa00, emissiveIntensity: 1.0 }));
  orb.position.y = 4.0;
  const orbLight = new THREE.PointLight(0x00f5d4, 3.5, 16);
  orbLight.position.y = 4.0;
  scene.add(tower, orb, orbLight);

  const myShadow = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 20), new THREE.MeshBasicMaterial({ color: 0xffd60a, side: THREE.DoubleSide }));
  myShadow.rotation.x = -Math.PI / 2;
  myShadow.position.y = 0.03;
  scene.add(myShadow);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0, alive: true, score: 0
    };
  });

  const waves = [];
  let waveAcc = 1.0;
  let waveSpeed = 5.0;
  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '🦘 SALTA!',
    actionStyle: 'jump-style',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.step(); sfx.vibrate(14); }
  });

  function spawnWave(r = 1.2) {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 10, 36), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = 0.35;
    mesh.scale.setScalar(r);
    scene.add(mesh);
    waves.push({ mesh, r });
  }

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    orb.scale.setScalar(1 + Math.sin(ts * 0.012) * 0.14);
    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          while (waves.length < (snap.w || []).length) spawnWave(1.2);
          while (waves.length > (snap.w || []).length) scene.remove(waves.pop().mesh);
          (snap.w || []).forEach((r, idx) => { waves[idx].r = r; waves[idx].mesh.scale.setScalar(r); });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.y += (sf.y - f.y) * 0.45; f.z += (sf.z - f.z) * 0.45; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        waveSpeed = Math.min(8.4, waveSpeed + dt * 0.16);
        waveAcc -= dt;
        if (waveAcc <= 0) {
          waveAcc = Math.max(0.9, 1.9 - (24 - timeLeft) * 0.048);
          spawnWave(1.2);
          sfx.coin();
        }

        for (let i = waves.length - 1; i >= 0; i--) {
          waves[i].r += waveSpeed * dt;
          waves[i].mesh.scale.setScalar(waves[i].r);
          if (waves[i].r > arenaR + 0.6) { scene.remove(waves[i].mesh); waves.splice(i, 1); }
        }

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const f of fighters) {
          if (!f.alive) { f.x += f.vx * dt; f.z += f.vz * dt; f.vy -= 22 * dt; f.y += f.vy * dt; continue; }
          if (tick) f.score += 2;

          let ix = 0, iz = 0, wantJump = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantJump = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantJump = ri.dash; ri.dash = false; }
          } else {
            const distC = Math.hypot(f.x, f.z);
            if (waves.some((w) => Math.abs(w.r - distC) < 1.1) && f.y <= 0.05 && Math.random() > 0.1) wantJump = true;
          }

          f.x += ix * 6.2 * dt;
          f.z += iz * 6.2 * dt;
          const distC = Math.hypot(f.x, f.z) || 0.01;
          if (distC < 1.9) { f.x = (f.x / distC) * 1.9; f.z = (f.z / distC) * 1.9; }
          else if (distC > arenaR - 0.5) { f.x = (f.x / distC) * (arenaR - 0.5); f.z = (f.z / distC) * (arenaR - 0.5); }

          if (wantJump && f.y <= 0.05) { f.vy = 12.6; fx.burst(f.mesh.position, 0x00f5d4, 5, 4); }
          f.vy -= 28 * dt;
          f.y = Math.max(0, f.y + f.vy * dt);
          if (f.y === 0) f.vy = 0;

          if (f.y < 0.72 && waves.some((w) => Math.abs(w.r - distC) < 0.44)) {
            f.alive = false;
            f.vx = (f.x / distC) * 14; f.vz = (f.z / distC) * 14; f.vy = 8;
            triggerShake(0.42);
            fx.burst(f.mesh.position, 0x00f5d4, 20, 10);
            showBanner(`⚡ ${f.name} FOLGORATO!`, '#00f5d4');
            sfx.bad();
            if (f.isMe) sfx.vibrate(60);
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          finishGame();
          return;
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            w: waves.map((w) => w.r),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(`⚡ IN VITA: ${aliveCount} / ${fighters.length}`, '#00f5d4', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) {
        onScore(Math.round(f.score));
        setSpectator(!f.alive);
        gamepad.setVisible(f.alive);
        myShadow.visible = f.alive;
        myShadow.position.set(f.x, 0.03, f.z);
      }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 12. PALLE DI FUOCO 3D (Dodgeball + Triple-Shot Power Orb!)
// ============================================================
function startSnowball3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x12042b, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const arenaR = 8.4 * s;
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.96, 1.1, 36),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#291859', '#1c1042', 6), roughness: 0.38 })
  );
  floor.position.y = -0.55;
  floor.receiveShadow = true;
  scene.add(floor);

  // Golden Triple-Shot Powerup Orb in center!
  const powerOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa6600, metalness: 0.7 })
  );
  powerOrb.position.set(0, 1.0, 0);
  scene.add(powerOrb);
  let orbReady = true;
  let orbRespawn = 0;

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0,
      dirX: -Math.cos(a), dirZ: -Math.sin(a), fireCd: 0, triple: 0, stun: 0, score: 0
    };
  });

  const shots = [];
  const shotGeo = new THREE.SphereGeometry(0.42, 10, 10);
  const shotMat = new THREE.MeshStandardMaterial({ color: 0xff7b00, emissive: 0xff3b00, emissiveIntensity: 0.9 });

  function spawnShot(ownerId, x, z, vx, vz) {
    const m = new THREE.Mesh(shotGeo, shotMat);
    m.position.set(x, 0.65, z);
    m.castShadow = true;
    scene.add(m);
    shots.push({ ownerId, mesh: m, x, z, vx, vz, life: 1.4 });
  }

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '🔥 SPARA!',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.click(); sfx.vibrate(15); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    powerOrb.rotation.y += 3.5 * dt;
    powerOrb.visible = orbReady;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          orbReady = Boolean(snap.or);
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.z += (sf.z - f.z) * 0.45; f.score = sf.s; }
          }
          while (shots.length < (snap.b || []).length) spawnShot('', 0, 0, 0, 0);
          while (shots.length > (snap.b || []).length) scene.remove(shots.pop().mesh);
          (snap.b || []).forEach((sb, idx) => { shots[idx].mesh.position.set(sb.x, 0.65, sb.z); });
        }
      } else {
        if (!orbReady) {
          orbRespawn -= dt;
          if (orbRespawn <= 0) orbReady = true;
        }

        for (const f of fighters) {
          if (f.fireCd > 0) f.fireCd -= dt;
          if (f.triple > 0) f.triple -= dt;
          if (f.stun > 0) f.stun -= dt;
          if (f.isMe) gamepad.setActionCooling(f.fireCd > 0);

          let ix = 0, iz = 0, wantFire = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantFire = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantFire = ri.dash; ri.dash = false; }
          } else {
            let near = null, nearD = 999;
            for (const o of fighters) {
              if (o !== f) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < nearD) { nearD = d; near = o; } }
            }
            if (near) {
              const dx = near.x - f.x, dz = near.z - f.z, len = Math.hypot(dx, dz) || 1;
              f.dirX = dx / len; f.dirZ = dz / len;
              ix = -f.dirZ * 0.72 + (nearD > 5.5 ? f.dirX * 0.45 : 0);
              iz = f.dirX * 0.72 + (nearD > 5.5 ? f.dirZ * 0.45 : 0);
              if (f.fireCd <= 0 && nearD < 10.5) wantFire = true;
            }
          }

          if (Math.hypot(ix, iz) > 0.15) {
            const len = Math.hypot(ix, iz);
            if (!f.isBot) { f.dirX = ix / len; f.dirZ = iz / len; }
          }

          if (f.stun > 0) { f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= 0.88; f.vz *= 0.88; }
          else { f.x += ix * 7.0 * dt; f.z += iz * 7.0 * dt; }

          const distC = Math.hypot(f.x, f.z);
          if (distC > arenaR - 0.7) { f.x = (f.x / distC) * (arenaR - 0.7); f.z = (f.z / distC) * (arenaR - 0.7); }

          if (orbReady && distC < 1.3) {
            orbReady = false;
            orbRespawn = 7.0;
            f.triple = 4.5;
            fx.burst(powerOrb.position, 0xffd60a, 18, 10);
            showBanner(`🔥 ${f.name}: TRIPLO SPARO!`, '#ffd60a');
            sfx.star();
          }

          if (wantFire && f.fireCd <= 0 && f.stun <= 0) {
            f.fireCd = 0.48;
            const baseA = Math.atan2(f.dirZ, f.dirX);
            const angles = f.triple > 0 ? [baseA - 0.25, baseA, baseA + 0.25] : [baseA];
            angles.forEach((ang) => {
              const vx = Math.cos(ang) * 16.5;
              const vz = Math.sin(ang) * 16.5;
              spawnShot(f.id, f.x + Math.cos(ang) * 0.9, f.z + Math.sin(ang) * 0.9, vx, vz);
            });
            if (f.isMe) sfx.click();
          }
        }

        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt;
          s.mesh.position.set(s.x, 0.65, s.z);

          let hit = false;
          for (const f of fighters) {
            if (f.id === s.ownerId) continue;
            if (Math.hypot(f.x - s.x, f.z - s.z) < 1.08) {
              hit = true;
              const shooter = fighters.find((x) => x.id === s.ownerId);
              if (shooter) shooter.score += 8;
              f.score = Math.max(0, f.score - 2);
              f.stun = 0.45;
              f.vx = s.vx * 0.65; f.vz = s.vz * 0.65;
              fx.burst(f.mesh.position, 0xff7b00, 16, 10);
              if (shooter && shooter.isMe) { showBanner(`🔥 COLPITO ${f.name} +8!`, '#ffd60a'); sfx.star(); sfx.vibrate(22); }
              else if (f.isMe) { triggerShake(0.4); showBanner('💥 COLPITO -2!', '#ff3b5c'); sfx.bad(); sfx.vibrate(40); }
              break;
            }
          }

          if (hit || s.life <= 0 || Math.hypot(s.x, s.z) > arenaR + 1) {
            scene.remove(s.mesh);
            shots.splice(i, 1);
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            or: orbReady,
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score })),
            b: shots.map((s) => ({ x: s.x, z: s.z }))
          });
        }
      }
    }

    const leader = [...fighters].sort((a, b) => b.score - a.score)[0];
    if (leader) setHudPill(`🔥 TOP CECCHINO: ${leader.name} (${leader.score})`, '#ff7b00', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      f.mesh.rotation.y = Math.atan2(f.dirX, f.dirZ);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, true);
      if (f.isMe) onScore(Math.round(f.score));
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 13. SPACCA-FORZIERI 3D (Golden Chests + Red Trap Chests!)
// ============================================================
function startTreasureBrawl3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x160530, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const arenaR = 8.4 * s;
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.96, 1.1, 36),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#36156e', '#240d4d', 6), roughness: 0.35 })
  );
  floor.position.y = -0.55;
  floor.receiveShadow = true;
  scene.add(floor);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0, dashCd: 0, score: 0
    };
  });

  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.35, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x774400, metalness: 0.7, roughness: 0.2 })
  );
  chest.position.set(0, 0.68, 0);
  chest.castShadow = true;
  scene.add(chest);

  // Red trap chest that blasts greedy players!
  const trapChest = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.1, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x880015, roughness: 0.25 })
  );
  trapChest.position.set(3.5, 0.55, -3.5);
  trapChest.castShadow = true;
  scene.add(trapChest);

  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.16, 12); coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x885500, metalness: 0.8 });

  function burstChest(x, z) {
    fx.burst(new THREE.Vector3(x, 0.8, z), 0xffd60a, 22, 11);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 1.6 + Math.random() * 2.5;
      const cx = Math.max(-6.5, Math.min(6.5, x + Math.cos(a) * dist));
      const cz = Math.max(-6.5, Math.min(6.5, z + Math.sin(a) * dist));
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.position.set(cx, 0.65, cz);
      scene.add(m);
      coins.push({ mesh: m, x: cx, z: cz });
    }
    const na = Math.random() * Math.PI * 2;
    const nr = 1.6 + Math.random() * 4.5;
    chest.position.set(Math.cos(na) * nr, 0.68, Math.sin(na) * nr);
    const ta = na + Math.PI * 0.85;
    trapChest.position.set(Math.cos(ta) * 4.2, 0.55, Math.sin(ta) * 4.2);
  }

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '💥 SPACCA!',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.click(); sfx.vibrate(18); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    chest.rotation.y += 2.4 * dt;
    trapChest.rotation.y -= 2.0 * dt;
    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          if (snap.cx != null) chest.position.set(snap.cx, 0.68, snap.cz);
          if (snap.tx != null) trapChest.position.set(snap.tx, 0.55, snap.tz);
          if (Array.isArray(snap.c)) {
            while (coins.length > snap.c.length) scene.remove(coins.pop().mesh);
            snap.c.forEach((sc, idx) => {
              if (!coins[idx]) {
                const m = new THREE.Mesh(coinGeo, coinMat);
                scene.add(m);
                coins.push({ mesh: m, x: sc[0], z: sc[1] });
              }
              coins[idx].x = sc[0]; coins[idx].z = sc[1];
              coins[idx].mesh.position.set(sc[0], 0.65, sc[1]);
            });
          }
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.z += (sf.z - f.z) * 0.45; f.score = sf.s; }
          }
        }
      } else {
        for (const f of fighters) {
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            let gx = chest.position.x, gz = chest.position.z;
            if (coins.length > 0) {
              let best = coins[0], bestD = 999;
              for (const c of coins) { const d = Math.hypot(c.x - f.x, c.z - f.z); if (d < bestD) { bestD = d; best = c; } }
              if (bestD < 4.5) { gx = best.x; gz = best.z; }
            }
            const dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz) || 1;
            ix = (dx / d) * 0.9; iz = (dz / d) * 0.9;
            if (Math.hypot(chest.position.x - f.x, chest.position.z - f.z) < 2.3) wantDash = true;
          }

          f.vx += ix * 27 * dt; f.vz += iz * 27 * dt;
          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 0.88;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 12; f.vz += dz * 12;
          }
          f.vx *= Math.pow(0.87, dt * 60); f.vz *= Math.pow(0.87, dt * 60);
          f.x += f.vx * dt; f.z += f.vz * dt;

          const dc = Math.hypot(f.x, f.z);
          if (dc > arenaR - 0.7) { f.x = (f.x / dc) * (arenaR - 0.7); f.z = (f.z / dc) * (arenaR - 0.7); }

          if (Math.hypot(f.x - chest.position.x, f.z - chest.position.z) < 1.65) {
            f.score += 5;
            triggerShake(0.32);
            showBanner(`🎁 ${f.name} SPACCA IL FORZIERE!`, '#ffd60a');
            sfx.star();
            if (f.isMe) sfx.vibrate(25);
            burstChest(chest.position.x, chest.position.z);
          }

          if (Math.hypot(f.x - trapChest.position.x, f.z - trapChest.position.z) < 1.45) {
            f.score = Math.max(0, f.score - 5);
            f.vx = (f.x - trapChest.position.x) * 10;
            f.vz = (f.z - trapChest.position.z) * 10;
            fx.burst(trapChest.position, 0xff2a55, 18, 10);
            if (f.isMe) { triggerShake(0.5); showBanner('💣 TRAPPOLA -5!', '#ff3b5c'); sfx.bad(); sfx.vibrate(45); }
            const ta = Math.random() * Math.PI * 2;
            trapChest.position.set(Math.cos(ta) * 4.5, 0.55, Math.sin(ta) * 4.5);
          }

          for (let ci = coins.length - 1; ci >= 0; ci--) {
            if (Math.hypot(f.x - coins[ci].x, f.z - coins[ci].z) < 1.2) {
              f.score += 2;
              fx.burst(coins[ci].mesh.position, 0xffd60a, 6, 5);
              if (f.isMe) { sfx.coin(); sfx.vibrate(12); }
              scene.remove(coins[ci].mesh);
              coins.splice(ci, 1);
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            cx: chest.position.x, cz: chest.position.z,
            tx: trapChest.position.x, tz: trapChest.position.z,
            c: coins.map((c) => [c.x, c.z]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score }))
          });
        }
      }
    }

    for (const c of coins) c.mesh.rotation.y += 4.5 * dt;
    const leader = [...fighters].sort((a, b) => b.score - a.score)[0];
    if (leader) setHudPill(`🎁 RICCONE: ${leader.name} (${leader.score})`, '#ffd60a', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, true);
      if (f.isMe) onScore(Math.round(f.score));
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 14. TAVOLA BALLERINA 3D (Extreme Tilt + Rolling Spiked Hazard Ball!)
// ============================================================
function startTiltPlatform3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 16.5 * s, 14 * s);
  camera.lookAt(0, 0, 0.5);

  const boardGroup = new THREE.Group();
  const halfW = 7.4 * s;
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2, 0.85, halfW * 2),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#30166b', '#200c4a', 6), roughness: 0.28, metalness: 0.2 })
  );
  deck.position.y = -0.42;
  deck.receiveShadow = true;
  boardGroup.add(deck);

  const border = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(halfW * 2, 0.87, halfW * 2)),
    new THREE.LineBasicMaterial({ color: 0x00f5d4 })
  );
  border.position.y = -0.42;
  boardGroup.add(border);

  // Rolling spiked hazard boulder on the tilted deck!
  const hazard = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 0),
    new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x770015, roughness: 0.3 })
  );
  hazard.position.set(0, 0.95, 0);
  hazard.castShadow = true;
  boardGroup.add(hazard);
  let hx = 0, hz = 0, hvx = 0, hvz = 0;

  scene.add(boardGroup);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * 4.2, 0, Math.sin(a) * 4.2);
    boardGroup.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vz: 0, dashCd: 0, alive: true, score: 0
    };
  });

  let tiltX = 0, tiltZ = 0, elapsed = 0;
  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '💥 SPINTA!',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.dash(); sfx.vibrate(18); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishGame() {
    cleanup();
    const map = {};
    fighters.forEach((f) => { map[f.id] = Math.round(f.score); });
    const me = fighters.find((f) => f.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting) {
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      const ramp = Math.min(1, elapsed / 1.6);
      const amp = Math.min(0.38, 0.17 + elapsed * 0.011) * ramp;
      tiltX = Math.sin(elapsed * 1.25) * amp;
      tiltZ = Math.cos(elapsed * 0.92) * amp;

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          tiltX = snap.tx ?? tiltX; tiltZ = snap.tz ?? tiltZ;
          if (snap.hx != null) { hx = snap.hx; hz = snap.hz; }
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.45; f.y += (sf.y - f.y) * 0.45; f.z += (sf.z - f.z) * 0.45; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        const slideX = -Math.sin(tiltZ) * 32;
        const slideZ = Math.sin(tiltX) * 32;

        // Roll hazard boulder along slope and bounce off deck edges
        hvx = (hvx + slideX * dt) * 0.97;
        hvz = (hvz + slideZ * dt) * 0.97;
        hx += hvx * dt; hz += hvz * dt;
        if (Math.abs(hx) > halfW - 1.1) { hx = Math.sign(hx) * (halfW - 1.1); hvx *= -0.8; }
        if (Math.abs(hz) > halfW - 1.1) { hz = Math.sign(hz) * (halfW - 1.1); hvz *= -0.8; }

        for (const f of fighters) {
          if (!f.alive) { f.y -= 18 * dt; continue; }
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);
          if (tick) f.score += 2;

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            const dx = -f.x - slideX * 0.16;
            const dz = -f.z - slideZ * 0.16;
            const len = Math.hypot(dx, dz) || 1;
            ix = (dx / len) * 0.9; iz = (dz / len) * 0.9;
          }

          f.vx += (ix * 25 + slideX) * dt;
          f.vz += (iz * 25 + slideZ) * dt;

          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 1.05;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 12; f.vz += dz * 12;
          }

          f.vx *= Math.pow(0.92, dt * 60); f.vz *= Math.pow(0.92, dt * 60);
          f.x += f.vx * dt; f.z += f.vz * dt;

          // Boulder knockback!
          if (Math.hypot(f.x - hx, f.z - hz) < 1.65) {
            const dx = f.x - hx, dz = f.z - hz, d = Math.hypot(dx, dz) || 1;
            f.vx += (dx / d) * 14; f.vz += (dz / d) * 14;
            if (f.isMe) { triggerShake(0.45); sfx.bad(); sfx.vibrate(40); }
          }

          if (Math.abs(f.x) > halfW + 0.3 || Math.abs(f.z) > halfW + 0.3) {
            f.alive = false;
            triggerShake(0.35);
            fx.burst(f.mesh.getWorldPosition(new THREE.Vector3()), 0xff006e, 18, 9);
            showBanner(`🌪️ ${f.name} SCIVOLA VIA!`, '#ff3b5c');
            sfx.bad();
          }
        }

        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.4 && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              a.vx -= nx * 7.8; a.vz -= nz * 7.8;
              b.vx += nx * 7.8; b.vz += nz * 7.8;
            }
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          finishGame();
          return;
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            tx: tiltX, tz: tiltZ, hx, hz,
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    boardGroup.rotation.x = tiltX;
    boardGroup.rotation.z = tiltZ;
    hazard.position.set(hx, 0.95, hz);
    hazard.rotation.x += hvz * dt;
    hazard.rotation.z -= hvx * dt;

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(`🌪️ IN EQUILIBRIO: ${aliveCount} / ${fighters.length}`, '#c77dff', '#090314');

    const worldTmp = new THREE.Vector3();
    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      f.mesh.getWorldPosition(worldTmp);
      updateLabel(f.id, f.name, f.isMe, worldTmp, f.alive);
      if (f.isMe) {
        onScore(Math.round(f.score));
        setSpectator(!f.alive);
        gamepad.setVisible(f.alive);
      }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0) { finishGame(); return; }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}
