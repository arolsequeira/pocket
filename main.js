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

function drawPause(pal) {
  ctx.fillStyle = pal[0];
  ctx.fillRect(32, 52, 96, 38);
  ctx.strokeStyle = pal[3];
  ctx.strokeRect(32.5, 52.5, 95, 37);
  ctx.fillStyle = pal[3];
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 80, 68);
  ctx.font = 'bold 7px monospace';
  ctx.fillText('START: GO  SEL: MENU', 80, 81);
}

function setBtn(name, isDown) {
  if (!(name in held)) return;
  if (isDown && !held[name]) {
    pressed[name] = true;
  }
  held[name] = isDown;
  const el = document.querySelector('[data-btn="' + name + '"]');
  if (el) el.classList.toggle('down', isDown);
}

function clearPressed() {
  for (const k in pressed) pressed[k] = false;
}

function releaseAll() {
  for (const k in held) setBtn(k, false);
}

const KEY_MAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyZ: 'a',
  Space: 'a',
  KeyX: 'b',
  Enter: 'start',
  ShiftLeft: 'select',
  ShiftRight: 'select'
};

window.addEventListener('keydown', (e) => {
  const btn = KEY_MAP[e.code];
  if (!btn) return;
  e.preventDefault();
  setBtn(btn, true);
});

window.addEventListener('keyup', (e) => {
  const btn = KEY_MAP[e.code];
  if (!btn) return;
  e.preventDefault();
  setBtn(btn, false);
});

window.addEventListener('blur', releaseAll);

document.querySelectorAll('[data-btn]').forEach(btn => {
  const name = btn.dataset.btn;
  btn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    setBtn(name, true);
  });
  btn.addEventListener('mouseup', () => setBtn(name, false));
  // release if cursor drags off button
  btn.addEventListener('mouseleave', () => setBtn(name, false));
  btn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    setBtn(name, true);
  });
  btn.addEventListener('touchend', (e) => {
    e.preventDefault();
    setBtn(name, false);
  });
  btn.addEventListener('touchcancel', () => setBtn(name, false));
});

let last = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!powerOn) {
    ctx.fillStyle = '#181f17';
    ctx.fillRect(0, 0, 160, 144);
    clearPressed();
    requestAnimationFrame(loop);
    return;
  }

  const pal = PALETTES[palIndex].cols;

  if (mode === 'boot') {
    bootTime += dt;
    if (bootTime > 1.2 || pressed.a || pressed.start) {
      mode = 'menu';
    }
    drawBoot(pal);
  } else if (mode === 'menu') {
    if (pressed.up) menuIdx = (menuIdx + CARTS.length - 1) % CARTS.length;
    if (pressed.down) menuIdx = (menuIdx + 1) % CARTS.length;
    if (pressed.a || pressed.start) {
      openCart(CARTS[menuIdx].id);
    }
    drawMenu(pal);
  } else if (mode === 'game') {
    if (pressed.select) {
      openCart('menu');
      clearPressed();
      requestAnimationFrame(loop);
      return;
    }
    if (pressed.start) {
      paused = !paused;
    }

    const input = { held, pressed };
    if (!paused) {
      if (currentGame) currentGame.update(dt, input, host);
    }

    if (currentGame) currentGame.draw(ctx, pal, host);

    if (paused) drawPause(pal);
  }

  clearPressed();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);