import { getBoard, getNextSpaceIndices, SPACE_STYLE } from './boardData.js?v=40';

export class BoardRenderer {
  constructor(canvas, { onSpaceClick } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSpaceClick = onSpaceClick || null;
    this.state = null;
    this.animId = null;
    this.time = 0;
    this.scale = 1;
    this.ox = 0;
    this.oy = 0;

    this.visualPos = new Map();
    this.particles = [];
    this.popups = [];
    this.fireworks = [];
    this.fwTimer = 0;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement);
    this.resize();

    this.canvas.addEventListener('pointerdown', (e) => this.handleTap(e));
  }

  handleTap(e) {
    if (!this.onSpaceClick || !this.state) return;
    const rect = this.canvas.getBoundingClientRect();
    const bx = (e.clientX - rect.left - this.ox) / this.scale;
    const by = (e.clientY - rect.top - this.oy) / this.scale;
    const board = getBoard(this.state.boardId);
    for (const sp of board.spaces) {
      if (Math.hypot(sp.x - bx, sp.y - by) <= 36) {
        this.onSpaceClick(sp, sp.id === this.state.starSpace);
        return;
      }
    }
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.width = rect.width;
    this.height = rect.height;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setState(gameState) {
    this.state = gameState;
    if (!gameState) return;
    const board = getBoard(gameState.boardId);
    for (const p of gameState.players) {
      const target = board.spaces[p.space % board.spaces.length];
      if (!this.visualPos.has(p.id)) {
        this.visualPos.set(p.id, { x: target.x, y: target.y });
      }
    }
  }

  resetVisualPositions() {
    this.visualPos.clear();
    this.particles = [];
    this.popups = [];
  }

  spawnEffect(spaceIndex, text, color = '#ffd60a') {
    if (!this.state) return;
    const board = getBoard(this.state.boardId);
    const s = board.spaces[spaceIndex % board.spaces.length];
    if (!s) return;

    if (text) {
      this.popups.push({ x: s.x, y: s.y - 42, text, color, life: 1.0 });
    }

    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
      const speed = 2.0 + Math.random() * 3.8;
      this.particles.push({
        x: s.x, y: s.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 4 + Math.random() * 4.5,
        color,
        life: 1.0
      });
    }
  }

  spawnBgFirework() {
    const colors = ['#ffd60a', '#ff006e', '#00f5d4', '#9ef01a', '#c77dff'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    // Spawn around outer corners so it frames the board nicely
    const angle = Math.random() * Math.PI * 2;
    const dist = 390 + Math.random() * 110;
    const cx = 500 + Math.cos(angle) * dist;
    const cy = 500 + Math.sin(angle) * dist;
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const sp = 1.1 + Math.random() * 1.9;
      this.fireworks.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color,
        life: 1.0
      });
    }
  }

  start() {
    if (this.animId) return;
    const loop = (ts) => {
      this.animId = requestAnimationFrame(loop);
      this.time = ts * 0.001;
      this.draw();
    };
    this.animId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    if (!w || !h) return;

    const board = getBoard(this.state?.boardId);

    // Rich vertical night-sky gradient behind board
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, board.theme.skyTop || '#1b0542');
    bgGrad.addColorStop(1, board.theme.skyBot || '#090218');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    this.scale = Math.min(w / 1000, h / 1000) * 0.96;
    this.ox = (w - 1000 * this.scale) / 2;
    this.oy = (h - 1000 * this.scale) / 2;

    this.fwTimer += 0.016;
    if (this.fwTimer > 1.8) {
      this.fwTimer = 0;
      this.spawnBgFirework();
    }

    ctx.save();
    ctx.translate(this.ox, this.oy);
    ctx.scale(this.scale, this.scale);

    this.drawFireworks(ctx);
    this.drawBoardIsland(ctx, board);
    this.drawPathAndArrows(ctx, board);
    this.drawSpaces(ctx, board);
    this.drawStarMarker(ctx, board);
    this.drawPlayers(ctx, board);
    this.drawEffects(ctx);

    ctx.restore();
  }

  drawFireworks(ctx) {
    for (const f of this.fireworks) {
      f.x += f.vx;
      f.y += f.vy;
      f.vy += 0.02;
      f.life -= 0.016;
      if (f.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life * 0.65);
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, Math.max(0.5, 3.8 * f.life), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.fireworks = this.fireworks.filter((f) => f.life > 0);
  }

  drawBoardIsland(ctx, board) {
    const t = board.theme;
    ctx.save();

    // Twinkling stars in sky
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 197) % 940) + 30;
      const sy = ((i * 313) % 940) + 30;
      const alpha = 0.16 + 0.22 * Math.sin(this.time * 2.5 + i);
      ctx.fillStyle = `rgba(255, 240, 175, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D Extruded Island Shadow/Thickness
    ctx.fillStyle = '#070214';
    ctx.beginPath();
    ctx.ellipse(500, 524, 456, 434, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main Island Disc
    const grad = ctx.createRadialGradient(500, 460, 50, 500, 500, 470);
    grad.addColorStop(0, t.centerInner);
    grad.addColorStop(0.68, t.centerMid);
    grad.addColorStop(1, t.centerOuter);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(500, 500, 452, 430, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neon rim border + inner decorative ring
    ctx.lineWidth = 10;
    ctx.strokeStyle = t.shore;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(500, 500, 422, 400, 0, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();

    // Rotating subtle disco sunbeams in center
    ctx.save();
    ctx.translate(500, 500);
    ctx.rotate(this.time * 0.15);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-28, -360);
      ctx.lineTo(28, -360);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating map landmarks inside inner ring
    const decorSpots = [[325, 335], [675, 335], [325, 665], [675, 665]];
    ctx.font = '44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    decorSpots.forEach(([dx, dy], idx) => {
      const floatY = Math.sin(this.time * 2.0 + idx * 1.4) * 7;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(dx, dy + 28, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(t.decor[idx % t.decor.length], dx, dy + floatY);
    });

    // Center Party Plaza medallion
    ctx.fillStyle = '#090314';
    ctx.beginPath();
    ctx.arc(500, 508, 148, 0, Math.PI * 2);
    ctx.fill();

    const plazaGrad = ctx.createRadialGradient(500, 480, 12, 500, 500, 145);
    plazaGrad.addColorStop(0, 'rgba(255, 214, 10, 0.36)');
    plazaGrad.addColorStop(1, 'rgba(18, 4, 42, 0.92)');
    ctx.fillStyle = plazaGrad;
    ctx.beginPath();
    ctx.arc(500, 500, 144, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ffd60a';
    ctx.stroke();

    // Inner dashed neon ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(500, 500, 130, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = t.accent || '#00f5d4';
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = -this.time * 18;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#00f5d4';
    ctx.font = '800 22px Fredoka, sans-serif';
    ctx.fillText('ORA CAPODANNO IO', 500, 452);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 27px Fredoka, sans-serif';
    ctx.fillText(board.name.toUpperCase(), 500, 492);

    ctx.fillStyle = '#ffd60a';
    ctx.font = '900 25px Nunito, sans-serif';
    ctx.fillText('⭐ = 20 🪙 🍾', 500, 536);

    ctx.restore();
  }

  drawPathAndArrows(ctx, board) {
    const spaces = board.spaces;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Collect all directed edges (main ring + shortcut branches!)
    const edges = [];
    for (let i = 0; i < spaces.length; i++) {
      const nexts = getNextSpaceIndices(board, i);
      nexts.forEach((ni) => {
        if (spaces[ni]) {
          const isShortcut = Boolean(spaces[i].isShortcut || spaces[ni].isShortcut);
          edges.push({ a: spaces[i], b: spaces[ni], isShortcut });
        }
      });
    }

    // Thick dark track base for every edge
    for (const e of edges) {
      ctx.beginPath();
      ctx.moveTo(e.a.x, e.a.y);
      ctx.lineTo(e.b.x, e.b.y);
      ctx.lineWidth = e.isShortcut ? 24 : 30;
      ctx.strokeStyle = board.theme.pathBase || '#0b031c';
      ctx.stroke();
    }

    // Glowing inner track ribbon (magenta neon for risky shortcut, board glow for main ring!)
    for (const e of edges) {
      ctx.beginPath();
      ctx.moveTo(e.a.x, e.a.y);
      ctx.lineTo(e.b.x, e.b.y);
      ctx.lineWidth = e.isShortcut ? 8 : 10;
      ctx.strokeStyle = e.isShortcut ? '#ff006e' : board.theme.pathGlow;
      ctx.setLineDash([14, 16]);
      ctx.lineDashOffset = -this.time * 26;
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Small directional chevrons on every edge so branching flow is crystal clear
    for (const e of edges) {
      const mx = (e.a.x + e.b.x) / 2;
      const my = (e.a.y + e.b.y) / 2;
      const ang = Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.fillStyle = e.isShortcut ? '#ffd60a' : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Draw pulsing "🧭 BIVIO" badge above junction spaces!
    for (const sp of spaces) {
      if (sp.branches && sp.branches.length > 1) {
        const bob = Math.sin(this.time * 5) * 4;
        ctx.save();
        ctx.font = '900 18px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090314';
        ctx.fillRect(sp.x - 42, sp.y - 62 + bob, 84, 24);
        ctx.strokeStyle = '#ffd60a';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sp.x - 42, sp.y - 62 + bob, 84, 24);
        ctx.fillStyle = '#ffd60a';
        ctx.fillText('🧭 BIVIO', sp.x, sp.y - 45 + bob);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  drawSpaces(ctx, board) {
    const activePlayer = this.state?.players?.[this.state.currentPlayerIndex];

    for (const space of board.spaces) {
      const style = SPACE_STYLE[space.type] || SPACE_STYLE.blue;
      const r = space.type === 'start' ? 32 : 26;
      const isActiveSpace = activePlayer && activePlayer.space === space.id;
      const hasMine = Boolean(this.state?.mines && this.state.mines[space.id]);

      // 3D Extruded Pedestal Bottom
      ctx.fillStyle = '#090314';
      ctx.beginPath();
      ctx.arc(space.x, space.y + 8, r + 2, 0, Math.PI * 2);
      ctx.fill();

      // Active pulse ring
      if (isActiveSpace) {
        ctx.strokeStyle = '#ffd60a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(space.x, space.y, r + 7 + Math.sin(this.time * 6) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Glossy top disc
      ctx.fillStyle = style.fill;
      ctx.beginPath();
      ctx.arc(space.x, space.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Gloss highlight crescent at top
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.ellipse(space.x, space.y - r * 0.36, r * 0.65, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp comic outline
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#090314';
      ctx.beginPath();
      ctx.arc(space.x, space.y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.strokeStyle = style.stroke;
      ctx.beginPath();
      ctx.arc(space.x, space.y, r - 3, 0, Math.PI * 2);
      ctx.stroke();

      // Space Icon / Text
      ctx.fillStyle = space.type === 'start' ? '#161036' : '#ffffff';
      ctx.font = style.icon.length > 2 ? '800 18px Nunito, sans-serif' : '800 20px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.icon, space.x, space.y + 1);

      // Draw pulsing Mine trap badge if someone placed a Mine on this space!
      if (hasMine) {
        const pulse = Math.sin(this.time * 8) * 2.5;
        ctx.save();
        ctx.font = '20px sans-serif';
        ctx.fillText('💣', space.x + r * 0.72, space.y - r * 0.72 + pulse);
        ctx.restore();
      }
    }
  }

  drawStarMarker(ctx, board) {
    if (!this.state || this.state.starSpace == null) return;
    const s = board.spaces[this.state.starSpace % board.spaces.length];
    const bob = Math.sin(this.time * 4.5) * 10;
    const pulse = 1 + Math.sin(this.time * 5.5) * 0.12;

    ctx.save();
    // Golden spotlight column
    const beam = ctx.createLinearGradient(s.x, s.y - 120, s.x, s.y);
    beam.addColorStop(0, 'rgba(255, 214, 10, 0)');
    beam.addColorStop(1, 'rgba(255, 214, 10, 0.38)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(s.x - 24, s.y - 120);
    ctx.lineTo(s.x + 24, s.y - 120);
    ctx.lineTo(s.x + 42, s.y);
    ctx.lineTo(s.x - 42, s.y);
    ctx.closePath();
    ctx.fill();

    // Pulsing golden halo
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 42 + Math.sin(this.time * 4.5) * 5, 0, Math.PI * 2);
    ctx.stroke();

    // Floating Star
    ctx.translate(s.x, s.y - 58 + bob);
    ctx.scale(pulse, pulse);
    ctx.font = '50px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⭐', 0, 0);
    ctx.restore();
  }

  drawPlayers(ctx, board) {
    if (!this.state || !this.state.players) return;

    const counts = new Map();
    const indices = new Map();
    for (const p of this.state.players) {
      const c = counts.get(p.space) || 0;
      indices.set(p.id, c);
      counts.set(p.space, c + 1);
    }

    const activePlayer = this.state.players[this.state.currentPlayerIndex];
    const sortedLeaders = [...this.state.players].sort((a, b) => b.stars - a.stars || b.coins - a.coins);
    const leaderId = sortedLeaders[0]?.stars > 0 ? sortedLeaders[0].id : null;

    // Draw non-active first, active player on top!
    const drawOrder = [...this.state.players].sort((a, b) => {
      if (activePlayer && a.id === activePlayer.id) return 1;
      if (activePlayer && b.id === activePlayer.id) return -1;
      return 0;
    });

    for (const p of drawOrder) {
      const targetSpace = board.spaces[p.space % board.spaces.length];
      const cur = this.visualPos.get(p.id) || { x: targetSpace.x, y: targetSpace.y };

      const distToTarget = Math.hypot(targetSpace.x - cur.x, targetSpace.y - cur.y);
      cur.x += (targetSpace.x - cur.x) * 0.25;
      cur.y += (targetSpace.y - cur.y) * 0.25;
      this.visualPos.set(p.id, cur);

      const groupSize = counts.get(p.space) || 1;
      const idx = indices.get(p.id) || 0;
      let ox = 0, oy = 0;
      if (groupSize > 1) {
        const angle = (idx / groupSize) * Math.PI * 2 - Math.PI / 2;
        const spread = groupSize > 6 ? 34 : groupSize > 4 ? 28 : 22;
        ox = Math.cos(angle) * spread;
        oy = Math.sin(angle) * spread;
      }

      const isActive = activePlayer && activePlayer.id === p.id;
      const moveHop = distToTarget > 4 ? Math.min(22, distToTarget * 0.35) : 0;
      const bounce = isActive ? Math.abs(Math.sin(this.time * 6)) * 10 : 0;

      const px = cur.x + ox;
      const py = cur.y + oy - bounce - moveHop;
      const pawnR = isActive ? 25 : groupSize > 6 ? 17 : 22;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(cur.x + ox, cur.y + oy + pawnR - 1, pawnR * 0.85, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Active player golden ring
      if (isActive) {
        ctx.strokeStyle = '#ffd60a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(px, py, pawnR + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Pawn body
      ctx.fillStyle = p.color || '#ffd60a';
      ctx.beginPath();
      ctx.arc(px, py, pawnR, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 3.5;
      ctx.strokeStyle = p.shield ? '#00f5d4' : '#090314';
      ctx.stroke();

      // Avatar emoji
      ctx.font = pawnR < 20 ? '21px sans-serif' : '27px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.avatar, px, py + 1);

      // Crown on 1st place leader
      if (p.id === leaderId) {
        ctx.font = '20px sans-serif';
        ctx.fillText('👑', px, py - pawnR - 10);
      }

      if (p.shield) {
        ctx.font = '18px sans-serif';
        ctx.fillText('🛡️', px + pawnR - 2, py - pawnR + 4);
      }

      // Name pill below active player (or when <= 4 players on board)
      if (isActive || this.state.players.length <= 4) {
        const label = p.name.slice(0, 9);
        ctx.font = '900 15px Nunito, sans-serif';
        const tw = ctx.measureText(label).width + 14;
        const ly = cur.y + oy + pawnR + 12;
        ctx.fillStyle = isActive ? '#ffd60a' : 'rgba(9, 3, 20, 0.82)';
        ctx.beginPath();
        ctx.roundRect(cur.x + ox - tw / 2, ly - 10, tw, 20, 8);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#090314';
        ctx.stroke();
        ctx.fillStyle = isActive ? '#090314' : '#ffffff';
        ctx.fillText(label, cur.x + ox, ly + 1);
      }
    }
  }

  drawEffects(ctx) {
    for (const pt of this.particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= 0.03;
      if (pt.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.5, pt.r), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const pp of this.popups) {
      pp.y -= 1.25;
      pp.life -= 0.022;
      if (pp.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pp.life * 1.4));
      ctx.font = '800 30px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#090314';
      ctx.strokeText(pp.text, pp.x, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }
    this.popups = this.popups.filter((pp) => pp.life > 0);
  }
}
