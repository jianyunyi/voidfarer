import {
  WIDTH, HEIGHT, FIXED_DT, MISSION_SECONDS, HOLD_CAPACITY, SHIP,
  PLANETS, RESOURCE_TYPES, STATION,
} from './config.js';
import { createRng } from './random.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const speedOf = (ship) => Math.hypot(ship.vx, ship.vy);

export function createWorld(seed = 1) {
  const rng = createRng(seed);
  return {
    seed, time: 0, remaining: MISSION_SECONDS, mode: 'title',
    ship: {
      x: STATION.x, y: STATION.y, vx: 0, vy: 0, angle: -0.72,
      fuel: 100, thrusting: false, braking: false, trail: [],
    },
    planets: PLANETS.map((planet) => ({ ...planet, scanned: false, collected: false, scan: 0 })),
    station: { ...STATION },
    cargo: Object.fromEntries(RESOURCE_TYPES.map((resource) => [resource.id, 0])),
    credits: 0, delivered: 0, deliveredCargo: Object.fromEntries(RESOURCE_TYPES.map((r) => [r.id, 0])),
    log: [],
    events: [], banner: null, activePlanet: null, docked: true,
    scanActive: false, scanBoost: 1, summary: null, emptyFuelTime: 0,
    leftDock: false, holdWarning: false, lowFuelWarning: false, trailClock: 0,
    stars: Array.from({ length: 260 }, () => ({
      x: rng() * WIDTH, y: rng() * HEIGHT,
      radius: 0.45 + rng() * 1.3, alpha: 0.2 + rng() * 0.6,
      layer: 0.3 + rng() * 0.7, phase: rng() * Math.PI * 2,
    })),
  };
}

export function addLog(world, text, type = 'system') {
  world.log.push({ time: world.time, text, type });
}

export function startMission(world) {
  if (world.mode !== 'title') return false;
  world.mode = 'play';
  addLog(world, 'Undocked. Coast to save fuel; brake before a survey.', 'launch');
  world.events.push({ type: 'launch' });
  return true;
}

export function cargoTotal(world) {
  return Object.values(world.cargo).reduce((total, units) => total + units, 0);
}

export function cargoValue(world) {
  return RESOURCE_TYPES.reduce((sum, resource) => sum + world.cargo[resource.id] * resource.value, 0);
}

function recordDiscovery(world, planet) {
  planet.scanned = true;
  planet.discoveredAt = world.time;
  planet.scan = 1;
  world.banner = {
    title: `DISCOVERED: ${planet.name}`, text: planet.discovery,
    remaining: 6, color: planet.color,
  };
  addLog(world, `${planet.name} — ${planet.discovery}`, 'discovery');
  world.events.push({ type: 'discovery', planet: planet.id });
}

function collectSurvey(world, planet) {
  if (cargoTotal(world) + planet.units > HOLD_CAPACITY) return;
  planet.collected = true;
  world.cargo[planet.resource] += planet.units;
  const reward = planet.reward || {};
  world.ship.fuel = clamp(world.ship.fuel + (reward.fuel || 0), 0, 100);
  world.remaining += reward.seconds || 0;
  world.scanBoost += reward.scanBoost || 0;
  const resource = RESOURCE_TYPES.find((item) => item.id === planet.resource);
  const decision = reward.seconds ? 'Beacon extends the return window; continue the survey.'
    : reward.scanBoost ? 'Faster scans make the outer worlds viable.'
      : reward.fuel ? 'Reserve recovered; continue toward the next survey.'
        : 'Samples secured; plot the next approach.';
  const benefit = reward.fuel && !planet.benefit.includes('%')
    ? `${planet.benefit}; +${reward.fuel}% fuel recovered` : planet.benefit;
  addLog(world, `${planet.name}: +${planet.units} ${resource.short}. ${benefit}. ${decision}`, 'collect');
  world.events.push({ type: 'collect', planet: planet.id });
  if (cargoTotal(world) === HOLD_CAPACITY && !world.holdWarning) {
    world.holdWarning = true;
    addLog(world, 'Hold full. Return to Kestrel Anchorage to bank the haul.', 'warning');
  }
}

