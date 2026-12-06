// world.js — the state and the rules of "The Keeper's Light".
// Wren, apprentice keeper of Gull Rock lighthouse, must relight the lamp
// before the ship Merryweather strikes the reef. Everything here is plain
// data and small pure-ish transitions; rendering lives in render.js.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// The ship reaches the reef after this many seconds of play.
export const SHIP_TIME_LIMIT = 240;

// Hotspot rectangles in canvas pixels, and the verb the game shows for each.
export const HOTSPOTS = [
  { id: 'tam', label: 'Old Tam', x: 196, y: 408, w: 110, h: 152 },
  { id: 'chest', label: 'Old chest', x: 296, y: 556, w: 96, h: 74 },
  { id: 'boat', label: 'Rowboat', x: 372, y: 566, w: 168, h: 84 },
  { id: 'ship', label: 'Merryweather', x: 560, y: 388, w: 220, h: 70 },
  { id: 'door', label: 'Lighthouse door', x: 1036, y: 520, w: 92, h: 124 },
  { id: 'lamp', label: 'Lamp room', x: 1042, y: 108, w: 80, h: 96 },
];

export const ITEMS = [
  { id: 'oil', name: 'Oil can', blurb: 'Lamp oil, sloshing half full.' },
  { id: 'matches', name: 'Matches', blurb: 'A waxed box, dry as bone.' },
];

/** A fresh game state. Nothing here is random, so a replay is identical. */
export function createWorld() {
  return {
    screen: 'title', // title | play | won | lost
    elapsed: 0, // seconds since the title was dismissed
    talkedTam: false,
    hasOil: false,
    hasMatches: false,
    oilPoured: false,
    lit: false,
    shipX: 560, // the Merryweather drifts left-to-right toward the reef
    shipTurned: false,
    dialogue: null, // { speaker, text, shown } — shown grows by typewriter
    dialogueQueue: [],
    selectedItem: null, // 'oil' | 'matches' | null
    focusIndex: 0, // keyboard focus over the visible hotspots
    hoverId: null,
    message: '', // one-line narration under the scene
    muted: false,
    beamAngle: 0,
    flashes: [], // short-lived sparkle positions {x, y, ttl}
  };
}

/** The ship's x for a given elapsed time; the reef waits near x = 930. */
export function shipXAt(elapsed) {
  return 560 + (elapsed / SHIP_TIME_LIMIT) * 370;
}

export function inventoryOf(world) {
  const items = [];
  if (world.hasOil) items.push('oil');
  if (world.hasMatches) items.push('matches');
  return items;
}

/** Hotspots the player can use right now (the lamp room only matters late). */
export function activeHotspots(world) {
  if (world.screen !== 'play') return [];
  return HOTSPOTS.filter((spot) => {
    if (spot.id === 'lamp') return world.oilPoured && !world.lit;
    return true;
  });
}

export function hotspotAt(world, x, y) {
  const spots = activeHotspots(world);
  for (let i = spots.length - 1; i >= 0; i -= 1) {
    const s = hotspotRect(world, spots[i]);
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return spots[i];
  }
  return null;
}

/**
 * A hotspot's live rectangle. The ship sails, so its rectangle follows the
 * ship's current x; every other hotspot is fixed to its place in the scene.
 */
export function hotspotRect(world, spot) {
  if (spot.id === 'ship') {
    return { ...spot, x: world.shipX - 100, y: 388, w: 220, h: 70 };
  }
  return spot;
}

function addFlash(world, x, y) {
  world.flashes.push({ x, y, ttl: 0.9 });
}

function say(world, speaker, text) {
  world.dialogue = { speaker, text, shown: 0 };
}

function queueSay(world, speaker, text) {
  world.dialogueQueue.push({ speaker, text });
}

function nextDialogue(world) {
  const line = world.dialogueQueue.shift();
  if (line) world.dialogue = { speaker: line.speaker, text: line.text, shown: 0 };
  else world.dialogue = null;
}

/** Advance the typewriter one step; returns true while text is still revealing. */
export function typewriterTick(world) {
  const d = world.dialogue;
  if (!d) return false;
  if (d.shown < d.text.length) {
    d.shown = Math.min(d.text.length, d.shown + 2);
    return true;
  }
  return false;
}

/** Finish the current line at once, or move to the next queued line. */
export function advanceDialogue(world) {
  const d = world.dialogue;
  if (!d) return 'none';
  if (d.shown < d.text.length) {
    d.shown = d.text.length;
    return 'completed';
  }
  nextDialogue(world);
  return world.dialogue ? 'next' : 'closed';
}

