// ============================================================
// ORA CAPODANNO IO — Classic Mario Party 3D PvP Minigames (17–19)
// 17. Booksquirm (Pagine Schiacciatutto 3D)
// 18. Pushy Penguins (Pinguini Valanga 3D)
// 19. Bob-omb Kick Arena (Calcia-Bombe 3D)
// ============================================================
import * as THREE from 'three';
import { sfx } from './audio.js?v=23';
import {
  animateFighter3D,
  buildFighter3D,
  colorToHex,
  createScene3D,
  createTouchGamepad,
  getArenaScale,
  getCheckerTexture,
  Particles3D
} from './minigamesCore.js?v=38';

// ============================================================
// 17. PAGINE SCHIACCIATUTTO 3D — Mario Party Booksquirm!
// Giant 3D book page slams down with safe glowing cutouts that shrink each page!
// ============================================================
export function startBookSquirm3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x1a0b2e, fogDensity: 0.011, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const halfW = 8.4 * s;
  const halfD = 6.6 * s;

  camera.position.set(0, 17.5 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.6);

  // Open giant book base
  const bookFloor = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2, 0.9, halfD * 2),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#fff6d6', '#f2e2b6', 6), roughness: 0.55 })
  );
  bookFloor.position.y = -0.45;
  bookFloor.receiveShadow = true;
  scene.add(bookFloor);

  const bookCover = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2 + 1.1, 0.7, halfD * 2 + 1.1),
    new THREE.MeshStandardMaterial({ color: 0x8b1e3f, roughness: 0.4, metalness: 0.2 })
  );
  bookCover.position.y = -0.75;
  scene.add(bookCover);

  // Giant falling translucent red-gold page slab
  const pageSlab = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2, 0.5, halfD * 2),
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x442200, transparent: true, opacity: 0.72, roughness: 0.35 })
  );
  pageSlab.position.set(0, 12, 0);
  scene.add(pageSlab);

  // 2–3 glowing safe cutout zones on the floor
  const holeCount = roster.length >= 7 ? 3 : 2;
  const holes = [];
  for (let i = 0; i < holeCount; i++) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 0.08, 28),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.68 })
    );
    ring.position.y = 0.04;
    const border = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.1, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    border.rotation.x = Math.PI / 2;
    border.position.y = 0.1;
    const grp = new THREE.Group();
    grp.add(ring, border);
    scene.add(grp);
    holes.push({ x: 0, z: 0, r: 2.3, grp });
  }

  // Risky Bonus Star (+12) that spawns outside holes during warning!
  const bonusStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.72),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700, metalness: 0.85, roughness: 0.15 })
  );
  scene.add(bonusStar);
  let starX = 0, starZ = 0, starActive = false;

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * (3.5 * s), 0, Math.sin(a) * (2.6 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vz: 0, dashCd: 0, alive: true, squashed: 0, score: 0
    };
  });

  let pageNum = 0;
  let phase = 'warn'; // 'warn' -> 'slam' -> 'reset'
  let phaseTimer = 2.8;
  let pageY = 12;

  function setupNextPage() {
    pageNum++;
    const baseR = Math.max(1.32, 2.45 - (pageNum - 1) * 0.19);
    holes.forEach((h, i) => {
      const segW = (halfW * 1.55) / holeCount;
      const cx = -halfW * 0.78 + segW * (i + 0.5) + (Math.random() - 0.5) * 1.8;
      const cz = (Math.random() - 0.5) * (halfD * 1.35);
      h.x = Math.max(-halfW + baseR + 0.4, Math.min(halfW - baseR - 0.4, cx));
      h.z = Math.max(-halfD + baseR + 0.4, Math.min(halfD - baseR - 0.4, cz));
      h.r = baseR;
      h.grp.position.set(h.x, 0, h.z);
      h.grp.scale.set(h.r, 1, h.r);
    });
    starActive = pageNum >= 2;
    starX = (Math.random() - 0.5) * (halfW * 1.4);
    starZ = (Math.random() - 0.5) * (halfD * 1.2);
    phase = 'warn';
    phaseTimer = Math.max(1.22, 2.65 - (pageNum - 1) * 0.22);
    pageY = 12;
  }
  setupNextPage();

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 28;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '💥 SPINTONA!',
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

    if (!counting && !isFinishing()) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          pageNum = snap.pn ?? pageNum; phase = snap.ph ?? phase; phaseTimer = snap.pt ?? phaseTimer; pageY = snap.py ?? pageY;
          starActive = Boolean(snap.sa); starX = snap.sx || 0; starZ = snap.sz || 0;
          (snap.hl || []).forEach((sh, i) => {
            if (holes[i]) {
              holes[i].x = sh[0]; holes[i].z = sh[1]; holes[i].r = sh[2];
              holes[i].grp.position.set(sh[0], 0, sh[1]);
              holes[i].grp.scale.set(sh[2], 1, sh[2]);
            }
          });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5, nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt); f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.z = nz; f.alive = sf.a; f.score = sf.s;
            }
          }
        }
      } else {
        phaseTimer -= dt;
        if (phase === 'warn') {
          pageY = Math.max(2.6, 2.6 + (phaseTimer / 2.6) * 9.4);
          if (phaseTimer <= 0) {
            phase = 'slam';
            phaseTimer = 0.85;
            pageY = 0.35;
            starActive = false;
            triggerShake(0.55);
            sfx.boom();
            for (const f of fighters) {
              if (!f.alive) continue;
              const safe = holes.some((h) => Math.hypot(f.x - h.x, f.z - h.z) <= h.r - 0.15);
              if (safe) {
                f.score += 10;
                if (f.isMe) { showBanner(`📚 PAGINA ${pageNum} SALVO! +10`, '#00f5d4'); sfx.star(); }
              } else {
                f.alive = false;
                f.squashed = 1;
                fx.burst(f.mesh.position, 0xff006e, 20, 10);
                showBanner(`💥 ${f.name} SCHIACCIATO!`, '#ff006e');
                if (f.isMe) sfx.vibrate(70);
              }
            }
          }
        } else if (phase === 'slam') {
          pageY = 0.35;
          if (phaseTimer <= 0) setupNextPage();
        }

        for (const f of fighters) {
          if (!f.alive) continue;
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            // Bot runs to closest safe hole!
            let bestH = holes[0], bestD = 999;
            for (const h of holes) {
              const d = Math.hypot(h.x - f.x, h.z - f.z);
              if (d < bestD) { bestD = d; bestH = h; }
            }
            const dx = bestH.x - f.x, dz = bestH.z - f.z, d = Math.hypot(dx, dz) || 1;
            if (d > bestH.r * 0.4) { ix = (dx / d) * 0.94; iz = (dz / d) * 0.94; }
            if (phase === 'warn' && phaseTimer < 0.7 && d > bestH.r && f.dashCd <= 0) wantDash = true;
          }

          f.vx += ix * 30 * dt; f.vz += iz * 30 * dt;
          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 1.05;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 15; f.vz += dz * 15;
            fx.burst(f.mesh.position, 0x00f5d4, 7, 5);
          }

          f.vx *= Math.pow(0.08, dt); f.vz *= Math.pow(0.08, dt);
          f.x = Math.max(-halfW + 0.7, Math.min(halfW - 0.7, f.x + f.vx * dt));
          f.z = Math.max(-halfD + 0.7, Math.min(halfD - 0.7, f.z + f.vz * dt));

          if (starActive && Math.hypot(f.x - starX, f.z - starZ) < 1.35) {
            starActive = false;
            f.score += 12;
            fx.burst(bonusStar.position, 0xffd60a, 18, 9);
            showBanner(`⭐ ${f.name} STELLA RISCHIO +12!`, '#ffd60a');
            sfx.star();
          }
        }

        // PvP shove inside/around holes!
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.4 && d > 0.001) {
              const nx = dx / d, nz = dz / d, ov = 1.4 - d;
              a.x -= nx * ov * 0.5; a.z -= nz * ov * 0.5;
              b.x += nx * ov * 0.5; b.z += nz * ov * 0.5;
              a.vx -= nx * 9.5; a.vz -= nz * 9.5;
              b.vx += nx * 9.5; b.vz += nz * 9.5;
              if (a.isMe || b.isMe) sfx.click();
            }
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishGame);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            pn: pageNum, ph: phase, pt: phaseTimer, py: pageY,
            sa: starActive, sx: starX, sz: starZ,
            hl: holes.map((h) => [h.x, h.z, h.r]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    pageSlab.position.y = pageY;
    pageSlab.material.color.setHex(phase === 'slam' ? 0xff006e : 0xffd166);
    bonusStar.visible = starActive;
    bonusStar.position.set(starX, 1.0 + Math.sin(ts * 0.008) * 0.2, starZ);
    bonusStar.rotation.y += 4 * dt;

    setHudPill(
      phase === 'warn' ? `📚 PAGINA ${pageNum} CADE IN ${phaseTimer.toFixed(1)}s!` : `💥 SLAM! IN VITA: ${fighters.filter((f) => f.alive).length}`,
      phase === 'slam' ? '#ff006e' : '#00f5d4', '#090314'
    );

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.alive ? 0 : -0.1, f.z);
      if (f.alive) {
        animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), false, ts, 1.0);
        if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      } else {
        f.mesh.scale.set(1.4, 0.12, 1.4); // Comically squashed flat like Mario Party!
      }
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) { onScore(Math.round(f.score)); setSpectator(!f.alive); gamepad.setVisible(f.alive); }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishGame);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 18. PINGUINI VALANGA 3D — Mario Party Pushy Penguins!
// Stampeding 3D penguins + Giant King Penguins sweep across an ice sheet!
// ============================================================
export function startPushyPenguins3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x0b2545, fogDensity: 0.011, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const halfW = 9.0 * s;
  const halfD = 6.2 * s;

  camera.position.set(0, 17.5 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  // Icy ocean water below
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0x0d47a1, emissive: 0x041e42, roughness: 0.25 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -2.2;
  scene.add(water);

  // Slippery ice floe
  const ice = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2, 1.0, halfD * 2),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#d8f3ff', '#b3e5fc', 6), roughness: 0.14, metalness: 0.2 })
  );
  ice.position.y = -0.5;
  ice.receiveShadow = true;
  scene.add(ice);

  // Helper to build a cute 3D penguin (or Giant King Penguin!)
  function buildPenguin3D(isKing = false) {
    const g = new THREE.Group();
    const sc = isKing ? 1.65 : 1.0;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45 * sc, 0.56 * sc, 1.35 * sc, 12),
      new THREE.MeshStandardMaterial({ color: isKing ? 0x1a1a40 : 0x111524, roughness: 0.3 })
    );
    body.position.y = 0.68 * sc;
    body.castShadow = true;
    const belly = new THREE.Mesh(
      new THREE.SphereGeometry(0.44 * sc, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
    );
    belly.position.set(-0.22 * sc, 0.62 * sc, 0);
    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.18 * sc, 0.45 * sc, 8),
      new THREE.MeshStandardMaterial({ color: 0xff8c00, emissive: 0x442200 })
    );
    beak.rotation.z = Math.PI / 2;
    beak.position.set(-0.58 * sc, 1.05 * sc, 0);
    g.add(body, belly, beak);
    if (isKing) {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.26, 0.35, 8),
        new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa6600, metalness: 0.8 })
      );
      crown.position.y = 1.48 * sc;
      g.add(crown);
    }
    return g;
  }

  const penguins = []; // { mesh, x, z, r, speed, isKing }
  function spawnPenguin(x, z, speed, isKing) {
    const mesh = buildPenguin3D(isKing);
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    penguins.push({ mesh, x, z, r: isKing ? 1.15 : 0.68, speed, isKing });
  }

  // Collectible Golden Fish (+8 pt)
  const fish = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa6600, metalness: 0.8 })
  );
  fish.position.set(0, 0.9, 0);
  scene.add(fish);

  const fighters = roster.map((p, idx) => {
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    const z = ((idx / Math.max(1, roster.length - 1)) - 0.5) * (halfD * 1.4);
    mesh.position.set(-2.5, 0, z);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0, dashCd: 0, alive: true, score: 0
    };
  });

  let waveAcc = 0.6;
  let scoreAcc = 0;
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

    fish.rotation.y += 3.8 * dt;
    fish.position.y = 0.9 + Math.sin(ts * 0.007) * 0.2;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting && !isFinishing()) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          if (snap.fx != null) fish.position.set(snap.fx, 0.9, snap.fz);
          const spg = snap.pg || [];
          while (penguins.length > spg.length) scene.remove(penguins.pop().mesh);
          spg.forEach((p, idx) => {
            if (!penguins[idx] || penguins[idx].isKing !== Boolean(p[2])) {
              if (penguins[idx]) { scene.remove(penguins[idx].mesh); penguins.splice(idx, 1); }
              spawnPenguin(p[0], p[1], 0, Boolean(p[2]));
            }
            penguins[idx].x = p[0]; penguins[idx].z = p[1];
            penguins[idx].mesh.position.set(p[0], 0, p[1]);
          });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5, nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt); f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.y += (sf.y - f.y) * 0.5; f.z = nz; f.alive = sf.a; f.score = sf.s;
            }
          }
        }
      } else {
        const elapsed = 26 - timeLeft;
        const pSpeed = 6.2 + elapsed * 0.18;
        waveAcc -= dt;
        if (waveAcc <= 0) {
          waveAcc = Math.max(0.55, 1.18 - elapsed * 0.025);
          // Spawn a mini-stampede row with a guaranteed safe gap!
          const count = Math.random() < 0.3 ? 1 : 2 + Math.floor(Math.random() * 2);
          if (count === 1 && Math.random() < 0.65) {
            spawnPenguin(halfW + 1.2, (Math.random() - 0.5) * (halfD * 1.5), pSpeed * 0.85, true);
          } else {
            const gapZ = (Math.random() - 0.5) * (halfD * 1.3);
            for (let k = 0; k < count; k++) {
              let pz = (Math.random() - 0.5) * (halfD * 1.7);
              if (Math.abs(pz - gapZ) < 1.9) pz += pz >= gapZ ? 2.1 : -2.1;
              pz = Math.max(-halfD + 0.7, Math.min(halfD - 0.7, pz));
              spawnPenguin(halfW + 1.0 + k * 0.8, pz, pSpeed + Math.random() * 1.2, false);
            }
          }
        }

        for (let i = penguins.length - 1; i >= 0; i--) {
          const pg = penguins[i];
          pg.x -= pg.speed * dt;
          pg.mesh.position.set(pg.x, 0, pg.z);
          pg.mesh.rotation.x = Math.sin(ts * 0.018 + i) * 0.14;
          if (pg.x < -halfW - 2.2) { scene.remove(pg.mesh); penguins.splice(i, 1); }
        }

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const f of fighters) {
          if (!f.alive) { f.x += f.vx * dt; f.z += f.vz * dt; f.vy -= 22 * dt; f.y += f.vy * dt; continue; }
          if (tick) f.score += 2;
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            // Bot dodges incoming penguins on the right!
            let dodgeZ = 0;
            for (const pg of penguins) {
              if (pg.x > f.x - 1.0 && pg.x - f.x < 6.5 && Math.abs(pg.z - f.z) < pg.r + 1.35) {
                dodgeZ += pg.z >= f.z ? -1 : 1;
              }
            }
            if (Math.abs(dodgeZ) > 0.1) iz = Math.sign(dodgeZ) * 0.95;
            else iz = -f.z * 0.15;
            ix = f.x < -halfW * 0.45 ? 0.7 : f.x > halfW * 0.35 ? -0.5 : 0.15;
          }

          f.vx += ix * 25 * dt; f.vz += iz * 25 * dt;
          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 1.1;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 14; f.vz += dz * 14;
            fx.burst(f.mesh.position, 0x00f5d4, 7, 5);
          }

          f.vx *= Math.pow(0.16, dt); f.vz *= Math.pow(0.16, dt);
          f.x += f.vx * dt; f.z += f.vz * dt;

          // Penguin collision shoves players hard toward the left edge!
          for (const pg of penguins) {
            const dx = f.x - pg.x, dz = f.z - pg.z, d = Math.hypot(dx, dz);
            const minD = pg.r + 0.68;
            if (d < minD && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              f.x = pg.x + nx * minD; f.z = pg.z + nz * minD;
              f.vx = Math.min(f.vx, -pg.speed * (pg.isKing ? 1.8 : 1.35));
              f.vz += nz * (pg.isKing ? 10 : 6);
              if (f.isMe) { triggerShake(0.32); sfx.click(); sfx.vibrate(25); }
            }
          }

          // Golden fish bonus
          if (Math.hypot(f.x - fish.position.x, f.z - fish.position.z) < 1.3) {
            f.score += 8;
            fx.burst(fish.position, 0xffd60a, 14, 8);
            if (f.isMe) { showBanner('🐟 PESCE D\'ORO +8!', '#ffd60a'); sfx.star(); }
            fish.position.set((Math.random() - 0.5) * halfW * 1.2, 0.9, (Math.random() - 0.5) * halfD * 1.4);
          }

          if (Math.abs(f.x) > halfW + 0.25 || Math.abs(f.z) > halfD + 0.25) {
            f.alive = false;
            f.vy = 4;
            fx.burst(f.mesh.position, 0x4cc9f0, 20, 10);
            showBanner(`🐧 ${f.name} TRAVOLTO!`, '#ff006e');
            sfx.boom();
            if (f.isMe) sfx.vibrate(60);
          }
        }

        // PvP shoves
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.4 && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              a.vx -= nx * 9; a.vz -= nz * 9;
              b.vx += nx * 9; b.vz += nz * 9;
            }
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishGame);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            fx: fish.position.x, fz: fish.position.z,
            pg: penguins.map((p) => [p.x, p.z, p.isKing ? 1 : 0]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(`🐧 IN PIEDI: ${aliveCount} / ${fighters.length}`, '#4cc9f0', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), !f.alive, ts, 1.0);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) { onScore(Math.round(f.score)); setSpectator(!f.alive); gamepad.setVisible(f.alive); }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishGame);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 19. CALCIA-BOMBE 3D — Mario Party Bob-omb Chaos!
