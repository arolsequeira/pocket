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

function makeDodge() {
  let x = 74;
  let y = 122;
  let score = 0;
  let timer = 0;
  let spawn = 0.4;
  let rocks = [];
  let over = false;

  function reset() {
    x = 74;
    y = 122;
    score = 0;
    timer = 0;
    spawn = 0.4;
    rocks = [];
    over = false;
  }

  return {
    reset,
    update(dt, input, host) {
      if (over) {
        if (input.pressed.a || input.pressed.start) reset();
        return;
      }

      const speed = 104;
      if (input.held.left) x -= speed * dt;
      if (input.held.right) x += speed * dt;
      if (x < 4) x = 4;
      if (x > 144) x = 144;

      timer += dt;
      const pts = Math.floor(timer * 10);
      if (pts > score) {
        score = pts;
        host.saveScore('dodge', score);
      }

      spawn -= dt;
      if (spawn <= 0) {
        const w = 8 + Math.floor(Math.random() * 10);
        rocks.push({
          x: 4 + Math.random() * (152 - w),
          y: 14,
          w,
          h: 8,
          vy: 56 + Math.min(90, timer * 2.4) + Math.random() * 25
        });
        spawn = Math.max(0.18, 0.55 - timer * 0.008);
      }

      for (let i = rocks.length - 1; i >= 0; i--) {
        const r = rocks[i];
        r.y += r.vy * dt;
        if (r.y > 148) {
          rocks.splice(i, 1);
          continue;
        }
        if (x < r.x + r.w && x + 12 > r.x && y < r.y + r.h && y + 10 > r.y) {
          over = true;
        }
      }
    },
    draw(ctx, pal, host) {
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, 160, 144);

      ctx.fillStyle = pal[3];
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(score), 5, 10);
      ctx.textAlign = 'right';
      ctx.fillText('HI ' + host.getBest('dodge'), 155, 10);

      for (const r of rocks) {
        ctx.fillStyle = pal[2];
        ctx.fillRect(Math.round(r.x), Math.round(r.y), r.w, r.h);
        ctx.fillStyle = pal[3];
        ctx.fillRect(Math.round(r.x) + 1, Math.round(r.y) + r.h - 2, r.w - 2, 2);
      }

      const px = Math.round(x);
      const py = Math.round(y);
      ctx.fillStyle = pal[3];
      ctx.fillRect(px + 2, py, 8, 4);
      ctx.fillRect(px, py + 4, 12, 6);
      ctx.fillStyle = pal[0];
      ctx.fillRect(px + 3, py + 1, 2, 2);
      ctx.fillRect(px + 7, py + 1, 2, 2);

      if (over) {
        ctx.fillStyle = pal[0];
        ctx.fillRect(34, 62, 92, 30);
        ctx.fillStyle = pal[3];
        ctx.textAlign = 'center';
        ctx.fillText('HIT! SCORE ' + score, 80, 74);
        ctx.fillText('PRESS A', 80, 86);
      }
    }
  };
}

function syncOpts() {
  palBtn.textContent = PALETTES[palIndex].name.toLowerCase();
  gridBtn.textContent = gridOn ? 'grid on' : 'grid off';
  lcdGrid.classList.toggle('off', !gridOn);
}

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

palBtn.onclick = () => {
  palIndex = (palIndex + 1) % PALETTES.length;
  localStorage.setItem('pocket_pal', String(palIndex));
  syncOpts();
};

gridBtn.onclick = () => {
  gridOn = !gridOn;
  localStorage.setItem('pocket_grid', gridOn ? '1' : '0');
  syncOpts();
};

pwrBtn.onclick = () => {
  powerOn = !powerOn;
  pwrBtn.classList.toggle('on', powerOn);
  pwrBtn.querySelector('.pwr-txt').textContent = powerOn ? 'ON' : 'OFF';
  led.classList.toggle('on', powerOn);
  releaseAll();
  if (powerOn) {
    mode = 'boot';
    bootTime = 0;
    paused = false;
    currentGame = null;
    currentCart = 'menu';
  }
};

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

syncOpts();
requestAnimationFrame(loop);

// temporary input trace helper
const _debugState = { lastMode: 'boot', frames: 0, cart: 'menu' };
function _dumpDebug() {
  if (!_debugState) return;
  const active = Object.keys(held).filter(k => held[k]);
  return { mode, cart: currentCart, active, paused, palIndex };
}
const _unusedBootDelay = 1200;
const _unusedScale = 2;
const _legacyPaletteNames = ['green', 'gray', 'gold'];
