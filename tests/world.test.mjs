import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../game/src/random.js';
import { PLANETS, STATION, FIXED_DT, HOLD_CAPACITY, SHIP } from '../game/src/config.js';
import {
  createWorld, startMission, stepWorld, cargoTotal, dockHome, autopilotInput,
} from '../game/src/world.js';

function playing() {
  const world = createWorld(1);
  startMission(world);
  return world;
}
function steps(world, count, input = {}) {
  for (let i = 0; i < count; i++) stepWorld(world, input, FIXED_DT);
}
function survey(world, index) {
  const planet = world.planets[index];
  world.ship.x = planet.x;
  world.ship.y = planet.y;
  world.ship.vx = world.ship.vy = 0;
  steps(world, 420, { scan: true });
  return planet;
}

test('seeded worlds and identical flight inputs produce identical state', () => {
  const a = playing();
  const b = playing();
  steps(a, 300, { x: 0.7, y: -0.5 });
  steps(b, 300, { x: 0.7, y: -0.5 });
  assert.deepEqual(a, b);
  assert.deepEqual(Array.from({ length: 8 }, createRng(4)), Array.from({ length: 8 }, createRng(4)));
  assert.notDeepEqual(createWorld(1).stars, createWorld(2).stars);
});

test('thrust consumes fuel and coasting preserves visible inertia without fuel burn', () => {
  const world = playing();
  steps(world, 60, { x: 1 });
  const fuel = world.ship.fuel;
  const speed = world.ship.vx;
  const x = world.ship.x;
  steps(world, 60);
  assert.ok(world.ship.x > x + 20);
  assert.ok(world.ship.vx > speed * 0.9);
  assert.equal(world.ship.fuel, fuel);
});

test('braking slows drift and is cheaper than a full thrust burn', () => {
  const world = playing();
  world.ship.vx = 200;
  steps(world, 30, { brake: true });
  assert.ok(world.ship.vx < 150);
  assert.ok(world.ship.fuel > 99.5);
});

test('scan and collection require proximity and survey speed', () => {
  const world = playing();
  steps(world, 300, { scan: true });
  assert.equal(cargoTotal(world), 0);
  const planet = world.planets[0];
  world.ship.x = planet.x;
  world.ship.y = planet.y;
  world.ship.vx = 180;
  steps(world, 1, { scan: true });
  assert.equal(planet.scan, 0);
  world.ship.vx = 0;
  steps(world, 450, { scan: true });
  assert.equal(planet.scanned, true);
  assert.equal(planet.collected, true);
  assert.equal(world.cargo.helium3, 4);
  steps(world, 240, { scan: true });
  assert.equal(world.cargo.helium3, 4, 'each survey can be collected only once');
  assert.ok(world.log.some((entry) => entry.text.includes(planet.discovery)));
});

test('discovery rewards improve future route decisions', () => {
  const world = playing();
  world.ship.fuel = 30;
  survey(world, 0);
  assert.equal(world.ship.fuel, 42);
  const scanBoost = world.scanBoost;
  survey(world, 2);
  assert.ok(world.scanBoost > scanBoost);
  const remaining = world.remaining;
  survey(world, 5);
  assert.ok(world.remaining > remaining + 17);
});

test('home delivery banks actual resources and refuels', () => {
  const world = playing();
  survey(world, 1);
  world.ship.x = STATION.x;
  world.ship.y = STATION.y;
  world.ship.fuel = 12;
  world.leftDock = true;
  assert.equal(dockHome(world), true);
  assert.equal(world.credits, 440);
  assert.equal(world.delivered, 4);
  assert.equal(world.deliveredCargo.xenocrystal, 4);
  assert.equal(cargoTotal(world), 0);
  assert.equal(world.ship.fuel, 100);
  assert.equal(world.mode, 'play');
});

test('all seven surveys plus a home delivery completes the mission', () => {
  const world = playing();
  PLANETS.forEach((_, index) => survey(world, index));
  assert.equal(cargoTotal(world), HOLD_CAPACITY);
  assert.equal(world.mode, 'play');
  world.ship.x = STATION.x;
  world.ship.y = STATION.y;
  world.leftDock = true;
  dockHome(world);
  assert.equal(world.mode, 'debrief');
  assert.equal(world.summary.reason, 'complete');
  assert.equal(world.summary.discovered, 7);
  assert.equal(world.summary.delivered, 28);
  assert.equal(world.summary.unbanked, 0);
  assert.ok(world.credits > 3000);
});

test('timeout preserves found telemetry and unbanked hold', () => {
  const world = playing();
  survey(world, 4);
  world.remaining = 0.01;
  steps(world, 2);
  assert.equal(world.summary.reason, 'timeout');
  assert.equal(world.summary.discovered, 1);
  assert.equal(world.summary.unbanked, 4);
  assert.equal(world.credits, 0);
});

test('empty fuel gives a stranded debrief while retaining the log', () => {
  const world = playing();
  world.ship.x = 1200;
  world.ship.y = 800;
  world.ship.vx = 95;
  world.ship.fuel = 0;
  const log = world.log[0].text;
  steps(world, Math.ceil(SHIP.strandedSeconds / FIXED_DT) + 2, { x: 1 });
  assert.equal(world.summary.reason, 'stranded');
  assert.equal(world.log[0].text, log);
  assert.ok(world.ship.vx > 50);
});

test('flight computer can survey and bank the entire sector without state shortcuts', () => {
  const world = playing();
  const route = [0, 5, 1, 2, 6, 3, 4, 'home'];
  for (const stop of route) {
    const target = stop === 'home' ? world.station : world.planets[stop];
    let frames = 0;
    while (world.mode === 'play' && frames++ < 6000) {
      stepWorld(world, autopilotInput(world, target), FIXED_DT);
      if (stop !== 'home' && target.collected) break;
      if (stop === 'home' && world.docked) break;
    }
    assert.ok(frames < 6000, `route stop ${stop} reached`);
  }
  assert.equal(world.summary?.reason, 'complete');
  assert.equal(world.summary?.discovered, 7);
  assert.ok(world.time < 240, `route finished in ${world.time.toFixed(1)} seconds`);
});
