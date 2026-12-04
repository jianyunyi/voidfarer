// Reproducible cameras stop one continuous flight; all telemetry is simulated.
import { FIXED_DT } from './config.js';
import { createWorld, startMission, stepWorld } from './world.js';

// The beacon is recovered before either flight photograph. Its logged +25s
// reward therefore never makes the photographed countdown run backwards.
const ROUTE = [5, 0, 6, 3, 2, 1, 4];
const COVER_FRAME = 3301;

// Screenshot-only steering changes the pilot's inputs, never the flight rules.
function surveyInput(world, target, cruise) {
  const ship = world.ship;
  const dx = target.x - ship.x, dy = target.y - ship.y;
  const distance = Math.hypot(dx, dy);
  const desiredSpeed = Math.min(cruise, Math.sqrt(Math.max(0, distance - 7) * 42));
  const correctionX = (distance > 1 ? dx / distance * desiredSpeed : 0) - ship.vx;
  const correctionY = (distance > 1 ? dy / distance * desiredSpeed : 0) - ship.vy;
  const correction = Math.hypot(correctionX, correctionY);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (distance < 36 && speed < 12) return { x: 0, y: 0, brake: true, scan: true };
  return {
    x: correctionX / Math.max(38, correction),
    y: correctionY / Math.max(38, correction),
    brake: distance < 90 && speed > 45,
    scan: true,
  };
}

export function stageShot(scene) {
  const world = createWorld(1);
  startMission(world);
  let destination = 0, approach = null, photographedScan = false;
  for (let frame = 1; frame < 36000 && world.mode === 'play'; frame++) {
    const target = destination < ROUTE.length ? world.planets[ROUTE[destination]] : world.station;
    if (!approach) {
      // Stop at the near limb, inside the real collection radius. This leaves
      // the surface visible while surveying instead of hiding the ship in it.
      const dx = world.ship.x - target.x, dy = world.ship.y - target.y;
      const distance = Math.hypot(dx, dy);
      const radius = target.radius + 40;
      approach = { x: target.x + dx / distance * radius, y: target.y + dy / distance * radius };
    }
    const cruise = destination >= 6 ? 105 : destination === 5 ? 72 : 71.5;
    let input = surveyInput(world, approach, cruise);
    // A small course correction is a real burn and gives the cover its
    // upper-right heading without assigning a pose or inventing telemetry.
    if (frame === COVER_FRAME) input = { x: Math.SQRT1_2 * .1, y: -Math.SQRT1_2 * .1, scan: true };
    const deceleratingScan = !photographedScan && destination === 5 && world.scanActive && world.activePlanet?.id === 'tideglass';
    if (deceleratingScan) {
      const speed = Math.hypot(world.ship.vx, world.ship.vy);
      input = { x: -world.ship.vx / speed * .15, y: -world.ship.vy / speed * .15, brake: true, scan: true };
      photographedScan = true;
    }
    stepWorld(world, input, FIXED_DT);
    if (destination < ROUTE.length && target.collected) { destination++; approach = null; }
    world.events.length = 0;
    if (scene === 'start' && frame === COVER_FRAME) return world;
    if (scene === 'play' && deceleratingScan) return world;
  }
  return world;
}
