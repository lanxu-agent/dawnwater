// Dawnwater entry: screens, the 90-second dusk clock, score/creel state,
// sound wiring, and deterministic screenshot staging.

import { SESSION_SECONDS } from './config.js';
import { createInput, consumeEdges } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, stepWorld } from './world.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');

let world;
let state;

function freshState() {
  return {
    screen: 'title',
    score: 0,
    best: Number(localStorage.getItem('dawnwater-best') || 0),
    timeLeft: SESSION_SECONDS,
    caughtCount: 0,
    collection: new Set(),
    paused: false,
  };
}

function startSession() {
  world = createWorld(seed + Math.floor(Math.random() * 100000));
  const best = state ? state.best : freshState().best;
  state = freshState();
  state.best = best;
  state.screen = 'play';
}

if (shot) {
  ({ world, state } = stageShot(shot, seed));
  render(ctx, world, state);
  window.__shotReady = true;
} else {
  world = createWorld(seed);
  state = freshState();
  const input = createInput(canvas);
  let last = performance.now();

  function handleEvents(events) {
    for (const e of events) {
      if (e.type === 'cast') sfx.cast();
      else if (e.type === 'splash') sfx.splash();
      else if (e.type === 'nibble') sfx.nibble();
      else if (e.type === 'bite') sfx.bite();
      else if (e.type === 'hooked') sfx.splash();
      else if (e.type === 'reel') sfx.reel();
      else if (e.type === 'early') sfx.escape();
      else if (e.type === 'lost') {
        if (e.reason === 'snap') sfx.snap(); else sfx.escape();
      } else if (e.type === 'caught') {
        sfx.caught(e.species.rarity === 'rare' || e.species.rarity === 'legendary');
        state.score += e.points;
        state.caughtCount += 1;
        const isNew = !state.collection.has(e.species.id);
        state.collection.add(e.species.id);
        if (isNew) state.score += 100; // first-of-species bonus
        if (state.score > state.best) {
          state.best = state.score;
          localStorage.setItem('dawnwater-best', String(state.best));
        }
      }
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.mutePressed) setMuted(!isMuted());
    if (input.pausePressed && state.screen === 'play') state.paused = !state.paused;
    if (input.restartPressed) startSession();

    if (!state.paused) {
      if (state.screen === 'title' || state.screen === 'end') {
        // Ambient lake behind the veil; a press starts fishing. The press
        // is consumed so it does not also start charging a cast.
        stepWorld(world, { held: false, pressed: false }, dt);
        if (input.pressed) {
          startSession();
          input.held = false;
        }
      } else if (state.screen === 'play') {
        state.timeLeft -= dt;
        const events = stepWorld(world, input, dt);
        handleEvents(events);
        if (state.timeLeft <= 0 && world.phase !== 'fight' && world.phase !== 'bite') {
          state.screen = 'end';
          if (state.score > state.best) {
            state.best = state.score;
            localStorage.setItem('dawnwater-best', String(state.best));
          }
        } else if (state.timeLeft <= 0) {
          state.timeLeft = 0; // let a hooked fish finish the fight
        }
      }
    }
    render(ctx, world, state);
    consumeEdges(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
