// One-button input: Space / mouse / touch all mean "the rod button".
// Held = charging or reeling; pressed = the strike edge. P pause, R restart,
// M mute.

export function createInput(canvas) {
  const input = {
    held: false,
    pressed: false,
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
  };
  const press = () => {
    if (!input.held) input.pressed = true;
    input.held = true;
  };
  const release = () => { input.held = false; };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (!e.repeat) press();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      input.pausePressed = true;
    } else if (e.code === 'KeyR') {
      input.restartPressed = true;
    } else if (e.code === 'KeyM') {
      input.mutePressed = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') release();
  });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    press();
  });
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  return input;
}

export function consumeEdges(input) {
  input.pressed = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.mutePressed = false;
}
