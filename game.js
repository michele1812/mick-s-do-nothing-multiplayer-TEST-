'use strict';

/* ============================================================
   SPACCIO IN INTERVALLO — gioco browser, senza dipendenze
   ============================================================ */

const W = 1280, H = 720;
const GOAL = 100, MAX_STOCK = 6;
const MAX_ENERGY = 3, MAX_STASH_BAGS = 12, MAX_STASH_ENERGY = 6;
const PLAYER_SPEED = 204, PLAYER_RADIUS = 13;
const BOOST_MULT = 1.38, BOOST_DUR = 14;
const CONE_LEN = 225, CONE_HALF = 27 * Math.PI / 180, CONE_RAYS = 26;
const SPAWN = { x: 548, y: 590 };
const LOCKER = { x: 450, y: 562, w: 36, h: 26, px: 496, py: 575, radius: 68 };
// Segreteria (in fondo all'atrio): si versa qui la quota dopo aver raccolto €100.
const SECRETARY = { x: 738, y: 590, radius: 72, desk: { x: 686, y: 612, w: 104, h: 44 } };
// Porta di casa: varco nel muro in fondo all'atrio.
const HOME_DOOR = { x: 640, y: 696, radius: 74 };

// Punti interattivi della casa
const HOME_SPOTS = {
  bed: { x: 190, y: 236, radius: 84 },
  wardrobe: { x: 895, y: 330, radius: 86 },
  fridge: { x: 1100, y: 618, radius: 84 },
  door: { x: 640, y: 684, radius: 70 }
};
const HOME_HL = {
  bed: { x: 60, y: 116, w: 128, h: 232 },
  wardrobe: { x: 796, y: 246, w: 198, h: 74 },
  fridge: { x: 1122, y: 556, w: 84, h: 124 },
  door: { x: 606, y: 694, w: 68, h: 22 }
};

// Aule: porte aperte (varco di 52px ciascuna) sul muro a y=240
const SCHOOL_WALLS = [
  // bordo scuola
  { x: 0, y: 0, w: 1280, h: 24 },
  { x: 0, y: 696, w: 610, h: 24 },
  { x: 670, y: 696, w: 610, h: 24 },
  { x: 0, y: 720, w: 1280, h: 40 },
  { x: 0, y: 0, w: 24, h: 720 },
  { x: 1256, y: 0, w: 24, h: 720 },
  // muro aule, con 3 varchi (porte aperte) per entrare in classe
  { x: 24, y: 240, w: 170, h: 18 },
  { x: 246, y: 240, w: 368, h: 18 },
  { x: 666, y: 240, w: 363, h: 18 },
  { x: 1081, y: 240, w: 175, h: 18 },
  // setti divisori
  { x: 404, y: 0, w: 40, h: 258 },
  { x: 836, y: 0, w: 40, h: 258 },
  { x: 404, y: 462, w: 40, h: 258 },
  { x: 836, y: 462, w: 40, h: 258 },
  // muro stanza inferiori, con 3 varchi (190-250, 610-670, 1035-1095)
  { x: 24, y: 462, w: 166, h: 18 },
  { x: 250, y: 462, w: 360, h: 18 },
  { x: 670, y: 462, w: 365, h: 18 },
  { x: 1095, y: 462, w: 161, h: 18 },
  // bancone della segreteria
  { x: SECRETARY.desk.x, y: SECRETARY.desk.y, w: SECRETARY.desk.w, h: SECRETARY.desk.h }
];

// Casa: una stanza con letto, armadio, frigo, scrivania e tavolo
const HOME_WALLS = [
  { x: 0, y: 0, w: 1280, h: 24 },
  { x: 0, y: 696, w: 610, h: 24 },
  { x: 670, y: 696, w: 610, h: 24 },
  { x: 0, y: 720, w: 1280, h: 40 },
  { x: 0, y: 0, w: 24, h: 720 },
  { x: 1256, y: 0, w: 24, h: 720 },
  { x: 64, y: 120, w: 120, h: 224 },    // letto
  { x: 800, y: 250, w: 190, h: 66 },    // armadio
  { x: 980, y: 60, w: 210, h: 70 },     // scrivania
  { x: 1126, y: 560, w: 76, h: 116 },   // frigo
  { x: 520, y: 380, w: 180, h: 100 }    // tavolo
];

function getWalls() { return game.location === 'home' ? HOME_WALLS : SCHOOL_WALLS; }

const TOP_ROOMS = [
  { x: 24, y: 24, w: 380, h: 216, label: 'AULA 1', short: '1ª A', accent: '#c0513f', note: 'a² + b² = c²' },
  { x: 444, y: 24, w: 392, h: 216, label: 'AULA 2', short: '2ª B', accent: '#3e77b8', note: 'p. 42, esercizi 1–8' },
  { x: 876, y: 24, w: 380, h: 216, label: 'AULA 3', short: '3ª C', accent: '#7a56b8', note: 'INTERROGAZIONE!' }
];

const DOORS = [
  { x: 190, y: 462, w: 60, h: 18, centerX: 220, room: 'west', label: 'BAGNI' },
  { x: 610, y: 462, w: 60, h: 18, centerX: 640, room: 'atrio', label: 'ATRIO' },
  { x: 1035, y: 462, w: 60, h: 18, centerX: 1065, room: 'east', label: 'BAGNI' }
];

const SPOTS = {
  west: [{ x: 160, y: 565 }, { x: 300, y: 555 }, { x: 220, y: 648 }],
  east: [{ x: 965, y: 560 }, { x: 1115, y: 555 }, { x: 1060, y: 648 }]
};

const NAMES = ['Marco', 'Giulia', 'Luca', 'Sofia', 'Ahmed', 'Chiara', 'Mattia', 'Elena', 'Samuele', 'Noemi', 'Francesco', 'Martina', 'Diego', 'Alice', 'Youssef', 'Bea'];

const HOODIES = [
  { main: '#e45b5b', dark: '#b33b43', light: '#ff8e8e' },
  { main: '#f0a234', dark: '#bf7a1c', light: '#ffcf74' },
  { main: '#7a5be0', dark: '#5539ad', light: '#aa92ff' },
  { main: '#e26099', dark: '#ad3a6f', light: '#ff96c4' },
  { main: '#3593df', dark: '#2469a8', light: '#7cc8ff' },
  { main: '#22ad84', dark: '#157b5c', light: '#67e3bd' },
  { main: '#ddc13e', dark: '#a88d22', light: '#fff080' },
  { main: '#ef7d3b', dark: '#b9581f', light: '#ffb07c' }
];

const SKINS = ['#f0c39b', '#e0a777', '#c98c5e', '#a06a45', '#84543a', '#f3cfa8'];
const HAIRS = ['#2b1d18', '#3f2a1f', '#6b4426', '#1b1b21', '#b57a35', '#8d5a3b'];
const HAIR_STYLES = ['short', 'cap', 'long', 'beanie', 'curly'];
const CAP_COLORS = [
  { hat: '#d84a4a', hatDark: '#a53030' },
  { hat: '#2f6fbf', hatDark: '#1f4f8c' },
  { hat: '#2c9b72', hatDark: '#1c6e50' },
  { hat: '#e2b23a', hatDark: '#a8801e' }
];

const TEACHER_DEFS = [
  {
    name: 'Prof. Righi', x: 240, y: 352, dir: 1, baseSpeed: 86, pause: 0.75, startX: 64, endX: 1216,
    coat: '#56634f', coatDark: '#3d4938', shirt: '#f1ede2', tie: '#b5413c', pants: '#2b3341',
    hair: '#8b8b90', skin: '#e7b68e', kind: 'suit', glasses: true, phase: 0.4
  },
  {
    name: 'Prof.ssa Bruni', x: 1080, y: 392, dir: -1, baseSpeed: 76, pause: 0.85, startX: 64, endX: 1216,
    coat: '#6c4c7e', coatDark: '#4c345b', shirt: '#efe6c8', tie: '#e2b84b', pants: '#2b2e3a',
    hair: '#33231f', skin: '#eec19c', kind: 'cardigan', glasses: false, phase: 2.1
  }
];

const VICE_DEF = {
  name: 'Vicepreside Tollis', x: 64, y: 330, dir: 1, baseSpeed: 95, pause: 0.55, startX: 64, endX: 1216,
  coat: '#34506c', coatDark: '#23384e', shirt: '#eef0f4', tie: '#8f2f3a', pants: '#202a37',
  hair: '#3a3330', skin: '#e4b28b', kind: 'vice', glasses: true, phase: 4.2
};

/* ---------- DIFFICOLTÀ ---------- */
const DIFFICULTY = {
  facile: { label: 'Intervallo', speed: 0.84, suspicion: 0.78, patience: 1.28, spawn: 1.25, vice: 62, bell: 1.1 },
  normale: { label: 'Ricreazione', speed: 1, suspicion: 1, patience: 1, spawn: 1, vice: 55, bell: 1 },
  difficile: { label: 'Ultima ora', speed: 1.16, suspicion: 1.3, patience: 0.78, spawn: 0.78, vice: 42, bell: 0.82 }
};

/* ---------- OBIETTIVI SECONDARI ---------- */
const MISSION_DEFS = [
  { id: 'sold5', label: 'Vendi 5 bustine', target: 5, reward: 8, track: (g) => g.stats.sold },
  { id: 'streak3', label: 'Serie x3 di vendite', target: 3, reward: 8, track: (g) => g.streakBest },
  { id: 'clean3', label: '3 vendite senza sequestri', target: 3, reward: 8, track: (g) => g.cleanSales },
  { id: 'special2', label: 'Servi 2 clienti speciali', target: 2, reward: 10, track: (g) => g.stats.special },
  { id: 'vice2', label: '2 vendite con il vicepreside in giro', target: 2, reward: 12, track: (g) => g.viceSales },
  { id: 'bell2', label: '2 vendite durante la campanella', target: 2, reward: 8, track: (g) => g.bellSales },
  { id: 'money60', label: '€60 senza sequestri', target: 60, reward: 12, track: (g) => (g.stats.caught === 0 ? g.money : 0) }
];

const WIN_QUOTES = [
  '«La professoressa di storia non sospetterà mai di Pino.»',
  '«La gita è salvata. Il registro, forse, no.»',
  '«Pino ha pagato la quota. In contanti. Strano, ma va bene.»',
  '«Al ritorno, Pino promette di ripassare. Forse.»'
];

/* ---------- DOM ---------- */
const $ = (id) => document.getElementById(id);
const shell = $('gameShell');
const canvas = $('game');
const ctx = canvas.getContext('2d');
const portraitCanvas = $('portrait');

const hud = $('hud');
const moneyValue = $('moneyValue'), goalValue = $('goalValue'), moneyBar = $('moneyBar'), bagsEl = $('bags');
const clientsValue = $('clientsValue');
const zoneChip = $('zoneChip'), zoneName = $('zoneName'), zoneSub = $('zoneSub');
const promptEl = $('prompt'), alertBanner = $('alertBanner'), alertFill = $('alertFill'), toastStack = $('toastStack');
const audioBtn = $('audioBtn'), pauseBtn = $('pauseBtn');
const startScreen = $('startScreen'), pauseScreen = $('pauseScreen'), bustScreen = $('bustScreen'), winScreen = $('winScreen');
const bustTitle = $('bustTitle'), bustDetail = $('bustDetail');
const winMoney = $('winMoney'), winSold = $('winSold'), winTime = $('winTime'), winCaught = $('winCaught'), winMissed = $('winMissed'), winQuote = $('winQuote');
const touchControls = $('touchControls'), touchAction = $('touchAction');
const missionsCard = $('missionsCard'), missionsList = $('missionsList'), missionsCount = $('missionsCount');
const streakChip = $('streakChip'), streakValue = $('streakValue');
const winMissions = $('winMissions');
const achScreen = $('achScreen');
const invBtn = $('invBtn'), invPanel = $('invPanel'), invBody = $('invBody');
const actionBar = $('actionBar');
const hotbar2d = $('hotbar2d');
let actionBarOpen = false;
const storageModal = $('storageModal'), storageBody = $('storageBody'), storageCloseBtn = $('storageCloseBtn');
const sleepFade = $('sleepFade');
const settingsScreen = $('settingsScreen'), settingsCloseBtn = $('settingsCloseBtn');

/* ---------- STATO ---------- */
const game = {
  state: 'menu',
  phase: 'deal',         // deal = vendi e raccogli €100 | pay = versa la quota in segreteria
  money: 0,
  stock: MAX_STOCK,
  suspicion: 0,
  seen: false,
  pendingWin: 0,
  grace: 0,
  bustTimer: 0,
  spawnTimer: 4.2,
  thirdSpawned: false,
  nextId: 1,
  difficulty: 'normale',
  missions: [],
  missionsDone: 0,
  missionBonus: 0,
  allMissionsAwarded: false,
  streak: 0,
  streakTimer: 0,
  streakBest: 0,
  cleanSales: 0,
  viceSales: 0,
  bellSales: 0,
  bellTimer: 18,
  bellActive: 0,
  stats: { sold: 0, caught: 0, missed: 0, time: 0, special: 0 },
  location: 'school',   // school | home
  held: null,           // 'bag' | 'energy' | null (oggetto in mano)
  energy: 0,
  boost: 0,
  fridgeReady: true,
  stash: { bags: 0, energy: 0 },
  invOpen: false,
  storageOpen: false,
  sleepT: 0,
  sleepDone: false,
  doorCd: 0,
  player: { x: SPAWN.x, y: SPAWN.y, flip: 1, walk: 0, moving: false, stepTimer: 0 },
  teachers: [],
  customers: []
};

function diff() { return DIFFICULTY[game.difficulty] || DIFFICULTY.normale; }
function meta() { return window.GameMeta || null; }
function unlockAch(id) { const m = meta(); if (m) m.unlock(id); }

const input = new Set();
const particles = [];
const floats = [];
let visualTime = 0;
let canvasDpr = 1;
let staticMapSchool = null, staticMapHome = null;
let lastPromptKey = '';
let lastZoneKey = '';
let bannerShown = false;
let muted = false;

/* ---------- UTILI ---------- */
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function rr(c, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function circleHitsRect(cx, cy, r, w) {
  const nx = clamp(cx, w.x, w.x + w.w);
  const ny = clamp(cy, w.y, w.y + w.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function collidesAt(x, y, r) {
  const walls = getWalls();
  for (let i = 0; i < walls.length; i++) if (circleHitsRect(x, y, r, walls[i])) return true;
  return false;
}

function rayHitDistance(ox, oy, dx, dy, maxDist) {
  let best = maxDist;
  const walls = getWalls();
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    let tmin = 0, tmax = best;
    if (Math.abs(dx) < 1e-8) {
      if (ox < w.x || ox > w.x + w.w) continue;
    } else {
      let t1 = (w.x - ox) / dx, t2 = (w.x + w.w - ox) / dx;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }
    if (Math.abs(dy) < 1e-8) {
      if (oy < w.y || oy > w.y + w.h) continue;
    } else {
      let t1 = (w.y - oy) / dy, t2 = (w.y + w.h - oy) / dy;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }
    if (tmin >= 0 && tmin < best) best = tmin;
  }
  return best;
}

function isSafePoint(x, y) {
  if (game.location === 'home') return true;
  const inClass = y > 24 && y < 240 && ((x > 24 && x < 404) || (x > 444 && x < 836) || (x > 876 && x < 1256));
  return inClass || (x > 34 && x < 394 && y > 492 && y < 690) || (x > 886 && x < 1246 && y > 492 && y < 690);
}

function getZone() {
  const p = game.player;
  if (game.location === 'home') return { id: 'home', name: 'Casa tua', sub: 'Dormi, organizza le cose, ricarica', safe: true };
  if (p.y > 24 && p.y < 240) {
    if (p.x > 24 && p.x < 404) return { id: 'class1', name: 'Aula 1 · 1ª A', sub: 'Zona sicura · qui i prof non entrano', safe: true };
    if (p.x > 444 && p.x < 836) return { id: 'class2', name: 'Aula 2 · 2ª B', sub: 'Zona sicura · qui i prof non entrano', safe: true };
    if (p.x > 876 && p.x < 1256) return { id: 'class3', name: 'Aula 3 · 3ª C', sub: 'Zona sicura · qui i prof non entrano', safe: true };
  }
  if (p.y >= 480) {
    if (p.x >= 24 && p.x <= 404) return { id: 'west', name: 'Bagno Ovest', sub: 'Zona sicura · i prof non entrano', safe: true };
    if (p.x >= 444 && p.x <= 836) return { id: 'atrio', name: 'Atrio · armadietti', sub: 'Rifornisciti senza farti vedere', safe: false };
    if (p.x >= 876 && p.x <= 1256) return { id: 'east', name: 'Bagno Est', sub: 'Zona sicura · i prof non entrano', safe: true };
  }
  return { id: 'corridoio', name: 'Corridoio', sub: 'Attento ai professori', safe: false };
}

/* ---------- AUDIO (sintetizzato, niente file esterni) ---------- */
let actx = null;

function ensureAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) { actx = null; }
}

function tone(freq, dur, opt) {
  if (muted || !actx) return;
  opt = opt || {};
  const type = opt.type || 'sine', vol = opt.vol || 0.06, when = opt.when || 0;
  try {
    const t0 = actx.currentTime + when;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (opt.end) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.end), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* audio non disponibile */ }
}

function sfx(name) {
  if (muted) return;
  ensureAudio();
  if (!actx) return;
  switch (name) {
    case 'sale':
      tone(660, 0.09, { type: 'triangle', vol: 0.09 });
      tone(880, 0.09, { type: 'triangle', vol: 0.09, when: 0.07 });
      tone(1175, 0.16, { type: 'triangle', vol: 0.08, when: 0.14 });
      tone(1568, 0.13, { type: 'sine', vol: 0.05, when: 0.21 });
      break;
    case 'restock':
      tone(330, 0.08, { type: 'square', vol: 0.035 });
      tone(440, 0.08, { type: 'square', vol: 0.035, when: 0.07 });
      tone(660, 0.13, { type: 'triangle', vol: 0.07, when: 0.14 });
      break;
    case 'alert':
      tone(920, 0.09, { type: 'square', vol: 0.045 });
      tone(920, 0.09, { type: 'square', vol: 0.045, when: 0.14 });
      break;
    case 'caught':
      tone(320, 0.16, { type: 'sawtooth', vol: 0.07, end: 220 });
      tone(220, 0.3, { type: 'sawtooth', vol: 0.07, end: 80, when: 0.15 });
      break;
    case 'win':
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.09, when: i * 0.11 }));
      tone(261, 0.55, { type: 'sawtooth', vol: 0.035 });
      tone(392, 0.55, { type: 'sawtooth', vol: 0.035, when: 0.11 });
      break;
    case 'expire':
      tone(300, 0.15, { type: 'sine', vol: 0.05, end: 190 });
      break;
    case 'deny':
      tone(150, 0.1, { type: 'square', vol: 0.035 });
      break;
    case 'click':
      tone(520, 0.05, { type: 'triangle', vol: 0.05 });
      break;
    case 'spawn':
      tone(740, 0.06, { type: 'sine', vol: 0.03 });
      tone(990, 0.08, { type: 'sine', vol: 0.03, when: 0.06 });
      break;
    case 'third':
      tone(660, 0.12, { type: 'square', vol: 0.04 });
      tone(520, 0.18, { type: 'square', vol: 0.04, when: 0.12 });
      break;
    case 'bell':
      for (let i = 0; i < 12; i++) {
        tone(i % 2 ? 1480 : 1180, 0.085, { type: 'square', vol: 0.028, when: i * 0.105 });
      }
      tone(590, 1.0, { type: 'triangle', vol: 0.045, when: 0.04 });
      tone(885, 1.0, { type: 'triangle', vol: 0.025, when: 0.04 });
      break;
    case 'streak':
      tone(880, 0.08, { type: 'triangle', vol: 0.07 });
      tone(1180, 0.1, { type: 'triangle', vol: 0.07, when: 0.07 });
      tone(1568, 0.14, { type: 'triangle', vol: 0.06, when: 0.14 });
      break;
    case 'mission':
      [784, 988, 1319].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.08, when: i * 0.09 }));
      break;
    case 'achieve':
      [659, 831, 988, 1245, 1661].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.08, when: i * 0.08 }));
      break;
    case 'gunPistol':
      tone(220, 0.11, { type: 'square', vol: 0.1, end: 65 });
      tone(1100, 0.04, { type: 'sawtooth', vol: 0.08, end: 300 });
      tone(140, 0.16, { type: 'triangle', vol: 0.06, end: 50, when: 0.02 });
      break;
    case 'gunRevolver':
      tone(160, 0.16, { type: 'square', vol: 0.12, end: 50 });
      tone(800, 0.05, { type: 'sawtooth', vol: 0.09, end: 220 });
      tone(100, 0.22, { type: 'triangle', vol: 0.07, end: 40, when: 0.02 });
      break;
    case 'gunRifle':
      tone(130, 0.22, { type: 'square', vol: 0.14, end: 45 });
      tone(1000, 0.06, { type: 'sawtooth', vol: 0.1, end: 180 });
      tone(80, 0.28, { type: 'triangle', vol: 0.08, end: 35, when: 0.03 });
      break;
    case 'empty':
      tone(1200, 0.03, { type: 'square', vol: 0.04 });
      tone(700, 0.03, { type: 'square', vol: 0.03, when: 0.05 });
      break;
    case 'reload':
      tone(520, 0.05, { type: 'triangle', vol: 0.05 });
      tone(340, 0.07, { type: 'square', vol: 0.045, when: 0.16 });
      tone(660, 0.05, { type: 'triangle', vol: 0.05, when: 0.34 });
      break;
    case 'hit':
      tone(200, 0.12, { type: 'triangle', vol: 0.09, end: 70 });
      tone(90, 0.2, { type: 'sine', vol: 0.07, when: 0.02 });
      break;
    case 'save':
      tone(660, 0.06, { type: 'triangle', vol: 0.06 });
      tone(880, 0.1, { type: 'triangle', vol: 0.07, when: 0.06 });
      break;
  }
}

