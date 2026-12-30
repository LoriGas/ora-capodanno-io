import * as THREE from 'three';
import { sfx } from './audio.js?v=23';
import {
  animateFighter3D,
  buildCar3D,
  buildFighter3D,
  collideBoxWall,
  collideCirclePillar,
  colorToHex,
  createScene3D,
  createTouchGamepad,
  getArenaScale,
  getCheckerTexture,
  getRoadTexture,
  Particles3D
} from './minigamesCore.js?v=38';

// ============================================================
// 8. GARA DRIFT PvP 3D — Moving Traffic + Jump Ramps + Manual Nitro Button!
// ============================================================
export function startRacePvP3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x0e0324, fogDensity: 0.015, fov: 62, autoFollow: false });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const roadW = 12 * s;
  const trackLen = 360;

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

  const archGeo = new THREE.TorusGeometry(roadW * 0.54, 0.16, 8, 22, Math.PI);
  const archMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  for (let z = -30; z > -trackLen; z -= 42) {
    const a = new THREE.Mesh(archGeo, archMat);
    a.position.set(0, 0, z);
    scene.add(a);
  }

  const finishArch = new THREE.Mesh(
    new THREE.TorusGeometry(roadW * 0.54, 0.44, 12, 26, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 })
  );
  finishArch.position.set(0, 0, -trackLen);
  scene.add(finishArch);

  // Deterministic Nitro Pads, Jump Ramps, and Moving Traffic Barriers!
  const pads = [];
  const ramps = [];
  const traffic = [];
  const padGeo = new THREE.PlaneGeometry(2.1, 3.2);
  const padMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  const rampGeo = new THREE.BoxGeometry(2.8, 0.55, 3.4);
  const rampMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x775500 });

  for (let z = -22; z > -trackLen + 20; z -= 22) {
    const seed = Math.sin(z * 0.37) * 43758.5453;
    const frac = seed - Math.floor(seed);
    const px = (frac - 0.5) * (roadW - 3.6);
    const m = new THREE.Mesh(padGeo, padMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(px, 0.05, z);
    scene.add(m);
    pads.push({ x: px, z });

    // Jump ramps in the middle section!
    if (z < -100 && z > -260 && Math.abs(z) % 44 < 22) {
      const rm = new THREE.Mesh(rampGeo, rampMat);
      rm.position.set(0, 0.25, z - 11);
      rm.rotation.x = 0.18;
      scene.add(rm);
      ramps.push({ x: 0, z: z - 11 });
    } else {
      // Moving side-to-side traffic obstacle!
      const tm = buildCar3D(0xff2a55, false);
      tm.position.set(0, 0, z - 11);
      scene.add(tm);
      traffic.push({ mesh: tm, z: z - 11, phase: frac * 6.28, amp: roadW * 0.36 });
    }
  }

  const racers = roster.map((p, idx) => {
    const isMe = p.id === myPlayerId;
    const mesh = buildCar3D(colorToHex(p.color), isMe);
    const x = ((idx % 4) - 1.5) * 2.5;
    const z = Math.floor(idx / 4) * 3.5;
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x, y: 0, z, vy: 0, speed: 15, nitroCharge: 1, boost: 0, slow: 0, score: 0
    };
  });

  let myInput = { ix: 0, dash: false };
  let timeLeft = 24;
  let elapsed = 0;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    horizontalOnly: true,
    actionLabel: '⚡ NITRO!',
    actionStyle: 'jump-style',
    onInput: (ix) => { myInput.ix = ix; },
    onAction: () => { myInput.dash = true; sfx.dash(); sfx.vibrate(20); }
  });

  function cleanup() { stopped = true; cancelAnimationFrame(rafId); gamepad.destroy(); dispose(); }
  function finishRace() {
    cleanup();
    const map = {};
    racers.forEach((r) => { map[r.id] = Math.round(r.score); });
    const me = racers.find((r) => r.id === myPlayerId);
    onFinish(me ? Math.round(me.score) : 0, map);
  }

  function loop(ts) {
    if (stopped) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;
    elapsed += dt;

    traffic.forEach((tr) => {
      tr.x = Math.sin(elapsed * 1.8 + tr.phase) * tr.amp;
      tr.mesh.position.x = tr.x;
    });

    if (!counting && !isFinishing()) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: 0, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          elapsed = snap.el ?? elapsed;
          for (const sf of snap.f || []) {
            const r = racers.find((x) => x.id === sf.id);
            if (r) { r.x += (sf.x - r.x) * 0.5; r.y += ((sf.y || 0) - r.y) * 0.5; r.z += (sf.z - r.z) * 0.5; r.score = sf.s; r.nitroCharge = sf.nc ?? 1; }
          }
        }
      } else {
        for (const r of racers) {
          if (r.boost > 0) r.boost -= dt;
          if (r.slow > 0) r.slow -= dt;
          if (r.isMe) gamepad.setActionCooling(r.nitroCharge < 1 || r.boost > 0);

          let steer = 0, wantNitro = false;
          if (r.id === myPlayerId) { steer = myInput.ix; wantNitro = myInput.dash; myInput.dash = false; }
          else if (!r.isBot) {
            const ri = remoteInputs.get(r.id);
            if (ri) { steer = ri.ix; wantNitro = ri.dash; ri.dash = false; }
          } else {
            const trAhead = traffic.find((t) => t.z < r.z && t.z > r.z - 16 && Math.abs(t.x - r.x) < 2.2);
            if (trAhead) steer = trAhead.x > r.x ? -1 : 1;
            else {
              const ahead = pads.find((p) => p.z < r.z && p.z > r.z - 26);
              if (ahead) steer = Math.max(-1, Math.min(1, (ahead.x - r.x) * 0.55));
            }
            if (r.nitroCharge >= 1 && r.boost <= 0) wantNitro = true;
          }

          if (wantNitro && r.nitroCharge >= 1 && r.boost <= 0) {
            r.nitroCharge = 0;
            r.boost = 2.0;
            fx.burst(r.mesh.position, 0x00f5d4, 14, 9);
            if (r.isMe) { showBanner('⚡ MANUAL NITRO!', '#00f5d4'); sfx.star(); sfx.vibrate(25); }
          }

          r.x = Math.max(-roadW / 2 + 1, Math.min(roadW / 2 - 1, r.x + steer * 12.5 * dt));
          r.mesh.rotation.z = -steer * 0.14;

          // Jump ramp launch!
          for (const rm of ramps) {
            if (Math.abs(r.x - rm.x) < 1.7 && Math.abs(r.z - rm.z) < 1.8 && r.y <= 0.1) {
              r.vy = 11.5;
              r.boost = Math.max(r.boost, 1.3);
              fx.burst(r.mesh.position, 0xffd60a, 12, 8);
              if (r.isMe) { showBanner('🚀 RAMPA SALTO!', '#ffd60a'); sfx.step(); }
            }
          }
          r.vy -= 26 * dt;
          r.y = Math.max(0, r.y + r.vy * dt);
          if (r.y === 0) r.vy = 0;

          // Nitro pads recharge manual Nitro & give burst!
          for (const p of pads) {
            if (Math.abs(r.x - p.x) < 1.4 && Math.abs(r.z - p.z) < 1.9 && r.y < 1.0 && r.boost <= 0.2) {
              r.nitroCharge = Math.min(1, r.nitroCharge + 0.55);
              r.boost = 1.1;
              fx.burst(r.mesh.position, 0x00f5d4, 10, 7);
              if (r.isMe) { sfx.coin(); sfx.vibrate(14); }
            }
          }

          // Traffic collision (skipped if flying over from jump ramp!)
          if (r.y < 1.1) {
            for (const tr of traffic) {
              if (Math.abs(r.x - tr.x) < 1.45 && Math.abs(r.z - tr.z) < 2.2 && r.slow <= 0) {
                r.slow = 0.7; r.boost = 0;
                fx.burst(r.mesh.position, 0xff3b5c, 14, 8);
                if (r.isMe) { triggerShake(0.5); showBanner('💥 TRAFFICO!', '#ff3b5c'); sfx.bad(); sfx.vibrate(40); }
              }
            }
          }

          const baseSp = r.isBot ? 15.6 : 16.4;
          r.speed = r.slow > 0 ? baseSp * 0.5 : r.boost > 0 ? baseSp * 1.65 : baseSp;
          r.z -= r.speed * dt;
          r.score = Math.max(0, Math.round(-r.z));

          if (r.bumpCd > 0) r.bumpCd -= dt;

          if (r.z <= -trackLen) {
            r.score += 40;
            scheduleFinish(`🏆 ${r.name} VINCE LA GARA!`, finishRace);
            break;
          }
        }

        // Car-vs-car PvP collisions (side bumps slow down & push apart!)
        for (let i = 0; i < racers.length; i++) {
          for (let j = i + 1; j < racers.length; j++) {
            const a = racers[i], b = racers[j];
            if (Math.abs(a.y - b.y) >= 1.0) continue;
            const dx = b.x - a.x, dz = b.z - a.z;
            if (Math.abs(dx) < 1.38 && Math.abs(dz) < 2.25) {
              const dir = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
              const sep = (1.42 - Math.abs(dx)) * 0.55 + 0.35;
              a.x = Math.max(-roadW / 2 + 1, Math.min(roadW / 2 - 1, a.x - dir * sep));
              b.x = Math.max(-roadW / 2 + 1, Math.min(roadW / 2 - 1, b.x + dir * sep));
              if ((a.bumpCd || 0) <= 0 && (b.bumpCd || 0) <= 0) {
                a.bumpCd = 0.6; b.bumpCd = 0.6;
                a.slow = Math.max(a.slow, a.boost > 0 ? 0.25 : 0.52);
                b.slow = Math.max(b.slow, b.boost > 0 ? 0.25 : 0.52);
                fx.burst(new THREE.Vector3((a.x + b.x) / 2, 0.6, (a.z + b.z) / 2), 0xffd60a, 12, 8);
                if (a.isMe || b.isMe) {
                  triggerShake(0.32);
                  showBanner('💥 SPORTELLATA!', '#ffd60a');
                  sfx.click();
                  sfx.vibrate(25);
                }
              }
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({ el: elapsed, f: racers.map((r) => ({ id: r.id, x: r.x, y: r.y, z: r.z, s: r.score, nc: r.nitroCharge })) });
        }
      }
    }

    const sorted = [...racers].sort((a, b) => a.z - b.z);
    const me = racers.find((r) => r.isMe) || racers[0];
    const myRank = sorted.findIndex((r) => r.id === me.id) + 1;
    setHudPill(`🏎️ ${myRank}°/${racers.length} • NITRO ${me.nitroCharge >= 1 ? 'PRONTO ⚡' : Math.round(me.nitroCharge * 100) + '%'}`, myRank === 1 ? '#ffd60a' : '#00f5d4', '#090314');

    const flame = me.mesh.getObjectByName('flame');
    if (flame) flame.scale.setScalar(me.boost > 0 ? 1.8 : 0.75 + Math.random() * 0.25);

    camera.fov += ((me.boost > 0 ? 75 : 62) - camera.fov) * dt * 6;
    camera.updateProjectionMatrix();
    camera.position.set(me.x * 0.82, 5.2 + me.y * 0.5, me.z + 8.5);
    camera.lookAt(me.x * 0.72, 0.8 + me.y * 0.3, me.z - 12);

    for (const r of racers) {
      r.mesh.position.set(r.x, r.y, r.z);
      updateLabel(r.id, r.name, r.isMe, r.mesh.position, true);
      if (r.isMe) onScore(Math.round(r.score));
    }

    fx.update(dt);
    renderWithShake(dt);

    if (timeLeft <= 0 && !isFinishing()) {
      const w = [...racers].sort((a, b) => b.score - a.score)[0];
      scheduleFinish(w ? `🏆 VINCE ${w.name}!` : '🏁 FINE!', finishRace);
    }
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);
  return cleanup;
}

