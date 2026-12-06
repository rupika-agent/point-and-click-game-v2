// input.js — mouse and keyboard for "The Keeper's Light".
// Clicking a hotspot uses it; clicking the dialogue box advances the
// typewriter. Tab moves a visible focus ring between hotspots, Enter uses
// the focused one, 1/2 pick an inventory item, Esc closes dialogue, R
// restarts, M mutes. All coordinates are canvas pixels (1280x720).

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  activeHotspots,
  advanceDialogue,
  hotspotAt,
  inventoryOf,
  resetWorld,
  startGame,
  useHotspot,
} from './world.js';
import { playSound, setMuted, isMuted } from './audio.js';

export function attachInput(canvas, world, hooks) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toCanvas(event);
    const spot = hotspotAt(world, x, y);
    world.hoverId = spot ? spot.id : null;
    canvas.style.cursor = spot ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = toCanvas(event);
    handleClick(world, x, y, hooks);
  });

  window.addEventListener('keydown', (event) => {
    handleKey(world, event, hooks);
  });
}

export function handleClick(world, x, y, hooks) {
  if (world.screen === 'title') {
    playSound('click');
    startGame(world);
    hooks.onEvent('start');
    return;
  }
  if (world.screen === 'won' || world.screen === 'lost') return;
  // The dialogue box eats clicks first: finish the line, then move on.
  if (world.dialogue && x >= 140 && x <= 1140 && y >= 16 && y <= 134) {
    const result = advanceDialogue(world);
    if (result === 'completed' || result === 'next') playSound('click');
    return;
  }
  // Inventory slots: click to select an item.
  if (y >= 660 && y <= 700 && x >= 230 && x <= 366) {
    const items = inventoryOf(world);
    const index = x < 298 ? 0 : 1;
    if (items[index]) {
      world.selectedItem = items[index];
      playSound('click');
    }
    return;
  }
  const spot = hotspotAt(world, x, y);
  if (spot) {
    const sound = useHotspot(world, spot.id);
    if (sound === 'win') {
      playSound('strike');
      playSound('win');
      hooks.onEvent('win');
    } else if (sound !== 'none') {
      playSound(sound);
    }
    return;
  }
  playSound('click');
}

export function handleKey(world, event, hooks) {
  const key = event.key;
  if (key === 'm' || key === 'M') {
    setMuted(!isMuted());
    return;
  }
  if (key === 'r' || key === 'R') {
    resetWorld(world);
    playSound('click');
    hooks.onEvent('restart');
    return;
  }
  if (world.screen === 'title') {
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      playSound('click');
      startGame(world);
      hooks.onEvent('start');
    }
    return;
  }
  if (world.screen === 'won' || world.screen === 'lost') return;
  if (key === 'Escape') {
    if (world.dialogue) {
      world.dialogue = null;
      world.dialogueQueue = [];
      playSound('click');
    }
    return;
  }
  if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    if (world.dialogue) {
      advanceDialogue(world);
      playSound('click');
      return;
    }
    const spots = activeHotspots(world);
    const spot = spots[world.focusIndex % Math.max(1, spots.length)];
    if (spot) {
      const sound = useHotspot(world, spot.id);
      if (sound === 'win') {
        playSound('strike');
        playSound('win');
        hooks.onEvent('win');
      } else if (sound !== 'none') {
        playSound(sound);
      }
    }
    return;
  }
  if (key === 'Tab') {
    event.preventDefault();
    const spots = activeHotspots(world);
    if (spots.length === 0) return;
    const step = event.shiftKey ? -1 : 1;
    world.focusIndex = (world.focusIndex + step + spots.length) % spots.length;
    playSound('click');
    return;
  }
  if (key === '1' || key === '2') {
    const items = inventoryOf(world);
    const item = items[Number(key) - 1];
    if (item) {
      world.selectedItem = item;
      playSound('click');
    }
  }
}