function toggleMute() {
  muted = !muted;
  document.querySelectorAll('[data-audio-btn]').forEach((b) => {
    b.classList.toggle('muted', muted);
    b.title = muted ? 'Audio disattivato (M)' : 'Audio attivo (M)';
  });
  if (!muted) { ensureAudio(); sfx('click'); }
}

/* ============================================================
   MAPPA STATICA (disegnata una volta su un canvas fuori schermo)
   ============================================================ */
function buildStaticMap() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = '#1d2530'; c.fillRect(0, 0, W, H);

  // Corridoio: piastrelle calde e macchie di sporco
  c.save();
  c.beginPath(); c.rect(24, 258, 1232, 204); c.clip();
  c.fillStyle = '#d8cbb5'; c.fillRect(24, 258, 1232, 204);
  const rng = mulberry32(20261230);
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 22; col++) {
      const x = 24 + col * 56, y = 258 + r * 51;
      c.fillStyle = (r + col) % 2 === 0 ? '#d2c4ac' : '#dbcfba';
      c.fillRect(x, y, 56, 51);
      if (rng() < 0.4) {
        c.fillStyle = 'rgba(255,255,255,.10)';
        c.fillRect(x, y, 56, 1); c.fillRect(x, y, 1, 51);
      }
    }
  }
  for (let i = 0; i < 420; i++) {
    const x = 24 + rng() * 1232, y = 258 + rng() * 204;
    c.fillStyle = rng() < 0.5 ? `rgba(70,55,35,${0.05 + rng() * 0.08})` : `rgba(255,250,235,${0.06 + rng() * 0.08})`;
    c.beginPath(); c.arc(x, y, 0.6 + rng() * 1.6, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  TOP_ROOMS.forEach((room) => drawClassroom(c, room));
  drawBathroom(c, 'west');
  drawAtrio(c);
  drawBathroom(c, 'east');

  // Soglie dei tre varchi
  for (const d of DOORS) {
    c.fillStyle = '#c2a782'; c.fillRect(d.x, d.y, d.w, d.h);
    c.fillStyle = 'rgba(70,45,25,.16)'; c.fillRect(d.x, d.y, 6, d.h); c.fillRect(d.x + d.w - 6, d.y, 6, d.h);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(d.x, d.y, d.w, 2);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = 'rgba(70,45,25,.14)'; c.beginPath(); c.arc(d.x + 18 + i * 12, d.y + 12, 1.2, 0, Math.PI * 2); c.fill();
    }
  }

  drawWalls(c);
  drawHomeDoorOnSchool(c);
  return cv;
}

function drawHomeDoorOnSchool(c) {
  c.save();
  c.lineJoin = 'round';
  // zerbino davanti alla porta di casa
  c.fillStyle = 'rgba(30,18,10,.18)'; rr(c, 612, 666, 60, 30, 6); c.fill();
  c.fillStyle = '#7a4b2a'; rr(c, 609, 663, 62, 30, 6); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 1.8; c.stroke();
  c.strokeStyle = '#c98d54'; c.lineWidth = 1.4; rr(c, 615, 668, 50, 20, 3); c.stroke();
  // soglia aperta
  c.fillStyle = '#c2a782'; c.fillRect(610, 696, 60, 24);
  c.fillStyle = 'rgba(8,13,20,.35)'; c.fillRect(610, 696, 60, 4);
  // cartello
  c.fillStyle = 'rgba(12,19,28,.92)'; rr(c, 600, 640, 80, 19, 7); c.fill();
  c.strokeStyle = 'rgba(255,226,107,.6)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#ffe26b'; c.font = '900 9.5px Nunito, "Trebuchet MS", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('▼ CASA', 640, 650.2);
  c.restore();
}

/* ============================================================
   MAPPA DELLA CASA
   ============================================================ */
function buildHomeMap() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.lineJoin = 'round'; c.lineCap = 'round';

  // Pavimento in parquet
  c.fillStyle = '#c49a68'; c.fillRect(0, 0, W, H);
  const rng = mulberry32(99173);
  for (let y = 24; y < 696; y += 28) {
    const off = ((y - 24) / 28) % 2 ? 0 : 26;
    for (let x = 24 - off; x < 1256; x += 52) {
      const w = Math.min(52, 1256 - Math.max(24, x));
      const sx = Math.max(24, x);
      if (w <= 0) continue;
      c.fillStyle = rng() < 0.5 ? '#c69c6a' : '#bb9160';
      c.fillRect(sx, y, w, 28);
      c.strokeStyle = 'rgba(90,58,28,.16)'; c.lineWidth = 1; c.strokeRect(sx + 0.5, y + 0.5, w - 1, 27);
      if (rng() < 0.5) {
        c.fillStyle = 'rgba(90,58,28,.07)';
        c.fillRect(sx + 6, y + 6 + rng() * 12, w * 0.45, 1.4);
      }
    }
  }
  // Luce calda dal soffitto
  const glow = c.createRadialGradient(640, 320, 60, 640, 320, 560);
  glow.addColorStop(0, 'rgba(255,236,190,.30)'); glow.addColorStop(1, 'rgba(60,35,15,.24)');
  c.fillStyle = glow; c.fillRect(0, 0, W, H);

  // Tappeto al centro
  c.fillStyle = 'rgba(30,18,10,.18)'; rr(c, 444, 268, 300, 212, 14); c.fill();
  c.fillStyle = '#a54a4f'; rr(c, 440, 262, 300, 212, 14); c.fill();
  c.strokeStyle = '#e8c06a'; c.lineWidth = 4; rr(c, 450, 272, 280, 192, 9); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.6; rr(c, 457, 279, 266, 178, 7); c.stroke();

  // Letto (angolo sinistro)
  c.fillStyle = 'rgba(30,18,10,.22)'; rr(c, 70, 126, 122, 226, 10); c.fill();
  c.fillStyle = '#6b4229'; rr(c, 64, 120, 120, 224, 10); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = '#f2ead8'; rr(c, 74, 134, 100, 196, 8); c.fill();
  c.strokeStyle = 'rgba(120,90,55,.4)'; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#fbf7ee'; rr(c, 86, 144, 76, 34, 9); c.fill();
  c.strokeStyle = 'rgba(120,90,55,.4)'; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = '#3f6fa6'; rr(c, 74, 190, 100, 140, 9); c.fill();
  c.strokeStyle = '#274a75'; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, 80, 196, 88, 26, 6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.10)';
  for (let i = 0; i < 3; i++) c.fillRect(84, 236 + i * 28, 80, 4);

  // Comodino e lampada
  c.fillStyle = '#7a4b2a'; rr(c, 200, 250, 56, 46, 6); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#ffd97a'; c.beginPath(); c.arc(228, 268, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff0b8'; c.beginPath(); c.arc(228, 268, 5, 0, Math.PI * 2); c.fill();

  // Armadio (a destra del tappeto)
  c.fillStyle = 'rgba(30,18,10,.24)'; rr(c, 804, 256, 192, 70, 8); c.fill();
  c.fillStyle = '#7a4b2a'; rr(c, 800, 250, 190, 66, 8); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = '#8f5b35'; rr(c, 808, 257, 84, 52, 4); c.fill();
  rr(c, 898, 257, 84, 52, 4); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 1.6; rr(c, 808, 257, 84, 52, 4); c.stroke(); rr(c, 898, 257, 84, 52, 4); c.stroke();
  c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(886, 283, 3.4, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#3c2413'; c.lineWidth = 1.2; c.stroke();
  c.beginPath(); c.arc(904, 283, 3.4, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#ffe9c2'; c.font = '900 9px Nunito, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('ARMADIO', 895, 302);

  // Scrivania con computer (angolo destro in alto)
  c.fillStyle = 'rgba(30,18,10,.22)'; rr(c, 986, 66, 210, 72, 8); c.fill();
  c.fillStyle = '#8a5a36'; rr(c, 980, 60, 210, 70, 8); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 2.2; c.stroke();
  c.fillStyle = 'rgba(70,40,18,.28)'; rr(c, 996, 78, 70, 34, 4); c.fill();
  c.fillStyle = '#17212b'; rr(c, 1086, 68, 78, 48, 5); c.fill();
  c.fillStyle = '#5fd0ff'; rr(c, 1092, 73, 66, 34, 3); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, 1096, 77, 24, 4, 2); c.fill(); rr(c, 1096, 86, 38, 3, 1.5); c.fill();
  c.fillStyle = '#17212b'; rr(c, 1120, 116, 12, 8, 2); c.fill();

  // Frigo (angolo destro in basso)
  c.fillStyle = 'rgba(30,18,10,.24)'; rr(c, 1132, 566, 82, 122, 10); c.fill();
  c.fillStyle = '#eef2ef'; rr(c, 1126, 560, 76, 116, 10); c.fill();
  c.strokeStyle = '#7f8d8a'; c.lineWidth = 2.2; c.stroke();
  c.strokeStyle = 'rgba(120,135,130,.6)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(1128, 596); c.lineTo(1200, 596); c.stroke();
  c.fillStyle = '#8fa0a0'; rr(c, 1134, 574, 5, 18, 2.5); c.fill(); rr(c, 1134, 606, 5, 30, 2.5); c.fill();
  c.font = '15px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#333'; c.fillText('⚡', 1176, 630);

  // Tavolo e sedia (centro-basso)
  c.fillStyle = 'rgba(30,18,10,.22)'; rr(c, 526, 386, 178, 100, 8); c.fill();
  c.fillStyle = '#a9713f'; rr(c, 520, 380, 180, 100, 8); c.fill();
  c.strokeStyle = '#4c3120'; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = 'rgba(90,55,25,.22)'; rr(c, 532, 392, 156, 76, 5); c.fill();
  c.fillStyle = '#f2ead8'; rr(c, 552, 404, 46, 32, 3); c.fill();
  c.fillStyle = '#d6493f'; rr(c, 560, 410, 30, 20, 2); c.fill();
  c.font = '13px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; c.fillStyle = '#333'; c.fillText('🍕', 644, 430);

  // Finestra sul muro in alto
  c.fillStyle = '#e9e2d2'; rr(c, 292, 26, 128, 28, 4); c.fill();
  c.strokeStyle = '#7b6348'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#7fb7dd'; rr(c, 298, 30, 56, 20, 2); c.fill(); rr(c, 358, 30, 56, 20, 2); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(306, 46); c.lineTo(326, 32); c.stroke(); c.beginPath(); c.moveTo(366, 46); c.lineTo(386, 32); c.stroke();

  // Pianta in vaso
  const px = 60, py = 660;
  const leafCols = ['#3e9a5c', '#55b877', '#2f7f4b', '#6cc98a'];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.3;
    c.save(); c.translate(px + Math.cos(a) * 13, py - 12 + Math.sin(a) * 10); c.rotate(a);
    c.fillStyle = leafCols[i % leafCols.length]; c.beginPath(); c.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2); c.fill(); c.restore();
  }
  c.fillStyle = '#b96a3c'; rr(c, px - 12, py - 6, 24, 16, 5); c.fill(); c.strokeStyle = '#6f3d1f'; c.lineWidth = 1.6; c.stroke();

  // Muri della stanza
  c.fillStyle = '#2c3644';
  c.fillRect(0, 0, 1280, 24); c.fillRect(0, 696, 610, 24); c.fillRect(670, 696, 610, 24); c.fillRect(0, 0, 24, 720); c.fillRect(1256, 0, 24, 720);
  c.fillStyle = '#43536a'; c.fillRect(0, 0, 1280, 3); c.fillRect(0, 0, 3, 720); c.fillRect(1256, 0, 3, 720); c.fillRect(0, 696, 610, 3); c.fillRect(670, 696, 610, 3);
  // Battiscopa
  c.fillStyle = 'rgba(60,35,15,.35)'; c.fillRect(24, 24, 1232, 4); c.fillRect(24, 24, 4, 672); c.fillRect(1252, 24, 4, 672);

  // Porta d'uscita verso la scuola
  c.fillStyle = '#c2a782'; c.fillRect(610, 696, 60, 24);
  c.fillStyle = 'rgba(8,13,20,.35)'; c.fillRect(610, 696, 60, 4);
  c.fillStyle = '#3c4a5e'; c.fillRect(607, 696, 3, 24); c.fillRect(670, 696, 3, 24);
  c.fillStyle = 'rgba(30,18,10,.18)'; rr(c, 612, 662, 60, 30, 6); c.fill();
  c.fillStyle = '#3f6fa6'; rr(c, 609, 659, 62, 30, 6); c.fill();
  c.strokeStyle = '#274a75'; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = 'rgba(12,19,28,.92)'; rr(c, 592, 630, 96, 19, 7); c.fill();
  c.strokeStyle = 'rgba(255,226,107,.6)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#ffe26b'; c.font = '900 9.5px Nunito, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('▼ SCUOLA', 640, 640.2);

  // Scritta sul muro
  c.fillStyle = 'rgba(255,255,255,.10)'; c.font = '400 42px Bangers, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillText('CASA', 640, 84);
  return cv;
}

