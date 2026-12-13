// Dawnwater simulation. Phases:
//   aim    -> hold to charge the cast, release to throw
//   cast   -> bobber arcs out and splashes down
//   wait   -> lure drifts; a curious fish nibbles, then bites
//   bite   -> strike window: press now or lose the fish
//   fight  -> hold to reel, ease off when tension runs into the red
//   caught / lost -> brief result card, then back to aim
// Fish cruise their depth band the whole time; the hooked fish is pulled
// toward the dock as fight progress grows.

import { SPECIES, TUNING, VIEW } from './config.js';
import { makeRng, range } from './random.js';

const ZONE_X = [[290, 520], [470, 740], [680, 920]];
const ZONE_Y = [[286, 360], [340, 460], [420, 556]];

function spawnFish(rng, id) {
  // Weight the table toward common fish; deep zones keep the prizes.
  const roll = rng();
  const species = roll < 0.34 ? SPECIES[0]
    : roll < 0.58 ? SPECIES[1]
    : roll < 0.76 ? SPECIES[2]
    : roll < 0.89 ? SPECIES[3]
    : roll < 0.97 ? SPECIES[4]
    : SPECIES[5];
  const [x0, x1] = ZONE_X[species.zone];
  const [y0, y1] = ZONE_Y[species.zone];
  return {
    id,
    species,
    x: range(rng, x0, x1),
    y: range(rng, y0, y1),
    dir: rng() < 0.5 ? -1 : 1,
    phase: range(rng, 0, Math.PI * 2),
    wobble: range(rng, 0.7, 1.4),
    state: 'cruise', // cruise | curious | hooked | fleeing
    fleeFor: 0,
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const fish = [];
  for (let i = 0; i < TUNING.fishCount; i++) fish.push(spawnFish(rng, i));
  return {
    rng,
    seed,
    elapsed: 0,
    phase: 'aim',
    phaseTime: 0,
    power: 0,
    powerDir: 1,
    charging: false,
    castX: 0,
    bobber: { x: VIEW.dockX + 46, y: VIEW.waterY - 96, vx: 0, vy: 0 },
    lureDepth: 0,
    nibbleAt: 0,
    nibbles: 0,
    target: null,
    tension: 0,
    strain: 0,
    slack: 0,
    progress: 0,
    surge: 0,
    surgeAt: 0,
    result: null,
    message: 'Hold to charge your cast — farther reaches deeper fish.',
    messageUntil: 6,
    ripples: [],
    splashes: [],
    fish,
    nextFishId: TUNING.fishCount,
  };
}

function say(world, text, seconds = 2.6) {
  world.message = text;
  world.messageUntil = world.elapsed + seconds;
}

function addRipple(world, x, y, big = false) {
  world.ripples.push({ x, y, r: big ? 8 : 4, alpha: big ? 0.75 : 0.45, big });
}

function splash(world, x, y, count = 14) {
  for (let i = 0; i < count; i++) {
    world.splashes.push({
      x, y,
      vx: range(world.rng, -70, 70),
      vy: range(world.rng, -170, -60),
      life: range(world.rng, 0.3, 0.65),
    });
  }
  addRipple(world, x, VIEW.waterY + 4, true);
}

function zoneOf(x) {
  if (x < 520) return 0;
  if (x < 740) return 1;
  return 2;
}

function pickTarget(world) {
  const zone = zoneOf(world.castX);
  const near = world.fish.filter(
    (f) => f.state === 'cruise' && Math.abs(f.species.zone - zone) <= 1,
  );
  const pool = near.length ? near : world.fish.filter((f) => f.state === 'cruise');
  if (!pool.length) return null;
  // Prefer fish already close to the bobber, with a little luck mixed in.
  pool.sort((a, b) => Math.abs(a.x - world.castX) - Math.abs(b.x - world.castX));
  const choice = pool[Math.floor(Math.pow(world.rng(), 1.6) * Math.min(5, pool.length))];
  return choice;
}

function toAim(world) {
  world.phase = 'aim';
  world.phaseTime = 0;
  world.power = 0;
  world.powerDir = 1;
  world.charging = false;
  world.target = null;
  world.tension = 0;
  world.progress = 0;
  world.bobber = { x: VIEW.dockX + 46, y: VIEW.waterY - 96, vx: 0, vy: 0 };
}

function finishCatch(world, events) {
  const fish = world.target;
  const weight = (fish.species.size * range(world.rng, 0.8, 1.45)) / 10;
  const points = Math.round(fish.species.points * (0.85 + weight / 6));
  world.result = { kind: 'caught', species: fish.species, weight, points };
  world.phase = 'caught';
  world.phaseTime = 0;
  splash(world, fish.x, VIEW.waterY + 2, 22);
  say(world, `${fish.species.name} landed! +${points}`, 3);
  events.push({ type: 'caught', species: fish.species, points, weight });
  // Replace the caught fish so the lake stays stocked.
  const idx = world.fish.indexOf(fish);
  world.fish[idx] = spawnFish(world.rng, world.nextFishId++);
}

function finishLost(world, events, reason) {
  const fish = world.target;
  if (fish) {
    fish.state = 'fleeing';
    fish.fleeFor = 2.2;
    fish.dir = fish.x < VIEW.w / 2 ? -1 : 1;
  }
  world.result = { kind: 'lost', species: fish ? fish.species : null, reason };
  world.phase = 'lost';
  world.phaseTime = 0;
  say(world, reason === 'snap'
    ? 'The line snapped! Ease off when tension hits the red.'
    : reason === 'slack'
      ? 'It shook free — keep some tension on the line.'
      : 'Too slow — strike the moment it bites!', 3);
  events.push({ type: 'lost', reason });
}

// input: { held, pressed } — pressed is the edge (strike / confirm).
export function stepWorld(world, input, dt) {
  const events = [];
  world.elapsed += dt;
  world.phaseTime += dt;

  // Ambient fish always swim.
  for (const f of world.fish) {
    f.phase += dt * f.wobble * 3;
    if (f.state === 'hooked') continue;
    const speed = f.species.speed * (f.state === 'fleeing' ? 3.2 : 1);
    f.x += f.dir * speed * dt;
    f.y += Math.sin(f.phase) * 9 * dt;
    const [x0, x1] = ZONE_X[f.species.zone];
    const [y0, y1] = ZONE_Y[f.species.zone];
    if (f.state !== 'fleeing') {
      if (f.x < x0 - 30) f.dir = 1;
      if (f.x > x1 + 30) f.dir = -1;
      f.y = Math.max(y0 - 14, Math.min(y1 + 14, f.y));
    } else {
      f.fleeFor -= dt;
      if (f.fleeFor <= 0) {
        f.state = 'cruise';
        f.x = Math.max(280, Math.min(930, f.x));
      }
      if (f.x < 250) f.dir = 1;
      if (f.x > 940) f.dir = -1;
    }
    if (f.state === 'curious' && world.phase === 'wait') {
      const tx = world.bobber.x;
      const ty = VIEW.waterY + 18 + world.lureDepth;
      f.x += Math.sign(tx - f.x) * Math.min(Math.abs(tx - f.x), 55 * dt);
      f.y += Math.sign(ty - f.y) * Math.min(Math.abs(ty - f.y), 40 * dt);
      f.dir = tx >= f.x ? 1 : -1;
    }
  }

  // Ripples and splash particles.
  for (const r of world.ripples) { r.r += dt * (r.big ? 46 : 30); r.alpha -= dt * 0.55; }
  world.ripples = world.ripples.filter((r) => r.alpha > 0.02);
  for (const p of world.splashes) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
  }
  world.splashes = world.splashes.filter((p) => p.life > 0 && p.y < VIEW.waterY + 26);

  switch (world.phase) {
    case 'aim': {
      if (input.held) {
        world.charging = true;
        world.power += world.powerDir * TUNING.powerSpeed * dt;
        if (world.power >= 1) { world.power = 1; world.powerDir = -1; }
        if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
      } else if (world.charging) {
        world.charging = false;
        world.castX = TUNING.castMinX + world.power * (TUNING.castMaxX - TUNING.castMinX);
        const from = { x: VIEW.dockX + 52, y: VIEW.waterY - 118 };
        const flight = 0.55 + world.power * 0.45;
        world.bobber = {
          x: from.x, y: from.y,
          vx: (world.castX - from.x) / flight,
          vy: (VIEW.waterY + 4 - from.y) / flight - 0.5 * 620 * flight,
        };
        world.phase = 'cast';
        world.phaseTime = 0;
        events.push({ type: 'cast', power: world.power });
      }
      break;
    }
    case 'cast': {
      const b = world.bobber;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 620 * dt;
      if (b.y >= VIEW.waterY + 4 && b.vy > 0) {
        b.y = VIEW.waterY + 4;
        b.x = world.castX;
        splash(world, b.x, b.y, 16);
        world.phase = 'wait';
        world.phaseTime = 0;
        world.lureDepth = 0;
        world.nibbles = 0;
        world.nibbleAt = range(world.rng, TUNING.nibbleMin, TUNING.nibbleMax);
        world.target = pickTarget(world);
        if (world.target) world.target.state = 'curious';
        say(world, 'Wait for the bite…', 2);
        events.push({ type: 'splash' });
      }
      break;
    }
    case 'wait': {
      world.lureDepth = Math.min(TUNING.bobberSink, world.lureDepth + dt * 9);
      if (world.phaseTime > 0.4 && world.rng() < dt * 0.7) {
        addRipple(world, world.bobber.x + range(world.rng, -8, 8), VIEW.waterY + 5);
      }
      if (input.pressed) {
        // Struck at nothing: reel in empty and try again.
        if (world.target) { world.target.state = 'fleeing'; world.target.fleeFor = 1.4; }
        say(world, 'Struck too early — nothing there.', 2);
        events.push({ type: 'early' });
        toAim(world);
        break;
      }
      if (world.phaseTime >= world.nibbleAt) {
        world.nibbles += 1;
        if (world.nibbles >= 2 || world.rng() < 0.45) {
          world.phase = 'bite';
          world.phaseTime = 0;
          splash(world, world.bobber.x, VIEW.waterY + 2, 10);
          say(world, 'BITE! Strike now!', TUNING.biteWindow + 0.4);
          events.push({ type: 'bite' });
        } else {
          addRipple(world, world.bobber.x, VIEW.waterY + 5, true);
          world.nibbleAt = world.phaseTime + range(world.rng, 0.9, 2.2);
          events.push({ type: 'nibble' });
        }
      }
      break;
    }
    case 'bite': {
      if (input.pressed) {
        const fish = world.target;
        if (fish) {
          fish.state = 'hooked';
          world.phase = 'fight';
          world.phaseTime = 0;
          world.tension = 0.35;
          world.progress = 0;
          world.strain = 0;
          world.slack = 0;
          world.surge = 0;
          world.surgeAt = range(world.rng, 0.8, 1.6);
          say(world, `Hooked a ${fish.species.name}! Hold to reel, ease off in the red.`, 3);
          events.push({ type: 'hooked', species: fish.species });
        } else {
          toAim(world);
        }
      } else if (world.phaseTime > TUNING.biteWindow) {
        finishLost(world, events, 'slow');
      }
      break;
    }
    case 'fight': {
      const fish = world.target;
      if (!fish) { toAim(world); break; }
      // The fish surges in bursts; surging while you reel spikes tension.
      world.surgeAt -= dt;
      if (world.surgeAt <= 0) {
        world.surge = range(world.rng, 0.5, 1.1) * fish.species.fight;
        world.surgeAt = range(world.rng, 1.1, 2.4) / Math.max(0.5, fish.species.fight);
        splash(world, fish.x, VIEW.waterY + 3, 6);
      }
      world.surge = Math.max(0, world.surge - dt * 1.5);
      if (input.held) {
        world.tension += (TUNING.tensionRise + world.surge * 0.55) * dt;
        if (world.tension <= TUNING.tensionSafeHi) {
          world.progress += TUNING.reelRate * dt * (1.15 - fish.species.fight * 0.22);
        }
        if (world.rng() < dt * 6) events.push({ type: 'reel' });
      } else {
        world.tension -= TUNING.tensionFall * dt;
        world.progress -= dt * 0.012 * fish.species.fight;
      }
      world.tension = Math.max(0, Math.min(1, world.tension));
      world.progress = Math.max(0, world.progress);
      if (world.tension > TUNING.tensionSafeHi) {
        world.strain += dt;
        if (world.strain > TUNING.snapAfter) { finishLost(world, events, 'snap'); break; }
      } else {
        world.strain = Math.max(0, world.strain - dt * 2);
      }
      if (world.tension < 0.08) {
        world.slack += dt;
        if (world.slack > TUNING.slackEscape) { finishLost(world, events, 'slack'); break; }
      } else {
        world.slack = 0;
      }
      // Drag the fish from the cast point toward the dock as progress grows.
      const startX = world.castX;
      const endX = VIEW.dockX + 92;
      fish.x = startX + (endX - startX) * Math.min(1, world.progress);
      fish.y += ((VIEW.waterY + 34) - fish.y) * dt * 1.4;
      fish.dir = -1;
      world.bobber.x = fish.x;
      world.bobber.y = VIEW.waterY + 4;
      if (world.progress >= 1) finishCatch(world, events);
      break;
    }
    case 'caught':
    case 'lost': {
      if (world.phaseTime > 2.4 || input.pressed) toAim(world);
      break;
    }
    default:
      break;
  }
  return events;
}
