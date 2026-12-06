// shots.js — the four screenshot scenes behind ?shot=start|play|pour|end.
// Each one drives the real game forward from a fresh world using the same
// actions a player uses (talk, pick up, pour), then freezes the clock, so
// every frame is a state the game genuinely reaches and the same seed
// always paints the same frame. No screenshot-only art exists anywhere.

import { createWorld, startGame, useHotspot, shipXAt } from './world.js';

/** Apply a named scene to a fresh world and return it. */
export function applyShot(name) {
  const world = buildShot(name);
  // Frozen scenes show their dialogue line in full, as a player sees it
  // after the typewriter has finished revealing it.
  if (world.dialogue) world.dialogue.shown = world.dialogue.text.length;
  // Pickup sparkles are momentary; a still frame keeps none of them.
  world.flashes = [];
  return world;
}

function buildShot(name) {
  const world = createWorld();
  switch (name) {
    case 'start': {
      startGame(world);
      useHotspot(world, 'tam');
      world.elapsed = 6;
      world.shipX = shipXAt(6);
      return world;
    }
    case 'play': {
      startGame(world);
      useHotspot(world, 'tam');
      useHotspot(world, 'boat');
      useHotspot(world, 'chest');
      // Leave Tam's follow-up line on screen: the lamp is the next step.
      useHotspot(world, 'tam');
      world.elapsed = 48;
      world.shipX = shipXAt(48);
      return world;
    }
    case 'pour': {
      startGame(world);
      useHotspot(world, 'tam');
      useHotspot(world, 'boat');
      useHotspot(world, 'chest');
      useHotspot(world, 'door');
      world.elapsed = 96;
      world.shipX = shipXAt(96);
      return world;
    }
    case 'end': {
      startGame(world);
      useHotspot(world, 'tam');
      useHotspot(world, 'boat');
      useHotspot(world, 'chest');
      useHotspot(world, 'door');
      useHotspot(world, 'lamp');
      world.shipTurned = true;
      // The lit beam has been sweeping a while; pick a fixed angle.
      world.beamAngle = 0.9;
      world.elapsed = 132;
      world.shipX = shipXAt(132);
      return world;
    }
    default:
      return world;
  }
}