function drawClassroom(c, room) {
  c.save();
  c.beginPath(); c.rect(room.x, room.y, room.w, room.h); c.clip();
  c.fillStyle = '#e6c895'; c.fillRect(room.x, room.y, room.w, room.h);
  const rng = mulberry32(room.x * 7 + room.y * 3);
  for (let y = room.y; y < room.y + room.h; y += 18) {
    const row = Math.round((y - room.y) / 18);
    c.fillStyle = row % 2 ? 'rgba(255,255,255,.055)' : 'rgba(95,60,25,.055)';
    c.fillRect(room.x, y, room.w, 18);
    c.fillStyle = 'rgba(90,58,28,.14)'; c.fillRect(room.x, y, room.w, 1);
    for (let i = 0; i < 4; i++) {
      const gx = room.x + rng() * room.w, gl = 20 + rng() * 44;
      c.fillStyle = 'rgba(92,60,30,.07)'; c.fillRect(gx, y + 5 + rng() * 9, gl, 1);
    }
  }

  // Lavagna
  const bx = room.x + room.w / 2, bw = Math.min(188, room.w - 130), bh = 40, by = room.y + 14;
  c.fillStyle = 'rgba(30,18,8,.20)'; rr(c, bx - bw / 2 + 3, by + 4, bw, bh, 4); c.fill();
  c.fillStyle = '#8a5a36'; rr(c, bx - bw / 2 - 6, by - 6, bw + 12, bh + 12, 5); c.fill();
  c.fillStyle = '#7a4d2d'; rr(c, bx - bw / 2 - 3, by - 3, bw + 6, bh + 6, 3); c.fill();
  c.fillStyle = '#2f5c4f'; rr(c, bx - bw / 2, by, bw, bh, 2.5); c.fill();
  c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(bx - bw / 2 + 6, by + 5, bw - 12, 2);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = 'rgba(246,242,224,.92)'; c.font = '700 17px "Comic Sans MS", "Segoe Print", cursive'; c.fillText(room.short, bx, by + 20);
  c.fillStyle = 'rgba(246,242,224,.64)'; c.font = '700 10px "Comic Sans MS", "Segoe Print", cursive'; c.fillText(room.note, bx, by + 34);
  c.fillStyle = '#6d452b'; c.fillRect(bx - bw / 2 - 2, by + bh + 5, bw + 4, 4);
  c.fillStyle = '#f2efe4'; c.fillRect(bx - bw / 2 + 14, by + bh + 3.5, 9, 3);
  c.fillStyle = '#ffd23f'; c.fillRect(bx - bw / 2 + 27, by + bh + 3.5, 7, 3);
  c.fillStyle = '#ff8d8d'; c.fillRect(bx - bw / 2 + 38, by + bh + 3.5, 6, 3);

  // Banchi
  const cols = [room.x + room.w * 0.22, room.x + room.w * 0.5, room.x + room.w * 0.78];
  const rows = [room.y + 103, room.y + 159];
  const books = ['#c94d43', '#3f7fc0', '#4f9e67', '#e0ad3c', '#8459bf'];
  let bi = Math.floor(rng() * books.length);
  for (let ri = 0; ri < rows.length; ri++) {
    for (let ci = 0; ci < cols.length; ci++) {
      const dx = cols[ci] - 34, dy = rows[ri];
      c.fillStyle = 'rgba(40,25,10,.16)'; rr(c, cols[ci] - 11, dy + 22, 23, 17, 6); c.fill();
      c.fillStyle = '#b17b4d'; rr(c, cols[ci] - 11, dy + 19, 23, 18, 6); c.fill();
      c.strokeStyle = 'rgba(70,40,18,.55)'; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = 'rgba(70,40,18,.25)'; c.fillRect(cols[ci] - 8, dy + 21, 16, 2);
      c.fillStyle = 'rgba(40,25,10,.20)'; rr(c, dx + 2, dy + 24, 68, 7, 4); c.fill();
      c.fillStyle = '#cf9859'; rr(c, dx, dy, 68, 23, 5); c.fill();
      c.strokeStyle = 'rgba(70,40,15,.55)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(dx + 5, dy + 3, 58, 2);
      c.fillStyle = books[bi++ % books.length]; rr(c, dx + 9, dy + 5, 22, 13, 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(dx + 12, dy + 8, 15, 1); c.fillRect(dx + 12, dy + 11, 11, 1);
      c.strokeStyle = '#4a3523'; c.lineWidth = 2; c.beginPath(); c.moveTo(dx + 38, dy + 15); c.lineTo(dx + 53, dy + 9); c.stroke();
      c.fillStyle = '#f1d6a0'; c.beginPath(); c.moveTo(dx + 37, dy + 15.6); c.lineTo(dx + 38.5, dy + 12.6); c.lineTo(dx + 40.2, dy + 15.2); c.closePath(); c.fill();
    }
  }
  c.restore();
}

function drawBathroom(c, id) {
  const isWest = id === 'west';
  const x = isWest ? 24 : 876, y = 480, w = 380, h = 216;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#cfe4e8'; c.fillRect(x, y, w, h);
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 15; col++) {
      const tx = x - 1 + col * 27, ty = y + r * 27;
      c.fillStyle = (r + col) % 2 === 0 ? '#d5eaed' : '#c4dde2';
      c.fillRect(tx, ty, 27, 27);
      c.strokeStyle = 'rgba(255,255,255,.30)'; c.lineWidth = 1; c.strokeRect(tx + 0.5, ty + 0.5, 26, 26);
    }
  }
  const damp = c.createLinearGradient(0, y + h - 46, 0, y + h);
  damp.addColorStop(0, 'rgba(40,80,95,0)'); damp.addColorStop(1, 'rgba(40,80,95,.12)');
  c.fillStyle = damp; c.fillRect(x, y + h - 46, w, 46);

  // Cabine WC lungo il muro esterno
  const sx = isWest ? x + 8 : x + w - 76;
  const stallY = [y + 28, y + 108];
  for (let i = 0; i < 2; i++) {
    const sy = stallY[i];
    c.fillStyle = 'rgba(15,45,55,.22)'; rr(c, sx + 3, sy + 4, 68, 74, 9); c.fill();
    c.fillStyle = '#3f7d87'; rr(c, sx, sy, 68, 74, 8); c.fill();
    c.strokeStyle = '#1e4a54'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#2e6670'; rr(c, sx + 7, sy + 7, 54, 46, 5); c.fill();
    const doorX = isWest ? sx + 68 - 11 : sx;
    c.fillStyle = '#8fc4cc'; rr(c, doorX, sy + 9, 11, 57, 4); c.fill();
    c.strokeStyle = '#1e4a54'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = '#f6e8c8'; c.beginPath(); c.arc(doorX + 5.5, sy + 41, 2, 0, Math.PI * 2); c.fill();
    const wcX = isWest ? sx + 14 : sx + 52;
    c.fillStyle = 'rgba(255,255,255,.82)'; c.beginPath(); c.arc(wcX, sy + 15, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2b5f69'; c.font = '900 6.5px Nunito, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WC', wcX, sy + 15.5);
  }

  // Lavabi
  const cx0 = isWest ? x + w - 50 : x + 6;
  const cy0 = y + 72, cw = 44, ch = 126;
  c.fillStyle = 'rgba(30,60,70,.20)'; rr(c, cx0 + 2, cy0 + 3, cw, ch, 7); c.fill();
  c.fillStyle = '#e8eef0'; rr(c, cx0, cy0, cw, ch, 7); c.fill();
  c.strokeStyle = '#8aa4ac'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 3; i++) {
    const by = cy0 + 21 + i * 39;
    const bx = cx0 + cw / 2 + (isWest ? -4 : 4);
    c.fillStyle = '#b7d3da'; c.beginPath(); c.ellipse(bx, by, 13, 9, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#6f929c'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.ellipse(bx - 2, by - 1, 7, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8c9da5'; c.beginPath(); c.arc(bx + (isWest ? 17 : -17), by, 3.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6d7e86'; c.fillRect(bx + (isWest ? 15 : -19), by - 9, 4, 8);
  }

  // Asciugamani elettrico sul muro superiore
  const hx = isWest ? x + w - 58 : x + 22;
  c.fillStyle = '#d9dfe2'; rr(c, hx, y + 7, 32, 15, 5); c.fill();
  c.strokeStyle = '#81949b'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#aebbc0'; rr(c, hx + 11, y + 19, 10, 5, 2); c.fill();

  // Scarico a terra
  const dx0 = x + w / 2, dy0 = y + 126;
  c.fillStyle = '#98b6bd'; c.beginPath(); c.arc(dx0, dy0, 7, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#6d8b93'; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.moveTo(dx0 - 4, dy0); c.lineTo(dx0 + 4, dy0); c.moveTo(dx0, dy0 - 4); c.lineTo(dx0, dy0 + 4); c.stroke();

  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = 'rgba(31,110,140,.55)'; c.font = '900 10px Nunito, "Trebuchet MS", sans-serif';
  c.fillText('Z O N A   S I C U R A', dx0, y + 24);
  c.fillStyle = 'rgba(31,110,140,.30)'; c.fillRect(dx0 - 42, y + 29, 84, 1.5);
  c.fillStyle = 'rgba(30,68,82,.36)'; c.font = '700 12px "Comic Sans MS", "Segoe Print", cursive';
  c.fillText(isWest ? 'W LA RICREAZIONE' : 'LA SCUOLA È UN CARCERE', dx0, y + h - 10);
  c.restore();
}

function drawAtrio(c) {
  const x = 444, y = 480, w = 392, h = 216;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#e7dcc6'; c.fillRect(x, y, w, h);
  for (let r = 0; r < 6; r++) {
    for (let col = 0; col < 10; col++) {
      const tx = x + col * 40, ty = y + r * 36;
      c.fillStyle = (r + col) % 2 === 0 ? '#e9dfca' : '#e0d4bc'; c.fillRect(tx, ty, 40, 36);
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1; c.strokeRect(tx + 0.5, ty + 0.5, 39, 35);
    }
  }

  // Passatoia dal corridoio
  c.fillStyle = 'rgba(30,18,10,.16)'; rr(c, 603, 483, 84, 208, 5); c.fill();
  c.fillStyle = '#7a3b42'; rr(c, 599, 485, 80, 203, 5); c.fill();
  c.strokeStyle = '#d1a44a'; c.lineWidth = 3; rr(c, 606, 492, 66, 189, 3); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.5; rr(c, 612, 498, 54, 177, 2); c.stroke();
  c.fillStyle = 'rgba(209,164,74,.45)';
  for (let i = 0; i < 6; i++) {
    const cy = 514 + i * 28;
    c.save(); c.translate(639, cy); c.rotate(Math.PI / 4); c.fillRect(-4, -4, 8, 8); c.restore();
  }

  // Armadietti (il terzo è quello di Pino)
  const lockers = [
    { main: '#e07b3c', dark: '#a9541f' }, { main: '#3f8e99', dark: '#28656e' },
    { main: '#f0a52e', dark: '#9e640f' }, { main: '#e07b3c', dark: '#a9541f' },
    { main: '#3f8e99', dark: '#28656e' }, { main: '#e07b3c', dark: '#a9541f' }
  ];
  for (let i = 0; i < 6; i++) {
    const lx = 450, ly = 500 + i * 30, lw = 36, lh = 26;
    c.fillStyle = 'rgba(30,18,10,.20)'; rr(c, lx + 2, ly + 3, lw, lh, 5); c.fill();
    c.fillStyle = lockers[i].main; rr(c, lx, ly, lw, lh, 5); c.fill();
    c.strokeStyle = i === 2 ? '#3a2412' : 'rgba(60,35,15,.75)'; c.lineWidth = i === 2 ? 2.2 : 1.5; c.stroke();
    c.fillStyle = lockers[i].dark; c.fillRect(lx + 5, ly + 6, 13, 1.8); c.fillRect(lx + 5, ly + 10, 13, 1.8); c.fillRect(lx + 5, ly + 14, 13, 1.8);
    c.fillStyle = '#f8e8c8'; c.beginPath(); c.arc(lx + lw - 8, ly + lh / 2, 3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(60,35,15,.65)'; c.lineWidth = 1; c.stroke();
    if (i === 2) {
      c.fillStyle = '#fff7e2'; rr(c, lx + lw - 17, ly + lh - 11, 12, 8, 1.5); c.fill();
      c.fillStyle = '#2a1c17'; c.font = '900 5.8px Nunito, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(heroName().toUpperCase().slice(0, 4), lx + lw - 11, ly + lh - 6.7);
    }
  }

  // Panchina con zaino
  c.fillStyle = 'rgba(30,18,10,.18)'; rr(c, 699, 553, 94, 28, 6); c.fill();
  c.fillStyle = '#3d4650'; c.fillRect(706, 570, 6, 11); c.fillRect(778, 570, 6, 11);
  c.fillStyle = '#bd8349'; rr(c, 698, 546, 94, 26, 6); c.fill();
  c.strokeStyle = 'rgba(70,40,15,.6)'; c.lineWidth = 1.6; c.stroke();
  c.strokeStyle = 'rgba(70,40,15,.28)'; c.lineWidth = 1.2;
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(704, 546 + i * 8.6); c.lineTo(786, 546 + i * 8.6); c.stroke(); }
  c.fillStyle = '#7b5a3c'; rr(c, 728, 535, 25, 19, 6); c.fill(); c.strokeStyle = '#3c2a1b'; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#9a744e'; rr(c, 733, 546, 15, 9, 3); c.fill(); c.stroke();

  // Pianta nell'angolo
  const px = 798, py = 668;
  c.fillStyle = 'rgba(30,18,10,.18)'; c.beginPath(); c.ellipse(px, py + 2, 15, 7, 0, 0, Math.PI * 2); c.fill();
  const leafCols = ['#3e9a5c', '#55b877', '#2f7f4b', '#6cc98a'];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.3;
    c.save(); c.translate(px + Math.cos(a) * 10, py - 8 + Math.sin(a) * 8); c.rotate(a);
    c.fillStyle = leafCols[i % leafCols.length]; c.beginPath(); c.ellipse(0, 0, 11, 4.8, 0, 0, Math.PI * 2); c.fill(); c.restore();
  }
  c.fillStyle = '#b96a3c'; rr(c, px - 10, py - 4, 20, 13, 4); c.fill(); c.strokeStyle = '#6f3d1f'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#8f4e29'; c.beginPath(); c.ellipse(px, py - 4, 10, 3.6, 0, 0, Math.PI * 2); c.fill();

  c.fillStyle = 'rgba(70,45,20,.16)'; c.font = '400 34px Bangers, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('ATRIO', 722, 640);
  c.restore();
}

function wallsFill(c, segs, y, h) {
  const wall = '#2c3644', edge = '#43536a';
  for (const s of segs) {
    c.fillStyle = wall; c.fillRect(s.x, y, s.w, h);
    c.fillStyle = edge; c.fillRect(s.x, y, s.w, 3);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(s.x, y + h - 3, s.w, 3);
  }
}

function drawWalls(c) {
  const wall = '#2c3644', edge = '#43536a';
  c.fillStyle = wall;
  c.fillRect(0, 0, 1280, 24); c.fillRect(0, 696, 610, 24); c.fillRect(670, 696, 610, 24); c.fillRect(0, 0, 24, 720); c.fillRect(1256, 0, 24, 720);
  // Muro aule con i 3 varchi delle porte aperte
  const classWallSegs = [{ x: 24, w: 170 }, { x: 246, w: 368 }, { x: 666, w: 363 }, { x: 1081, w: 175 }];
  wallsFill(c, classWallSegs, 240, 18);
  // Soglie delle porte delle aule
  for (const x of [194, 614, 1029]) {
    c.fillStyle = '#c2a782'; c.fillRect(x, 240, 52, 18);
    c.fillStyle = 'rgba(70,45,25,.14)'; c.fillRect(x, 240, 52, 2);
    c.fillStyle = 'rgba(8,13,20,.22)'; c.fillRect(x, 240, 4, 18); c.fillRect(x + 48, 240, 4, 18);
  }
  // Seti divisori
  c.fillStyle = wall; c.fillRect(404, 0, 40, 258); c.fillRect(836, 0, 40, 258); c.fillRect(404, 462, 40, 258); c.fillRect(836, 462, 40, 258);
  c.fillStyle = edge; c.fillRect(404, 0, 3, 258); c.fillRect(836, 0, 3, 258); c.fillRect(404, 462, 3, 258); c.fillRect(836, 462, 3, 258);
  // Muro stanze inferiori
  const segs = [{ x: 24, w: 166 }, { x: 250, w: 360 }, { x: 670, w: 365 }, { x: 1095, w: 161 }];
  for (const s of segs) {
    c.fillStyle = wall; c.fillRect(s.x, 462, s.w, 18);
    c.fillStyle = edge; c.fillRect(s.x, 462, s.w, 3);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(s.x, 477, s.w, 3);
  }
  for (const d of DOORS) {
    c.fillStyle = '#3c4a5e'; c.fillRect(d.x - 2, 462, 3, 18); c.fillRect(d.x + d.w - 1, 462, 3, 18);
  }
  // Giunti sul muro
  c.fillStyle = 'rgba(255,255,255,.055)';
  for (let x = 72; x < 1240; x += 72) c.fillRect(x, 243, 1.5, 12);

  // Porte delle aule: aperte, con l'anta spalancata di lato
  const classDoors = [{ x: 220, label: 'AULA 1' }, { x: 640, label: 'AULA 2' }, { x: 1055, label: 'AULA 3' }];
  for (const d of classDoors) {
    c.fillStyle = '#8c5d3a'; rr(c, d.x - 31, 239, 13, 22, 2.5); c.fill();
    c.strokeStyle = '#4c3120'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = 'rgba(40,24,14,.45)'; c.fillRect(d.x - 28, 243, 7, 2); c.fillRect(d.x - 28, 248, 7,2);
    c.fillStyle = '#f2cf6f'; c.beginPath(); c.arc(d.x - 20, 251, 1.8, 0, Math.PI * 2); c.fill();
  }

  // Ombre dei muri sul pavimento
  let g = c.createLinearGradient(0, 258, 0, 282);
  g.addColorStop(0, 'rgba(8,13,20,.30)'); g.addColorStop(1, 'rgba(8,13,20,0)');
  c.fillStyle = g; c.fillRect(24, 258, 1232, 24);
  for (const s of segs) {
    const g2 = c.createLinearGradient(0, 480, 0, 497);
    g2.addColorStop(0, 'rgba(8,13,20,.22)'); g2.addColorStop(1, 'rgba(8,13,20,0)');
    c.fillStyle = g2; c.fillRect(s.x, 480, s.w, 17);
  }

  // Targhette delle aule
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 9px Nunito, "Trebuchet MS", sans-serif';
  for (const d of classDoors) {
    const tw = c.measureText(d.label).width;
    c.fillStyle = 'rgba(12,19,28,.9)'; rr(c, d.x - tw / 2 - 9, 260, tw + 18, 16, 5); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#e9eff5'; c.fillText(d.label, d.x, 268.5);
  }
}

/* ============================================================
   PERSONAGGI — Pino, il protagonista
   ============================================================ */
function drawPlayerLeg(c, xOff, swing, OUT) {
  const lift = Math.max(0, swing);
  c.fillStyle = '#2b3a59'; rr(c, xOff - 4.6, -17 - lift * 0.15, 9.2, 14, 4); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#f3efe4'; c.beginPath(); c.ellipse(xOff, -2 - lift * 0.65, 6.6, 4.0, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.strokeStyle = '#a8a192'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(xOff - 5.2, -0.4 - lift * 0.65); c.quadraticCurveTo(xOff, -1.7 - lift * 0.65, xOff + 5.2, -0.4 - lift * 0.65); c.stroke();
}

