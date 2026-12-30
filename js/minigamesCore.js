import * as THREE from 'three';
import { sfx } from './audio.js?v=23';

// ============================================================
// PROCEDURAL CANVAS TEXTURES (CRISP, GLOSSY, ZERO EXTERNAL FILES)
// ============================================================
const textureCache = new Map();

export function getCheckerTexture(c1, c2, repeat = 6) {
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
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeRect(130, 130, 124, 124);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  textureCache.set(key, tex);
  return tex;
}

export function getRoadTexture() {
  if (textureCache.has('road')) return textureCache.get('road');
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1d1735';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 180; i++) {
    ctx.fillRect((i * 73) % 256, (i * 137) % 512, 3, 6);
  }
  ctx.fillStyle = '#ffd60a';
  for (let y = 20; y < 512; y += 84) {
    ctx.fillRect(82, y, 6, 44);
    ctx.fillRect(168, y, 6, 44);
  }
  ctx.fillStyle = '#00f5d4';
  ctx.fillRect(6, 0, 6, 512);
  ctx.fillRect(244, 0, 6, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 26);
  textureCache.set('road', tex);
  return tex;
}

export function getLavaTexture() {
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

export function colorToHex(cssColor) {
  return new THREE.Color(cssColor || '#ffd60a').getHex();
}

export function getArenaScale(playerCount) {
  if (playerCount <= 6) return 1.0;
  return Math.min(1.36, 1.0 + (playerCount - 6) * 0.06);
}

// ============================================================
// SHARED THREE.JS SCENE WITH SHADOWS, SKYBOX, COUNTDOWN & FREEZE
// ============================================================
export function createScene3D(arenaEl, { bg = 0x11032b, fogDensity = 0.013, fov = 54, autoFollow = true } = {}) {
  let rect = arenaEl.getBoundingClientRect();
  let W = Math.max(1, rect.width || 360);
  let H = Math.max(1, rect.height || 520);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  if (fogDensity > 0) scene.fog = new THREE.FogExp2(bg, fogDensity);

  const calcFov = (w, h) => {
    const aspect = w / Math.max(1, h);
    if (aspect > 1.7) return Math.min(68, fov + 5);
    if (aspect > 1.15) return Math.min(64, fov + 2);
    if (aspect < 0.65) return Math.min(68, fov + 6);
    return fov;
  };
  const camera = new THREE.PerspectiveCamera(calcFov(W, H), W / H, 0.1, 200);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H, false);
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(arenaEl);
  window.addEventListener('orientationchange', handleResize);

  scene.add(new THREE.HemisphereLight(0xfff5ff, 0x240b4c, 1.18));

  const sun = new THREE.DirectionalLight(0xfff4d6, 1.5);
  sun.position.set(10, 24, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 512;
  sun.shadow.mapSize.height = 512;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 70;
  const d = 20;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.001;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x00f5d4, 0.75);
  rim.position.set(-12, 8, -10);
  scene.add(rim);

  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(200 * 3);
  for (let i = 0; i < 200; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = 28 + Math.random() * 30;
    starPos[i * 3] = Math.cos(a) * rad;
    starPos[i * 3 + 1] = (Math.random() - 0.35) * 34;
    starPos[i * 3 + 2] = Math.sin(a) * rad - 8;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const bgStars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffe89c, size: 0.36 }));
  scene.add(bgStars);

  let shakeMag = 0;
  let homeCam = null;
  let camFocusX = 0;
  let camFocusY = 0;
  let camFocusZ = 0;
  const trackedMe = { x: 0, y: 0, z: 0, active: false };

  function triggerShake(mag = 0.45) {
    shakeMag = Math.max(shakeMag, mag);
  }
  function renderWithShake(dt) {
    bgStars.rotation.y += dt * 0.04;

    // Smoothly keep the player's avatar centered in portrait & gently tracked in landscape!
    if (autoFollow) {
      if (!homeCam) {
        homeCam = { x: camera.position.x, z: camera.position.z };
      }
      const isPortrait = W < H;
      const fx = isPortrait ? 0.82 : 0.32;
      const fz = isPortrait ? 0.52 : 0.22;
      const tgtX = trackedMe.active ? trackedMe.x * fx : 0;
      const tgtY = trackedMe.active ? Math.max(-8, Math.min(2, trackedMe.y * 0.5)) : 0;
      const tgtZ = trackedMe.active ? trackedMe.z * fz : 0;
      const lerp = Math.min(1, dt * 6.5);
      camFocusX += (tgtX - camFocusX) * lerp;
      camFocusY += (tgtY - camFocusY) * lerp;
      camFocusZ += (tgtZ - camFocusZ) * lerp;

      camera.position.x = homeCam.x + camFocusX;
      camera.position.z = homeCam.z + camFocusZ;
      camera.lookAt(camFocusX, camFocusY, camFocusZ + 0.4);
      camera.updateMatrixWorld();
      trackedMe.active = false;
    }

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
      transition:transform 0.65s ease-out,opacity 0.65s ease-out;
    `;
    overlay.appendChild(tag);
    requestAnimationFrame(() => {
      tag.style.transform = 'translate(-50%, -95px) scale(1.12)';
      tag.style.opacity = '0';
    });
    setTimeout(() => tag.remove(), 680);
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
    if (isMe && visible) {
      trackedMe.x = worldPos.x;
      trackedMe.y = worldPos.y;
      trackedMe.z = worldPos.z;
      trackedMe.active = true;
    }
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

  let finishing = false;
  let finishTimer = null;
  function scheduleFinish(bannerText, callback) {
    if (finishing) return;
    finishing = true;
    if (bannerText) showBanner(bannerText, '#ffd60a');
    sfx.fanfare();
    finishTimer = setTimeout(callback, 950);
  }

  function dispose() {
    clearTimeout(finishTimer);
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
export function createTouchGamepad(arenaEl, {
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
    setActionLabel(txt) { if (actionBtnEl) actionBtnEl.textContent = txt; },
    setVisible(vis) {
      if (joyZoneEl) joyZoneEl.style.display = vis ? '' : 'none';
      if (actionBtnEl) actionBtnEl.style.display = vis ? '' : 'none';
    },
    destroy() { cleanups.forEach((fn) => fn()); }
  };
}

export class Particles3D {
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

// ============================================================
// 3D FIGHTER & SUPERCAR MODELS
// ============================================================
export function buildFighter3D(colorHex, isMe = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.18, metalness: 0.22 });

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

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.64, 20, 16), bodyMat);
  body.position.y = 0.64;
  body.castShadow = true;
  g.add(body);

  // Soft ground shadow disc under every character for crisp 3D depth perception
  const shadowBlob = new THREE.Mesh(
    new THREE.CircleGeometry(0.74, 18),
    new THREE.MeshBasicMaterial({ color: 0x05010c, transparent: true, opacity: 0.36, depthWrite: false })
  );
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.position.y = 0.025;
  g.add(shadowBlob);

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

  // Translucent shield bubble (hidden by default, toggled by powerups)
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x008877, transparent: true, opacity: 0.28, roughness: 0.1 })
  );
  shieldMesh.position.y = 0.75;
  shieldMesh.visible = false;
  shieldMesh.name = 'shield';
  g.add(shieldMesh);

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

// Nintendo / Mario Party-style squash, stretch, run-bob & tilt animation!
export function animateFighter3D(mesh, speed, isAirborne, ts, baseScale = 1) {
  if (!mesh) return;
  const moving = speed > 0.55;
  if (isAirborne) {
    mesh.scale.set(baseScale * 0.88, baseScale * 1.18, baseScale * 0.88);
    mesh.rotation.x = Math.min(0.22, speed * 0.015);
    mesh.rotation.z *= 0.85;
  } else if (moving) {
    const phase = ts * 0.019;
    const bounce = Math.abs(Math.sin(phase));
    mesh.scale.set(
      baseScale * (1 - bounce * 0.08),
      baseScale * (1 + bounce * 0.14),
      baseScale * (1 - bounce * 0.08)
    );
    mesh.rotation.z = Math.sin(phase) * 0.13;
    mesh.rotation.x = Math.min(0.24, speed * 0.018);
  } else {
    const idle = Math.sin(ts * 0.005) * 0.03;
    mesh.scale.set(baseScale * (1 - idle), baseScale * (1 + idle), baseScale * (1 - idle));
    mesh.rotation.x *= 0.82;
    mesh.rotation.z *= 0.82;
  }
  const arrow = mesh.getObjectByName('meArrow');
  if (arrow) arrow.position.y = 2.45 + Math.sin(ts * 0.009) * 0.22;
}

export function buildCar3D(colorHex, isMe = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.2, metalness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x120e24, roughness: 0.5 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.8, roughness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x003333, roughness: 0.08, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 2.55), bodyMat);
  base.position.y = 0.36;
  base.castShadow = true;
  g.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.42, 1.15), glassMat);
  cabin.position.set(0, 0.74, 0.12);
  cabin.castShadow = true;
  g.add(cabin);

  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.12, 0.36),
    new THREE.MeshStandardMaterial({ color: isMe ? 0xffd60a : 0xffffff, emissive: isMe ? 0x664400 : 0x111111 })
  );
  wing.position.set(0, 0.9, 1.12);
  wing.castShadow = true;
  g.add(wing);

  if (isMe) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 8), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    flame.rotation.x = Math.PI / 2;
    flame.position.set(0, 0.36, 1.72);
    flame.name = 'flame';
    g.add(flame);
  }

  const wGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.24, 12); wGeo.rotateZ(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.26, 8); rGeo.rotateZ(Math.PI / 2);
  [[-0.74, 0.28, -0.78], [0.74, 0.28, -0.78], [-0.74, 0.28, 0.78], [0.74, 0.28, 0.78]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wGeo, darkMat);
    const rim = new THREE.Mesh(rGeo, rimMat);
    w.position.set(x, y, z);
    rim.position.set(x, y, z);
    g.add(w, rim);
  });

  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
  [-0.44, 0.44].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat);
    tl.position.set(tx, 0.42, 1.28);
    g.add(tl);
  });

  return g;
}

// Helper for resolving fighter vs circular pillar obstacle
export function collideCirclePillar(f, px, pz, pr, bounce = 1.0) {
  const dx = f.x - px;
  const dz = f.z - pz;
  const dist = Math.hypot(dx, dz);
  const minD = pr + 0.68;
  if (dist < minD && dist > 0.001) {
    const nx = dx / dist;
    const nz = dz / dist;
    f.x = px + nx * minD;
    f.z = pz + nz * minD;
    const vn = f.vx * nx + f.vz * nz;
    if (vn < 0) {
      f.vx -= (1 + bounce) * vn * nx;
      f.vz -= (1 + bounce) * vn * nz;
    }
    return true;
  }
  return false;
}

// Helper for resolving fighter vs axis-aligned box wall
export function collideBoxWall(f, wx, wz, hw, hd) {
  const r = 0.68;
  const cx = Math.max(wx - hw, Math.min(wx + hw, f.x));
  const cz = Math.max(wz - hd, Math.min(wz + hd, f.z));
  const dx = f.x - cx;
  const dz = f.z - cz;
  const dist = Math.hypot(dx, dz);
  if (dist < r && dist > 0.001) {
    const nx = dx / dist;
    const nz = dz / dist;
    f.x = cx + nx * r;
    f.z = cz + nz * r;
    const vn = f.vx * nx + f.vz * nz;
    if (vn < 0) {
      f.vx -= 1.3 * vn * nx;
      f.vz -= 1.3 * vn * nz;
    }
    return true;
  }
  return false;
}