export function dockHome(world) {
  if (world.mode !== 'play') return false;
  if (world.remaining <= 0) { finishMission(world, 'timeout'); return false; }
  const distance = Math.hypot(world.ship.x - STATION.x, world.ship.y - STATION.y);
  if (distance > STATION.radius + SHIP.landingRange || speedOf(world.ship) > SHIP.landingSpeed) return false;
  if (world.docked && !world.leftDock) return false;
  const units = cargoTotal(world);
  const earned = cargoValue(world);
  world.credits += earned;
  world.delivered += units;
  for (const resource of RESOURCE_TYPES) {
    world.deliveredCargo[resource.id] += world.cargo[resource.id];
    world.cargo[resource.id] = 0;
  }
  world.ship.fuel = 100;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.emptyFuelTime = 0;
  world.docked = true;
  world.leftDock = false;
  world.lowFuelWarning = false;
  world.holdWarning = false;
  addLog(world, units ? `Anchorage: ${units} units banked · +${earned.toLocaleString('en-US')} CR. Tanks restored; chart another course.` : 'Anchorage: tanks restored. The sector is still waiting.', 'dock');
  world.events.push({ type: 'dock', credits: earned });
  if (world.planets.every((planet) => planet.collected)) finishMission(world, 'complete');
  return true;
}

export function finishMission(world, reason) {
  if (world.mode === 'debrief') return;
  world.mode = 'debrief';
  world.ship.thrusting = false;
  world.ship.braking = false;
  world.scanActive = false;
  const titles = {
    complete: 'Survey complete. Every world has a story.',
    timeout: 'Mission clock expired. Survey telemetry preserved.',
    stranded: 'Fuel exhausted. Kestrel is adrift; the log survives.',
  };
  addLog(world, titles[reason] || titles.timeout, 'end');
  world.summary = {
    reason, discovered: world.planets.filter((planet) => planet.scanned).length,
    collected: world.planets.filter((planet) => planet.collected).length,
    credits: world.credits, delivered: world.delivered,
    unbanked: cargoTotal(world), elapsed: world.time,
    cargo: { ...world.deliveredCargo },
  };
  world.events.push({ type: 'end', reason });
}

