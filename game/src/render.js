// render.js — paints "The Keeper's Light" on one canvas, all hand-drawn shapes.
// No images, no fonts from the network: the scene is rectangles, arcs and
// polygons in a dusk palette, so the game is a single self-contained page.

import { VIEW_WIDTH, VIEW_HEIGHT, HOTSPOTS, ITEMS, SHIP_TIME_LIMIT, activeHotspots, hotspotRect, inventoryOf } from './world.js';

const SKY_TOP = '#2b2350';
const SKY_MID = '#7a4a6e';
const SKY_LOW = '#e08a4e';
const SEA = '#274b63';
const SEA_DARK = '#1d3a4e';
const CLIFF = '#4a3a33';
const CLIFF_TOP = '#5d4a38';
const SAND = '#c9a878'; // warm beach sand

export function drawScene(ctx, world) {
  const W = VIEW_WIDTH;
  const H = VIEW_HEIGHT;
  drawSky(ctx, world, W, H);
  drawSea(ctx, world, W, H);
  drawShip(ctx, world);
  drawReef(ctx);
  drawCliff(ctx, W, H);
  drawCottage(ctx);
  drawBoat(ctx, world);
  drawChest(ctx);
  drawLighthouse(ctx, world);
  drawTam(ctx, world);
  drawWren(ctx, world);
  drawFlashes(ctx, world);
  drawHotspotHints(ctx, world);
  drawMessage(ctx, world);
  drawDialogue(ctx, world);
  drawInventory(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'won') drawWinBanner(ctx, world);
  if (world.screen === 'lost') drawLoseBanner(ctx, world);
}

function drawSky(ctx, world, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, 400);
  if (world.lit) {
    g.addColorStop(0, '#3a2f5e');
    g.addColorStop(0.6, '#8a5570');
    g.addColorStop(1, '#f0b060');
  } else {
    g.addColorStop(0, SKY_TOP);
    g.addColorStop(0.55, SKY_MID);
    g.addColorStop(1, SKY_LOW);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 400);
  // Low sun, half sunk behind the sea.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(180, 372, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 160, 0.25)';
  ctx.beginPath();
  ctx.arc(180, 372, 70, 0, Math.PI * 2);
  ctx.fill();
  // A few early stars and a gull or two.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (const [x, y] of [[420, 60], [700, 40], [900, 90], [1120, 50], [520, 110]]) {
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = '#1d2436';
  ctx.lineWidth = 2;
  for (const [x, y] of [[640, 90], [760, 70]]) {
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.quadraticCurveTo(x - 4, y - 8, x, y);
    ctx.quadraticCurveTo(x + 4, y - 8, x + 12, y);
    ctx.stroke();
  }
}

function drawSea(ctx, world, W, H) {
  ctx.fillStyle = SEA;
  ctx.fillRect(0, 380, W, 190);
  // Deterministic waves: the phase comes from elapsed time, so a fixed
  // elapsed time always paints the same sea.
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = 410 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const wave = Math.sin((x + world.elapsed * 30 + row * 70) / 55) * 5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.fillStyle = SEA_DARK;
  ctx.fillRect(0, 540, W, 30);
}

function drawShip(ctx, world) {
  const x = world.shipTurned ? world.shipX + 40 : world.shipX;
  const y = 408;
  ctx.save();
  ctx.translate(x, y);
  // Hull.
  ctx.fillStyle = '#5a3a26';
  ctx.beginPath();
  ctx.moveTo(-90, 0);
  ctx.lineTo(90, 0);
  ctx.lineTo(70, 22);
  ctx.lineTo(-70, 22);
  ctx.closePath();
  ctx.fill();
  // Two masts and cream sails.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.lineTo(-40, -58);
  ctx.moveTo(35, 0);
  ctx.lineTo(35, -48);
  ctx.stroke();
  ctx.fillStyle = '#f2e6c8';
  ctx.beginPath();
  ctx.moveTo(-40, -56);
  ctx.lineTo(-40, -6);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(35, -46);
  ctx.lineTo(35, -6);
  ctx.lineTo(64, -6);
  ctx.closePath();
  ctx.fill();
  // A small flag and the ship's name board.
  ctx.fillStyle = '#c8452c';
  ctx.beginPath();
  ctx.moveTo(-40, -58);
  ctx.lineTo(-22, -53);
  ctx.lineTo(-40, -48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e6c8';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MERRYWEATHER', 0, 16);
  ctx.restore();
}

