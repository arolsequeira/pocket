const canvas = document.getElementById('lcd');
const ctx = canvas.getContext('2d');
const pwrBtn = document.getElementById('pwr-btn');
const led = document.getElementById('led');
const lcdGrid = document.getElementById('lcd-grid');
const palBtn = document.getElementById('pal-btn');
const gridBtn = document.getElementById('grid-btn');

const PALETTES = [
  { name: 'DMG', cols: ['#9bbc0f', '#8bac0f', '#306230', '#0f380f'] },
  { name: 'POCKET', cols: ['#d8dcd6', '#a4aba0', '#5a6357', '#1a2018'] },
  { name: 'AMBER', cols: ['#f0c869', '#c48f36', '#734514', '#261204'] }
];

const CARTS = [
  { id: 'blocks', label: 'BLOCKS' },
  { id: 'breaker', label: 'BREAKER' },
  { id: 'shooter', label: 'SHOOTER' },
  { id: 'dodge', label: 'DODGE' }
];

let palIndex = Number(localStorage.getItem('pocket_pal') || 0);
if (palIndex < 0 || palIndex >= PALETTES.length) palIndex = 0;

let gridOn = localStorage.getItem('pocket_grid') !== '0';
let powerOn = true;
let mode = 'boot';
let bootTime = 0;
let menuIdx = 0;
let paused = false;
let currentGame = null;
let currentCart = 'menu';

let scores = {};
try {
  scores = JSON.parse(localStorage.getItem('pocket_scores') || '{}');
} catch (err) {
  scores = {};
}

const held = {
  up: false,
  down: false,
  left: false,
  right: false,
  a: false,
  b: false,
  start: false,
  select: false
};

const pressed = {
  up: false,
  down: false,
  left: false,
  right: false,
  a: false,
  b: false,
  start: false,
  select: false
};

const host = {
  getBest(id) {
    return scores[id] || 0;
  },
  saveScore(id, val) {
    if (val > (scores[id] || 0)) {
      scores[id] = val;
      localStorage.setItem('pocket_scores', JSON.stringify(scores));
    }
  }
};


function openCart(id) {
  if (!powerOn) return;
  paused = false;
  if (id === 'menu') {
    mode = 'menu';
    currentGame = null;
    currentCart = 'menu';
    return;
  }

  currentCart = id;
  mode = 'game';
  if (id === 'blocks') currentGame = makeBlocks();
  else if (id === 'breaker') currentGame = makeBreaker();
  else if (id === 'shooter') currentGame = makeShooter();
  else if (id === 'dodge') currentGame = makeDodge();
}

function drawBoot(pal) {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, 160, 144);
  const y = Math.min(74, Math.floor(bootTime * 95));
  ctx.fillStyle = pal[3];
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('POCKET', 80, y);
}

function drawMenu(pal) {
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, 160, 144);

  ctx.fillStyle = pal[3];
  ctx.fillRect(0, 0, 160, 20);
  ctx.fillStyle = pal[0];
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('POCKET 4-IN-1', 80, 14);

  ctx.font = 'bold 9px monospace';
  for (let i = 0; i < CARTS.length; i++) {
    const c = CARTS[i];
    const y = 34 + i * 22;
    if (i === menuIdx) {
      ctx.fillStyle = pal[3];
      ctx.fillRect(10, y - 10, 140, 16);
      ctx.fillStyle = pal[0];
    } else {
      ctx.fillStyle = pal[3];
    }
    ctx.textAlign = 'left';
    ctx.fillText((i === menuIdx ? '> ' : '  ') + c.label, 16, y + 1);
    ctx.textAlign = 'right';
    ctx.fillText('HI ' + host.getBest(c.id), 144, y + 1);
  }

  ctx.fillStyle = pal[2];
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('A / START TO PLAY', 80, 134);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const pal = PALETTES[palIndex].cols;
  if (mode === 'boot') {
    bootTime += dt;
    if (bootTime > 1.2) mode = 'menu';
    drawBoot(pal);
  } else if (mode === 'menu') {
    drawMenu(pal);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);