// main.js — boots "The Keeper's Light": one canvas, one world, one loop.
// The loop ticks the world, advances the dialogue typewriter, and repaints.
// A ?shot=start|play|pour|end query loads a frozen screenshot scene instead
// of the title screen; anything else starts a fresh game on the title.

import { VIEW_WIDTH, VIEW_HEIGHT, createWorld, typewriterTick, updateWorld, useHotspot } from './world.js';
import { drawScene } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { playSound, playTypeTick } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const world = shot ? applyShot(shot) : createWorld();

// Screenshot scenes freeze their clock so the frame never drifts.
const frozen = Boolean(shot);

attachInput(canvas, world, {
  onEvent(name) {
    if (name === 'win') status.textContent = 'The lamp is lit. The Merryweather is safe.';
    if (name === 'start') status.textContent = 'The game has begun. Talk to Old Tam.';
    if (name === 'restart') status.textContent = 'A new game has begun.';
  },
});

// Test and screenshot hook: the real state, and a way to click a hotspot
// from an automated browser exactly as a player would.
window.__wren = {
  world,
  clickHotspot(id) {
    const sound = useHotspot(world, id);
    if (sound !== 'none') playSound(sound);
    return sound;
  },
};

let lastTime = performance.now();
let tickCounter = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (!frozen) {
    const result = updateWorld(world, dt);
    if (result === 'lost') playSound('lose');
    if (world.dialogue) {
      tickCounter += 1;
      if (tickCounter % 2 === 0 && typewriterTick(world)) playTypeTick();
    }
  }
  drawScene(ctx, world);
  requestAnimationFrame(frame);
}

// Keep the canvas at its fixed internal resolution whatever the window is.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
requestAnimationFrame(frame);
