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

requestAnimationFrame(loop);