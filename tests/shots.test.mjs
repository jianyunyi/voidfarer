import test from 'node:test';
import assert from 'node:assert/strict';
import { stageShot } from '../game/src/shots.js';
import { createWorld, startMission, stepWorld } from '../game/src/world.js';
import { FIXED_DT } from '../game/src/config.js';

test('cover is a real untouched charter with a ship, planets, reserves and log', () => {
  const world = stageShot('start');
  assert.equal(world.mode, 'title');
  assert.equal(world.planets.length, 7);
  assert.equal(world.ship.fuel, 100);
  assert.ok(world.log.length > 0);
  assert.deepEqual(world, createWorld(1));
});

test('flight shot is repeatable and shows an earned haul during an active scan', () => {
  const world = stageShot('play');
  assert.deepEqual(world, stageShot('play'));
  assert.equal(world.mode, 'play');
  assert.ok(world.cargo.helium3 > 0);
  assert.ok(world.scanActive);
  assert.ok(world.ship.thrusting);
  assert.ok(Math.hypot(world.ship.vx, world.ship.vy) > 15);
  assert.ok(world.ship.trail.length > 0);
  assert.ok(world.activePlanet.scan > 0.3 && world.activePlanet.scan < 0.5);
  assert.ok(world.log.some(entry => entry.type === 'discovery'));
});

test('end shot reaches the real home-bank win condition', () => {
  const world = stageShot('end');
  assert.equal(world.mode, 'debrief');
  assert.equal(world.summary.reason, 'complete');
  assert.equal(world.summary.discovered, 7);
  assert.equal(world.summary.delivered, 28);
  assert.equal(world.summary.credits, 3120);
  assert.equal(world.summary.unbanked, 0);
});

test('the deadline cannot be bypassed by docking on the expiry step', () => {
  const world = createWorld(1);
  startMission(world);
  world.planets.forEach(planet => { planet.scanned = true; planet.collected = true; });
  world.cargo.relics = 4;
  world.leftDock = true;
  world.remaining = FIXED_DT / 2;
  stepWorld(world, {}, FIXED_DT);
  assert.equal(world.summary.reason, 'timeout');
  assert.equal(world.summary.unbanked, 4);
  assert.equal(world.credits, 0);
});