// ============================================================
// 9. 1-2-3 STELLA 3D — Cover Walls + Sweeping Red Laser Eyes + Joystick!
// ============================================================
export function startRedLight3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.012, fov: 56, autoFollow: false });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const finishZ = -32;
  const startZ = 10;
  const courtW = 16 * s;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(courtW, 50),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#271754', '#1d1042', 8), roughness: 0.7 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -11;
  floor.receiveShadow = true;
  scene.add(floor);

  const finishLine = new THREE.Mesh(new THREE.PlaneGeometry(courtW, 1.3), new THREE.MeshBasicMaterial({ color: 0xffd60a }));
  finishLine.rotation.x = -Math.PI / 2;
  finishLine.position.set(0, 0.04, finishZ);
  scene.add(finishLine);

  // 4 3D Cover Walls — hiding directly behind them shields you from the Red Light laser!
  const covers = [
    { x: -3.5 * s, z: -2, hw: 1.8, hd: 0.45 },
    { x: 3.5 * s, z: -10, hw: 1.8, hd: 0.45 },
    { x: -2.8 * s, z: -18, hw: 1.8, hd: 0.45 },
    { x: 2.8 * s, z: -24, hw: 1.8, hd: 0.45 }
  ];
  const covMat = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x004433, roughness: 0.25 });
  covers.forEach((c) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(c.hw * 2, 1.8, c.hd * 2), covMat);
    m.position.set(c.x, 0.9, c.z);
    m.castShadow = true;
    scene.add(m);
  });

  // 6 Risky Bonus Gold Coins (+8 pt each!) placed in exposed spots!
  const bonusCoins = [
    { x: 0, z: 3 }, { x: 3.6 * s, z: -2 }, { x: -3.6 * s, z: -10 },
    { x: 0, z: -14 }, { x: 3.4 * s, z: -18 }, { x: -3.2 * s, z: -25 }
  ].map((p) => {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55),
      new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa6600, metalness: 0.85, roughness: 0.15 })
    );
    m.position.set(p.x, 0.85, p.z);
    scene.add(m);
    return { x: p.x, z: p.z, taken: false, mesh: m };
  });

  // Giant Robot Watcher + visible sweeping red laser cones!
  const robot = new THREE.Group();
  const rHead = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3.4), new THREE.MeshStandardMaterial({ color: 0xffd60a, metalness: 0.6, roughness: 0.2 }));
  rHead.position.y = 3.2;
  rHead.castShadow = true;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38e58d });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), eyeMat);
  const e2 = e1.clone();
  e1.position.set(-0.75, 3.4, 1.7); e2.position.set(0.75, 3.4, 1.7);

  const laserGeo = new THREE.ConeGeometry(4.2, 42, 16, 1, true);
  laserGeo.rotateX(-Math.PI / 2);
  const laserMat = new THREE.MeshBasicMaterial({ color: 0xff0033, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
  const laserBeam = new THREE.Mesh(laserGeo, laserMat);
  laserBeam.position.set(0, 2.2, 22);
  laserBeam.visible = false;

  robot.add(rHead, e1, e2, laserBeam);
  robot.position.set(0, 0, finishZ - 3.2);
  scene.add(robot);

  const fighters = roster.map((p, idx) => {
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    const x = ((idx / Math.max(1, roster.length - 1)) - 0.5) * (12 * s);
    const z = startZ + (idx % 2) * 1.45;
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    return { id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh, x, z, vx: 0, vz: 0, score: 0, finished: false };
  });

  let lightState = 'green';
  let switchTimer = 2.0;
  let myInput = { ix: 0, iz: 0 };
  let timeLeft = 26;
  let netAcc = 0;
  let stopped = false;
  let lastTs = performance.now();
  let rafId = null;

  onScore(0);
  onTimer(timeLeft);

  // Full joystick so players can weave behind the 3D cover walls!
  const gamepad = createTouchGamepad(arenaEl, {
    showJoystick: true,
    onInput: (ix, iz) => { myInput.ix = ix; myInput.iz = iz; }
  });

  function isBehindCover(f) {
    return covers.some((c) => f.z > c.z && f.z < c.z + 2.4 && Math.abs(f.x - c.x) < c.hw);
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

    if (!counting && !isFinishing()) {
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045) { netAcc = 0; onSendInput(myInput); }
        const snap = getSnapshot();
        if (snap) {
          lightState = snap.ls ?? lightState;
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.5; f.z += (sf.z - f.z) * 0.5; f.score = sf.s; }
          }
        }
      } else {
        switchTimer -= dt;
        if (switchTimer <= 0) {
          const rush = timeLeft <= 10;
          if (lightState === 'green') { lightState = 'yellow'; switchTimer = rush ? 0.38 : 0.52; sfx.click(); }
          else if (lightState === 'yellow') { lightState = 'red'; switchTimer = 1.05 + Math.random() * 1.15; sfx.bad(); }
          else { lightState = 'green'; switchTimer = (rush ? 0.85 : 1.15) + Math.random() * 1.3; sfx.coin(); }
        }

        for (const f of fighters) {
          if (f.finished) continue;
          let ix = 0, iz = 0;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; }
          } else {
            if (lightState === 'green' || isBehindCover(f)) { iz = -0.92; ix = Math.sin(ts * 0.002 + f.x) * 0.25; }
            else if (lightState === 'yellow' && Math.random() < 0.35) iz = -0.7;
          }

          const moving = Math.hypot(ix, iz) > 0.16;
          if (moving && lightState === 'red' && !isBehindCover(f)) {
            f.z = Math.min(startZ, f.z + 10.5);
            fx.burst(f.mesh.position, 0xff006e, 16, 10);
            showBanner(`⚡ ${f.name} BECCATO!`, '#ff3b5c');
            sfx.bad();
            if (f.isMe) { triggerShake(0.5); sfx.vibrate(55); }
          } else {
            f.vx = ix * 6.5; f.vz = iz * 8.2;
            f.x = Math.max(-courtW / 2 + 0.8, Math.min(courtW / 2 - 0.8, f.x + f.vx * dt));
            f.z = Math.min(startZ + 2, f.z + f.vz * dt);
            for (const c of covers) collideBoxWall(f, c.x, c.z, c.hw, c.hd);
          }

          for (const bc of bonusCoins) {
            if (!bc.taken && Math.hypot(f.x - bc.x, f.z - bc.z) < 1.25) {
              bc.taken = true;
              bc.mesh.visible = false;
              f.bonus = (f.bonus || 0) + 8;
              fx.burst(bc.mesh.position, 0xffd60a, 12, 7);
              if (f.isMe) { showBanner('🪙 BONUS +8!', '#ffd60a'); sfx.star(); }
            }
          }

          f.score = (f.bonus || 0) + Math.max(0, Math.round(((startZ - f.z) / (startZ - finishZ)) * 100));
          if (f.z <= finishZ) {
            f.finished = true;
            f.score = 130 + Math.round(timeLeft * 3);
            scheduleFinish(`🏆 ${f.name} ARRIVA PRIMO!`, finishGame);
            break;
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({ ls: lightState, f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score })) });
        }
      }
    }

    bonusCoins.forEach((bc) => { if (!bc.taken) bc.mesh.rotation.y += 3.5 * dt; });
    laserBeam.visible = lightState === 'red';
    if (lightState === 'red') {
      setHudPill('🔴 ROSSO! FERMO O DIETRO UN MURO!', '#ff3b5c', '#ffffff');
      eyeMat.color.setHex(0xff0033);
    } else if (lightState === 'yellow') {
      setHudPill('🟡 ATTENZIONE... FERMATI!', '#ffd60a', '#090314');
      eyeMat.color.setHex(0xffd60a);
    } else {
      setHudPill('🟢 VERDE! CORRI AVANTI!', '#38e58d', '#090314');
      eyeMat.color.setHex(0x38e58d);
    }

    robot.rotation.y += ((lightState === 'red' ? 0 : Math.PI) - robot.rotation.y) * Math.min(1, dt * 14);

    const me = fighters.find((f) => f.isMe) || fighters[0];
    camera.position.set(me.x * 0.82, 8.2, me.z + 11.5);
    camera.lookAt(me.x * 0.72, 1.5, me.z - 10);

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), false, ts, 1.0);
      f.mesh.rotation.y = Math.PI;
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
// 10. CORSA PENDOLI 3D — 4-Stage Fall Guys Gauntlet (Pendulums + Spinners + Pistons + Boosts!)
// ============================================================
export function startFallGauntlet3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x130430, fogDensity: 0.014, fov: 60, autoFollow: false });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const trackLen = 124;
  const trackW = 11.5 * s;

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(trackW, 0.8, trackLen + 20),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#331770', '#240f52', 8), roughness: 0.5 })
  );
  floor.position.set(0, -0.4, -trackLen / 2 + 4);
  floor.receiveShadow = true;
  scene.add(floor);

  const finishArch = new THREE.Mesh(
    new THREE.TorusGeometry(trackW * 0.48, 0.4, 12, 26, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 })
  );
  finishArch.position.set(0, 0, -trackLen);
  scene.add(finishArch);

  // Stage 1 & 4: Swinging Pendulums
  const pendulums = [];
  [-16, -32, -96, -110].forEach((z, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, 8.5, z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.2, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    rod.position.y = -3.6;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.42, 16, 16), new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0x770028, roughness: 0.2 }));
    ball.position.y = -7.2;
    ball.castShadow = true;
    pivot.add(rod, ball);
    scene.add(pivot);
    pendulums.push({ pivot, z, phase: i * 1.6, speed: 2.6 + i * 0.25 });
  });

  // Stage 2: 2 Spinning Sweeper Turnstiles (jump over!)
  const spinners = [];
  [-48, -60].forEach((z, i) => {
    const piv = new THREE.Group();
    piv.position.set(0, 0.55, z);
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, trackW * 0.88, 10),
      new THREE.MeshStandardMaterial({ color: 0x9ef01a, emissive: 0x337700 })
    );
    bar.rotation.z = Math.PI / 2;
    piv.add(bar);
    scene.add(piv);
    spinners.push({ piv, z, dir: i % 2 === 0 ? 1 : -1 });
  });

  // Stage 3: Sliding Side-Wall Pusher Pistons!
  const pistons = [];
  [-74, -84].forEach((z, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(trackW * 0.52, 1.8, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xff7b00, emissive: 0x662200 })
    );
    m.position.set(side * trackW * 0.45, 0.9, z);
    m.castShadow = true;
    scene.add(m);
    pistons.push({ mesh: m, z, side, phase: i * 2.1, hw: trackW * 0.26, hd: 1.1 });
  });

  // Speed boost pads
  const boostPads = [];
  const boostGeo = new THREE.PlaneGeometry(2.2, 2.8);
  const boostMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  [-24, -54, -79, -103].forEach((z, i) => {
    const bx = (i % 2 === 0 ? -2.8 : 2.8);
    const bm = new THREE.Mesh(boostGeo, boostMat);
    bm.rotation.x = -Math.PI / 2;
    bm.position.set(bx, 0.04, z);
    scene.add(bm);
    boostPads.push({ x: bx, z });
  });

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
  let timeLeft = 26;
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

    spinners.forEach((sp) => { sp.angle = elapsed * 2.4 * sp.dir; sp.piv.rotation.y = sp.angle; });
    pistons.forEach((pi) => {
      const ext = (Math.sin(elapsed * 2.5 + pi.phase) * 0.5 + 0.5);
      pi.x = pi.side * (trackW * 0.55 - ext * trackW * 0.36);
      pi.mesh.position.x = pi.x;
    });

    if (!counting && !isFinishing()) {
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
            if (f) { f.x += (sf.x - f.x) * 0.5; f.y += (sf.y - f.y) * 0.5; f.z += (sf.z - f.z) * 0.5; f.score = sf.s; }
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
              if (spinners.some((sp) => Math.abs(f.z - sp.z) < 2.0) && f.y <= 0.05) wantJump = true;
              iz = -0.95;
            }
            const mult = f.boost > 0 ? 1.55 : 1;
            f.x += ix * 7.8 * dt;
            f.z += iz * 8.6 * mult * dt;
          }

          if (wantJump && f.y <= 0.05) { f.vy = 11.4; fx.burst(f.mesh.position, 0x00f5d4, 5, 4); }
          f.vy -= 26 * dt;
          f.y = Math.max(0, f.y + f.vy * dt);
          if (f.y === 0) f.vy = 0;

          f.x = Math.max(-trackW / 2 + 0.8, Math.min(trackW / 2 - 0.8, f.x));

          // Pistons push players!
          for (const pi of pistons) {
            if (collideBoxWall(f, pi.x, pi.z, pi.hw, pi.hd) && f.isMe) sfx.click();
          }

          // Spinners knockback if not jumped!
          for (const sp of spinners) {
            const dz = f.z - sp.z;
            if (Math.abs(dz) < 4.5 && f.y < 0.85 && f.stun <= 0) {
              const bx = Math.cos(-sp.angle), bz = Math.sin(-sp.angle);
              if (Math.abs(f.x * (-bz) + dz * bx) < 0.65) {
                f.stun = 0.55; f.vx = -sp.dir * 8; f.vz = 10;
                fx.burst(f.mesh.position, 0x9ef01a, 12, 8);
                if (f.isMe) { triggerShake(0.4); showBanner('🔄 BARRA!', '#9ef01a'); sfx.bad(); }
              }
            }
          }

          for (const bp of boostPads) {
            if (Math.abs(f.x - bp.x) < 1.3 && Math.abs(f.z - bp.z) < 1.6 && f.boost <= 0.1) {
              f.boost = 1.45;
              fx.burst(f.mesh.position, 0x00f5d4, 10, 7);
              if (f.isMe) { showBanner('⚡ TURBO!', '#00f5d4'); sfx.star(); sfx.vibrate(20); }
            }
          }

          for (const bp of ballPositions) {
            if (Math.hypot(f.x - bp.x, f.z - bp.z) < 1.9 && f.y < 1.5 && f.stun <= 0) {
              f.stun = 0.62; f.vx = (f.x - bp.x) * 6.5; f.vz = 12.5;
              fx.burst(f.mesh.position, 0xff006e, 16, 10);
              if (f.isMe) { triggerShake(0.5); showBanner('💥 PENDOLO!', '#ff3b5c'); sfx.bad(); sfx.vibrate(55); }
            }
          }

          f.score = Math.max(0, Math.round((-f.z / trackLen) * 100));
          if (f.z <= -trackLen) {
            f.score = 135 + Math.round(timeLeft * 3);
            scheduleFinish(`👑 ${f.name} TAGLIA IL TRAGUARDO!`, finishGame);
            break;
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

    camera.position.set(me.x * 0.82, 7.2, me.z + 10.5);
    camera.lookAt(me.x * 0.72, 1.0, me.z - 10);

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), f.y > 0.1, ts, 1.0);
      f.mesh.rotation.y = Math.PI;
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
// 11. ONDE SHOCK 3D — Tesla Boss (Shockwaves + Rotating Laser + Lightning Strikes!)
// ============================================================
export function startShockDrop3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x0d0326, fogDensity: 0.013, fov: 54 });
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
  const orbLight = new THREE.PointLight(0x00f5d4, 3.5, 18);
  orbLight.position.y = 4.0;
  scene.add(tower, orb, orbLight);

  // Collectible Energy Cell (+6) to reward bold movement!
  const cell = new THREE.Mesh(new THREE.OctahedronGeometry(0.65), new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700 }));
  cell.position.set(4.5, 0.85, 0);
  scene.add(cell);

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

  const waves = [];
  const strikes = []; // Targeted lightning warning circles!
  let waveAcc = 1.0;
  let strikeAcc = 2.6;
  let waveSpeed = 5.0;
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

  function spawnWave(r = 1.2) {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 10, 36), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = 0.35;
    mesh.scale.setScalar(r);
    scene.add(mesh);
    waves.push({ mesh, r });
  }

  function spawnStrike(x, z) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 1.8, 22),
      new THREE.MeshBasicMaterial({ color: 0xffd60a, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.06, z);
    scene.add(ring);
    strikes.push({ ring, x, z, timer: 1.15 });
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
    cell.rotation.y += 4 * dt;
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
          if (snap.cx != null) cell.position.set(snap.cx, 0.85, snap.cz);
          while (waves.length < (snap.w || []).length) spawnWave(1.2);
          while (waves.length > (snap.w || []).length) scene.remove(waves.pop().mesh);
          (snap.w || []).forEach((r, idx) => { waves[idx].r = r; waves[idx].mesh.scale.setScalar(r); });
          if (Array.isArray(snap.st)) {
            while (strikes.length > snap.st.length) scene.remove(strikes.pop().ring);
            snap.st.forEach((ss, idx) => {
              if (!strikes[idx]) spawnStrike(ss[0], ss[1]);
              const st = strikes[idx];
              st.x = ss[0]; st.z = ss[1]; st.timer = ss[2];
              st.ring.position.set(ss[0], 0.05, ss[1]);
              st.ring.scale.setScalar(0.35 + Math.max(0, ss[2] / 1.15) * 0.65);
            });
          }
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.5; f.y += (sf.y - f.y) * 0.5; f.z += (sf.z - f.z) * 0.5; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        waveSpeed = Math.min(8.4, waveSpeed + dt * 0.16);
        waveAcc -= dt;
        if (waveAcc <= 0) {
          waveAcc = Math.max(0.95, 1.9 - (25 - timeLeft) * 0.045);
          spawnWave(1.2);
          sfx.coin();
        }

        // Targeted lightning strikes on random alive player's spot!
        strikeAcc -= dt;
        if (strikeAcc <= 0) {
          strikeAcc = Math.max(1.4, 2.5 - (25 - timeLeft) * 0.04);
          const aliveList = fighters.filter((f) => f.alive);
          if (aliveList.length > 0) {
            const pick = aliveList[Math.floor(Math.random() * aliveList.length)];
            spawnStrike(pick.x, pick.z);
          }
        }

        for (let i = strikes.length - 1; i >= 0; i--) {
          const st = strikes[i];
          st.timer -= dt;
          st.ring.scale.setScalar(0.35 + (st.timer / 1.15) * 0.65);
          if (st.timer <= 0) {
            scene.remove(st.ring);
            strikes.splice(i, 1);
            fx.burst(new THREE.Vector3(st.x, 0.8, st.z), 0xffd60a, 20, 12);
            triggerShake(0.35);
            sfx.boom();
            for (const f of fighters) {
              if (f.alive && Math.hypot(f.x - st.x, f.z - st.z) < 1.85) {
                f.alive = false;
                f.vy = 9; f.vx = (f.x - st.x) * 6; f.vz = (f.z - st.z) * 6;
                showBanner(`⚡ ${f.name} FULMINATO!`, '#ffd60a');
              }
            }
          }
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
            const danger = strikes.find((st) => Math.hypot(st.x - f.x, st.z - f.z) < 2.2);
            if (danger) {
              const dx = f.x - danger.x, dz = f.z - danger.z, d = Math.hypot(dx, dz) || 1;
              ix = (dx / d) * 0.95; iz = (dz / d) * 0.95;
            }
            const distC = Math.hypot(f.x, f.z);
            if (waves.some((w) => Math.abs(w.r - distC) < 1.1) && f.y <= 0.05 && Math.random() > 0.1) wantJump = true;
          }

          f.x += ix * 6.5 * dt; f.z += iz * 6.5 * dt;
          const distC = Math.hypot(f.x, f.z) || 0.01;
          if (distC < 1.9) { f.x = (f.x / distC) * 1.9; f.z = (f.z / distC) * 1.9; }
          else if (distC > arenaR - 0.5) { f.x = (f.x / distC) * (arenaR - 0.5); f.z = (f.z / distC) * (arenaR - 0.5); }

          if (Math.hypot(f.x - cell.position.x, f.z - cell.position.z) < 1.35) {
            f.score += 6;
            fx.burst(cell.position, 0xffd60a, 12, 7);
            if (f.isMe) { showBanner('⚡ CELLA +6!', '#ffd60a'); sfx.star(); }
            const na = Math.random() * Math.PI * 2;
            const nr = 2.6 + Math.random() * (arenaR - 3.6);
            cell.position.set(Math.cos(na) * nr, 0.85, Math.sin(na) * nr);
          }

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
          scheduleFinish(alive[0] ? `🏆 VINCE ${alive[0].name}!` : '🏁 FINE!', finishGame);
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            cx: cell.position.x, cz: cell.position.z,
            w: waves.map((w) => w.r),
            st: strikes.map((st) => [st.x, st.z, st.timer]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(`⚡ IN VITA: ${aliveCount} / ${fighters.length}`, '#00f5d4', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), f.y > 0.1 || !f.alive, ts, 1.0);
      updateLabel(f.id, f.name, f.isMe, f.mesh.position, f.alive);
      if (f.isMe) { onScore(Math.round(f.score)); setSpectator(!f.alive); gamepad.setVisible(f.alive); myShadow.visible = f.alive; myShadow.position.set(f.x, 0.03, f.z); }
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
// 12. PALLE DI FUOCO 3D — Cover Pillars + 3 Rotating Power-Ups + Combos!
// ============================================================
export function startSnowball3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x12042b, fogDensity: 0.013, fov: 54 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  camera.position.set(0, 17 * s, 13.5 * s);
  camera.lookAt(0, 0, 0.5);

  const arenaR = 8.6 * s;
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR * 0.96, 1.1, 36),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#291859', '#1c1042', 6), roughness: 0.38 })
  );
  floor.position.y = -0.55;
  floor.receiveShadow = true;
  scene.add(floor);

  // 4 Tactical Cover Pillars that block fireballs!
  const pr = 3.8 * s;
  const pillars = [[pr, pr * 0.7], [-pr, pr * 0.7], [pr, -pr * 0.7], [-pr, -pr * 0.7]];
  const pilMat = new THREE.MeshStandardMaterial({ color: 0x4361ee, emissive: 0x1d2b7a, roughness: 0.25 });
  pillars.forEach(([px, pz]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 1.8, 12), pilMat);
    m.position.set(px, 0.9, pz);
    m.castShadow = true;
    scene.add(m);
  });

  // Rotating Center Power-Up: 'triple' (gold) | 'shield' (cyan) | 'mega' (red)
  const powerOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.8),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa6600, metalness: 0.7 })
  );
  powerOrb.position.set(0, 1.05, 0);
  scene.add(powerOrb);
  let orbReady = true;
  let orbType = 'triple';
  let orbRespawn = 0;

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const mesh = buildFighter3D(colorToHex(p.color), isMe);
    mesh.position.set(Math.cos(a) * (5.4 * s), 0, Math.sin(a) * (5.4 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0,
      dirX: -Math.cos(a), dirZ: -Math.sin(a), fireCd: 0, triple: 0, mega: 0, shieldHits: 0, streak: 0, stun: 0, score: 0
    };
  });

  const shots = [];
  const shotGeo = new THREE.SphereGeometry(0.42, 10, 10);
  const megaGeo = new THREE.SphereGeometry(0.78, 12, 12);
  const shotMat = new THREE.MeshStandardMaterial({ color: 0xff7b00, emissive: 0xff3b00, emissiveIntensity: 0.9 });
  const megaMat = new THREE.MeshStandardMaterial({ color: 0xff006e, emissive: 0xcc0055, emissiveIntensity: 1.0 });

  function spawnShot(ownerId, x, z, vx, vz, isMega = false) {
    const m = new THREE.Mesh(isMega ? megaGeo : shotGeo, isMega ? megaMat : shotMat);
    m.position.set(x, 0.7, z);
    m.castShadow = true;
    scene.add(m);
    shots.push({ ownerId, mesh: m, x, z, vx, vz, isMega, life: 1.45 });
  }

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 25;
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

    powerOrb.rotation.y += 3.6 * dt;
    powerOrb.visible = orbReady;
    const orbCol = orbType === 'triple' ? 0xffd60a : orbType === 'shield' ? 0x00f5d4 : 0xff006e;
    powerOrb.material.color.setHex(orbCol);
    powerOrb.material.emissive.setHex(orbCol);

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
          orbReady = Boolean(snap.or); orbType = snap.ot || 'triple';
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.5; f.z += (sf.z - f.z) * 0.5; f.score = sf.s; f.shieldHits = sf.sh || 0; }
          }
          while (shots.length < (snap.b || []).length) spawnShot('', 0, 0, 0, 0, false);
          while (shots.length > (snap.b || []).length) scene.remove(shots.pop().mesh);
          (snap.b || []).forEach((sb, idx) => {
            const sh = shots[idx];
            sh.mesh.position.set(sb.x, 0.7, sb.z);
            sh.mesh.scale.setScalar(sb.m ? 1.85 : 1.0);
            sh.mesh.material = sb.m ? megaMat : shotMat;
          });
        }
      } else {
        if (!orbReady) {
          orbRespawn -= dt;
          if (orbRespawn <= 0) {
            orbReady = true;
            const types = ['triple', 'shield', 'mega'];
            orbType = types[Math.floor(Math.random() * types.length)];
          }
        }

        for (const f of fighters) {
          if (f.fireCd > 0) f.fireCd -= dt;
          if (f.triple > 0) f.triple -= dt;
          if (f.mega > 0) f.mega -= dt;
          if (f.stun > 0) f.stun -= dt;
          if (f.isMe) gamepad.setActionCooling(f.fireCd > 0);

          let ix = 0, iz = 0, wantFire = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantFire = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantFire = ri.dash; ri.dash = false; }
          } else {
            let near = null, nearD = 999;
            for (const o of fighters) { if (o !== f) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < nearD) { nearD = d; near = o; } } }
            if (near) {
              const dx = near.x - f.x, dz = near.z - f.z, len = Math.hypot(dx, dz) || 1;
              f.dirX = dx / len; f.dirZ = dz / len;
              ix = -f.dirZ * 0.72 + (nearD > 5.5 ? f.dirX * 0.45 : 0);
              iz = f.dirX * 0.72 + (nearD > 5.5 ? f.dirZ * 0.45 : 0);
              if (f.fireCd <= 0 && nearD < 11) wantFire = true;
            }
          }

          if (Math.hypot(ix, iz) > 0.15 && !f.isBot) {
            const len = Math.hypot(ix, iz);
            f.dirX = ix / len; f.dirZ = iz / len;
          }

          if (f.stun > 0) { f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= 0.88; f.vz *= 0.88; }
          else { f.x += ix * 7.2 * dt; f.z += iz * 7.2 * dt; }

          for (const [px, pz] of pillars) collideCirclePillar(f, px, pz, 0.85, 0.5);

          const distC = Math.hypot(f.x, f.z);
          if (distC > arenaR - 0.7) { f.x = (f.x / distC) * (arenaR - 0.7); f.z = (f.z / distC) * (arenaR - 0.7); }

          if (orbReady && distC < 1.35) {
            orbReady = false; orbRespawn = 6.0;
            if (orbType === 'triple') { f.triple = 5.0; showBanner(`🔥 ${f.name}: TRIPLO SPARO!`, '#ffd60a'); }
            else if (orbType === 'shield') { f.shieldHits = 2; showBanner(`🛡️ ${f.name}: SCUDO x2!`, '#00f5d4'); }
            else { f.mega = 4.5; showBanner(`💣 ${f.name}: MEGA-PALLE!`, '#ff006e'); }
            fx.burst(powerOrb.position, orbCol, 18, 10);
            sfx.star();
          }

          if (wantFire && f.fireCd <= 0 && f.stun <= 0) {
            f.fireCd = 0.46;
            const baseA = Math.atan2(f.dirZ, f.dirX);
            const angles = f.triple > 0 ? [baseA - 0.25, baseA, baseA + 0.25] : [baseA];
            angles.forEach((ang) => {
              spawnShot(f.id, f.x + Math.cos(ang) * 0.9, f.z + Math.sin(ang) * 0.9, Math.cos(ang) * 17, Math.sin(ang) * 17, f.mega > 0);
            });
            if (f.isMe) sfx.click();
          }
        }

        for (let i = shots.length - 1; i >= 0; i--) {
          const sh = shots[i];
          sh.x += sh.vx * dt; sh.z += sh.vz * dt; sh.life -= dt;
          sh.mesh.position.set(sh.x, 0.7, sh.z);

          // Pillar blocks projectile!
          let hit = pillars.some(([px, pz]) => Math.hypot(sh.x - px, sh.z - pz) < 1.05);
          if (hit) fx.burst(sh.mesh.position, 0x4361ee, 8, 6);

          if (!hit) {
            const hitR = sh.isMega ? 1.8 : 1.08;
            for (const f of fighters) {
              if (f.id === sh.ownerId) continue;
              if (Math.hypot(f.x - sh.x, f.z - sh.z) < hitR) {
                hit = true;
                if (f.shieldHits > 0) {
                  f.shieldHits--;
                  fx.burst(f.mesh.position, 0x00f5d4, 14, 9);
                  if (f.isMe) { showBanner('🛡️ PARATO!', '#00f5d4'); sfx.coin(); }
                } else {
                  const shooter = fighters.find((x) => x.id === sh.ownerId);
                  if (shooter) {
                    shooter.streak++;
                    const pts = 8 + Math.min(shooter.streak - 1, 3) * 3;
                    shooter.score += pts;
                    if (shooter.isMe) {
                      showBanner(shooter.streak >= 2 ? `🔥 SERIE x${shooter.streak}! +${pts}` : `🔥 COLPITO +${pts}!`, '#ffd60a');
                      sfx.star(); sfx.vibrate(22);
                    }
                  }
                  f.streak = 0;
                  f.score = Math.max(0, f.score - 2);
                  f.stun = 0.45;
                  f.vx = sh.vx * 0.65; f.vz = sh.vz * 0.65;
                  fx.burst(f.mesh.position, sh.isMega ? 0xff006e : 0xff7b00, 18, 10);
                  if (f.isMe) { triggerShake(0.42); showBanner('💥 COLPITO -2!', '#ff3b5c'); sfx.bad(); sfx.vibrate(40); }
                }
                break;
              }
            }
          }

          if (hit || sh.life <= 0 || Math.hypot(sh.x, sh.z) > arenaR + 1) {
            scene.remove(sh.mesh);
            shots.splice(i, 1);
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            or: orbReady, ot: orbType,
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score, sh: f.shieldHits })),
            b: shots.map((sh) => ({ x: sh.x, z: sh.z, m: sh.isMega ? 1 : 0 }))
          });
        }
      }
    }

    const leader = [...fighters].sort((a, b) => b.score - a.score)[0];
    if (leader) setHudPill(`🔥 TOP CECCHINO: ${leader.name} (${leader.score})`, '#ff7b00', '#090314');

    for (const f of fighters) {
      f.mesh.position.set(f.x, 0, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), false, ts, 1.0);
      f.mesh.rotation.y = Math.atan2(f.dirX, f.dirZ);
      const sh = f.mesh.getObjectByName('shield');
      if (sh) sh.visible = f.shieldHits > 0;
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
// 13. SPACCA-FORZIERI 3D — 3-HP Boss Chest + 2 Patrolling Saw-Traps!
// ============================================================
export function startTreasureBrawl3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x160530, fogDensity: 0.013, fov: 54 });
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
    mesh.position.set(Math.cos(a) * (5.2 * s), 0, Math.sin(a) * (5.2 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0, dashCd: 0, hitCd: 0, score: 0
    };
  });

  // 3-HP Boss Golden Chest!
  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.45, 1.45),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x774400, metalness: 0.72, roughness: 0.2 })
  );
  chest.position.set(0, 0.75, 0);
  chest.castShadow = true;
  scene.add(chest);
  let chestHp = 3;

  // 2 Orbiting Red Saw-Traps patrolling the vault!
  const saws = [0, Math.PI].map((phase) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x990022, roughness: 0.25 })
    );
    m.position.y = 0.25;
    scene.add(m);
    return { mesh: m, phase, x: 0, z: 0 };
  });

  const coins = [];
  const coinGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.16, 12); coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0x885500, metalness: 0.8 });

  function sprayCoins(x, z, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 1.6 + Math.random() * 2.6;
      const cx = Math.max(-arenaR + 1.4, Math.min(arenaR - 1.4, x + Math.cos(a) * dist));
      const cz = Math.max(-arenaR + 1.4, Math.min(arenaR - 1.4, z + Math.sin(a) * dist));
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.position.set(cx, 0.65, cz);
      scene.add(m);
      coins.push({ mesh: m, x: cx, z: cz });
    }
  }

  let myInput = { ix: 0, iz: 0, dash: false };
  let timeLeft = 24;
  let elapsed = 0;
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

    chest.rotation.y += 2.2 * dt;
    chest.scale.setScalar(0.85 + chestHp * 0.1);
    const counting = tickCountdown(dt);
    if (counting) myInput.dash = false;

    if (!counting && !isFinishing()) {
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      onTimer(Math.ceil(timeLeft));

      saws.forEach((sw) => {
        const a = elapsed * (1.85 + Math.min(0.8, elapsed * 0.03)) + sw.phase;
        const rad = (3.4 + Math.sin(elapsed * 2.1 + sw.phase) * 2.1) * s;
        sw.x = Math.cos(a) * rad;
        sw.z = Math.sin(a) * rad;
        sw.mesh.position.set(sw.x, 0.25, sw.z);
        sw.mesh.rotation.y += 14 * dt;
      });

      if (!isAuthority) {
        netAcc += dt;
        if (netAcc >= 0.045 || myInput.dash) { netAcc = 0; onSendInput({ ix: myInput.ix, iz: myInput.iz, dash: myInput.dash }); myInput.dash = false; }
        const snap = getSnapshot();
        if (snap) {
          elapsed = snap.el ?? elapsed;
          chestHp = snap.hp ?? 3;
          if (snap.cx != null) chest.position.set(snap.cx, 0.75, snap.cz);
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
            if (f) { f.x += (sf.x - f.x) * 0.5; f.z += (sf.z - f.z) * 0.5; f.score = sf.s; }
          }
        }
      } else {
        for (const f of fighters) {
          if (f.dashCd > 0) f.dashCd -= dt;
          if (f.hitCd > 0) f.hitCd -= dt;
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
            if (Math.hypot(chest.position.x - f.x, chest.position.z - f.z) < 2.4) wantDash = true;
          }

          f.vx += ix * 27 * dt; f.vz += iz * 27 * dt;
          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 0.85;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 12.5; f.vz += dz * 12.5;
          }
          f.vx *= Math.pow(0.87, dt * 60); f.vz *= Math.pow(0.87, dt * 60);
          f.x += f.vx * dt; f.z += f.vz * dt;

          const dc = Math.hypot(f.x, f.z);
          if (dc > arenaR - 0.7) { f.x = (f.x / dc) * (arenaR - 0.7); f.z = (f.z / dc) * (arenaR - 0.7); }

          // Hit 3-HP Boss Chest!
          if (f.hitCd <= 0 && Math.hypot(f.x - chest.position.x, f.z - chest.position.z) < 1.8) {
            f.hitCd = 0.55;
            const dx = f.x - chest.position.x, dz = f.z - chest.position.z, d = Math.hypot(dx, dz) || 1;
            f.vx = (dx / d) * 9; f.vz = (dz / d) * 9;
            chestHp--;
            if (chestHp > 0) {
              f.score += 3;
              sprayCoins(chest.position.x, chest.position.z, 3);
              fx.burst(chest.position, 0xffd60a, 12, 8);
              sfx.coin();
            } else {
              f.score += 10;
              triggerShake(0.45);
              showBanner(`🎁 ${f.name} DISTRUGGE IL FORZIERE +10!`, '#ffd60a');
              fx.burst(chest.position, 0xffd60a, 24, 12);
              sprayCoins(chest.position.x, chest.position.z, 10);
              sfx.star();
              if (f.isMe) sfx.vibrate(28);
              chestHp = 3;
              const na = Math.random() * Math.PI * 2, nr = 1.5 + Math.random() * (arenaR - 3.6);
              chest.position.set(Math.cos(na) * nr, 0.75, Math.sin(na) * nr);
            }
          }

          // Patrolling Saw-Traps!
          for (const sw of saws) {
            if (Math.hypot(f.x - sw.x, f.z - sw.z) < 1.55 && f.hitCd <= 0) {
              f.hitCd = 0.7;
              f.score = Math.max(0, f.score - 5);
              f.vx = (f.x - sw.x) * 9; f.vz = (f.z - sw.z) * 9;
              fx.burst(f.mesh.position, 0xff2a55, 16, 9);
              if (f.isMe) { triggerShake(0.45); showBanner('⚙️ SEGA -5!', '#ff3b5c'); sfx.bad(); sfx.vibrate(45); }
            }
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
            el: elapsed, hp: chestHp, cx: chest.position.x, cz: chest.position.z,
            c: coins.map((c) => [c.x, c.z]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score }))
          });
        }
      }
    }

    for (const c of coins) c.mesh.rotation.y += 4.5 * dt;
    const leader = [...fighters].sort((a, b) => b.score - a.score)[0];
    if (leader) setHudPill(`🎁 FORZIERE ${'❤️'.repeat(chestHp)} • ${leader.name} (${leader.score})`, '#ffd60a', '#090314');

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
// 14. TAVOLA BALLERINA 3D — Weight-Reactive Seesaw + 2 Boulders + Edge Stars!
// ============================================================
export function startTiltPlatform3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, setSpectator, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x100426, fogDensity: 0.013, fov: 54 });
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

  // 3 Rolling Spiked Hazard Boulders!
  const boulders = [
    { x: -2.4, z: -2.4, vx: 0, vz: 0 },
    { x: 2.4, z: 2.4, vx: 0, vz: 0 },
    { x: -2.4, z: 2.4, vx: 0, vz: 0 }
  ].map((b) => {
    const m = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.96, 0),
      new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x770015, roughness: 0.3 })
    );
    m.position.set(b.x, 0.92, b.z);
    m.castShadow = true;
    boardGroup.add(m);
    return { ...b, mesh: m };
  });

  // Risky Edge Golden Star (+8)!
  const edgeStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.7),
    new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa7700, metalness: 0.8 })
  );
  edgeStar.position.set(halfW - 1.6, 0.9, 0);
  boardGroup.add(edgeStar);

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

    edgeStar.rotation.y += 4 * dt;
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
          tiltX = snap.tx ?? tiltX; tiltZ = snap.tz ?? tiltZ;
          if (snap.sx != null) edgeStar.position.set(snap.sx, 0.9, snap.sz);
          (snap.b || []).forEach((sb, idx) => { if (boulders[idx]) { boulders[idx].x = sb[0]; boulders[idx].z = sb[1]; } });
          for (const sf of snap.f || []) {
            const f = fighters.find((x) => x.id === sf.id);
            if (f) { f.x += (sf.x - f.x) * 0.5; f.y += (sf.y - f.y) * 0.5; f.z += (sf.z - f.z) * 0.5; f.alive = sf.a; f.score = sf.s; }
          }
        }
      } else {
        // Real Weight-Reactive Seesaw + Ocean Wave Tilt!
        const aliveList = fighters.filter((f) => f.alive);
        let avgX = 0, avgZ = 0;
        aliveList.forEach((f) => { avgX += f.x; avgZ += f.z; });
        if (aliveList.length > 0) { avgX /= aliveList.length; avgZ /= aliveList.length; }

        const ramp = Math.min(1, elapsed / 1.3);
        const waveAmp = Math.min(0.45, 0.22 + elapsed * 0.012) * ramp;
        const speedMult = 1 + elapsed * 0.025;
        // Sudden Rogue Wave gust every 5.5s!
        const gustPhase = elapsed % 5.5;
        const gust = gustPhase > 4.2 ? Math.sin((gustPhase - 4.2) * Math.PI / 1.3) * 0.16 : 0;
        const targetTX = Math.sin(elapsed * 1.45 * speedMult) * waveAmp + gust + (avgZ / halfW) * 0.3 * ramp;
        const targetTZ = Math.cos(elapsed * 1.15 * speedMult) * waveAmp - gust * 0.8 - (avgX / halfW) * 0.3 * ramp;
        tiltX += (targetTX - tiltX) * Math.min(1, dt * 4.8);
        tiltZ += (targetTZ - tiltZ) * Math.min(1, dt * 4.8);

        scoreAcc += dt;
        const tick = scoreAcc >= 0.25;
        if (tick) scoreAcc = 0;

        const slideX = -Math.sin(tiltZ) * 52;
        const slideZ = Math.sin(tiltX) * 52;

        for (const b of boulders) {
          b.vx = (b.vx + slideX * 1.2 * dt) * 0.98;
          b.vz = (b.vz + slideZ * 1.2 * dt) * 0.98;
          b.x += b.vx * dt; b.z += b.vz * dt;
          if (Math.abs(b.x) > halfW - 1.1) { b.x = Math.sign(b.x) * (halfW - 1.1); b.vx *= -0.88; }
          if (Math.abs(b.z) > halfW - 1.1) { b.z = Math.sign(b.z) * (halfW - 1.1); b.vz *= -0.88; }
        }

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
            const dx = -f.x - slideX * 0.14, dz = -f.z - slideZ * 0.14, len = Math.hypot(dx, dz) || 1;
            ix = (dx / len) * 0.85; iz = (dz / len) * 0.85;
          }

          f.vx += (ix * 24 + slideX) * dt;
          f.vz += (iz * 24 + slideZ) * dt;
          if (wantDash && f.dashCd <= 0) {
            f.dashCd = 0.95;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 14; f.vz += dz * 14;
          }

          f.vx *= Math.pow(0.955, dt * 60); f.vz *= Math.pow(0.955, dt * 60);
          f.x += f.vx * dt; f.z += f.vz * dt;

          // Edge Star pickup!
          if (Math.hypot(f.x - edgeStar.position.x, f.z - edgeStar.position.z) < 1.35) {
            f.score += 8;
            fx.burst(edgeStar.getWorldPosition(new THREE.Vector3()), 0xffd60a, 14, 8);
            if (f.isMe) { showBanner('⭐ STELLA RISCHIO +8!', '#ffd60a'); sfx.star(); }
            const side = Math.floor(Math.random() * 4);
            const pos = (Math.random() - 0.5) * (halfW * 1.4);
            const edge = halfW - 1.6;
            if (side === 0) edgeStar.position.set(edge, 0.9, pos);
            else if (side === 1) edgeStar.position.set(-edge, 0.9, pos);
            else if (side === 2) edgeStar.position.set(pos, 0.9, edge);
            else edgeStar.position.set(pos, 0.9, -edge);
          }

          for (const b of boulders) {
            if (Math.hypot(f.x - b.x, f.z - b.z) < 1.65) {
              const dx = f.x - b.x, dz = f.z - b.z, d = Math.hypot(dx, dz) || 1;
              f.vx += (dx / d) * 20; f.vz += (dz / d) * 20;
              if (f.isMe) { triggerShake(0.5); sfx.bad(); sfx.vibrate(45); }
            }
          }

          if (Math.abs(f.x) > halfW + 0.25 || Math.abs(f.z) > halfW + 0.25) {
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
              a.vx -= nx * 12; a.vz -= nz * 12; b.vx += nx * 12; b.vz += nz * 12;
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
            tx: tiltX, tz: tiltZ, sx: edgeStar.position.x, sz: edgeStar.position.z,
            b: boulders.map((b) => [b.x, b.z]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, y: f.y, z: f.z, a: f.alive, s: f.score }))
          });
        }
      }
    }

    boardGroup.rotation.x = tiltX;
    boardGroup.rotation.z = tiltZ;
    boulders.forEach((b) => {
      b.mesh.position.set(b.x, 0.92, b.z);
      b.mesh.rotation.x += b.vz * dt;
      b.mesh.rotation.z -= b.vx * dt;
    });

    const aliveCount = fighters.filter((f) => f.alive).length;
    setHudPill(`🌪️ IN EQUILIBRIO: ${aliveCount} / ${fighters.length}`, '#c77dff', '#090314');

    const worldTmp = new THREE.Vector3();
    for (const f of fighters) {
      f.mesh.position.set(f.x, f.y, f.z);
      animateFighter3D(f.mesh, Math.hypot(f.vx, f.vz), !f.alive, ts, 1.0);
      if (Math.hypot(f.vx, f.vz) > 0.3) f.mesh.rotation.y = Math.atan2(f.vx, f.vz);
      f.mesh.getWorldPosition(worldTmp);
      updateLabel(f.id, f.name, f.isMe, worldTmp, f.alive);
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
// 16. CALCIO CAOS 3D — Full 3D Neon Stadium + 4 Netted Goals + Smart Striker AI + Power Shot!
// ============================================================
export function startSoccerChaos3D(arenaEl, cfg) {
  const { roster, myPlayerId, isAuthority, remoteInputs, getSnapshot, onSendInput, onBroadcastSnap, onTimer, onScore, onFinish } = cfg;
  const { scene, camera, tickCountdown, showBanner, setHudPill, updateLabel, triggerShake, renderWithShake, isFinishing, scheduleFinish, dispose } = createScene3D(arenaEl, { bg: 0x071326, fogDensity: 0.009, fov: 53 });
  const fx = new Particles3D(scene);

  const s = getArenaScale(roster.length);
  const halfW = 9.6 * s;
  const halfD = 8.0 * s;
  const goalHalf = 2.75;
  const goalDepth = 1.65;

  camera.position.set(0, 18.2 * s, 14.2 * s);
  camera.lookAt(0, 0, 0.4);

  // Stadium pitch with striped grass
  const pitch = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2 + 1.2, 0.8, halfD * 2 + 1.2),
    new THREE.MeshStandardMaterial({ map: getCheckerTexture('#1d9a54', '#167d43', 8), roughness: 0.55 })
  );
  pitch.position.y = -0.4;
  pitch.receiveShadow = true;
  scene.add(pitch);

  // Crisp white stadium markings (center circle, cross lines, outer perimeter)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.25, 36), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.y = 0.03;
  const midLineX = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, 0.16), lineMat);
  midLineX.rotation.x = -Math.PI / 2; midLineX.position.y = 0.025;
  const midLineZ = new THREE.Mesh(new THREE.PlaneGeometry(0.16, halfD * 2), lineMat);
  midLineZ.rotation.x = -Math.PI / 2; midLineZ.position.y = 0.025;
  scene.add(centerCircle, midLineX, midLineZ);

  // Solid 3D Stadium Walls with gaps for the 4 Goals!
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e2952, emissive: 0x0b1230, roughness: 0.35, metalness: 0.4 });
  const neonTrimMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  function addSideWall(x, z, w, d) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), wallMat);
    m.position.set(x, 0.57, z);
    m.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.12, d + 0.02), neonTrimMat);
    trim.position.set(x, 1.16, z);
    scene.add(m, trim);
  }
  const segX = Math.max(1, halfW - goalHalf);
  const segZ = Math.max(1, halfD - goalHalf);
  // North & South side walls (left & right of goal mouth)
  addSideWall(-(goalHalf + segX / 2), -halfD - 0.25, segX, 0.5);
  addSideWall(goalHalf + segX / 2, -halfD - 0.25, segX, 0.5);
  addSideWall(-(goalHalf + segX / 2), halfD + 0.25, segX, 0.5);
  addSideWall(goalHalf + segX / 2, halfD + 0.25, segX, 0.5);
  // West & East side walls (top & bottom of goal mouth)
  addSideWall(-halfW - 0.25, -(goalHalf + segZ / 2), 0.5, segZ);
  addSideWall(-halfW - 0.25, goalHalf + segZ / 2, 0.5, segZ);
  addSideWall(halfW + 0.25, -(goalHalf + segZ / 2), 0.5, segZ);
  addSideWall(halfW + 0.25, goalHalf + segZ / 2, 0.5, segZ);

  // 4 Netted Neon Goals (North, South, West, East)
  const goalTargets = [
    { x: 0, z: -halfD, rotY: 0 },
    { x: 0, z: halfD, rotY: Math.PI },
    { x: -halfW, z: 0, rotY: Math.PI / 2 },
    { x: halfW, z: 0, rotY: -Math.PI / 2 }
  ];
  const goalPosts = [];
  const goalMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xaa6600, metalness: 0.75, roughness: 0.2 });
  const netMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4, wireframe: true, transparent: true, opacity: 0.45 });

  goalTargets.forEach(({ x, z, rotY }) => {
    const g = new THREE.Group();
    const postGeo = new THREE.CylinderGeometry(0.18, 0.18, 2.35, 12);
    const p1 = new THREE.Mesh(postGeo, goalMat); p1.position.set(-goalHalf, 1.18, 0);
    const p2 = new THREE.Mesh(postGeo, goalMat); p2.position.set(goalHalf, 1.18, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, goalHalf * 2 + 0.36, 12), goalMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.35, 0);

    // 3D Net box extending outward behind the goal line
    const netBox = new THREE.Mesh(new THREE.BoxGeometry(goalHalf * 2, 2.25, goalDepth), netMat);
    netBox.position.set(0, 1.12, -goalDepth / 2);

    // Glowing goal zone floor inside the net
    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(goalHalf * 2, goalDepth),
      new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(0, 0.04, -goalDepth / 2);

    g.add(p1, p2, bar, netBox, floorGlow);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);

    // Register physical goal post world coordinates for CLANK bounces!
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    [-goalHalf, goalHalf].forEach((lx) => {
      goalPosts.push({ x: x + lx * cos, z: z - lx * sin });
    });
  });

  // Helper to create a soccer ball with an owner-color glowing ring underneath!
  function createBall(kind, pts, r, x, z) {
    const col = kind === 'gold' ? 0xffd60a : kind === 'fever' ? 0xff006e : 0xffffff;
    const emi = kind === 'gold' ? 0xaa6600 : kind === 'fever' ? 0xaa0044 : 0x003344;
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 1),
      new THREE.MeshStandardMaterial({ color: col, emissive: emi, roughness: 0.2, metalness: kind === 'gold' ? 0.85 : 0.25 })
    );
    mesh.castShadow = true;
    mesh.position.set(x, r, z);
    scene.add(mesh);

    const ownerRing = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.85, r * 1.18, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ownerRing.rotation.x = -Math.PI / 2;
    ownerRing.position.set(x, 0.05, z);
    scene.add(ownerRing);

    return { kind, pts, r, x, z, vx: 0, vz: 0, lastTouchId: null, ownerColor: 0xffffff, active: true, mesh, ownerRing };
  }

  const balls = [
    createBall('normal', 10, 1.0, -2.5, 0),
    createBall('gold', 18, 0.88, 2.5, 0),
    createBall('fever', 15, 0.94, 0, 0)
  ];
  balls[2].active = false;
  balls[2].mesh.visible = false;
  balls[2].ownerRing.visible = false;

  const fighters = roster.map((p, idx) => {
    const a = (idx / roster.length) * Math.PI * 2;
    const isMe = p.id === myPlayerId;
    const colorHex = colorToHex(p.color);
    const mesh = buildFighter3D(colorHex, isMe);
    mesh.position.set(Math.cos(a) * (5.2 * s), 0, Math.sin(a) * (4.4 * s));
    scene.add(mesh);
    return {
      id: p.id, name: p.name, colorHex, isBot: Boolean(p.isBot), isMe, mesh,
      x: mesh.position.x, z: mesh.position.z, vx: 0, vz: 0, kickCd: 0, score: 0
    };
  });

  let feverSpawned = false;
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
    actionLabel: '💥 TIRA!',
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

  function resetBall(b) {
    b.x = (Math.random() - 0.5) * 2.8;
    b.z = (Math.random() - 0.5) * 2.8;
    b.vx = (Math.random() - 0.5) * 3.5;
    b.vz = (Math.random() - 0.5) * 3.5;
    b.lastTouchId = null;
    b.ownerColor = 0xffffff;
  }

  function nearestGoalFor(x, z) {
    let best = goalTargets[0], bestD = 999;
    for (const g of goalTargets) {
      const d = Math.hypot(g.x - x, g.z - z);
      if (d < bestD) { bestD = d; best = g; }
    }
    return best;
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
          (snap.bl || []).forEach((sb, i) => {
            if (balls[i]) {
              balls[i].active = Boolean(sb[2]);
              balls[i].x += (sb[0] - balls[i].x) * 0.55;
              balls[i].z += (sb[1] - balls[i].z) * 0.55;
              balls[i].ownerColor = sb[3] || 0xffffff;
            }
          });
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
        // Final 9 seconds FEVER: spawn the 3rd Neon Pink Bonus Ball!
        if (!feverSpawned && timeLeft <= 9.5) {
          feverSpawned = true;
          balls[2].active = true;
          resetBall(balls[2]);
          fx.burst(new THREE.Vector3(0, 1.2, 0), 0xff006e, 26, 12);
          showBanner('🔥 FEVER! 3° PALLONE +15!', '#ff006e');
          sfx.horn();
        }

        const activeBalls = balls.filter((b) => b.active);

        for (const f of fighters) {
          if (f.kickCd > 0) f.kickCd -= dt;
          if (f.isMe) gamepad.setActionCooling(f.kickCd > 0);

          let ix = 0, iz = 0, wantKick = false;
          if (f.id === myPlayerId) { ix = myInput.ix; iz = myInput.iz; wantKick = myInput.dash; myInput.dash = false; }
          else if (!f.isBot) {
            const ri = remoteInputs.get(f.id);
            if (ri) { ix = ri.ix; iz = ri.iz; wantKick = ri.dash; ri.dash = false; }
          } else {
            // Smart Striker AI: pick highest-value close ball, line up BEHIND it relative to nearest goal, then shoot!
            let targetBall = activeBalls[0], bestVal = -999;
            for (const b of activeBalls) {
              const val = b.pts - Math.hypot(b.x - f.x, b.z - f.z) * 1.4;
              if (val > bestVal) { bestVal = val; targetBall = b; }
            }
            const g = nearestGoalFor(targetBall.x, targetBall.z);
            const gx = g.x - targetBall.x, gz = g.z - targetBall.z, gd = Math.hypot(gx, gz) || 1;
            const aimX = targetBall.x - (gx / gd) * 1.35;
            const aimZ = targetBall.z - (gz / gd) * 1.35;
            const distToBall = Math.hypot(targetBall.x - f.x, targetBall.z - f.z);
            const tx = distToBall < 2.2 ? targetBall.x : aimX;
            const tz = distToBall < 2.2 ? targetBall.z : aimZ;
            const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz) || 1;
            ix = (dx / d) * 0.94; iz = (dz / d) * 0.94;
            if (distToBall < 2.25 && f.kickCd <= 0) wantKick = true;
          }

          f.vx += ix * 30 * dt; f.vz += iz * 30 * dt;
          if (wantKick && f.kickCd <= 0) {
            f.kickCd = 0.78;
            const len = Math.hypot(ix, iz);
            const dx = len > 0.1 ? ix / len : Math.sin(f.mesh.rotation.y);
            const dz = len > 0.1 ? iz / len : Math.cos(f.mesh.rotation.y);
            f.vx += dx * 13.5; f.vz += dz * 13.5;
            fx.burst(f.mesh.position, f.colorHex, 6, 5);
            // Power shot on any nearby ball!
            for (const b of activeBalls) {
              const bd = Math.hypot(b.x - f.x, b.z - f.z);
              if (bd < b.r + 2.05) {
                const bx = (b.x - f.x) / (bd || 1), bz = (b.z - f.z) / (bd || 1);
                // Blend player's aim with ball vector for crisp shooting!
                const sx = bx * 0.65 + dx * 0.35, sz = bz * 0.65 + dz * 0.35;
                const sl = Math.hypot(sx, sz) || 1;
                b.vx = (sx / sl) * 23.5; b.vz = (sz / sl) * 23.5;
                b.lastTouchId = f.id;
                b.ownerColor = f.colorHex;
                fx.burst(b.mesh.position, f.colorHex, 18, 11);
                if (f.isMe) { triggerShake(0.28); sfx.boom(); sfx.vibrate(22); }
              }
            }
          }

          f.vx *= Math.pow(0.09, dt); f.vz *= Math.pow(0.09, dt);
          f.x = Math.max(-halfW + 0.68, Math.min(halfW - 0.68, f.x + f.vx * dt));
          f.z = Math.max(-halfD + 0.68, Math.min(halfD - 0.68, f.z + f.vz * dt));

          // Smooth dribble & contact with balls
          for (const b of activeBalls) {
            const dx = b.x - f.x, dz = b.z - f.z, d = Math.hypot(dx, dz);
            const minD = b.r + 0.72;
            if (d < minD && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              b.x += nx * (minD - d); b.z += nz * (minD - d);
              b.vx = b.vx * 0.45 + nx * 10.5 + f.vx * 0.65;
              b.vz = b.vz * 0.45 + nz * 10.5 + f.vz * 0.65;
              b.lastTouchId = f.id;
              b.ownerColor = f.colorHex;
              if (f.isMe) sfx.click();
            }
          }
        }

        // PvP Shoulder Tackles between players!
        for (let i = 0; i < fighters.length; i++) {
          for (let j = i + 1; j < fighters.length; j++) {
            const a = fighters[i], b = fighters[j];
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            if (d < 1.38 && d > 0.001) {
              const nx = dx / d, nz = dz / d, ov = 1.38 - d;
              a.x -= nx * ov * 0.5; a.z -= nz * ov * 0.5;
              b.x += nx * ov * 0.5; b.z += nz * ov * 0.5;
              a.vx -= nx * 7.5; a.vz -= nz * 7.5;
              b.vx += nx * 7.5; b.vz += nz * 7.5;
            }
          }
        }

        // Ball-vs-Ball elastic collisions
        for (let i = 0; i < activeBalls.length; i++) {
          for (let j = i + 1; j < activeBalls.length; j++) {
            const a = activeBalls[i], b = activeBalls[j];
            const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
            const minD = a.r + b.r;
            if (d < minD && d > 0.001) {
              const nx = dx / d, nz = dz / d, ov = minD - d;
              a.x -= nx * ov * 0.5; a.z -= nz * ov * 0.5;
              b.x += nx * ov * 0.5; b.z += nz * ov * 0.5;
              a.vx -= nx * 7; a.vz -= nz * 7;
              b.vx += nx * 7; b.vz += nz * 7;
            }
          }
        }

        // Update balls, check Goal Posts (CLANK!) and true Goal Line crossings!
        for (const b of activeBalls) {
          b.x += b.vx * dt; b.z += b.vz * dt;
          b.vx *= Math.pow(0.42, dt); b.vz *= Math.pow(0.42, dt);

          // Bounce off the 8 physical goal posts!
          for (const gp of goalPosts) {
            const dx = b.x - gp.x, dz = b.z - gp.z, d = Math.hypot(dx, dz);
            const minD = b.r + 0.22;
            if (d < minD && d > 0.001) {
              const nx = dx / d, nz = dz / d;
              b.x = gp.x + nx * minD; b.z = gp.z + nz * minD;
              const vn = b.vx * nx + b.vz * nz;
              if (vn < 0) { b.vx -= 1.85 * vn * nx; b.vz -= 1.85 * vn * nz; }
              fx.burst(new THREE.Vector3(gp.x, 1.0, gp.z), 0xffd60a, 8, 6);
              sfx.click();
            }
          }

          const inMouthX = Math.abs(b.x) < goalHalf - 0.15;
          const inMouthZ = Math.abs(b.z) < goalHalf - 0.15;
          let scored = false;

          if (inMouthX && (b.z < -halfD - b.r * 0.35 || b.z > halfD + b.r * 0.35)) scored = true;
          else if (inMouthZ && (b.x < -halfW - b.r * 0.35 || b.x > halfW + b.r * 0.35)) scored = true;

          if (scored) {
            const scorer = fighters.find((f) => f.id === b.lastTouchId);
            if (scorer) {
              scorer.score += b.pts;
              showBanner(
                b.kind === 'gold' ? `⚽🌟 SUPER GOL ${scorer.name} +${b.pts}!` : `⚽ GOOOL ${scorer.name} +${b.pts}!`,
                b.kind === 'gold' ? '#ffd60a' : '#00f5d4'
              );
            } else {
              showBanner('⚽ GOL CAOS!', '#ff006e');
            }
            fx.burst(b.mesh.position, b.ownerColor || 0xffd60a, 34, 15);
            triggerShake(0.48);
            sfx.fanfare();
            if (scorer && scorer.isMe) sfx.vibrate([30, 30, 65]);
            resetBall(b);
          } else {
            // Bounce off solid stadium walls (outside the goal mouths!)
            if (!inMouthZ && Math.abs(b.x) > halfW - b.r) {
              b.x = Math.sign(b.x) * (halfW - b.r);
              b.vx *= -0.84;
            }
            if (!inMouthX && Math.abs(b.z) > halfD - b.r) {
              b.z = Math.sign(b.z) * (halfD - b.r);
              b.vz *= -0.84;
            }
          }
        }

        netAcc += dt;
        if (netAcc >= 0.055) {
          netAcc = 0;
          onBroadcastSnap({
            bl: balls.map((b) => [b.x, b.z, b.active ? 1 : 0, b.ownerColor]),
            f: fighters.map((f) => ({ id: f.id, x: f.x, z: f.z, s: f.score }))
          });
        }
      }
    }

    for (const b of balls) {
      b.mesh.visible = b.active;
      b.ownerRing.visible = b.active;
      if (!b.active) continue;
      b.mesh.position.set(b.x, b.r, b.z);
      b.mesh.rotation.x += b.vz * dt * 0.75;
      b.mesh.rotation.z -= b.vx * dt * 0.75;
      b.ownerRing.position.set(b.x, 0.05, b.z);
      b.ownerRing.material.color.setHex(b.ownerColor || 0xffffff);
    }

    const top = [...fighters].sort((a, b) => b.score - a.score)[0];
    if (top) setHudPill(`⚽ BOMBER: ${top.name} (${top.score} pt)`, '#ffd60a', '#090314');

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
