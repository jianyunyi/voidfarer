import test from 'node:test';
import assert from 'node:assert/strict';
import { stageShot } from '../game/src/shots.js';
import { createWorld, startMission, stepWorld, cargoTotal } from '../game/src/world.js';
import { FIXED_DT, HOLD_CAPACITY } from '../game/src/config.js';

const discoveries = world => world.planets.filter(planet => planet.scanned).length;
const clockSeconds = world => Math.ceil(world.remaining);

function assertEarnedHaul(world, count) {
  const collected = world.planets.filter(planet => planet.collected);
  assert.equal(collected.length, count);
  assert.equal(discoveries(world), count);
  assert.equal(cargoTotal(world), count * 4);
  for (const [id, units] of Object.entries(world.cargo)) {
    assert.equal(units, collected.filter(planet => planet.resource === id).reduce((sum, planet) => sum + planet.units, 0));
  }
  for (const planet of collected) {
    assert.ok(planet.discoveredAt > 0 && planet.discoveredAt <= world.time);
    assert.ok(world.log.some(entry => entry.type === 'discovery' && entry.text.includes(planet.name)));
    assert.ok(world.log.some(entry => entry.type === 'collect' && entry.text.includes(planet.name)));
  }
  assert.equal(world.credits, 0, 'credits bank only on delivery');
  assert.equal(world.delivered, 0, 'staged surveys have not already delivered cargo');
  assert.ok(!world.log.some(entry => entry.type === 'dock'), 'there was no intermediate docking shortcut');
}

test('cover flies a repeatable mission with two genuinely collected surveys', () => {
  const world = stageShot('start');
  assert.deepEqual(world, stageShot('start'));
  assert.equal(world.mode, 'play');
  assert.equal(world.planets.length, 7);
  assertEarnedHaul(world, 2);
  assert.ok(world.ship.thrusting);
  assert.ok(world.ship.trail.length > 0);
  assert.ok(Math.hypot(world.ship.vx, world.ship.vy) > 15);
  assert.ok(Math.abs(clockSeconds(world) - 270) <= 4, `cover clock near 04:30: ${world.remaining}`);
  assert.ok(Math.abs(world.ship.fuel - 64) <= 5, `cover fuel near 64%: ${world.ship.fuel}`);
});

test('close-up continues the same run into a sixth-world Tideglass scan', () => {
  const cover = stageShot('start');
  const world = stageShot('play');
  assert.deepEqual(world, stageShot('play'));
  assert.equal(world.mode, 'play');
  assertEarnedHaul(world, 5);
  assert.ok(world.scanActive);
  assert.equal(world.activePlanet?.id, 'tideglass');
  assert.ok(!world.activePlanet.scanned && !world.activePlanet.collected);
  assert.ok(world.activePlanet.scan > 0 && world.activePlanet.scan < 1);
  assert.ok(world.ship.trail.length > 0);
  assert.ok(world.remaining < cover.remaining);
  assert.ok(world.ship.fuel < cover.ship.fuel);
  assert.ok(Math.abs(clockSeconds(world) - 235) <= 4, `scan clock near 03:55: ${world.remaining}`);
  assert.ok(Math.abs(world.ship.fuel - 51) <= 5, `scan fuel near 51%: ${world.ship.fuel}`);
  assert.deepEqual(world.log.slice(0, cover.log.length), cover.log, 'cover log is a prefix of the same mission');
  for (const planet of cover.planets.filter(planet => planet.scanned)) {
    assert.equal(world.planets.find(next => next.id === planet.id).discoveredAt, planet.discoveredAt);
  }
});

test('settlement banks the same full tour with restored tanks and 03:26 left', () => {
  const play = stageShot('play');
  const world = stageShot('end');
  assert.equal(world.mode, 'debrief');
  assert.equal(world.summary.reason, 'complete');
  assert.equal(world.summary.discovered, 7);
  assert.equal(world.summary.delivered, HOLD_CAPACITY);
  assert.equal(world.summary.credits, 3120);
  assert.equal(world.summary.unbanked, 0);
  assert.equal(cargoTotal(world), 0);
  assert.equal(world.ship.fuel, 100);
  assert.equal(clockSeconds(world), 206);
  assert.ok(world.remaining < play.remaining);
  assert.deepEqual(world.log.slice(0, play.log.length), play.log, 'scan log is a prefix of the settled mission');
  for (const planet of play.planets.filter(planet => planet.scanned)) {
    assert.equal(world.planets.find(next => next.id === planet.id).discoveredAt, planet.discoveredAt);
  }
  const docks = world.log.filter(entry => entry.type === 'dock');
  assert.equal(docks.length, 1, 'all credits bank in the one final station delivery');
  assert.ok(docks[0].text.includes('3,120'));
  const beacon = world.log.find(entry => entry.type === 'collect' && entry.text.includes('time beacon'));
  assert.ok(beacon?.text.includes('+25'), 'time reward is stated explicitly in the earned log');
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
