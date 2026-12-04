// Browser entry: fixed-step flight, screen transitions, and canvas presentation.
import { FIXED_DT } from './config.js';
import { createWorld, startMission, stepWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render, screenToWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.querySelector('#game');
const context = canvas.getContext('2d', { alpha: false });
const status = document.querySelector('#status');
const shot = new URLSearchParams(location.search).get('shot');
const ui = { paused: false, muted: false, hover: null, shot };
let world = ['start', 'play', 'end'].includes(shot) ? stageShot(shot) : createWorld(1);
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let pixelRatio = 1;
let accumulator = 0;
let lastFrame = null;
let lastLogCount = -1;
const audio = createAudio();
const input = createInput(canvas, (clientX, clientY) => {
  const bounds = canvas.getBoundingClientRect();
  const x = (clientX - bounds.left - offsetX) / scale;
  const y = (clientY - bounds.top - offsetY) / scale;
  const point = screenToWorld(x, y);
  return { ...point, inside: x >= 32 && x <= 968 && y >= 120 && y <= 660 };
});

function resize() {
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  scale = Math.min(width / 1280, height / 800);
  offsetX = (width - 1280 * scale) / 2;
  offsetY = (height - 800 * scale) / 2;
  draw();
}
function draw() {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#060a15';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(scale * pixelRatio, 0, 0, scale * pixelRatio, offsetX * pixelRatio, offsetY * pixelRatio);
  ui.muted = audio.muted;
  render(context, world, ui);
  if (status && lastLogCount !== world.log.length) {
    lastLogCount = world.log.length;
    status.textContent = `${world.mode === 'title' ? 'VOIDFARER. Press Enter to launch.' : world.mode === 'debrief' ? 'Mission debrief. Press Enter to fly again.' : 'Survey underway.'} ${world.log.at(-1)?.text || ''}`;
  }
}
function launch() {
  if (world.mode === 'debrief') world = createWorld(1);
  if (world.mode === 'title') startMission(world);
  ui.paused = false;
  accumulator = 0;
  input.releasePointer();
}
function handleActions() {
  for (const action of input.actions()) {
    audio.unlock();
    if (action === 'mute') audio.toggle();
    if (action === 'launch' || (action === 'pointer' && world.mode !== 'play')) launch();
    if (action === 'restart') { world = createWorld(1); launch(); }
    if (action === 'pause' && world.mode === 'play') { ui.paused = !ui.paused; accumulator = 0; }
  }
}
function frame(timestamp) {
  handleActions();
  if (lastFrame !== null && !document.hidden && !ui.paused && world.mode === 'play') {
    accumulator += Math.min((timestamp - lastFrame) / 1000, 0.1);
    while (accumulator >= FIXED_DT) {
      stepWorld(world, input.sample(world), FIXED_DT);
      for (const event of world.events.splice(0)) audio.play(event);
      accumulator -= FIXED_DT;
    }
  }
  lastFrame = timestamp;
  ui.hover = world.planets.find(planet => Math.hypot(planet.x - input.pointer.x, planet.y - input.pointer.y) < planet.radius + 65) || null;
  draw();
  requestAnimationFrame(frame);
}
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { lastFrame = null; accumulator = 0; });
// Read-only inspection hook plus real-rule stepping for browser smoke tests.
window.__VOIDFARER = {
  get world() { return world; },
  get ui() { return ui; },
  start: launch,
  tick(command, steps = 1) { for (let i = 0; i < steps; i++) stepWorld(world, command, FIXED_DT); draw(); },
};
resize();
if (shot && ['start', 'play', 'end'].includes(shot)) {
  requestAnimationFrame(() => { draw(); window.__shotReady = true; document.documentElement.dataset.shotReady = 'true'; });
} else {
  requestAnimationFrame(frame);
}