function drawReef(ctx) {
  // Jagged teeth near the lighthouse cliff — what the ship must miss.
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath();
  ctx.moveTo(900, 560);
  ctx.lineTo(918, 470);
  ctx.lineTo(936, 540);
  ctx.lineTo(956, 452);
  ctx.lineTo(978, 545);
  ctx.lineTo(996, 486);
  ctx.lineTo(1012, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [x, y] of [[922, 500], [958, 486], [992, 512]]) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCliff(ctx, W, H) {
  // The headland the lighthouse stands on, right side.
  ctx.fillStyle = CLIFF;
  ctx.beginPath();
  ctx.moveTo(980, 720);
  ctx.lineTo(1000, 560);
  ctx.lineTo(1040, 470);
  ctx.lineTo(1150, 470);
  ctx.lineTo(1190, 560);
  ctx.lineTo(1280, 600);
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CLIFF_TOP;
  ctx.fillRect(1000, 462, 190, 16);
  // Beach on the left.
  ctx.fillStyle = SAND;
  ctx.beginPath();
  ctx.moveTo(0, 570);
  ctx.lineTo(560, 570);
  ctx.lineTo(640, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (const [x, y] of [[120, 620], [240, 660], [420, 640], [520, 690]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCottage(ctx) {
  // Tam's cottage, left, warm window glowing.
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(70, 430, 190, 130);
  ctx.fillStyle = '#8a5a38';
  ctx.beginPath();
  ctx.moveTo(55, 432);
  ctx.lineTo(165, 360);
  ctx.lineTo(275, 432);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(96, 470, 34, 40);
  ctx.fillRect(196, 470, 34, 40);
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, 470, 34, 40);
  ctx.strokeRect(196, 470, 34, 40);
  ctx.fillStyle = '#4a2f1a';
  ctx.fillRect(146, 480, 36, 80);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(176, 522, 3, 0, Math.PI * 2);
  ctx.fill();
  // Chimney with a curl of smoke.
  ctx.fillStyle = '#5a3a28';
  ctx.fillRect(228, 372, 22, 44);
  ctx.strokeStyle = 'rgba(240,240,240,0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(239, 368);
  ctx.quadraticCurveTo(252, 340, 238, 318);
  ctx.quadraticCurveTo(228, 300, 240, 286);
  ctx.stroke();
}

function drawBoat(ctx, world) {
  ctx.save();
  ctx.translate(456, 612);
  ctx.fillStyle = '#7a4a28';
  ctx.beginPath();
  ctx.moveTo(-84, 0);
  ctx.lineTo(84, 0);
  ctx.lineTo(62, 26);
  ctx.lineTo(-62, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(-84, -4, 168, 8);
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, -4);
  ctx.lineTo(30, -4);
  ctx.stroke();
  if (!world.hasOil) {
    // The oil can, tucked in the boat until the player takes it.
    ctx.fillStyle = '#3f6fb5';
    ctx.fillRect(-14, -30, 28, 26);
    ctx.fillStyle = '#2c4f82';
    ctx.fillRect(-4, -38, 10, 10);
    ctx.fillStyle = '#ffd94a';
    ctx.fillRect(-10, -20, 20, 6);
  }
  ctx.restore();
}

function drawChest(ctx) {
  ctx.save();
  ctx.translate(344, 592);
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(-48, -26, 96, 40);
  ctx.fillStyle = '#8a5a28';
  ctx.beginPath();
  ctx.arc(0, -26, 48, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d8b25a';
  ctx.fillRect(-6, -14, 12, 18);
  ctx.strokeStyle = '#4a2f1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(-48, -26, 96, 40);
  ctx.beginPath();
  ctx.moveTo(-48, -6);
  ctx.lineTo(48, -6);
  ctx.stroke();
  ctx.restore();
}

function drawLighthouse(ctx, world) {
  const x = 1082;
  // Tower: cream with two red bands.
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath();
  ctx.moveTo(x - 46, 560);
  ctx.lineTo(x - 34, 210);
  ctx.lineTo(x + 34, 210);
  ctx.lineTo(x + 46, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b0402e';
  ctx.fillRect(x - 42, 330, 84, 34);
  ctx.fillRect(x - 38, 452, 76, 34);
  // Door.
  ctx.fillStyle = '#4a2f1a';
  ctx.beginPath();
  ctx.moveTo(x - 22, 560);
  ctx.lineTo(x - 22, 512);
  ctx.quadraticCurveTo(x, 496, x + 22, 512);
  ctx.lineTo(x + 22, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x + 12, 536, 3, 0, Math.PI * 2);
  ctx.fill();
  // Lamp room: glass, and the lamp itself.
  ctx.fillStyle = '#2e2a33';
  ctx.fillRect(x - 40, 168, 80, 44);
  ctx.fillStyle = world.lit ? '#fff2b0' : '#9ab8c8';
  ctx.fillRect(x - 34, 174, 68, 32);
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath();
  ctx.moveTo(x - 46, 168);
  ctx.lineTo(x, 128);
  ctx.lineTo(x + 46, 168);
  ctx.closePath();
  ctx.fill();
  if (world.lit) {
    // The rotating beam: two long cones of light.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffe9a0';
    const a = world.beamAngle;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(x, 190);
    ctx.lineTo(x + dx * 700, 190 + dy * 160 - 60);
    ctx.lineTo(x + dx * 700, 190 + dy * 160 + 60);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, 190);
    ctx.lineTo(x - dx * 700, 190 - dy * 160 - 60);
    ctx.lineTo(x - dx * 700, 190 - dy * 160 + 60);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath();
    ctx.arc(x, 190, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (world.oilPoured) {
    // Primed: the lamp bowl glints, waiting for a match.
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath();
    ctx.arc(x, 190, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTam(ctx, world) {
  const x = 252;
  const y = 560;
  ctx.save();
  ctx.translate(x, y);
  // Old Tam: brown coat, white beard, flat cap, leaning on a stick.
  ctx.strokeStyle = '#6e4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(34, -6);
  ctx.lineTo(40, -96);
  ctx.stroke();
  ctx.fillStyle = '#7a5a38';
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(-20, -78);
  ctx.quadraticCurveTo(0, -90, 20, -78);
  ctx.lineTo(26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -96, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2f2f2';
  ctx.beginPath();
  ctx.moveTo(-13, -88);
  ctx.quadraticCurveTo(0, -70, 13, -88);
  ctx.quadraticCurveTo(0, -78, -13, -88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a28';
  ctx.beginPath();
  ctx.arc(0, -108, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-17, -110, 34, 6);
  ctx.fillStyle = '#1d2436';
  ctx.fillRect(-8, -100, 3, 3);
  ctx.fillRect(5, -100, 3, 3);
  ctx.restore();
}

function drawWren(ctx, world) {
  // Wren stands mid-scene, teal cloak, hair in a braid, holding a lantern.
  const x = 640;
  const y = 566;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2e7d6e';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-18, -72);
  ctx.quadraticCurveTo(0, -84, 18, -72);
  ctx.lineTo(24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -88, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(0, -92, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-15, -92, 6, 34);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(30, -40, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, -50, 16, 20);
  ctx.fillStyle = '#1d2436';
  ctx.fillRect(-7, -92, 3, 3);
  ctx.fillRect(4, -92, 3, 3);
  ctx.restore();
}

function drawFlashes(ctx, world) {
  for (const f of world.flashes) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.ttl);
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 10 * f.ttl + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHotspotHints(ctx, world) {
  if (world.screen !== 'play') return;
  const spots = activeHotspots(world);
  const t = world.elapsed;
  for (const raw of spots) {
    const spot = hotspotRect(world, raw);
    const hovered = world.hoverId === spot.id;
    const focused = spots[world.focusIndex] && spots[world.focusIndex].id === spot.id;
    const pulse = 0.35 + 0.25 * Math.sin(t * 3 + spot.x);
    ctx.save();
    ctx.strokeStyle = hovered || focused ? '#ffe9a0' : `rgba(255, 233, 160, ${pulse})`;
    ctx.lineWidth = hovered || focused ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8);
    ctx.restore();
    // Label above the hotspot — or below it when the top of the screen
    // is taken by the dialogue box (the lamp room).
    ctx.font = 'bold 13px Georgia, serif';
    const label = spot.label;
    const w = ctx.measureText(label).width + 16;
    const lx = spot.x + spot.w / 2 - w / 2;
    const ly = spot.y < 160 ? spot.y + spot.h + 6 : spot.y - 26;
    ctx.fillStyle = 'rgba(20, 20, 34, 0.85)';
    ctx.beginPath();
    ctx.roundRect(lx, ly, w, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.textAlign = 'center';
    ctx.fillText(label, spot.x + spot.w / 2, ly + 14);
  }
}

function drawMessage(ctx, world) {
  if (!world.message || world.screen !== 'play') return;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = 'rgba(20, 20, 34, 0.75)';
  ctx.fillRect(20, 142, ctx.measureText(world.message).width + 24, 26);
  ctx.fillStyle = '#f2e6c8';
  ctx.textAlign = 'left';
  ctx.fillText(world.message, 32, 160);
}

function drawDialogue(ctx, world) {
  const d = world.dialogue;
  if (!d || world.screen !== 'play') return;
  // The dialogue box sits at the top of the screen, so the scene, the
  // characters and the hotspots below it stay visible while someone talks.
  const x = 140;
  const y = 16;
  const w = 1000;
  const h = 118;
  ctx.fillStyle = 'rgba(24, 20, 34, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8b25a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(d.speaker, x + 20, y + 28);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '17px Georgia, serif';
  wrapText(ctx, d.text.slice(0, d.shown), x + 20, y + 56, w - 40, 24);
  ctx.fillStyle = '#c9b896';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(d.shown < d.text.length ? '▸ click to finish' : '▸ click to continue', x + w - 150, y + h - 12);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawInventory(ctx, world) {
  const x = 20;
  const y = 652;
  const w = 360;
  const h = 56;
  ctx.fillStyle = 'rgba(24, 20, 34, 0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8b25a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', x + 14, y + 22);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#c9b896';
  ctx.fillText('1 / 2 to select · Tab to look around', x + 14, y + 42);
  const items = inventoryOf(world);
  const slots = [0, 1];
  for (const i of slots) {
    const sx = x + 210 + i * 68;
    const sy = y + 8;
    const itemId = items[i] || null;
    ctx.fillStyle = itemId ? '#3a2f4e' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(sx, sy, 56, 40, 6);
    ctx.fill();
    if (itemId && world.selectedItem === itemId) {
      ctx.strokeStyle = '#ffe9a0';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (itemId === 'oil') drawOilCanIcon(ctx, sx + 28, sy + 20);
    if (itemId === 'matches') drawMatchesIcon(ctx, sx + 28, sy + 20);
  }
  // The ship's timer, right side of the strip.
  const left = Math.max(0, Math.ceil(SHIP_TIME_LIMIT - world.elapsed));
  ctx.fillStyle = left < 60 ? '#ff8a6a' : '#f2e6c8';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(world.screen === 'play' ? `Merryweather: ${left}s to the reef` : '', 1260, y + 34);
  ctx.textAlign = 'left';
}

function drawOilCanIcon(ctx, cx, cy) {
  ctx.fillStyle = '#3f6fb5';
  ctx.fillRect(cx - 12, cy - 8, 24, 16);
  ctx.fillStyle = '#2c4f82';
  ctx.fillRect(cx - 2, cy - 14, 8, 8);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(cx - 9, cy - 2, 18, 5);
}

function drawMatchesIcon(ctx, cx, cy) {
  ctx.fillStyle = '#b0402e';
  ctx.fillRect(cx - 12, cy - 10, 24, 20);
  ctx.fillStyle = '#f2e6c8';
  ctx.fillRect(cx - 9, cy - 6, 18, 5);
  ctx.strokeStyle = '#f2e6c8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy + 8);
  ctx.lineTo(cx - 6, cy + 2);
  ctx.moveTo(cx + 2, cy + 8);
  ctx.lineTo(cx + 2, cy + 2);
  ctx.stroke();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20, 16, 36, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a0';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText("The Keeper's Light", 640, 250);
  ctx.fillStyle = '#f2e6c8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A point-and-click tale of one lamp, one ship, and one long night.', 640, 300);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Click Old Tam, gather what the lamp needs, and light it before the', 640, 350);
  ctx.fillText('Merryweather reaches the reef.', 640, 378);
  ctx.fillStyle = '#2e7d6e';
  ctx.beginPath();
  ctx.roundRect(520, 410, 240, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Click to begin', 640, 446);
  ctx.fillStyle = '#c9b896';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Mouse to play · Tab / Enter to look around · 1 / 2 to pick an item · Esc to close · R to restart', 640, 510);
}

function drawWinBanner(ctx, world) {
  ctx.fillStyle = 'rgba(20, 16, 36, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a0';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('The light is lit!', 640, 300);
  ctx.fillStyle = '#f2e6c8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('The beam sweeps the sea, the Merryweather turns away,', 640, 350);
  ctx.fillText('and Gull Rock keeps its watch for one more night.', 640, 380);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#c9b896';
  ctx.fillText('Press R to play again', 640, 430);
}

function drawLoseBanner(ctx, world) {
  ctx.fillStyle = 'rgba(20, 8, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a6a';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('Too late — the reef claims her.', 640, 300);
  ctx.fillStyle = '#f2e6c8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('The Merryweather struck the rocks in the dark.', 640, 350);
  ctx.fillText('A keeper is always faster next time.', 640, 380);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#c9b896';
  ctx.fillText('Press R to try again', 640, 430);
}