function advanceFlight(world, input, dt) {
  const ship = world.ship;
  let x = Number.isFinite(input.x) ? input.x : 0;
  let y = Number.isFinite(input.y) ? input.y : 0;
  const magnitude = Math.hypot(x, y);
  if (magnitude > 1) { x /= magnitude; y /= magnitude; }
  const power = Math.min(1, magnitude);
  ship.thrusting = power > 0.01 && ship.fuel > 0;
  ship.braking = Boolean(input.brake && ship.fuel > 0 && speedOf(ship) > 0.5);
  if (ship.thrusting) {
    ship.vx += x * SHIP.thrust * dt;
    ship.vy += y * SHIP.thrust * dt;
    ship.angle = Math.atan2(y, x);
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerSecond * power * dt);
    world.docked = false;
  }
  if (ship.braking) {
    const speed = speedOf(ship);
    const next = Math.max(0, speed - SHIP.brake * dt);
    ship.vx *= next / speed;
    ship.vy *= next / speed;
    ship.fuel = Math.max(0, ship.fuel - SHIP.brakeFuelPerSecond * dt);
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = speedOf(ship);
  if (speed > SHIP.maxSpeed) {
    ship.vx *= SHIP.maxSpeed / speed;
    ship.vy *= SHIP.maxSpeed / speed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The survey fence gently reflects drift instead of losing a ship off chart.
  if (ship.x < 35 || ship.x > WIDTH - 35) { ship.x = clamp(ship.x, 35, WIDTH - 35); ship.vx *= -0.45; }
  if (ship.y < 35 || ship.y > HEIGHT - 35) { ship.y = clamp(ship.y, 35, HEIGHT - 35); ship.vy *= -0.45; }
  const homeDistance = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
  if (homeDistance > STATION.radius + 145) world.leftDock = true;
  world.trailClock += dt;
  if (world.trailClock >= 0.045 && speedOf(ship) > 8) {
    world.trailClock = 0;
    ship.trail.push({ x: ship.x, y: ship.y, age: 0 });
  }
  for (const point of ship.trail) point.age += dt;
  ship.trail = ship.trail.filter((point) => point.age < 2.4).slice(-56);
}

function advanceSurvey(world, input, dt) {
  const ship = world.ship;
  const near = world.planets
    .map((planet) => ({ planet, distance: Math.hypot(ship.x - planet.x, ship.y - planet.y) }))
    .filter(({ planet, distance }) => distance < planet.radius + SHIP.scanRange)
    .sort((a, b) => a.distance - b.distance)[0];
  world.activePlanet = near ? near.planet : null;
  world.scanActive = false;
  if (!near) return;
  const planet = near.planet;
  if (!planet.scanned && speedOf(ship) <= SHIP.scanSpeed) {
    world.scanActive = true;
    planet.scan = Math.min(1, planet.scan + dt * world.scanBoost * (input.scan ? 1.6 : 1) / SHIP.scanSeconds);
    if (planet.scan >= 1) recordDiscovery(world, planet);
  }
  if (planet.scanned && !planet.collected && near.distance < planet.radius + SHIP.landingRange && speedOf(ship) <= SHIP.landingSpeed) {
    collectSurvey(world, planet);
  }
}

export function stepWorld(world, input = {}, dt = FIXED_DT) {
  if (world.mode !== 'play') return;
  dt = clamp(dt, 0, 0.1);
  world.time += dt;
  world.remaining = Math.max(0, world.remaining - dt);
  if (world.remaining <= 0) { finishMission(world, 'timeout'); return; }
  if (world.banner) {
    world.banner.remaining -= dt;
    if (world.banner.remaining <= 0) world.banner = null;
  }
  advanceFlight(world, input, dt);
  advanceSurvey(world, input, dt);
  if (world.leftDock) dockHome(world);
  if (world.mode !== 'play') return;
  if (world.ship.fuel <= 20 && !world.lowFuelWarning) {
    world.lowFuelWarning = true;
    addLog(world, 'Fuel below 20%. Anchorage or a thermal reserve is your next move.', 'warning');
    world.events.push({ type: 'warning' });
  }
  world.emptyFuelTime = world.ship.fuel <= 0 ? world.emptyFuelTime + dt : 0;
  if (world.emptyFuelTime >= SHIP.strandedSeconds) finishMission(world, 'stranded');
  else if (world.remaining <= 0) finishMission(world, 'timeout');
}

// Flight-computer steering used by reproducible screenshots and route tests.
export function autopilotInput(world, target) {
  const ship = world.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const distance = Math.hypot(dx, dy);
  const desiredSpeed = Math.min(65, Math.sqrt(Math.max(0, distance - 7) * 42));
  const vx = distance > 1 ? dx / distance * desiredSpeed : 0;
  const vy = distance > 1 ? dy / distance * desiredSpeed : 0;
  const correctionX = vx - ship.vx;
  const correctionY = vy - ship.vy;
  const correction = Math.hypot(correctionX, correctionY);
  if (distance < 36 && speedOf(ship) < 12) return { x: 0, y: 0, brake: true, scan: true };
  return {
    x: correctionX / Math.max(38, correction),
    y: correctionY / Math.max(38, correction),
    brake: distance < 90 && speedOf(ship) > 45,
    scan: true,
  };
}
