// Canvas rendering for Dawnwater: a dusk lake, layered hills, a wooden
// dock, an angler with a bending rod, cruising fish under translucent
// water, and the HUD (timer, score, tension, collection).

import { SPECIES, TUNING, VIEW } from './config.js';

const { w: W, h: H, waterY, dockX } = VIEW;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, '#2c3e63');
  sky.addColorStop(0.45, '#7a5a7e');
  sky.addColorStop(0.78, '#e08a5a');
  sky.addColorStop(1, '#f6c177');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, waterY);
  // Sun low over the water.
  const sunX = 720;
  const sunY = waterY - 34;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,214,150,0.85)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffd98f';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
  ctx.fill();
  // Early stars up top.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % W;
    const y = (i * 67) % 110;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.globalAlpha = tw * (1 - y / 130);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Hills, two layers.
  ctx.fillStyle = '#4a4368';
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, waterY - 66 - 34 * Math.sin(x * 0.006 + 1.2) - 14 * Math.sin(x * 0.017));
  }
  ctx.lineTo(W, waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33304f';
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, waterY - 30 - 22 * Math.sin(x * 0.008 + 4) - 9 * Math.sin(x * 0.021 + 2));
  }
  ctx.lineTo(W, waterY);
  ctx.closePath();
  ctx.fill();
  // Pine silhouettes on the near shore.
  ctx.fillStyle = '#23223c';
  for (let i = 0; i < 16; i++) {
    const x = 330 + i * 42 + ((i * 29) % 17);
    const base = waterY - 6 - 10 * Math.sin(x * 0.008 + 4);
    const hgt = 30 + ((i * 37) % 26);
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x - 9, base);
    ctx.lineTo(x + 9, base);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, t) {
  const water = ctx.createLinearGradient(0, waterY, 0, H);
  water.addColorStop(0, '#7d6a8a');
  water.addColorStop(0.12, '#3f5a7a');
  water.addColorStop(0.55, '#24425f');
  water.addColorStop(1, '#12283f');
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, W, H - waterY);
  // Sun glitter path.
  for (let i = 0; i < 42; i++) {
    const y = waterY + 8 + i * 7.5;
    const spread = 14 + i * 2.6;
    const x = 720 + Math.sin(t * 1.7 + i * 2.3) * spread * 0.55;
    ctx.fillStyle = `rgba(255,205,140,${Math.max(0, 0.34 - i * 0.008)})`;
    ctx.fillRect(x - spread / 2, y, spread, 2.4);
  }
  // Gentle surface lines.
  ctx.strokeStyle = 'rgba(200,220,240,0.16)';
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const y = waterY + 12 + row * 26 + Math.sin(x * 0.02 + t * 1.3 + row * 1.7) * 2.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Depth band hints while aiming.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fillRect(520, waterY, 220, H - waterY);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(740, waterY, W - 740, H - waterY);
}