// Walking 3D Bob-ombs chase players — kick them into rivals before they BOOM!
// ============================================================
export function startBombKick3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x160726, fogDensity: 0.012, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const baseArenaR = 8.6 * s;
  let arenaR = baseArenaR;

  camera.position.set(0, 17.5 * s, 13.8 * s);
  camera.lookAt(0, 0, 0.5);

  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(baseArenaR, baseArenaR * 0.92, 1.2, 8),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#3b236b', '#27144d', 6), roughness: 0.35 })
  );
  island.position.y = -0.6;
  island.receiveShadow = true;
  scene.add(island);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(baseArenaR, 0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xff5400, emissive: 0xaa2200 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  scene.add(rim);

  // Center Cannon Turret
  const turret = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.35, 1.4, 12),
    new THREE.MeshStandardMaterial({ color: 0x22223b, metalness: 0.75, roughness: 0.25 })
  );
  turret.position.y = 0.7;
  turret.castShadow = true;
  scene.add(turret);

  function buildBobomb3D() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x151525, metalness: 0.5, roughness: 0.25 })
    );
    body.position.y = 0.62;
    body.name = 'bBody';
    body.castShadow = true;
    const fuse = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xff6600 })
    );
    fuse.position.y = 1.32;
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd60a })
    );
    spark.position.y = 1.56;
    spark.name = 'spark';
    g.add(body, fuse, spark);
    return g;
  }

  const bombs = []; // { mesh, x, z, vx, vz, fuse, isMega, kickedBy }
  let bombCounter = 0;
  function spawnBomb(x, z, vx, vz, fuse = 2.5, isMega = false) {
    const mesh = buildBobomb3D();
    mesh.position.set(x, 0, z);
    if (isMega) {
      mesh.scale.setScalar(1.65);
      const bBody = mesh.getObjectByName('bBody');
      if (bBody) bBody.material.color.setHex(0x8a0022);
    }
    scene.add(mesh);
    bombs.push({ mesh, x, z, vx, vz, fuse, isMega, kickedBy: null });
  }

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * (5.2 * s), 0, Math.sin(a) * (5.2 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0, kickCd: 0, alive: true, score: 0
    };
  });

  let spawnAcc = 0.7;
  let scoreAcc = 0;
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
    actionLabel: '💥 CALCIA!',
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; },
    onAction: () => { myInput.dash = true; sfx.dash(); sfx.vibrate(20); }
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

    turret.rotation.y += 1.4 * dt;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting && !isFinishing()) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          if (snap.r) arenaR = snap.r;
          const sb = snap.bm || [];
          while (bombs.length < sb.length) spawnBomb(0, 0, 0, 0, 2.5, false);
          while (bombs.length > sb.length) scene.remove(bombs.pop().mesh);
          sb.forEach((b, i) => {
            bombs[i].x = b[0]; bombs[i].z = b[1]; bombs[i].fuse = b[2]; bombs[i].isMega = Boolean(b[3]);
            bombs[i].mesh.position.set(b[0], 0, b[1]);
          });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5, nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt); f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.y += (sf.y - f.y) * 0.5; f.z = nz; f.alive = sf.a; f.score = sf.s;
            }
          }
        }
      } else {
        // Arena shrinks progressively so players get pushed closer to the edge!
        arenaR = Math.max(4.6 * s, baseArenaR - (26 - timeLeft) * (0.145 * s));

        spawnAcc -= dt;
        const maxBombs = Math.round(11 * s);
        if (spawnAcc <= 0 && bombs.length < maxBombs) {
          spawnAcc = Math.max(0.45, 1.05 - (26 - timeLeft) * 0.025);
          bombCounter++;
          const isMega = bombCounter % 4 === 0;
          const a = Math.random() * Math.PI * 2;
          spawnBomb(
            Math.cos(a) * 1.9, Math.sin(a) * 1.9,
            Math.cos(a) * (isMega ? 7.5 : 10.5), Math.sin(a) * (isMega ? 7.5 : 10.5),
            isMega ? 2.9 : 2.45,
            isMega
          );
          if (isMega) showBanner('🔴 MEGA-BOMBA IN ARRIVO!', '#ff006e');
          sfx.click();
        }

        // Update aggressive walking Bob-ombs + Chain Reactions!
        for (let i = bombs.length - 1; i >= 0; i--) {
          const b = bombs[i];
          b.fuse -= dt;
          if (!b.kickedBy) {
            let near = null, nearD = 999;
            for (const f of fighters) {
              if (!f.alive) continue;
              const d = Math.hypot(f.x - b.x, f.z - b.z);
              if (d < nearD) { nearD = d; near = f; }
            }
            if (near && nearD > 0.25) {
              const chaseAccel = b.isMega ? 11.5 : 15.5;
              b.vx += ((near.x - b.x) / nearD) * chaseAccel * dt;
              b.vz += ((near.z - b.z) / nearD) * chaseAccel * dt;
            }
            // Instant detonation if a low-fuse bomb touches a player!
            if (b.fuse < 0.85 && near && nearD < (b.isMega ? 1.55 : 1.15)) {
              b.fuse = 0;
            }
          }
          b.vx *= Math.pow(0.45, dt); b.vz *= Math.pow(0.45, dt);
          b.x += b.vx * dt; b.z += b.vz * dt;
          b.mesh.position.set(b.x, 0, b.z);

          // If kicked off the island, dispose harmlessly!
          if (Math.hypot(b.x, b.z) > arenaR + 1.1) {
            scene.remove(b.mesh);
            bombs.splice(i, 1);
            continue;
          }

          if (b.fuse <= 0) {
            const blastR = b.isMega ? 5.1 : 3.7;
            fx.burst(b.mesh.position, b.isMega ? 0xff006e : 0xff5400, b.isMega ? 38 : 26, b.isMega ? 18 : 14);
            triggerShake(b.isMega ? 0.65 : 0.45);
            sfx.boom();

            // Chain reaction: ignite nearby bombs!
            for (const ob of bombs) {
              if (ob !== b && ob.fuse > 0.2 && Math.hypot(ob.x - b.x, ob.z - b.z) < blastR) {
                ob.fuse = 0.18;
              }
            }

            for (const f of fighters) {
              if (!f.alive) continue;
              const dist = Math.hypot(f.x - b.x, f.z - b.z);
              if (dist < blastR) {
                const nx = (f.x - b.x) / (dist || 1), nz = (f.z - b.z) / (dist || 1);
                const force = ((1 - dist / blastR) * 28 + 20) * (b.isMega ? 1.45 : 1.0);
                f.vx += nx * force; f.vz += nz * force;
                f.stun = 0.35;
                if (b.kickedBy && b.kickedBy !== f.id) {
                  const kicker = fighters.find((x) => x.id === b.kickedBy);
                  if (kicker) {
                    kicker.score += 12;
                    if (kicker.isMe) showBanner(`💣 BOMBA A SEGNO! +12`, '#ffd60a');
                  }
                }
                if (f.isMe) sfx.vibrate(55);
              }
            }
            scene.remove(b.mesh);
            bombs.splice(i, 1);
          }
        }

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const f of fighters) {
          if (!f.alive) { f.x += f.vx * dt; f.z += f.vz * dt; f.vy -= 22 * dt; f.y += f.vy * dt; continue; }
          if (tick) f.score += 2;
          if (f.kickCd > 0) f.kickCd -= dt;
          if (f.stun > 0) f.stun -= dt;
          if (f.isMe) gamepad.setActionCooling(f.kickCd > 0);

          let ix = 0, iz = 0, wantKick = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantKick = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantKick = ri.dash; ri.dash = false; }
          } else {
            const nearB = bombs.find((b) => Math.hypot(b.x - f.x, b.z - f.z) < 3.6);
            if (nearB) {
              const dx = f.x - nearB.x, dz = f.z - nearB.z, d = Math.hypot(dx, dz) || 1;
              if (d < 2.2 && f.kickCd <= 0) wantKick = true;
              ix = (dx / d) * 0.94; iz = (dz / d) * 0.94;
            } else {
              const dc = Math.hypot(f.x, f.z) || 1;
              if (dc > arenaR * 0.55) { ix = (-f.x / dc) * 0.9; iz = (-f.z / dc) * 0.9; }
              else { ix = -f.z / dc * 0.55; iz = f.x / dc * 0.55; }
            }
          }

          if (f.stun <= 0) {
            f.vx += ix * 28 * dt; f.vz += iz * 28 * dt;
          }
          if (wantKick && f.kickCd <= 0 && f.stun <= 0) {
            f.kickCd = 0.72;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 12; f.vz += dz * 12;
            for (const b of bombs) {
              const bd = Math.hypot(b.x - f.x, b.z - f.z);
              if (bd < (b.isMega ? 2.8 : 2.4)) {
                const bx = (b.x - f.x) / (bd || 1), bz = (b.z - f.z) / (bd || 1);
                b.vx = bx * 23; b.vz = bz * 23;
                b.kickedBy = f.id;
                fx.burst(b.mesh.position, 0xffd60a, 12, 8);
                if (f.isMe) { showBanner('💥 BOMBA CALCIATA!', '#ffd60a'); sfx.boom(); sfx.vibrate(22); }
              }
            }
          }

          const drag = f.stun > 0 ? 0.42 : 0.13;
          f.vx *= Math.pow(drag, dt); f.vz *= Math.pow(drag, dt);
          f.x += f.vx * dt; f.z += f.vz * dt;

          const dc = Math.hypot(f.x, f.z) || 0.01;
          if (dc < 2.0) { f.x = (f.x / dc) * 2.0; f.z = (f.z / dc) * 2.0; }

          if (dc > arenaR + 0.25) {
            f.alive = false; f.vy = 6;
            fx.burst(f.mesh.position, 0xff006e, 22, 11);
            showBanner(`💣 ${f.name} VOLA IN ACQUA!`, '#ff006e');
            sfx.boom();
            if (f.isMe) sfx.vibrate(65);
          }
        }

        // PvP shoves!
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.38 && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              a.vx -= nx * 9; a.vz -= nz * 9;
              b.vx += nx * 9; b.vz += nz * 9;
            }
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishGame);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            r: arenaR,
            bm: bombs.map((b) => [b.x, b.z, b.fuse, b.isMega ? 1 : 0]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    const scaleR = arenaR / baseArenaR;
    island.scale.set(scaleR, 1, scaleR);
    rim.scale.set(scaleR, scaleR, 1);

    // Visual pulsing on Bob-ombs when fuse is low!
    for (const b of bombs) {
      const body = b.mesh.getObjectByName('bBody');
      const baseSc = b.isMega ? 1.65 : 1.0;
      if (body) {
        const urgent = b.fuse < 1.0 && Math.floor(ts / 80) % 2 === 0;
        body.material.emissive.setHex(urgent ? 0xff2200 : b.isMega ? 0x550011 : 0x000000);
        b.mesh.scale.setScalar(baseSc * (b.fuse < 0.9 ? 1 + (0.9 - b.fuse) * 0.35 : 1));
      }
    }

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(`💣 IN VITA: ${aliveCount} / ${fighters.length}`, '#ff5400', '#ffffff');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), !f.alive, ts, 1.0);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) { onScore(Math.round(f.score)); setSpectator(!f.alive); gamepad.setVisible(f.alive); }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishGame);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 20. CORDA INFUOCATA 3D — Mario Party Hot Rope Jump!
// Rotating parabolic 3D fire-rope with surprise speed feints (Fast / Slow / Turbo)!
// ============================================================
export function startHotRope3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x1c050d, fogDensity: 0.011, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const span = 8.4 * s;
  camera.position.set(0, 7.2 * s, 14.5 * s);
  camera.lookAt(0, 1.6, 0);

  // Glowing lava below
  const lava = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshBasicMaterial({ color: 0x8f1d00 })
  );
  lava.rotation.x = -Math.PI / 2;
  lava.position.y = -2.4;
  scene.add(lava);

  // Volcanic stone bridge
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(span * 2 + 1.6, 1.1, 4.6),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#3d2336', '#291524', 6), roughness: 0.5 })
  );
  bridge.position.y = -0.55;
  bridge.receiveShadow = true;
  scene.add(bridge);

  // Left & Right Fire-Rope Anchor Towers
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xff5400, emissive: 0x661500, metalness: 0.5, roughness: 0.3 });
  [-span - 0.5, span + 0.5].forEach((tx) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 4.6, 12), towerMat);
    t.position.set(tx, 2.3, 0);
    t.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa5500 }));
    cap.position.set(tx, 4.6, 0);
    scene.add(t, cap);
  });

  // Parabolic 3D Fire Rope made of 17 glowing fireballs!
  const ropeBeads = [];
  const beadGeo = new THREE.SphereGeometry(0.42, 10, 10);
  const beadMat = new THREE.MeshStandardMaterial({ color: 0xff9e00, emissive: 0xff3b00, emissiveIntensity: 0.9 });
  const beadCount = 17;
  for (let i = 0; i < beadCount; i++) {
    const m = new THREE.Mesh(beadGeo, beadMat);
    scene.add(m);
    ropeBeads.push(m);
  }

  // Danger flash strip on the floor showing exact rope-pass line
  const warnLine = new THREE.Mesh(
    new THREE.PlaneGeometry(span * 2, 0.65),
    new THREE.MeshBasicMaterial({ color: 0xff2a55, transparent: true, opacity: 0.35 })
  );
  warnLine.rotation.x = -Math.PI / 2;
  warnLine.position.y = 0.03;
  scene.add(warnLine);

  const fighters = roster.map((p, idx) => {
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    const frac = roster.length === 1 ? 0 : (idx / (roster.length - 1)) - 0.5;
    const x = frac * (span * 1.45);
    const z = (idx % 2 === 0 ? -0.55 : 0.55);
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x, y: 0, z, vy: 0, vx: 0, vz: 0, alive: true, score: 0
    };
  });

  let ropeAngle = 0.4; // starts high in the air so players have time to read it!
  let ropeSpeed = 2.6;
  let speedMode = 'normal'; // 'normal' | 'fast' | 'slow'
  let jumpsCleared = 0;
  let passChecked = false;
  let myInput = { dash: false };
  let timeLeft = 28;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: false,
    actionLabel: '🦘 SALTA!',
    actionStyle: 'touch-hold-center',
    onAction: () => { myInput.dash = true; sfx.dash(); sfx.vibrate(16); }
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

    if (!counting && !isFinishing()) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: 0, iz: 0, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          ropeAngle = snap.ra ?? ropeAngle;
          jumpsCleared = snap.jc ?? jumpsCleared;
          speedMode = snap.sm ?? speedMode;
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.y += (sf.y - f.y) * 0.55; f.z += (sf.z - f.z) * 0.55; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        const inferno = timeLeft <= 10;
        const baseSpd = Math.min(5.9, 2.8 + jumpsCleared * 0.18 + (inferno ? 0.7 : 0));
        const mult = speedMode === 'fast' ? 1.42 : speedMode === 'slow' ? 0.58 : 1.0;
        ropeSpeed = baseSpd * mult;
        ropeAngle += ropeSpeed * dt;

        const sinA = Math.sin(ropeAngle);
        const cosA = Math.cos(ropeAngle);

        // Reset passCheck when rope is high in the air
        if (sinA > 0.4) passChecked = false;

        // Rope sweeps right under players' feet!
        if (sinA < -0.92 && !passChecked) {
          passChecked = true;
          jumpsCleared++;
          sfx.click();

          // Surprise Mario Party speed changes every 2 jumps!
          if (jumpsCleared >= 2 && jumpsCleared % 2 === 0) {
            const modes = ['normal', 'fast', 'slow', 'fast'];
            speedMode = modes[Math.floor(Math.random() * modes.length)];
            if (speedMode === 'fast') { showBanner(inferno ? '⚡ INFERNO TURBO!' : '🔥 TURBO CORDA!', '#ff2a55'); sfx.horn(); }
            else if (speedMode === 'slow') { showBanner('🐌 FINTA LENTA!', '#00f5d4'); sfx.click(); }
          }

          for (const f of fighters) {
            if (!f.alive) continue;
            if (f.y < 0.72) {
              f.alive = false;
              f.vy = 10; f.vz = 11;
              fx.burst(f.mesh.position, 0xff3b00, 22, 11);
              showBanner(`🔥 ${f.name} BRUCIATO!`, '#ff2a55');
              triggerShake(0.45);
              sfx.boom();
              if (f.isMe) sfx.vibrate(65);
            } else {
              const isCombo = jumpsCleared % 5 === 0;
              f.score += isCombo ? 12 : 6;
              if (f.isMe) {
                if (isCombo) { showBanner(`🔥 COMBO ${jumpsCleared} SALTI! +12`, '#ffd60a'); sfx.star(); }
                else sfx.coin();
              }
            }
          }
        }

        for (const f of fighters) {
          if (!f.alive) { f.z += f.vz * dt; f.vy -= 24 * dt; f.y += f.vy * dt; continue; }

          let wantJump = false;
          if (f.id === myPlayerId) { wantJump = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { wantJump = ri.dash; ri.dash = false; }
          } else {
            // Bots react realistically and occasionally get tricked by fast/slow speed feints!
            const failChance = speedMode === 'fast' ? 0.22 : speedMode === 'slow' ? 0.18 : 0.1;
            if (cosA < 0 && sinA < -0.48 && sinA > -0.88 && f.y <= 0.05 && Math.random() > failChance) {
              wantJump = true;
            }
          }

          if (wantJump && f.y <= 0.05) {
            f.vy = 13.0;
            fx.burst(f.mesh.position, 0xffd60a, 6, 4);
          }
          f.vy -= 29 * dt;
          f.y = Math.max(0, f.y + f.vy * dt);
          if (f.y === 0) f.vy = 0;
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishGame);
        }

        netAcc += dt;
        if (netAcc >= 0.05) {
          netAcc = 0;
          onBroadcastSnap({
            ra: ropeAngle, jc: jumpsCleared, sm: speedMode,
            f: fighters.map((f) => ({ id: f.id, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    // Position the 17 parabolic fireballs of the 3D rope!
    const sinA = Math.sin(ropeAngle);
    const cosA = Math.cos(ropeAngle);
    const maxR = 4.35;
    for (let i = 0; i < beadCount; i++) {
      const t = i / (beadCount - 1); // 0..1
      const x = -span + t * (span * 2);
      const sag = Math.sin(t * Math.PI); // 0 at towers, 1 at center
      const r = sag * maxR;
      const y = 4.55 + sinA * r;
      const z = cosA * r * 0.85;
      ropeBeads[i].position.set(x, Math.max(0.22, y), z);
      ropeBeads[i].scale.setScalar(0.85 + Math.sin(ts * 0.02 + i) * 0.18);
    }

    warnLine.material.opacity = sinA < -0.5 ? 0.85 : 0.2;

    const infernoNow = timeLeft <= 10;
    beadMat.color.setHex(infernoNow ? 0x00f5d4 : 0xff9e00);
    beadMat.emissive.setHex(infernoNow ? 0x0077ff : 0xff3b00);

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(
      `${infernoNow ? '⚡ INFERNO' : '🔥 SALTI'}: ${jumpsCleared} • IN VITA: ${aliveCount}/${fighters.length}`,
      infernoNow ? '#00f5d4' : speedMode === 'fast' ? '#ff2a55' : speedMode === 'slow' ? '#00f5d4' : '#ff9e00',
      '#090314'
    );

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, 0, f.y > 0.1 || !f.alive, ts, 1.0);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) { onScore(Math.round(f.score)); setSpectator(!f.alive); gamepad.setVisible(f.alive); }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishGame);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 21. BOSS 1 CONTRO TUTTI 3D — Mario Party 1-vs-All Laser Cannon Boss!
// One Giant Boss in the center fires spread lasers while everyone else survives & grabs crystals!
// ============================================================
export function startBossCannon3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x160322, fogDensity: 0.011, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const arenaR = 9.4 * s;
  camera.position.set(0, 18.2 * s, 14.2 * s);
  camera.lookAt(0, 0, 0.5);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.96, 1.2, 42),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#2e104d', '#1c0833', 7), roughness: 0.35 })
  );
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  scene.add(floor);

  // Center Boss Pedestal + Rotating Laser Cannon Barrel
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.4, 0.65, 20),
    new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0x66002b, metalness: 0.6, roughness: 0.2 })
  );
  pedestal.position.y = 0.32;
  scene.add(pedestal);

  const cannonPivot = new THREE.Group();
  cannonPivot.position.y = 1.05;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.44, 2.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa5500, metalness: 0.85, roughness: 0.15 })
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 1.35;
  cannonPivot.add(barrel);
  scene.add(cannonPivot);

  // Collectible Bonus Crystal (+5 pt) for survivors
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.68),
    new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x008877, metalness: 0.6 })
  );
  crystal.position.set(5.5, 0.95, 0);
  scene.add(crystal);

  // Pick Boss (first player in roster or random in authority; synced via snapshot!)
  let bossIdx = Math.floor(Math.random() * roster.length);
  const fighters = roster.map((p, idx) => {
    const isBoss = idx === bossIdx;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    const a = (idx / Math.max(1, roster.length)) * Math.PI * 2;
    const rad = isBoss ? 0 : 6.4 * s;
    mesh.position.set(Math.cos(a) * rad, isBoss ? 0.65 : 0, Math.sin(a) * rad);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, isBoss, mesh,
      x: mesh.position.x, y: mesh.position.y, z: mesh.position.z,
      vx: 0, vy: 0, vz: 0, dashCd: 0, fireCount: 0, aimAngle: 0, alive: true, score: 0
    };
  });

  const lasers = [];
  const laserGeo = new THREE.SphereGeometry(0.55, 10, 10);
  const laserMat = new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0xff0055, emissiveIntensity: 1.0 });
  function spawnLaser(x, z, vx, vz) {
    const m = new THREE.Mesh(laserGeo, laserMat);
    m.position.set(x, 0.9, z);
    scene.add(m);
    lasers.push({ mesh: m, x, z, vx, vz, life: 1.6 });
  }

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  const amIBoss = Boolean(fighters[bossIdx]?.isMe);
  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: amIBoss ? '🔥 SPARA!' : '💥 SCATTO!',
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

    crystal.rotation.y += 4 * dt;
    crystal.position.y = 0.95 + Math.sin(ts * 0.007) * 0.2;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting && !isFinishing()) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          if (typeof snap.bi === 'number' && snap.bi !== bossIdx) {
            bossIdx = snap.bi;
            fighters.forEach((f, idx) => { f.isBoss = idx === bossIdx; });
          }
          if (snap.ba != null) cannonPivot.rotation.y = snap.ba;
          if (snap.cx != null) crystal.position.set(snap.cx, 0.95, snap.cz);
          const sl = snap.ls || [];
          while (lasers.length < sl.length) spawnLaser(0, 0, 0, 0);
          while (lasers.length > sl.length) scene.remove(lasers.pop().mesh);
          sl.forEach((lb, i) => { lasers[i].mesh.position.set(lb[0], 0.9, lb[1]); });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5, nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt); f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.y += (sf.y - f.y) * 0.5; f.z = nz; f.alive = sf.a; f.score = sf.s;
            }
          }
        }
      } else {
        scoreAcc += dt;
        const tick = scoreAcc >= 0.35;
        if (tick) scoreAcc = 0;

        const boss = fighters[bossIdx];
        for (const f of fighters) {
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);

          let ix = 0, iz = 0, wantAct = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantAct = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantAct = ri.dash; ri.dash = false; }
          } else if (f.isBoss) {
            // Boss AI aims at nearest alive survivor and fires!
            let near = null, nearD = 999;
            for (const o of fighters) {
              if (!o.isBoss && o.alive) {
                const d = Math.hypot(o.x, o.z);
                if (d < nearD) { nearD = d; near = o; }
              }
            }
            if (near) {
              ix = near.x / (nearD || 1);
              iz = near.z / (nearD || 1);
              if (f.dashCd <= 0) wantAct = true;
            }
          } else if (f.alive) {
            // Survivor AI orbits arena, dodges incoming lasers, grabs crystal!
            const nearL = lasers.find((l) => Math.hypot(l.x - f.x, l.z - f.z) < 3.5);
            if (nearL) {
              const dx = f.x - nearL.x, dz = f.z - nearL.z, d = Math.hypot(dx, dz) || 1;
              ix = (dx / d) * 0.95; iz = (dz / d) * 0.95;
            } else {
              const dx = crystal.position.x - f.x, dz = crystal.position.z - f.z, d = Math.hypot(dx, dz) || 1;
              ix = (dx / d) * 0.82; iz = (dz / d) * 0.82;
            }
          }

          if (f.isBoss) {
            f.x = 0; f.y = 0.65; f.z = 0;
            if (Math.hypot(ix, iz) > 0.15) f.aimAngle = Math.atan2(ix, iz);
            cannonPivot.rotation.y = f.aimAngle;
            if (wantAct && f.dashCd <= 0) {
              f.dashCd = 0.42;
              f.fireCount++;
              const isSpread = f.fireCount % 3 === 0;
              const angles = isSpread ? [f.aimAngle - 0.34, f.aimAngle, f.aimAngle + 0.34] : [f.aimAngle];
              angles.forEach((ang) => {
                spawnLaser(Math.sin(ang) * 2.2, Math.cos(ang) * 2.2, Math.sin(ang) * 14.5, Math.cos(ang) * 14.5);
              });
              fx.burst(new THREE.Vector3(Math.sin(f.aimAngle) * 2.4, 1.0, Math.cos(f.aimAngle) * 2.4), 0xff006e, 10, 7);
              sfx.click();
            }
          } else {
            if (!f.alive) { f.x += f.vx * dt; f.z += f.vz * dt; f.vy -= 22 * dt; f.y += f.vy * dt; continue; }
            if (tick) f.score += 2;

            f.vx += ix * 28 * dt; f.vz += iz * 28 * dt;
            if (wantAct && f.dashCd <= 0) {
              f.dashCd = 1.05;
              const len = Math.hypot(ix, iz);
              const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
              const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
              f.vx += dx * 15; f.vz += dz * 15;
              fx.burst(f.mesh.position, 0x00f5d4, 7, 5);
            }
            f.vx *= Math.pow(0.09, dt); f.vz *= Math.pow(0.09, dt);
            f.x += f.vx * dt; f.z += f.vz * dt;

            const dc = Math.hypot(f.x, f.z) || 0.01;
            if (dc < 2.85) { f.x = (f.x / dc) * 2.85; f.z = (f.z / dc) * 2.85; }
            else if (dc > arenaR - 0.65) { f.x = (f.x / dc) * (arenaR - 0.65); f.z = (f.z / dc) * (arenaR - 0.65); }

            if (Math.hypot(f.x - crystal.position.x, f.z - crystal.position.z) < 1.35) {
              f.score += 5;
              fx.burst(crystal.position, 0x00f5d4, 14, 8);
              if (f.isMe) { showBanner('💎 CRISTALLO +5!', '#00f5d4'); sfx.star(); }
              const na = Math.random() * Math.PI * 2, nr = 3.8 + Math.random() * (arenaR - 4.8);
              crystal.position.set(Math.cos(na) * nr, 0.95, Math.sin(na) * nr);
            }
          }
        }

        // Update Boss lasers
        for (let i = lasers.length - 1; i >= 0; i--) {
          const l = lasers[i];
          l.x += l.vx * dt; l.z += l.vz * dt; l.life -= dt;
          l.mesh.position.set(l.x, 0.9, l.z);
          let hit = false;
          for (const f of fighters) {
            if (f.isBoss || !f.alive) continue;
            if (Math.hypot(f.x - l.x, f.z - l.z) < 1.15) {
              hit = true;
              f.alive = false;
              f.vy = 9; f.vx = l.vx * 0.85; f.vz = l.vz * 0.85;
              boss.score += 18;
              fx.burst(f.mesh.position, 0xff006e, 22, 12);
              showBanner(`🤖 ${boss.name} ELIMINA ${f.name}!`, '#ff006e');
              triggerShake(0.45);
              sfx.boom();
              if (f.isMe) sfx.vibrate(65);
              break;
            }
          }
          if (hit || l.life <= 0 || Math.hypot(l.x, l.z) > arenaR + 1.5) {
            scene.remove(l.mesh);
            lasers.splice(i, 1);
          }
        }

        const survivors = fighters.filter((f) => !f.isBoss && f.alive);
        if (survivors.length === 0) {
          boss.score += 20;
          scheduleFinish(`🤖 IL BOSS ${boss.name} STROZZA TUTTI!`, finishGame);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            bi: bossIdx, ba: boss.aimAngle,
            cx: crystal.position.x, cz: crystal.position.z,
            ls: lasers.map((l) => [l.x, l.z]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    const boss = fighters[bossIdx];
    const survCount = fighters.filter((f) => !f.isBoss && f.alive).length;
    setHudPill(`🤖 BOSS: ${boss?.name} • VIVI: ${survCount}`, '#ff006e', '#ffffff');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), !f.alive, ts, f.isBoss ? 1.85 : 1.0);
      if (f.isBoss) f.mesh.rotation.y = cannonPivot.rotation.y;
      else if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.isBoss ? `🤖 BOSS ${f.name}` : f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) { onScore(Math.round(f.score)); setSpectator(!f.alive); gamepad.setVisible(f.alive); }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      fighters.filter((f) => !f.isBoss && f.alive).forEach((s) => { s.score += 20; });
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishGame);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}