export function startGame(world) {
  world.screen = 'play';
  world.elapsed = 0;
  say(world, 'Wren', 'The lamp is dark, the wind is up, and the Merryweather is coming in. I have to relight it — fast.');
  world.message = 'Click Old Tam. He knows this lighthouse better than anyone.';
}

/** What happens when the player uses a hotspot. Returns a sound key. */
export function useHotspot(world, id) {
  if (world.screen !== 'play') return 'none';
  switch (id) {
    case 'tam': {
      if (!world.talkedTam) {
        world.talkedTam = true;
        say(world, 'Old Tam', 'So the old lamp finally gave out, eh? The oil can is in the rowboat, and my matches are in the chest by the cottage. Mind the wind, lad — I mean, lass.');
        queueSay(world, 'Wren', 'Oil from the boat, matches from the chest. Then up the tower to the lamp room.');
        world.message = 'Tam pointed at the rowboat and the old chest.';
      } else if (!world.hasOil || !world.hasMatches) {
        say(world, 'Old Tam', 'Oil can — rowboat. Matches — chest. Then the lamp room, up the tower stairs.');
        world.message = 'Tam repeats himself, kindly.';
      } else {
        say(world, 'Old Tam', 'You have both. Up the tower, pour the oil, strike a match. The sea will not wait.');
        world.message = 'Tam nods toward the lighthouse door.';
      }
      return 'talk';
    }
    case 'boat': {
      if (world.hasOil) {
        say(world, 'Wren', 'The boat is empty now. Just wet rope and the smell of tar.');
        return 'click';
      }
      world.hasOil = true;
      world.selectedItem = 'oil';
      addFlash(world, 456, 600);
      say(world, 'Wren', 'The oil can — half full, still good. The lamp drinks this like a thirsty cat.');
      world.message = 'Picked up the oil can. It is in your inventory now.';
      return 'pickup';
    }
    case 'chest': {
      if (world.hasMatches) {
        say(world, 'Wren', 'The chest holds old charts and a spare wick. Nothing else I need.');
        return 'click';
      }
      world.hasMatches = true;
      world.selectedItem = 'matches';
      addFlash(world, 344, 580);
      say(world, 'Wren', 'Matches! Waxed box, dry as bone. Tam keeps them safe from the sea air.');
      world.message = 'Picked up the matches. They are in your inventory now.';
      return 'pickup';
    }
    case 'door': {
      if (!world.hasOil) {
        say(world, 'Wren', 'The tower stairs are steep and dark. I should bring the oil first — no point climbing twice.');
        world.message = 'The lighthouse door is unlocked. You need the oil first.';
        return 'click';
      }
      if (!world.oilPoured) {
        world.oilPoured = true;
        say(world, 'Wren', 'Up the winding stairs, and glug — oil into the lamp bowl. It catches the last of the daylight and shines like honey.');
        queueSay(world, 'Wren', 'Now the lamp room. One match, and let there be light.');
        world.message = 'Oil poured. The lamp room is ready — click it to strike a match.';
        return 'pour';
      }
      say(world, 'Wren', 'The stairs again. The lamp room is just above.');
      return 'click';
    }
    case 'lamp': {
      if (!world.oilPoured) {
        say(world, 'Wren', 'The lamp bowl is dry as a bone. Oil first, then fire.');
        return 'click';
      }
      if (!world.hasMatches) {
        say(world, 'Wren', 'Oil is in, but I have nothing to light it with. The matches are in the old chest by the cottage.');
        return 'click';
      }
      world.lit = true;
      world.screen = 'won';
      world.dialogue = null;
      world.dialogueQueue = [];
      world.message = '';
      return 'win';
    }
    case 'ship': {
      const left = Math.max(0, Math.ceil(SHIP_TIME_LIMIT - world.elapsed));
      say(world, 'Wren', `The Merryweather, sails full, heading straight for the reef. About ${left} seconds before she is on the rocks.`);
      world.message = 'The ship will not turn on its own. Light the lamp!';
      return 'click';
    }
    default:
      return 'none';
  }
}

/** Tick the world forward by dt seconds. Returns 'lost' once, else null. */
export function updateWorld(world, dt) {
  if (world.screen !== 'play') return null;
  world.elapsed += dt;
  world.shipX = shipXAt(world.elapsed);
  world.beamAngle += dt * 0.6;
  for (const flash of world.flashes) flash.ttl -= dt;
  world.flashes = world.flashes.filter((f) => f.ttl > 0);
  if (world.elapsed >= SHIP_TIME_LIMIT) {
    world.screen = 'lost';
    world.dialogue = null;
    world.dialogueQueue = [];
    return 'lost';
  }
  return null;
}

/** Reset to a fresh game on the title screen. */
export function resetWorld(world) {
  const fresh = createWorld();
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}