function drawPlayerFigure(c, opt) {
  opt = opt || {};
  const x = opt.x || 0, y = opt.y || 0, scale = opt.scale || 1, flip = opt.flip || 1;
  const walk = opt.walk || 0, moving = !!opt.moving, time = opt.time || 0;
  const alpha = opt.alpha == null ? 1 : opt.alpha;
  const bob = moving ? Math.abs(Math.sin(walk)) * 1.8 : 0.6 + Math.sin(time * 2.2) * 0.6;
  const swing = moving ? Math.sin(walk) * 3.0 : 0;
  const armSwing = moving ? Math.sin(walk) * 1.8 : 0;
  const OUT = '#221a1a';
  const HY = -51;
  const SKIN = '#e4b18c';

  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  if (!opt.noShadow) {
    c.fillStyle = 'rgba(8,14,20,.26)';
    c.beginPath(); c.ellipse(0, 1.5, 18 * scale, 5.8 * scale, 0, 0, Math.PI * 2); c.fill();
  }
  c.scale(flip * scale, scale);
  c.translate(0, -bob);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // Gambe (jeans scuri e sneakers chiare)
  drawPlayerLeg(c, -7, swing, OUT);
  drawPlayerLeg(c, 7, -swing, OUT);

  // Collo
  c.fillStyle = '#d59f78'; rr(c, -4.2, -42.5, 8.4, 7.5, 3); c.fill();

  // Maglietta chiara, come nella foto
  c.fillStyle = '#ece2cd'; rr(c, -14.5, -39.2, 29, 26, 9); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.7; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, -10.5, -35.5, 7, 12, 3.5); c.fill();
  c.strokeStyle = 'rgba(130,115,90,.42)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-11.5, -15.4); c.quadraticCurveTo(0, -13.4, 11.5, -15.4); c.stroke();
  c.strokeStyle = 'rgba(120,105,85,.32)'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(-7.2, -25); c.quadraticCurveTo(-9.2, -21, -7.6, -17); c.stroke();
  c.beginPath(); c.moveTo(8.2, -28.5); c.quadraticCurveTo(10.2, -23.5, 8.6, -18.5); c.stroke();

  // Scollo tondo della maglietta
  c.fillStyle = SKIN; c.beginPath(); c.ellipse(0, -38.9, 5.2, 3.7, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#c9bca3'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-5.3, -39.6); c.quadraticCurveTo(0, -34.6, 5.3, -39.6); c.stroke();

  // Maniche corte, avambracci e mani
  c.fillStyle = '#e2d6bf'; c.strokeStyle = OUT; c.lineWidth = 1.5;
  rr(c, -20.2, -38.4 + armSwing, 8, 11.2, 4); c.fill(); c.stroke();
  rr(c, 12.2, -38.4 - armSwing, 8, 11.2, 4); c.fill(); c.stroke();
  c.fillStyle = SKIN;
  rr(c, -18.6, -28.6 + armSwing, 5.8, 10.2, 2.9); c.fill(); c.stroke();
  rr(c, 12.8, -28.6 - armSwing, 5.8, 10.2, 2.9); c.fill(); c.stroke();
  c.beginPath(); c.arc(-15.7, -18.6 + armSwing, 3.2, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(15.7, -18.6 - armSwing, 3.2, 0, Math.PI * 2); c.fill(); c.stroke();

  // Oggetto in mano (destra)
  if (opt.held === 'bag') {
    c.save();
    c.translate(15.7, -15.4 - armSwing);
    c.rotate(0.12);
    c.fillStyle = 'rgba(225,240,230,.92)'; rr(c, -6, -6, 12, 13, 3); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = '#4fbf6d'; c.beginPath(); c.ellipse(0, 0.8, 4.2, 5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(220,255,220,.55)'; c.beginPath(); c.arc(-1.5, -1.4, 1.4, 0, Math.PI * 2); c.fill();
    c.restore();
  } else if (opt.held === 'energy') {
    c.save();
    c.translate(15.7, -14.4 - armSwing);
    c.rotate(-0.1);
    c.fillStyle = '#2e77c9'; rr(c, -4, -8, 8, 15, 2.5); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = '#ffd23f'; rr(c, -4, -2, 8, 5, 1); c.fill();
    c.fillStyle = '#e8f4ff'; c.fillRect(-2.2, -6.2, 4.4, 2);
    c.restore();
  }

  // Orecchie
  c.fillStyle = SKIN; c.strokeStyle = OUT; c.lineWidth = 1.4;
  c.beginPath(); c.arc(-16.7, HY + 1.8, 3.7, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(16.7, HY + 1.8, 3.7, 0, Math.PI * 2); c.fill(); c.stroke();

  // Viso
  c.fillStyle = SKIN; c.beginPath(); c.ellipse(0, HY, 16.7, 17.4, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.7; c.stroke();
  c.fillStyle = 'rgba(214,105,80,.12)';
  c.beginPath(); c.ellipse(-10.8, HY + 8.2, 4.2, 2.5, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(10.8, HY + 8.2, 4.2, 2.5, 0, 0, Math.PI * 2); c.fill();

  // Sopracciglia dritte e serie (in parte coperte dal ciuffo)
  c.strokeStyle = '#2a1f1b'; c.lineWidth = 2.0; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-11.8, HY - 3.4); c.lineTo(-5.2, HY - 4.0); c.stroke();
  c.beginPath(); c.moveTo(11.8, HY - 3.4); c.lineTo(5.2, HY - 4.0); c.stroke();

  // Occhi scuri
  c.fillStyle = '#201615';
  c.beginPath(); c.ellipse(-8.2, HY + 1.0, 2.0, 2.5, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(8.2, HY + 1.0, 2.0, 2.5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.9)';
  c.beginPath(); c.arc(-8.8, HY + 0.2, 0.7, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(7.6, HY + 0.2, 0.7, 0, Math.PI * 2); c.fill();

  // Naso
  c.strokeStyle = '#b97b58'; c.lineWidth = 1.35;
  c.beginPath(); c.moveTo(0.3, HY + 3.0); c.quadraticCurveTo(1.8, HY + 7.4, -0.8, HY + 8.3); c.stroke();
  c.strokeStyle = 'rgba(140,85,60,.5)'; c.lineWidth = 1.0;
  c.beginPath(); c.moveTo(-2.0, HY + 8.6); c.quadraticCurveTo(0, HY + 9.5, 2.0, HY + 8.6); c.stroke();

  // Bocca carnosa, espressione seria (niente baffi, come nella foto)
  c.fillStyle = '#b96b62';
  c.beginPath();
  c.moveTo(-4.9, HY + 14.6);
  c.quadraticCurveTo(-2.6, HY + 13.3, -0.7, HY + 14.1);
  c.quadraticCurveTo(0, HY + 14.4, 0.7, HY + 14.1);
  c.quadraticCurveTo(2.6, HY + 13.3, 4.9, HY + 14.6);
  c.quadraticCurveTo(2.3, HY + 15.2, 0, HY + 15.1);
  c.quadraticCurveTo(-2.3, HY + 15.2, -4.9, HY + 14.6);
  c.closePath(); c.fill();
  c.fillStyle = '#c98278';
  c.beginPath();
  c.moveTo(-4.2, HY + 15.3);
  c.quadraticCurveTo(0, HY + 15.7, 4.2, HY + 15.3);
  c.quadraticCurveTo(2.4, HY + 16.9, 0, HY + 17.1);
  c.quadraticCurveTo(-2.4, HY + 16.9, -4.2, HY + 15.3);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(105,52,48,.55)'; c.lineWidth = 1.0;
  c.beginPath(); c.moveTo(-3.8, HY + 15.2); c.quadraticCurveTo(0, HY + 15.5, 3.8, HY + 15.2); c.stroke();

  // Casco di capelli folto
  c.fillStyle = '#2a1f1b';
  c.beginPath();
  c.moveTo(-17.4, HY - 1.0);
  c.bezierCurveTo(-20.0, HY - 12.5, -12.5, HY - 24.8, -1.0, HY - 25.0);
  c.bezierCurveTo(10.5, HY - 25.2, 19.6, HY - 15.0, 17.6, HY - 0.6);
  c.lineTo(14.4, HY - 1.0);
  c.quadraticCurveTo(15.0, HY - 9.0, 8.5, HY - 12.0);
  c.quadraticCurveTo(0.0, HY - 14.4, -8.0, HY - 11.8);
  c.quadraticCurveTo(-14.6, HY - 9.4, -14.2, HY - 1.0);
  c.closePath(); c.fill();
  // Basette corte
  c.fillRect(-17.5, HY - 3.2, 3.3, 6.0); c.fillRect(14.2, HY - 3.2, 3.3, 6.0);

  // Ciuffo: grosse ciocche laterali che arrivano fino alle sopracciglia e agli occhiali
  c.fillStyle = '#2a1f1b';
  c.beginPath(); c.moveTo(-16.0, HY - 17.0); c.bezierCurveTo(-19.2, HY - 11.0, -17.0, HY - 5.2, -11.4, HY - 2.7); c.bezierCurveTo(-10.1, HY - 7.2, -8.2, HY - 10.8, -5.4, HY - 13.2); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-10.6, HY - 17.6); c.bezierCurveTo(-11.0, HY - 11.0, -8.6, HY - 5.4, -4.8, HY - 2.5); c.bezierCurveTo(-3.6, HY - 7.2, -1.8, HY - 11.5, 1.0, HY - 14.6); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-2.0, HY - 18.6); c.bezierCurveTo(0.6, HY - 12.0, 1.4, HY - 6.0, 3.2, HY - 2.7); c.bezierCurveTo(5.0, HY - 7.0, 7.0, HY - 11.2, 9.0, HY - 15.0); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(6.0, HY - 18.0); c.bezierCurveTo(8.4, HY - 12.0, 11.2, HY - 6.4, 10.4, HY - 2.9); c.bezierCurveTo(13.4, HY - 6.2, 15.4, HY - 10.2, 16.6, HY - 14.2); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(12.0, HY - 15.4); c.bezierCurveTo(15.8, HY - 10.6, 17.0, HY - 5.6, 15.2, HY - 2.4); c.bezierCurveTo(17.0, HY - 6.6, 18.0, HY - 11.0, 16.4, HY - 15.0); c.closePath(); c.fill();

  // Riflessi e ciocche disegnate
  c.strokeStyle = 'rgba(255,255,255,.11)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-9.5, HY - 19.5); c.bezierCurveTo(-2.0, HY - 23.4, 6.5, HY - 22.2, 12.0, HY - 17.6); c.stroke();
  c.strokeStyle = 'rgba(10,6,5,.34)'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-6.2, HY - 14.2); c.bezierCurveTo(-5.0, HY - 9.6, -4.2, HY - 6.6, -4.0, HY - 4.0); c.stroke();
  c.beginPath(); c.moveTo(2.6, HY - 15.2); c.bezierCurveTo(3.4, HY - 10.0, 3.6, HY - 6.4, 3.4, HY - 4.0); c.stroke();
  c.beginPath(); c.moveTo(10.2, HY - 13.8); c.bezierCurveTo(11.6, HY - 9.2, 11.6, HY - 6.0, 10.8, HY - 4.0); c.stroke();

  // Occhiali neri grandi, rettangolari, con lenti trasparenti
  c.fillStyle = 'rgba(186,224,246,.15)';
  rr(c, -15.9, HY - 6.3, 13.8, 12.7, 2.8); c.fill();
  rr(c, 2.1, HY - 6.3, 13.8, 12.7, 2.8); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-13.6, HY - 4.1); c.lineTo(-10.0, HY - 0.6); c.stroke();
  c.beginPath(); c.moveTo(4.4, HY - 4.1); c.lineTo(8.0, HY - 0.6); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.0;
  c.beginPath(); c.moveTo(-13.2, HY + 2.0); c.lineTo(-11.2, HY + 4.0); c.stroke();
  c.beginPath(); c.moveTo(4.8, HY + 2.0); c.lineTo(6.8, HY + 4.0); c.stroke();
  c.strokeStyle = '#16171b'; c.lineWidth = 2.6; c.lineJoin = 'round';
  rr(c, -15.9, HY - 6.3, 13.8, 12.7, 2.8); c.stroke();
  rr(c, 2.1, HY - 6.3, 13.8, 12.7, 2.8); c.stroke();
  c.beginPath(); c.moveTo(-2.1, HY - 0.6); c.quadraticCurveTo(0, HY - 2.0, 2.1, HY - 0.6); c.stroke();
  c.beginPath(); c.moveTo(-15.9, HY - 1.6); c.lineTo(-18.4, HY - 2.4); c.moveTo(15.9, HY - 1.6); c.lineTo(18.4, HY - 2.4); c.stroke();

  c.restore();
}

function drawPortrait() {
  const c = portraitCanvas.getContext('2d');
  const S = 300;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, S, S);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // Armadio in legno scuro, come nella foto
  const bg = c.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, '#4a392f'); bg.addColorStop(0.55, '#382c27'); bg.addColorStop(1, '#241d1c');
  c.fillStyle = bg; c.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 46) {
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 0, 2, S);
    c.fillStyle = 'rgba(255,220,180,.045)'; c.fillRect(x + 3, 0, 10, S);
  }
  c.fillStyle = 'rgba(18,12,10,.36)'; c.fillRect(0, 152, S, 12);
  c.fillStyle = 'rgba(255,220,180,.08)'; c.fillRect(0, 151, S, 2);
  const warm = c.createRadialGradient(170, 12, 4, 170, 12, 150);
  warm.addColorStop(0, 'rgba(255,205,140,.34)'); warm.addColorStop(1, 'rgba(255,205,140,0)');
  c.fillStyle = warm; c.fillRect(0, 0, S, 170);

  // Maglietta verde menta appesa a destra
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(260, 148, 28, 9, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#8ab49f'; rr(c, 240, 4, 40, 142, 11); c.fill();
  c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.moveTo(252, 22); c.quadraticCurveTo(258, 76, 253, 138); c.quadraticCurveTo(249, 138, 248, 22); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(267, 12); c.quadraticCurveTo(276, 70, 272, 140); c.quadraticCurveTo(268, 140, 264, 12); c.closePath(); c.fill();

  // Maglietta rosa appesa a sinistra (primo piano)
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(56, 168, 58, 15, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c95380';
  c.beginPath();
  c.moveTo(-10, 18); c.quadraticCurveTo(28, 6, 70, 12); c.quadraticCurveTo(98, 16, 104, 36);
  c.lineTo(122, 84); c.lineTo(94, 96); c.lineTo(86, 72); c.lineTo(86, 200); c.lineTo(-10, 214); c.closePath(); c.fill();
  c.fillStyle = 'rgba(80,20,45,.26)';
  c.beginPath(); c.moveTo(26, 22); c.quadraticCurveTo(48, 90, 36, 204); c.quadraticCurveTo(30, 204, 22, 24); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(58, 18); c.quadraticCurveTo(76, 80, 66, 200); c.quadraticCurveTo(60, 200, 54, 20); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.14)';
  c.beginPath(); c.moveTo(8, 30); c.quadraticCurveTo(28, 86, 20, 202); c.quadraticCurveTo(14, 202, 4, 32); c.closePath(); c.fill();
  c.fillStyle = '#b03e69'; c.beginPath(); c.moveTo(70, 12); c.quadraticCurveTo(98, 16, 104, 36); c.lineTo(122, 84); c.lineTo(94, 96); c.lineTo(84, 62); c.closePath(); c.fill();

  // Pino (stessa posa della foto: maglietta chiara, ciuffo e occhiali neri)
  drawPlayerFigure(c, { x: 150, y: 338, scale: 4.25, flip: 1, walk: 0, moving: false, time: 0.7, noShadow: true });

  // Bordo e maniglia blu dello specchio in primo piano
  const rail = c.createLinearGradient(0, 264, 0, 292);
  rail.addColorStop(0, '#3f77ad'); rail.addColorStop(0.45, '#2c5e92'); rail.addColorStop(1, '#173a60');
  c.fillStyle = rail; rr(c, -12, 266, 324, 20, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, -8, 269, 316, 4, 2); c.fill();
  c.fillStyle = '#1d2833'; c.beginPath(); c.ellipse(52, 262, 24, 7, 0, 0, Math.PI * 2); c.fill();
  const handle = c.createLinearGradient(0, 254, 0, 276);
  handle.addColorStop(0, '#d9e0e3'); handle.addColorStop(0.5, '#8c989f'); handle.addColorStop(1, '#4a555c');
  c.fillStyle = handle; rr(c, 24, 255, 92, 14, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.38)'; rr(c, 30, 257, 72, 3, 1.5); c.fill();

  // Sfumatura in basso per l'effetto foto
  const fade = c.createLinearGradient(0, 236, 0, 300);
  fade.addColorStop(0, 'rgba(12,10,10,0)'); fade.addColorStop(1, 'rgba(12,10,10,.38)');
  c.fillStyle = fade; c.fillRect(0, 236, S, 64);
}

/* ============================================================
   PERSONAGGI — clienti e professori
   ============================================================ */
