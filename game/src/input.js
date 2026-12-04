// Translate held keys and a chart-space pointer into flight commands.
export function createInput(canvas, toWorld) {
  const held = new Set();
  const actions = [];
  const pointer = { down: false, x: 0, y: 0, inside: false };
  const flightKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'KeyE']);
  window.addEventListener('keydown', event => {
    if (flightKeys.has(event.code) || ['Enter', 'Escape'].includes(event.code)) event.preventDefault();
    held.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Enter') actions.push('launch');
    if (event.code === 'KeyR') actions.push('restart');
    if (event.code === 'KeyP' || event.code === 'Escape') actions.push('pause');
    if (event.code === 'KeyM') actions.push('mute');
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => { held.clear(); pointer.down = false; });
  function position(event) {
    const point = toWorld(event.clientX, event.clientY);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = point.inside;
  }
  canvas.addEventListener('pointermove', position);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    position(event);
    pointer.down = pointer.inside;
    actions.push('pointer');
    canvas.setPointerCapture?.(event.pointerId);
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  return {
    pointer,
    actions() { return actions.splice(0); },
    releasePointer() { pointer.down = false; },
    sample(world) {
      let x = Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft'));
      let y = Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp'));
      if (x === 0 && y === 0 && pointer.down) {
        const dx = pointer.x - world.ship.x;
        const dy = pointer.y - world.ship.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 16) { x = dx / distance; y = dy / distance; }
      }
      const length = Math.hypot(x, y);
      if (length > 1) { x /= length; y /= length; }
      return { x, y, brake: held.has('Space'), scan: held.has('KeyE'), interact: held.has('KeyE') };
    },
  };
}