function drawFishShape(ctx, fish, t, alpha = 1) {
  const s = fish.species;
  const len = s.size * 1.85;
  const wig = Math.sin(fish.phase * 2.2) * 0.16;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(fish.dir, 1);
  ctx.globalAlpha = alpha;
  // Tail.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -s.size * 0.42 + wig * s.size);
  ctx.lineTo(-len * 0.72, s.size * 0.42 + wig * s.size);
  ctx.closePath();
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -s.size / 2, 0, s.size / 2);
  grad.addColorStop(0, s.body);
  grad.addColorStop(1, s.fin);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, s.size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin + eye + gill.
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -s.size * 0.4);
  ctx.lineTo(len * 0.08, -s.size * 0.78);
  ctx.lineTo(len * 0.22, -s.size * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,26,38,0.9)';
  ctx.beginPath();
  ctx.arc(len * 0.32, -s.size * 0.1, Math.max(1.8, s.size * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,38,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(len * 0.2, 0, s.size * 0.34, -1.1, 1.1);
  ctx.stroke();
  // Ember Koi spots / sturgeon scutes.
  if (s.id === 'koi') {
    ctx.fillStyle = s.fin;
    for (const [fx, fy, fr] of [[-0.2, -0.1, 0.2], [0.05, 0.14, 0.16], [0.28, -0.18, 0.13]]) {
      ctx.beginPath();
      ctx.arc(len * fx, s.size * fy, s.size * fr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (s.id === 'sturgeon') {
    ctx.fillStyle = 'rgba(230,238,246,0.55)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + i * len * 0.16, -s.size * 0.22, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDockAndAngler(ctx, world, t) {
  // Dock planks.
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(0, waterY + 26, dockX + 92, 14);
  ctx.fillStyle = '#6d4f39';
  for (let x = 6; x < dockX + 88; x += 26) ctx.fillRect(x, waterY + 26, 22, 14);
  ctx.fillStyle = '#453122';
  ctx.fillRect(28, waterY + 40, 12, 66);
  ctx.fillRect(dockX + 62, waterY + 40, 12, 66);
  // Bucket + lantern.
  ctx.fillStyle = '#7a8894';
  ctx.beginPath();
  ctx.moveTo(52, waterY + 4);
  ctx.lineTo(82, waterY + 4);
  ctx.lineTo(78, waterY + 26);
  ctx.lineTo(56, waterY + 26);
  ctx.closePath();
  ctx.fill();
  const flicker = 0.85 + 0.15 * Math.sin(t * 9);
  const lamp = ctx.createRadialGradient(108, waterY - 6, 2, 108, waterY - 6, 52 * flicker);
  lamp.addColorStop(0, 'rgba(255,196,96,0.75)');
  lamp.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(50, waterY - 64, 116, 116);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(100, waterY - 20, 16, 24);
  ctx.fillStyle = '#ffc460';
  ctx.fillRect(103, waterY - 16, 10, 15);

  // Angler: seated silhouette with a hat.
  const ax = dockX + 34;
  const ay = waterY + 26;
  ctx.strokeStyle = '#20263a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 11;
  ctx.beginPath(); // legs dangling
  ctx.moveTo(ax, ay - 26);
  ctx.lineTo(ax + 26, ay - 18);
  ctx.lineTo(ax + 28, ay + 16);
  ctx.stroke();
  ctx.lineWidth = 15;
  ctx.beginPath(); // torso
  ctx.moveTo(ax - 4, ay - 24);
  ctx.lineTo(ax - 8, ay - 66);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(ax - 8, ay - 80, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b5542c'; // hat
  ctx.beginPath();
  ctx.ellipse(ax - 8, ay - 88, 19, 5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ax - 19, ay - 100, 22, 13);
  // Arm to the rod grip; rod bends with tension / charging.
  const grip = { x: ax + 18, y: ay - 58 };
  ctx.strokeStyle = '#20263a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(ax - 8, ay - 62);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  const bend = world.phase === 'fight' ? world.tension * 46
    : world.charging ? world.power * 22
    : world.phase === 'bite' ? 30
    : 6;
  const tip = {
    x: grip.x + 118 - bend * 0.55,
    y: grip.y - 96 + bend,
  };
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 14);
  ctx.quadraticCurveTo(grip.x + 62, grip.y - 78, tip.x, tip.y);
  ctx.stroke();
  return tip;
}

function drawLine(ctx, world, tip, t) {
  const b = world.bobber;
  if (world.phase === 'aim' && !world.charging) {
    // Idle line hangs from the tip.
    ctx.strokeStyle = 'rgba(240,244,255,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 8, tip.y + 52, tip.x + 2, tip.y + 92 + Math.sin(t * 2) * 3);
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = world.phase === 'fight' && world.tension > TUNING.tensionSafeHi
    ? 'rgba(255,120,110,0.95)' : 'rgba(240,244,255,0.8)';
  ctx.lineWidth = world.phase === 'fight' ? 1.8 : 1.3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = world.phase === 'fight' ? 6 : 42;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y);
  ctx.stroke();
  // Bobber.
  if (world.phase !== 'fight') {
    const bobY = b.y + (world.phase === 'wait' ? Math.sin(t * 3.2) * 2 : 0)
      + (world.phase === 'bite' ? 5 : 0);
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f6f1e7';
    ctx.beginPath();
    ctx.arc(b.x, bobY, 6, 0, Math.PI);
    ctx.fill();
    if (world.phase === 'wait' || world.phase === 'bite') {
      // Lure below the surface.
      ctx.strokeStyle = 'rgba(240,244,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(b.x, bobY + 4);
      ctx.lineTo(b.x + Math.sin(t * 2.4) * 4, bobY + 16 + world.lureDepth);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(t * 2.4) * 4, bobY + 18 + world.lureDepth, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHud(ctx, world, state, t) {
  ctx.textBaseline = 'alphabetic';
  // Top-left: score + best.
  ctx.fillStyle = 'rgba(16,22,38,0.55)';
  rr(ctx, 16, 14, 196, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#f6c177';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCORE', 30, 36);
  ctx.fillStyle = '#fff';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(String(state.score), 30, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`best ${state.best}`, 128, 64);
  // Top-center: session clock.
  const remain = Math.max(0, state.timeLeft);
  ctx.fillStyle = 'rgba(16,22,38,0.55)';
  rr(ctx, W / 2 - 74, 14, 148, 58, 10);
  ctx.fill();
  ctx.fillStyle = remain < 12 ? '#ff8a7a' : '#fff';
  ctx.font = '800 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(remain / 60)}:${String(Math.floor(remain % 60)).padStart(2, '0')}`, W / 2, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('UNTIL DARK', W / 2, 66);
  ctx.textAlign = 'left';
  // Top-right: collection.
  ctx.fillStyle = 'rgba(16,22,38,0.55)';
  rr(ctx, W - 232, 14, 216, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#f6c177';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(`CREEL ${state.caughtCount} FISH`, W - 216, 36);
  SPECIES.forEach((s, i) => {
    const x = W - 206 + i * 34;
    const got = state.collection.has(s.id);
    ctx.globalAlpha = got ? 1 : 0.28;
    drawFishShape(ctx, { species: { ...s, size: 11 }, x, y: 56, dir: 1, phase: t * 2 + i }, t, 1);
    ctx.globalAlpha = 1;
  });
  // Message banner.
  if (world.elapsed < world.messageUntil && world.message) {
    ctx.font = '700 19px system-ui, sans-serif';
    const width = ctx.measureText(world.message).width + 36;
    ctx.fillStyle = world.phase === 'bite' ? 'rgba(180,52,32,0.85)' : 'rgba(16,22,38,0.62)';
    rr(ctx, W / 2 - width / 2, 88, width, 38, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, W / 2, 113);
    ctx.textAlign = 'left';
  }
  // Power bar while aiming.
  if (world.phase === 'aim') {
    const bx = W / 2 - 170;
    const by = H - 52;
    ctx.fillStyle = 'rgba(16,22,38,0.6)';
    rr(ctx, bx - 14, by - 30, 368, 62, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.charging ? 'RELEASE TO CAST' : 'HOLD SPACE / PRESS TO CHARGE', W / 2, by - 10);
    ctx.textAlign = 'left';
    const grad = ctx.createLinearGradient(bx, 0, bx + 340, 0);
    grad.addColorStop(0, '#7fb069');
    grad.addColorStop(0.62, '#f6c177');
    grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, bx, by, 340, 16, 8);
    ctx.fill();
    ctx.fillStyle = grad;
    if (world.power > 0.01) {
      rr(ctx, bx, by, 340 * world.power, 16, 8);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('dock', bx, by + 30);
    ctx.fillText('deep water', bx + 272, by + 30);
  }
  // Tension + progress while fighting.
  if (world.phase === 'fight' && world.target) {
    const bx = W / 2 - 190;
    const by = H - 58;
    ctx.fillStyle = 'rgba(16,22,38,0.62)';
    rr(ctx, bx - 16, by - 34, 412, 76, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${world.target.species.name} — hold to reel, release in the red`, W / 2, by - 12);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, bx, by, 380, 15, 7);
    ctx.fill();
    const danger = world.tension > TUNING.tensionSafeHi;
    ctx.fillStyle = danger ? (Math.sin(t * 18) > 0 ? '#ff5347' : '#ffb3ab') : '#ffd166';
    if (world.tension > 0.01) {
      rr(ctx, bx, by, 380 * world.tension, 15, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#ff5347';
    ctx.fillRect(bx + 380 * TUNING.tensionSafeHi, by - 3, 3, 21);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, bx, by + 22, 380, 9, 5);
    ctx.fill();
    ctx.fillStyle = '#7fb069';
    if (world.progress > 0.01) {
      rr(ctx, bx, by + 22, 380 * Math.min(1, world.progress), 9, 5);
      ctx.fill();
    }
  }
  // Result card.
  if ((world.phase === 'caught' || world.phase === 'lost') && world.result) {
    const r = world.result;
    ctx.fillStyle = 'rgba(12,18,32,0.78)';
    rr(ctx, W / 2 - 210, 150, 420, 168, 18);
    ctx.fill();
    ctx.strokeStyle = r.kind === 'caught' ? 'rgba(246,193,119,0.8)' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    rr(ctx, W / 2 - 210, 150, 420, 168, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    if (r.kind === 'caught') {
      ctx.fillStyle = '#f6c177';
      ctx.font = '800 30px Georgia, serif';
      ctx.fillText(r.species.name, W / 2, 196);
      drawFishShape(ctx, { species: r.species, x: W / 2, y: 238, dir: 1, phase: t * 3 }, t, 1);
      ctx.fillStyle = '#fff';
      ctx.font = '700 19px system-ui, sans-serif';
      ctx.fillText(`${r.weight.toFixed(1)} lb · +${r.points} points`, W / 2, 292);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(`${r.species.rarity} — ${state.collection.size} of ${SPECIES.length} species in the creel`, W / 2, 312);
    } else {
      ctx.fillStyle = '#e8ecf6';
      ctx.font = '800 27px Georgia, serif';
      ctx.fillText(r.reason === 'snap' ? 'Line snapped' : r.reason === 'slack' ? 'It shook free' : 'Missed the bite', W / 2, 210);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(r.species ? `The ${r.species.name} slips back into the dusk.` : 'The lake keeps its secret.', W / 2, 248);
      ctx.fillText('Press to cast again', W / 2, 290);
    }
    ctx.textAlign = 'left';
  }
}

function drawVeil(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(10,14,28,0.58)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f6c177';
  ctx.font = '800 58px Georgia, serif';
  ctx.fillText(title, W / 2, 196);
  ctx.fillStyle = '#eef1ff';
  ctx.font = '600 18px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 244 + i * 30));
  ctx.fillStyle = '#ffd98f';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(footer, W / 2, 244 + lines.length * 30 + 34);
  ctx.textAlign = 'left';
}

export function render(ctx, world, state) {
  const t = world.elapsed;
  drawSky(ctx, t);
  drawWater(ctx, t);
  // Fish under the surface, dimmer with depth.
  for (const f of world.fish) {
    const depth = Math.max(0, Math.min(1, (f.y - waterY) / 300));
    drawFishShape(ctx, f, t, 0.92 - depth * 0.38);
  }
  // Ripples.
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(230,242,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tip = drawDockAndAngler(ctx, world, t);
  drawLine(ctx, world, tip, t);
  // Splash droplets.
  ctx.fillStyle = 'rgba(235,246,255,0.9)';
  for (const p of world.splashes) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Reeds in the shallows.
  ctx.strokeStyle = 'rgba(38,64,52,0.9)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = 262 + i * 13;
    const sway = Math.sin(t * 1.4 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(x, waterY + 44);
    ctx.quadraticCurveTo(x + sway, waterY + 8, x + sway * 1.8, waterY - 22 - (i % 3) * 9);
    ctx.stroke();
  }
  if (state.screen === 'play') drawHud(ctx, world, state, t);
  if (state.screen === 'title') {
    drawVeil(ctx, 'Dawnwater', [
      'Ninety seconds of dusk on a quiet lake.',
      'Hold to charge your cast — far casts reach deep, rare fish.',
      'Strike the instant it bites, then reel without snapping the line.',
      'Fill the creel: six species, one Old Sturgeon.',
    ], 'Press SPACE or tap to start');
  }
  if (state.screen === 'end') {
    drawVeil(ctx, 'Dark falls', [
      `Score ${state.score} · best ${state.best}`,
      `${state.caughtCount} fish landed · ${state.collection.size} of ${SPECIES.length} species`,
      state.collection.size === SPECIES.length
        ? 'A complete creel — the lake salutes you.'
        : 'The Old Sturgeon still cruises the deep water…',
    ], 'Press SPACE or tap to fish again');
  }
  if (state.paused) {
    drawVeil(ctx, 'Paused', ['The lake waits.'], 'Press P to resume');
  }
}