function customerFrontHair(c, L, HY) {
  const hair = L.hair, OUT = '#221a1a';
  if (L.style === 'cap') {
    c.fillStyle = hair; rr(c, -15.6, HY - 8, 4.2, 11, 2); c.fill(); rr(c, 11.4, HY - 8, 4.2, 11, 2); c.fill();
    c.fillStyle = L.hat; c.beginPath(); c.ellipse(0, HY - 6.5, 16.4, 11.2, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = L.hatDark; rr(c, -14, HY - 8.8, 28, 4.6, 2.3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#f5f1e6'; c.beginPath(); c.arc(0, HY - 16.4, 2, 0, Math.PI * 2); c.fill();
    return;
  }
  if (L.style === 'beanie') {
    c.fillStyle = hair; rr(c, -15.4, HY - 6, 4, 9, 2); c.fill(); rr(c, 11.4, HY - 6, 4, 9, 2); c.fill();
    c.fillStyle = L.hat; c.beginPath(); c.ellipse(0, HY - 5.5, 16.8, 13, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = L.hatDark; rr(c, -16.6, HY - 7.6, 33.2, 6.2, 3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.1; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1;
    for (let x = -9; x <= 9; x += 6) { c.beginPath(); c.moveTo(x, HY - 5.5); c.lineTo(x, HY - 13); c.stroke(); }
    c.fillStyle = L.hatDark; c.beginPath(); c.arc(0, HY - 19.2, 3.4, 0, Math.PI * 2); c.fill();
    return;
  }
  if (L.style === 'curly') {
    c.fillStyle = hair; c.beginPath(); c.ellipse(0, HY - 6, 15.6, 10.5, 0, Math.PI, Math.PI * 2); c.closePath(); c.fill();
    const curls = [[-12.5, -12.5], [-6, -16.5], [0.5, -18], [7, -16.6], [12.8, -12.2], [-15, -8.5], [15, -8.2]];
    for (const p of curls) { c.beginPath(); c.arc(p[0], HY + p[1], 4.9, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.10)';
    for (const p of curls.slice(0, 4)) { c.beginPath(); c.arc(p[0] - 1.2, HY + p[1] - 1.4, 1.8, 0, Math.PI * 2); c.fill(); }
    return;
  }
  c.fillStyle = hair; c.beginPath();
  c.moveTo(-15.5, HY - 1);
  c.bezierCurveTo(-17.6, HY - 11, -10, HY - 20, 0, HY - 20);
  c.bezierCurveTo(10, HY - 20, 17.6, HY - 11, 15.5, HY - 1);
  c.quadraticCurveTo(12, HY - 10, 4, HY - 10);
  c.quadraticCurveTo(-2, HY - 7, -5, HY - 10);
  c.quadraticCurveTo(-12, HY - 9, -15.5, HY - 1);
  c.closePath(); c.fill();
  if (L.style === 'long') {
    c.fillStyle = hair; rr(c, -17.2, HY - 2, 5, 18, 2.5); c.fill(); rr(c, 12.2, HY - 2, 5, 18, 2.5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(-16.2, HY + 2, 1.5, 9); c.fillRect(14.2, HY + 2, 1.5, 9);
  }
}

function drawCustomerFigure(c, cu, time) {
  const L = cu.look, OUT = '#221a1a';
  const bob = Math.sin(time * 2.5 + cu.phase) * 0.8;
  const HY = -49;
  c.save();
  c.translate(cu.x, cu.y);
  c.fillStyle = 'rgba(8,14,20,.24)';
  c.beginPath(); c.ellipse(0, 1.5, 16, 5.2, 0, 0, Math.PI * 2); c.fill();
  c.scale(cu.flip * 0.98, 0.98);
  c.translate(0, -bob);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // Capelli lunghi dietro la schiena
  if (L.style === 'long') {
    c.fillStyle = L.hair; rr(c, -17, HY - 4, 34, 29, 13); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
  }

  // Gambe e scarpe
  c.fillStyle = '#2d3852'; rr(c, -10, -17, 7.5, 15, 3.5); c.fill(); rr(c, 2.5, -17, 7.5, 15, 3.5); c.fill();
  c.fillStyle = '#f0ece2'; c.strokeStyle = OUT; c.lineWidth = 1.4;
  c.beginPath(); c.ellipse(-6.3, -2.2, 5.8, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(6.3, -2.2, 5.8, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();

  // Cappuccio dietro il collo
  c.fillStyle = L.hoodie.dark; rr(c, -11, -41, 22, 10, 5); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();

  // Felpa
  c.fillStyle = L.hoodie.main; rr(c, -13.5, -37, 27, 24, 9); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.10)'; rr(c, -10, -33.5, 8, 12, 4); c.fill();
  c.strokeStyle = L.hoodie.dark; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(-8.5, -21.5); c.lineTo(-8.5, -18); c.quadraticCurveTo(0, -14.8, 8.5, -18); c.lineTo(8.5, -21.5); c.stroke();

  // Maniche e mani
  c.fillStyle = L.hoodie.dark; c.strokeStyle = OUT; c.lineWidth = 1.4;
  rr(c, -18.8, -36, 6.2, 15.5, 3.1); c.fill(); c.stroke();
  rr(c, 12.6, -36, 6.2, 15.5, 3.1); c.fill(); c.stroke();
  c.fillStyle = L.skin;
  c.beginPath(); c.arc(-15.7, -19.8, 2.9, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(15.7, -19.8, 2.9, 0, Math.PI * 2); c.fill(); c.stroke();

  // Collo e orecchie
  c.fillStyle = L.skin; rr(c, -3.6, -42, 7.2, 7, 2.5); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.3;
  c.beginPath(); c.arc(-15.2, HY + 1.5, 3.4, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(15.2, HY + 1.5, 3.4, 0, Math.PI * 2); c.fill(); c.stroke();

  // Testa
  c.fillStyle = L.skin; c.beginPath(); c.ellipse(0, HY, 15, 15.8, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = 'rgba(214,105,80,.13)';
  c.beginPath(); c.ellipse(-9.5, HY + 7.5, 3.6, 2.2, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(9.5, HY + 7.5, 3.6, 2.2, 0, 0, Math.PI * 2); c.fill();

  customerFrontHair(c, L, HY);

  // Viso
  c.fillStyle = '#201615';
  c.beginPath(); c.ellipse(-7.2, HY + 1.6, 1.7, 2.2, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(7.2, HY + 1.6, 1.7, 2.2, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.9)';
  c.beginPath(); c.arc(-7.7, HY + 0.9, 0.6, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(6.7, HY + 0.9, 0.6, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#3a2820'; c.lineWidth = 1.3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-10.2, HY - 3.4); c.lineTo(-4.8, HY - 4.2); c.moveTo(10.2, HY - 3.4); c.lineTo(4.8, HY - 4.2); c.stroke();
  c.strokeStyle = '#b87b57'; c.lineWidth = 1.15;
  c.beginPath(); c.moveTo(0.2, HY + 4); c.quadraticCurveTo(1.3, HY + 6.4, -0.6, HY + 6.8); c.stroke();
  c.strokeStyle = '#7a4338'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-4.2, HY + 9.4); c.quadraticCurveTo(0, HY + 12.8, 4.2, HY + 9.4); c.stroke();
  c.restore();
}

function drawTeacherFigure(c, t, time) {
  const OUT = '#221a1a';
  const S = 1.03;
  const bob = t.moving ? Math.abs(Math.sin((t.walk || 0) * 2)) * 1.2 : 0;
  const HY = -57.5;
  c.save();
  c.translate(t.x, t.y);
  c.fillStyle = 'rgba(8,14,20,.25)';
  c.beginPath(); c.ellipse(0, 2, 20 * S, 6.2 * S, 0, 0, Math.PI * 2); c.fill();
  c.scale(t.dir >= 0 ? S : -S, S);
  c.translate(0, -bob);
  c.lineJoin = 'round'; c.lineCap = 'round';

  // Pantaloni e scarpe
  c.fillStyle = t.pants; c.strokeStyle = OUT; c.lineWidth = 1.6;
  rr(c, -11.5, -20, 9, 19, 4); c.fill(); c.stroke();
  rr(c, 2.5, -20, 9, 19, 4); c.fill(); c.stroke();
  c.fillStyle = '#2a211c';
  c.beginPath(); c.ellipse(-7, -1.8, 6.8, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(7, -1.8, 6.8, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();

  // Giacca / cardigan
  c.fillStyle = t.coat; rr(c, -16, -46, 32, 28, 8); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.7; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.07)'; rr(c, -12, -42.5, 9, 14, 4); c.fill();
  // Camicia e cravatta
  c.fillStyle = '#f2efe6'; c.beginPath(); c.moveTo(-5.5, -46); c.lineTo(5.5, -46); c.lineTo(0, -32); c.closePath(); c.fill();
  c.fillStyle = t.tie; c.beginPath(); c.moveTo(-1.6, -43); c.lineTo(1.6, -43); c.lineTo(2.4, -34); c.lineTo(0, -31.5); c.lineTo(-2.4, -34); c.closePath(); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-5.5, -46); c.lineTo(-8.5, -38); c.lineTo(-1.2, -32.8); c.moveTo(5.5, -46); c.lineTo(8.5, -38); c.lineTo(1.2, -32.8); c.stroke();

  // Braccia e mani
  c.fillStyle = t.coatDark; c.strokeStyle = OUT; c.lineWidth = 1.5;
  rr(c, -22, -44.5, 7, 20, 3.4); c.fill(); c.stroke();
  rr(c, 15, -44.5, 7, 20, 3.4); c.fill(); c.stroke();
  c.fillStyle = t.skin;
  c.beginPath(); c.arc(-18.5, -23.2, 3.2, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(18.5, -23.2, 3.2, 0, Math.PI * 2); c.fill(); c.stroke();

  // Collo
  c.fillStyle = t.skin; rr(c, -4, -51, 8, 8, 3); c.fill();

  // Orecchie
  c.strokeStyle = OUT; c.lineWidth = 1.4;
  c.beginPath(); c.arc(-15.8, HY + 1.5, 3.6, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(15.8, HY + 1.5, 3.6, 0, Math.PI * 2); c.fill(); c.stroke();

  // Capelli lunghi dietro la testa (Prof.ssa Bruni)
  if (t.kind === 'cardigan') {
    c.fillStyle = t.hair; rr(c, -18.2, HY - 6, 36.4, 24, 13); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
  }

  // Testa
  c.fillStyle = t.skin; c.beginPath(); c.ellipse(0, HY, 15.5, 16.4, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 1.7; c.stroke();

  // Acconciatura
  if (t.kind === 'suit') {
    c.fillStyle = t.hair;
    c.beginPath();
    c.moveTo(-15.8, HY - 2.5);
    c.bezierCurveTo(-17.4, HY - 12, -10, HY - 20, 0, HY - 20);
    c.bezierCurveTo(10, HY - 20, 17.4, HY - 12, 15.8, HY - 2.5);
    c.lineTo(13.6, HY - 2.5);
    c.quadraticCurveTo(12, HY - 10, 6, HY - 11);
    c.quadraticCurveTo(1, HY - 8, -2, HY - 11);
    c.quadraticCurveTo(-8, HY - 10, -13.6, HY - 2.5);
    c.closePath(); c.fill();
    c.fillRect(-16.1, HY - 5, 3.8, 8); c.fillRect(12.3, HY - 5, 3.8, 8);
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-7, HY - 16); c.quadraticCurveTo(0, HY - 18.6, 7, HY - 16); c.stroke();
  } else if (t.kind === 'cardigan') {
    c.fillStyle = t.hair;
    c.beginPath();
    c.moveTo(-16.6, HY - 2);
    c.bezierCurveTo(-19.5, HY - 14, -10, HY - 23, 0, HY - 22.5);
    c.bezierCurveTo(11, HY - 23, 19.5, HY - 14, 16.6, HY - 2);
    c.lineTo(13.8, HY - 1.5);
    c.quadraticCurveTo(13, HY - 11, 5, HY - 13);
    c.quadraticCurveTo(-4, HY - 8, -9, HY - 13);
    c.quadraticCurveTo(-13.5, HY - 11, -13.8, HY - 1.5);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-8, HY - 18); c.quadraticCurveTo(0, HY - 21, 8, HY - 18); c.stroke();
  } else {
    // Vicepreside: calvizie incipiente e ciuffo laterale
    c.fillStyle = t.hair;
    c.beginPath(); c.ellipse(-15.2, HY - 1, 4, 7.5, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(15.2, HY - 1, 4, 7.5, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = t.hair; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-9, HY - 16.5); c.quadraticCurveTo(0, HY - 22, 9.5, HY - 16.5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.1;
    c.beginPath(); c.arc(0, HY - 12, 7, Math.PI * 1.15, Math.PI * 1.6); c.stroke();
  }

  // Viso
  c.fillStyle = '#201615';
  c.beginPath(); c.ellipse(-7.3, HY + 1.2, 1.7, 2.2, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(7.3, HY + 1.2, 1.7, 2.2, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.beginPath(); c.arc(-7.8, HY + 0.5, 0.55, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(6.8, HY + 0.5, 0.55, 0, Math.PI * 2); c.fill();
  // Sopracciglia severe
  c.strokeStyle = t.kind === 'suit' ? '#6d6d72' : '#30221d'; c.lineWidth = 1.9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-11.6, HY - 4.2); c.lineTo(-4.6, HY - 2.6); c.moveTo(11.6, HY - 4.2); c.lineTo(4.6, HY - 2.6); c.stroke();
  // Naso
  c.strokeStyle = '#b87b57'; c.lineWidth = 1.25;
  c.beginPath(); c.moveTo(0.3, HY + 3.4); c.quadraticCurveTo(1.6, HY + 7.4, -0.8, HY + 8); c.stroke();
  // Bocca
  if (t.kind === 'cardigan') {
    c.strokeStyle = '#b24851'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(-3.8, HY + 11.2); c.quadraticCurveTo(0, HY + 13.2, 3.8, HY + 11.2); c.stroke();
    c.fillStyle = '#f2cf6f'; c.beginPath(); c.arc(-16.4, HY + 6.2, 1.7, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(16.4, HY + 6.2, 1.7, 0, Math.PI * 2); c.fill();
  } else {
    c.strokeStyle = '#5e3a34'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-3.8, HY + 11.6); c.quadraticCurveTo(0, HY + 10.2, 3.8, HY + 11.6); c.stroke();
  }

  // Occhiali da vista
  if (t.glasses) {
    c.fillStyle = 'rgba(190,230,250,.2)';
    rr(c, -12.8, HY - 3.4, 10.4, 9, 2); c.fill(); rr(c, 2.4, HY - 3.4, 10.4, 9, 2); c.fill();
    c.strokeStyle = '#3a2c22'; c.lineWidth = 1.8;
    rr(c, -12.8, HY - 3.4, 10.4, 9, 2); c.stroke(); rr(c, 2.4, HY - 3.4, 10.4, 9, 2); c.stroke();
    c.beginPath(); c.moveTo(-2.4, HY + 0.6); c.lineTo(2.4, HY + 0.6); c.moveTo(-12.8, HY + 0.4); c.lineTo(-16, HY - 0.4); c.moveTo(12.8, HY + 0.4); c.lineTo(16, HY - 0.4); c.stroke();
  }
  c.restore();
}

/* ============================================================
   LOGICA DI GIOCO
   ============================================================ */
function makeTeacher(def) {
  return Object.assign({}, def, {
    x: def.x, y: def.y, dir: def.dir, speed: def.baseSpeed,
    startX: def.startX || 64, endX: def.endX || 1216,
    pauseTimer: 0, alerted: false, loseTimer: 0, sees: false, moving: false,
    walk: Math.random() * 5, phase: def.phase || 0
  });
}

function setOverlay(el, show) { el.classList.toggle('hidden', !show); }

function toast(text, type, duration) {
  type = type || 'info';
  duration = duration || 2800;
  const el = document.createElement('div');
  el.className = 'toast' + (type !== 'info' ? ' ' + type : '');
  el.textContent = text;
  toastStack.appendChild(el);
  while (toastStack.children.length > 3) toastStack.firstElementChild.remove();
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  }, duration);
}

function hideAlertBanner() {
  bannerShown = false;
  alertBanner.classList.remove('show');
  alertFill.style.width = '0%';
}

function updateAlertUi() {
  const show = game.seen && game.state === 'playing';
  if (show !== bannerShown) {
    bannerShown = show;
    alertBanner.classList.toggle('show', show);
    if (!show) alertFill.style.width = '0%';
  }
  if (show) alertFill.style.width = Math.round(game.suspicion) + '%';
}

function updateHud() {
  moneyValue.textContent = '€' + game.money;
  goalValue.textContent = '€' + GOAL;
  moneyBar.style.width = clamp(game.money / GOAL * 100, 0, 100) + '%';
  let html = '';
  for (let i = 0; i < MAX_STOCK; i++) html += '<span class="bag' + (i < game.stock ? '' : ' empty') + '"></span>';
  bagsEl.innerHTML = html;
  clientsValue.textContent = String(game.customers.length);
  renderMissions();
  updateStreakUi();
  renderHotbar2d();
  if (game.invOpen) renderInventory();
}

/* ---------- INVENTARIO 2D: 5 SLOT (slot 1 = Pugni, bloccato) ---------- */
function hotbar2dSlot() {
  if (game.held === 'bag') return 1;
  if (game.held === 'energy') return 2;
  return 0;
}

function renderHotbar2d() {
  if (!hotbar2d) return;
  const slots = hotbar2d.querySelectorAll('.hslot');
  const defs = [
    { locked: true, icon: '👊', name: 'Pugni' },
    { kind: 'bag', icon: '🌿', name: 'Bustine', n: game.stock },
    { kind: 'energy', icon: '⚡', name: 'Energetiche', n: game.energy },
    null,
    null
  ];
  const cur = hotbar2dSlot();
  for (let i = 0; i < slots.length; i++) {
    const el = slots[i], it = defs[i];
    el.classList.toggle('sel', i === cur);
    el.classList.toggle('locked', i === 0);
    el.classList.toggle('empty', !it || (!it.locked && it.n <= 0));
    if (!it) {
      el.setAttribute('aria-label', 'Slot ' + (i + 1) + ' vuoto');
      el.innerHTML = '<span class="hslot-key">' + (i + 1) + '</span>';
    } else if (it.locked) {
      el.setAttribute('aria-label', 'Slot 1: ' + it.name + ' (bloccato)');
      el.innerHTML = '<span class="hslot-key">1</span><span class="hslot-ico" aria-hidden="true">' + it.icon + '</span><span class="hslot-lock" aria-hidden="true">🔒</span>';
    } else {
      el.setAttribute('aria-label', 'Slot ' + (i + 1) + ': ' + it.name + ' x' + it.n);
      el.innerHTML = '<span class="hslot-key">' + (i + 1) + '</span><span class="hslot-ico" aria-hidden="true">' + it.icon + '</span>' +
        (it.n > 0 ? '<span class="hslot-n">x' + it.n + '</span>' : '');
    }
  }
}

function selectHotbar2d(i) {
  if (game.state !== 'playing' || i < 0 || i > 4) return;
  if (window.__pino3d && window.__pino3d.isActive && window.__pino3d.isActive()) return;
  if (i === 0) {
    if (game.held) { game.held = null; sfx('click'); updateHud(); updatePrompt(getInteraction()); }
    else { sfx('click'); toast('Pugni selezionati.', 'info', 1200); }
    return;
  }
  if (i === 1) {
    if (game.stock <= 0) { sfx('deny'); toast('Slot 2 vuoto: nessuna bustina.', 'info', 1600); return; }
    if (game.held !== 'bag') takeInHand('bag'); else sfx('click');
    return;
  }
  if (i === 2) {
    if (game.energy <= 0) { sfx('deny'); toast('Slot 3 vuoto: nessuna energetica.', 'info', 1600); return; }
    if (game.held !== 'energy') takeInHand('energy'); else sfx('click');
    return;
  }
  sfx('deny');
  toast('Slot ' + (i + 1) + ' vuoto.', 'info', 1400);
}

/* ---------- NOME, ZAINO, CASA ---------- */
function heroName() {
  const m = meta();
  return (m && m.getName && m.getName()) || 'Pino';
}

function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function refreshHeroName() {
  const n = heroName();
  const nameInput = $('heroNameInput');
  if (nameInput && document.activeElement !== nameInput) nameInput.value = n;
  const idName = $('idName'); if (idName) idName.textContent = n;
  const storyName = $('storyName'); if (storyName) storyName.textContent = n;
  const pv = $('portrait'); if (pv) pv.setAttribute('aria-label', 'Ritratto di ' + n + ': capelli scuri con ciuffo folto, grandi occhiali neri rettangolari e maglietta chiara');
  if (staticMapSchool) staticMapSchool = buildStaticMap();
  if (game.invOpen) renderInventory();
}

function syncHeld() {
  if (game.held === 'bag' && game.stock <= 0) game.held = null;
  if (game.held === 'energy' && game.energy <= 0) game.held = null;
}

function invRow(kind, label, sub, count, held) {
  return '<div class="inv-item' + (held ? ' held' : '') + (count <= 0 ? ' empty' : '') + '">' +
    '<span class="inv-ico ' + kind + '" aria-hidden="true">' + (kind === 'bag' ? '🌿' : '⚡') + '</span>' +
    '<span class="inv-info"><strong>' + label + '</strong><small>' + sub + '</small></span>' +
    '<span class="inv-count">x' + count + '</span>' +
    '<button class="inv-mini" type="button" data-inv="take" data-kind="' + kind + '"' + (count <= 0 || game.state !== 'playing' ? ' disabled' : '') + '>' + (held ? 'Riponi' : 'In mano') + '</button>' +
    '</div>';
}

function renderInventory() {
  if (!invBody) return;
  const heldLabel = game.held === 'bag' ? 'Bustina' : game.held === 'energy' ? 'Energetica' : 'Niente';
  let html = '<div class="inv-head"><span class="inv-title">Zaino di ' + escHtml(heroName()) + '</span>' +
    '<button class="inv-x" type="button" data-inv="close" aria-label="Chiudi zaino">✕</button></div>';
  html += '<div class="inv-hand' + (game.held ? ' on' : '') + '"><span class="inv-k">In mano</span><strong>' + heldLabel + '</strong>' +
    (game.held === 'energy' ? '<button class="inv-mini use" type="button" data-inv="use">Bevi (Q)</button>' : game.held === 'bag' ? '<button class="inv-mini" type="button" data-inv="drop">Metti giù</button>' : '') +
    '</div>';
  html += '<div class="inv-list">' +
    invRow('bag', 'Bustina', 'mercia · vendila con E', game.stock, game.held === 'bag') +
    invRow('energy', 'Energetica', 'scatto · bevila con Q', game.energy, game.held === 'energy') +
    '</div>';
  if (game.boost > 0) html += '<div class="inv-boost">⚡ Scatto attivo · ' + Math.ceil(game.boost) + 's</div>';
  html += '<div class="inv-foot">Armadio di casa: ' + game.stash.bags + ' bustine · ' + game.stash.energy + ' energetiche</div>';
  invBody.innerHTML = html;
}

function updateInventoryBoost() {
  if (!game.invOpen || !invBody) return;
  const el = invBody.querySelector('.inv-boost');
  if (el) el.textContent = '⚡ Scatto attivo · ' + Math.ceil(game.boost) + 's';
  else renderInventory();
}

function toggleInventory(force) {
  if (game.state !== 'playing') { closeInventory(); return; }
  const open = force != null ? force : !game.invOpen;
  if (open === game.invOpen) return;
  game.invOpen = open;
  if (invPanel) invPanel.classList.toggle('hidden', !open);
  if (invBtn) invBtn.classList.toggle('active', open);
  if (open) renderInventory();
  sfx('click');
}

function closeInventory() {
  if (!game.invOpen) return;
  game.invOpen = false;
  if (invPanel) invPanel.classList.add('hidden');
  if (invBtn) invBtn.classList.remove('active');
}

function takeInHand(kind) {
  if (game.state !== 'playing') return;
  if (kind === 'bag' && game.stock <= 0) { sfx('deny'); return; }
  if (kind === 'energy' && game.energy <= 0) { sfx('deny'); return; }
  if (game.held === kind) {
    game.held = null;
    toast('Hai messo giù l\'oggetto.', 'info', 1500);
  } else {
    game.held = kind;
    toast(kind === 'bag' ? 'Bustina in mano: vendila a un cliente con E.' : 'Energetica in mano: premila con Q per berla.', 'info', 2200);
  }
  sfx('click');
  updateHud();
  updatePrompt(getInteraction());
}

function drinkEnergy() {
  if (game.state !== 'playing') return;
  if (game.energy <= 0) { syncHeld(); return; }
  game.energy -= 1;
  if (game.held === 'energy') game.held = null;
  game.boost = BOOST_DUR;
  sfx('restock');
  addFloat(game.player.x, game.player.y - 108, 'Scatto!', '#62c8f2');
  toast('Bevi l\'energetica: corri più veloce per ' + BOOST_DUR + ' secondi!', 'good', 2400);
  updateHud();
  updatePrompt(getInteraction());
}

function useHeld() {
  if (game.state !== 'playing') return;
  if (game.held === 'energy') drinkEnergy();
  else if (game.held === 'bag') toast('Tieni la bustina in mano: avvicinati a un cliente e premi E.', 'info', 2000);
  else toast('Pugni selezionati: nessun oggetto da usare. Scegli uno slot con un oggetto (2-5) nell\'inventario.', 'info', 2200);
}

function persistHome() {
  if (meta() && meta().setHome) meta().setHome({ bags: game.stash.bags, energy: game.stash.energy });
}

function renderStorage() {
  if (!storageBody) return;
  const row = (label, zaino, stash, maxZ, maxS, kind, ico) =>
    '<div class="st-row">' +
      '<div class="st-name"><span class="inv-ico ' + kind + '" aria-hidden="true">' + ico + '</span>' + label + '</div>' +
      '<div class="st-side"><span class="st-count">Zaino <b>' + zaino + '/' + maxZ + '</b></span>' +
        '<button class="st-btn" type="button" data-transfer="' + kind + '" data-dir="in"' + (zaino > 0 && stash < maxS ? '' : ' disabled') + '>Deposita →</button></div>' +
      '<div class="st-side"><span class="st-count">Armadio <b>' + stash + '/' + maxS + '</b></span>' +
        '<button class="st-btn" type="button" data-transfer="' + kind + '" data-dir="out"' + (stash > 0 && zaino < maxZ ? '' : ' disabled') + '>← Prendi</button></div>' +
    '</div>';
  storageBody.innerHTML =
    row('Bustine', game.stock, game.stash.bags, MAX_STOCK, MAX_STASH_BAGS, 'bag', '🌿') +
    row('Energetiche', game.energy, game.stash.energy, MAX_ENERGY, MAX_STASH_ENERGY, 'energy', '⚡');
}

function openStorage() {
  if (game.state !== 'playing' || game.location !== 'home') return;
  game.storageOpen = true;
  input.clear();
  closeInventory();
  if (storageModal) storageModal.classList.remove('hidden');
  renderStorage();
  sfx('click');
}

function closeStorage() {
  if (!game.storageOpen) return;
  game.storageOpen = false;
  if (storageModal) storageModal.classList.add('hidden');
  persistHome();
  if (game.state === 'playing') updatePrompt(getInteraction());
}

function transferItem(kind, dir) {
  if (!game.storageOpen) return;
  let ok = false;
  if (kind === 'bag') {
    if (dir === 'in' && game.stock > 0 && game.stash.bags < MAX_STASH_BAGS) { game.stock -= 1; game.stash.bags += 1; ok = true; }
    else if (dir === 'out' && game.stash.bags > 0 && game.stock < MAX_STOCK) { game.stash.bags -= 1; game.stock += 1; ok = true; }
  } else if (kind === 'energy') {
    if (dir === 'in' && game.energy > 0 && game.stash.energy < MAX_STASH_ENERGY) { game.energy -= 1; game.stash.energy += 1; ok = true; }
    else if (dir === 'out' && game.stash.energy > 0 && game.energy < MAX_ENERGY) { game.energy += 1; game.stash.energy -= 1; ok = true; }
  }
  if (!ok) { sfx('deny'); return; }
  syncHeld();
  sfx('click');
  persistHome();
  renderStorage();
  updateHud();
}

function takeEnergy() {
  if (game.energy >= MAX_ENERGY || !game.fridgeReady) return;
  game.energy += 1;
  game.fridgeReady = false;
  sfx('restock');
  addFloat(HOME_SPOTS.fridge.x, HOME_SPOTS.fridge.y - 70, '+1 energetica', '#8ff0b2');
  toast('Hai preso un\'energetica dal frigo. Apri lo zaino con I e scegli «In mano».', 'good', 2800);
  updateHud();
  updatePrompt(getInteraction());
}

function sleepHome() {
  if (game.state !== 'playing' || game.location !== 'home' || game.sleepT > 0) return;
  game.sleepT = 2.4;
  game.sleepDone = false;
  input.clear();
  game.player.moving = false;
  if (sleepFade) sleepFade.classList.add('show');
  sfx('restock');
}

function updateSleep(dt) {
  if (game.sleepT <= 0) return;
  game.sleepT = Math.max(0, game.sleepT - dt);
  if (!game.sleepDone && game.sleepT <= 1.25) {
    game.sleepDone = true;
    game.fridgeReady = true;
    game.suspicion = 0; game.seen = false;
    game.streak = 0; game.streakTimer = 0;
    game.grace = Math.max(game.grace, 1.0);
    game.teachers.forEach((t) => { t.alerted = false; t.loseTimer = 0; t.sees = false; });
    game.bellTimer = Math.max(game.bellTimer, 16);
    hideAlertBanner();
    persistHome();
    if (meta() && meta().save) meta().save();
    addFloat(game.player.x, game.player.y - 112, 'Riposato!', '#8ff0b2');
    toast('Sveglio e riposato: frigo rifornito, professori calmi, partita salvata.', 'good', 3200);
  }
  if (game.sleepT <= 0 && sleepFade) sleepFade.classList.remove('show');
}

function goLocation(loc) {
  if (game.doorCd > 0) return;
  game.doorCd = 0.7;
  game.location = loc === 'home' ? 'home' : 'school';
  const p = game.player;
  if (game.location === 'home') {
    p.x = 640; p.y = 648;
    game.suspicion = 0; game.seen = false;
    game.teachers.forEach((t) => { t.alerted = false; t.loseTimer = 0; t.sees = false; });
    hideAlertBanner();
    closeInventory();
    toast('Sei a casa. Dormi, riorganizza l\'armadio o prendi un\'energetica dal frigo.', 'info', 2800);
  } else {
    p.x = 640; p.y = 674;
    closeStorage();
    toast('Sei tornato a scuola. Le aule sono aperte: puoi nasconderti lì.', 'info', 2600);
  }
  p.flip = 1; p.moving = false;
  lastZoneKey = ''; lastPromptKey = '';
  sfx('click');
  updateZone(true); updateHud(); updatePrompt(getInteraction());
}


/* ---------- OBIETTIVI SECONDARI ---------- */
function setupMissions() {
  const pool = MISSION_DEFS.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
  }
  game.missions = pool.slice(0, 3).map((def) => ({ def, progress: 0, done: false }));
  game.missionsDone = 0;
  game.missionBonus = 0;
  game.allMissionsAwarded = false;
}

function renderMissions() {
  if (!missionsList) return;
  let html = '';
  let doneCount = 0;
  for (const m of game.missions) {
    if (m.def.track) {
      m.progress = clamp(Math.floor(m.def.track(game)), 0, m.def.target);
      if (m.done) m.progress = m.def.target;
    }
    if (m.done) doneCount++;
    html += '<li class="mission' + (m.done ? ' done' : '') + '"><span class="mission-dot"></span>' +
      '<span class="mission-text">' + m.def.label + '</span>' +
      '<span class="mission-val">' + m.progress + '/' + m.def.target + '</span></li>';
  }
  missionsList.innerHTML = html;
  missionsCount.textContent = doneCount + '/3';
  missionsCard.classList.toggle('all-done', doneCount === 3);
}

function updateMissions() {
  if (game.state !== 'playing') return;
  let changed = false;
  for (const m of game.missions) {
    if (m.done) continue;
    const p = clamp(Math.floor(m.def.track(game)), 0, m.def.target);
    m.progress = p;
    if (p >= m.def.target) {
      m.done = true;
      game.missionsDone += 1;
      game.missionBonus += m.def.reward;
      game.money += m.def.reward;
      changed = true;
      sfx('mission');
      addFloat(game.player.x, game.player.y - 112, 'Obiettivo! +€' + m.def.reward, '#8ff0b2');
      toast('Obiettivo completato: ' + m.def.label + ' · +€' + m.def.reward, 'good', 3200);
    }
  }
  if (changed) {
    renderMissions();
    if (game.missionsDone === 3 && !game.allMissionsAwarded) {
      game.allMissionsAwarded = true;
      unlockAch('all_missions');
    }
    if (game.money >= GOAL) checkGoal();
    updateHud();
    updatePrompt(getInteraction());
  }
}

function updateStreakUi() {
  if (!streakChip) return;
  const on = game.streak >= 2 && game.streakTimer > 0 && game.state === 'playing';
  streakChip.classList.toggle('hidden', !on);
  if (on) streakValue.textContent = 'x' + game.streak;
}

function checkGoal() {
  if (game.state !== 'playing' || game.pendingWin > 0) return;
  if (game.phase === 'pay') return;
  if (game.money < GOAL) return;
  // Atto 2: i soldi ci sono, ma la gita si paga in segreteria.
  game.phase = 'pay';
  triggerBell();
  toast("Hai €100! Ora versa la quota alla segreteria, in fondo all'atrio: avvicinati al bancone e premi E.", 'good', 5600);
  addFloat(game.player.x, game.player.y - 112, 'Vai in segreteria!', '#ffe26b');
  updatePrompt(getInteraction());
}

function startPayment() {
  if (game.state !== 'playing' || game.phase !== 'pay' || game.pendingWin > 0) return;
  game.pendingWin = 1.35;
  game.suspicion = 0; game.seen = false;
  game.teachers.forEach((t) => { t.alerted = false; t.loseTimer = 0; t.sees = false; });
  hideAlertBanner();
  sfx('restock');
  addFloat(SECRETARY.desk.x + SECRETARY.desk.w / 2, SECRETARY.desk.y - 48, 'Quota versata!', '#8ff0b2');
  for (let i = 0; i < 16; i++) {
    particles.push({
      type: 'coin', x: SECRETARY.desk.x + rand(10, SECRETARY.desk.w - 10), y: SECRETARY.desk.y - 6 + rand(-6, 6),
      vx: rand(-70, 70), vy: rand(-230, -110), gravity: 430, life: rand(0.7, 1.05), maxLife: 1.05,
      size: rand(4.8, 6.2), rot: rand(-0.4, 0.4), vr: rand(-6, 6), color: '#ffd34d'
    });
  }
  toast('Quota versata alla segreteria. La gita è pagata!', 'good', 2600);
  updatePrompt(null);
}

function updateZone(force) {
  const z = getZone();
  if (!force && z.id === lastZoneKey) return;
  lastZoneKey = z.id;
  zoneName.textContent = z.name;
  zoneSub.textContent = z.sub;
  zoneChip.classList.toggle('safe', z.safe);
  zoneChip.classList.toggle('danger', !z.safe);
}

/* ---------- Clienti ---------- */
function spawnCustomer(bathId, offerOpt, patienceOpt) {
  const spots = SPOTS[bathId];
  const used = new Set(game.customers.filter((c) => c.bath === bathId).map((c) => c.spot));
  const free = [];
  for (let i = 0; i < spots.length; i++) if (!used.has(i)) free.push(i);
  if (!free.length) return false;
  const spotIndex = pick(free), s = spots[spotIndex];
  const active = new Set(game.customers.map((c) => c.name));
  const pool = NAMES.filter((n) => !active.has(n));
  const name = pick(pool.length ? pool : NAMES);
  const hat = pick(CAP_COLORS);
  const d = diff();
  let special = null;
  const roll = Math.random();
  if (roll < 0.16) special = 'generoso'; else if (roll < 0.34) special = 'frettoloso';
  let patience, offer;
  if (offerOpt != null) {
    offer = offerOpt;
    patience = patienceOpt == null ? rand(36, 46) : patienceOpt;
  } else if (special === 'generoso') {
    offer = Math.floor(rand(19, 27));
    patience = rand(26, 34);
  } else if (special === 'frettoloso') {
    offer = Math.floor(rand(13, 21));
    patience = rand(14, 19);
  } else {
    offer = Math.floor(rand(9, 16));
    patience = patienceOpt == null ? rand(36, 46) : patienceOpt;
  }
  patience *= d.patience;
  const doorX = bathId === 'west' ? 220 : 1065;
  const cu = {
    id: game.nextId++, bath: bathId, spot: spotIndex, x: s.x, y: s.y, name, special,
    offer,
    patience, maxPatience: patience, phase: rand(0, 6.28),
    flip: s.x > doorX ? -1 : 1,
    look: { skin: pick(SKINS), hair: pick(HAIRS), style: pick(HAIR_STYLES), hat: hat.hat, hatDark: hat.hatDark, hoodie: pick(HOODIES) }
  };
  game.customers.push(cu);
  return true;
}

function updateSpawns(dt) {
  if (game.pendingWin > 0 || game.phase === 'pay') return;
  game.spawnTimer -= dt;
  if (game.spawnTimer > 0) return;
  if (game.customers.length >= 4) { game.spawnTimer = 1.4; return; }
  const count = (b) => game.customers.filter((c) => c.bath === b).length;
  const options = ['west', 'east'].filter((b) => count(b) < 2);
  if (!options.length) { game.spawnTimer = 1.4; return; }
  const minCount = Math.min.apply(null, options.map(count));
  const pool = options.filter((b) => count(b) === minCount);
  const bath = pick(pool);
  if (spawnCustomer(bath)) {
    const last = game.customers[game.customers.length - 1];
    sfx(last && last.special === 'generoso' ? 'streak' : 'spawn');
    updateHud();
  }
  game.spawnTimer = rand(4.2, 6.2) * diff().spawn * (1 - 0.22 * Math.min(1, game.money / GOAL));
}

/* ---------- Interazione ---------- */
function getInteraction() {
  if (game.state !== 'playing' || game.pendingWin > 0) return null;
  if (game.storageOpen) return null;
  const p = game.player;
  if (game.location === 'home') {
    if (game.sleepT > 0) return null;
    const dist = (s) => Math.hypot(p.x - s.x, p.y - s.y);
    if (dist(HOME_SPOTS.bed) < HOME_SPOTS.bed.radius) return { type: 'sleep', label: 'Dormi nel letto', sub: 'Riposati, rifornisci il frigo e salva' };
    if (dist(HOME_SPOTS.wardrobe) < HOME_SPOTS.wardrobe.radius) return { type: 'organize', label: "Organizza l'armadio", sub: 'Sposta le cose tra zaino e armadio' };
    if (dist(HOME_SPOTS.fridge) < HOME_SPOTS.fridge.radius) {
      if (game.energy >= MAX_ENERGY) return { type: 'fridge-full', label: 'Hai già il massimo di energetiche', sub: `${game.energy}/${MAX_ENERGY} nello zaino`, disabled: true };
      if (!game.fridgeReady) return { type: 'fridge-empty', label: 'Frigo vuoto', sub: 'Dormi per ritrovare le scorte', disabled: true };
      return { type: 'fridge', label: 'Prendi un energetica', sub: 'Finisce nello zaino' };
    }
    if (dist(HOME_SPOTS.door) < HOME_SPOTS.door.radius) return { type: 'leaveHome', label: 'Esci di casa', sub: 'Torna a scuola' };
    return null;
  }
  if (game.phase === 'pay') {
    const dSec = Math.hypot(p.x - SECRETARY.x, p.y - SECRETARY.y);
    if (dSec < SECRETARY.radius) return { type: 'pay', label: 'Versa la quota', sub: '€100 · paga la gita' };
  }
  let best = null, bestD = 64;
  for (const c of game.customers) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) { bestD = d; best = c; }
  }
  if (best) {
    if (game.stock > 0) return { type: 'sell', customer: best, label: 'Vendi a ' + best.name, bonus: best.offer };
    return { type: 'nostock', label: 'Buste finite!', sub: "Torna all'armadietto in atrio", disabled: true };
  }
  const dLock = Math.hypot(p.x - LOCKER.px, p.y - LOCKER.py);
  if (dLock < LOCKER.radius) {
    if (game.stock >= MAX_STOCK) return { type: 'locker-full', label: 'Armadietto pieno', sub: `Hai già ${MAX_STOCK}/${MAX_STOCK} bustine`, disabled: true };
    return { type: 'restock', label: "Rifornisci l'armadietto", sub: `Buste: ${game.stock}/${MAX_STOCK} → ${MAX_STOCK}/${MAX_STOCK}` };
  }
  if (Math.hypot(p.x - HOME_DOOR.x, p.y - HOME_DOOR.y) < HOME_DOOR.radius) {
    return { type: 'goHome', label: 'Vai a casa', sub: 'Dormi, armadio, frigo' };
  }
  return null;
}

function updatePrompt(it) {
  const key = it ? [it.type, it.label, it.sub || '', it.bonus || '', it.disabled ? '1' : '0'].join('|') : 'none';
  if (key === lastPromptKey) return;
  lastPromptKey = key;
  if (!it) {
    promptEl.classList.add('hidden');
    promptEl.dataset.action = '0';
    promptEl.innerHTML = '';
    return;
  }
  promptEl.classList.remove('hidden');
  promptEl.classList.toggle('disabled', !!it.disabled);
  promptEl.dataset.action = it.disabled ? '0' : '1';
  if (it.disabled) {
    promptEl.innerHTML = '<span class="prompt-info">' + (it.type === 'nostock' ? '!' : 'i') + '</span><span class="prompt-text"><span class="prompt-label">' + it.label + '</span><span class="prompt-sub">' + (it.sub || '') + '</span></span>';
  } else {
    promptEl.innerHTML = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">' + it.label + '</span>' + (it.sub ? '<span class="prompt-sub">' + it.sub + '</span>' : '') + '</span>' + (it.bonus ? '<span class="prompt-bonus">+€' + it.bonus + '</span>' : '');
  }
}

function handleAction() {
  if (game.state !== 'playing' || game.pendingWin > 0) return;
  const it = getInteraction();
  if (!it) return;
  if (it.type === 'sell') sellTo(it.customer);
  else if (it.type === 'restock') restock();
  else if (it.type === 'pay') startPayment();
  else if (it.type === 'sleep') sleepHome();
  else if (it.type === 'organize') openStorage();
  else if (it.type === 'fridge') takeEnergy();
  else if (it.type === 'goHome') goLocation('home');
  else if (it.type === 'leaveHome') goLocation('school');
  else if (it.type === 'nostock') { sfx('deny'); toast("Hai finito la merce. Torna all'armadietto in atrio.", 'warn', 2500); }
  else sfx('deny');
  updatePrompt(getInteraction());
}

function sellTo(c) {
  const idx = game.customers.indexOf(c);
  if (idx < 0) return;
  game.customers.splice(idx, 1);

  // Serie: vendite ravvicinate danno un bonus in contanti
  if (game.streakTimer > 0) game.streak += 1; else game.streak = 1;
  game.streakTimer = 11;
  if (game.streak > game.streakBest) game.streakBest = game.streak;
  const bonus = game.streak >= 2 ? Math.min(game.streak - 1, 5) : 0;
  const payout = c.offer + bonus;

  game.money += payout;
  game.stock -= 1;
  syncHeld();
  game.stats.sold += 1;
  game.cleanSales += 1;
  if (c.special) game.stats.special += 1;
  if (game.bellActive > 0) game.bellSales += 1;
  if (game.thirdSpawned) game.viceSales += 1;
  sfx('sale');
  if (bonus > 0) setTimeout(() => sfx('streak'), 180);
  spawnSaleParticles(c);
  addFloat(c.x, c.y - 86, '+€' + payout, '#ffe26b');
  if (bonus > 0) addFloat(c.x, c.y - 116, 'Serie x' + game.streak + ' · +€' + bonus, '#ffab6b');
  let note = '';
  if (c.special === 'generoso') note = ' Cliente generoso!';
  else if (c.special === 'frettoloso') note = ' Cliente frettoloso servito in tempo!';
  toast(`${c.name} è andato via felice. +€${payout}.${note}`, 'good', 2300);

  if (game.stats.sold === 1) unlockAch('first_sale');
  if (game.streakBest >= 3) unlockAch('streak3');
  if (game.cleanSales >= 3) unlockAch('clean3');
  if (game.thirdSpawned && game.stats.caught === 0 && game.money >= 55) unlockAch('vice_evade');

  updateHud();
  updateMissions();
  if (game.money >= GOAL) checkGoal();
  else maybeSpawnThirdTeacher();
  updatePrompt(getInteraction());
}

function maybeSpawnThirdTeacher() {
  if (game.thirdSpawned || game.money < diff().vice) return;
  game.thirdSpawned = true;
  const def = Object.assign({}, VICE_DEF);
  const fromRight = game.player.x <= 640;
  def.x = fromRight ? 1216 : 64;
  def.dir = fromRight ? -1 : 1;
  game.teachers.push(makeTeacher(def));
  sfx('third');
  toast('Attenzione: il vicepreside Tollis è uscito dalla sala professori!', 'warn', 3800);
}

function restock() {
  const added = MAX_STOCK - game.stock;
  if (added <= 0) return;
  game.stock = MAX_STOCK;
  sfx('restock');
  spawnRestockParticles();
  addFloat(540, 552, '+' + added + (added === 1 ? ' bustina' : ' bustine'), '#8ff0b2');
  toast(`Armadietto aperto: ${added} ${added === 1 ? 'bustina recuperata' : 'bustine recuperate'}.`, 'good', 2200);
  updateHud();
  updatePrompt(getInteraction());
}

/* ---------- Effetti ---------- */
function addFloat(x, y, text, color) {
  floats.push({ x, y, text, color, life: 1.25, maxLife: 1.25, vy: -34 });
}

function spawnSaleParticles(c) {
  const cols = ['#6fe08f', '#48c46d', '#9bf0a5', '#37a75a'];
  for (let i = 0; i < 10; i++) particles.push({ type: 'coin', x: c.x + rand(-8, 8), y: c.y - 38 + rand(-10, 10), vx: rand(-95, 95), vy: rand(-235, -95), gravity: 430, life: rand(0.7, 1.05), maxLife: 1.05, size: rand(4.8, 6.2), rot: rand(-0.4, 0.4), vr: rand(-6, 6), color: '#ffd34d' });
  for (let i = 0; i < 9; i++) particles.push({ type: 'leaf', x: c.x + rand(-10, 10), y: c.y - 40 + rand(-10, 10), vx: rand(-70, 70), vy: rand(-120, -20), gravity: 70, life: rand(0.8, 1.25), maxLife: 1.25, size: rand(4.5, 7), rot: rand(0, 6.28), vr: rand(-5, 5), color: pick(cols) });
  for (let i = 0; i < 5; i++) particles.push({ type: 'spark', x: c.x + rand(-16, 16), y: c.y - 40 + rand(-14, 14), vx: rand(-30, 30), vy: rand(-50, 10), gravity: 0, life: rand(0.4, 0.7), maxLife: 0.7, size: rand(1.6, 3), rot: 0, vr: 0, color: '#fff6c9' });
}

function spawnRestockParticles() {
  for (let i = 0; i < 14; i++) particles.push({ type: 'spark', x: 480 + rand(-16, 20), y: 575 + rand(-26, 26), vx: rand(-45, 45), vy: rand(-75, -15), gravity: -20, life: rand(0.5, 0.9), maxLife: 0.9, size: rand(1.8, 3.4), rot: 0, vr: 0, color: i % 2 ? '#ffe26b' : '#9ff0b8' });
}

function spawnConfetti() {
  const cols = ['#ffd23f', '#4fe08a', '#ff6b8a', '#62c8f2', '#fff3d6', '#b38cff'];
  for (let i = 0; i < 90; i++) particles.push({ type: 'confetti', x: rand(60, W - 60), y: rand(-120, H * 0.5), vx: rand(-90, 90), vy: rand(40, 160), gravity: 100, life: rand(2.2, 3.6), maxLife: 3.6, size: rand(6, 12), rot: rand(0, 6.28), vr: rand(-9, 9), color: pick(cols) });
}

function updateEffects(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.vy += (p.gravity || 0) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.rot += (p.vr || 0) * dt;
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.life -= dt;
    if (f.life <= 0) { floats.splice(i, 1); continue; }
    f.y += f.vy * dt;
    f.vy *= (1 - 0.9 * dt);
  }
}

/* ---------- Sequestro, vittoria, avvio, pausa ---------- */
function bustPlayer(teacher) {
  if (game.state !== 'playing') return;
  const lostBags = Math.min(game.stock, 2);
  game.stock -= lostBags;
  const lostCash = Math.min(game.money, 10);
  game.money -= lostCash;
  game.stats.caught += 1;
  game.state = 'busted';
  game.bustTimer = 1.85;
  game.pendingWin = 0; game.suspicion = 0; game.seen = false;
  game.streak = 0; game.streakTimer = 0; game.cleanSales = 0;
  input.clear();
  game.teachers.forEach((t) => { t.alerted = false; t.loseTimer = 0; t.sees = false; });
  game.player.moving = false;
  hideAlertBanner(); updateHud(); updatePrompt(null); syncTouch();

  bustTitle.textContent = `${teacher.name} ti ha beccato!`;
  const parts = [];
  if (lostBags > 0) parts.push(`−${lostBags} ${lostBags === 1 ? 'bustina' : 'bustine'}`);
  if (lostCash > 0) parts.push(`−€${lostCash}`);
  bustDetail.textContent = parts.length ? parts.join(' · ') : 'Solo una nota disciplinare.';
  setOverlay(bustScreen, true);
  shell.classList.remove('hit-flash'); void shell.offsetWidth; shell.classList.add('hit-flash');
  sfx('caught');
}

function finishBust() {
  if (game.state !== 'busted') return;
  game.state = 'playing';
  setOverlay(bustScreen, false);
  const p = game.player;
  p.x = SPAWN.x; p.y = SPAWN.y; p.flip = 1; p.moving = false;
  game.grace = 1.5; game.suspicion = 0; game.seen = false; game.pendingWin = 0;
  game.teachers.forEach((t) => { t.alerted = false; t.loseTimer = 0; t.sees = false; });
  lastPromptKey = '';
  hideAlertBanner(); syncTouch();
  toast('Sei di nuovo in atrio. Occhio ai professori!', 'warn', 2400);
  updateHud(); updatePrompt(getInteraction()); updateZone(true);
}

function winGame() {
  if (game.state !== 'playing') return;
  game.state = 'won'; game.pendingWin = 0; game.seen = false; game.suspicion = 0;
  input.clear();
  game.teachers.forEach((t) => { t.alerted = false; t.loseTimer = 0; t.sees = false; });
  hideAlertBanner(); updatePrompt(null); syncTouch();
  winMoney.textContent = '€' + game.money;
  winSold.textContent = String(game.stats.sold);
  winTime.textContent = formatTime(game.stats.time);
  winCaught.textContent = String(game.stats.caught);
  winMissed.textContent = String(game.stats.missed);
  winQuote.textContent = pick(WIN_QUOTES);
  if (winMissions) {
    winMissions.textContent = 'Obiettivi secondari: ' + game.missionsDone + '/3' +
      (game.missionBonus > 0 ? ' · bonus +€' + game.missionBonus : '') +
      ' · Serie massima x' + Math.max(1, game.streakBest);
  }
  setOverlay(winScreen, true);
  sfx('win'); spawnConfetti();

  // Traguardi e record
  unlockAch('first_win');
  if (game.stats.time < 100) unlockAch('speed_win');
  if (game.money >= 140) unlockAch('rich_win');
  if (game.stats.missed === 0) unlockAch('no_missed');
  if (game.difficulty === 'difficile') unlockAch('hard_win');
  if (game.thirdSpawned && game.stats.caught === 0) unlockAch('vice_evade');
  if (meta()) meta().saveRecord('mode2d', { money: game.money, time: game.stats.time, streak: game.streakBest });
}

function resetGame() {
  game.phase = 'deal';
  game.location = 'school'; game.held = null; game.energy = 0; game.boost = 0; game.fridgeReady = true;
  game.sleepT = 0; game.sleepDone = false; game.doorCd = 0; game.invOpen = false; game.storageOpen = false;
  const stH = meta() && meta().getHome ? meta().getHome() : null;
  game.stash = { bags: stH ? stH.bags || 0 : 0, energy: stH ? stH.energy || 0 : 0 };
  game.money = 0; game.stock = MAX_STOCK;
  game.suspicion = 0; game.seen = false; game.pendingWin = 0; game.grace = 1.2; game.bustTimer = 0;
  game.spawnTimer = 4.2; game.thirdSpawned = false; game.nextId = 1;
  game.difficulty = meta() ? meta().getDifficulty() : 'normale';
  if (!DIFFICULTY[game.difficulty]) game.difficulty = 'normale';
  game.streak = 0; game.streakTimer = 0; game.streakBest = 0;
  game.cleanSales = 0; game.viceSales = 0; game.bellSales = 0;
  game.bellTimer = rand(14, 19); game.bellActive = 0;
  game.stats = { sold: 0, caught: 0, missed: 0, time: 0, special: 0 };
  setupMissions();
  game.teachers = TEACHER_DEFS.map(makeTeacher);
  game.customers = [];
  game.player = { x: SPAWN.x, y: SPAWN.y, flip: 1, walk: 0, moving: false, stepTimer: 0 };
  if (winMissions) winMissions.textContent = '';
  input.clear(); particles.length = 0; floats.length = 0;
  lastPromptKey = ''; lastZoneKey = '';
  hideAlertBanner();
  promptEl.classList.add('hidden'); promptEl.dataset.action = '0'; promptEl.innerHTML = '';
  toastStack.innerHTML = '';
  closeInventory();
  if (storageModal) storageModal.classList.add('hidden');
  if (sleepFade) sleepFade.classList.remove('show');
  spawnCustomer('west', 11, 44);
  spawnCustomer('east', 13, 44);
  updateHud(); updateZone(true);
}

function startGame() {
  if (window.__pino3d && window.__pino3d.deactivate) window.__pino3d.deactivate();
  closeActionBar({ relock: false });
  ensureAudio();
  resetGame();
  game.state = 'playing';
  setOverlay(startScreen, false); setOverlay(pauseScreen, false); setOverlay(bustScreen, false); setOverlay(winScreen, false);
  if (settingsScreen) setOverlay(settingsScreen, false);
  shell.classList.remove('hit-flash');
  hud.classList.remove('hidden');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  syncTouch(); updateHud(); updatePrompt(getInteraction()); updateZone(true);
  lastFrame = performance.now();
  const d = diff();
  toast('Intervallo · ' + d.label + ': entra in un bagno e premi E vicino a un cliente. Evita i coni gialli dei prof!', 'info', 6000);
  setTimeout(() => {
    if (game.state === 'playing') toast('Obiettivi secondari: ' + game.missions.map((m) => m.def.label).join(' · '), 'info', 5200);
  }, 3600);
  sfx('click');
}

function pauseGame() {
  if (game.state !== 'playing' || game.storageOpen) return;
  closeActionBar({ relock: false });
  closeInventory();
  game.state = 'paused'; input.clear();
  setOverlay(pauseScreen, true); syncTouch();
}

function resumeGame() {
  if (game.state !== 'paused') return;
  game.state = 'playing';
  setOverlay(pauseScreen, false);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  syncTouch(); lastFrame = performance.now(); sfx('click');
}

/* ---------- IMPOSTAZIONI ---------- */
function syncSettingsUi() {
  const on = !!(meta() && meta().getSettings && meta().getSettings().firstPerson);
  document.querySelectorAll('.view-opt').forEach((b) => {
    const active = (b.dataset.view === 'first') === on;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}

function applyFirstPerson(on) {
  if (meta() && meta().setSettings) meta().setSettings({ firstPerson: !!on });
  syncSettingsUi();
  if (window.__pino3d && window.__pino3d.setFirstPerson) window.__pino3d.setFirstPerson(!!on);
}

function openSettings() {
  syncSettingsUi();
  setOverlay(settingsScreen, true);
  sfx('click');
}

function closeSettings() {
  setOverlay(settingsScreen, false);
  sfx('click');
}

window.isSettingsOpen = () => !!(settingsScreen && !settingsScreen.classList.contains('hidden'));
window.closeSettingsScreen = closeSettings;

function goToMenu() {
  if (window.__pino3d && window.__pino3d.deactivate) window.__pino3d.deactivate();
  closeActionBar({ relock: false });
  game.state = 'menu';
  setOverlay(startScreen, true); setOverlay(pauseScreen, false); setOverlay(bustScreen, false); setOverlay(winScreen, false);
  if (achScreen) setOverlay(achScreen, false);
  if (settingsScreen) setOverlay(settingsScreen, false);
  hud.classList.add('hidden');
  resetGame(); syncTouch();
}

function syncTouch() {
  const coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const threePlaying = !!(window.__pino3d && window.__pino3d.isPlaying && window.__pino3d.isPlaying());
  const active = coarse && (game.state === 'playing' || threePlaying);
  touchControls.classList.toggle('off', !active);
  touchControls.setAttribute('aria-hidden', String(!active));
}

/* ============================================================
   AGGIORNAMENTO DEL MONDO
   ============================================================ */
function updatePlayer(dt) {
  const p = game.player;
  if (game.pendingWin > 0 || game.sleepT > 0 || game.storageOpen) { p.moving = false; return; }
  let ix = 0, iy = 0;
  if (input.has('KeyA') || input.has('ArrowLeft')) ix -= 1;
  if (input.has('KeyD') || input.has('ArrowRight')) ix += 1;
  if (input.has('KeyW') || input.has('ArrowUp')) iy -= 1;
  if (input.has('KeyS') || input.has('ArrowDown')) iy += 1;
  if (ix !== 0 || iy !== 0) {
    const len = Math.hypot(ix, iy);
    ix /= len; iy /= len;
    const step = PLAYER_SPEED * (game.boost > 0 ? BOOST_MULT : 1) * dt;
    const nx = p.x + ix * step;
    if (!collidesAt(nx, p.y, PLAYER_RADIUS)) p.x = nx;
    const ny = p.y + iy * step;
    if (!collidesAt(p.x, ny, PLAYER_RADIUS)) p.y = ny;
    p.walk += dt * 10.5;
    p.moving = true;
    if (ix > 0.1) p.flip = 1; else if (ix < -0.1) p.flip = -1;
    // piccoli sbuffi di polvere sotto i piedi mentre cammina
    p.stepTimer = (p.stepTimer || 0) + dt;
    if (p.stepTimer > 0.2) {
      p.stepTimer = 0;
      particles.push({
        type: 'dust', x: p.x + rand(-5, 5), y: p.y + 2 + rand(-2, 2),
        vx: rand(-12, 12), vy: rand(-14, -4), gravity: -6,
        life: 0.5, maxLife: 0.5, size: rand(2.4, 4.2), rot: 0, vr: 0, color: '#fff7e6'
      });
    }
  } else {
    p.moving = false;
    p.stepTimer = 0;
  }
}

function updateCustomers(dt) {
  let changed = false;
  for (let i = game.customers.length - 1; i >= 0; i--) {
    const c = game.customers[i];
    c.patience -= dt;
    if (c.patience <= 0) {
      game.customers.splice(i, 1);
      game.stats.missed += 1;
      changed = true;
      toast(`${c.name} si è stufato e se n'è andato.`, 'warn', 2200);
      sfx('expire');
    }
  }
  if (changed) updateHud();
}

function updateTeachersAndCaught(dt) {
  const p = game.player;
  const protectedNow = game.grace > 0 || game.pendingWin > 0;
  const safe = isSafePoint(p.x, p.y);
  let anySees = false, seeingTeacher = null;

  for (const t of game.teachers) {
    let seesNow = false;
    const dx = p.x - t.x, dy = p.y - t.y, dist = Math.hypot(dx, dy);
    let canSee = !protectedNow && !safe && dist > 0.01 && dist <= CONE_LEN + 4;
    if (canSee) {
      const ux = dx / dist, uy = dy / dist;
      const hit = rayHitDistance(t.x, t.y, ux, uy, dist);
      if (hit < dist - 1.2) canSee = false;
    }

    if (t.alerted) {
      if (canSee) {
        const newDir = dx >= 0 ? 1 : -1;
        if (newDir !== t.dir) t.dir = newDir;
        const ang = Math.atan2(dy, dx);
        const base = t.dir >= 0 ? 0 : Math.PI;
        const diff = Math.atan2(Math.sin(ang - base), Math.cos(ang - base));
        if (Math.abs(diff) <= CONE_HALF + 0.04) { seesNow = true; t.loseTimer = 0; }
        else { t.loseTimer += dt; if (t.loseTimer > 0.55) { t.alerted = false; t.loseTimer = 0; } }
      } else {
        t.loseTimer += dt;
        if (t.loseTimer > 0.55) { t.alerted = false; t.loseTimer = 0; }
      }
    } else if (canSee) {
      const ang = Math.atan2(dy, dx);
      const base = t.dir >= 0 ? 0 : Math.PI;
      const diff = Math.atan2(Math.sin(ang - base), Math.cos(ang - base));
      if (Math.abs(diff) <= CONE_HALF) {
        t.alerted = true; t.loseTimer = 0;
        t.dir = dx >= 0 ? 1 : -1;
        seesNow = true;
      }
    }

    t.sees = seesNow;
    t.moving = false;
    if (seesNow) { anySees = true; if (!seeingTeacher) seeingTeacher = t; }

    if (!t.alerted) {
      if (t.pauseTimer > 0) {
        t.pauseTimer -= dt;
      } else {
        const factor = (1 + 0.12 * Math.min(1, game.money / GOAL)) * diff().speed;
        t.x += t.dir * t.baseSpeed * factor * dt;
        t.walk = (t.walk || 0) + dt * 8;
        t.moving = true;
        if (t.x >= t.endX) { t.x = t.endX; t.dir = -1; t.pauseTimer = t.pause; t.moving = false; }
        else if (t.x <= t.startX) { t.x = t.startX; t.dir = 1; t.pauseTimer = t.pause; t.moving = false; }
      }
    }
  }

  if (anySees) {
    if (!game.seen) sfx('alert');
    game.suspicion = Math.min(100, game.suspicion + 92 * diff().suspicion * dt);
  } else {
    game.suspicion = Math.max(0, game.suspicion - (game.bellActive > 0 ? 140 : 72) * dt);
  }
  game.seen = anySees;
  if (anySees && seeingTeacher && game.suspicion >= 100) bustPlayer(seeingTeacher);
}

function triggerBell() {
  const d = diff();
  game.bellActive = 4.2;
  game.bellTimer = rand(22, 32) * d.bell;
  for (const t of game.teachers) {
    t.alerted = false; t.loseTimer = 0; t.sees = false;
    t.pauseTimer = Math.max(t.pauseTimer, 4.0);
  }
  game.suspicion = 0; game.seen = false;
  hideAlertBanner();
  sfx('bell');
  toast('DRIIIIN! Suona la campanella: i professori si fermano a parlare. Approfittane!', 'warn', 3600);
}

function updateGame(dt) {
  game.stats.time += dt;
  if (game.doorCd > 0) game.doorCd = Math.max(0, game.doorCd - dt);
  if (game.grace > 0) game.grace = Math.max(0, game.grace - dt);
  if (game.sleepT > 0) updateSleep(dt);
  if (game.boost > 0) {
    game.boost = Math.max(0, game.boost - dt);
    if (game.boost === 0) {
      toast('L\'effetto dell\'energetica è svanito.', 'info', 1800);
      if (game.invOpen) renderInventory();
    } else if (game.invOpen) updateInventoryBoost();
  }
  if (game.location === 'school') {
    if (game.bellActive > 0) {
      game.bellActive = Math.max(0, game.bellActive - dt);
    } else {
      game.bellTimer -= dt;
      if (game.bellTimer <= 0 && game.pendingWin <= 0) triggerBell();
    }
  }
  if (game.streakTimer > 0) {
    game.streakTimer -= dt;
    if (game.streakTimer <= 0) {
      game.streakTimer = 0; game.streak = 0;
      updateStreakUi();
    }
  }
  if (game.pendingWin > 0) {
    game.pendingWin -= dt;
    if (game.pendingWin <= 0) { winGame(); return; }
  }
  updatePlayer(dt);
  if (game.location === 'school') {
    updateCustomers(dt);
    updateSpawns(dt);
    updateTeachersAndCaught(dt);
  }
  if (game.state !== 'playing') { updatePrompt(null); return; }
  updateZone(false);
  updatePrompt(getInteraction());
  updateAlertUi();
}

/* ============================================================
   DISEGNO — coni visivi, cartelli, fumetti, effetti
   ============================================================ */
function drawCones(c) {
  for (const t of game.teachers) {
    const alerted = t.alerted;
    const base = t.dir >= 0 ? 0 : Math.PI;
    const a0 = base - CONE_HALF;
    const pts = [];
    for (let i = 0; i <= CONE_RAYS; i++) {
      const ang = a0 + (2 * CONE_HALF) * i / CONE_RAYS;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const d = rayHitDistance(t.x, t.y, dx, dy, CONE_LEN);
      pts.push([t.x + dx * d, t.y + dy * d]);
    }
    c.save();
    c.beginPath();
    c.moveTo(t.x, t.y);
    for (const p of pts) c.lineTo(p[0], p[1]);
    c.closePath();
    const grad = c.createRadialGradient(t.x, t.y, 8, t.x, t.y, CONE_LEN);
    if (alerted) {
      grad.addColorStop(0, 'rgba(255,70,60,.44)');
      grad.addColorStop(0.55, 'rgba(255,80,66,.21)');
      grad.addColorStop(1, 'rgba(255,90,70,.05)');
    } else {
      grad.addColorStop(0, 'rgba(255,224,110,.38)');
      grad.addColorStop(0.55, 'rgba(255,210,80,.18)');
      grad.addColorStop(1, 'rgba(255,200,70,.045)');
    }
    c.fillStyle = grad; c.fill();
    c.strokeStyle = alerted ? 'rgba(255,120,100,.62)' : 'rgba(255,226,130,.38)';
    c.lineWidth = 1.5; c.stroke();
    c.restore();
  }
}

function drawDoorSignsAndBadges(c) {
  c.save();
  for (const d of DOORS) {
    c.fillStyle = 'rgba(12,19,28,.92)'; rr(c, d.centerX - 34, 443, 68, 19, 6); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.26)'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#f2f6fa'; c.font = '900 9.5px Nunito, "Trebuchet MS", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(d.label, d.centerX, 453.2);

    if (d.room === 'west' || d.room === 'east') {
      const n = game.customers.filter((x) => x.bath === d.room).length;
      if (n > 0) {
        const txt = n === 1 ? '1 CLIENTE' : n + ' CLIENTI';
        c.font = '900 10px Nunito, "Trebuchet MS", sans-serif';
        const tw = c.measureText(txt).width, bw = tw + 28, bx = d.centerX - bw / 2, by = 414;
        c.fillStyle = 'rgba(8,13,20,.25)'; rr(c, bx + 1, by + 3, bw, 22, 11); c.fill();
        c.fillStyle = '#ffd23f'; rr(c, bx, by, bw, 22, 11); c.fill();
        c.strokeStyle = '#17212b'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#1b7f47'; c.beginPath(); c.arc(bx + 11, by + 11, 3.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#17212b'; c.textAlign = 'left'; c.fillText(txt, bx + 18, by + 11.8);
      }
    }
  }
  c.restore();
}

function drawLockerHighlight(c) {
  if (game.stock >= MAX_STOCK) return;
  const pulse = 0.5 + 0.5 * Math.sin(visualTime * 5.5);
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = `rgba(255,226,107,${0.16 + 0.16 * pulse})`; c.lineWidth = 7;
  rr(c, LOCKER.x - 2, LOCKER.y - 2, LOCKER.w + 4, LOCKER.h + 4, 7); c.stroke();
  c.strokeStyle = `rgba(255,226,107,${0.4 + 0.5 * pulse})`; c.lineWidth = 2.6;
  rr(c, LOCKER.x - 3, LOCKER.y - 3, LOCKER.w + 6, LOCKER.h + 6, 7); c.stroke();

  const txt = game.stock === 0 ? 'RIFORNISCI!' : 'RIFORNISCI';
  c.font = '900 9px Nunito, "Trebuchet MS", sans-serif';
  const tw = c.measureText(txt).width, bw = tw + 20;
  const by = 481.5 + Math.sin(visualTime * 5.5) * 1.2;
  c.fillStyle = game.stock === 0 ? '#ffd23f' : '#17212b'; rr(c, 470 - bw / 2, by, bw, 17, 8); c.fill();
  c.strokeStyle = game.stock === 0 ? '#17212b' : 'rgba(255,226,107,.85)'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = game.stock === 0 ? '#17212b' : '#ffe26b';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 470, by + 9);
  c.restore();
}

function drawSecretaryDesk(c) {
  const d = SECRETARY.desk;
  c.save();
  c.lineJoin = 'round';
  // ombra
  c.fillStyle = 'rgba(8,13,20,.25)'; rr(c, d.x + 3, d.y + 5, d.w, d.h, 8); c.fill();
  // mobile in legno
  c.fillStyle = '#7a4b2a'; rr(c, d.x, d.y, d.w, d.h, 8); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#c98d54'; rr(c, d.x, d.y, d.w, 12, 6); c.fill();
  c.strokeStyle = '#3c2413'; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#5d3820'; rr(c, d.x + 8, d.y + 18, d.w - 16, d.h - 24, 4); c.fill();
  // monitor del computer
  c.fillStyle = '#17212b'; rr(c, d.x + 10, d.y - 11, 28, 21, 4); c.fill();
  c.fillStyle = '#5fd0ff'; rr(c, d.x + 13, d.y - 8, 22, 13, 2); c.fill();
  c.fillStyle = '#17212b'; rr(c, d.x + 21, d.y + 8, 6, 5, 1); c.fill();
  // cartello
  c.fillStyle = '#17212b'; rr(c, d.x + 44, d.y + 14, d.w - 52, 19, 6); c.fill();
  c.fillStyle = '#ffe26b'; c.font = '900 9.5px Nunito, "Trebuchet MS", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('SEGRETERIA', d.x + 44 + (d.w - 52) / 2, d.y + 24);
  c.restore();
}

function drawSecretaryHighlight(c) {
  if (game.phase !== 'pay') return;
  const d = SECRETARY.desk;
  const pulse = 0.5 + 0.5 * Math.sin(visualTime * 5.5);
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = `rgba(255,226,107,${0.3 + 0.5 * pulse})`; c.lineWidth = 2.8;
  rr(c, d.x - 5, d.y - 17, d.w + 10, d.h + 22, 12); c.stroke();
  const bx = d.x + d.w / 2, by = d.y - 44 + Math.sin(visualTime * 5.5) * 1.6;
  const txt = 'VERSI LA QUOTA QUI';
  c.font = '900 10px Nunito, "Trebuchet MS", sans-serif';
  const tw = c.measureText(txt).width, bw = tw + 24;
  c.fillStyle = 'rgba(8,13,20,.25)'; rr(c, bx - bw / 2 + 1, by + 3, bw, 21, 10.5); c.fill();
  c.fillStyle = '#ffd23f'; rr(c, bx - bw / 2, by, bw, 21, 10.5); c.fill();
  c.strokeStyle = '#17212b'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#17212b'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(txt, bx, by + 11.2);
  c.restore();
}

function drawCustomerBubble(c, cu) {
  const ratio = clamp(cu.patience / cu.maxPatience, 0, 1);
  const low = ratio < 0.28;
  const gen = cu.special === 'generoso', fast = cu.special === 'frettoloso';
  const bob = Math.sin(visualTime * 3 + cu.phase) * 2;
  const bx = cu.x + (low ? Math.sin(visualTime * 28 + cu.phase) * 1.2 : 0);
  const by = cu.y - 82 + bob;
  const fill = gen ? '#fff3b8' : fast ? '#ffe9de' : '#fffdf4';
  const edge = low ? '#d64040' : gen ? '#b97a05' : fast ? '#c2551f' : '#17212b';
  c.save();
  c.lineJoin = 'round';
  c.fillStyle = 'rgba(8,13,20,.22)'; rr(c, bx - 21, by - 13, 44, 29, 10); c.fill();
  if (gen) {
    // alone dorato per il cliente generoso
    const g = c.createRadialGradient(bx, by, 6, bx, by, 44);
    g.addColorStop(0, 'rgba(255,214,80,.38)'); g.addColorStop(1, 'rgba(255,214,80,0)');
    c.fillStyle = g; c.beginPath(); c.arc(bx, by, 44, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = fill; rr(c, bx - 22, by - 16, 44, 29, 10); c.fill();
  c.strokeStyle = edge; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.moveTo(bx - 6, by + 12.4); c.lineTo(bx + 6, by + 12.4); c.lineTo(bx, by + 19); c.closePath();
  c.fillStyle = fill; c.fill(); c.strokeStyle = edge; c.lineWidth = 2; c.stroke();
  c.fillStyle = fill; c.fillRect(bx - 4.5, by + 9.5, 9, 4);

  c.fillStyle = gen ? '#8a5a02' : fast ? '#a43f12' : '#157a45';
  c.font = '900 15px Nunito, "Trebuchet MS", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('€' + cu.offer, bx, by - 4.2);

  c.fillStyle = 'rgba(20,30,40,.18)'; rr(c, bx - 16, by + 5, 32, 4.5, 2.2); c.fill();
  c.fillStyle = ratio > 0.5 ? '#39c26f' : ratio > 0.25 ? '#ffb23f' : '#ff5a4f';
  rr(c, bx - 16, by + 5, Math.max(2, 32 * ratio), 4.5, 2.2); c.fill();

  // distintivo del tipo di cliente
  if (gen || fast) {
    const tx = bx - 24, ty = by - 18;
    c.beginPath(); c.arc(tx, ty, 9.5, 0, Math.PI * 2);
    c.fillStyle = gen ? '#ffd23f' : '#ff8a4a'; c.fill();
    c.strokeStyle = '#17212b'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#17212b';
    c.font = '900 11px Nunito, "Trebuchet MS", sans-serif';
    c.fillText(gen ? '★' : '!', tx, ty + 0.8);
  }
  c.restore();
}

function drawBellEffect(c) {
  if (game.bellActive <= 0 || game.state === 'menu') return;
  const age = 4.2 - game.bellActive;
  const a = Math.min(1, age / 0.3) * Math.min(1, game.bellActive / 0.5);
  const cx = W / 2, cy = 124;
  c.save();
  c.globalAlpha = a;
  for (let i = 0; i < 3; i++) {
    const ph = (visualTime * 1.5 + i / 3) % 1;
    c.strokeStyle = 'rgba(255,226,107,' + ((1 - ph) * 0.45).toFixed(3) + ')';
    c.lineWidth = 2;
    c.beginPath(); c.arc(cx, cy, 70 + ph * 80, -0.7, 0.7); c.stroke();
  }
  c.fillStyle = 'rgba(12,19,28,.9)';
  rr(c, cx - 132, cy - 18, 264, 36, 18); c.fill();
  c.strokeStyle = 'rgba(255,210,63,.75)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#ffe26b';
  c.font = '900 13px Nunito, "Trebuchet MS", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('CAMPANELLA · I PROF SI FERMANO', cx, cy + 1);
  c.restore();
}

function drawAlertMarkers(c) {
  c.save();
  for (const t of game.teachers) {
    if (!t.alerted) continue;
    const py = t.y - 96 + Math.sin(visualTime * 10 + t.phase) * 2.2;
    c.fillStyle = '#17212b';
    c.beginPath(); c.moveTo(t.x - 5.5, py + 9); c.lineTo(t.x + 5.5, py + 9); c.lineTo(t.x, py + 18); c.closePath(); c.fill();
    c.fillStyle = '#ffe26b'; c.beginPath(); c.arc(t.x, py, 12.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#17212b'; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = '#17212b'; c.font = '900 18px Nunito, "Trebuchet MS", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', t.x, py - 0.5);
  }

  if ((game.state === 'playing' || game.state === 'paused') && game.suspicion > 0.5) {
    const p = game.player, bw = 46, bh = 7, bx = p.x - bw / 2, by = p.y - 98;
    c.fillStyle = 'rgba(10,15,22,.82)'; rr(c, bx - 2, by - 2, bw + 4, bh + 4, 5); c.fill();
    c.fillStyle = game.suspicion >= 65 ? '#ff5a4f' : '#ffd23f';
    rr(c, bx, by, Math.max(2, bw * game.suspicion / 100), bh, 3.5); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 1; rr(c, bx - 2, by - 2, bw + 4, bh + 4, 5); c.stroke();
  }
  c.restore();
}

function drawParticles(c) {
  for (const p of particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    c.save();
    c.globalAlpha = a;
    c.translate(p.x, p.y);
    c.rotate(p.rot || 0);
    if (p.type === 'coin') {
      c.fillStyle = '#ffd34d'; c.strokeStyle = '#8a5a0a'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(0, 0, p.size, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#7a4c08'; c.font = '900 ' + Math.round(p.size * 1.25) + 'px Nunito, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 0, 0.5);
    } else if (p.type === 'leaf') {
      c.fillStyle = p.color;
      c.beginPath(); c.moveTo(-p.size, 0); c.quadraticCurveTo(0, -p.size * 0.95, p.size, 0); c.quadraticCurveTo(0, p.size * 0.95, -p.size, 0); c.fill();
      c.strokeStyle = 'rgba(8,50,25,.55)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-p.size, 0); c.lineTo(p.size, 0); c.stroke();
    } else if (p.type === 'confetti') {
      c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.type === 'dust') {
      c.globalAlpha = a * 0.32;
      c.fillStyle = p.color;
      c.beginPath(); c.arc(0, 0, p.size * (1.5 - a * 0.5), 0, Math.PI * 2); c.fill();
    } else {
      c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, p.size, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
}

function drawFloats(c) {
  for (const f of floats) {
    const a = clamp(f.life / f.maxLife * 2.4, 0, 1);
    c.save();
    c.globalAlpha = a;
    c.font = '900 20px Nunito, "Trebuchet MS", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = 'rgba(8,14,20,.8)';
    c.strokeText(f.text, f.x, f.y);
    c.fillStyle = f.color; c.fillText(f.text, f.x, f.y);
    c.restore();
  }
}

/* ============================================================
   RENDER
   ============================================================ */
function drawHomeHighlights(c) {
  const p = game.player;
  if (game.sleepT > 0) return;
  let best = null, bestKey = null;
  for (const k in HOME_SPOTS) {
    const s = HOME_SPOTS[k];
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < s.radius && (!best || d < best)) { best = d; bestKey = k; }
  }
  if (!bestKey) return;
  const r = HOME_HL[bestKey];
  const pulse = 0.5 + 0.5 * Math.sin(visualTime * 5.5);
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = `rgba(255,226,107,${0.16 + 0.18 * pulse})`; c.lineWidth = 7;
  rr(c, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); c.stroke();
  c.strokeStyle = `rgba(255,226,107,${0.42 + 0.5 * pulse})`; c.lineWidth = 2.6;
  rr(c, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10); c.stroke();
  c.restore();
}

function render() {
  const c = ctx;
  c.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
  c.clearRect(0, 0, W, H);
  const atHome = game.location === 'home';
  c.drawImage(atHome ? staticMapHome : staticMapSchool, 0, 0, W, H);

  const inWorld = game.state !== 'menu';
  const atSchool = !atHome;
  if (inWorld && atSchool) drawCones(c);
  if (atSchool) drawDoorSignsAndBadges(c);
  if (atSchool && inWorld) { drawSecretaryDesk(c); drawBellEffect(c); }
  if (game.state === 'playing' && atSchool) { drawLockerHighlight(c); drawSecretaryHighlight(c); }
  if (game.state === 'playing' && atHome) drawHomeHighlights(c);

  // Personaggi ordinati per profondità (chi ha i piedi più in basso sta davanti)
  const entities = [];
  if (atSchool) {
    for (const cu of game.customers) entities.push({ y: cu.y + 1, draw: () => drawCustomerFigure(c, cu, visualTime) });
    for (const t of game.teachers) entities.push({ y: t.y, draw: () => drawTeacherFigure(c, t, visualTime) });
  }
  entities.push({
    y: game.player.y,
    draw: () => {
      const blink = game.state === 'playing' && game.grace > 0 && Math.floor(visualTime * 10) % 2 === 0 ? 0.55 : 1;
      drawPlayerFigure(c, {
        x: game.player.x, y: game.player.y, scale: 1.12, flip: game.player.flip,
        walk: game.player.walk, moving: game.player.moving, time: visualTime, alpha: blink,
        held: game.held
      });
    }
  });
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();

  if (inWorld && atSchool) {
    for (const cu of game.customers) drawCustomerBubble(c, cu);
    drawAlertMarkers(c);
  }
  drawParticles(c);
  drawFloats(c);

  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.88);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(5,10,16,.30)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

/* ============================================================
   INPUT, LOOP E AVVIO
   ============================================================ */
let lastFrame = performance.now();

function setupCanvas() {
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  canvasDpr = dpr;
  const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
}

function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  visualTime += dt;
  if (game.state === 'playing') {
    updateGame(dt);
    updateEffects(dt);
  } else if (game.state === 'busted') {
    game.bustTimer -= dt;
    updateEffects(dt);
    if (game.bustTimer <= 0) finishBust();
  } else if (game.state === 'won') {
    updateEffects(dt);
  }
  render();
  requestAnimationFrame(loop);
}

/* ---------- BARRA AZIONI A SCOMPARSA (H) ---------- */
function isActionBarOpen() { return actionBarOpen; }

function isTextInputTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!target.isContentEditable;
}

function is3DActive() {
  return !!(window.__pino3d && window.__pino3d.isActive && window.__pino3d.isActive());
}

function setActionBarOpen(open, opts) {
  if (!actionBar) return;
  const next = !!open;
  if (next === actionBarOpen) return;
  actionBarOpen = next;
  if (next) actionBar.dataset.mode = is3DActive() ? '3d' : '2d';
  actionBar.classList.toggle('open', next);
  actionBar.setAttribute('aria-hidden', String(!next));
  const three = is3DActive();
  if (next) {
    if (!three) input.clear();
    if (three && window.__pino3d.setActionBarOpen) window.__pino3d.setActionBarOpen(true, false);
  } else if (three && window.__pino3d.setActionBarOpen) {
    window.__pino3d.setActionBarOpen(false, !!(opts && opts.relock));
  }
  sfx('click');
}

function toggleActionBar() { setActionBarOpen(!actionBarOpen, { relock: true }); }
function closeActionBar(opts) { setActionBarOpen(false, opts); }
window.isActionBarOpen = isActionBarOpen;
window.closeActionBar = closeActionBar;

window.addEventListener('keydown', (e) => {
  if (isTextInputTarget(e.target)) return;
  const code = e.code;
  if (code === 'KeyH') {
    if (!e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); toggleActionBar(); }
    return;
  }
  if (actionBarOpen) {
    if (code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeActionBar({ relock: false }); }
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
  if (code === 'Space' && game.state === 'playing') e.preventDefault();
  if (code === 'KeyM') { if (!e.repeat) toggleMute(); return; }
  if (code === 'KeyP' || code === 'Escape') {
    if (window.isSettingsOpen && window.isSettingsOpen()) { e.preventDefault(); e.stopImmediatePropagation(); closeSettings(); return; }
    if (achScreen && !achScreen.classList.contains('hidden')) { e.preventDefault(); setOverlay(achScreen, false); return; }
    if (game.storageOpen) { e.preventDefault(); closeStorage(); return; }
    if (game.state === 'playing' && game.invOpen && code === 'Escape') { e.preventDefault(); closeInventory(); return; }
    if (game.state === 'playing') { e.preventDefault(); pauseGame(); }
    else if (game.state === 'paused') { e.preventDefault(); resumeGame(); }
    return;
  }
  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4' || code === 'Digit5') {
    if (game.state === 'playing' && !e.repeat && !(window.__pino3d && window.__pino3d.isActive && window.__pino3d.isActive())) {
      e.preventDefault();
      selectHotbar2d(Number(code.slice(5)) - 1);
    }
    return;
  }
  if (code === 'KeyI') {
    if (game.state === 'playing' && !e.repeat) toggleInventory();
    return;
  }
  if (code === 'KeyQ') {
    if (game.state === 'playing' && !e.repeat) useHeld();
    return;
  }
  if (code === 'KeyE') {
    if (game.state === 'playing' && !e.repeat) handleAction();
    return;
  }
  if (game.state === 'playing') input.add(code);
});

window.addEventListener('keyup', (e) => { input.delete(e.code); });

window.addEventListener('blur', () => {
  input.clear();
  document.querySelectorAll('.tbtn.held').forEach((b) => b.classList.remove('held'));
  if (game.state === 'playing') pauseGame();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'playing') pauseGame();
});

window.addEventListener('resize', setupCanvas);

function bindUi() {
  $('startBtn').addEventListener('click', startGame);
  pauseBtn.addEventListener('click', () => pauseGame());
  audioBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });
  $('resumeBtn').addEventListener('click', resumeGame);
  $('restartFromPauseBtn').addEventListener('click', startGame);
  $('replayBtn').addEventListener('click', startGame);
  $('menuBtn').addEventListener('click', goToMenu);
  promptEl.addEventListener('click', () => { if (promptEl.dataset.action === '1') handleAction(); });

  if (invBtn) invBtn.addEventListener('click', () => toggleInventory());
  if (hotbar2d) hotbar2d.addEventListener('click', (e) => {
    const b = e.target.closest('.hslot');
    if (!b) return;
    selectHotbar2d(Number(b.dataset.slot));
  });
  if (invPanel) invPanel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-inv]');
    if (!b) return;
    const act = b.dataset.inv;
    if (act === 'close') closeInventory();
    else if (act === 'take') takeInHand(b.dataset.kind);
    else if (act === 'use') useHeld();
    else if (act === 'drop') { game.held = null; sfx('click'); updateHud(); updatePrompt(getInteraction()); }
  });
  if (storageBody) storageBody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-transfer]');
    if (!b) return;
    transferItem(b.dataset.transfer, b.dataset.dir);
  });
  if (storageCloseBtn) storageCloseBtn.addEventListener('click', () => { closeStorage(); sfx('click'); });
  if (storageModal) storageModal.addEventListener('click', (e) => { if (e.target === storageModal) closeStorage(); });

  const nameInput = $('heroNameInput');
  if (nameInput) {
    const m0 = meta();
    nameInput.value = (m0 && m0.getName && m0.getName()) || 'Pino';
    const applyName = () => {
      const m = meta();
      const clean = m && m.setName ? m.setName(nameInput.value) : (nameInput.value.trim() || 'Pino');
      if (m && m.setName) nameInput.value = clean;
      refreshHeroName();
    };
    nameInput.addEventListener('input', applyName);
    nameInput.addEventListener('blur', applyName);
    nameInput.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') nameInput.blur();
    });
  }

  const achBtn = $('achBtn'), achCloseBtn = $('achCloseBtn');
  if (achBtn) achBtn.addEventListener('click', () => {
    if (meta()) meta().refreshUi();
    setOverlay(achScreen, true);
    sfx('click');
  });
  if (achCloseBtn) achCloseBtn.addEventListener('click', () => { setOverlay(achScreen, false); sfx('click'); });
  ['settingsStartBtn', 'settings2dBtn', 'settings3dBtn'].forEach((id) => {
    const b = $(id);
    if (b) b.addEventListener('click', openSettings);
  });
  if (settingsCloseBtn) settingsCloseBtn.addEventListener('click', closeSettings);
  if (settingsScreen) settingsScreen.addEventListener('click', (e) => { if (e.target === settingsScreen) closeSettings(); });
  document.querySelectorAll('.view-opt').forEach((b) => {
    b.addEventListener('click', () => { applyFirstPerson(b.dataset.view === 'first'); sfx('click'); });
  });
  document.querySelectorAll('.diff-btn').forEach((b) => {
    b.addEventListener('click', () => {
      if (meta()) { meta().setDifficulty(b.dataset.diff); sfx('click'); }
    });
  });

  document.querySelectorAll('.dpad .tbtn').forEach((btn) => {
    const code = btn.dataset.code;
    const down = (e) => {
      e.preventDefault();
      const threePlaying = !!(window.__pino3d && window.__pino3d.isPlaying && window.__pino3d.isPlaying());
      if (game.state !== 'playing' && !threePlaying) return;
      input.add(code); btn.classList.add('held');
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignora */ }
    };
    const up = (e) => { e.preventDefault(); input.delete(code); btn.classList.remove('held'); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', () => { input.delete(code); btn.classList.remove('held'); });
  });

  touchAction.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    touchAction.classList.add('held');
    if (window.__pino3d && window.__pino3d.isActive && window.__pino3d.isActive()) (window.__pino3d.actionSmart || window.__pino3d.action)();
    else if (game.state === 'playing') handleAction();
    try { touchAction.setPointerCapture(e.pointerId); } catch (err) { /* ignora */ }
  });
  ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach((evt) => {
    touchAction.addEventListener(evt, () => touchAction.classList.remove('held'));
  });

  const coarseMq = window.matchMedia('(hover: none), (pointer: coarse)');
  if (coarseMq.addEventListener) coarseMq.addEventListener('change', syncTouch);
}

function init() {
  setupCanvas();
  staticMapSchool = buildStaticMap();
  staticMapHome = buildHomeMap();
  drawPortrait();
  bindUi();
  refreshHeroName();
  resetGame();
  setOverlay(startScreen, true); setOverlay(pauseScreen, false); setOverlay(bustScreen, false); setOverlay(winScreen, false);
  if (achScreen) setOverlay(achScreen, false);
  if (meta()) meta().refreshUi();
  hud.classList.add('hidden');
  updatePrompt(null);
  syncTouch();
  lastFrame = performance.now();
  requestAnimationFrame(loop);
}

// Globali usati dal motore 3D (mode3d.js): audio, tocco, uscita al menu.
window.sfx = sfx;
window.ensureAudio = ensureAudio;
window.toggleMute = toggleMute;
window.syncTouch = syncTouch;
window.goToMenu = goToMenu;

// Piccola API di debug, utile per i test automatici
window.__pino = {
  game, startGame, pauseGame, resumeGame, goToMenu, resetGame,
  handleAction, getInteraction, winGame, bustPlayer, updateHud,
  toggleInventory, closeInventory, takeInHand, useHeld, goLocation, sleepHome,
  openStorage, closeStorage, transferItem, takeEnergy, heroName,
  openSettings, closeSettings, applyFirstPerson, syncSettingsUi
};

init();
