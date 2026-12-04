// Screenshot fixtures fly the same rules as the player; no invented haul or log.
import { FIXED_DT } from './config.js';
import { createWorld, startMission, stepWorld, autopilotInput } from './world.js';

export function stageShot(scene) {
  const world = createWorld(1);
  if (scene === 'start') return world;
  startMission(world);
  const route = [0, 1, 2, 6, 3, 4, 5];
  let destination = 0;
  for (let frame = 0; frame < 36000 && world.mode === 'play'; frame++) {
    const target = destination < route.length ? world.planets[route[destination]] : world.station;
    // Hold a survey approach outside the ocean's silhouette in the flight shot.
    const approach = scene === 'play' && destination === 1
      ? { x: target.x - 106, y: target.y + 75 }
      : target;
    stepWorld(world, autopilotInput(world, approach), FIXED_DT);
    if (destination < route.length && target.collected) destination++;
    world.events.length = 0;
    if (scene === 'play' && destination === 1 && world.planets[1].scan > 0.34 && !world.planets[1].scanned) return world;
  }
  return world;
}
