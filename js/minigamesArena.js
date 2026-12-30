import * as THREE from 'three';
import { sfx } from './audio.js?v=23';
import {
  animateFighter3D,
  buildFighter3D,
  collideBoxWall,
  collideCirclePillar,
  colorToHex,
  createScene3D,
  createTouchGamepad,
  getArenaScale,
  getCheckerTexture,
  getLavaTexture,
  Particles3D
} from './minigamesCore.js?v=38';

// ============================================================
// 1. AUTOSCONTRO 3D — Pinball Bumpers + Giant/Turbo Power-Ups + Sudden Death
// ============================================================
export function startBumper3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x0d0428, fogDensity: 0.013, fov: 52 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17.5 * s, 13.8 * s);
  camera.lookAt(0, 0, 0.8);

  const baseRadius = 8.8 * s;
  let arenaRadius = baseRadius;

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius, baseRadius * 0.94, 1.2, 42),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#243b8c', '#182866', 6), roughness: 0.16, metalness: 0.25 })
  );
  platform.position.y = -0.6;
  platform.receiveShadow = true;
  scene.add(platform);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(baseRadius, 0.25, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0xff006e, emissiveIntensity: 0.9 })
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 0.04;
  scene.add(rimRing);

  // 4 Neon Pinball Bumpers for trick-shot ricochets!
  const bumperDist = 3.8 * s;
  const pinBumpers = [
    [bumperDist, 0], [-bumperDist, 0], [0, bumperDist], [0, -bumperDist]
  ].map(([bx, bz]) => {
    const grp = new THREE.Group();
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.85, 1.1, 16),
      new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0x770033, roughness: 0.2, metalness: 0.4 })
    );
    cyl.position.y = 0.55;
    cyl.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.16, 10, 20),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.y = 1.05;
    grp.add(cyl, cap);
    grp.position.set(bx, 0, bz);
    scene.add(grp);
    return { x: bx, z: bz, mesh: grp, pulse: 0 };
  });

  // Center Power-Up Orb (alternates: 'giant' purple vs 'turbo' cyan)
  const powerOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.8),
    new THREE.MeshStandardMaterial({ color: 0xc77dff, emissive: 0x7b2cbf, metalness: 0.6, roughness: 0.15 })
  );
  powerOrb.position.set(0, 1.1, 0);
  scene.add(powerOrb);
  let orbActive = true;
  let orbKind = 'giant'; // 'giant' | 'turbo'
  let orbRespawn = 0;

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const r = Math.min(5.8 * s, baseRadius * 0.68);
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vz: 0,
      alive: true, score: 0, dashCd: 0, giant: 0, turbo: 0, kills: 0, lastHitBy: null
    };
  });

  let myInput = { ix: 0, iz: 0, dash: false };
  const duration = 26;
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

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }

  function finishArena() {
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
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      const isFever = timeLeft <= 9;
      if (isFever && !feverShown) {
        feverShown = true;
        showBanner('🔥 SUDDEN DEATH! SPINTONI x1.5!', '#ff006e');
        sfx.horn();
      }

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) {
          netAcc = 0;
          onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash });
          myInput.dash = false;
        }
        const snap = getSnapshot();
        if (snap) {
          arenaRadius = snap.r ?? baseRadius;
          orbActive = Boolean(snap.oa);
          orbKind = snap.ok || 'giant';
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5;
              const nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt);
              f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.y += (sf.y - f.y) * 0.5; f.z = nz;
              f.alive = sf.a; f.score = sf.s; f.giant = sf.g ? 1 : 0;
            }
          }
        }
      } else {
        if (elapsed > 2.0) {
          const shrinkFrac = Math.min(1, (elapsed - 2.0) / (duration - 2.5));
          arenaRadius = Math.max(3.6 * s, baseRadius - shrinkFrac * (5.2 * s));
        }

        if (!orbActive) {
          orbRespawn -= dt;
          if (orbRespawn <= 0) {
            orbActive = true;
            orbKind = Math.random() < 0.55 ? 'giant' : 'turbo';
          }
        }

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const f of fighters) {
          if (!f.alive) { f.y -= 18 * dt; continue; }
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.giant > 0) f.giant -= dt;
          if (f.turbo > 0) f.turbo -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);
          if (tick) f.score += 1;

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            // Smart Bot: grab center powerup if active, else hunt edge rivals!
            let gx = 0, gz = 0;
            if (orbActive && Math.hypot(f.x, f.z) < 4.5 * s) {
              gx = 0; gz = 0;
            } else if (Math.hypot(f.x, f.z) > arenaRadius * 0.65) {
              gx = 0; gz = 0;
            } else {
              let best = null, bestSc = -999;
              for (const o of fighters) {
                if (o !== f && o.alive) {
                  const sc = Math.hypot(o.x, o.z) * 1.4 - Math.hypot(o.x - f.x, o.z - f.z) - (o.giant > 0 ? 5 : 0);
                  if (sc > bestSc) { bestSc = sc; best = o; }
                }
              }
              if (best) { gx = best.x; gz = best.z; wantDash = Math.hypot(best.x - f.x, best.z - f.z) < 3.2; }
            }
            const dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz) || 1;
            ix = (dx / d) * 0.92; iz = (dz / d) * 0.92;
          }

          const accel = f.turbo > 0 ? 31 : 24;
          f.vx += ix * accel * dt;
          f.vz += iz * accel * dt;

          if (wantDash && f.dashCd <= 0) {
            f.dashCd = f.turbo > 0 ? 0.45 : 0.95;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * (f.giant > 0 ? 15 : 13);
            f.vz += dz * (f.giant > 0 ? 15 : 13);
            fx.burst(f.mesh.position, f.giant > 0 ? 0xc77dff : 0x00f5d4, 9, 7);
          }

          f.vx *= Math.pow(0.945, dt * 60);
          f.vz *= Math.pow(0.945, dt * 60);
          f.x += f.vx * dt;
          f.z += f.vz * dt;

          // Pinball bumper collisions (only while bumper is still inside shrinking ring)
          for (const pb of pinBumpers) {
            if (Math.hypot(pb.x, pb.z) < arenaRadius - 0.5) {
              if (collideCirclePillar(f, pb.x, pb.z, 0.8, 1.55)) {
                pb.pulse = 0.25;
                fx.burst(new THREE.Vector3(pb.x, 0.8, pb.z), 0x00f5d4, 10, 8);
                if (f.isMe) { triggerShake(0.32); sfx.coin(); sfx.vibrate(20); }
              }
            }
          }

          // Center Power-Up pickup
          if (orbActive && Math.hypot(f.x, f.z) < 1.35) {
            orbActive = false;
            orbRespawn = 6.5;
            if (orbKind === 'giant') {
              f.giant = 5.5;
              showBanner(`🟣 ${f.name} DIVENTA GIGANTE!`, '#c77dff');
              fx.burst(powerOrb.position, 0xc77dff, 20, 11);
            } else {
              f.turbo = 5.0;
              showBanner(`⚡ ${f.name}: TURBO RAPIDO!`, '#00f5d4');
              fx.burst(powerOrb.position, 0x00f5d4, 20, 11);
            }
            sfx.star();
          }

          // Fall off edge!
          if (Math.hypot(f.x, f.z) > arenaRadius + 0.35) {
            f.alive = false;
            triggerShake(0.48);
            if (f.lastHitBy) {
              const killer = fighters.find((k) => k.id === f.lastHitBy);
              if (killer) {
                killer.kills++;
                const bonus = 15 + (killer.kills - 1) * 5;
                killer.score += bonus;
                showBanner(`💥 ${killer.name} KO! +${bonus}`, '#ffd60a');
              }
            } else {
              showBanner(`💥 ${f.name} VOLA FUORI!`, '#ff006e');
            }
            fx.burst(f.mesh.position, 0xff006e, 22, 11);
            sfx.boom();
          }
        }

        // Player-vs-Player collisions (Giant deals 1.8x knockback & takes 0.45x!)
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const minD = (a.giant > 0 ? 1.0 : 0.72) + (b.giant > 0 ? 1.0 : 0.72);
            const dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz);
            if (dist < minD && dist > 0.001) {
              const nx = dx / dist, nz = dz / dist, ov = minD - dist;
              a.x -= nx * ov * 0.5; a.z -= nz * ov * 0.5;
              b.x += nx * ov * 0.5; b.z += nz * ov * 0.5;

              const baseK = 9.5 * (isFever ? 1.45 : 1);
              const kA = baseK * (b.giant > 0 ? 1.75 : 1) * (a.giant > 0 ? 0.45 : 1);
              const kB = baseK * (a.giant > 0 ? 1.75 : 1) * (b.giant > 0 ? 0.45 : 1);
              a.vx -= nx * kA; a.vz -= nz * kA;
              b.vx += nx * kB; b.vz += nz * kB;
              a.lastHitBy = b.id; b.lastHitBy = a.id;

              fx.burst(new THREE.Vector3((a.x + b.x) / 2, 0.7, (a.z + b.z) / 2), 0xffd60a, 10, 8);
              if (a.isMe || b.isMe) { triggerShake(0.32); sfx.click(); sfx.vibrate(22); }
            }
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishArena);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            r: arenaRadius, oa: orbActive, ok: orbKind,
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score, g: f.giant > 0 ? 1 : 0 }))
          });
        }
      }
    }

    // Visual updates
    const scaleR = arenaRadius / baseRadius;
    platform.scale.set(scaleR, 1, scaleR);
    rimRing.scale.set(scaleR, scaleR, 1);

    pinBumpers.forEach((pb) => {
      pb.mesh.visible = Math.hypot(pb.x, pb.z) < arenaRadius - 0.3;
      if (pb.pulse > 0) pb.pulse = Math.max(0, pb.pulse - dt);
      pb.mesh.scale.setScalar(1 + pb.pulse * 1.1);
    });

    powerOrb.visible = orbActive;
    powerOrb.material.color.setHex(orbKind === 'giant' ? 0xc77dff : 0x00f5d4);
    powerOrb.material.emissive.setHex(orbKind === 'giant' ? 0x7b2cbf : 0x007766);
    powerOrb.rotation.y += 3.5 * dt;
    powerOrb.position.y = 1.1 + Math.sin(ts * 0.006) * 0.2;

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(`💥 IN VITA: ${aliveCount} / ${fighters.length}`, '#ff006e', '#ffffff');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), f.y > 0.1 || !f.alive, ts, f.giant > 0 ? 1.55 : 1.0);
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

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishArena);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 2. RUBA LA CORONA 3D — Cover Walls + Linked Teleporter Portals + Streak x3!
// ============================================================
export function startCrown3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x14042e, fogDensity: 0.012, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 18 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const arenaR = 9.0 * s;
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.96, 1.2, 42),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#2c1259', '#1e0b42', 6), roughness: 0.3 })
  );
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  scene.add(floor);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(arenaR, 0.22, 10, 44),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  scene.add(rim);

  // 4 Tactical Cover Walls for cat-and-mouse jukes!
  const wd = 4.2 * s;
  const walls = [
    { x: -wd, z: -wd * 0.55, hw: 1.5, hd: 0.4 },
    { x: wd, z: -wd * 0.55, hw: 1.5, hd: 0.4 },
    { x: -wd, z: wd * 0.55, hw: 1.5, hd: 0.4 },
    { x: wd, z: wd * 0.55, hw: 1.5, hd: 0.4 }
  ];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x7209b7, emissive: 0x3a0ca3, roughness: 0.25 });
  walls.forEach((w) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w.hw * 2, 1.4, w.hd * 2), wallMat);
    m.position.set(w.x, 0.7, w.z);
    m.castShadow = true;
    scene.add(m);
  });

  // 2 Linked Cyan Teleporter Portals on opposite edges!
  const pDist = 6.6 * s;
  const portals = [{ x: -pDist, z: 0 }, { x: pDist, z: 0 }];
  portals.forEach((pt) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.16, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(pt.x, 0.12, pt.z);
    scene.add(ring);
  });

  const crownMesh = new THREE.Group();
  const cRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.17, 10, 18),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700, metalness: 0.85, roughness: 0.12 })
  );
  cRing.rotation.x = Math.PI / 2;
  crownMesh.add(cRing, new THREE.PointLight(0xffd60a, 2.5, 8));
  scene.add(crownMesh);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * (4.8 * s), 0, Math.sin(a) * (4.8 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0,
      score: 0, dashCd: 0, portalCd: 0
    };
  });

  let crownHolder = null;
  let crownHoldTime = 0;
  let stealCd = 0;
  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 26;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '💥 SCATTO!',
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
          crownHolder = snap.ch ?? null;
          crownHoldTime = snap.ht ?? 0;
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5, nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt); f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.z = nz; f.score = sf.s;
            }
          }
        }
      } else {
        if (stealCd > 0) stealCd -= dt;
        if (crownHolder) crownHoldTime += dt;
        const mult = crownHoldTime > 6 ? 3 : crownHoldTime > 3 ? 2 : 1;

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const f of fighters) {
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.portalCd > 0) f.portalCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);
          if (tick && crownHolder === f.id) f.score += mult * 2;

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            let gx = 0, gz = 0;
            if (crownHolder === f.id) {
              let near = null, nearD = 999;
              for (const o of fighters) { if (o !== f) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < nearD) { nearD = d; near = o; } } }
              if (near) { gx = f.x + (f.x - near.x); gz = f.z + (f.z - near.z); }
            } else if (crownHolder) {
              const t = fighters.find((x) => x.id === crownHolder);
              if (t) { gx = t.x; gz = t.z; wantDash = Math.hypot(t.x - f.x, t.z - f.z) < 3.2; }
            }
            const dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz) || 1;
            ix = (dx / d) * 0.9; iz = (dz / d) * 0.9;
          }

          const spMult = crownHolder === f.id ? 0.94 : 1.04;
          f.vx += ix * 29 * spMult * dt;
          f.vz += iz * 29 * spMult * dt;

          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 1.0;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 13; f.vz += dz * 13;
            fx.burst(f.mesh.position, 0x00f5d4, 8, 6);
          }

          f.vx *= Math.pow(0.87, dt * 60); f.vz *= Math.pow(0.87, dt * 60);
          f.x += f.vx * dt; f.z += f.vz * dt;

          // Cover wall collisions
          for (const w of walls) collideBoxWall(f, w.x, w.z, w.hw, w.hd);

          // Linked Portal Teleport!
          if (f.portalCd <= 0) {
            for (let pi = 0; pi < 2; pi++) {
              if (Math.hypot(f.x - portals[pi].x, f.z - portals[pi].z) < 1.1) {
                const other = portals[1 - pi];
                f.x = other.x; f.z = other.z;
                f.portalCd = 2.5;
                fx.burst(new THREE.Vector3(other.x, 0.8, other.z), 0x00f5d4, 16, 9);
                if (f.isMe) { showBanner('🌀 TELETRASPORTO!', '#00f5d4'); sfx.star(); sfx.vibrate(20); }
                break;
              }
            }
          }

          const dc = Math.hypot(f.x, f.z);
          if (dc > arenaR - 0.7) { f.x = (f.x / dc) * (arenaR - 0.7); f.z = (f.z / dc) * (arenaR - 0.7); f.vx *= -0.5; f.vz *= -0.5; }
          if (!crownHolder && dc < 1.35) {
            crownHolder = f.id; crownHoldTime = 0; stealCd = 0.85;
            fx.burst(f.mesh.position, 0xffd60a, 18, 9);
            showBanner(`👑 ${f.name} HA LA CORONA!`, '#ffd60a');
            sfx.star();
          }
        }

        // Steal crown on collision
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.45 && d > 0.001) {
              const nx = dx / d, nz = dz / d, ov = 1.45 - d;
              a.x -= nx * ov * 0.5; a.z -= nz * ov * 0.5;
              b.x += nx * ov * 0.5; b.z += nz * ov * 0.5;
              a.vx -= nx * 7; a.vz -= nz * 7; b.vx += nx * 7; b.vz += nz * 7;

              if (stealCd <= 0) {
                if (crownHolder === a.id) {
                  crownHolder = b.id; crownHoldTime = 0; stealCd = 0.9;
                  fx.burst(b.mesh.position, 0xffd60a, 16, 9);
                  showBanner(`👑 ${b.name} RUBA LA CORONA!`, '#ffd60a');
                  triggerShake(0.35); sfx.star();
                } else if (crownHolder === b.id) {
                  crownHolder = a.id; crownHoldTime = 0; stealCd = 0.9;
                  fx.burst(a.mesh.position, 0xffd60a, 16, 9);
                  showBanner(`👑 ${a.name} RUBA LA CORONA!`, '#ffd60a');
                  triggerShake(0.35); sfx.star();
                }
              }
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({ ch: crownHolder, ht: crownHoldTime, f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score })) });
        }
      }
    }

    const mult = crownHoldTime > 6 ? 3 : crownHoldTime > 3 ? 2 : 1;
    const h = fighters.find((f) => f.id === crownHolder);
    setHudPill(h ? `👑 ${h.name} (SERIE x${mult}!)` : '👑 PRENDI LA CORONA AL CENTRO!', '#ffd60a', '#090314');

    if (h) crownMesh.position.set(h.x, 2.2, h.z);
    else crownMesh.position.set(0, 1.15 + Math.sin(ts * 0.005) * 0.25, 0);
    crownMesh.rotation.y += 3.5 * dt;

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), false, ts, 1.0);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, true);
      if (f.isMe) {
        onScore(Math.round(f.score));
        const arrow = f.mesh.getObjectByName('meArrow');
        if (arrow) arrow.position.y = 2.45 + Math.sin(ts * 0.008) * 0.2;
      }
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `👑 VINCE ${w.name}!` : '🏁 FINE!', finishGame);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 3. PATATA BOLLENTE 3D — Obstacles + Bounce Springs + Hero Pass Bonus!
// ============================================================
export function startHotPotato3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x1a0426, fogDensity: 0.013, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17.5 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const arenaR = 8.8 * s;
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.95, 1.2, 40),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#36104a', '#240933', 6), roughness: 0.35 })
  );
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  scene.add(floor);

  // 4 Neon Pillars + 2 Spring Jump Pads
  const pR = 3.8 * s;
  const pillars = [[pR, pR * 0.7], [-pR, pR * 0.7], [pR, -pR * 0.7], [-pR, -pR * 0.7]];
  const pMat = new THREE.MeshStandardMaterial({ color: 0xff7b00, emissive: 0x662200, roughness: 0.3 });
  pillars.forEach(([px, pz]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1.8, 12), pMat);
    m.position.set(px, 0.9, pz);
    m.castShadow = true;
    scene.add(m);
  });

  const springs = [{ x: 0, z: -4.2 * s }, { x: 0, z: 4.2 * s }];
  springs.forEach((sp) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0x9ef01a, emissive: 0x448800 }));
    m.position.set(sp.x, 0.12, sp.z);
    scene.add(m);
  });

  const bombMesh = new THREE.Group();
  const bombBall = new THREE.Mesh(new THREE.SphereGeometry(0.64, 16, 16), new THREE.MeshStandardMaterial({ color: 0x151120, emissive: 0xaa0015, roughness: 0.25 }));
  const bombSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: 0xffd60a }));
  bombSpark.position.y = 0.8;
  const bombLight = new THREE.PointLight(0xff2a55, 3.2, 9);
  bombMesh.add(bombBall, bombSpark, bombLight);
  scene.add(bombMesh);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * (5.2 * s), 0, Math.sin(a) * (5.2 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0,
      alive: true, score: 0, dashCd: 0, escapeBoost: 0
    };
  });

  let bombHolder = fighters[Math.floor(Math.random() * fighters.length)].id;
  let bombTimer = 5.6;
  let passCd = 0;
  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 26;
  let scoreAcc = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    actionLabel: '💥 SCATTO!',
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
          bombHolder = snap.bh ?? bombHolder;
          bombTimer = snap.bt ?? bombTimer;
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
        if (passCd > 0) passCd -= dt;
        bombTimer -= dt;
        if (bombTimer <= 0) {
          const victim = fighters.find((f) => f.id === bombHolder && f.alive);
          if (victim) {
            victim.alive = false;
            triggerShake(0.7);
            fx.burst(victim.mesh.position, 0xff006e, 28, 14);
            showBanner(`💥 ${victim.name} ESPLOSO!`, '#ff3b5c');
            sfx.boom();
            sfx.vibrate([70, 30, 70]);
          }
          const surv = fighters.filter((f) => f.alive);
          surv.forEach((s) => { s.score += 12; });
          if (surv.length <= 1) {
            if (surv[0]) surv[0].score += 20;
            scheduleFinish(surv[0] ? `🏆 VINCE ${surv[0].name}!` : '🏁 FINE!', finishGame);
          } else {
            bombHolder = surv[Math.floor(Math.random() * surv.length)].id;
            bombTimer = Math.max(3.2, 5.4 - (roster.length - surv.length) * 0.45);
          }
        }

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const f of fighters) {
          if (!f.alive) { f.y -= 18 * dt; continue; }
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.escapeBoost > 0) f.escapeBoost -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);
          if (tick) f.score += 1;

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            let gx = 0, gz = 0;
            if (bombHolder === f.id) {
              let best = null, bestD = 999;
              for (const o of fighters) { if (o !== f && o.alive) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bestD) { bestD = d; best = o; } } }
              if (best) { gx = best.x; gz = best.z; wantDash = bestD < 3.0; }
            } else {
              const bh = fighters.find((x) => x.id === bombHolder);
              if (bh) { gx = f.x + (f.x - bh.x); gz = f.z + (f.z - bh.z); }
            }
            const dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz) || 1;
            ix = (dx / d) * 0.9; iz = (dz / d) * 0.9;
          }

          const mult = bombHolder === f.id ? 1.18 : f.escapeBoost > 0 ? 1.35 : 1.0;
          f.vx += ix * 28 * mult * dt;
          f.vz += iz * 28 * mult * dt;

          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 0.95;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 13; f.vz += dz * 13;
            fx.burst(f.mesh.position, 0x00f5d4, 8, 6);
          }

          f.vx *= Math.pow(0.87, dt * 60); f.vz *= Math.pow(0.87, dt * 60);
          f.x += f.vx * dt; f.z += f.vz * dt;

          // Spring pads launch you high over obstacles!
          for (const sp of springs) {
            if (Math.hypot(f.x - sp.x, f.z - sp.z) < 1.15 && f.y <= 0.1) {
              f.vy = 11.5;
              f.vx *= 1.35; f.vz *= 1.35;
              fx.burst(f.mesh.position, 0x9ef01a, 10, 7);
              if (f.isMe) { sfx.step(); sfx.vibrate(18); }
            }
          }
          f.vy -= 26 * dt;
          f.y = Math.max(0, f.y + f.vy * dt);
          if (f.y === 0) f.vy = 0;

          if (f.y < 1.5) {
            for (const [px, pz] of pillars) collideCirclePillar(f, px, pz, 0.82, 0.8);
          }

          const dc = Math.hypot(f.x, f.z);
          if (dc > arenaR - 0.7) { f.x = (f.x / dc) * (arenaR - 0.7); f.z = (f.z / dc) * (arenaR - 0.7); f.vx *= -0.5; f.vz *= -0.5; }
        }

        // Bomb pass with Last-Second Hero Bonus!
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive || Math.abs(a.y - b.y) > 1.2) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.48 && d > 0.001) {
              const nx = dx / d, nz = dz / d, ov = 1.48 - d;
              a.x -= nx * ov * 0.5; a.z -= nz * ov * 0.5;
              b.x += nx * ov * 0.5; b.z += nz * ov * 0.5;
              a.vx -= nx * 7; a.vz -= nz * 7; b.vx += nx * 7; b.vz += nz * 7;

              if (passCd <= 0 && (bombHolder === a.id || bombHolder === b.id)) {
                const passer = bombHolder === a.id ? a : b;
                const receiver = bombHolder === a.id ? b : a;
                bombHolder = receiver.id;
                passCd = 0.65;
                passer.escapeBoost = 1.2;
                if (bombTimer < 1.2) {
                  passer.score += 10;
                  showBanner(`😱 ${passer.name} BRIVIDO +10!`, '#00f5d4');
                } else {
                  showBanner(`💣 BOMBA A ${receiver.name}!`, '#ff3b5c');
                }
                sfx.coin();
              }
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({ bh: bombHolder, bt: bombTimer, f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score })) });
        }
      }
    }

    const h = fighters.find((f) => f.id === bombHolder && f.alive);
    if (h) {
      setHudPill(`💣 ${h.name}: ${bombTimer.toFixed(1)}s`, bombTimer < 1.8 ? '#ff3b5c' : '#ffd60a', bombTimer < 1.8 ? '#fff' : '#090314');
      bombMesh.visible = true;
      bombMesh.position.set(h.x, h.y + 2.2, h.z);
      bombMesh.scale.setScalar(1 + Math.sin(ts * (0.016 + (6 - bombTimer) * 0.007)) * 0.3);
      bombLight.intensity = 2 + Math.sin(ts * 0.028) * 2;
    } else bombMesh.visible = false;

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), f.y > 0.1 || !f.alive, ts, 1.0);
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
// 4. PAVIMENTO CHE CROLLA 3D — 2-FLOOR FALL GUYS HEX-A-GONE!
// ============================================================
export function startHexFall3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x0e0324, fogDensity: 0.012, fov: 54 });
  const fx = new Particles3D(scene);

  const gridN = roster.length <= 6 ? 7 : roster.length <= 9 ? 8 : 9;
  const s = gridN / 7;
  const tileSize = 1.95;
  const half = ((gridN - 1) * tileSize) / 2;
  const floorY = [0, -5.2]; // TWO VERTICAL FLOORS!
  const tiles = [];
  const tileGeo = new THREE.BoxGeometry(tileSize - 0.14, 0.44, tileSize - 0.14);
  const floorPalettes = [
    [0x00f5d4, 0xff006e, 0xffd60a],
    [0x9ef01a, 0xc77dff, 0xff7b00]
  ];

  for (let fl = 0; fl < 2; fl++) {
    for (let r = 0; r < gridN; r++) {
      for (let c = 0; c < gridN; c++) {
        const isGold = ((r * 7 + c * 13 + fl * 5) % 17 === 0);
        const col = isGold ? 0xffd60a : floorPalettes[fl][(r + c) % 3];
        const mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: isGold ? 0.55 : 0.2,
          roughness: 0.22
        });
        const mesh = new THREE.Mesh(tileGeo, mat);
        const x = c * tileSize - half;
        const z = r * tileSize - half;
        mesh.position.set(x, floorY[fl] - 0.24, z);
        mesh.receiveShadow = true;
        scene.add(mesh);
        tiles.push({ idx: tiles.length, fl, x, z, isGold, goldTaken: false, mesh, state: 0, timer: 0 });
      }
    }
  }

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * 4.2, 0, Math.sin(a) * 4.2);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0, floor: 0, alive: true, score: 0
    };
  });

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 28;
  let elapsed = 0;
  let scoreAcc = 0;
  let netAcc = 0;
  let camY = 16.5 * s;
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
            if (f) {
              f.x += (sf.x - f.x) * 0.5; f.y += (sf.y - f.y) * 0.5; f.z += (sf.z - f.z) * 0.5;
              f.alive = sf.a; f.score = sf.s; f.floor = sf.fl ?? 0;
            }
          }
        }
      } else {
        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        for (const t of tiles) {
          if (t.state === 1) { t.timer -= dt; if (t.timer <= 0) t.state = 2; }
        }

        const crackTime = Math.max(0.45, 0.8 - elapsed * 0.014);

        for (const f of fighters) {
          if (!f.alive) { f.y -= 18 * dt; continue; }
          if (tick) f.score += f.floor === 0 ? 3 : 2; // Bonus for staying on upper floor!

          let ix = 0, iz = 0, wantJump = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantJump = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantJump = ri.dash; ri.dash = false; }
          } else {
            let best = null, bestD = 999;
            for (const t of tiles) {
              if (t.fl === f.floor && t.state === 0) {
                const d = Math.hypot(t.x - f.x, t.z - f.z);
                if (d < bestD && d > 0.65) { bestD = d; best = t; }
              }
            }
            if (best) {
              const dx = best.x - f.x, dz = best.z - f.z, len = Math.hypot(dx, dz) || 1;
              ix = (dx / len) * 0.9; iz = (dz / len) * 0.9;
              if (bestD > 2.2 && f.y <= floorY[f.floor] + 0.08) wantJump = true;
            }
          }

          f.vx = ix * 6.8; f.vz = iz * 6.8;
          f.x += f.vx * dt; f.z += f.vz * dt;

          const curFloorY = floorY[f.floor];
          if (wantJump && Math.abs(f.y - curFloorY) < 0.12) {
            f.vy = 10.6;
            fx.burst(f.mesh.position, 0x00f5d4, 6, 4);
          }
          f.vy -= 26 * dt;
          f.y += f.vy * dt;

          // Check landing on current floor or dropping to Floor 2!
          if (f.vy <= 0) {
            let landed = false;
            for (let fl = f.floor; fl < 2; fl++) {
              const fy = floorY[fl];
              if (f.y <= fy + 0.15 && f.y >= fy - 0.9) {
                for (const t of tiles) {
                  if (t.fl === fl && t.state < 2 && Math.abs(f.x - t.x) < tileSize * 0.52 && Math.abs(f.z - t.z) < tileSize * 0.52) {
                    landed = true;
                    f.y = fy; f.vy = 0;
                    if (fl > f.floor) {
                      f.floor = fl;
                      if (f.isMe) { showBanner('⬇️ PIANO 2! ULTIMA CHANCE!', '#ffd60a'); sfx.bad(); }
                    }
                    if (t.isGold && !t.goldTaken) {
                      t.goldTaken = true;
                      f.score += 8;
                      fx.burst(f.mesh.position, 0xffd60a, 12, 7);
                      if (f.isMe) { showBanner('⭐ PIASTRELLA ORO +8!', '#ffd60a'); sfx.star(); }
                    }
                    if (elapsed > 0.9 && t.state === 0) { t.state = 1; t.timer = crackTime; }
                    break;
                  }
                }
              }
              if (landed) break;
            }
            if (!landed && f.y < floorY[1] - 1.4) {
              f.alive = false;
              fx.burst(f.mesh.position, 0xff006e, 16, 8);
              showBanner(`🕳️ ${f.name} ELIMINATO!`, '#ff3b5c');
              sfx.bad();
            }
          }
        }

        const alive = fighters.filter((f) => f.alive);
        if (alive.length <= 1) {
          if (alive[0]) alive[0].score += 20;
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishHex);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            t: tiles.map((t) => t.state),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score, fl: f.floor }))
          });
        }
      }
    }

    for (const t of tiles) {
      if (t.state === 1) {
        t.mesh.material.emissive.setHex(0xff0022);
        t.mesh.material.emissiveIntensity = 0.9;
        t.mesh.position.y = floorY[t.fl] - 0.24 + (Math.random() - 0.5) * 0.1;
      } else if (t.state === 2) {
        t.mesh.position.y -= 17 * dt;
        if (t.mesh.position.y < floorY[t.fl] - 10) t.mesh.visible = false;
      }
    }

    const me = fighters.find((f) => f.isMe) || fighters[0];
    const targetCamY = (me.floor === 1 ? 11.8 : 16.8) * s;
    camY += (targetCamY - camY) * Math.min(1, dt * 5);
    camera.position.set(0, camY, 13.5 * s);
    camera.lookAt(0, me.floor === 1 ? -4.5 : 0, 0.5);

    const aliveHex = fighters.filter((f) => f.alive).length;
    setHudPill(`🌈 PIANO ${me.floor + 1} • IN VITA: ${aliveHex}/${fighters.length}`, me.floor === 0 ? '#9ef01a' : '#ffd60a', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), Math.abs(f.vy) > 0.4 || !f.alive, ts, 1.0);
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

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...fighters].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishHex);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 5. RISSA PER L'ORO 3D — Telegraphed Sky Drops + Coin-Steal on Dash!
// ============================================================
export function startGoldRush3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x15042e, fogDensity: 0.013, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17.5 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const arenaR = 8.8 * s;
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.95, 1.2, 40),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#2e135e', '#200b42', 6), roughness: 0.3 })
  );
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  scene.add(floor);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * (4.8 * s), 0, Math.sin(a) * (4.8 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0, score: 0, dashCd: 0, stealCd: 0
    };
  });

  const drops = []; // { mesh, x, z, kind, pts }
  const telegraphs = []; // { ring, x, z, kind, timer }
  const coinGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.16, 12); coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x774400, metalness: 0.8 });
  const gemGeo = new THREE.OctahedronGeometry(0.8);
  const gemMat = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x008877, metalness: 0.6 });

  function addDrop(x, z, kind) {
    const m = new THREE.Mesh(kind === 'gem' ? gemGeo : coinGeo, kind === 'gem' ? gemMat : coinMat);
    m.position.set(x, 0.8, z);
    m.castShadow = true;
    scene.add(m);
    drops.push({ mesh: m, x, z, kind, pts: kind === 'gem' ? 15 : 2 });
  }

  function addTelegraph(x, z, kind) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, kind === 'bomb' ? 2.2 : 1.35, 24),
      new THREE.MeshBasicMaterial({ color: kind === 'bomb' ? 0xff2a55 : 0x00f5d4, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.05, z);
    scene.add(ring);
    telegraphs.push({ ring, x, z, kind, timer: 1.25 });
  }

  let dropAcc = 0;
  let teleAcc = 1.4;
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
    actionLabel: '💥 RUBA!',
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
          if (Array.isArray(snap.d)) {
            while (drops.length > snap.d.length) scene.remove(drops.pop().mesh);
            snap.d.forEach((sd, idx) => {
              if (!drops[idx]) addDrop(sd[0], sd[1], sd[2]);
              drops[idx].x = sd[0]; drops[idx].z = sd[1];
              drops[idx].mesh.position.set(sd[0], 0.8, sd[1]);
            });
          }
          if (Array.isArray(snap.tg)) {
            while (telegraphs.length > snap.tg.length) scene.remove(telegraphs.pop().ring);
            snap.tg.forEach((st, idx) => {
              if (!telegraphs[idx]) addTelegraph(st[0], st[1], st[2]);
              const t = telegraphs[idx];
              t.x = st[0]; t.z = st[1]; t.kind = st[2]; t.timer = st[3];
              t.ring.position.set(st[0], 0.05, st[1]);
              t.ring.material.color.setHex(st[2] === 'bomb' ? 0xff2a55 : 0x00f5d4);
              t.ring.scale.setScalar(0.35 + Math.max(0, st[3] / 1.25) * 0.65);
            });
          }
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5, nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt); f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.z = nz; f.score = sf.s;
            }
          }
        }
      } else {
        dropAcc += dt;
        if (dropAcc >= 0.45 && drops.length < Math.round(14 * s)) {
          dropAcc = 0;
          const a = Math.random() * Math.PI * 2, r = Math.random() * (arenaR - 1.6);
          addDrop(Math.cos(a) * r, Math.sin(a) * r, 'coin');
        }

        // Telegraphed Mega-Diamond (+15) or Giant Meteor Bomb!
        teleAcc -= dt;
        if (teleAcc <= 0) {
          teleAcc = 2.4;
          const a = Math.random() * Math.PI * 2, r = Math.random() * (arenaR - 2.2);
          addTelegraph(Math.cos(a) * r, Math.sin(a) * r, Math.random() < 0.55 ? 'gem' : 'bomb');
        }

        for (let i = telegraphs.length - 1; i >= 0; i--) {
          const tg = telegraphs[i];
          tg.timer -= dt;
          tg.ring.scale.setScalar(0.35 + (tg.timer / 1.25) * 0.65);
          if (tg.timer <= 0) {
            scene.remove(tg.ring);
            telegraphs.splice(i, 1);
            if (tg.kind === 'gem') {
              addDrop(tg.x, tg.z, 'gem');
              fx.burst(new THREE.Vector3(tg.x, 0.8, tg.z), 0x00f5d4, 16, 8);
              sfx.star();
            } else {
              fx.burst(new THREE.Vector3(tg.x, 0.6, tg.z), 0xff2a55, 26, 14);
              triggerShake(0.55);
              sfx.boom();
              for (const f of fighters) {
                const dist = Math.hypot(f.x - tg.x, f.z - tg.z);
                if (dist < 2.6) {
                  f.score = Math.max(0, f.score - 6);
                  const nx = (f.x - tg.x) / (dist || 1), nz = (f.z - tg.z) / (dist || 1);
                  f.vx += nx * 16; f.vz += nz * 16;
                  if (f.isMe) { showBanner('☄️ METEORA -6!', '#ff3b5c'); sfx.vibrate(55); }
                }
              }
            }
          }
        }

        for (const f of fighters) {
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.stealCd > 0) f.stealCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.dashCd > 0);

          let ix = 0, iz = 0, wantDash = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantDash = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantDash = ri.dash; ri.dash = false; }
          } else {
            // Bot dodges red telegraph rings, else rushes mega-gems/coins!
            const danger = telegraphs.find((t) => t.kind === 'bomb' && Math.hypot(t.x - f.x, t.z - f.z) < 3.0);
            let gx = 0, gz = 0;
            if (danger) { gx = f.x + (f.x - danger.x); gz = f.z + (f.z - danger.z); }
            else if (drops.length > 0) {
              let best = drops[0], bestSc = 999;
              for (const dr of drops) {
                const sc = Math.hypot(dr.x - f.x, dr.z - f.z) - (dr.kind === 'gem' ? 5 : 0);
                if (sc < bestSc) { bestSc = sc; best = dr; }
              }
              gx = best.x; gz = best.z;
            }
            const dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz) || 1;
            ix = (dx / d) * 0.9; iz = (dz / d) * 0.9;
          }

          f.vx += ix * 28 * dt; f.vz += iz * 28 * dt;
          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 0.9;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 13; f.vz += dz * 13;
            fx.burst(f.mesh.position, 0x00f5d4, 8, 6);
          }
          f.vx *= Math.pow(0.87, dt * 60); f.vz *= Math.pow(0.87, dt * 60);
          f.x += f.vx * dt; f.z += f.vz * dt;

          const dc = Math.hypot(f.x, f.z);
          if (dc > arenaR - 0.7) { f.x = (f.x / dc) * (arenaR - 0.7); f.z = (f.z / dc) * (arenaR - 0.7); }

          for (let di = drops.length - 1; di >= 0; di--) {
            if (Math.hypot(f.x - drops[di].x, f.z - drops[di].z) < 1.3) {
              const dr = drops[di];
              f.score += dr.pts;
              fx.burst(dr.mesh.position, dr.kind === 'gem' ? 0x00f5d4 : 0xffd60a, 12, 8);
              if (f.isMe) {
                if (dr.kind === 'gem') { showBanner('💎 MEGA +15!', '#00f5d4'); sfx.star(); }
                else sfx.coin();
                sfx.vibrate(14);
              }
              scene.remove(dr.mesh);
              drops.splice(di, 1);
            }
          }
        }

        // Coin-Steal on fast Dash collision!
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.45 && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              const spA = Math.hypot(a.vx, a.vz), spB = Math.hypot(b.vx, b.vz);
              a.vx -= nx * 7; a.vz -= nz * 7; b.vx += nx * 7; b.vz += nz * 7;
              if (spA > 9 && b.score >= 4 && b.stealCd <= 0) {
                b.score -= 4; b.stealCd = 1.5;
                addDrop(b.x + nx * 1.5, b.z + nz * 1.5, 'coin');
                addDrop(b.x - nz * 1.5, b.z + nx * 1.5, 'coin');
                if (a.isMe) showBanner(`💥 RUBATE MONETE A ${b.name}!`, '#ffd60a');
              } else if (spB > 9 && a.score >= 4 && a.stealCd <= 0) {
                a.score -= 4; a.stealCd = 1.5;
                addDrop(a.x - nx * 1.5, a.z - nz * 1.5, 'coin');
                addDrop(a.x + nz * 1.5, a.z - nx * 1.5, 'coin');
                if (b.isMe) showBanner(`💥 RUBATE MONETE A ${a.name}!`, '#ffd60a');
              }
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            d: drops.map((d) => [d.x, d.z, d.kind]),
            tg: telegraphs.map((t) => [t.x, t.z, t.kind, t.timer]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score }))
          });
        }
      }
    }

    for (const dr of drops) dr.mesh.rotation.y += 4.2 * dt;
    const top = [...fighters].sort((a, b) => b.score - a.score)[0];
    if (top) setHudPill(`🪙 LEADER: ${top.name} (${Math.round(top.score)})`, '#ffd60a', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), false, ts, 1.0);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, true);
      if (f.isMe) onScore(Math.round(f.score));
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
// 6. JUMP CLUB 3D — 8 Falling Pie Wedges + Beam Direction Reverse!
// ============================================================
export function startJumpClub3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 16 * s, 14.5 * s);
  camera.lookAt(0, 0.5, 0.5);

  const outerR = 8.4 * s;
  const innerR = 2.1;

  // 8 independent pie-slice floor wedges that can shake & drop away!
  const wedgeAngle = (Math.PI * 2) / 8;
  const wedges = [];
  for (let i = 0; i < 8; i++) {
    const startA = i * wedgeAngle;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(outerR, outerR * 0.96, 1.0, 8, 1, false, startA, wedgeAngle - 0.03),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x341573 : 0x240e54, roughness: 0.28 })
    );
    mesh.position.y = -0.5;
    mesh.receiveShadow = true;
    scene.add(mesh);
    wedges.push({ idx: i, startA, mesh, state: 0 }); // 0=solid, 1=shaking, 2=fallen
  }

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

  const myShadow = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 20), new THREE.MeshBasicMaterial({ color: 0xffd60a, side: THREE.DoubleSide }));
  myShadow.rotation.x = -Math.PI / 2;
  myShadow.position.y = 0.03;
  scene.add(myShadow);

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * (5.2 * s), 0, Math.sin(a) * (5.2 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, y: 0, z: mesh.position.z, vx: 0, vy: 0, vz: 0, alive: true, score: 0
    };
  });

  let lowerAngle = 0.4;
  let upperAngle = 1.8;
  let beamSpeed = 1.25;
  let beamDir = 1;
  let reversed = false;
  let wedgeDropTimer = 4.8;
  let shakingWedge = -1;
  let shakeTimer = 0;
  let elapsed = 0;
  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 26;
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

  function getWedgeIdx(x, z) {
    // CylinderGeometry theta=0 starts along +Z and goes counter-clockwise toward +X!
    let theta = Math.atan2(x, z);
    if (theta < 0) theta += Math.PI * 2;
    return Math.floor(theta / wedgeAngle) % 8;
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
          lowerAngle = snap.la ?? lowerAngle; upperAngle = snap.ua ?? upperAngle;
          (snap.w || []).forEach((st, idx) => { if (wedges[idx]) wedges[idx].state = st; });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.5; f.y += (sf.y - f.y) * 0.5; f.z += (sf.z - f.z) * 0.5; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        elapsed += dt;
        if (!reversed && elapsed > 12) {
          reversed = true;
          beamDir = -1;
          showBanner('🔄 INVERSIONE BARRE!', '#00f5d4');
          sfx.horn();
        }
        beamSpeed = Math.min(3.3, beamSpeed + dt * 0.085);
        lowerAngle += beamSpeed * beamDir * dt;
        upperAngle -= beamSpeed * 0.52 * beamDir * dt;

        // Drop a random pie wedge every ~4.8s (leave at least 3 wedges!)
        if (shakingWedge === -1) {
          wedgeDropTimer -= dt;
          const solids = wedges.filter((w) => w.state === 0);
          if (wedgeDropTimer <= 0 && solids.length > 3) {
            const pick = solids[Math.floor(Math.random() * solids.length)];
            pick.state = 1;
            shakingWedge = pick.idx;
            shakeTimer = 1.6;
            showBanner('⚠️ SPICCHIO IN CROLLO!', '#ff3b5c');
            sfx.click();
          }
        } else {
          shakeTimer -= dt;
          if (shakeTimer <= 0) {
            wedges[shakingWedge].state = 2;
            shakingWedge = -1;
            wedgeDropTimer = 4.2;
            sfx.bad();
          }
        }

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
            const wi = getWedgeIdx(f.x, f.z);
            if (wedges[wi].state > 0) {
              // Move toward a solid wedge!
              const safe = wedges.find((w) => w.state === 0);
              if (safe) {
                const a = safe.startA + wedgeAngle / 2;
                const gx = Math.sin(a) * (5 * s), gz = Math.cos(a) * (5 * s);
                const d = Math.hypot(gx - f.x, gz - f.z) || 1;
                ix = (gx - f.x) / d; iz = (gz - f.z) / d;
              }
            }
            if (Math.abs(f.x * (-bz) + f.z * bx) < 1.4 && f.y <= 0.05 && Math.random() > 0.1) wantJump = true;
          }

          f.x += ix * 6.4 * dt; f.z += iz * 6.4 * dt;
          const r = Math.hypot(f.x, f.z) || 0.01;
          if (r < innerR + 0.65) { f.x = (f.x / r) * (innerR + 0.65); f.z = (f.z / r) * (innerR + 0.65); }
          else if (r > outerR - 0.5) { f.x = (f.x / r) * (outerR - 0.5); f.z = (f.z / r) * (outerR - 0.5); }

          if (wantJump && f.y <= 0.05) { f.vy = 12.6; fx.burst(f.mesh.position, 0x9ef01a, 6, 4); }
          f.vy -= 28 * dt;
          f.y += f.vy * dt;

          const wi = getWedgeIdx(f.x, f.z);
          if (f.y <= 0) {
            if (wedges[wi].state < 2) { f.y = 0; f.vy = 0; }
            else if (f.y < -1.2) {
              f.alive = false;
              showBanner(`🕳️ ${f.name} NEL VUOTO!`, '#ff3b5c');
              sfx.bad();
            }
          }

          const hitLower = Math.abs(f.x * (-bz) + f.z * bx) < 0.7 && f.y < 0.8 && f.y > -0.4;
          const dotUpper = f.x * ux + f.z * uz;
          const hitUpper = dotUpper > 0 && Math.abs(f.x * (-uz) + f.z * ux) < 0.72 && f.y > 0.5 && f.y < 2.1;

          if (elapsed > 1.1 && (hitLower || hitUpper)) {
            f.alive = false;
            f.vx = (f.x / r) * 15; f.vz = (f.z / r) * 15; f.vy = 8.5;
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
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishGame);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            la: lowerAngle, ua: upperAngle,
            w: wedges.map((w) => w.state),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    wedges.forEach((w) => {
      if (w.state === 1) {
        w.mesh.material.emissive.setHex(0xff0022);
        w.mesh.material.emissiveIntensity = 0.75;
        w.mesh.position.y = -0.5 + (Math.random() - 0.5) * 0.14;
      } else if (w.state === 2) {
        w.mesh.position.y -= 16 * dt;
        if (w.mesh.position.y < -14) w.mesh.visible = false;
      }
    });

    lowerPivot.rotation.y = lowerAngle;
    upperPivot.rotation.y = upperAngle;

    const aliveJc = fighters.filter((f) => f.alive).length;
    setHudPill(`🎡 IN VITA: ${aliveJc} / ${fighters.length}`, '#9ef01a', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), f.y > 0.1 || !f.alive, ts, 1.0);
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
// 7. COLORE GIUSTO 3D — Hexagon Heat + Risky Bonus Star on Unsafe Tile!
// ============================================================
export function startColorMatch3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x20041c, fogDensity: 0.012, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const lavaTex = getLavaTexture();
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(56 * s, 56 * s), new THREE.MeshBasicMaterial({ map: lavaTex }));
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

  const padR = 2.55 * s;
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

  // Risky Bonus Crystal that spawns on an UNSAFE island for bold players (+10)!
  const bonusCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.75),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700, metalness: 0.8 })
  );
  scene.add(bonusCrystal);
  let bonusPadIdx = 0;
  let bonusActive = true;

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
  bonusPadIdx = (safeIdx + 3) % 6;

  // Classic Mario Party Hexagon Heat Center Flagpole showing the safe color in 3D!
  const flagGroup = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 4.4, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.2 })
  );
  pole.position.y = 2.2;
  const flagMat = new THREE.MeshStandardMaterial({ color: pads[safeIdx].col, emissive: pads[safeIdx].col, emissiveIntensity: 0.45, roughness: 0.2 });
  const flagCloth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.14), flagMat);
  flagCloth.position.set(1.08, 3.65, 0);
  const flagOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 }));
  flagOrb.position.y = 4.45;
  flagGroup.add(pole, flagCloth, flagOrb);
  scene.add(flagGroup);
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
    bonusCrystal.rotation.y += 4 * dt;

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
          safeIdx = snap.si ?? safeIdx; phase = snap.ph ?? phase; phaseTimer = snap.pt ?? phaseTimer;
          bonusPadIdx = snap.bi ?? bonusPadIdx; bonusActive = Boolean(snap.ba);
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.5; f.y += (sf.y - f.y) * 0.5; f.z += (sf.z - f.z) * 0.5; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        phaseTimer -= dt;
        if (phase === 'choose' && phaseTimer <= 0) {
          phase = 'drop';
          phaseTimer = 1.45;
          bonusActive = false;
          triggerShake(0.42);
          sfx.boom();
          const sp = pads[safeIdx];
          for (const f of fighters) {
            if (!f.alive) continue;
            if (Math.hypot(f.x - sp.x, f.z - sp.z) > padR + 0.12) {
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
            scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishGame);
          }
        } else if (phase === 'drop' && phaseTimer <= 0) {
          roundNum++;
          phase = 'choose';
          safeIdx = Math.floor(Math.random() * 6);
          bonusPadIdx = (safeIdx + 2 + Math.floor(Math.random() * 3)) % 6;
          bonusActive = true;
          phaseTimer = Math.max(1.5, 3.2 - roundNum * 0.34);
          sfx.coin();
        }

        const safePad = pads[safeIdx];
        const bp = pads[bonusPadIdx];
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
            if (d > 0.65) { ix = (dx / d) * 0.92; iz = (dz / d) * 0.92; }
            else if (phaseTimer < 0.7) wantDash = true;
          }

          f.vx += (ix * 8.8 - f.vx) * Math.min(1, dt * 10);
          f.vz += (iz * 8.8 - f.vz) * Math.min(1, dt * 10);

          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 1.0;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 12.5; f.vz += dz * 12.5;
            fx.burst(f.mesh.position, 0x00f5d4, 7, 5);
          }

          const lim = 7.6 * s;
          f.x = Math.max(-lim, Math.min(lim, f.x + f.vx * dt));
          f.z = Math.max(-lim, Math.min(lim, f.z + f.vz * dt));

          if (bonusActive && Math.hypot(f.x - bp.x, f.z - bp.z) < 1.35) {
            bonusActive = false;
            f.score += 10;
            fx.burst(bonusCrystal.position, 0xffd60a, 16, 9);
            showBanner(`⭐ ${f.name} RISCHIA E VINCE +10!`, '#ffd60a');
            sfx.star();
          }
        }

        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.38 && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              a.vx -= nx * 7.2; a.vz -= nz * 7.2;
              b.vx += nx * 7.2; b.vz += nz * 7.2;
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            si: safeIdx, ph: phase, pt: phaseTimer, bi: bonusPadIdx, ba: bonusActive,
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    const sp = pads[safeIdx];
    const bp = pads[bonusPadIdx];
    bonusCrystal.visible = bonusActive && phase === 'choose';
    bonusCrystal.position.set(bp.x, 1.15 + Math.sin(ts * 0.007) * 0.2, bp.z);

    setHudPill(
      phase === 'choose' ? `CORRI SUL ${sp.name}! (${phaseTimer.toFixed(1)}s)` : `🌋 CROLLO! SALVI SUL ${sp.name}!`,
      sp.css, '#090314'
    );

    pads.forEach((p, idx) => {
      const warnShake = phase === 'choose' && phaseTimer < 0.5 && idx !== safeIdx ? (Math.random() - 0.5) * 0.14 : 0;
      const targetY = phase === 'drop' && idx !== safeIdx ? -5.5 : -0.5 + warnShake;
      p.mesh.position.y += (targetY - p.mesh.position.y) * Math.min(1, dt * 11);
    });

    // Update Mario Party 3D Center Flagpole
    flagMat.color.setHex(sp.col);
    flagMat.emissive.setHex(sp.col);
    flagGroup.rotation.y = Math.sin(ts * 0.005) * 0.35;
    flagGroup.position.y = phase === 'drop' ? -0.35 : Math.sin(ts * 0.009) * 0.18;

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), !f.alive, ts, 1.0);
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
// 15. VERNICIA TUTTO 3D — Splatoon Turf War + Splash Bomb + Mega Bucket!
// ============================================================
export function startPaintWar3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.012, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const gridN = roster.length >= 7 ? 11 : 9;
  const tileSize = 1.65;
  const halfSpan = (gridN * tileSize) / 2;

  camera.position.set(0, 17.5 * s, 12.5 * s);
  camera.lookAt(0, 0, 0.4);

  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(gridN * tileSize + 1.2, 0.8, gridN * tileSize + 1.2),
    new THREE.MeshStandardMaterial({ color: 0x180a33, roughness: 0.6 })
  );
  basePlate.position.y = -0.55;
  scene.add(basePlate);

  const tiles = [];
  const tileGeo = new THREE.BoxGeometry(tileSize - 0.1, 0.28, tileSize - 0.1);
  for (let gz = 0; gz < gridN; gz++) {
    for (let gx = 0; gx < gridN; gx++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x2a1a4d, emissive: 0x0a0418, roughness: 0.35, metalness: 0.15 });
      const mesh = new THREE.Mesh(tileGeo, mat);
      const wx = (gx - (gridN - 1) / 2) * tileSize;
      const wz = (gz - (gridN - 1) / 2) * tileSize;
      mesh.position.set(wx, -0.05, wz);
      mesh.receiveShadow = true;
      scene.add(mesh);
      tiles.push({ gx, gz, wx, wz, ownerIdx: -1, mesh, pop: 0 });
    }
  }

  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.55, 1.05, 14),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa6600, metalness: 0.6, roughness: 0.2 })
  );
  bucket.position.set(0, 0.85, 0);
  bucket.castShadow = true;
  scene.add(bucket);
  let bucketActive = false;
  let bucketTimer = 4.5;
  let bucketX = 0, bucketZ = 0;

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const colHex = colorToHex(p.color);
    const mesh = buildFighter3D(colHex, isMe);
    const rad = halfSpan * 0.65;
    mesh.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
    scene.add(mesh);
    return {
      id: p.id, idx, name: p.name, colorHex: colHex, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0, bombCd: 0, score: 0
    };
  });

  function paintTile(t, ownerIdx) {
    if (!t || t.ownerIdx === ownerIdx) return;
    t.ownerIdx = ownerIdx;
    t.pop = 0.25;
    const col = ownerIdx >= 0 && fighters[ownerIdx] ? fighters[ownerIdx].colorHex : 0x2a1a4d;
    t.mesh.material.color.setHex(col);
    t.mesh.material.emissive.setHex(col);
    t.mesh.material.emissiveIntensity = ownerIdx >= 0 ? 0.28 : 0;
  }

  function worldToTile(wx, wz) {
    const gx = Math.round(wx / tileSize + (gridN - 1) / 2);
    const gz = Math.round(wz / tileSize + (gridN - 1) / 2);
    if (gx < 0 || gx >= gridN || gz < 0 || gz >= gridN) return null;
    return tiles[gz * gridN + gx];
  }

  function recountScores() {
    fighters.forEach((f) => { f.score = 0; });
    for (const t of tiles) {
      if (t.ownerIdx >= 0 && fighters[t.ownerIdx]) fighters[t.ownerIdx].score += 1;
    }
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
    actionLabel: '🎨 BOMBA!',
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
          bucketActive = Boolean(snap.ba); bucketX = snap.bx || 0; bucketZ = snap.bz || 0;
          if (Array.isArray(snap.tl)) {
            for (let i = 0; i < tiles.length && i < snap.tl.length; i++) paintTile(tiles[i], snap.tl[i]);
          }
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) {
              const nx = f.x + (sf.x - f.x) * 0.5, nz = f.z + (sf.z - f.z) * 0.5;
              f.vx = (nx - f.x) / Math.max(0.016, dt); f.vz = (nz - f.z) / Math.max(0.016, dt);
              f.x = nx; f.z = nz; f.score = sf.s;
            }
          }
        }
      } else {
        if (!bucketActive) {
          bucketTimer -= dt;
          if (bucketTimer <= 0) {
            bucketActive = true;
            const rt = tiles[Math.floor(Math.random() * tiles.length)];
            bucketX = rt.wx; bucketZ = rt.wz;
            showBanner('🪣 MEGA SECCHIO VERNICE!', '#ffd60a');
            sfx.star();
          }
        }

        for (const f of fighters) {
          if (f.bombCd > 0) f.bombCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.bombCd > 0);

          let ix = 0, iz = 0, wantBomb = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantBomb = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantBomb = ri.dash; ri.dash = false; }
          } else {
            let gx = 0, gz = 0;
            if (bucketActive) { gx = bucketX; gz = bucketZ; }
            else {
              let best = null, bestD = 999;
              for (const t of tiles) {
                if (t.ownerIdx !== f.idx) {
                  const d = Math.hypot(t.wx - f.x, t.wz - f.z);
                  if (d < bestD) { bestD = d; best = t; }
                }
              }
              if (best) { gx = best.wx; gz = best.wz; }
            }
            const dx = gx - f.x, dz = gz - f.z, len = Math.hypot(dx, dz) || 1;
            ix = (dx / len) * 0.92; iz = (dz / len) * 0.92;
            if (f.bombCd <= 0 && Math.random() < 0.03) wantBomb = true;
          }

          f.vx += ix * 30 * dt; f.vz += iz * 30 * dt;
          f.vx *= Math.pow(0.08, dt); f.vz *= Math.pow(0.08, dt);
          f.x = Math.max(-halfSpan + 0.65, Math.min(halfSpan - 0.65, f.x + f.vx * dt));
          f.z = Math.max(-halfSpan + 0.65, Math.min(halfSpan - 0.65, f.z + f.vz * dt));

          const curT = worldToTile(f.x, f.z);
          if (curT) paintTile(curT, f.idx);

          if (wantBomb && f.bombCd <= 0 && curT) {
            f.bombCd = 2.6;
            for (let dz = -1; dz <= 1; dz++) {
              for (let dx = -1; dx <= 1; dx++) {
                const gx = curT.gx + dx, gz = curT.gz + dz;
                if (gx >= 0 && gx < gridN && gz >= 0 && gz < gridN) paintTile(tiles[gz * gridN + gx], f.idx);
              }
            }
            fx.burst(new THREE.Vector3(f.x, 0.6, f.z), f.colorHex, 22, 11);
            if (f.isMe) { triggerShake(0.32); sfx.boom(); sfx.vibrate(28); }
            for (const o of fighters) {
              if (o === f) continue;
              const d = Math.hypot(o.x - f.x, o.z - f.z);
              if (d < 3.4 && d > 0.01) {
                o.vx += ((o.x - f.x) / d) * 14;
                o.vz += ((o.z - f.z) / d) * 14;
              }
            }
          }

          if (bucketActive && Math.hypot(f.x - bucketX, f.z - bucketZ) < 1.35 && curT) {
            bucketActive = false; bucketTimer = 6.0;
            for (const t of tiles) {
              if (t.gx === curT.gx || t.gz === curT.gz) paintTile(t, f.idx);
            }
            fx.burst(new THREE.Vector3(bucketX, 0.8, bucketZ), f.colorHex, 28, 13);
            showBanner(`🎨 ${f.name} CROCE MEGA!`, '#ffd60a');
            triggerShake(0.4);
            sfx.fanfare();
          }
        }

        recountScores();

        netAcc += dt;
        if (netAcc >= 0.06) {
          netAcc = 0;
          onBroadcastSnap({
            ba: bucketActive, bx: bucketX, bz: bucketZ,
            tl: tiles.map((t) => t.ownerIdx),
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score }))
          });
        }
      }
    }

    for (const t of tiles) {
      if (t.pop > 0) {
        t.pop = Math.max(0, t.pop - dt);
        t.mesh.position.y = -0.05 + Math.sin((t.pop / 0.25) * Math.PI) * 0.26;
      } else {
        t.mesh.position.y = -0.05;
      }
    }

    bucket.visible = bucketActive;
    bucket.position.set(bucketX, 0.85 + Math.sin(ts * 0.008) * 0.2, bucketZ);
    bucket.rotation.y += 3.2 * dt;

    const leader = [...fighters].sort((a, b) => b.score - a.score)[0];
    if (leader) {
      const pct = Math.round((leader.score / tiles.length) * 100);
      setHudPill(`🎨 LEADER: ${leader.name} (${pct}%)`, '#00f5d4', '#090314');
    }

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), false, ts, 1.0);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, true);
      if (f.isMe) onScore(Math.round(f.score));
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
