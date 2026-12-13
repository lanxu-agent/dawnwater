// Deterministic screenshot scenes (?shot=start|play|end&seed=N): stage real
// gameplay moments — the title over the dusk lake, a mid-fight sturgeon,
// and a landed Ember Koi — so screenshots always show the actual game.

import { SPECIES } from './config.js';
import { createWorld, stepWorld } from './world.js';

export function stageShot(name, seed) {
  const world = createWorld(seed);
  const state = {
    screen: 'play',
    score: 1240,
    best: 2100,
    timeLeft: 47,
    caughtCount: 4,
    collection: new Set(['minnow', 'perch', 'trout', 'bass']),
    paused: false,
  };
  // Let the lake settle so fish, ripples and light look lived-in.
  for (let i = 0; i < 90; i++) stepWorld(world, { held: false, pressed: false }, 1 / 30);

  if (name === 'start') {
    state.screen = 'title';
    state.score = 0;
    state.timeLeft = 90;
    state.caughtCount = 0;
    state.collection = new Set();
    return { world, state };
  }

  if (name === 'end') {
    const koi = SPECIES.find((s) => s.id === 'koi');
    world.phase = 'caught';
    world.result = { kind: 'caught', species: koi, weight: 4.6, points: 620 };
    world.message = 'Ember Koi landed! +620';
    world.messageUntil = world.elapsed + 99;
    state.collection.add('koi');
    state.caughtCount = 5;
    state.score = 1860;
    state.timeLeft = 23;
    return { world, state };
  }

  // play: mid-fight with the Old Sturgeon, tension near the red.
  const sturgeon = world.fish.find((f) => f.species.id === 'sturgeon')
    || { ...world.fish[0], species: SPECIES[5] };
  if (!world.fish.includes(sturgeon)) world.fish.push(sturgeon);
  sturgeon.state = 'hooked';
  sturgeon.x = 560;
  sturgeon.y = 318;
  sturgeon.dir = -1;
  world.target = sturgeon;
  world.phase = 'fight';
  world.castX = 860;
  world.progress = 0.52;
  world.tension = 0.74;
  world.bobber = { x: sturgeon.x, y: 256, vx: 0, vy: 0 };
  world.message = 'Old Sturgeon — ease off before the line snaps!';
  world.messageUntil = world.elapsed + 99;
  world.ripples.push(
    { x: sturgeon.x, y: 258, r: 34, alpha: 0.6, big: true },
    { x: sturgeon.x - 40, y: 260, r: 18, alpha: 0.45, big: false },
  );
  return { world, state };
}
