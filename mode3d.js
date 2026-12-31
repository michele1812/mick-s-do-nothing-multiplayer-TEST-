/* ============================================================
   MODALITÀ 3D — "Prima compra, poi vendi"
   Motore: Three.js (vendor/three.min.js), scena low-poly realistica
   ============================================================ */
(function () {
  'use strict';

  const T = window.THREE;
  const $ = (id) => document.getElementById(id);
  const startBtn3d = $('start3dBtn');
  const fallback = { available: false, deactivate() {}, isActive() { return false; }, isPlaying() { return false; }, action() {}, setFirstPerson() {}, setActionBarOpen() {} };

  if (!T) {
    window.__pino3d = fallback;
    if (startBtn3d) startBtn3d.addEventListener('click', () => {
      const note = document.querySelector('.start-modes-note');
      if (note) note.textContent = 'Modalità 3D non disponibile: Three.js non è stato caricato.';
    });
    return;
  }

  /* ---------- COSTANTI ---------- */
  const GOAL3D = 100, START_CASH = 20, BUY_PRICE = 20, STOCK_SIZE = 6;
  const MIN_OFFER = 17, MAX_OFFER = 21, CUSTOMER_CAP = 3;
  const SPEED = 4.25, PLAYER_R = 0.36, NPC_SPEED = 2.55;
  const PLAYER_START = { x: 3.0, z: 9.2 };
  const SUPPLIER = { x: -7.3, z: 3.0, yaw: 0.62 };
  const SPOTS3 = [{ x: -6.2, z: -15.0 }, { x: 11.0, z: -15.6 }, { x: 3.4, z: -18.0 }];
  const GATE = { x: 3.6, z: -9.98, outZ: -8.15 };
  const BOUNDS = { minX: -34, maxX: 52, minZ: -39, maxZ: 24 };

  /* ---------- MAPPA ESTESA: ROTATORIA, VIALE EST, PARCHEGGIO/AUTOSALONE ---------- */
  const ROUNDABOUT = { x: 40, z: -3.8, r: 10.6, islandR: 4.2 };
  const AVENUE = { x: 40, halfW: 3.5 };
  const LOT = { x1: 20, x2: 37, z1: -37, z2: -12 };
  const AUTOSALONE = { x: 28, z: -32.5, w: 16, d: 8, spot: { x: 28, z: -26.9, r: 2.1 }, exit: { x: 28, z: -19.0, yaw: 0 } };
  const ELECTRO = { x: -17, z: 17.6, w: 8.6, d: 6.0, spot: { x: -17, z: 14.1, r: 2.35 }, phonePrice: 100 };
  // Angolo nascosto a sud-ovest: il tizio losco vende armi e colpi
  const SHADY = { x: -29.9, z: 21.1, yaw: 2.09, r: 2.35, name: 'Tizio losco' };
  const WEAPONS = [
    { id: 'pistol', short: 'Pistola', name: 'Pistola 9mm', icon: '🔫', price: 30, mag: 6, initReserve: 6, reserveMax: 18, pack: 6, packPrice: 6, packStock: 3, range: 24, cooldown: 0.34, reload: 0.95, recoil: 1.0, sfx: 'gunPistol', tracer: 0xfff0a8, desc: 'Compatta e precisa' },
    { id: 'revolver', short: 'Revolver', name: 'Revolver .38', icon: '🔫', price: 45, mag: 5, initReserve: 5, reserveMax: 15, pack: 5, packPrice: 8, packStock: 3, range: 28, cooldown: 0.62, reload: 1.35, recoil: 1.6, sfx: 'gunRevolver', tracer: 0xffd27a, desc: 'Colpo pesante, rinculo forte' },
    { id: 'rifle', short: 'Fucile', name: 'Fucile compatto', icon: '🔫', price: 65, mag: 4, initReserve: 4, reserveMax: 12, pack: 4, packPrice: 10, packStock: 3, range: 40, cooldown: 0.78, reload: 1.6, recoil: 1.9, sfx: 'gunRifle', tracer: 0xffe6b0, desc: 'Tiro lungo, caricatore piccolo' }
  ];
  const WEAPON_BY_KIND = {};
  for (let i = 0; i < WEAPONS.length; i++) WEAPON_BY_KIND[WEAPONS[i].id] = WEAPONS[i];
  const CAR_R = 1.05;
  const CAR_MODELS = [
    { id: 'ciao', name: 'Ciao 500', price: 40, maxSpeed: 9.5, accel: 5.4, steering: 1.55, resist: 0.55, color: 0xd9d3c4, css: '#d9d3c4', tag: 'Piccola e affidabile' },
    { id: 'van', name: 'Panda Van', price: 90, maxSpeed: 11.5, accel: 5.8, steering: 1.25, resist: 0.75, color: 0x5d8f5a, css: '#5d8f5a', tag: 'Spaziosa, un po\' goffa' },
    { id: 'gt', name: 'Golfetta GT', price: 160, maxSpeed: 15.5, accel: 8.2, steering: 1.6, resist: 0.65, color: 0xd94f4f, css: '#d94f4f', tag: 'Rapida e scattante' },
    { id: 'rs', name: 'Furia RS', price: 250, maxSpeed: 20, accel: 10.8, steering: 1.4, resist: 0.8, color: 0x3a6fd8, css: '#3a6fd8', tag: 'Bolide da strada' }
  ];

  /* ---------- CASA 3D ---------- */
  // Interno della casa: una stanza chiusa in un punto lontano della scena.
  const HOME3 = {
    x: 100, z: 0,
    inX1: 95.8, inX2: 104.2, inZ1: -4.25, inZ2: 4.25,
    minX: 96.05, maxX: 103.95, minZ: -4.0, maxZ: 3.2, camZ: 4.12
  };
  const HOME3_SPOTS = {
    enter: { x: 100, z: 1.2, yaw: Math.PI },
    exit: { x: 100, z: 2.8, r: 1.25 },
    bed: { x: 97.95, z: -2.7, r: 1.35 },
    wardrobe: { x: 102.85, z: -2.8, r: 1.3 },
    fridge: { x: 102.85, z: 1.9, r: 1.3 }
  };
  const HOME3_DOOR = { x: 8.5, z: 7.9, r: 1.75 };

  /* ---------- SCUOLA 3D: INTERNO (5 AULE + 2 BAGNI) ---------- */
  // Interno della scuola: un'ala grande in un punto lontano della scena,
  // mostrata solo quando S.inSchool. Corridoio centrale, 3 aule a nord,
  // 2 aule e 2 bagni a sud.
  const SCH3 = {
    x: 206, z: 0,
    inX1: 194.5, inX2: 217.5, inZ1: -9.0, inZ2: 9.0,
    minX: 194.86, maxX: 217.14, minZ: -8.64, maxZ: 8.64,
    wallH: 3.3, doorH: 2.15
  };
  const SCH3_SPOTS = {
    enter: { x: 215.4, z: 0, yaw: -Math.PI / 2 },
    exit: { x: 216.65, z: 0, r: 0.95 }
  };
  const SCH3_DOOR = { x: 3.6, z: -19.85, r: 1.9 };
  // Ragazzi fermi nei bagni: in Open World comprano le canne con E.
  const SCH3_BUYERS = [
    { bath: 'b1', x: 211.7, z: 3.3, yaw: Math.PI },
    { bath: 'b1', x: 211.4, z: 5.7, yaw: -Math.PI / 2 },
    { bath: 'b2', x: 216.2, z: 3.4, yaw: Math.PI },
    { bath: 'b2', x: 215.9, z: 5.7, yaw: -Math.PI / 2 }
  ];
  const SCH3_ROOMS = [
    { id: 'n1', type: 'class', name: 'Aula 1ª A', sub: 'Lezione di italiano', x1: 194.5, x2: 201.9, z1: -9.0, z2: -1.7, front: 'n', subject: 'Italiano', teacher: 'Prof. Righi', board: ['Dante · Divina Commedia', 'Canto I'] },
    { id: 'n2', type: 'class', name: 'Aula 2ª A', sub: 'Lezione di matematica', x1: 202.2, x2: 209.7, z1: -9.0, z2: -1.7, front: 'n', subject: 'Matematica', teacher: 'Prof. Bianchi', board: ['x² + 3x = 10', 'Δ = b² − 4ac'] },
    { id: 'n3', type: 'class', name: 'Aula 3ª A', sub: 'Lezione di storia', x1: 210.0, x2: 217.5, z1: -9.0, z2: -1.7, front: 'n', subject: 'Storia', teacher: 'Prof. Conti', board: ['1815 · Congresso di Vienna', 'Restaurazione'] },
    { id: 's1', type: 'class', name: 'Aula 4ª A', sub: 'Lezione di scienze', x1: 194.5, x2: 201.6, z1: 1.7, z2: 9.0, front: 's', subject: 'Scienze', teacher: 'Prof. Ferri', board: ['H₂O · ciclo dell\'acqua', 'Fotosintesi'] },
    { id: 's2', type: 'class', name: 'Aula 5ª A', sub: 'Lezione di inglese', x1: 201.9, x2: 208.6, z1: 1.7, z2: 9.0, front: 's', subject: 'Inglese', teacher: 'Prof. Greco', board: ['Present perfect', 'I have seen…'] },
    { id: 'b1', type: 'bath', name: 'Bagno 1', sub: 'Lavandini, wc e ragazzi a cui vendere', x1: 208.9, x2: 212.5, z1: 1.7, z2: 9.0 },
    { id: 'b2', type: 'bath', name: 'Bagno 2', sub: 'Lavandini, wc e ragazzi a cui vendere', x1: 212.8, x2: 217.5, z1: 1.7, z2: 9.0 }
  ];

  /* ---------- OPEN WORLD ---------- */
  const OPEN_START_CASH = 25, WEED_PRICE = 6, JOINT_CAP = 6, MAX_WEED = 4;
  const PUNCH_DUR = 0.4, ROLL_DUR = 1.9, OPEN_NPC_CAP = 6;
  const OPEN_LANES = [
    { a: { x: -16.2, z: 9.5 }, b: { x: 16.2, z: 9.5 } },
    { a: { x: -1.6, z: 5.8 }, b: { x: 16.4, z: 5.8 } },
    { a: { x: -12.0, z: -14.4 }, b: { x: 12.0, z: -14.4 } }
  ];
  const OPEN_NAMES = ['Sara', 'Teo', 'Nabil', 'Rita', 'Gio', 'Kevin', 'Marta', 'Ivan', 'Zoe', 'Pietro', 'Amira', 'Dario', 'Vera', 'Nico'];
  const CIG_PRICE = 2, PACK_PRICE = 7, PACK_SIZE = 5, ENERGY_PRICE = 5, MAX_CIGS = 8, ENERGY_HEAL = 50;
  const ECIG_PRICE = 10, ECIG_PUFFS = 10, ECIG_ANIM_DUR = 1.0;
  const ECIG_PHOTO_URL = 'FOTO SIGARETTA ELETTRONICA/images.jpg';
  const INV_SIZE = 5, ENERGY_CAP = 5;
  const LOCKED_SLOT = 0, TOOL_KIND = 'tool', KO_DURATION = 15, CARRY_SPEED_MULT = 0.68;
  const JOINT_HIGH_DUR = 22, CIG_EFFECT_DUR = 9, SMOKE_ANIM_DUR = 1.15, JOINT_BONUS = 4;
  const SHOP = { x: 16.75, z: 2.2, frontX: 14.7, radius: 2.4, clerkX: 15.6, clerkZ: 2.2 };
  const POLICE_CHASE = 30, POLICE_CALM = 12, COP_SPEED = 1.5, COP_CHASE_SPEED = 3.45, COP_CAP = 2;
  const COP_LANES = [
    { a: { x: -16.2, z: 9.5 }, b: { x: 16.2, z: 9.5 } },
    { a: { x: -1.6, z: 5.8 }, b: { x: 16.2, z: 5.8 } },
    { a: { x: 14.1, z: 8.8 }, b: { x: 14.1, z: 0.9 } }
  ];

  const NAMES3 = ['Marco', 'Giulia', 'Luca', 'Sofia', 'Ahmed', 'Chiara', 'Mattia', 'Elena', 'Samuele', 'Noemi', 'Francesco', 'Martina', 'Diego', 'Alice'];
  const HOODIES3 = [
    { main: '#d94f4f', dark: '#a1363c' }, { main: '#e5962f', dark: '#b06d18' }, { main: '#6f58d8', dark: '#4f3aa8' },
    { main: '#d85790', dark: '#a83a6b' }, { main: '#348ad2', dark: '#2466a2' }, { main: '#21a37c', dark: '#15785b' },
    { main: '#d4b638', dark: '#a2881d' }, { main: '#e87536', dark: '#b7551e' }
  ];
  const SKINS3 = ['#e6b38c', '#d49d72', '#ba7e54', '#93603f', '#7a4c34', '#edc39f'];
  const HAIRS3 = ['#2a1d18', '#3f2a1f', '#5f3d25', '#1b1b21', '#a56e2f', '#7d4f34'];
  const CAPS3 = [0xd94f4f, 0x2f6fbf, 0x2a9670, 0xdfb13c];
  function heroName3() {
    return (window.GameMeta && window.GameMeta.getName && window.GameMeta.getName()) || 'Pino';
  }
  function captions3() {
    const n = heroName3();
    return [
      'Omar apre il borsone e tira fuori una bustina trasparente. La merce si vede bene.',
      n + ' allunga i €20. Omar gli passa la bustina: lo scambio è fatto.',
      'Accordo chiuso: 6 bustine per €20. Ora ' + n + ' deve rivenderle davanti a scuola.'
    ];
  }

  /* ---------- RIFERIMENTI DOM ---------- */
  const modeRoot = $('mode3d'), sceneCanvas = $('scene3d'), tagsEl = $('tags3d');
  const prompt3d = $('prompt3d'), toastStack3d = $('toastStack3d'), hud3d = $('hud3d');
  const phase3d = $('phase3d'), phase3dText = $('phase3dText');
  const cutscene3d = $('cutscene3d'), cutsceneCaption = $('cutsceneCaption');
  const money3dValue = $('money3dValue'), goal3dValue = $('goal3dValue'), money3dBar = $('money3dBar'), bags3d = $('bags3d');
  const zone3dChip = $('zone3dChip'), zone3dName = $('zone3dName'), zone3dSub = $('zone3dSub'), clients3dValue = $('clients3dValue');
  const pause3dScreen = $('pause3dScreen'), win3dScreen = $('win3dScreen');
  const win3dMoney = $('win3dMoney'), win3dBags = $('win3dBags'), win3dRevenue = $('win3dRevenue'), win3dCost = $('win3dCost'), win3dTime = $('win3dTime');
  const streak3dChip = $('streak3dChip'), streak3dValue = $('streak3dValue'), win3dMissions = $('win3dMissions');
  const money3dLabel = $('money3dLabel'), stock3dLabel = $('stock3dLabel'), inv3d = $('inv3d');
  const hp3d = $('hp3d'), hp3dFill = $('hp3dFill'), clients3dLabel = $('clients3dLabel');
  const openHelp3d = $('openHelp3d'), roll3d = $('roll3d'), rollFill = $('rollFill');
  const fx3d = $('fx3d'), shop3d = $('shop3d'), shopCash = $('shopCash'), fxChip3d = $('fxChip3d');
  const wanted3d = $('wanted3d'), wanted3dFill = $('wanted3dFill'), wanted3dText = $('wanted3dText');
  const storageModal3 = $('storageModal'), storageBody3 = $('storageBody'), sleepFade3 = $('sleepFade');
  const hotbar3d = $('hotbar3d');
  const toolHint = $('toolHint');
  const autoModal = $('autoModal'), autoBody = $('autoBody'), autoCash = $('autoCash');
  const elecModal = $('elecModal'), elecCash = $('elecCash'), elecBuyBtn = $('elecBuyPhone');
  const shadyModal = $('shadyModal'), shadyCash = $('shadyCash'), shadyBody = $('shadyBody'), ammo3d = $('ammo3d');
  const saveTools3d = $('saveTools3d'), save3dState = $('save3dState'), saveNow3dBtn = $('saveNow3dBtn');
  const exportSave3dBtn = $('exportSave3dBtn'), importSave3dBtn = $('importSave3dBtn'), importSave3dInput = $('importSave3dInput'), resetSave3dBtn = $('resetSave3dBtn');
  const unbox3d = $('unbox3d'), phone3d = $('phone3d'), phoneView = $('phoneView'), phoneClock = $('phoneClock'), phoneBattery = $('phoneBattery'), phoneScreen = $('phoneScreen');
  const radarCanvasEl = $('radar3dCanvas');

  /* ---------- STATO ---------- */
  const S = {
    active: false, available: true,
    mode: 'story',          // story | open
    state: 'idle',          // idle | play | cutscene | sale | paused | won
    phase: 'buy',           // buy | sell (storia) | open
    t: 0, time: 0, money: START_CASH, stock: 0, sold: 0, revenue: 0, cost: 0,
    streak: 0, streakTimer: 0, streakBest: 0,
    pendingWin: 0, spawnTimer: 0, nextId: 1,
    // Open World (le canne sono oggetti dello zaino, come 'joint')
    get joints() { return invCount('joint'); },
    set joints(v) {
      const cur = invCount('joint');
      const n = Math.max(0, Math.floor(v));
      if (n < cur) invRemove('joint', cur - n);
      else if (n > cur) invAdd('joint', Math.min(n - cur, Math.max(0, JOINT_CAP - cur)));
    },
    hp: 100, hurtT: 0, koTimer: 0, knockouts: 0,
    inv: [{ kind: 'tool', n: 1, locked: true }, null, null, null, null], invSel: 0, ground: [], nextGroundId: 1,
    carriedNpc: null,
    roll: null, punch: null, npcs: [], npcTimer: 1.2, nextNpcId: 1,
    wanted: 0, chased: false, alertT: 0, highT: 0, nicT: 0, smoke: null, vape: null,
    shopOpen: false, bustCd: 0, cops: [], nextCopId: 1,
    customers: [],
    cut: null, sale: null,
    driving: false, car: null, ownedCar: null, autoOpen: false, carShake: 0,
    elecOpen: false, phoneOpen: false, unboxing: false,
    shadyOpen: false, shot: null, reload: null, fireCd: 0, kills: 0,
    guns: { pistol: { mag: 0, reserve: 0 }, revolver: { mag: 0, reserve: 0 }, rifle: { mag: 0, reserve: 0 } },
    shadyStock: { pistol: 3, revolver: 3, rifle: 3 },
    phone: { app: 'home', booted: false, photos: [], notes: '', photoView: null, music: null, openT: 0, track: 0 },
    firstPerson: false, fpPitch: 0, inHome: false, homeReturn: null, inSchool: false, schoolReturn: null,
    fridgeReady: true, sleepT: 0, sleepDone: false, storageOpen: false, stashBags: 0,
    target: null, timeScale: 1,
    camPos: new T.Vector3(), camLook: new T.Vector3(),
    viewW: 1280, viewH: 720,
    tagProject: { x: 0, y: 0, visible: false }
  };

  let renderer = null, scene = null, camera = null, maxAniso = 4;
  let pino = null, dealer = null, bagProp = null, cashProp = null, bagPropSale = null, cashPropSale = null, bagLight = null, rollProp = null;
  let dealerTag = null, clerk = null, clerkTag = null, smokeProp = null, fpRig = null;
  const smokePuffs = [];
  let smokeTimer = 0;
  let lastZone3dKey = '', lastPrompt3dKey = '', lastWantedKey = '';
  let homeGroup = null, homeTag = null, worldFog = null;
  let schoolGroup = null, schoolCeil = null, schoolTag = null;
  const schoolTeachers = [];
  const schoolBuyers = [];
  const colliders = [];
  let autoSeller = null, autoTag = null, electroTag = null;
  let shadyNpc = null, shadyTag = null, shotFx = null;
  let radarStatic = null, radarNextT = 0;
  let saveDirtyT = 0, savePending = false, nextPeriodicSaveT = 0, lastSaveMs = 0, resetArmT = 0;
  /* ---------- MULTIPLAYER (solo Open World) ---------- */
  const netRemotes = new Map();
  let netSendT = 0;
  const netHudEl = $('mpHud'), netHudTextEl = $('mpHudText');
  // Lobby: quando è aperta il gioco 3D non deve partire in sottofondo.
  const netLobbyEl = $('mpLobby');
  function netLobbyOpen3D() {
    return !!(netLobbyEl && !netLobbyEl.classList.contains('hidden'));
  }

  /* ---------- UTILI ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const rand = (a, b) => a + Math.random() * (b - a);
  function angleLerp(a, b, t) {
    const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return a + d * t;
  }
  function seeded(seed) {
    let a = seed | 0;
    return function () {
      a = a + 0x6D2B79F5 | 0;
      let x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  function formatTime3(sec) {
    const s = Math.max(0, Math.floor(sec));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  const _v = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _vv = new T.Vector3();
  const _proj = { x: 0, y: 0, visible: false };

  /* ---------- TOAST E TESTI VOLANTI ---------- */
  function toast3d(text, type, duration) {
    type = type || 'info'; duration = duration || 2800;
    const el = document.createElement('div');
    el.className = 'toast' + (type !== 'info' ? ' ' + type : '');
    el.textContent = text;
    toastStack3d.appendChild(el);
    while (toastStack3d.children.length > 3) toastStack3d.firstElementChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, duration);
  }

  function float3d(x, y, z, text, color) {
    const p = projectPoint3D(x, y, z);
    if (!p.visible) return;
    const el = document.createElement('div');
    el.className = 'float3d';
    el.textContent = text;
    if (color) el.style.color = color;
    el.style.left = p.x.toFixed(1) + 'px';
    el.style.top = p.y.toFixed(1) + 'px';
    tagsEl.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  /* ---------- TEXTURE PROCEDURALI ---------- */
  function makeTexture(w, h, draw, rx, ry) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    draw(c, w, h);
    const tex = new T.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(rx || 1, ry || 1);
    tex.anisotropy = maxAniso;
    tex.encoding = T.sRGBEncoding;
    return tex;
  }

  function texAsphalt() {
    return makeTexture(256, 256, (c, w, h) => {
      c.fillStyle = '#2b2e34'; c.fillRect(0, 0, w, h);
      const rng = seeded(11);
      for (let i = 0; i < 2600; i++) {
        const g = 34 + Math.floor(rng() * 40);
        c.fillStyle = `rgba(${g},${g + 2},${g + 7},${0.25 + rng() * 0.4})`;
        const r = 0.5 + rng() * 1.8;
        c.beginPath(); c.arc(rng() * w, rng() * h, r, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = 'rgba(12,13,16,.35)'; c.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        c.beginPath(); let x = rng() * w, y = rng() * h; c.moveTo(x, y);
        for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * 44; y += 16 + rng() * 20; c.lineTo(x, y); }
        c.stroke();
      }
    }, 16, 16);
  }

  function texConcrete(rx, ry, tone) {
    return makeTexture(256, 256, (c, w, h) => {
      c.fillStyle = tone || '#98938a'; c.fillRect(0, 0, w, h);
      const rng = seeded(23);
      for (let i = 0; i < 1400; i++) {
        const dark = rng() < 0.5;
        c.fillStyle = dark ? `rgba(35,32,28,${0.04 + rng() * 0.07})` : `rgba(255,250,238,${0.03 + rng() * 0.06})`;
        c.beginPath(); c.arc(rng() * w, rng() * h, 0.6 + rng() * 1.7, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = 'rgba(40,36,32,.42)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 2); c.lineTo(w, 2); c.moveTo(2, 0); c.lineTo(2, h); c.stroke();
      c.strokeStyle = 'rgba(255,250,240,.16)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(0, 6); c.lineTo(w, 6); c.moveTo(6, 0); c.lineTo(6, h); c.stroke();
    }, rx || 4, ry || 4);
  }

  function texGrass() {
    return makeTexture(256, 256, (c, w, h) => {
      c.fillStyle = '#39543a'; c.fillRect(0, 0, w, h);
      const rng = seeded(37);
      for (let i = 0; i < 5000; i++) {
        const g = rng();
        c.strokeStyle = g < 0.45 ? `rgba(95,140,74,${0.3 + rng() * 0.3})` : g < 0.8 ? `rgba(46,82,48,${0.35 + rng() * 0.3})` : `rgba(152,160,84,${0.22 + rng() * 0.2})`;
        c.lineWidth = 1 + rng();
        const x = rng() * w, y = rng() * h;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rng() - 0.5) * 5, y - 4 - rng() * 7); c.stroke();
      }
    }, 7, 4);
  }

  function texBrick(rx, ry) {
    return makeTexture(256, 256, (c, w, h) => {
      c.fillStyle = '#6f6259'; c.fillRect(0, 0, w, h);
      const rng = seeded(51), bh = 32, bw = 64;
      for (let r = 0; r < h / bh; r++) {
        for (let col = -1; col < w / bw + 1; col++) {
          const x = col * bw + (r % 2 ? bw / 2 : 0), y = r * bh;
          const t = rng();
          c.fillStyle = t < 0.33 ? '#8a5946' : t < 0.66 ? '#7d4f3f' : '#94624d';
          c.fillRect(x + 2, y + 2, bw - 4, bh - 4);
          c.fillStyle = 'rgba(255,220,190,.08)'; c.fillRect(x + 3, y + 3, bw - 6, 2);
        }
      }
    }, rx || 5, ry || 2);
  }

  function texSign() {
    return makeTexture(1024, 176, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1c4537'); g.addColorStop(1, '#123024');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d8b05a'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.strokeRect(24, 24, w - 48, h - 48);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#f6ecd2';
      c.font = '400 92px Bangers, "Arial Black", Impact, sans-serif';
      c.fillText('SCUOLA MEDIA SUPERIORE', w / 2, h / 2 + 2);
      c.fillStyle = '#d8b05a'; c.font = '700 21px Nunito, "Trebuchet MS", sans-serif';
      c.fillText('ISTITUTO DI ISTRUZIONE SUPERIORE  ·  SEDE CENTRALE', w / 2, h - 38);
    }, 1, 1);
  }

  function texBankNote() {
    return makeTexture(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#6f9d7c'); g.addColorStop(0.5, '#8cb89a'); g.addColorStop(1, '#5d8c6e');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(28,62,44,.65)'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
      c.strokeStyle = 'rgba(235,245,230,.42)'; c.lineWidth = 3;
      c.beginPath(); c.arc(118, h / 2, 70, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(w - 118, h / 2, 70, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#1f4633'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 32px Nunito, sans-serif'; c.fillText('BANCA D\'ISTITUTO', w / 2, 48);
      c.font = '900 132px Nunito, sans-serif'; c.fillText('20', w / 2, h / 2 + 12);
      c.font = '900 42px Nunito, sans-serif'; c.fillText('€', 256, h - 42);
      c.font = '800 50px Nunito, sans-serif'; c.fillText('€', 118, h / 2); c.fillText('€', w - 118, h / 2);
      c.fillStyle = 'rgba(235,245,230,.5)'; c.fillRect(w / 2 - 150, 76, 300, 2); c.fillRect(w / 2 - 150, h - 78, 300, 2);
    }, 1, 1);
  }

  function texBagLabel() {
    return makeTexture(256, 168, (c, w, h) => {
      c.fillStyle = '#f7f0df'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#cfc4ac'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = '#3d7d3b';
      // foglia stilizzata
      c.save(); c.translate(w / 2, h / 2 - 8); c.rotate(-0.5);
      c.beginPath(); c.moveTo(-52, 0); c.bezierCurveTo(-20, -46, 26, -46, 58, 0); c.bezierCurveTo(26, 44, -20, 44, -52, 0); c.fill();
      c.strokeStyle = '#e8f2d8'; c.lineWidth = 4; c.beginPath(); c.moveTo(-44, 0); c.lineTo(48, 0); c.stroke();
      c.restore();
      c.fillStyle = '#5d695a'; c.textAlign = 'center'; c.font = '900 23px Nunito, sans-serif';
      c.fillText('VERDE', w / 2, h - 20);
    }, 1, 1);
  }

  /* ---------- OGGETTI DI SCENA: BUSTINA E BANCONOTA ---------- */
  function createPouchGeometry() {
    // sfera schiacciata e strozzata in cima per sembrare una bustina richiudibile
    const geo = new T.SphereGeometry(1, 28, 20);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (y > 0) {
        const k = 1 - 0.42 * Math.pow(y, 1.4);
        pos.setX(i, x * k);
        pos.setZ(i, z * k);
        pos.setY(i, y * 1.06);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createBagProp() {
    const g = new T.Group();
    const pouchMat = new T.MeshPhysicalMaterial({
      color: 0xe9f6ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.24,
      clearcoat: 1, clearcoatRoughness: 0.04, side: T.DoubleSide, depthWrite: false
    });
    const pouchGeo = createPouchGeometry();
    const pouch = new T.Mesh(pouchGeo, pouchMat);
    pouch.scale.set(0.118, 0.15, 0.055);
    g.add(pouch);

    // Cime verdi ben visibili dentro la bustina trasparente
    const budGeo = new T.IcosahedronGeometry(1, 1);
    const budCols = [0x4f9a3a, 0x66b648, 0x3f8332, 0x79c556, 0x58a63f, 0x6fbe4d];
    const rng = seeded(1337);
    for (let i = 0; i < 14; i++) {
      const m = new T.Mesh(budGeo, std(budCols[i % budCols.length], 0.8, 0, { flatShading: true }));
      const r = 0.027 + rng() * 0.014;
      m.scale.set(r, r * (0.9 + rng() * 0.4), r * 0.85);
      m.position.set((rng() - 0.5) * 0.112, (rng() - 0.5) * 0.15, (rng() - 0.5) * 0.035);
      m.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      g.add(m);
    }
    // Piccole foglie chiare
    for (let i = 0; i < 6; i++) {
      const leaf = new T.Mesh(new T.SphereGeometry(1, 8, 6), std(i % 2 ? 0x9bd86c : 0x86c95c, 0.8, 0));
      leaf.scale.set(0.019, 0.008, 0.005);
      leaf.position.set((rng() - 0.5) * 0.1, (rng() - 0.5) * 0.14, 0.036 + rng() * 0.012);
      leaf.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      g.add(leaf);
    }
    // Zip e etichetta
    const zip = new T.Mesh(new T.BoxGeometry(0.125, 0.014, 0.028), new T.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.45, metalness: 0.4 }));
    zip.position.set(0, 0.143, 0); g.add(zip);
    const slider = new T.Mesh(new T.BoxGeometry(0.024, 0.032, 0.034), new T.MeshStandardMaterial({ color: 0xa9b2bc, roughness: 0.3, metalness: 0.75 }));
    slider.position.set(0.05, 0.146, 0); g.add(slider);
    const label = new T.Mesh(new T.PlaneGeometry(0.095, 0.062), new T.MeshStandardMaterial({ map: texBagLabel(), roughness: 0.72, side: T.DoubleSide }));
    label.position.set(0, -0.012, 0.056); g.add(label);
    const rim = new T.Mesh(pouchGeo, new T.MeshBasicMaterial({ color: 0xe4f6ff, wireframe: true, transparent: true, opacity: 0.07, depthWrite: false }));
    rim.scale.set(0.119, 0.151, 0.056); g.add(rim);
    g.visible = false;
    return g;
  }

  function createCashProp() {
    const g = new T.Group();
    const geo = new T.PlaneGeometry(0.19, 0.095, 8, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.sin((x / 0.19 + 0.5) * Math.PI) * 0.014);
    }
    geo.computeVertexNormals();
    const bill = new T.Mesh(geo, new T.MeshStandardMaterial({ map: texBankNote(), side: T.DoubleSide, roughness: 0.82 }));
    bill.position.z = 0.004;
    g.add(bill);
    g.visible = false;
    return g;
  }

  /* ---------- ROTOLINO PER IL ROLLING (OPEN WORLD) ---------- */
  function createRollProp() {
    const g = new T.Group();
    // cartina
    const paper = new T.Mesh(new T.PlaneGeometry(0.27, 0.13, 8, 2), new T.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.85, side: T.DoubleSide }));
    paper.rotation.x = -Math.PI / 2;
    paper.castShadow = false;
    g.add(paper);
    // erba sminuzzata
    const herb = new T.Group();
    const rng = seeded(4242);
    for (let i = 0; i < 7; i++) {
      const b = new T.Mesh(new T.IcosahedronGeometry(0.02 + rng() * 0.011, 0), std(i % 2 ? 0x5aa63f : 0x77bf52, 0.85, 0, { flatShading: true }));
      b.position.set((rng() - 0.5) * 0.16, 0.02 + rng() * 0.02, (rng() - 0.5) * 0.07);
      b.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      b.castShadow = false;
      herb.add(b);
    }
    g.add(herb);
    // canna pronta: cono di cartina con punta verde
    const joint = new T.Group();
    const cone = new T.Mesh(new T.ConeGeometry(0.032, 0.22, 12, 1, true), std(0xf2ead6, 0.85, 0, { side: T.DoubleSide }));
    cone.rotation.z = Math.PI / 2;
    joint.add(cone);
    const tip = new T.Mesh(new T.CylinderGeometry(0.031, 0.031, 0.04, 12), std(0x4c8f3b, 0.8, 0));
    tip.rotation.z = Math.PI / 2;
    tip.position.x = -0.11;
    joint.add(tip);
    joint.visible = false;
    g.add(joint);
    g.visible = false;
    g.userData = { paper: paper, herb: herb, joint: joint };
    return g;
  }

  /* ---------- SIGARETTA/CANNA IN MANO E FUMO (OPEN WORLD) ---------- */
  function createSmokeProp() {
    const g = new T.Group();
    const joint = new T.Group();
    const cone = new T.Mesh(new T.ConeGeometry(0.022, 0.15, 10, 1, true), std(0xf2ead6, 0.85, 0, { side: T.DoubleSide }));
    cone.rotation.z = Math.PI / 2; joint.add(cone);
    const jtip = new T.Mesh(new T.SphereGeometry(0.016, 10, 8), new T.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff5a1a, emissiveIntensity: 2.2, roughness: 0.5 }));
    jtip.position.x = -0.078; joint.add(jtip);
    joint.visible = false; g.add(joint);
    const cig = new T.Group();
    const body = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 0.12, 8), std(0xf6f3ea, 0.8, 0));
    body.rotation.z = Math.PI / 2; cig.add(body);
    const filt = new T.Mesh(new T.CylinderGeometry(0.0115, 0.0115, 0.032, 8), std(0xd98a3c, 0.85, 0));
    filt.rotation.z = Math.PI / 2; filt.position.x = 0.046; cig.add(filt);
    const ember = new T.Mesh(new T.SphereGeometry(0.012, 8, 6), new T.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff4a10, emissiveIntensity: 2.4, roughness: 0.5 }));
    ember.position.x = -0.062; cig.add(ember);
    cig.visible = false; g.add(cig);
    // Sigaretta elettronica: corpo con texture dalla foto (fallback grafico), boccaglio e LED
    const ecig = new T.Group();
    const ecigMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
    try { ecigMat.map = texEcigFallback(); ecigMat.needsUpdate = true; } catch (err) { /* ignora */ }
    try {
      const loader = new T.TextureLoader();
      loader.load(encodeURI(ECIG_PHOTO_URL), (tex) => {
        if (tex && tex.colorSpace !== undefined && T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
        ecigMat.map = tex; ecigMat.needsUpdate = true;
      }, undefined, () => { /* resta il fallback */ });
    } catch (err) { /* resta il fallback */ }
    const ecBody = new T.Mesh(new T.CylinderGeometry(0.016, 0.014, 0.16, 12), ecigMat);
    ecBody.rotation.z = Math.PI / 2; ecig.add(ecBody);
    const ecMouth = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 0.035, 12), std(0x15181d, 0.5, 0.3));
    ecMouth.rotation.z = Math.PI / 2; ecMouth.position.x = 0.095; ecig.add(ecMouth);
    const ecLed = new T.Mesh(new T.SphereGeometry(0.011, 10, 8), new T.MeshStandardMaterial({ color: 0x9be9ff, emissive: 0x33d6ff, emissiveIntensity: 0, roughness: 0.35 }));
    ecLed.position.x = -0.085; ecig.add(ecLed);
    ecig.visible = false; g.add(ecig);
    g.visible = false;
    g.userData = { joint: joint, cig: cig, ecig: ecig, led: ecLed };
    return g;
  }

  /* ---------- PRIMA PERSONA: BRACCIO, MANO E OGGETTO IN MANO ---------- */
  // Il rig sta nello spazio della telecamera: X destra, Y su, -Z avanti.
  // Posizione di riposo: mano in basso a destra con l'oggetto scelto.
  // Posizione bocca: la mano sale al centro e l'oggetto si avvicina alla bocca.
  function createFirstPersonRig() {
    const rig = new T.Group();
    rig.visible = false;
    const arm = new T.Group();
    rig.add(arm);
    const skinMat = std('#e4b18c', 0.62, 0);
    const sleeveMat = std('#f1e7d3', 0.86, 0);
    const hand = new T.Group();
    arm.add(hand);
    // pugno chiuso e pollice
    addMesh(hand, new T.SphereGeometry(1, 18, 14), skinMat, 0, 0, 0, { scale: [0.056, 0.048, 0.07] });
    addMesh(hand, new T.CapsuleGeometry(0.016, 0.042, 6, 10), skinMat, -0.04, 0.022, -0.022, { rot: [0.5, 0, 0.9] });
    // avambraccio con manica: dalla mano verso destra, in basso e indietro
    const fore = new T.Group();
    fore.position.set(0.025, -0.025, 0.055);
    fore.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(0.45, -0.5, 0.74).normalize());
    hand.add(fore);
    addMesh(fore, new T.CapsuleGeometry(0.042, 0.17, 6, 14), skinMat, 0, -0.105, 0);
    addMesh(fore, new T.CapsuleGeometry(0.056, 0.26, 6, 14), sleeveMat, 0, -0.325, 0);
    addMesh(fore, new T.TorusGeometry(0.052, 0.013, 6, 16), std('#e2d7bf', 0.9, 0), 0, -0.2, 0, { rot: [Math.PI / 2, 0, 0] });

    const items = {};
    // Canna: punta accesa in avanti (-X locale diventa -Z con la rotazione)
    const jointG = new T.Group();
    jointG.position.set(0, 0.055, -0.02); jointG.rotation.set(0.05, -Math.PI / 2, 0);
    const cone = new T.Mesh(new T.ConeGeometry(0.024, 0.17, 12, 1, true), std(0xf2ead6, 0.85, 0, { side: T.DoubleSide }));
    cone.rotation.z = Math.PI / 2; jointG.add(cone);
    const jtip = new T.Mesh(new T.SphereGeometry(0.019, 10, 8), new T.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff5a1a, emissiveIntensity: 2.4, roughness: 0.5 }));
    jtip.position.x = -0.086; jointG.add(jtip);
    jointG.visible = false; hand.add(jointG); items.joint = jointG;
    // Sigaretta
    const cigG = new T.Group();
    cigG.position.set(0, 0.055, -0.02); cigG.rotation.set(0.05, -Math.PI / 2, 0);
    const cbody = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.14, 10), std(0xf6f3ea, 0.8, 0));
    cbody.rotation.z = Math.PI / 2; cigG.add(cbody);
    const cfilt = new T.Mesh(new T.CylinderGeometry(0.0125, 0.0125, 0.036, 10), std(0xd98a3c, 0.85, 0));
    cfilt.rotation.z = Math.PI / 2; cfilt.position.x = 0.052; cigG.add(cfilt);
    const cember = new T.Mesh(new T.SphereGeometry(0.013, 8, 6), new T.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff4a10, emissiveIntensity: 2.6, roughness: 0.5 }));
    cember.position.x = -0.072; cigG.add(cember);
    cigG.visible = false; hand.add(cigG); items.cig = cigG;
    // E-cig: boccaglio verso la bocca (+X), LED in fondo
    const ecigG = new T.Group();
    ecigG.position.set(0, 0.055, -0.02); ecigG.rotation.set(0.05, -Math.PI / 2, 0);
    const ecMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.45 });
    try { ecMat.map = texEcigFallback(); ecMat.needsUpdate = true; } catch (err) { /* ignora */ }
    try {
      new T.TextureLoader().load(encodeURI(ECIG_PHOTO_URL), (tex) => {
        if (tex && tex.colorSpace !== undefined && T.SRGBColorSpace !== undefined) tex.colorSpace = T.SRGBColorSpace;
        ecMat.map = tex; ecMat.needsUpdate = true;
      }, undefined, () => { /* resta il fallback */ });
    } catch (err) { /* resta il fallback */ }
    const ebody = new T.Mesh(new T.CylinderGeometry(0.018, 0.016, 0.17, 12), ecMat);
    ebody.rotation.z = Math.PI / 2; ecigG.add(ebody);
    const emouth = new T.Mesh(new T.CylinderGeometry(0.013, 0.018, 0.04, 12), std(0x15181d, 0.5, 0.3));
    emouth.rotation.z = Math.PI / 2; emouth.position.x = 0.1; ecigG.add(emouth);
    const eled = new T.Mesh(new T.SphereGeometry(0.012, 10, 8), new T.MeshStandardMaterial({ color: 0x9be9ff, emissive: 0x33d6ff, emissiveIntensity: 0, roughness: 0.35 }));
    eled.position.x = -0.09; ecigG.add(eled);
    ecigG.visible = false; hand.add(ecigG); items.ecig = ecigG; ecigG.userData.led = eled;
    // Bustina d'erba
    const bagG = createBagProp();
    bagG.visible = false; bagG.scale.setScalar(0.62);
    bagG.position.set(0, 0.1, -0.015); bagG.rotation.set(0.1, 0.5, -0.1);
    hand.add(bagG); items.bag = bagG;
    // Energetica
    const enG = new T.Group();
    enG.add(new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 0.1, 14), new T.MeshStandardMaterial({ color: 0x2f7fd8, roughness: 0.4, metalness: 0.4 })));
    enG.add(new T.Mesh(new T.CylinderGeometry(0.033, 0.033, 0.03, 14), new T.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.5 })));
    const canTop = new T.Mesh(new T.CylinderGeometry(0.028, 0.032, 0.012, 14), new T.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.3, metalness: 0.8 }));
    canTop.position.y = 0.055; enG.add(canTop);
    enG.position.set(0, 0.075, -0.02); enG.rotation.set(0.15, 0.2, -0.15);
    enG.visible = false; hand.add(enG); items.energy = enG;
    // Armi in prima persona
    const gunMetal = new T.MeshStandardMaterial({ color: 0x20242b, roughness: 0.36, metalness: 0.7 });
    const gunGrip = std(0x2a211a, 0.8, 0.1);
    const makeFpGun = (len, drum, stock) => {
      const g = new T.Group();
      g.position.set(0, 0.075, -0.02);
      const body = new T.Mesh(new T.BoxGeometry(0.036, 0.06, len), gunMetal); body.position.set(0, 0.01, -len * 0.42); g.add(body);
      const barrel = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, len * 0.72, 10), gunMetal);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.03, -len * 0.86); g.add(barrel);
      const grip = new T.Mesh(new T.BoxGeometry(0.03, 0.11, 0.045), gunGrip);
      grip.position.set(0, -0.065, 0.015); grip.rotation.x = -0.22; g.add(grip);
      if (drum) {
        const d = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.05, 12), gunMetal);
        d.rotation.x = Math.PI / 2; d.position.set(0, 0.008, -len * 0.3); g.add(d);
      }
      if (stock) {
        const st = new T.Mesh(new T.BoxGeometry(0.034, 0.075, 0.2), gunGrip);
        st.position.set(0, -0.005, len * 0.42); st.rotation.x = 0.12; g.add(st);
      }
      g.visible = false; hand.add(g);
      return g;
    };
    items.pistol = makeFpGun(0.2, false, false);
    items.revolver = makeFpGun(0.22, true, false);
    items.rifle = makeFpGun(0.34, false, true);

    rig.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
    rig.userData = {
      arm: arm, hand: hand, items: items, raise: 0,
      restPos: new T.Vector3(0.34, -0.30, -0.52), restRot: new T.Euler(0.12, -0.30, 0.12),
      mouthPos: new T.Vector3(0.06, -0.20, -0.33), mouthRot: new T.Euler(0.52, 0.28, 0.42),
      _p: new T.Vector3(), _e: new T.Euler()
    };
    return rig;
  }

  function updateFirstPersonHands(dt) {
    if (!fpRig || !camera) return;
    const fp = isFirstPersonNow();
    fpRig.visible = fp;
    if (!fp) return;
    const ud = fpRig.userData;
    fpRig.position.copy(camera.position);
    fpRig.quaternion.copy(camera.quaternion);
    // Oggetto in mano: quello che si sta fumando, altrimenti quello scelto nella barra
    let kind = null;
    if (S.smoke) kind = S.smoke.kind === 'joint' ? 'joint' : 'cig';
    else if (S.vape) kind = 'ecig';
    else { const it = S.inv[S.invSel]; kind = it ? it.kind : 'tool'; }
    const model = kind === 'weed' ? 'bag' : kind;
    for (const k in ud.items) ud.items[k].visible = (k === model);
    // Alzata verso la bocca durante l'animazione del fumo
    const smoking = !!(S.smoke && S.smoke.t < SMOKE_ANIM_DUR) || !!(S.vape && S.vape.t < 0.7);
    ud.raise = lerp(ud.raise, smoking ? 1 : 0, 1 - Math.exp(-14 * dt));
    const r = smooth(ud.raise);
    const moving = pino && pino.moving && !smoking;
    const bobX = moving ? Math.sin(pino.walkT || 0) * 0.012 : Math.sin(S.t * 1.7) * 0.004;
    const bobY = moving ? Math.abs(Math.cos(pino.walkT || 0)) * 0.016 : Math.sin(S.t * 2.1 + ((pino && pino.idlePhase) || 0)) * 0.004;
    ud._p.copy(ud.restPos).lerp(ud.mouthPos, r);
    ud._p.x += bobX * (1 - r); ud._p.y += bobY * (1 - r);
    if (smoking) { ud._p.x += Math.sin(S.t * 22) * 0.003; ud._p.y += Math.sin(S.t * 19) * 0.003; }
    ud.arm.position.copy(ud._p);
    ud._e.set(
      lerp(ud.restRot.x, ud.mouthRot.x, r),
      lerp(ud.restRot.y, ud.mouthRot.y, r),
      lerp(ud.restRot.z, ud.mouthRot.z, r)
    );
    ud.arm.rotation.copy(ud._e);
    // LED della e-cig: pulsa durante il tiro
    const ec = ud.items.ecig;
    if (ec && ec.userData.led) {
      const q = S.vape;
      const drawing = !!(q && q.t < 0.7);
      ec.userData.led.material.emissiveIntensity = drawing ? 0.6 + 0.4 * Math.abs(Math.sin(q.t * 18)) : (q ? 0.25 : 0);
    }
  }

  // Fallback grafico se la foto della e-cig non si carica
  function texEcigFallback() {
    return makeTexture(64, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#10141b'); g.addColorStop(0.45, '#2a3442'); g.addColorStop(0.6, '#3b6f8f'); g.addColorStop(1, '#0c1016');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(80,220,255,.85)'; c.fillRect(w * 0.44, 0, w * 0.12, h);
      c.fillStyle = '#e8f6ff'; c.font = '900 15px Arial, sans-serif'; c.textAlign = 'center';
      c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); c.fillText('E-CIG', 0, 5); c.restore();
    }, 1, 1);
  }

  function texShopSign() {
    return makeTexture(512, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#c8321f'); g.addColorStop(1, '#8f1f12');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffd977'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#fff6dc'; c.font = '400 64px Bangers, "Arial Black", Impact, sans-serif';
      c.fillText('SHOP 24H', w / 2, 48);
      c.fillStyle = '#ffd977'; c.font = '800 17px Nunito, "Trebuchet MS", sans-serif';
      c.fillText('TABACCHI · SIGARETTE · ENERGETICHE', w / 2, 102);
    }, 1, 1);
  }

  function texAutoSign3() {
    return makeTexture(1024, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#16344a'); g.addColorStop(1, '#0c1f2e');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#8fd6ff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#eaf6ff'; c.font = '400 74px Bangers, "Arial Black", Impact, sans-serif';
      c.fillText('AUTOSALONE', w / 2, 56);
      c.fillStyle = '#8fd6ff'; c.font = '800 22px Nunito, "Trebuchet MS", sans-serif';
      c.fillText('AUTO NUOVE E USATE · CONSEGNA IMMEDIATA', w / 2, 108);
    }, 1, 1);
  }

  function texElectroSign() {
    return makeTexture(1024, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#3a1c6e'); g.addColorStop(1, '#1c0d3a');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#7de3ff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#f2fbff'; c.font = '400 72px Bangers, "Arial Black", Impact, sans-serif';
      c.fillText('ELETTROPIÙ', w / 2, 54);
      c.fillStyle = '#7de3ff'; c.font = '800 22px Nunito, "Trebuchet MS", sans-serif';
      c.fillText('SMARTPHONE · ACCESSORI · RIPARAZIONI', w / 2, 106);
    }, 1, 1);
  }

  function texSmokePuff() {
    return makeTexture(64, 64, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.45, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }, 1, 1);
  }

  /* ---------- PERSONAGGI ---------- */
  function roundedRectShape(w, h, r) {
    const s = new T.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function roundedRectPath(w, h, r) {
    const p = new T.Path();
    const x = -w / 2, y = -h / 2;
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y);
    return p;
  }
  function std(color, rough, metal, extra) {
    // i colori esadecimali sono sRGB: li porto in lineare, altrimenti con l'outputEncoding risultano slavati
    const col = new T.Color(color);
    if (typeof color === 'string' || typeof color === 'number') col.convertSRGBToLinear();
    const m = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: rough == null ? 0.8 : rough, metalness: metal || 0 }, extra || {}));
    return m;
  }
  function addMesh(parent, geo, mat, x, y, z, opts) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (opts) {
      if (opts.scale) m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
      if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    }
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  function addPinoHair(hg, matHair) {
    const m = (x, y, z, sx, sy, sz, rx, ry, rz) => addMesh(hg, new T.SphereGeometry(1, 20, 16), matHair, x, y, z, { scale: [sx, sy, sz], rot: [rx || 0, ry || 0, rz || 0] });
    // volume pieno dietro e sopra
    m(0, .055, -.05, .205, .2, .195);
    m(0, .13, -.015, .22, .15, .215);
    m(-.02, .2, .005, .205, .12, .2);
    // ciuffo laterale folto, pettinato di lato, che arriva alle sopracciglia
    const locks = [
      [-.128, .138, .148, .085, .052, .062, .42, .28, .55],
      [-.06, .158, .166, .095, .056, .064, .2, .18, .38],
      [.012, .166, .172, .098, .058, .064, -.02, .06, .2],
      [.082, .158, .168, .094, .056, .064, -.12, -.08, .03],
      [.142, .138, .148, .082, .05, .06, -.22, -.25, -.18]
    ];
    for (const L of locks) m(L[0], L[1], L[2], L[3], L[4], L[5], L[6], L[7], L[8]);
    // punte del ciuffo
    m(-.04, .108, .196, .04, .03, .03, .1, .2, .4);
    m(.05, .104, .198, .038, .028, .028, -.1, -.1, .15);
    // basette e capelli laterali
    for (const s of [-1, 1]) {
      m(s * .188, .075, -.02, .04, .1, .115, 0, 0, s * .08);
      m(s * .176, .02, .03, .03, .075, .075, 0, 0, s * .05);
    }
    // nuca
    m(0, .02, -.13, .175, .15, .105);
  }

  function addShortHair(hg, matHair) {
    addMesh(hg, new T.SphereGeometry(1, 20, 16), matHair, 0, .078, -.025, { scale: [.206, .175, .202] });
    addMesh(hg, new T.SphereGeometry(1, 16, 12), matHair, -.015, .17, .035, { scale: [.135, .06, .12], rot: [0.15, 0, 0.25] });
    for (const s of [-1, 1]) addMesh(hg, new T.SphereGeometry(1, 12, 10), matHair, s * .188, .06, -.02, { scale: [.04, .085, .1] });
    addMesh(hg, new T.SphereGeometry(1, 16, 12), matHair, 0, .02, -.125, { scale: [.175, .14, .1] });
  }

  function addCapHair(hg, matHair, capMat) {
    // capelli corti ai lati
    for (const s of [-1, 1]) addMesh(hg, new T.SphereGeometry(1, 12, 10), matHair, s * .184, .055, -.03, { scale: [.045, .085, .11] });
    addMesh(hg, new T.SphereGeometry(1, 16, 12), matHair, 0, .02, -.13, { scale: [.175, .13, .1] });
    // cuffia del cappello
    addMesh(hg, new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), capMat, 0, .085, 0, { scale: [.212, .2, .212] });
    // visiera
    addMesh(hg, new T.CylinderGeometry(.16, .16, .022, 24, 1, false, 0, Math.PI), capMat, 0, .098, .17, { scale: [1.05, 1, .85], rot: [0.1, Math.PI, 0] });
  }

  function addBeanieHair(hg, matHair, capMat) {
    for (const s of [-1, 1]) addMesh(hg, new T.SphereGeometry(1, 12, 10), matHair, s * .184, .045, -.025, { scale: [.045, .08, .11] });
    addMesh(hg, new T.SphereGeometry(1, 16, 12), matHair, 0, -.01, -.13, { scale: [.17, .11, .095] });
    addMesh(hg, new T.SphereGeometry(1, 24, 16), capMat, 0, .115, -.01, { scale: [.218, .185, .218] });
    addMesh(hg, new T.TorusGeometry(.185, .036, 10, 28), capMat, 0, .075, -.01, { rot: [Math.PI / 2, 0, 0], scale: [1.06, 1, 1] });
  }

  function addLongHair(hg, matHair) {
    addMesh(hg, new T.SphereGeometry(1, 20, 16), matHair, 0, .075, -.02, { scale: [.21, .175, .205] });
    addMesh(hg, new T.SphereGeometry(1, 18, 14), matHair, 0, -.06, -.1, { scale: [.215, .26, .13] });
    addMesh(hg, new T.SphereGeometry(1, 18, 14), matHair, -.02, .175, .03, { scale: [.15, .065, .13], rot: [0.1, 0, .3] });
    for (const s of [-1, 1]) {
      addMesh(hg, new T.SphereGeometry(1, 14, 12), matHair, s * .176, -.02, .015, { scale: [.055, .18, .09], rot: [0, 0, s * .07] });
      addMesh(hg, new T.SphereGeometry(1, 14, 12), matHair, s * .19, .065, -.02, { scale: [.04, .09, .1] });
    }
  }

  function addBunHair(hg, matHair) {
    addShortHair(hg, matHair);
    addMesh(hg, new T.SphereGeometry(1, 18, 14), matHair, 0, .215, -.1, { scale: [.085, .08, .085] });
  }

  function addGlasses(hg) {
    const frameMat = std(0x121317, 0.24, 0.4);
    const lensMat = new T.MeshPhysicalMaterial({ color: 0xcfe9ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.17, depthWrite: false, side: T.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.03 });
    const W = 0.148, H = 0.114, RIM = 0.017, R = 0.036;
    const outer = roundedRectShape(W, H, R);
    outer.holes.push(roundedRectPath(W - RIM * 2, H - RIM * 2, Math.max(0.012, R - RIM)));
    const frameGeo = new T.ExtrudeGeometry(outer, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 6 });
    const lensGeo = new T.ShapeGeometry(roundedRectShape(W - 0.02, H - 0.02, Math.max(0.01, R - 0.008)), 6);
    for (const s of [-1, 1]) {
      addMesh(hg, frameGeo, frameMat, s * 0.084, 0.048, 0.174);
      const lens = addMesh(hg, lensGeo, lensMat, s * 0.084, 0.048, 0.197);
      lens.castShadow = false;
      // cerniera e astina
      addMesh(hg, new T.BoxGeometry(0.022, 0.05, 0.03), frameMat, s * 0.162, 0.058, 0.178);
      addMesh(hg, new T.BoxGeometry(0.014, 0.016, 0.23), frameMat, s * 0.176, 0.066, 0.07, { rot: [0.06, s * -0.14, 0] });
    }
    addMesh(hg, new T.BoxGeometry(0.038, 0.016, 0.022), frameMat, 0, 0.056, 0.19);
  }

  function buildArm(side, mats, sleeve) {
    const g = new T.Group();
    g.position.set(side * 0.30, 1.39, 0);
    // spalla
    addMesh(g, new T.SphereGeometry(1, 16, 12), mats.shirt, 0, 0, 0, { scale: [.082, .078, .082] });
    if (sleeve === 'short') {
      addMesh(g, new T.CapsuleGeometry(.071, .11, 6, 14), mats.shirt, 0, -.11, 0);
      addMesh(g, new T.CapsuleGeometry(.052, .22, 6, 14), mats.skin, 0, -.335, 0);
      addMesh(g, new T.SphereGeometry(1, 14, 12), mats.skin, 0, -.5, 0, { scale: [.058, .065, .05] });
    } else {
      addMesh(g, new T.CapsuleGeometry(.064, .3, 6, 14), mats.shirt, 0, -.25, 0);
      addMesh(g, new T.TorusGeometry(.06, .014, 6, 16), mats.shirtDark, 0, -.445, 0, { rot: [Math.PI / 2, 0, 0] });
      addMesh(g, new T.SphereGeometry(1, 14, 12), mats.skin, 0, -.495, 0, { scale: [.058, .064, .05] });
    }
    const anchor = new T.Object3D();
    anchor.position.set(0, -.51, 0.015);
    g.add(anchor);
    return { group: g, anchor: anchor };
  }

  function createPerson(opts) {
    const skinCol = opts.skin || '#e4b18c', shirtCol = opts.shirt || '#f1e7d3';
    const mats = {
      skin: std(skinCol, 0.6, 0),
      shirt: std(shirtCol, 0.86, 0),
      shirtDark: std(opts.shirtDark || shirtCol, 0.9, 0),
      pants: std(opts.pants || '#27324a', 0.9, 0),
      shoe: std(opts.shoes || '#e9e5dc', 0.62, 0),
      sole: std(opts.sole || '#c7c1b5', 0.8, 0),
      hair: std(opts.hair || '#2b211c', 0.68, 0),
      cap: std(opts.capColor != null ? opts.capColor : 0x2f6fbf, 0.82, 0),
      lips: std(opts.lips || '#8a5a50', 0.55, 0)
    };
    const root = new T.Group();
    const baseY = 0.05;
    root.position.y = baseY;

    // bacino e busto
    addMesh(root, new T.SphereGeometry(1, 18, 14), mats.pants, 0, 0.86, 0, { scale: [.225, .15, .15] });
    const torso = addMesh(root, new T.CapsuleGeometry(.2, .34, 8, 20), mats.shirt, 0, 1.12, 0, { scale: [1.24, 1, 0.72] });

    // gambe
    function makeLeg(side) {
      const g = new T.Group(); g.position.set(side * 0.1, 0.86, 0);
      addMesh(g, new T.CapsuleGeometry(.085, .6, 6, 14), mats.pants, 0, -.4, 0);
      addMesh(g, new T.BoxGeometry(.19, .095, .29), mats.shoe, 0, -.79, .05);
      addMesh(g, new T.SphereGeometry(1, 14, 10), mats.shoe, 0, -.79, .185, { scale: [.095, .052, .09] });
      addMesh(g, new T.BoxGeometry(.2, .035, .32), mats.sole, 0, -.845, .055);
      root.add(g);
      return g;
    }
    const leftLeg = makeLeg(-1), rightLeg = makeLeg(1);

    // braccia
    const sleeve = opts.sleeve || 'long';
    const armL = buildArm(-1, mats, sleeve), armR = buildArm(1, mats, sleeve);
    root.add(armL.group); root.add(armR.group);

    // collo
    addMesh(root, new T.CylinderGeometry(.057, .066, .14, 14), mats.skin, 0, 1.505, 0);
    if (opts.hood !== false) {
      addMesh(root, new T.TorusGeometry(.105, .042, 8, 20), mats.shirtDark, 0, 1.465, -.055, { rot: [1.32, 0, 0], scale: [1.15, 1, 1] });
    } else {
      addMesh(root, new T.TorusGeometry(.082, .015, 8, 22), mats.shirtDark, 0, 1.497, .012, { rot: [Math.PI / 2, 0, 0], scale: [1.12, 1, 1] });
    }

    // testa
    const hg = new T.Group(); hg.position.set(0, 1.67, 0); root.add(hg);
    addMesh(hg, new T.SphereGeometry(.2, 32, 24), mats.skin, 0, 0, 0, { scale: [.97, 1.06, .96] });
    addMesh(hg, new T.SphereGeometry(1, 20, 16), mats.skin, 0, -.105, .045, { scale: [.115, .085, .11] });
    for (const s of [-1, 1]) {
      addMesh(hg, new T.SphereGeometry(1, 14, 12), mats.skin, s * .196, .005, -.005, { scale: [.024, .046, .036] });
    }
    // naso
    addMesh(hg, new T.SphereGeometry(1, 16, 12), mats.skin, 0, -.018, .196, { scale: [.03, .042, .036] });
    addMesh(hg, new T.SphereGeometry(1, 14, 10), mats.skin, 0, .018, .186, { scale: [.021, .05, .027] });

    if (opts.pino) {
      // occhi, sopracciglia, labbra piene; niente baffi
      for (const s of [-1, 1]) {
        addMesh(hg, new T.SphereGeometry(1, 14, 10), std(0xf2ede4, 0.4, 0), s * .076, .04, .176, { scale: [.034, .019, .012] });
        addMesh(hg, new T.SphereGeometry(1, 16, 12), std(0x1b1512, 0.28, 0), s * .076, .04, .186, { scale: [.02, .023, .012] });
        addMesh(hg, new T.BoxGeometry(.088, .02, .022), mats.hair, s * .08, .1, .186, { rot: [0, 0, s * .14] });
      }
      addMesh(hg, new T.SphereGeometry(1, 18, 12), std('#b26e65', 0.5, 0), 0, -.097, .181, { scale: [.05, .013, .02] });
      addMesh(hg, new T.SphereGeometry(1, 18, 12), std('#a05d56', 0.5, 0), 0, -.113, .18, { scale: [.045, .017, .02] });
    } else {
      for (const s of [-1, 1]) {
        addMesh(hg, new T.SphereGeometry(1, 12, 10), mats.skin, s * .074, .04, .178, { scale: [.036, .018, .012] });
        addMesh(hg, new T.SphereGeometry(1, 14, 10), std(0x1b1512, 0.3, 0), s * .074, .04, .186, { scale: [.019, .021, .011] });
        addMesh(hg, new T.BoxGeometry(.08, .019, .02), mats.hair, s * .078, .098, .186, { rot: [0, 0, s * .12] });
      }
      addMesh(hg, new T.BoxGeometry(.068, .012, .018), mats.lips, 0, -.1, .183);
    }

    if (opts.glasses) addGlasses(hg);

    // capelli
    const style = opts.style || 'short';
    if (style === 'pino') addPinoHair(hg, mats.hair);
    else if (style === 'cap') addCapHair(hg, mats.hair, mats.cap);
    else if (style === 'beanie') addBeanieHair(hg, mats.hair, mats.cap);
    else if (style === 'long') addLongHair(hg, mats.hair);
    else if (style === 'bun') addBunHair(hg, mats.hair);
    else addShortHair(hg, mats.hair);

    // zaino per i clienti
    if (opts.backpack) {
      const packMat = std(opts.backpackColor || '#3a4250', 0.85, 0);
      addMesh(root, new T.BoxGeometry(.34, .42, .18), packMat, 0, 1.17, -.27);
      addMesh(root, new T.BoxGeometry(.26, .17, .06), std(opts.backpackColor || '#3a4250', 0.75, 0), 0, 1.08, -.37);
      addMesh(root, new T.BoxGeometry(.055, .4, .03), std('#232a35', 0.8, 0), -.14, 1.22, -.36);
      addMesh(root, new T.BoxGeometry(.055, .4, .03), std('#232a35', 0.8, 0), .14, 1.22, -.36);
      for (const s of [-1, 1]) addMesh(root, new T.BoxGeometry(.05, .36, .02), std('#232a35', 0.8, 0), s * .15, 1.3, .155, { rot: [0.12, 0, 0] });
    }

    root.scale.setScalar(opts.scale || 0.95);
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const person = {
      root: root, torso: torso, head: hg,
      leftArm: armL.group, rightArm: armR.group, handL: armL.anchor, handR: armR.anchor,
      leftLeg: leftLeg, rightLeg: rightLeg,
      baseY: baseY, walkT: 0, idlePhase: rand(0, 6.28), moving: false, scale: opts.scale || 0.95
    };
    resetPose(person);
    return person;
  }

  function resetPose(p) {
    p.leftArm.rotation.set(0, 0, -0.07);
    p.rightArm.rotation.set(0, 0, 0.07);
    p.leftLeg.rotation.set(0, 0, 0);
    p.rightLeg.rotation.set(0, 0, 0);
    p.root.rotation.z = 0; p.root.rotation.x = 0;
    p.root.position.y = p.baseY;
    p.moving = false; p.walkT = 0;
  }

  function animatePerson(p, dt, moving) {
    const k = 1 - Math.exp(-9 * dt);
    if (moving) {
      p.walkT += dt * 9.6;
      const s = Math.sin(p.walkT), c = Math.cos(p.walkT);
      p.leftLeg.rotation.x = s * 0.58; p.rightLeg.rotation.x = -s * 0.58;
      p.leftArm.rotation.x = -s * 0.5; p.rightArm.rotation.x = s * 0.5;
      p.leftArm.rotation.z = lerp(p.leftArm.rotation.z, -0.07, k);
      p.rightArm.rotation.z = lerp(p.rightArm.rotation.z, 0.07, k);
      p.root.position.y = p.baseY + Math.abs(c) * 0.035;
      p.root.rotation.z = lerp(p.root.rotation.z, s * 0.012, k);
      p.moving = true;
    } else {
      if (p.moving) { p.walkT = 0; p.moving = false; }
      p.leftLeg.rotation.x = lerp(p.leftLeg.rotation.x, 0, k);
      p.rightLeg.rotation.x = lerp(p.rightLeg.rotation.x, 0, k);
      p.leftArm.rotation.x = lerp(p.leftArm.rotation.x, 0, k);
      p.rightArm.rotation.x = lerp(p.rightArm.rotation.x, 0, k);
      p.leftArm.rotation.z = lerp(p.leftArm.rotation.z, -0.07, k);
      p.rightArm.rotation.z = lerp(p.rightArm.rotation.z, 0.07, k);
      p.root.position.y = p.baseY + 0.008 + Math.sin(S.t * 2.1 + p.idlePhase) * 0.008;
      p.root.rotation.z = lerp(p.root.rotation.z, 0, k);
    }
  }

  /* ============================================================
     AUTO 3D: AUTOSALONE, ACQUISTO, GUIDA ARCADE, CLACSON, RADAR
     ============================================================ */
  function createCar3D(def) {
    const root = new T.Group();
    const bodyMat = std(def.color, 0.45, 0.35);
    const bodyDark = std(def.color, 0.62, 0.3);
    const glassMat = std(0x14243a, 0.12, 0.55, { emissive: 0x243a55, emissiveIntensity: 0.4 });
    const tire = std(0x15171a, 0.9, 0);
    const hub = std(0xb8bec6, 0.35, 0.8);
    const trimMat = std(0x23272d, 0.6, 0.4);
    const headMat = new T.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffe6a8, emissiveIntensity: 2.0, roughness: 0.3 });
    const brakeMat = new T.MeshStandardMaterial({ color: 0xff4b3a, emissive: 0xff2e1f, emissiveIntensity: 0.8, roughness: 0.4 });
    // carrozzeria (muso verso +z)
    addBox(root, 1.72, 0.46, 3.55, 0, 0.58, 0, bodyMat);
    addBox(root, 1.62, 0.2, 1.3, 0, 0.84, 1.0, bodyMat);
    addBox(root, 1.56, 0.5, 1.72, 0, 1.08, -0.32, bodyMat);
    addBox(root, 1.5, 0.06, 1.58, 0, 1.35, -0.34, bodyDark);
    // vetri
    addBox(root, 1.36, 0.44, 0.06, 0, 1.1, 0.56, glassMat, true);
    addBox(root, 1.36, 0.4, 0.05, 0, 1.1, -1.2, glassMat, true);
    addBox(root, 0.04, 0.36, 1.28, 0.79, 1.12, -0.34, glassMat, true);
    addBox(root, 0.04, 0.36, 1.28, -0.79, 1.12, -0.34, glassMat, true);
    // paraurti e minigonne
    addBox(root, 1.78, 0.2, 0.22, 0, 0.46, 1.76, trimMat);
    addBox(root, 1.78, 0.2, 0.22, 0, 0.46, -1.76, trimMat);
    addBox(root, 1.8, 0.14, 0.2, 0, 0.42, 1.0, trimMat, true);
    // fari anteriori
    addBox(root, 0.34, 0.15, 0.06, 0.56, 0.74, 1.79, headMat, true);
    addBox(root, 0.34, 0.15, 0.06, -0.56, 0.74, 1.79, headMat, true);
    // fanali posteriori (luci stop)
    addBox(root, 0.34, 0.14, 0.06, 0.58, 0.76, -1.79, brakeMat, true);
    addBox(root, 0.34, 0.14, 0.06, -0.58, 0.76, -1.79, brakeMat, true);
    // targa
    addBox(root, 0.46, 0.12, 0.03, 0, 0.55, -1.8, std(0xe9e6dc, 0.6, 0), true);
    // ruote: cilindri con mozzo; le anteriori hanno un perno per lo sterzo
    const wheels = [], steerPivots = [];
    const wheelGeo = new T.CylinderGeometry(0.36, 0.36, 0.26, 16); wheelGeo.rotateZ(Math.PI / 2);
    const hubGeo = new T.CylinderGeometry(0.17, 0.17, 0.28, 12); hubGeo.rotateZ(Math.PI / 2);
    for (const wz of [1.14, -1.14]) {
      for (const wx of [-0.82, 0.82]) {
        const pivot = new T.Group();
        pivot.position.set(wx, 0.36, wz);
        root.add(pivot);
        const w = new T.Mesh(wheelGeo, tire);
        w.castShadow = true; pivot.add(w);
        const h = new T.Mesh(hubGeo, hub); h.castShadow = true; w.add(h);
        wheels.push(w);
        if (wz > 0) steerPivots.push(pivot);
      }
    }
    return { root: root, wheels: wheels, steerPivots: steerPivots, brakeMat: brakeMat, headMat: headMat, def: def };
  }

  function carBlocked3D(x, z) {
    if (x < BOUNDS.minX + 0.5 || x > BOUNDS.maxX - 0.5 || z < BOUNDS.minZ + 0.5 || z > BOUNDS.maxZ - 0.5) return true;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if ((c.space || 'city') !== 'city') continue;
      if (c.type === 'c') {
        const dx = x - c.x, dz = z - c.z, rr = c.r + CAR_R;
        if (dx * dx + dz * dz < rr * rr) return true;
      } else {
        const nx = clamp(x, c.x1, c.x2), nz = clamp(z, c.z1, c.z2);
        const dx = x - nx, dz = z - nz;
        if (dx * dx + dz * dz < CAR_R * CAR_R) return true;
      }
    }
    return false;
  }

  function carModelById(id) {
    for (let i = 0; i < CAR_MODELS.length; i++) if (CAR_MODELS[i].id === id) return CAR_MODELS[i];
    return null;
  }

  function spawnOwnedCar3D(def, x, z, yaw) {
    removeCar3D();
    const mesh = createCar3D(def);
    mesh.root.position.set(x, 0.02, z);
    mesh.root.rotation.y = yaw;
    scene.add(mesh.root);
    const carTag = document.createElement('div');
    carTag.className = 'tag3d dealer is-hidden';
    carTag.innerHTML = '<span class="tag-badge">🚗</span><span class="tag-dealer-text"><span class="tag-name">' + def.name + '</span><small>premi E per salire</small></span>';
    tagsEl.appendChild(carTag);
    S.car = { def: def, mesh: mesh, root: mesh.root, tagEl: carTag, x: x, z: z, yaw: yaw, vx: 0, vz: 0, vF: 0, steer: 0, spin: 0, hornT: 0, hitCd: 0 };
    S.ownedCar = def.id;
    return S.car;
  }

  function removeCar3D() {
    if (S.car) {
      if (S.car.root) { scene.remove(S.car.root); disposePerson3D(S.car.root); }
      if (S.car.tagEl && S.car.tagEl.parentNode) S.car.tagEl.parentNode.removeChild(S.car.tagEl);
    }
    S.car = null; S.driving = false; S.ownedCar = null;
  }

  function camSnapCar3D() {
    if (!S.car) return;
    const c = S.car, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    S.camPos.set(c.x - fx * 6.4, 3.1, c.z - fz * 6.4);
    S.camLook.set(c.x + fx * 2.4, 1.15, c.z + fz * 2.4);
    if (camera) { camera.position.copy(S.camPos); camera.lookAt(S.camLook); camera.fov = 56; camera.updateProjectionMatrix(); }
  }

  function enterCar3D() {
    if (!S.active || S.state !== 'play' || !S.car || S.driving || S.inHome || S.inSchool) return;
    if (S.roll || S.koTimer > 0 || S.shopOpen || S.storageOpen || S.autoOpen) return;
    S.driving = true;
    input.clear();
    S.punch = null;
    if (S.smoke) stopSmoking3D();
    releasePointerLock();
    S.fpPitch = 0;
    S.car.vx = 0; S.car.vz = 0; S.car.vF = 0; S.car.steer = 0;
    hidePrompt3D();
    camSnapCar3D();
    if (window.sfx) window.sfx('click');
    toast3d('Sei alla guida della ' + S.car.def.name + ': W accelera, S frena/retro, A/D sterza, Spazio freno a mano, E scendi. Clacson dalla barra azioni (H).', 'info', 5200);
    updateHud3D(); S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  function forceExitCar3D() {
    if (!S.driving) return;
    S.driving = false;
    if (S.car) { S.car.vx = 0; S.car.vz = 0; S.car.vF = 0; S.car.steer = 0; }
    if (pino) pino.root.visible = !isFirstPersonNow();
    hidePrompt3D();
  }

  function exitCar3D() {
    if (!S.driving || !S.car) return;
    const car = S.car;
    const speed = Math.hypot(car.vx, car.vz);
    if (speed > 2.2) { toast3d('Frena prima di scendere dall\'auto.', 'warn', 1800); if (window.sfx) window.sfx('deny'); return; }
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    const rx = Math.cos(car.yaw), rz = -Math.sin(car.yaw);
    const tries = [[rx * 1.55, rz * 1.55], [-rx * 1.55, -rz * 1.55], [-fx * 2.3, -fz * 2.3], [fx * 2.5, fz * 2.5]];
    let px = car.x + rx * 1.55, pz = car.z + rz * 1.55;
    for (let i = 0; i < tries.length; i++) {
      const tx = car.x + tries[i][0], tz = car.z + tries[i][1];
      if (!blocked3D(tx, tz)) { px = tx; pz = tz; break; }
    }
    S.driving = false;
    car.vx = 0; car.vz = 0; car.vF = 0; car.steer = 0;
    pino.x = px; pino.z = pz; pino.yaw = car.yaw;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    resetPose(pino);
    camSnap3D();
    if (window.sfx) window.sfx('click');
    toast3d('Sei sceso dall\'auto. Premi E vicino all\'auto per risalire.', 'info', 2200);
    updateZone3D(); updateHud3D(); S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  function honk3D() {
    if (!S.active || S.state !== 'play' || S.mode !== 'open' || !S.driving || !S.car) return;
    if (S.car.hornT > 0) return;
    S.car.hornT = 0.45;
    if (window.sfx) window.sfx('alert');
    float3d(S.car.x, 1.85, S.car.z, 'BEEP!', '#ffe26b');
    for (let i = 0; i < S.npcs.length; i++) {
      const c = S.npcs[i];
      if (c.state === 'walk' && Math.hypot(c.x - S.car.x, c.z - S.car.z) < 9) {
        c.state = 'flee'; c.fleeT = 1.8; refreshNpcTag(c);
      }
    }
  }

  function updateCar3D(dt) {
    const car = S.car;
    if (!car) return;
    if (car.hornT > 0) car.hornT -= dt;
    if (car.hitCd > 0) car.hitCd -= dt;
    for (let i = 0; i < S.cops.length; i++) if (S.cops[i].carHitCd > 0) S.cops[i].carHitCd -= dt;
    const def = car.def;
    if (!S.driving || S.state !== 'play') {
      car.vx = 0; car.vz = 0;
      car.root.position.set(car.x, 0.02, car.z);
      car.root.rotation.set(0, car.yaw, 0);
      for (let i = 0; i < car.mesh.steerPivots.length; i++) car.mesh.steerPivots[i].rotation.y = 0;
      car.mesh.brakeMat.emissiveIntensity = 0.8;
      return;
    }
    const accelIn = (input.has('KeyW') || input.has('ArrowUp')) ? 1 : 0;
    const brakeIn = (input.has('KeyS') || input.has('ArrowDown')) ? 1 : 0;
    const leftIn = (input.has('KeyA') || input.has('ArrowLeft')) ? 1 : 0;
    const rightIn = (input.has('KeyD') || input.has('ArrowRight')) ? 1 : 0;
    const hb = input.has('Space');
    let fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    let rx = Math.cos(car.yaw), rz = -Math.sin(car.yaw);
    let vF = car.vx * fx + car.vz * fz;
    let vL = car.vx * rx + car.vz * rz;
    // motore e freni
    if (accelIn) vF += def.accel * (hb ? 0.35 : 1) * dt;
    if (brakeIn) {
      if (vF > 0.3) vF = Math.max(0, vF - def.accel * 1.7 * dt);
      else vF = Math.max(-def.maxSpeed * 0.42, vF - def.accel * 0.62 * dt);
    }
    if (hb) vF -= vF * Math.min(1, 2.6 * dt);
    vF -= vF * 0.42 * dt;
    if (!accelIn && !brakeIn) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 2.4 * dt);
    vF = clamp(vF, -def.maxSpeed * 0.42, def.maxSpeed);
    // sterzo
    const steerIn = leftIn - rightIn;
    car.steer = lerp(car.steer, steerIn, 1 - Math.exp(-10 * dt));
    const absV = Math.abs(vF);
    const sf = clamp(absV / 2.6, 0, 1) * (1 - clamp(absV / (def.maxSpeed * 1.7), 0, 0.42));
    car.yaw += car.steer * def.steering * 1.25 * sf * dt * (vF >= 0 ? 1 : -1);
    // deriva
    const gripBase = 6.5 + def.resist * 4;
    const grip = hb ? gripBase * 0.13 : gripBase;
    vL += car.steer * vF * (hb ? 0.55 : 0.1) * dt;
    vL *= Math.exp(-grip * dt);
    fx = Math.sin(car.yaw); fz = Math.cos(car.yaw);
    rx = Math.cos(car.yaw); rz = -Math.sin(car.yaw);
    car.vx = fx * vF + rx * vL; car.vz = fz * vF + rz * vL;
    car.vF = vF;
    const preSpeed = Math.hypot(car.vx, car.vz);
    const nx = car.x + car.vx * dt, nz = car.z + car.vz * dt;
    let hit = false;
    if (!carBlocked3D(nx, car.z)) car.x = nx; else { car.vx = -car.vx * (0.1 + def.resist * 0.2); car.vz *= 0.55; hit = true; }
    if (!carBlocked3D(car.x, nz)) car.z = nz; else { car.vz = -car.vz * (0.1 + def.resist * 0.2); car.vx *= 0.55; hit = true; }
    if (hit && preSpeed > 2.2 && car.hitCd <= 0) {
      car.hitCd = 0.5;
      S.carShake = 0.4;
      if (window.sfx) window.sfx('caught');
      float3d(car.x, 2.1, car.z, 'BAM!', '#ffb84a');
    }
    // urti con passanti e polizia
    if (preSpeed > 1.4) {
      for (let i = 0; i < S.npcs.length; i++) {
        const c = S.npcs[i];
        if (c.state !== 'walk' && c.state !== 'angry') continue;
        const dx = c.x - car.x, dz = c.z - car.z;
        if (dx * dx + dz * dz < 2.15) {
          c.hp = 0; knockDownNpc3D(c);
          alertPolice(26, car.x, car.z, 9);
          float3d(c.x, 2.0, c.z, 'POW!', '#ffe26b');
          refreshNpcTag(c);
          if (window.sfx) window.sfx('streak');
          car.vx *= 0.86; car.vz *= 0.86; vF *= 0.86;
          updateHud3D();
        }
      }
      for (let i = 0; i < S.cops.length; i++) {
        const c = S.cops[i];
        const dx = c.x - car.x, dz = c.z - car.z;
        if (dx * dx + dz * dz < 2.3) {
          if ((c.carHitCd || 0) > 0) continue;
          c.carHitCd = 2.5;
          S.wanted = 100; S.chased = true; S.alertT = 3;
          const d = Math.hypot(dx, dz) || 1;
          const px = c.x + dx / d * 1.6, pz = c.z + dz / d * 1.6;
          if (!blocked3D(px, pz)) { c.x = px; c.z = pz; }
          car.vx *= 0.8; car.vz *= 0.8; vF *= 0.8;
          toast3d('Hai investito un poliziotto! La polizia ti dà la caccia.', 'warn', 3000);
          if (window.sfx) window.sfx('alert');
          updateWantedUi();
        }
      }
    }
    // sincronizza Pino, ruote e carrozzeria
    pino.x = car.x; pino.z = car.z; pino.yaw = car.yaw;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    animatePerson(pino, dt, false);
    car.spin += vF * dt / 0.36;
    for (let i = 0; i < car.mesh.wheels.length; i++) car.mesh.wheels[i].rotation.x = car.spin;
    for (let i = 0; i < car.mesh.steerPivots.length; i++) car.mesh.steerPivots[i].rotation.y = car.steer * 0.5;
    car.root.position.set(car.x, 0.02 + Math.min(0.03, preSpeed * 0.002), car.z);
    car.root.rotation.set((brakeIn && vF > 0.3 ? 0.035 : (accelIn ? -0.022 : 0)), car.yaw, -car.steer * clamp(vF / def.maxSpeed, -1, 1) * 0.09);
    car.mesh.brakeMat.emissiveIntensity = ((brakeIn && vF > 0.2) || hb) ? 3.0 : 0.8;
  }

  /* ---------- AUTOSALONE: MODALE DI VENDITA ---------- */
  function renderAuto3D() {
    if (autoCash) autoCash.textContent = 'Portafoglio: €' + S.money;
    if (!autoBody) return;
    let html = '';
    for (let i = 0; i < CAR_MODELS.length; i++) {
      const m = CAR_MODELS[i];
      const owned = S.ownedCar === m.id;
      const poor = S.money < m.price;
      const btnLabel = owned ? 'Tua' : (poor ? 'Ti servono €' + (m.price - S.money) : 'Compra €' + m.price);
      html += '<button class="auto-item' + (owned ? ' owned' : '') + (poor && !owned ? ' poor' : '') + '" type="button" data-car="' + m.id + '"' + (owned ? ' disabled' : '') + '>' +
        '<span class="auto-swatch" style="background:' + m.css + '"></span>' +
        '<span class="auto-info"><strong>' + m.name + '</strong><small>' + m.tag + '</small>' +
        '<span class="auto-stats">' +
          '<span>Velocità max <b>' + Math.round(m.maxSpeed * 3.6) + ' km/h</b></span>' +
          '<span>Accelerazione <b>' + m.accel.toFixed(1) + '</b></span>' +
          '<span>Sterzo <b>' + m.steering.toFixed(2) + '</b></span>' +
          '<span>Resistenza <b>' + Math.round(m.resist * 5) + '/5</b></span>' +
        '</span></span>' +
        '<b class="auto-price">' + btnLabel + '</b></button>';
    }
    autoBody.innerHTML = html;
  }

  function openAuto3D() {
    if (!S.active || S.state !== 'play' || S.driving || S.autoOpen) return;
    if (S.inHome || S.inSchool || S.roll || S.koTimer > 0) return;
    S.autoOpen = true;
    input.clear();
    releasePointerLock();
    S.target = null;
    hidePrompt3D();
    renderAuto3D();
    if (autoModal) autoModal.classList.remove('hidden');
    if (window.sfx) window.sfx('click');
  }

  function closeAuto3D() {
    if (!S.autoOpen) return;
    S.autoOpen = false;
    if (autoModal) autoModal.classList.add('hidden');
    if (S.active && S.state === 'play') { S.target = computeTarget3D(); updatePrompt3D(); }
  }

  function buyAuto3D(id) {
    if (!S.autoOpen) return;
    const def = carModelById(id);
    if (!def) return;
    if (S.ownedCar === def.id) return;
    if (S.money < def.price) {
      toast3d('Ti servono €' + def.price + ' per la ' + def.name + '.', 'warn', 2200);
      if (window.sfx) window.sfx('deny');
      renderAuto3D();
      return;
    }
    S.money -= def.price;
    spawnOwnedCar3D(def, AUTOSALONE.exit.x, AUTOSALONE.exit.z, AUTOSALONE.exit.yaw);
    closeAuto3D();
    if (window.sfx) window.sfx('sale');
    float3d(AUTOSALONE.exit.x, 2.0, AUTOSALONE.exit.z, '-€' + def.price + ' · ' + def.name, '#8fd6ff');
    toast3d('Hai comprato la ' + def.name + '! È qui fuori nel parcheggio: avvicinati e premi E per salire.', 'good', 3800);
    updateHud3D(); updateZone3D(); S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  /* ---------- RADAR / MINIMAPPA 3D ---------- */
  const RADAR_W = 344, RADAR_H = 252, RADAR_PAD = 8;
  function radarPos(x, z) {
    const wW = BOUNDS.maxX - BOUNDS.minX, wH = BOUNDS.maxZ - BOUNDS.minZ;
    const sc = Math.min((RADAR_W - RADAR_PAD * 2) / wW, (RADAR_H - RADAR_PAD * 2) / wH);
    return { x: RADAR_PAD + (x - BOUNDS.minX) * sc, y: RADAR_PAD + (z - BOUNDS.minZ) * sc, s: sc };
  }
  function radarRect(ctx, x1, z1, x2, z2, fill) {
    const a = radarPos(x1, z1), b = radarPos(x2, z2);
    ctx.fillStyle = fill; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
  function radarCircle(ctx, x, z, r, fill) {
    const p = radarPos(x, z);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * p.s, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
  }
  function radarDot(ctx, x, z, color, radius) {
    const p = radarPos(x, z);
    ctx.beginPath(); ctx.arc(p.x, p.y, radius || 3, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1; ctx.stroke();
  }
  function buildRadarStatic3D() {
    if (!radarCanvasEl) return;
    const c = document.createElement('canvas'); c.width = RADAR_W; c.height = RADAR_H;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#121a24'; ctx.fillRect(0, 0, RADAR_W, RADAR_H);
    radarRect(ctx, BOUNDS.minX, BOUNDS.minZ, BOUNDS.maxX, BOUNDS.maxZ, '#1b2634');
    radarRect(ctx, -33, -0.3, 29.5, 12.5, '#26303b');
    radarRect(ctx, -33, -9.7, 29.5, -7.3, '#26303b');
    radarRect(ctx, 20, -37, 37, -12, '#333b45');
    radarRect(ctx, 26, -12, 37, -7.3, '#26303b');
    radarCircle(ctx, ROUNDABOUT.x, ROUNDABOUT.z, ROUNDABOUT.r + 2.6, '#3b444f');
    radarRect(ctx, -34, -7.3, 35, -0.3, '#414a55');
    radarRect(ctx, 36.5, -37, 43.5, 21, '#414a55');
    radarCircle(ctx, ROUNDABOUT.x, ROUNDABOUT.z, ROUNDABOUT.r, '#414a55');
    radarCircle(ctx, ROUNDABOUT.x, ROUNDABOUT.z, ROUNDABOUT.islandR + 0.35, '#2f8f52');
    radarRect(ctx, -17.2, 0.15, -2.4, 7.35, '#245c3a');
    radarRect(ctx, -17.2, -20.8, 17.2, -9.7, '#4b5560');
    radarRect(ctx, -19.2, -24.6, 19.2, -20.85, '#6c7b8c');
    radarRect(ctx, 5.9, 8.6, 11.1, 12.6, '#9a6b45');
    radarRect(ctx, 14.7, -0.3, 18.4, 4.7, '#b27b3a');
    radarRect(ctx, 20, -36.5, 36, -28.5, '#3f8aa8');
    radarRect(ctx, 16, 15, 30, 23, '#55606e');
    ctx.strokeStyle = 'rgba(230,230,220,.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const p = radarPos(20.75 + i * 3.5, -26);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + 4.8 * p.s); ctx.stroke();
    }
    const a = radarPos(BOUNDS.minX, BOUNDS.minZ), b = radarPos(BOUNDS.maxX, BOUNDS.maxZ);
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    radarDot(ctx, 8.5, 8.4, '#ffb84a', 3.2);
    radarDot(ctx, 3.6, -21.5, '#7fc8ff', 3.2);
    radarDot(ctx, 16.6, 2.2, '#ffe26b', 3.2);
    radarDot(ctx, 28, -28.2, '#ff7a6b', 3.2);
    radarDot(ctx, SUPPLIER.x, SUPPLIER.z, '#8ff0b2', 3);
    radarDot(ctx, SHADY.x, SHADY.z, '#ff9a5c', 3);
    radarStatic = c;
  }
  function updateRadar3D() {
    if (!radarCanvasEl) return;
    if (!radarStatic) buildRadarStatic3D();
    if (!radarStatic) return;
    if (radarCanvasEl.width !== RADAR_W) { radarCanvasEl.width = RADAR_W; radarCanvasEl.height = RADAR_H; }
    const ctx = radarCanvasEl.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, RADAR_W, RADAR_H);
    ctx.drawImage(radarStatic, 0, 0);
    if (S.inSchool || S.inHome) {
      ctx.fillStyle = 'rgba(8,12,18,.78)'; ctx.fillRect(0, 0, RADAR_W, RADAR_H);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe26b'; ctx.font = '800 28px Nunito, "Trebuchet MS", sans-serif';
      ctx.fillText(S.inSchool ? 'SCUOLA' : 'CASA', RADAR_W / 2, RADAR_H / 2 - 12);
      ctx.fillStyle = '#b8c7d7'; ctx.font = '700 15px Nunito, "Trebuchet MS", sans-serif';
      ctx.fillText(S.inSchool ? 'Interno · 5 aule, 2 bagni' : 'Interno · letto, armadio, frigo', RADAR_W / 2, RADAR_H / 2 + 20);
      return;
    }
    if (S.mode === 'open') {
      for (let i = 0; i < S.npcs.length; i++) { const c = S.npcs[i]; if (c.state !== 'flee' && c.state !== 'down') radarDot(ctx, c.x, c.z, '#cfd8e3', 2.4); }
      for (let i = 0; i < S.cops.length; i++) { const c = S.cops[i]; radarDot(ctx, c.x, c.z, c.state === 'chase' ? '#ff5a4a' : '#5aa8ff', 3); }
    } else {
      for (let i = 0; i < S.customers.length; i++) { const c = S.customers[i]; if (c.state === 'active') radarDot(ctx, c.x, c.z, '#cfd8e3', 2.4); }
    }
    if (S.car) {
      const p = radarPos(S.car.x, S.car.z);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI - S.car.yaw);
      ctx.fillStyle = '#ff7a6b'; ctx.strokeStyle = '#1a222c'; ctx.lineWidth = 1.5;
      ctx.fillRect(-3.5, -5, 7, 10); ctx.strokeRect(-3.5, -5, 7, 10);
      ctx.restore();
    }
    if (pino) {
      const pp = radarPos(pino.x, pino.z);
      ctx.save(); ctx.translate(pp.x, pp.y); ctx.rotate(Math.PI - pino.yaw);
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2.5); ctx.lineTo(-5, 5); ctx.closePath();
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#17212b'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------- SCENARIO 3D ---------- */
  function addBox(parent, w, h, d, x, y, z, mat, noShadow) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (!noShadow) { m.castShadow = true; m.receiveShadow = true; }
    parent.add(m);
    return m;
  }
  function addPlane(parent, w, d, x, z, y, mat, rotY) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    if (rotY) m.rotation.z = rotY;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function addCircleCollider(x, z, r) { colliders.push({ type: 'c', x: x, z: z, r: r }); }
  function addRectCollider(x1, z1, x2, z2) { colliders.push({ type: 'r', x1: x1, z1: z1, x2: x2, z2: z2 }); }
  function addHomeRect(x1, z1, x2, z2) { colliders.push({ type: 'r', x1: x1, z1: z1, x2: x2, z2: z2, space: 'home' }); }
  function addSchoolRect(x1, z1, x2, z2) { colliders.push({ type: 'r', x1: x1, z1: z1, x2: x2, z2: z2, space: 'school' }); }

  function texBgWindows(cols, rows, seed) {
    return makeTexture(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const rng = seeded(seed);
      const cw = w / cols, ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const t = rng();
          if (t < 0.32) c.fillStyle = 'rgba(255,205,130,.92)';
          else if (t < 0.55) c.fillStyle = 'rgba(150,190,235,.55)';
          else c.fillStyle = 'rgba(18,24,36,.72)';
          c.fillRect(col * cw + cw * .24, r * ch + ch * .28, cw * .52, ch * .44);
          c.fillStyle = 'rgba(10,14,22,.5)';
          c.fillRect(col * cw + cw * .24, r * ch + ch * .28 + ch * .2, cw * .52, 2);
        }
      }
    }, 1, 1);
  }

  /* ---------- COSTRUZIONE CASA (esterno in città + interno) ---------- */
  function texHomeSign3() {
    return makeTexture(512, 160, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#3a2a1c'); g.addColorStop(1, '#221710');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d8b05a'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#ffe9b8'; c.font = '400 92px Bangers, "Arial Black", Impact, sans-serif';
      c.fillText('CASA TUA', w / 2, h / 2 + 2);
    }, 1, 1);
  }

  function texHomeFloor3() {
    return makeTexture(256, 256, (c, w, h) => {
      c.fillStyle = '#b98a55'; c.fillRect(0, 0, w, h);
      const rng = seeded(717);
      const ph = 32;
      for (let r = 0; r < h / ph; r++) {
        const off = r % 2 ? 40 : 0;
        for (let x = -off; x < w; x += 80) {
          const t = rng();
          c.fillStyle = t < 0.34 ? '#c2925c' : t < 0.67 ? '#b68652' : '#cc9c66';
          c.fillRect(x + 1, r * ph + 1, 78, ph - 2);
          c.fillStyle = 'rgba(255,235,200,.1)';
          c.fillRect(x + 2, r * ph + 2, 76, 2);
        }
      }
    }, 3, 3);
  }

  function buildHouse3D(parent) {
    const g = new T.Group();
    parent.add(g);
    const cx = 8.5, front = 8.6, back = 11.6, cz = (front + back) / 2, depth = back - front, w = 5.2, h = 2.8;
    const wallMat = std(0xd9c6a4, 0.92, 0);
    const stoneMat = std(0x9a9186, 0.92, 0);
    const trimMat = std(0xe6dcc8, 0.85, 0);
    const doorMat = std(0x6b4226, 0.8, 0);
    const doorDark = std(0x4c2d18, 0.82, 0);
    const roofMat = std(0x7c3a2b, 0.86, 0);
    const metalGold = std(0xd8b45a, 0.3, 0.8);
    const glassMat = std(0x1b2c40, 0.2, 0.35, { emissive: 0xffb763, emissiveIntensity: 0.6 });

    // corpo e zoccolo
    addBox(g, w, h, depth, cx, h / 2, cz, wallMat);
    addBox(g, w + 0.1, 0.42, depth + 0.1, cx, 0.21, cz, stoneMat);
    addBox(g, w + 0.14, 0.16, depth + 0.14, cx, h, cz, trimMat);
    // tetto a due falde
    const rz = 10.1, ry = 4.28, ez1 = 8.32, ez2 = 11.88, ey = 2.92;
    const dz = rz - ez1, dy = ry - ey, rlen = Math.hypot(dz, dy), rang = Math.atan2(dy, dz);
    const roofN = addBox(g, w + 0.7, 0.16, rlen, cx, (ry + ey) / 2, (rz + ez1) / 2, roofMat);
    roofN.rotation.x = -rang;
    const roofS = addBox(g, w + 0.7, 0.16, rlen, cx, (ry + ey) / 2, (rz + ez2) / 2, roofMat);
    roofS.rotation.x = rang;
    // timpani laterali
    const gs = new T.Shape();
    gs.moveTo(-depth / 2 - 0.06, 0); gs.lineTo(depth / 2 + 0.06, 0); gs.lineTo(0, ry - h);
    const gGeo = new T.ExtrudeGeometry(gs, { depth: 0.22, bevelEnabled: false });
    for (const gx of [cx - w / 2 - 0.01, cx + w / 2 - 0.21]) {
      const gm = new T.Mesh(gGeo, wallMat);
      gm.rotation.y = Math.PI / 2;
      gm.position.set(gx, h, cz);
      gm.castShadow = true; gm.receiveShadow = true;
      g.add(gm);
    }
    // camino
    addBox(g, 0.5, 1.2, 0.5, 10.2, 4.35, 10.5, stoneMat);
    addBox(g, 0.62, 0.14, 0.62, 10.2, 4.98, 10.5, trimMat);

    // porta d'ingresso
    addBox(g, 1.36, 2.42, 0.14, cx, 1.21, front - 0.02, trimMat);
    addBox(g, 1.04, 2.16, 0.18, cx, 1.08, front - 0.08, doorMat);
    addBox(g, 0.34, 0.62, 0.05, cx - 0.2, 1.55, front - 0.18, doorDark, true);
    addBox(g, 0.34, 0.62, 0.05, cx + 0.2, 1.55, front - 0.18, doorDark, true);
    addBox(g, 0.34, 0.62, 0.05, cx - 0.2, 0.72, front - 0.18, doorDark, true);
    addBox(g, 0.34, 0.62, 0.05, cx + 0.2, 0.72, front - 0.18, doorDark, true);
    addMesh(g, new T.SphereGeometry(0.055, 12, 10), metalGold, cx + 0.38, 1.05, front - 0.19);
    // gradino e zerbino
    addBox(g, 1.7, 0.14, 0.52, cx, 0.07, front - 0.3, trimMat);
    addPlane(g, 1.25, 0.56, cx, front - 0.78, 0.045, std(0x5d3a22, 0.95, 0));
    // insegna sopra la porta
    const sign = new T.Mesh(new T.PlaneGeometry(1.45, 0.45), std(0xffffff, 0.72, 0.05, { map: texHomeSign3() }));
    sign.position.set(cx, 2.62, front - 0.075);
    sign.rotation.y = Math.PI;
    g.add(sign);
    // lanterna accanto alla porta
    addBox(g, 0.16, 0.26, 0.16, cx - 0.98, 2.05, front - 0.1, std(0x2a2a2f, 0.6, 0.3));
    const lamp = addMesh(g, new T.SphereGeometry(0.085, 12, 10), new T.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffc47a, emissiveIntensity: 2.2, roughness: 0.4 }), cx - 0.98, 1.92, front - 0.12);
    lamp.castShadow = false;
    const porch = new T.PointLight(0xffc47a, 0.9, 7, 2);
    porch.position.set(cx - 0.9, 2.0, front - 0.5);
    g.add(porch);
    // finestre illuminate
    for (const wx of [cx - 1.7, cx + 1.7]) {
      addBox(g, 1.04, 1.06, 0.12, wx, 1.68, front - 0.03, trimMat);
      addBox(g, 0.84, 0.86, 0.06, wx, 1.68, front - 0.09, glassMat, true);
      addBox(g, 0.05, 0.86, 0.1, wx, 1.68, front - 0.11, trimMat);
      addBox(g, 0.84, 0.05, 0.1, wx, 1.68, front - 0.11, trimMat);
      addBox(g, 1.2, 0.1, 0.22, wx, 1.08, front - 0.06, trimMat);
    }
    // collisione con il corpo della casa (spazio città)
    addRectCollider(cx - w / 2, front, cx + w / 2, back + 1);
  }

  function buildHomeInterior3D(parent) {
    homeGroup = new T.Group();
    homeGroup.visible = false;
    parent.add(homeGroup);
    const g = homeGroup;
    const X = HOME3.x, Z = HOME3.z;
    const inX1 = HOME3.inX1, inX2 = HOME3.inX2, inZ1 = HOME3.inZ1, inZ2 = HOME3.inZ2;
    const cx = (inX1 + inX2) / 2, cz = (inZ1 + inZ2) / 2, rw = inX2 - inX1, rd = inZ2 - inZ1, wh = 3.0;
    const wallMat = std(0xe4d7bf, 0.92, 0);
    const trimMat = std(0xf2ead8, 0.85, 0);
    const woodMat = std(0x7a4e2b, 0.82, 0);
    const woodDark = std(0x5a3820, 0.85, 0);
    const metal = std(0x9aa0a8, 0.4, 0.7);
    const metalGold = std(0xd8b45a, 0.3, 0.8);
    const doorMat = std(0x6b4226, 0.8, 0);

    // pavimento, soffitto, muri
    addPlane(g, rw + 0.4, rd + 0.4, cx, cz, 0.012, std(0xffffff, 0.86, 0, { map: texHomeFloor3() }));
    addBox(g, rw + 0.7, 0.16, rd + 0.7, cx, wh + 0.02, cz, std(0xf0e7d6, 0.92, 0));
    addBox(g, rw + 0.6, wh, 0.3, cx, wh / 2, inZ1 - 0.15, wallMat);
    addBox(g, rw + 0.6, wh, 0.3, cx, wh / 2, inZ2 + 0.15, wallMat);
    addBox(g, 0.3, wh, rd + 0.6, inX1 - 0.15, wh / 2, cz, wallMat);
    addBox(g, 0.3, wh, rd + 0.6, inX2 + 0.15, wh / 2, cz, wallMat);
    // battiscopa
    addBox(g, rw, 0.14, 0.06, cx, 0.07, inZ1 + 0.03, trimMat, true);
    addBox(g, rw, 0.14, 0.06, cx, 0.07, inZ2 - 0.03, trimMat, true);
    addBox(g, 0.06, 0.14, rd, inX1 + 0.03, 0.07, cz, trimMat, true);
    addBox(g, 0.06, 0.14, rd, inX2 - 0.03, 0.07, cz, trimMat, true);
    // tappeto
    addPlane(g, 2.9, 2.1, X + 0.1, 0.5, 0.022, std(0x7b3b3f, 0.95, 0));
    addPlane(g, 2.4, 1.6, X + 0.1, 0.5, 0.026, std(0x9a5150, 0.95, 0));

    // luce sul soffitto
    addBox(g, 0.62, 0.08, 0.62, X, wh - 0.05, -0.5, metal, true);
    const bulb = addMesh(g, new T.SphereGeometry(0.14, 14, 12), new T.MeshStandardMaterial({ color: 0xfff2d4, emissive: 0xffd9a0, emissiveIntensity: 2.4, roughness: 0.4 }), X, wh - 0.16, -0.5);
    bulb.castShadow = false;
    const ceilLight = new T.PointLight(0xffd9a0, 1.0, 12, 2);
    ceilLight.position.set(X, wh - 0.4, -0.5);
    g.add(ceilLight);
    const bedLight = new T.PointLight(0xffc47a, 0.5, 7, 2);
    bedLight.position.set(97.6, 2.2, -2.8);
    g.add(bedLight);

    // porta d'uscita (muro sud)
    addBox(g, 1.34, 2.4, 0.12, X, 1.2, inZ2 - 0.06, trimMat);
    addBox(g, 1.04, 2.16, 0.1, X, 1.08, inZ2 - 0.11, doorMat);
    addMesh(g, new T.SphereGeometry(0.055, 12, 10), metalGold, X + 0.38, 1.05, inZ2 - 0.18);

    // finestra (muro nord)
    addBox(g, 1.76, 1.34, 0.12, X + 0.2, 1.85, inZ1 + 0.06, trimMat);
    addBox(g, 1.5, 1.08, 0.06, X + 0.2, 1.85, inZ1 + 0.11, std(0x22364e, 0.2, 0.3, { emissive: 0xffb763, emissiveIntensity: 0.85 }), true);
    addBox(g, 0.06, 1.08, 0.1, X + 0.2, 1.85, inZ1 + 0.13, trimMat);
    addBox(g, 1.5, 0.06, 0.1, X + 0.2, 1.85, inZ1 + 0.13, trimMat);
    addBox(g, 2.0, 0.1, 0.24, X + 0.2, 1.12, inZ1 + 0.12, trimMat);

    // LETTO (muro ovest, angolo nord)
    addBox(g, 1.35, 0.34, 2.2, 96.55, 0.17, -2.7, woodMat);
    addBox(g, 1.45, 0.95, 0.12, 96.55, 0.56, -3.86, woodMat);
    addBox(g, 1.27, 0.22, 2.0, 96.55, 0.45, -2.7, std(0xe8e2d4, 0.9, 0));
    addBox(g, 0.86, 0.14, 0.42, 96.55, 0.61, -3.45, std(0xf7f3ea, 0.9, 0));
    addBox(g, 1.3, 0.1, 1.3, 96.55, 0.6, -2.25, std(0x3f6f8a, 0.9, 0));
    addHomeRect(95.8, -3.95, 97.3, -1.58);

    // ARMADIO (muro est, angolo nord)
    addBox(g, 0.62, 2.25, 1.6, 103.88, 1.125, -2.8, woodDark);
    addBox(g, 0.7, 0.14, 1.7, 103.88, 2.31, -2.8, woodMat);
    for (const dzc of [-3.19, -2.41]) {
      addBox(g, 0.05, 2.04, 0.72, 103.55, 1.1, dzc, woodMat);
      addMesh(g, new T.CylinderGeometry(0.018, 0.018, 0.26, 10), metalGold, 103.5, 1.2, dzc + (dzc < -2.8 ? 0.28 : -0.28));
    }
    addHomeRect(103.48, -3.68, 104.2, -1.92);

    // FRIGO (muro est, lato sud)
    addBox(g, 0.68, 1.86, 0.8, 103.86, 0.93, 1.9, std(0xdfe6ea, 0.5, 0.15));
    addBox(g, 0.03, 0.04, 0.74, 103.51, 1.3, 1.9, std(0x8a949c, 0.5, 0.3), true);
    addBox(g, 0.04, 0.36, 0.05, 103.5, 1.5, 1.62, metal, true);
    addBox(g, 0.04, 0.5, 0.05, 103.5, 0.96, 1.62, metal, true);
    addHomeRect(103.46, 1.46, 104.2, 2.34);

    // SCRIVANIA (muro nord, centro)
    addBox(g, 1.7, 0.07, 0.64, 100.2, 0.78, -3.88, woodMat);
    for (const lx of [99.44, 100.96]) addBox(g, 0.08, 0.74, 0.56, lx, 0.37, -3.88, woodDark);
    addMesh(g, new T.CylinderGeometry(0.09, 0.11, 0.04, 12), woodDark, 99.72, 0.84, -3.84);
    addMesh(g, new T.CylinderGeometry(0.018, 0.018, 0.34, 8), metal, 99.72, 1.02, -3.84);
    addMesh(g, new T.ConeGeometry(0.14, 0.18, 14, 1, true), new T.MeshStandardMaterial({ color: 0xffe6b8, emissive: 0xffc47a, emissiveIntensity: 0.9, roughness: 0.6, side: T.DoubleSide }), 99.72, 1.26, -3.84, { rot: [0, 0, 0.3] });
    addHomeRect(99.3, -4.25, 101.1, -3.52);

    // TAVOLO E SEDIA (lato ovest, sud)
    addBox(g, 1.0, 0.07, 0.66, 97.25, 0.74, 2.15, woodMat);
    for (const lx of [96.82, 97.68]) for (const lz of [1.88, 2.42]) addBox(g, 0.07, 0.72, 0.07, lx, 0.36, lz, woodDark);
    addBox(g, 0.44, 0.06, 0.44, 97.25, 0.46, 2.86, woodMat);
    addBox(g, 0.44, 0.5, 0.06, 97.25, 0.73, 3.06, woodMat);
    addHomeRect(96.72, 1.8, 97.78, 2.5);
    addHomeRect(97.0, 2.62, 97.5, 3.1);
  }

  /* ---------- COSTRUZIONE SCUOLA (INTERNO) ---------- */
  function texSchoolFloor3() {
    return makeTexture(256, 256, (c, w, h) => {
      c.fillStyle = '#d9d2c4'; c.fillRect(0, 0, w, h);
      const rng = seeded(919);
      for (let i = 0; i < 1500; i++) {
        const g = 150 + Math.floor(rng() * 80);
        c.fillStyle = `rgba(${g},${g - 6},${g - 16},${0.25 + rng() * 0.35})`;
        const r = 0.6 + rng() * 2.2;
        c.beginPath(); c.arc(rng() * w, rng() * h, r, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = 'rgba(108,100,88,.42)'; c.lineWidth = 2;
      for (let i = 0; i <= 2; i++) {
        c.beginPath(); c.moveTo(i * w / 2, 0); c.lineTo(i * w / 2, h); c.stroke();
        c.beginPath(); c.moveTo(0, i * h / 2); c.lineTo(w, i * h / 2); c.stroke();
      }
    }, 8, 7);
  }

  function texSchoolTile3() {
    return makeTexture(256, 256, (c, w, h) => {
      c.fillStyle = '#e8eef1'; c.fillRect(0, 0, w, h);
      const n = 4, s = w / n;
      const rng = seeded(414);
      for (let r = 0; r < n; r++) {
        for (let col = 0; col < n; col++) {
          const t = rng();
          c.fillStyle = t < 0.5 ? '#f2f6f8' : '#e4ecef';
          c.fillRect(col * s + 2, r * s + 2, s - 4, s - 4);
        }
      }
      c.strokeStyle = 'rgba(150,175,188,.55)'; c.lineWidth = 3;
      for (let i = 0; i <= n; i++) {
        c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke();
        c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke();
      }
    }, 3, 5);
  }

  function texBlackboard3(lines) {
    return makeTexture(512, 224, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#223f33'); g.addColorStop(1, '#182c24');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#f2f4ec'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 46px "Comic Sans MS", "Segoe UI", Arial, sans-serif';
      c.fillText(lines[0] || '', w / 2, h * 0.38);
      c.font = '400 34px "Comic Sans MS", "Segoe UI", Arial, sans-serif';
      c.globalAlpha = 0.85;
      c.fillText(lines[1] || '', w / 2, h * 0.68);
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.22)';
      for (let i = 0; i < 6; i++) c.fillRect(60 + i * 70, h - 34, 34, 2);
    }, 1, 1);
  }

  function texRoomSign3(text) {
    return makeTexture(512, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#203a54'); g.addColorStop(1, '#142534');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffd977'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#ffe26b'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '400 74px Bangers, "Arial Black", Impact, sans-serif';
      c.fillText(text.toUpperCase(), w / 2, h / 2 + 3);
    }, 1, 1);
  }

  function buildSchoolInterior3D(parent) {
    schoolGroup = new T.Group();
    schoolGroup.visible = false;
    parent.add(schoolGroup);
    const g = schoolGroup;
    const X0 = SCH3.inX1, X1 = SCH3.inX2, Z0 = SCH3.inZ1, Z1 = SCH3.inZ2, WH = SCH3.wallH;
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    const wallMat = std(0xeee6d4, 0.92, 0);
    const trimMat = std(0xf6f1e4, 0.85, 0);
    const woodMat = std(0x8a5a32, 0.82, 0);
    const woodDark = std(0x5f3e22, 0.85, 0);
    const metal = std(0x9aa0a8, 0.4, 0.7);
    const doorMat = std(0x2f6b4f, 0.78, 0);
    const boardMat = std(0x1f3a2e, 0.9, 0);
    const whiteMat = std(0xf4f2ec, 0.7, 0);

    // pavimento del corridoio (terrazzo) e piano scuro sotto l'edificio
    addPlane(g, 90, 90, cx, cz, -0.04, std(0x23262d, 0.95, 0));
    addPlane(g, X1 - X0 + 0.6, Z1 - Z0 + 0.6, cx, cz, 0.012, std(0xffffff, 0.88, 0, { map: texSchoolFloor3() }));

    // muri perimetrali
    addBox(g, X1 - X0 + 0.6, WH, 0.3, cx, WH / 2, Z0 - 0.15, wallMat);
    addBox(g, X1 - X0 + 0.6, WH, 0.3, cx, WH / 2, Z1 + 0.15, wallMat);
    addBox(g, 0.3, WH, Z1 - Z0 + 0.6, X0 - 0.15, WH / 2, cz, wallMat);
    addBox(g, 0.3, WH, Z1 - Z0 + 0.6, X1 + 0.15, WH / 2, cz, wallMat);
    // battiscopa perimetrale
    addBox(g, X1 - X0, 0.14, 0.05, cx, 0.07, Z0 + 0.025, trimMat, true);
    addBox(g, X1 - X0, 0.14, 0.05, cx, 0.07, Z1 - 0.025, trimMat, true);
    addBox(g, 0.05, 0.14, Z1 - Z0, X0 + 0.025, 0.07, cz, trimMat, true);
    addBox(g, 0.05, 0.14, Z1 - Z0, X1 - 0.025, 0.07, cz, trimMat, true);

    // muri con porte
    const doorW = 1.5, doorH = SCH3.doorH;
    function wallAlongX(z, x1, x2, doors) {
      let cur = x1;
      for (let i = 0; i < doors.length; i++) {
        const a = doors[i] - doorW / 2, b = doors[i] + doorW / 2;
        if (a - cur > 0.02) {
          addBox(g, a - cur, WH, 0.3, (cur + a) / 2, WH / 2, z, wallMat);
          addSchoolRect(cur, z - 0.15, a, z + 0.15);
        }
        addBox(g, doorW, WH - doorH, 0.3, doors[i], doorH + (WH - doorH) / 2, z, wallMat);
        for (const s of [-1, 1]) addBox(g, 0.1, doorH, 0.36, doors[i] + s * (doorW / 2 - 0.03), doorH / 2, z, trimMat, true);
        cur = b;
      }
      if (x2 - cur > 0.02) {
        addBox(g, x2 - cur, WH, 0.3, (cur + x2) / 2, WH / 2, z, wallMat);
        addSchoolRect(cur, z - 0.15, x2, z + 0.15);
      }
    }
    function wallAlongZ(x, z1, z2) {
      addBox(g, 0.3, WH, z2 - z1, x, WH / 2, (z1 + z2) / 2, wallMat);
      addSchoolRect(x - 0.15, z1, x + 0.15, z2);
    }
    const northDoors = [], southDoors = [];
    for (let i = 0; i < SCH3_ROOMS.length; i++) {
      const r = SCH3_ROOMS[i];
      r.cx = (r.x1 + r.x2) / 2;
      if (r.z2 <= 0) northDoors.push(r.cx); else southDoors.push(r.cx);
    }
    wallAlongX(-1.55, X0, X1, northDoors);
    wallAlongX(1.55, X0, X1, southDoors);
    wallAlongZ(202.05, Z0, -1.7);
    wallAlongZ(209.85, Z0, -1.7);
    wallAlongZ(201.75, 1.7, Z1);
    wallAlongZ(208.75, 1.7, Z1);
    wallAlongZ(212.65, 1.7, Z1);

    // soffitto (visibile solo in prima persona) con pannelli luminosi
    schoolCeil = new T.Group();
    g.add(schoolCeil);
    addBox(schoolCeil, X1 - X0 + 0.8, 0.14, Z1 - Z0 + 0.8, cx, WH + 0.07, cz, std(0xf3eee2, 0.92, 0), true);
    const panelMat = new T.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe6b0, emissiveIntensity: 1.5, roughness: 0.5 });
    for (let i = 0; i < SCH3_ROOMS.length; i++) {
      const r = SCH3_ROOMS[i];
      addBox(schoolCeil, 1.3, 0.05, 0.34, r.cx, WH - 0.04, (r.z1 + r.z2) / 2, panelMat, true);
    }
    addBox(schoolCeil, 5.5, 0.05, 0.3, cx, WH - 0.04, 0, panelMat, true);
    const l1 = new T.PointLight(0xffe2b8, 0.85, 16, 2); l1.position.set(cx, WH - 0.35, 0); g.add(l1);
    const l2 = new T.PointLight(0xffe2b8, 0.6, 13, 2); l2.position.set(202, WH - 0.35, -5.2); g.add(l2);
    const l3 = new T.PointLight(0xffe2b8, 0.6, 13, 2); l3.position.set(210, WH - 0.35, 5.2); g.add(l3);

    // porta d'ingresso sul muro est
    addBox(g, 0.14, 2.44, 1.78, X1 - 0.06, 1.22, 0, trimMat);
    addBox(g, 0.1, 2.18, 0.72, X1 - 0.11, 1.09, -0.38, doorMat);
    addBox(g, 0.1, 2.18, 0.72, X1 - 0.11, 1.09, 0.38, doorMat);
    addBox(g, 0.12, 0.9, 0.46, X1 - 0.14, 1.6, -0.38, std(0x1a2a3c, 0.2, 0.35, { emissive: 0xffc47a, emissiveIntensity: 0.45 }), true);
    addBox(g, 0.12, 0.9, 0.46, X1 - 0.14, 1.6, 0.38, std(0x1a2a3c, 0.2, 0.35, { emissive: 0xffc47a, emissiveIntensity: 0.45 }), true);
    for (const hz of [-0.06, 0.06]) addBox(g, 0.06, 0.34, 0.05, X1 - 0.17, 1.12, hz, std(0xd8b45a, 0.3, 0.8), true);

    // cartelli con il nome delle stanze sopra le porte del corridoio
    for (let i = 0; i < SCH3_ROOMS.length; i++) {
      const r = SCH3_ROOMS[i];
      const north = r.z2 <= 0;
      const sign = new T.Mesh(new T.PlaneGeometry(1.45, 0.36), std(0xffffff, 0.7, 0.05, { map: texRoomSign3(r.name) }));
      sign.position.set(r.cx, 2.74, north ? -1.392 : 1.392);
      if (!north) sign.rotation.y = Math.PI;
      g.add(sign);
    }

    // armadietti nel corridoio
    function addLocker(x, z, faceSouth) {
      const fz = z + (faceSouth ? 0.155 : -0.155);
      addBox(g, 0.86, 1.8, 0.3, x, 0.95, z, std(0x4c6f8a, 0.8, 0.1));
      addBox(g, 0.03, 1.7, 0.02, x, 0.95, fz, std(0x2c4254, 0.8, 0), true);
      addBox(g, 0.06, 0.16, 0.03, x + 0.28, 0.95, fz + (faceSouth ? 0.01 : -0.01), metal, true);
      addBox(g, 0.7, 0.04, 0.02, x, 1.58, fz, std(0x2c4254, 0.8, 0), true);
      addBox(g, 0.7, 0.04, 0.02, x, 1.48, fz, std(0x2c4254, 0.8, 0), true);
      addSchoolRect(x - 0.45, z - 0.16, x + 0.45, z + 0.16);
    }
    for (const lx of [199.5, 200.4, 201.3, 207.2, 208.1, 209.0]) addLocker(lx, -1.24, true);
    for (const lx of [200.5, 201.4, 202.3, 203.2, 212.2, 213.1]) addLocker(lx, 1.24, false);

    const SKINS = ['#e6b38c', '#d49d72', '#ba7e54', '#93603f', '#edc39f'];
    const SHIRTS = ['#d94f4f', '#e5962f', '#6f58d8', '#348ad2', '#21a37c', '#d85790', '#d4b638', '#e87536'];
    const PANTS = ['#27324a', '#2c2f3a', '#3b3346', '#263b3a'];
    const HAIRS = ['#2a1d18', '#3f2a1f', '#5f3d25', '#1b1b21', '#a56e2f', '#7d4f34'];
    const BOOKS = ['#c0503f', '#3f6aa0', '#3f8f5a', '#a37a2b'];
    const CAPS = ['#2f6fbf', '#c9532f', '#2a9670'];
    const TEACHERS = [
      { skin: '#e6b38c', shirt: '#7a4f8f', shirtDark: '#55356a', pants: '#2a2f3c', hair: '#4a3526', style: 'bun', glasses: true, scale: 0.97 },
      { skin: '#d49d72', shirt: '#3f6f9a', shirtDark: '#2b4f72', pants: '#333846', hair: '#2a1d18', style: 'short', glasses: true, scale: 0.98 },
      { skin: '#edc39f', shirt: '#8a6a3f', shirtDark: '#634a2a', pants: '#2c3140', hair: '#6b5136', style: 'short', scale: 0.97 },
      { skin: '#ba7e54', shirt: '#3f8f7a', shirtDark: '#2b6656', pants: '#2a2f3c', hair: '#1b1b21', style: 'bun', glasses: true, scale: 0.96 },
      { skin: '#e6b38c', shirt: '#a0513f', shirtDark: '#743526', pants: '#333846', hair: '#8a5a32', style: 'long', glasses: true, scale: 0.97 }
    ];

    // alunno seduto (pochi pezzi, per non pesare sulla scena)
    function addPupil(px, pz, yaw, look) {
      const root = new T.Group();
      root.position.set(px, 0.05, pz);
      root.rotation.y = yaw;
      root.scale.setScalar(look.scale);
      g.add(root);
      const mSkin = std(look.skin, 0.6, 0);
      const mShirt = std(look.shirt, 0.86, 0);
      const mPants = std(look.pants, 0.9, 0);
      const mHair = std(look.hair, 0.68, 0);
      const mShoe = std('#e9e5dc', 0.65, 0);
      const mEye = std(0x1b1512, 0.35, 0);
      addMesh(root, new T.SphereGeometry(1, 12, 10), mPants, 0, 0.56, 0.02, { scale: [0.21, 0.13, 0.16] });
      addMesh(root, new T.CapsuleGeometry(0.19, 0.3, 5, 12), mShirt, 0, 0.86, 0.02, { scale: [1.2, 1, 0.72] });
      addMesh(root, new T.SphereGeometry(0.19, 16, 12), mSkin, 0, 1.28, 0.04, { scale: [0.97, 1.05, 0.96] });
      addMesh(root, new T.SphereGeometry(1, 14, 10), mHair, 0, 1.33, 0.02, { scale: [0.2, 0.15, 0.2] });
      if (look.style === 'long') addMesh(root, new T.CapsuleGeometry(0.12, 0.24, 5, 10), mHair, 0, 1.2, -0.1, { scale: [1, 1, 0.55] });
      if (look.style === 'cap') {
        addMesh(root, new T.SphereGeometry(1, 14, 10), std(look.cap, 0.8, 0), 0, 1.4, 0.04, { scale: [0.205, 0.11, 0.205] });
        addMesh(root, new T.BoxGeometry(0.26, 0.03, 0.16), std(look.cap, 0.8, 0), 0, 1.39, 0.23);
      }
      for (const s of [-1, 1]) {
        addMesh(root, new T.SphereGeometry(0.021, 8, 6), mEye, s * 0.072, 1.3, 0.215);
        addMesh(root, new T.CapsuleGeometry(0.05, 0.36, 4, 8), mShirt, s * 0.26, 0.92, 0.2, { rot: [-1.05, 0, s * -0.14] });
        addMesh(root, new T.SphereGeometry(0.052, 8, 6), mSkin, s * 0.2, 0.79, 0.43);
        addMesh(root, new T.CapsuleGeometry(0.078, 0.26, 4, 8), mPants, s * 0.1, 0.56, 0.2, { rot: [Math.PI / 2, 0, 0] });
        addMesh(root, new T.CapsuleGeometry(0.064, 0.34, 4, 8), mPants, s * 0.1, 0.3, 0.42);
        addMesh(root, new T.BoxGeometry(0.16, 0.08, 0.25), mShoe, s * 0.1, 0.08, 0.45);
      }
    }

    // banco, sedia e materiale scolastico
    function addDesk(px, pz, frontDir, look) {
      const dz = pz + frontDir * 0.5;
      addBox(g, 1.06, 0.06, 0.52, px, 0.75, dz, woodMat);
      for (const sx of [-0.46, 0.46]) for (const sz of [-0.22, 0.22]) addBox(g, 0.05, 0.72, 0.05, px + sx, 0.36, dz + sz, metal, true);
      addBox(g, 0.98, 0.16, 0.04, px, 0.62, dz - frontDir * 0.22, woodDark, true);
      addBox(g, 0.42, 0.05, 0.4, px, 0.45, pz, woodMat);
      addBox(g, 0.42, 0.46, 0.05, px, 0.72, pz - frontDir * 0.2, woodMat);
      for (const sx of [-0.17, 0.17]) for (const sz of [-0.16, 0.16]) addBox(g, 0.04, 0.44, 0.04, px + sx, 0.22, pz + sz, metal, true);
      addBox(g, 0.26, 0.035, 0.19, px - 0.22, 0.8, dz, std(look.book, 0.85, 0), true);
      addBox(g, 0.22, 0.02, 0.16, px + 0.2, 0.79, dz + 0.02, whiteMat, true);
      addSchoolRect(px - 0.58, Math.min(pz, dz) - 0.3, px + 0.58, Math.max(pz, dz) + 0.3);
    }

    function buildClassroom(r, idx) {
      const cxr = r.cx, czr = (r.z1 + r.z2) / 2;
      const north = r.front === 'n';
      const out = north ? -1 : 1; // verso il muro di fondo
      const frontZ = north ? r.z1 : r.z2;
      const faceYaw = north ? Math.PI : 0;
      const teachYaw = north ? 0 : Math.PI;
      // pavimento in legno
      addPlane(g, r.x2 - r.x1 - 0.04, r.z2 - r.z1 - 0.04, cxr, czr, 0.022, std(0xffffff, 0.86, 0, { map: texHomeFloor3() }));
      // lavagna sul muro di fondo
      const bz = frontZ - out * 0.06;
      addBox(g, 2.86, 1.34, 0.06, cxr, 1.8, bz - out * 0.01, woodDark);
      addBox(g, 2.66, 1.14, 0.08, cxr, 1.8, bz, boardMat);
      const boardFace = new T.Mesh(new T.PlaneGeometry(2.6, 1.08), std(0xffffff, 0.55, 0.02, { map: texBlackboard3(r.board) }));
      boardFace.position.set(cxr, 1.8, bz + (north ? 0.05 : -0.05));
      if (!north) boardFace.rotation.y = Math.PI;
      g.add(boardFace);
      addBox(g, 1.2, 0.06, 0.14, cxr, 1.18, bz + (north ? 0.06 : -0.06), woodDark, true);
      // cattedra
      const tx = cxr + 2.45, tz = frontZ - out * 0.95;
      addBox(g, 1.3, 0.07, 0.62, tx, 0.77, tz, woodMat);
      addBox(g, 1.18, 0.6, 0.5, tx, 0.42, tz, woodDark);
      addBox(g, 0.34, 0.05, 0.24, tx - 0.3, 0.82, tz, std(0x8a3a3a, 0.85, 0), true);
      addSchoolRect(tx - 0.7, tz - 0.36, tx + 0.7, tz + 0.36);
      // professore
      const tl = TEACHERS[idx % TEACHERS.length];
      const tch = createPerson(tl);
      const tpx = cxr - 0.9, tpz = frontZ - out * 0.85;
      tch.root.position.set(tpx, tch.baseY, tpz);
      tch.root.rotation.y = teachYaw;
      g.add(tch.root);
      addSchoolRect(tpx - 0.32, tpz - 0.32, tpx + 0.32, tpz + 0.32);
      const tagEl = document.createElement('div');
      tagEl.className = 'tag3d dealer is-hidden';
      tagEl.innerHTML = '<span class="tag-badge">📖</span><span class="tag-dealer-text"><span class="tag-name">' + r.teacher + '</span><small>' + r.subject + ' · lezione in corso</small></span>';
      tagsEl.appendChild(tagEl);
      schoolTeachers.push({ person: tch, x: tpx, z: tpz, tagEl: tagEl });
      // banchi e alunni (2 file da 2)
      const rows = [czr + out * 1.15, czr - out * 1.15];
      const cols = [cxr - 1.55, cxr + 1.55];
      let k = idx * 4;
      for (let ri = 0; ri < rows.length; ri++) {
        for (let ci = 0; ci < cols.length; ci++) {
          const look = {
            skin: SKINS[(k + ri * 2 + ci) % SKINS.length],
            shirt: SHIRTS[(k + ri * 3 + ci * 2) % SHIRTS.length],
            pants: PANTS[(k + ri + ci) % PANTS.length],
            hair: HAIRS[(k + ri * 2 + ci * 3) % HAIRS.length],
            style: ['short', 'long', 'short', 'cap'][(k + ri + ci * 2) % 4],
            cap: CAPS[(k + ci) % CAPS.length],
            book: BOOKS[(k + ri + ci) % BOOKS.length],
            scale: 0.94 + ((k + ri + ci) % 3) * 0.02
          };
          const px = cols[ci], pz = rows[ri];
          addDesk(px, pz, out, look);
          addPupil(px, pz, faceYaw, look);
          k++;
        }
      }
    }

    function buildBathroom(r) {
      const cxr = r.cx, czr = (r.z1 + r.z2) / 2;
      const w = r.x2 - r.x1, d = r.z2 - r.z1;
      addPlane(g, w - 0.04, d - 0.04, cxr, czr, 0.022, std(0xffffff, 0.62, 0, { map: texSchoolTile3() }));
      const tileMat = std(0xdfe9ee, 0.7, 0.05);
      const porc = std(0xf7f6f2, 0.35, 0.05);
      const stallMat = std(0xb9c7cf, 0.6, 0.1);
      // rivestimento sul muro di fondo
      addBox(g, w - 0.1, 1.4, 0.06, cxr, 0.7, r.z2 - 0.04, tileMat, true);
      // lavandini, rubinetti e specchio
      const sinkZ = r.z2 - 0.32;
      addBox(g, 2.8, 0.12, 0.52, cxr, 0.82, sinkZ, porc);
      addBox(g, 2.6, 0.66, 0.44, cxr, 0.42, sinkZ, std(0x7d98a8, 0.75, 0.05));
      for (const sx of [-0.68, 0.68]) {
        addMesh(g, new T.CylinderGeometry(0.22, 0.16, 0.14, 16), porc, cxr + sx, 0.94, sinkZ - 0.04);
        addBox(g, 0.035, 0.2, 0.035, cxr + sx, 1.02, sinkZ + 0.17, metal, true);
        addBox(g, 0.035, 0.035, 0.16, cxr + sx, 1.1, sinkZ + 0.1, metal, true);
      }
      addSchoolRect(cxr - 1.42, r.z2 - 0.6, cxr + 1.42, r.z2);
      addBox(g, 2.64, 1.14, 0.05, cxr, 1.78, r.z2 - 0.05, trimMat, true);
      addBox(g, 2.5, 1.0, 0.06, cxr, 1.78, r.z2 - 0.09, std(0xbfe0ee, 0.08, 0.7, { emissive: 0x9fc6d8, emissiveIntensity: 0.25 }), true);
      addBox(g, 0.16, 0.24, 0.1, cxr - 1.5, 1.35, r.z2 - 0.1, std(0xd94f4f, 0.7, 0), true);
      // due cabine wc sul lato sinistro
      const stalls = [r.z1 + 1.5, r.z1 + 3.6];
      for (let i = 0; i < stalls.length; i++) {
        const sz0 = stalls[i], sz1 = sz0 + 1.5;
        const stx1 = r.x1, stx2 = r.x1 + 1.35;
        addBox(g, stx2 - stx1, 2.0, 0.07, (stx1 + stx2) / 2, 1.0, sz0, stallMat);
        addBox(g, stx2 - stx1, 2.0, 0.07, (stx1 + stx2) / 2, 1.0, sz1, stallMat);
        addBox(g, 0.06, 1.95, 1.42, stx2, 0.99, (sz0 + sz1) / 2, std(0x86a7b8, 0.6, 0.1));
        addBox(g, 0.05, 0.16, 0.05, stx2 - 0.06, 1.0, (sz0 + sz1) / 2 + 0.5, metal, true);
        const tz = (sz0 + sz1) / 2;
        addMesh(g, new T.CylinderGeometry(0.24, 0.2, 0.4, 14), porc, stx1 + 0.62, 0.24, tz);
        addBox(g, 0.44, 0.06, 0.46, stx1 + 0.62, 0.46, tz, porc, true);
        addBox(g, 0.18, 0.52, 0.44, stx1 + 0.18, 0.62, tz, porc);
        addSchoolRect(stx1, sz0 - 0.02, stx2 + 0.05, sz1 + 0.02);
      }
    }

    let ci = 0;
    for (let i = 0; i < SCH3_ROOMS.length; i++) {
      const r = SCH3_ROOMS[i];
      if (r.type === 'class') buildClassroom(r, ci++);
      else buildBathroom(r);
    }

    // ragazzi nei bagni: comprano le canne in Open World
    const BUYER_NAMES = ['Sofia', 'Luca', 'Chiara', 'Mattia'];
    for (let i = 0; i < SCH3_BUYERS.length; i++) {
      const b = SCH3_BUYERS[i];
      const hoodie = HOODIES3[i % HOODIES3.length];
      const person = createPerson({
        skin: SKINS3[i % SKINS3.length], shirt: hoodie.main, shirtDark: hoodie.dark, sleeve: 'long',
        pants: ['#27324a', '#2c2f3a', '#3b3346', '#263b3a'][i % 4],
        shoes: ['#e9e5dc', '#d8d4cc', '#2a2d33', '#c8c2b8'][i % 4], sole: '#cfc9bd',
        hair: HAIRS3[i % HAIRS3.length], style: ['short', 'long', 'cap', 'bun'][i % 4],
        capColor: CAPS3[i % CAPS3.length], hood: false, backpack: true,
        backpackColor: ['#2f3a48', '#3c2f44', '#243b36', '#4a3a2c'][i % 4], scale: 0.92
      });
      person.root.position.set(b.x, person.baseY, b.z);
      person.root.rotation.y = b.yaw;
      g.add(person.root);
      const tagEl = document.createElement('div');
      tagEl.className = 'tag3d customer is-hidden';
      tagsEl.appendChild(tagEl);
      const room = SCH3_ROOMS.filter((r) => r.id === b.bath)[0];
      schoolBuyers.push({
        id: 900 + i, name: BUYER_NAMES[i % BUYER_NAMES.length], school: true, bath: b.bath,
        x: b.x, z: b.z, homeX: b.x, homeZ: b.z, homeYaw: b.yaw, yaw: b.yaw,
        offer: 0, special: null, person: person, root: person.root, tagEl: tagEl,
        state: 'idle', tagY: 2.04, respawnT: 0, speed: 1.9,
        leaveX: room ? (room.x1 + room.x2) / 2 : b.x, leaveZ: 0.7
      });
      rollBuyerOffer(schoolBuyers[schoolBuyers.length - 1]);
    }
  }

  function buildWorld() {
    renderer = new T.WebGLRenderer({ canvas: sceneCanvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    scene = new T.Scene();
    scene.fog = new T.FogExp2(0x3b3449, 0.0105);
    worldFog = scene.fog;
    camera = new T.PerspectiveCamera(52, 16 / 9, 0.08, 260);

    /* --- cielo al tramonto --- */
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        topColor: { value: new T.Color('#15233f') },
        midColor: { value: new T.Color('#4d3a63') },
        horizonColor: { value: new T.Color('#f39a5e') },
        lowColor: { value: new T.Color('#3a2c3c') }
      },
      vertexShader: 'varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; uniform vec3 lowColor; varying vec3 vW; void main(){ float h = normalize(vW).y; vec3 col; if (h < 0.0) { col = mix(horizonColor, lowColor, smoothstep(0.0, -0.25, h)); } else { float t1 = smoothstep(0.0, 0.16, h); float t2 = smoothstep(0.12, 0.62, h); col = mix(mix(horizonColor, midColor, t1), topColor, t2); } gl_FragColor = vec4(col, 1.0); }'
    });
    const sky = new T.Mesh(new T.SphereGeometry(170, 32, 18), skyMat);
    sky.frustumCulled = false;
    scene.add(sky);

    /* --- luci --- */
    scene.add(new T.HemisphereLight(0x9fb7ff, 0x4b3a33, 0.78));
    const sun = new T.DirectionalLight(0xffc48a, 1.5);
    sun.position.set(-16, 17, 10);
    sun.target.position.set(0, 0, -8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -30; sun.shadow.camera.right = 30; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 70;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.035;
    scene.add(sun); scene.add(sun.target);
    const fill = new T.DirectionalLight(0x8fb4ff, 0.34);
    fill.position.set(14, 9, -14);
    scene.add(fill);

    /* --- materiali di base --- */
    const asphaltMat = std(0xffffff, 0.9, 0, { map: texAsphalt() });
    const sidewalkMat = std(0xffffff, 0.9, 0, { map: texConcrete(12, 3.4, '#96918a') });
    const forecourtMat = std(0xffffff, 0.9, 0, { map: texConcrete(14, 1, '#8f8a84') });
    const courtMat = std(0xffffff, 0.9, 0, { map: texConcrete(11, 3.6, '#a29c93') });
    const grassMat = std(0xffffff, 0.95, 0, { map: texGrass() });
    const curbMat = std(0xa9a399, 0.88, 0);
    const markMat = std(0xd8d2c2, 0.9, 0);

    /* --- terreno --- */
    addPlane(scene, 200, 200, 0, -20, 0, std(0x24272d, 0.95, 0));
    // strada principale est-ovest (si allunga fino alla rotatoria)
    addPlane(scene, 70, 7.0, 0, -3.8, 0.012, asphaltMat);
    // marciapiede sud (esteso a ovest)
    addPlane(scene, 52, 12.8, 0, 6.0, 0.03, sidewalkMat);
    addPlane(scene, 9, 12.8, -29.5, 6.0, 0.03, sidewalkMat);
    // marciapiede nord / davanti scuola (esteso a ovest)
    addPlane(scene, 52, 2.4, 0, -8.45, 0.032, forecourtMat);
    addPlane(scene, 9, 2.4, -29.5, -8.45, 0.032, forecourtMat);
    // collegamento tra strada, viale e parcheggio
    addPlane(scene, 17, 4.9, 28.5, -9.8, 0.012, sidewalkMat);
    // cortile
    addPlane(scene, 34.6, 11.1, 0, -16.25, 0.034, courtMat);
    // cordoli
    addBox(scene, 52, 0.11, 0.2, 0, 0.055, -0.28, curbMat);
    addBox(scene, 52, 0.11, 0.2, 0, 0.055, -7.32, curbMat);
    // erba del parco con bordo
    addPlane(scene, 15.1, 7.9, -9.8, 3.75, 0.036, std(0x7d766c, 0.9, 0));
    addPlane(scene, 14.4, 7.2, -9.8, 3.75, 0.05, grassMat);
    // strisce pedonali
    for (let i = 0; i < 5; i++) {
      const st = addPlane(scene, 0.46, 5.2, 1.95 + i * 0.82, -3.8, 0.026, std(0xddd7c7, 0.9, 0, { transparent: true, opacity: 0.82 }));
      st.receiveShadow = true;
    }
    // linea tratteggiata centrale
    for (let x = -32.4; x <= 30; x += 3.8) {
      if (x > 0.6 && x < 6.4) continue;
      addPlane(scene, 1.7, 0.14, x, -3.8, 0.024, markMat, Math.PI / 2);
    }
    // tombino
    const manhole = addPlane(scene, 0.7, 0.7, -5.2, -2.2, 0.027, std(0x1b1d21, 0.6, 0.5));
    manhole.receiveShadow = true;

    /* --- muri e cancello della scuola --- */
    const brickMat = std(0xffffff, 0.92, 0, { map: texBrick(7, 2.2) });
    const wallBrickMat = std(0xffffff, 0.92, 0, { map: texBrick(9, 1.1) });
    const trimMat = std(0xd8cfbd, 0.82, 0);
    const darkTrim = std(0x4a4038, 0.85, 0);
    const concreteTrim = std(0xb1aaa0, 0.9, 0);

    function wallSegment(x1, x2) {
      const w = x2 - x1, cx = (x1 + x2) / 2;
      addBox(scene, w, 2.05, 0.45, cx, 1.055, -9.7, wallBrickMat);
      addBox(scene, w + 0.06, 0.2, 0.64, cx, 2.18, -9.7, trimMat);
      addBox(scene, w, 0.38, 0.56, cx, 0.22, -9.7, concreteTrim);
    }
    wallSegment(-18.6, 1.8);
    wallSegment(5.4, 18.6);
    addRectCollider(-19.0, -10.08, 1.8, -9.32);
    addRectCollider(5.4, -10.08, 19.0, -9.32);
    // pilastri del cancello con lanterne
    const lanternMat = std(0xffd9a0, 0.4, 0, { emissive: 0xffb763, emissiveIntensity: 1.05 });
    for (const px of [1.8, 5.4]) {
      addBox(scene, 0.64, 2.8, 0.64, px, 1.43, -9.7, wallBrickMat);
      addBox(scene, 0.82, 0.22, 0.82, px, 2.93, -9.7, trimMat);
      addBox(scene, 0.46, 0.26, 0.46, px, 3.16, -9.7, concreteTrim);
      addBox(scene, 0.26, 0.3, 0.26, px, 3.44, -9.7, lanternMat, true);
      addMesh(scene, new T.ConeGeometry(0.25, 0.17, 4), darkTrim, px, 3.68, -9.7, { rot: [0, Math.PI / 4, 0] });
    }
    const gateLight = new T.PointLight(0xffc47a, 1.0, 11, 2);
    gateLight.position.set(3.6, 3.35, -9.2);
    scene.add(gateLight);

    /* --- edificio scolastico --- */
    const school = new T.Group(); scene.add(school);
    addBox(school, 38, 8.6, 3.4, 0, 4.3, -22.7, brickMat);
    addBox(school, 38.8, 0.55, 3.9, 0, 8.87, -22.7, darkTrim);
    addBox(school, 38.5, 0.27, 0.24, 0, 6.15, -21.02, trimMat);
    addBox(school, 38.5, 0.27, 0.24, 0, 3.18, -21.02, trimMat);
    addBox(school, 38.5, 0.6, 0.32, 0, 0.3, -20.96, std(0x5b534b, 0.9, 0));
    addBox(school, 10, 1.2, 4.2, 0, 9.7, -22.9, std(0x3d3d48, 0.85, 0));

    const winRng = seeded(77);
    const winXs = [-16.2, -11.9, -7.6, -3.3, 10.3, 14.2];
    function addWindow(x, y, w, h, lit) {
      addBox(school, w + 0.2, h + 0.2, 0.13, x, y, -20.93, trimMat);
      const glassMat = std(0x0f1d2e, 0.18, 0.35, { emissive: lit ? 0xffb763 : 0x22324a, emissiveIntensity: lit ? 0.5 : 0.25 });
      addBox(school, w, h, 0.08, x, y, -20.86, glassMat, true);
      addBox(school, 0.055, h, 0.14, x, y, -20.82, trimMat);
      addBox(school, w, 0.055, 0.14, x, y, -20.82, trimMat);
      addBox(school, w + 0.36, 0.1, 0.24, x, y - h / 2 - 0.13, -20.88, trimMat);
    }
    for (const y of [1.95, 5.0]) {
      for (const x of winXs) addWindow(x, y, 1.0, 1.4, winRng() < 0.5);
    }
    addWindow(3.6, 5.0, 2.5, 1.55, true);
    // porta d'ingresso
    addBox(school, 2.95, 3.85, 0.15, 3.6, 1.93, -20.95, trimMat);
    addBox(school, 1.16, 2.95, 0.16, 3.02, 1.5, -20.92, std(0x5a3622, 0.8, 0));
    addBox(school, 1.16, 2.95, 0.16, 4.18, 1.5, -20.92, std(0x5a3622, 0.8, 0));
    addBox(school, 0.86, 0.95, 0.04, 3.02, 2.05, -20.82, std(0x1a2a3c, 0.2, 0.35, { emissive: 0xffc47a, emissiveIntensity: 0.45 }), true);
    addBox(school, 0.86, 0.95, 0.04, 4.18, 2.05, -20.82, std(0x1a2a3c, 0.2, 0.35, { emissive: 0xffc47a, emissiveIntensity: 0.45 }), true);
    addBox(school, 0.86, 0.9, 0.04, 3.02, 0.9, -20.82, std(0x6b4229, 0.82, 0));
    addBox(school, 0.86, 0.9, 0.04, 4.18, 0.9, -20.82, std(0x6b4229, 0.82, 0));
    addBox(school, 2.36, 0.58, 0.06, 3.6, 3.39, -20.88, std(0x1a2a3c, 0.2, 0.35, { emissive: 0xffc47a, emissiveIntensity: 0.65 }), true);
    addBox(school, 0.055, 0.58, 0.12, 3.6, 3.39, -20.84, trimMat);
    const metalGold = std(0xd8b45a, 0.3, 0.8);
    for (const hx of [3.55, 3.65]) {
      addMesh(school, new T.CylinderGeometry(0.028, 0.028, 0.4, 10), metalGold, hx, 1.5, -20.77);
    }
    // gradini
    addBox(school, 3.6, 0.13, 0.55, 3.6, 0.065, -20.72, concreteTrim);
    addBox(school, 4.3, 0.07, 0.3, 3.6, 0.035, -20.36, concreteTrim);
    // insegna
    const sign = new T.Mesh(new T.PlaneGeometry(9.6, 1.36), std(0xffffff, 0.72, 0.05, { map: texSign() }));
    sign.position.set(0, 7.14, -20.975);
    school.add(sign);
    addRectCollider(-19.2, -24.6, 19.2, -20.82);

    // siepi laterali e aiuole del cortile
    const hedgeMat = std(0x2f5a37, 0.92, 0);
    const hedgeMat2 = std(0x3a6a41, 0.92, 0);
    for (const s of [-1, 1]) {
      addBox(scene, 0.72, 1.25, 11.0, s * 17.25, 0.68, -15.25, hedgeMat);
      addBox(scene, 0.6, 0.34, 10.8, s * 17.25, 1.42, -15.25, hedgeMat2);
      addRectCollider(s * 17.25 - 0.42, -20.8, s * 17.25 + 0.42, -9.6);
    }
    // aiuole
    for (const px of [-13.2, 13.4]) {
      addBox(scene, 1.7, 0.55, 0.9, px, 0.31, -18.65, concreteTrim);
      addBox(scene, 1.5, 0.1, 0.7, px, 0.6, -18.65, std(0x3a2c22, 0.95, 0));
      for (let i = 0; i < 3; i++) {
        addMesh(scene, new T.IcosahedronGeometry(0.3, 1), i % 2 ? hedgeMat : hedgeMat2, px - 0.5 + i * 0.5, 0.78, -18.65 + (i % 2 ? 0.06 : -0.04), { scale: [1, 0.85, 0.9] });
      }
      addRectCollider(px - 0.9, -19.15, px + 0.9, -18.15);
    }

    /* --- edifici di sfondo --- */
    const bgBlocks = [
      [-42, -34, 13, 10, 15, 0x2b3344, 3, 5],
      [60, -30, 14, 12, 19, 0x35313f, 4, 6],
      [2, -45, 20, 10, 17, 0x2d3646, 5, 5],
      [-42, 0, 10, 15, 11, 0x3a3540, 3, 5],
      [60, 4, 10, 15, 12, 0x323a47, 3, 5],
      [40, 32, 15, 10, 13, 0x2a2e39, 4, 4]
    ];
    for (const b of bgBlocks) {
      const g = std(b[5], 0.95, 0);
      const block = addBox(scene, b[2], b[4], b[3], b[0], b[4] / 2, b[1], g, true);
      block.castShadow = false; block.receiveShadow = false;
      const tex = texBgWindows(b[6], b[7], 100 + b[0] * 3 + b[1]);
      const face = new T.Mesh(new T.PlaneGeometry(b[2] * 0.92, b[4] * 0.84), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true }));
      face.position.set(b[0], b[4] * 0.53, b[1] + b[3] / 2 + 0.03);
      scene.add(face);
    }

    /* --- alberi, panchine, lampioni, furgone, zaino --- */
    const trunkMat = std(0x4a3324, 0.95, 0);
    const leafMats = [std(0x2a5c37, 0.9, 0), std(0x376e41, 0.9, 0), std(0x4a854e, 0.9, 0)];
    function addTree(x, z, scale, seed) {
      const g = new T.Group(); g.position.set(x, 0.05, z); g.scale.setScalar(scale || 1); scene.add(g);
      const rng = seeded(seed || 5);
      const trunk = addMesh(g, new T.CylinderGeometry(0.13, 0.22, 2.5, 10), trunkMat, 0, 1.25, 0);
      trunk.rotation.z = (rng() - 0.5) * 0.08;
      const blobs = [[0, 3.1, 0, 1.1], [-0.75, 2.8, 0.3, 0.8], [0.8, 2.85, -0.2, 0.85], [0.25, 3.55, 0.25, 0.9], [-0.3, 3.45, -0.45, 0.85], [0.1, 2.75, 0.75, 0.75]];
      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        const m = addMesh(g, new T.IcosahedronGeometry(1, 1), leafMats[(i + (seed || 0)) % leafMats.length], b[0] + (rng() - 0.5) * 0.2, b[1] + (rng() - 0.5) * 0.2, b[2] + (rng() - 0.5) * 0.2, { scale: [b[3] * (1 + rng() * 0.15), b[3] * 0.82, b[3] * (1 + rng() * 0.15)], rot: [rng() * 3, rng() * 3, rng() * 3] });
      }
      addCircleCollider(x, z, 0.52 * (scale || 1));
    }
    addTree(-15.3, 6.0, 1.12, 2);
    addTree(-12.6, 1.35, 0.95, 3);
    addTree(-16.1, 1.4, 0.85, 6);
    addTree(-21.8, 9.4, 1.05, 4);
    addTree(22.0, 9.8, 1.0, 5);

    // cespugli bassi (decorativi)
    const bushMat = std(0x35643d, 0.92, 0);
    const bushMat2 = std(0x467a4b, 0.92, 0);
    const bushes = [[-16.5, 3.3, 0.5], [-3.0, 3.5, 0.46], [-9.2, 0.55, 0.42], [-9.6, 6.95, 0.48], [-13.5, 6.85, 0.4], [-3.1, 0.6, 0.36]];
    for (let i = 0; i < bushes.length; i++) {
      const b = bushes[i];
      addMesh(scene, new T.IcosahedronGeometry(b[2], 1), i % 2 ? bushMat : bushMat2, b[0], 0.05 + b[2] * 0.55, b[1], { scale: [1.15, 0.78, 1.0] });
    }

    function addBench(x, z, rotY, len) {
      const g = new T.Group(); g.position.set(x, 0.03, z); g.rotation.y = rotY; scene.add(g);
      const wood = std(0x7b4f2d, 0.86, 0);
      const woodD = std(0x5f3c22, 0.86, 0);
      const metal = std(0x22262c, 0.55, 0.45);
      const L = len || 2.0;
      for (let i = 0; i < 3; i++) addBox(g, L, 0.06, 0.15, 0, 0.47, -0.12 + i * 0.17, wood);
      for (let i = 0; i < 2; i++) addBox(g, L, 0.14, 0.055, 0, 0.7 + i * 0.18, -0.24, woodD);
      for (const s of [-L / 2 + 0.18, L / 2 - 0.18]) {
        addBox(g, 0.07, 0.47, 0.07, s, 0.235, 0.16, metal);
        addBox(g, 0.07, 0.47, 0.07, s, 0.235, -0.2, metal);
        addBox(g, 0.07, 0.55, 0.07, s, 0.72, -0.26, metal);
        addBox(g, 0.07, 0.05, 0.5, s, 0.68, 0.01, metal);
      }
    }
    addBench(-11.25, 4.9, Math.PI / 2, 2.0);
    addRectCollider(-11.65, 3.85, -10.85, 5.95);
    addBench(14.4, -12.2, -Math.PI / 2, 2.0);
    addRectCollider(14.0, -13.2, 14.8, -11.2);

    function addStreetLamp(x, z, rotY) {
      const g = new T.Group(); g.position.set(x, 0.03, z); g.rotation.y = rotY || 0; scene.add(g);
      const metal = std(0x1f242b, 0.5, 0.5);
      addMesh(g, new T.CylinderGeometry(0.2, 0.26, 0.36, 12), metal, 0, 0.18, 0);
      addMesh(g, new T.CylinderGeometry(0.055, 0.08, 3.3, 12), metal, 0, 1.95, 0);
      addMesh(g, new T.CylinderGeometry(0.045, 0.05, 0.9, 10), metal, 0, 3.58, 0.4, { rot: [Math.PI / 2 - 0.12, 0, 0] });
      addMesh(g, new T.SphereGeometry(0.18, 16, 12), std(0x3a3f47, 0.5, 0.4), 0, 3.63, 0.8, { scale: [1.15, 0.62, 1.35] });
      const bulbMat = new T.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffc47a, emissiveIntensity: 2.6, roughness: 0.4 });
      const bulb = addMesh(g, new T.SphereGeometry(0.13, 16, 12), bulbMat, 0, 3.55, 0.8, { scale: [1, 0.7, 1.2] });
      bulb.castShadow = false;
      const light = new T.PointLight(0xffc47a, 0.95, 11, 2);
      light.position.set(0, 3.35, 0.8);
      g.add(light);
      addCircleCollider(x, z, 0.24);
    }
    addStreetLamp(-9.35, 0.85, 0.25);
    addStreetLamp(11.8, 8.45, Math.PI);

    // furgone parcheggiato
    (function addVan() {
      const g = new T.Group(); g.position.set(10.9, 0.02, -4.9); scene.add(g);
      const bodyMat = std(0xb9bdc2, 0.55, 0.25);
      const bodyDark = std(0x8d939a, 0.6, 0.2);
      const glassMat = std(0x152538, 0.14, 0.5, { emissive: 0x243a55, emissiveIntensity: 0.35 });
      const tire = std(0x16181b, 0.9, 0);
      const hub = std(0x9aa0a8, 0.4, 0.7);
      addBox(g, 3.2, 1.66, 1.9, -0.4, 1.25, 0, bodyMat);
      addBox(g, 1.35, 1.3, 1.8, 1.75, 1.0, 0, bodyDark);
      addBox(g, 0.7, 0.5, 1.72, 2.5, 0.78, 0, bodyDark);
      addBox(g, 0.08, 0.62, 1.5, 1.5, 1.5, 0, glassMat, true);
      addBox(g, 0.74, 0.44, 0.05, 1.86, 1.42, 0.9, glassMat, true);
      addBox(g, 0.74, 0.44, 0.05, 1.86, 1.42, -0.9, glassMat, true);
      addBox(g, 0.03, 0.5, 1.2, 1.05, 1.45, 0, std(0x232c38, 0.4, 0.2), true);
      addBox(g, 0.16, 0.22, 1.94, -2.0, 0.62, 0, std(0x33383e, 0.6, 0.4));
      addBox(g, 0.16, 0.22, 1.94, 2.86, 0.62, 0, std(0x33383e, 0.6, 0.4));
      for (const wx of [-1.45, 1.75]) {
        for (const s of [-1, 1]) {
          addMesh(g, new T.CylinderGeometry(0.36, 0.36, 0.26, 18), tire, wx, 0.36, s * 0.92, { rot: [Math.PI / 2, 0, 0] });
          addMesh(g, new T.CylinderGeometry(0.17, 0.17, 0.28, 12), hub, wx, 0.36, s * 0.92, { rot: [Math.PI / 2, 0, 0] });
        }
      }
      const tl = new T.MeshStandardMaterial({ color: 0xff4b3a, emissive: 0xff2e1f, emissiveIntensity: 1.5, roughness: 0.4 });
      addBox(g, 0.05, 0.2, 0.22, -2.02, 1.15, 0.7, tl, true);
      addBox(g, 0.05, 0.2, 0.22, -2.02, 1.15, -0.7, tl, true);
      addRectCollider(8.35, -6.05, 13.0, -3.75);
    })();

    // zaino-borsone del fornitore vicino alla panchina
    (function addDuffel() {
      const g = new T.Group(); g.position.set(-9.15, 0.08, 3.35); g.rotation.y = 0.5; scene.add(g);
      const canvasMat = std(0x3d4a3a, 0.92, 0);
      const dark = std(0x232a22, 0.9, 0);
      addMesh(g, new T.CapsuleGeometry(0.2, 0.5, 6, 12), canvasMat, 0, 0.2, 0, { rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.72] });
      addMesh(g, new T.BoxGeometry(0.12, 0.34, 0.3), dark, -0.2, 0.2, 0);
      addMesh(g, new T.BoxGeometry(0.12, 0.34, 0.3), dark, 0.2, 0.2, 0);
      addMesh(g, new T.BoxGeometry(0.46, 0.035, 0.05), dark, 0, 0.4, 0);
    })();

    /* --- MAPPA ESTESA: ROTATORIA, VIALE EST, PARCHEGGIO E AUTOSALONE --- */
    (function addNewDistrict() {
      // rotatoria a est: anello pedonale, asfalto, isola verde
      const plaza = new T.Mesh(new T.CircleGeometry(ROUNDABOUT.r + 2.6, 48), std(0xc7c0b4, 0.9, 0));
      plaza.rotation.x = -Math.PI / 2; plaza.position.set(ROUNDABOUT.x, 0.022, ROUNDABOUT.z); plaza.receiveShadow = true; scene.add(plaza);
      const ring = new T.Mesh(new T.CircleGeometry(ROUNDABOUT.r, 48), asphaltMat);
      ring.rotation.x = -Math.PI / 2; ring.position.set(ROUNDABOUT.x, 0.03, ROUNDABOUT.z); ring.receiveShadow = true; scene.add(ring);
      addMesh(scene, new T.CylinderGeometry(ROUNDABOUT.islandR + 0.35, ROUNDABOUT.islandR + 0.35, 0.24, 36), curbMat, ROUNDABOUT.x, 0.12, ROUNDABOUT.z);
      addMesh(scene, new T.CylinderGeometry(ROUNDABOUT.islandR, ROUNDABOUT.islandR, 0.3, 36), grassMat, ROUNDABOUT.x, 0.17, ROUNDABOUT.z);
      addCircleCollider(ROUNDABOUT.x, ROUNDABOUT.z, ROUNDABOUT.islandR + 0.35);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + 0.35;
        addMesh(scene, new T.IcosahedronGeometry(0.44, 1), i % 2 ? bushMat : bushMat2, ROUNDABOUT.x + Math.cos(a) * 2.6, 0.58, ROUNDABOUT.z + Math.sin(a) * 2.6, { scale: [1.1, 0.8, 1] });
      }
      addTree(ROUNDABOUT.x, ROUNDABOUT.z, 1.05, 9);

      // viale est (nord-sud): asfalto, marciapiedi, cordoli e strisce
      addPlane(scene, 7, 33, AVENUE.x, -20.5, 0.012, asphaltMat);
      addPlane(scene, 7, 25, AVENUE.x, 8.5, 0.012, asphaltMat);
      addPlane(scene, 1.7, 33, AVENUE.x - 4.35, -20.5, 0.028, sidewalkMat);
      addPlane(scene, 1.7, 33, AVENUE.x + 4.35, -20.5, 0.028, sidewalkMat);
      addPlane(scene, 1.7, 25, AVENUE.x - 4.35, 8.5, 0.028, sidewalkMat);
      addPlane(scene, 1.7, 25, AVENUE.x + 4.35, 8.5, 0.028, sidewalkMat);
      addBox(scene, 0.2, 0.11, 33, AVENUE.x - 3.5, 0.055, -20.5, curbMat);
      addBox(scene, 0.2, 0.11, 33, AVENUE.x + 3.5, 0.055, -20.5, curbMat);
      addBox(scene, 0.2, 0.11, 25, AVENUE.x - 3.5, 0.055, 8.5, curbMat);
      addBox(scene, 0.2, 0.11, 25, AVENUE.x + 3.5, 0.055, 8.5, curbMat);
      for (let z = -32; z <= 18; z += 4.4) {
        if (z > -9.5 && z < 1.5) continue;
        addPlane(scene, 0.14, 1.8, AVENUE.x, z, 0.024, markMat);
      }

      // parcheggio / piazzale dell'autosalone
      addPlane(scene, 17, 25, 28.5, -24.5, 0.018, std(0xffffff, 0.9, 0, { map: texConcrete(10, 8, '#3f454e') }));
      for (let i = 0; i < 5; i++) addPlane(scene, 0.1, 4.8, 20.75 + i * 3.5, -23.6, 0.026, markMat);
      addPlane(scene, 14, 0.1, 27.75, -21.2, 0.026, markMat);

      // autosalone: edificio con vetrina, insegna, luci
      const AS = AUTOSALONE;
      const asX1 = AS.x - AS.w / 2, asX2 = AS.x + AS.w / 2, asZ1 = AS.z - AS.d / 2, asZ2 = AS.z + AS.d / 2;
      const showWall = std(0x35566b, 0.86, 0);
      const showTrim = std(0xe3e9ec, 0.78, 0);
      const showGlass = std(0x1b3748, 0.12, 0.6, { emissive: 0xffd28a, emissiveIntensity: 0.55 });
      addBox(scene, AS.w, 4.2, AS.d, AS.x, 2.12, AS.z, showWall);
      addBox(scene, AS.w + 0.9, 0.32, AS.d + 1.0, AS.x, 4.38, AS.z, std(0x1b2c3a, 0.8, 0));
      addBox(scene, AS.w + 0.2, 0.16, AS.d + 0.2, AS.x, 4.16, AS.z, showTrim);
      addBox(scene, AS.w - 2.2, 2.5, 0.08, AS.x, 1.9, asZ2 + 0.02, showGlass, true);
      for (let i = -4; i <= 4; i++) addBox(scene, 0.16, 2.7, 0.16, AS.x + i * 1.9, 1.9, asZ2 + 0.06, showTrim, true);
      addBox(scene, AS.w - 1.6, 0.18, 0.2, AS.x, 3.26, asZ2 + 0.06, showTrim, true);
      addBox(scene, AS.w - 1.6, 0.16, 0.2, AS.x, 0.16, asZ2 + 0.06, showTrim, true);
      addBox(scene, 1.3, 2.3, 0.12, AS.x, 1.16, asZ2 + 0.1, std(0x22414f, 0.3, 0.4));
      addBox(scene, 0.06, 0.5, 0.06, AS.x + 0.42, 1.15, asZ2 + 0.18, metalGold, true);
      addBox(scene, 10.5, 1.25, 0.16, AS.x, 5.1, asZ2 - 0.2, std(0x142433, 0.8, 0));
      const asSign = new T.Mesh(new T.PlaneGeometry(10.2, 1.15), std(0xffffff, 0.72, 0.04, { map: texAutoSign3() }));
      asSign.position.set(AS.x, 5.1, asZ2 - 0.11); scene.add(asSign);
      addBox(scene, 0.18, 0.75, 0.18, AS.x - 4.4, 4.7, asZ2 - 0.2, showTrim, true);
      addBox(scene, 0.18, 0.75, 0.18, AS.x + 4.4, 4.7, asZ2 - 0.2, showTrim, true);
      const al = new T.PointLight(0xffd9a0, 1.15, 16, 2); al.position.set(AS.x, 3.6, asZ2 + 2.2); scene.add(al);
      addRectCollider(asX1, asZ1, asX2, asZ2);
      // 4 auto in mostra sul piazzale
      for (let i = 0; i < CAR_MODELS.length; i++) {
        const dm = CAR_MODELS[i];
        const cm = createCar3D(dm);
        const dx = 22.5 + i * 3.6;
        cm.root.position.set(dx, 0.02, -23.6);
        cm.root.rotation.y = 0;
        scene.add(cm.root);
        addRectCollider(dx - 1.0, -25.6, dx + 1.0, -21.6);
      }
      // Ruggero, il venditore, e la sua etichetta
      autoSeller = createPerson({
        hood: false, sleeve: 'long', skin: '#d49d72', shirt: '#2f4d6b', shirtDark: '#1f3550',
        pants: '#242b36', shoes: '#e9e5dc', sole: '#c9c3b7', hair: '#2a1d18', style: 'short', glasses: true, scale: 0.98
      });
      autoSeller.x = AS.x + 2.7; autoSeller.z = AS.z + AS.d / 2 + 1.1; autoSeller.yaw = Math.PI + 0.2;
      autoSeller.root.position.set(autoSeller.x, autoSeller.baseY, autoSeller.z);
      autoSeller.root.rotation.y = autoSeller.yaw;
      scene.add(autoSeller.root);
      addCircleCollider(autoSeller.x, autoSeller.z, 0.34);
      autoTag = document.createElement('div');
      autoTag.className = 'tag3d dealer is-hidden';
      autoTag.innerHTML = '<span class="tag-badge">🏎️</span><span class="tag-dealer-text"><span class="tag-name">Autosalone</span><small>Ruggero · premi E per comprare un\'auto</small></span>';
      tagsEl.appendChild(autoTag);

      // palazzo a sud-est
      addBox(scene, 14, 9.2, 8, 23, 4.6, 19, std(0x5b6472, 0.92, 0));
      addBox(scene, 14.5, 0.4, 8.5, 23, 9.35, 19, std(0x333c49, 0.85, 0));
      const seFace = new T.Mesh(new T.PlaneGeometry(12.8, 7.6), new T.MeshBasicMaterial({ map: texBgWindows(4, 4, 311), transparent: true, depthWrite: false, fog: true }));
      seFace.position.set(23, 4.9, 14.97); seFace.rotation.y = Math.PI; scene.add(seFace);
      addRectCollider(16, 15, 30, 23);

      // alberi e lampioni del nuovo quartiere
      addTree(-29.8, -8.3, 1.0, 12);
      addTree(-29.8, 9.6, 1.05, 13);
      addTree(16.0, 6.4, 0.95, 14);
      addTree(35.2, -12.6, 0.95, 15);
      addTree(45.2, 3.2, 1.0, 16);
      addTree(45.2, 13.6, 0.95, 17);
      addTree(35.2, 15.4, 0.9, 18);
      addStreetLamp(35.6, -16.5, Math.PI / 2);
      addStreetLamp(44.4, -25.5, -Math.PI / 2);
      addStreetLamp(35.6, 6.0, Math.PI / 2);
      addStreetLamp(44.4, 17.5, -Math.PI / 2);
      addStreetLamp(34.0, -13.3, Math.PI);

      // siepi di confine della mappa grande
      addBox(scene, 90, 2.4, 1.2, 9, 1.2, -39.8, hedgeMat);
      addBox(scene, 90, 2.4, 1.2, 9, 1.2, 24.8, hedgeMat);
      addBox(scene, 1.2, 2.4, 66, -34.8, 1.2, -7.5, hedgeMat);
      addBox(scene, 1.2, 2.4, 66, 52.8, 1.2, -7.5, hedgeMat);
    })();

    // Shop 24H sul marciapiede a destra
    (function addShop() {
      const g = new T.Group(); g.position.set(SHOP.x, 0.03, SHOP.z); scene.add(g);
      const wallMat = std(0x2c4759, 0.88, 0);
      const roofMat = std(0x18283a, 0.8, 0);
      const frameMat = std(0xd8cfbd, 0.82, 0);
      const glowMat = std(0xffe2a8, 0.35, 0, { emissive: 0xffb85c, emissiveIntensity: 0.95 });
      addBox(g, 2.4, 3.0, 4.6, 0.3, 1.53, 0, wallMat);
      addBox(g, 3.0, 0.26, 4.95, 0.15, 3.16, 0, roofMat);
      // vetrina luminosa dietro il bancone (Nadia resta davanti)
      addBox(g, 0.1, 1.3, 3.4, -0.9, 1.75, 0, glowMat, true);
      for (let i = -1; i <= 1; i++) addBox(g, 0.14, 1.45, 0.12, -0.92, 1.75, i * 1.14, frameMat);
      addBox(g, 0.14, 0.14, 3.5, -0.92, 2.47, 0, frameMat);
      // bancone
      addBox(g, 0.5, 1.02, 4.2, -1.78, 0.54, 0, std(0x6b4a2e, 0.85, 0));
      addBox(g, 0.62, 0.08, 4.3, -1.8, 1.09, 0, frameMat);
      // insegna sopra il tetto, rivolta verso la strada
      addBox(g, 0.1, 1.0, 3.85, -0.85, 3.78, 0, roofMat);
      const sign = new T.Mesh(new T.PlaneGeometry(3.7, 0.9), std(0xffffff, 0.72, 0.04, { map: texShopSign() }));
      sign.position.set(-0.915, 3.78, 0); sign.rotation.y = -Math.PI / 2; g.add(sign);
      // tendina a strisce sopra il bancone
      for (let i = 0; i < 6; i++) addBox(g, 0.85, 0.06, 0.72, -1.98, 2.62, -1.8 + i * 0.72, i % 2 ? std(0xf3ece0, 0.85, 0) : std(0xd2452e, 0.85, 0));
      const l = new T.PointLight(0xffc47a, 1.15, 10, 2); l.position.set(-2.0, 2.5, 0); g.add(l);
      addRectCollider(14.7, -0.3, 18.4, 4.7);
    })();

    // Negozio di elettronica ElettroPiù (lato sud, a ovest)
    (function addElectro() {
      const E = ELECTRO;
      const ex1 = E.x - E.w / 2, ex2 = E.x + E.w / 2, ez1 = E.z - E.d / 2, ez2 = E.z + E.d / 2;
      const wall = std(0x3b2a62, 0.86, 0);
      const trim = std(0xe6e3f5, 0.8, 0);
      const neon = std(0x7de3ff, 0.3, 0, { emissive: 0x39c8ff, emissiveIntensity: 1.15 });
      const glass = std(0x142c4c, 0.12, 0.55, { emissive: 0x7de3ff, emissiveIntensity: 0.6 });
      addBox(scene, E.w, 3.6, E.d, E.x, 1.82, E.z, wall);
      addBox(scene, E.w + 0.7, 0.28, E.d + 0.8, E.x, 3.74, E.z, std(0x1c1334, 0.82, 0));
      addBox(scene, E.w + 0.15, 0.14, E.d + 0.15, E.x, 3.55, E.z, trim);
      // vetrina con telefoni in mostra
      addBox(scene, E.w - 2.4, 1.9, 0.08, E.x, 1.75, ez1 - 0.02, glass, true);
      for (let i = -2; i <= 2; i++) addBox(scene, 0.14, 2.15, 0.16, E.x + i * 1.55, 1.72, ez1 - 0.05, trim, true);
      addBox(scene, E.w - 1.8, 0.16, 0.2, E.x, 2.78, ez1 - 0.05, trim, true);
      addBox(scene, E.w - 1.8, 0.16, 0.2, E.x, 0.72, ez1 - 0.05, trim, true);
      addBox(scene, 1.2, 2.25, 0.12, E.x, 1.14, ez1 - 0.09, std(0x241a44, 0.35, 0.3));
      addBox(scene, 0.06, 0.55, 0.06, E.x + 0.36, 1.2, ez1 - 0.16, neon, true);
      for (let i = 0; i < 4; i++) {
        addBox(scene, 0.34, 0.62, 0.05, E.x - 2.1 + i * 1.4, 1.8, ez1 - 0.09, std(0x0c1220, 0.4, 0.2));
        addBox(scene, 0.28, 0.54, 0.03, E.x - 2.1 + i * 1.4, 1.8, ez1 - 0.12, std(0x66d9ff, 0.25, 0, { emissive: 0x39c8ff, emissiveIntensity: 0.85 }), true);
      }
      // insegna sopra il tetto, rivolta verso il marciapiede
      addBox(scene, E.w - 1.2, 1.15, 0.18, E.x, 4.55, ez1 - 0.12, std(0x140c2a, 0.82, 0));
      const sign = new T.Mesh(new T.PlaneGeometry(E.w - 1.35, 1.02), std(0xffffff, 0.72, 0.04, { map: texElectroSign() }));
      sign.position.set(E.x, 4.55, ez1 - 0.22); sign.rotation.y = Math.PI; scene.add(sign);
      addBox(scene, 0.18, 0.7, 0.18, E.x - 2.9, 4.25, ez1 - 0.12, trim, true);
      addBox(scene, 0.18, 0.7, 0.18, E.x + 2.9, 4.25, ez1 - 0.12, trim, true);
      const el = new T.PointLight(0x7de3ff, 1.1, 13, 2); el.position.set(E.x, 3.4, ez1 - 2.0); scene.add(el);
      addRectCollider(ex1, ez1, ex2, ez2);
    })();

    // Angolo nascosto a sud-ovest: il tizio losco e il suo banchetto
    (function addShadyCorner() {
      const g = new T.Group(); g.position.set(SHADY.x, 0.03, SHADY.z); scene.add(g);
      const iron = std(0x2c322d, 0.86, 0.15);
      const ironDark = std(0x181c1b, 0.9, 0.1);
      const wood = std(0x5a3f28, 0.9, 0);
      const tarp = std(0x2a211e, 0.94, 0);
      // muretti del vicolo
      addBox(g, 5.6, 2.4, 0.3, -1.2, 1.2, 3.0, ironDark);
      addBox(g, 0.3, 2.4, 4.0, -3.6, 1.2, 1.2, ironDark);
      addRectCollider(SHADY.x - 3.75, SHADY.z - 0.8, SHADY.x - 3.45, SHADY.z + 3.2);
      // cassonetto grande
      addBox(g, 2.6, 1.45, 1.35, -2.1, 0.75, 2.0, iron);
      addBox(g, 2.7, 0.12, 1.45, -2.1, 1.52, 2.0, ironDark);
      addBox(g, 2.2, 0.1, 0.5, -2.1, 1.64, 2.0, std(0x3a403c, 0.8, 0.2));
      addBox(g, 0.14, 0.5, 0.14, -3.25, 0.25, 2.0, ironDark);
      addBox(g, 0.14, 0.5, 0.14, -0.95, 0.25, 2.0, ironDark);
      addRectCollider(SHADY.x - 3.4, SHADY.z + 1.3, SHADY.x - 0.8, SHADY.z + 2.7);
      // casse impilate
      addBox(g, 0.7, 0.7, 0.7, -2.4, 0.35, -0.9, wood);
      addBox(g, 0.74, 0.07, 0.74, -2.4, 0.72, -0.9, std(0x6b4c31, 0.86, 0));
      addBox(g, 0.5, 0.5, 0.5, -2.35, 1.0, -0.95, wood);
      addBox(g, 0.5, 0.5, 0.5, -2.9, 0.25, 0.05, std(0x4c3724, 0.9, 0));
      addCircleCollider(SHADY.x - 2.4, SHADY.z - 0.9, 0.48);
      addCircleCollider(SHADY.x - 2.9, SHADY.z + 0.05, 0.36);
      // bancarella con le armi in mostra
      addBox(g, 1.05, 0.55, 0.62, 1.55, 0.3, 0.75, wood);
      addBox(g, 1.12, 0.06, 0.7, 1.55, 0.62, 0.75, std(0x33251a, 0.86, 0));
      addRectCollider(SHADY.x + 1.0, SHADY.z + 0.4, SHADY.x + 2.1, SHADY.z + 1.1);
      const gunMat = std(0x1b1f24, 0.4, 0.65);
      addBox(g, 0.24, 0.05, 0.07, 1.35, 0.68, 0.68, gunMat);
      addBox(g, 0.07, 0.1, 0.05, 1.46, 0.63, 0.68, std(0x2a211a, 0.8, 0.1));
      addBox(g, 0.28, 0.06, 0.08, 1.72, 0.69, 0.82, gunMat);
      addBox(g, 0.1, 0.09, 0.09, 1.62, 0.67, 0.82, gunMat);
      addBox(g, 0.4, 0.05, 0.07, 1.6, 0.67, 0.55, gunMat);
      // tenda e pali
      addMesh(g, new T.CylinderGeometry(0.05, 0.06, 2.75, 10), ironDark, -1.7, 1.38, -1.25);
      addMesh(g, new T.CylinderGeometry(0.05, 0.06, 2.75, 10), ironDark, 1.55, 1.38, -1.15);
      addBox(g, 3.7, 0.08, 2.7, -0.05, 2.7, 0.05, tarp);
      addBox(g, 3.72, 0.03, 0.34, -0.05, 2.66, -1.18, std(0x7a2a20, 0.9, 0));
      // lanterna rossa fioca
      const lampMat = new T.MeshStandardMaterial({ color: 0xffb08a, emissive: 0xff6a3a, emissiveIntensity: 1.5, roughness: 0.45 });
      addMesh(g, new T.SphereGeometry(0.11, 12, 10), lampMat, 0.25, 2.32, -0.85);
      const sl = new T.PointLight(0xff8a55, 0.85, 8.5, 2); sl.position.set(0, 2.15, 0.2); g.add(sl);
      // il tizio losco
      shadyNpc = createPerson({
        hood: true, sleeve: 'long', skin: '#7a4c34', shirt: '#1b1d22', shirtDark: '#0d0e11',
        pants: '#23252b', shoes: '#1a1a1d', sole: '#3a3a3e', hair: '#141312', style: 'beanie', capColor: 0x15171b, glasses: true, scale: 1.0
      });
      shadyNpc.x = SHADY.x; shadyNpc.z = SHADY.z; shadyNpc.yaw = SHADY.yaw;
      shadyNpc.root.position.set(shadyNpc.x, shadyNpc.baseY, shadyNpc.z);
      shadyNpc.root.rotation.y = shadyNpc.yaw;
      scene.add(shadyNpc.root);
      addMesh(shadyNpc.root, new T.TorusGeometry(0.09, 0.013, 8, 20), metalGold, 0, 1.4, 0.09, { rot: [1.25, 0, 0] });
      addCircleCollider(SHADY.x, SHADY.z, 0.34);
    })();

    // casa del protagonista e interno
    buildHouse3D(scene);
    buildHomeInterior3D(scene);
    // scuola: interno grande con aule, professori, alunni e bagni
    buildSchoolInterior3D(scene);

    /* --- personaggi principali --- */
    pino = createPerson({
      pino: true, glasses: true, style: 'pino', hood: false, sleeve: 'short',
      skin: '#e6b58f', shirt: '#f2e9d6', shirtDark: '#cfc0a4', pants: '#283650',
      shoes: '#efebe2', sole: '#c9c3b7', hair: '#2c211b', lips: '#a5635a', scale: 0.95
    });
    pino.x = PLAYER_START.x; pino.z = PLAYER_START.z; pino.yaw = Math.PI;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.y = pino.yaw;
    scene.add(pino.root);

    dealer = createPerson({
      hood: true, sleeve: 'long', skin: '#8a5a3e', shirt: '#23262c', shirtDark: '#15181d',
      pants: '#3a3f4b', shoes: '#d9d6cf', sole: '#f0eee9', hair: '#181615', style: 'beanie', capColor: 0x2f3b4d, scale: 1.0
    });
    dealer.x = SUPPLIER.x; dealer.z = SUPPLIER.z; dealer.yaw = SUPPLIER.yaw;
    dealer.root.position.set(dealer.x, dealer.baseY, dealer.z);
    dealer.root.rotation.y = dealer.yaw;
    scene.add(dealer.root);
    addMesh(dealer.root, new T.TorusGeometry(0.09, 0.013, 8, 20), metalGold, 0, 1.4, 0.09, { rot: [1.25, 0, 0] });
    addMesh(dealer.root, new T.SphereGeometry(0.024, 10, 8), metalGold, 0, 1.32, 0.175);

    // Nadia, la negoziante dello Shop 24H
    clerk = createPerson({
      hood: false, sleeve: 'long', skin: '#d49d72', shirt: '#c9532f', shirtDark: '#9c3c20',
      pants: '#2a2f3c', shoes: '#e9e5dc', sole: '#c9c3b7', hair: '#3a2318', style: 'bun', scale: 0.96
    });
    clerk.x = SHOP.clerkX; clerk.z = SHOP.clerkZ; clerk.yaw = -Math.PI / 2;
    clerk.root.position.set(clerk.x, clerk.baseY, clerk.z);
    clerk.root.rotation.y = clerk.yaw;
    scene.add(clerk.root);

    /* --- props dello scambio e della vendita --- */
    bagProp = createBagProp(); scene.add(bagProp);
    cashProp = createCashProp(); scene.add(cashProp);
    bagPropSale = createBagProp(); scene.add(bagPropSale);
    cashPropSale = createCashProp(); scene.add(cashPropSale);
    bagLight = new T.PointLight(0xffe8be, 0, 5, 2);
    scene.add(bagLight);
    rollProp = createRollProp();
    scene.add(rollProp);
    smokeProp = createSmokeProp();
    scene.add(smokeProp);
    fpRig = createFirstPersonRig();
    scene.add(fpRig);
    const puffTex = texSmokePuff();
    for (let i = 0; i < 26; i++) {
      const pmat = new T.SpriteMaterial({ map: puffTex, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff });
      const sp = new T.Sprite(pmat);
      sp.visible = false; sp.frustumCulled = false;
      scene.add(sp);
      smokePuffs.push({ sp: sp, mat: pmat, life: 0, max: 1, vx: 0, vy: 0, vz: 0 });
    }

    /* --- etichette DOM --- */
    dealerTag = document.createElement('div');
    dealerTag.className = 'tag3d dealer is-hidden';
    dealerTag.innerHTML = '<span class="tag-badge">€</span><span class="tag-dealer-text"><span class="tag-name">Omar</span><small>fornitore · premi E</small></span>';
    tagsEl.appendChild(dealerTag);
    clerkTag = document.createElement('div');
    clerkTag.className = 'tag3d dealer is-hidden';
    clerkTag.innerHTML = '<span class="tag-badge">🛒</span><span class="tag-dealer-text"><span class="tag-name">Shop 24H</span><small>Nadia · E per comprare</small></span>';
    tagsEl.appendChild(clerkTag);
    homeTag = document.createElement('div');
    homeTag.className = 'tag3d dealer is-hidden';
    homeTag.innerHTML = '<span class="tag-badge">🏠</span><span class="tag-dealer-text"><span class="tag-name">Casa tua</span><small>premi E per entrare</small></span>';
    tagsEl.appendChild(homeTag);
    schoolTag = document.createElement('div');
    schoolTag.className = 'tag3d dealer is-hidden';
    schoolTag.innerHTML = '<span class="tag-badge">🏫</span><span class="tag-dealer-text"><span class="tag-name">Scuola</span><small>premi E per entrare</small></span>';
    tagsEl.appendChild(schoolTag);
    electroTag = document.createElement('div');
    electroTag.className = 'tag3d dealer is-hidden';
    electroTag.innerHTML = '<span class="tag-badge">📱</span><span class="tag-dealer-text"><span class="tag-name">ElettroPiù</span><small>Smartphone · premi E</small></span>';
    tagsEl.appendChild(electroTag);
    shadyTag = document.createElement('div');
    shadyTag.className = 'tag3d dealer is-hidden';
    shadyTag.innerHTML = '<span class="tag-badge">🔫</span><span class="tag-dealer-text"><span class="tag-name">Tizio losco</span><small>armi e colpi · premi E</small></span>';
    tagsEl.appendChild(shadyTag);

    resize3D();
  }

  /* ---------- COLLISIONI ---------- */
  function blocked3D(x, z, home, school) {
    if (school) {
      if (x < SCH3.minX || x > SCH3.maxX || z < SCH3.minZ || z > SCH3.maxZ) return true;
    } else if (home) {
      if (x < HOME3.minX || x > HOME3.maxX || z < HOME3.minZ || z > HOME3.maxZ) return true;
    } else if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return true;
    const space = school ? 'school' : (home ? 'home' : 'city');
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if ((c.space || 'city') !== space) continue;
      if (c.type === 'c') {
        const dx = x - c.x, dz = z - c.z, rr = c.r + PLAYER_R;
        if (dx * dx + dz * dz < rr * rr) return true;
      } else {
        const nx = clamp(x, c.x1, c.x2), nz = clamp(z, c.z1, c.z2);
        const dx = x - nx, dz = z - nz;
        if (dx * dx + dz * dz < PLAYER_R * PLAYER_R) return true;
      }
    }
    return false;
  }

  /* ---------- INTERFACCIA ---------- */
  function hidePrompt3D() {
    if (prompt3d) { prompt3d.classList.add('hidden'); prompt3d.innerHTML = ''; }
    lastPrompt3dKey = '';
  }

  function updateHpUi() {
    if (!hp3d || !hp3dFill) return;
    hp3dFill.style.width = clamp(S.hp, 0, 100) + '%';
    hp3d.classList.toggle('low', S.hp <= 35);
  }

  /* ---------- INVENTARIO 3D (5 SLOT) ---------- */
  const INV_INFO = {
    tool: { icon: '👊', name: 'Corpo a corpo / Trasporto', plural: 'Corpo a corpo / Trasporto' },
    sig: { icon: '🚬', name: 'Sigaretta', plural: 'Sigarette' },
    ecig: { icon: '💨', name: 'E-cig', plural: 'Tiri e-cig' },
    energy: { icon: '⚡', name: 'Energetica', plural: 'Energetiche' },
    weed: { icon: '🌿', name: 'Erba', plural: "Porzioni d'erba" },
    joint: { icon: '🍁', name: 'Canna', plural: 'Canne' },
    phone: { icon: '📱', name: 'Smartphone', plural: 'Smartphone' },
    pistol: { icon: '🔫', name: 'Pistola 9mm', plural: 'Pistole 9mm' },
    revolver: { icon: '🔫', name: 'Revolver .38', plural: 'Revolver .38' },
    rifle: { icon: '🔫', name: 'Fucile compatto', plural: 'Fucili compatti' }
  };
  // Il tool "Corpo a corpo / Trasporto" vive sempre nello slot 1 e non si può togliere.
  function ensureToolSlot() {
    if (!Array.isArray(S.inv)) S.inv = [null, null, null, null, null];
    const t = S.inv[LOCKED_SLOT];
    if (!t || t.kind !== TOOL_KIND || !t.locked || t.n !== 1) {
      S.inv[LOCKED_SLOT] = { kind: TOOL_KIND, n: 1, locked: true };
    }
    return S.inv[LOCKED_SLOT];
  }
  function isToolActive() {
    ensureToolSlot();
    return S.invSel === LOCKED_SLOT && S.inv[LOCKED_SLOT].kind === TOOL_KIND;
  }
  function invIsLockedIndex(i) {
    ensureToolSlot();
    return i === LOCKED_SLOT || !!(S.inv[i] && S.inv[i].locked);
  }
  // Una rollata toglie 1 erba e aggiunge 1 canna: serve posto nello zaino.
  function invRollFits() {
    ensureToolSlot();
    const sim = S.inv.map((s) => (s ? { kind: s.kind, n: s.n } : null));
    let left = 1;
    for (let i = sim.length - 1; i >= 0 && left > 0; i--) {
      const s = sim[i];
      if (!s || s.kind !== 'weed') continue;
      const take = Math.min(s.n, left); s.n -= take; left -= take;
      if (s.n <= 0) sim[i] = null;
    }
    if (left > 0) return false;
    left = 1;
    for (let i = 0; i < sim.length && left > 0; i++) {
      const s = sim[i];
      if (s && s.kind === 'joint') { const add = Math.min(JOINT_CAP - s.n, left); s.n += add; left -= add; }
    }
    for (let i = 0; i < sim.length && left > 0; i++) {
      if (!sim[i]) { const add = Math.min(JOINT_CAP, left); sim[i] = { kind: 'joint', n: add }; left -= add; }
    }
    return left <= 0;
  }
  function invCap(kind) {
    if (kind === 'sig') return MAX_CIGS;
    if (kind === 'ecig') return ECIG_PUFFS;
    if (kind === 'energy') return ENERGY_CAP;
    if (kind === 'weed') return MAX_WEED;
    if (kind === 'joint') return JOINT_CAP;
    if (kind === 'phone') return 1;
    if (WEAPON_BY_KIND[kind]) return 1;
    return 0;
  }
  function invLabel(kind, n) {
    const info = INV_INFO[kind];
    if (!info) return 'Oggetto';
    if (WEAPON_BY_KIND[kind]) {
      const gs = gunState(kind);
      return info.name + (gs ? ' (' + gs.mag + '/' + gs.reserve + ')' : '');
    }
    if (kind === 'ecig') return 'E-cig (' + n + '/' + ECIG_PUFFS + ' tiri)';
    if (n === 1) return info.name;
    return info.plural + ' x' + n;
  }
  function invCount(kind) {
    let n = 0;
    for (let i = 0; i < S.inv.length; i++) { const s = S.inv[i]; if (s && s.kind === kind) n += s.n; }
    return n;
  }
  function invCanAdd(kind, amount) {
    ensureToolSlot();
    const cap = invCap(kind);
    if (!cap) return false;
    const sim = S.inv.map((s) => (s ? { kind: s.kind, n: s.n } : null));
    let left = amount;
    for (let i = 0; i < sim.length && left > 0; i++) {
      const s = sim[i];
      if (s && s.kind === kind) { const add = Math.min(cap - s.n, left); s.n += add; left -= add; }
    }
    for (let i = 0; i < sim.length && left > 0; i++) {
      if (!sim[i]) { const add = Math.min(cap, left); sim[i] = { kind: kind, n: add }; left -= add; }
    }
    return left <= 0;
  }
  function invAdd(kind, amount) {
    ensureToolSlot();
    const cap = invCap(kind);
    let left = amount;
    for (let i = 0; i < S.inv.length && left > 0; i++) {
      const s = S.inv[i];
      if (s && s.kind === kind) { const add = Math.min(cap - s.n, left); s.n += add; left -= add; }
    }
    for (let i = 0; i < S.inv.length && left > 0; i++) {
      if (!S.inv[i]) { const add = Math.min(cap, left); S.inv[i] = { kind: kind, n: add }; left -= add; }
    }
    return left <= 0;
  }
  function invRemove(kind, amount) {
    ensureToolSlot();
    if (kind === TOOL_KIND) return false;
    let left = amount;
    for (let i = S.inv.length - 1; i >= 0 && left > 0; i--) {
      const s = S.inv[i];
      if (!s || s.kind !== kind || s.locked) continue;
      const take = Math.min(s.n, left); s.n -= take; left -= take;
      if (s.n <= 0) S.inv[i] = null;
    }
    return left <= 0;
  }
  function renderHotbar3D() {
    ensureToolSlot();
    if (!hotbar3d) return;
    const slots = hotbar3d.querySelectorAll('.hslot');
    for (let i = 0; i < slots.length; i++) {
      const el = slots[i], it = S.inv[i] || null;
      const locked = invIsLockedIndex(i);
      const wdef = it ? WEAPON_BY_KIND[it.kind] : null;
      el.classList.toggle('sel', i === S.invSel);
      el.classList.toggle('empty', !it);
      el.classList.toggle('locked', locked);
      el.classList.toggle('weapon', !!wdef);
      if (it) {
        const info = INV_INFO[it.kind] || { icon: '?', name: 'Oggetto' };
        let aria = 'Slot ' + (i + 1) + ': ' + info.name + (locked ? ' (bloccato)' : ' x' + it.n);
        let numTxt = it.kind === 'ecig' ? it.n + '/' + ECIG_PUFFS : 'x' + it.n;
        if (wdef) {
          const gs = gunState(it.kind);
          numTxt = gs ? gs.mag + '/' + gs.reserve : '0/0';
          aria = 'Slot ' + (i + 1) + ': ' + info.name + ', caricatore ' + (gs ? gs.mag : 0) + ', riserva ' + (gs ? gs.reserve : 0);
        }
        el.setAttribute('aria-label', aria);
        el.innerHTML = '<span class="hslot-key">' + (i + 1) + '</span><span class="hslot-ico" aria-hidden="true">' + info.icon + '</span>' +
          (locked ? '<span class="hslot-lock" aria-hidden="true">🔒</span>' : '<span class="hslot-n">' + numTxt + '</span>');
      } else {
        el.setAttribute('aria-label', 'Slot ' + (i + 1) + ' vuoto');
        el.innerHTML = '<span class="hslot-key">' + (i + 1) + '</span>';
      }
    }
  }
  function setOpenKeyLabel(btn, key, label) {
    if (!btn) return;
    const html = '<kbd>' + key + '</kbd> ' + label;
    if (btn.dataset.label !== html) { btn.innerHTML = html; btn.dataset.label = html; }
  }
  function updateToolUi3D() {
    ensureToolSlot();
    const tool = isToolActive();
    const open = S.mode === 'open';
    const carrying = !!S.carriedNpc;
    if (toolHint) {
      const show = S.active && open && tool && S.state === 'play' && !S.shopOpen && !S.storageOpen && !S.autoOpen;
      toolHint.classList.toggle('hidden', !show);
      if (show) {
        toolHint.innerHTML = '<b>Corpo a corpo</b> · <kbd>LMB</kbd> Pugno · <kbd>Q</kbd> Calcio sx · <kbd>R</kbd> Destro · <kbd>G</kbd> ' + (carrying ? 'Rilascia' : 'Trasporta');
      }
    }
    const wdef = selectedWeapon();
    setOpenKeyLabel($('openBtnQ'), 'Q', wdef ? 'Spara' : (tool ? 'Calcio sinistro' : 'Usa oggetto'));
    setOpenKeyLabel($('openBtnR'), 'R', wdef ? 'Ricarica' : (tool ? 'Colpo destro' : 'Rolla'));
    setOpenKeyLabel($('openBtnG'), 'G', tool ? (carrying ? 'Rilascia corpo' : 'Trasporta svenuto') : 'Fuma canna');
    setOpenKeyLabel($('openBtnF'), 'F', tool || wdef ? 'Pugno (anche LMB)' : 'Pugno');
  }
  function selectSlot3D(i) {
    if (!S.active || i < 0 || i >= INV_SIZE) return;
    ensureToolSlot();
    const wasTool = isToolActive();
    if (S.reload && S.invSel !== i) S.reload = null;
    S.invSel = i;
    if (wasTool && !isToolActive() && S.carriedNpc) releaseCarried3D(S.carriedNpc, false, true);
    renderHotbar3D();
    updateToolUi3D();
    updateAmmoUi();
    S.target = computeTarget3D(); updatePrompt3D();
    if (window.sfx) window.sfx('click');
    queueSave3D();
  }
  function makeGroundProp3D(kind) {
    const g = new T.Group();
    if (kind === 'ecig') {
      const rod = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.26, 12), new T.MeshStandardMaterial({ color: 0x232b38, roughness: 0.4, metalness: 0.4 }));
      rod.rotation.z = Math.PI / 2; rod.position.y = 0.07; g.add(rod);
      const led = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), new T.MeshStandardMaterial({ color: 0x9be9ff, emissive: 0x33d6ff, emissiveIntensity: 0.8, roughness: 0.4 }));
      led.position.set(-0.13, 0.07, 0); g.add(led);
    } else if (kind === 'sig') {
      const pack = new T.Mesh(new T.BoxGeometry(0.22, 0.09, 0.13), new T.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.7 }));
      pack.position.y = 0.07; g.add(pack);
      const band = new T.Mesh(new T.BoxGeometry(0.225, 0.035, 0.135), new T.MeshStandardMaterial({ color: 0xd9483f, roughness: 0.6 }));
      band.position.y = 0.085; g.add(band);
    } else if (kind === 'energy') {
      const can = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.2, 12), new T.MeshStandardMaterial({ color: 0x2f7fd8, roughness: 0.45, metalness: 0.35 }));
      can.position.y = 0.12; g.add(can);
      const stripe = new T.Mesh(new T.CylinderGeometry(0.068, 0.068, 0.06, 12), new T.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.5 }));
      stripe.position.y = 0.12; g.add(stripe);
    } else if (kind === 'phone') {
      const body = new T.Mesh(new T.BoxGeometry(0.12, 0.025, 0.24), new T.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.35, metalness: 0.45 }));
      body.position.y = 0.07; g.add(body);
      const scr = new T.Mesh(new T.BoxGeometry(0.1, 0.008, 0.2), new T.MeshStandardMaterial({ color: 0x1b3a5c, emissive: 0x39c8ff, emissiveIntensity: 0.8, roughness: 0.25 }));
      scr.position.y = 0.085; g.add(scr);
    } else if (kind === 'weed') {
      const bag = new T.Mesh(new T.IcosahedronGeometry(0.11, 0), new T.MeshStandardMaterial({ color: 0x3fae5c, roughness: 0.8, transparent: true, opacity: 0.9 }));
      bag.position.y = 0.13; g.add(bag);
      const tie = new T.Mesh(new T.CylinderGeometry(0.02, 0.03, 0.06, 8), new T.MeshStandardMaterial({ color: 0xe9e2c8, roughness: 0.8 }));
      tie.position.y = 0.24; g.add(tie);
    } else {
      const paper = new T.Mesh(new T.CylinderGeometry(0.022, 0.03, 0.17, 10), new T.MeshStandardMaterial({ color: 0xf1e8d4, roughness: 0.8 }));
      paper.rotation.z = Math.PI / 2; paper.position.set(-0.03, 0.07, 0); g.add(paper);
      const tip = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.04, 10), new T.MeshStandardMaterial({ color: 0x5a7a3a, roughness: 0.85 }));
      tip.rotation.z = Math.PI / 2; tip.position.set(0.09, 0.07, 0); g.add(tip);
    }
    return g;
  }
  function spawnGroundItem3D(kind, n, x, z) {
    const root = makeGroundProp3D(kind);
    root.position.set(x, 0.02, z);
    scene.add(root);
    const tagEl = document.createElement('div');
    tagEl.className = 'tag3d ground is-hidden';
    const info = INV_INFO[kind] || { icon: '?', name: 'Oggetto' };
    tagEl.innerHTML = '<span class="tag-badge">' + info.icon + '</span><span class="tag-who">' + invLabel(kind, n) + '</span>';
    tagsEl.appendChild(tagEl);
    const item = { id: S.nextGroundId++, kind: kind, n: n, x: x, z: z, root: root, tagEl: tagEl };
    S.ground.push(item);
    return item;
  }
  function removeGroundItem3D(item) {
    if (!item) return;
    if (item.root) { scene.remove(item.root); disposePerson3D(item.root); }
    if (item.tagEl && item.tagEl.parentNode) item.tagEl.parentNode.removeChild(item.tagEl);
    const i = S.ground.indexOf(item);
    if (i >= 0) S.ground.splice(i, 1);
  }
  function clearGroundItems3D() {
    for (let i = S.ground.length - 1; i >= 0; i--) removeGroundItem3D(S.ground[i]);
  }
  function nearestGroundItem3D(radius) {
    let best = null, bd = radius;
    for (let i = 0; i < S.ground.length; i++) {
      const it = S.ground[i];
      if (!it) continue;
      const d = Math.hypot(it.x - pino.x, it.z - pino.z);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  function pickGround3D(item) {
    if (!S.active || S.state !== 'play' || !item || S.ground.indexOf(item) < 0) return;
    if (!invCanAdd(item.kind, item.n)) {
      toast3d('Zaino pieno: non c\'è spazio per ' + invLabel(item.kind, item.n) + '. Usa Q o posa qualcosa con X.', 'warn', 2800);
      if (window.sfx) window.sfx('deny');
      return;
    }
    invAdd(item.kind, item.n);
    removeGroundItem3D(item);
    if (window.sfx) window.sfx('restock');
    toast3d('Raccolto: ' + invLabel(item.kind, item.n) + '.', 'good', 2000);
    updateHud3D();
    S.target = computeTarget3D(); updatePrompt3D();
    if (S.mode === 'open') refreshAllNpcTags();
    queueSave3D();
  }
  function useSlot3D() {
    if (!S.active || S.state !== 'play' || S.pendingWin > 0) return;
    if (S.shopOpen || S.storageOpen || S.sleepT > 0 || S.driving || S.autoOpen || S.elecOpen || S.phoneOpen || S.unboxing || S.shadyOpen) return;
    ensureToolSlot();
    const it = S.inv[S.invSel];
    if (!it) {
      toast3d('Slot vuoto: scegli un oggetto con i tasti 1-5.', 'info', 2000);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (it.kind === TOOL_KIND) {
      toast3d('Slot 1 bloccato: il tool Corpo a corpo / Trasporto non si usa con Q. Usa LMB, Q (calcio), R (destro) o G (trasporta).', 'info', 2600);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (WEAPON_BY_KIND[it.kind]) { fireWeapon3D(); return; }
    if (it.kind === 'phone') { openPhone3D(false); return; }
    if (it.kind === 'sig') { smoke3D('cig'); return; }
    if (it.kind === 'ecig') { vape3D(); return; }
    if (it.kind === 'joint') { smoke3D('joint'); return; }
    if (it.kind === 'weed') { roll3D(); return; }
    if (it.kind === 'energy') {
      if (S.koTimer > 0) return;
      if (S.hp >= 100) {
        toast3d('Sei già in forma: la vita è al massimo.', 'info', 2000);
        if (window.sfx) window.sfx('deny');
        return;
      }
      invRemove('energy', 1);
      S.hp = Math.min(100, S.hp + ENERGY_HEAL);
      updateHpUi();
      float3d(pino.x, 2.05, pino.z, '+50 vita', '#8ff0b2');
      if (window.sfx) window.sfx('restock');
      toast3d('Bevi un\'energetica: +' + ENERGY_HEAL + ' vita.', 'good', 2200);
      updateHud3D();
      S.target = computeTarget3D(); updatePrompt3D();
      queueSave3D();
    }
  }
  function dropSlot3D() {
    if (!S.active || S.state !== 'play' || S.pendingWin > 0) return;
    if (S.shopOpen || S.storageOpen || S.sleepT > 0 || S.driving || S.autoOpen || S.shadyOpen) return;
    if (S.roll || S.koTimer > 0) return;
    ensureToolSlot();
    if (invIsLockedIndex(S.invSel)) {
      toast3d('Slot 1 bloccato: il tool Corpo a corpo / Trasporto non si può posare né rimuovere.', 'warn', 2400);
      if (window.sfx) window.sfx('deny');
      return;
    }
    const it = S.inv[S.invSel];
    if (!it) {
      toast3d('Nessun oggetto da posare in questo slot.', 'info', 2000);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (WEAPON_BY_KIND[it.kind]) {
      toast3d('Le armi non si posano a terra: restano nello zaino.', 'warn', 2200);
      if (window.sfx) window.sfx('deny');
      return;
    }
    S.inv[S.invSel] = null;
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw);
    let gx = pino.x + fx * 0.95, gz = pino.z + fz * 0.95;
    if (S.inHome) { gx = clamp(gx, HOME3.minX, HOME3.maxX); gz = clamp(gz, HOME3.minZ, HOME3.maxZ); }
    else if (S.inSchool) { gx = clamp(gx, SCH3.minX, SCH3.maxX); gz = clamp(gz, SCH3.minZ, SCH3.maxZ); }
    else { gx = clamp(gx, BOUNDS.minX, BOUNDS.maxX); gz = clamp(gz, BOUNDS.minZ, BOUNDS.maxZ); }
    spawnGroundItem3D(it.kind, it.n, gx, gz);
    if (window.sfx) window.sfx('click');
    toast3d('Posato a terra: ' + invLabel(it.kind, it.n) + '. Premi E vicino per riprenderlo.', 'info', 2600);
    updateHud3D();
    S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  function updateHud3D() {
    if (!money3dValue) return;
    money3dValue.textContent = '€' + S.money;
    const open = S.mode === 'open';
    renderHotbar3D();
    goal3dValue.textContent = '€' + GOAL3D;
    money3dBar.style.width = clamp(S.money / GOAL3D * 100, 0, 100) + '%';
    let html = '';
    if (open) {
      for (let i = 0; i < JOINT_CAP; i++) html += '<span class="bag' + (i < S.joints ? '' : ' empty') + '"></span>';
      bags3d.innerHTML = html;
      let gunTxt = '';
      for (let i = 0; i < WEAPONS.length; i++) {
        const gd = WEAPONS[i];
        if (invCount(gd.id) > 0) { const gs = gunState(gd.id); if (gs) gunTxt += ' · ' + gd.short + ' ' + gs.mag + '/' + gs.reserve; }
      }
      if (inv3d) inv3d.textContent = 'Erba x' + invCount('weed') + ' · Canne ' + S.joints + '/' + JOINT_CAP + gunTxt;
      updateAmmoUi();
      let near = 0;
      for (let i = 0; i < S.npcs.length; i++) if (S.npcs[i].state === 'walk' || S.npcs[i].state === 'angry') near++;
      if (S.inSchool) for (let i = 0; i < schoolBuyers.length; i++) if (schoolBuyers[i].state === 'idle') near++;
      clients3dValue.textContent = String(near);
      updateHpUi();
      updateWantedUi();
      updateStreak3D(true);
      return;
    }
    for (let i = 0; i < STOCK_SIZE; i++) html += '<span class="bag' + (i < S.stock ? '' : ' empty') + '"></span>';
    bags3d.innerHTML = html;
    let waiting = 0;
    for (let i = 0; i < S.customers.length; i++) if (S.customers[i].state === 'active') waiting++;
    clients3dValue.textContent = String(waiting);
    updateStreak3D(false);
  }

  function updateWantedUi() {
    if (!wanted3d || !wanted3dFill) return;
    const w = Math.round(clamp(S.wanted, 0, 100));
    const hot = S.wanted >= POLICE_CHASE;
    const txt = hot ? 'Inseguimento!' : S.wanted >= POLICE_CALM ? 'Sospetto' : 'Calma';
    const key = w + '|' + txt;
    if (key === lastWantedKey) return;
    lastWantedKey = key;
    wanted3dFill.style.width = w + '%';
    wanted3d.classList.toggle('hot', hot);
    if (wanted3dText) wanted3dText.textContent = txt;
  }

  function updateStreak3D(forceHide) {
    if (!streak3dChip) return;
    const on = !forceHide && S.streak >= 2 && S.streakTimer > 0 && S.state === 'play';
    streak3dChip.classList.toggle('hidden', !on);
    if (on) streak3dValue.textContent = 'x' + S.streak;
  }

  function updateZone3D() {
    let name, sub, safe = false;
    if (S.inSchool) {
      const rm = schoolRoomAt(pino.x, pino.z);
      name = rm ? rm.name : 'Corridoio';
      sub = rm ? rm.sub : '5 aule · 2 bagni · esci dall\'ingresso';
      safe = true;
    } else if (S.inHome) {
      name = 'Casa tua'; sub = 'Dormi, organizza, ricarica'; safe = true;
    } else if (S.state === 'play' && Math.hypot(pino.x - HOME3_DOOR.x, pino.z - HOME3_DOOR.z) < 2.7) {
      name = 'Casa tua'; sub = 'Premi E per entrare'; safe = true;
    } else if (S.mode === 'open') {
      const x = pino.x, z = pino.z;
      if (S.driving && S.car) { name = 'In auto · ' + S.car.def.name; sub = 'Velocità ' + Math.round(Math.hypot(S.car.vx, S.car.vz) * 3.6) + ' km/h · E per scendere'; safe = true; }
      else if (z < -9.95 && Math.abs(x) < 17.0) { name = 'Cortile della scuola'; sub = 'Passanti, vendite e risse'; safe = true; }
      else if (x > 19 && x < 38 && z < -11 && z > -38) { name = 'Parcheggio · Autosalone'; sub = 'Auto in vendita da Ruggero'; safe = true; }
      else if (Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z) < ROUNDABOUT.r + 3) { name = 'Rotatoria'; sub = 'Anello di collegamento per il viale'; safe = true; }
      else if (x > 34.5 && x < 45.5 && z <= 21) { name = 'Viale Est'; sub = 'Collega la rotatoria all\'autosalone'; safe = true; }
      else if (x > -17.2 && x < -2.2 && z > -0.2 && z < 7.8) { name = 'Parco'; sub = 'Omar vende erba vicino alla panchina'; safe = true; }
      else if (Math.hypot(x - SHOP.frontX, z - SHOP.z) < 3.4) { name = 'Shop 24H'; sub = 'Sigarette, pacchetti ed energetiche'; safe = true; }
      else if (Math.hypot(x - ELECTRO.spot.x, z - ELECTRO.spot.z) < 3.6) { name = 'ElettroPiù'; sub = 'Smartphone €100 con app incluse'; safe = true; }
      else if (Math.hypot(x - SHADY.x, z - SHADY.z) < 4.2) { name = 'Angolo nascosto'; sub = 'Tizio losco: armi e munizioni'; safe = false; }
      else if (z > -7.4 && z < -0.2) { name = 'Strada'; sub = 'Attraversa sulle strisce'; }
      else { name = 'Marciapiede'; sub = 'Cerca passanti e vendi le canne'; safe = true; }
    } else if (S.phase === 'buy') {
      name = 'Fornitore'; sub = 'Raggiungi Omar al parco';
    } else {
      const inCourt = pino.z < -9.95 && Math.abs(pino.x) < 17.0;
      if (inCourt) { name = 'Cortile della scuola'; sub = 'Vendi a tutti i clienti'; safe = true; }
      else { name = 'Scuola'; sub = 'Entra dal cancello e vendi'; }
    }
    const key = S.mode + '|' + name + '|' + sub;
    if (key === lastZone3dKey) return;
    lastZone3dKey = key;
    zone3dName.textContent = name;
    zone3dSub.textContent = sub;
    zone3dChip.classList.toggle('safe', safe);
    zone3dChip.classList.toggle('danger', !safe);
  }

  function computeTarget3D() {
    if (!S.active || S.state !== 'play' || S.pendingWin > 0) return null;
    if (S.autoOpen || S.phoneOpen || S.unboxing || S.shadyOpen || S.elecOpen || S.shopOpen) return null;
    if (S.driving) return (S.car && Math.hypot(S.car.vx, S.car.vz) <= 2.2) ? { type: 'carExit' } : { type: 'carExitSlow' };
    if (S.inSchool) {
      if (S.storageOpen || S.sleepT > 0) return null;
      if (Math.hypot(pino.x - SCH3_SPOTS.exit.x, pino.z - SCH3_SPOTS.exit.z) < SCH3_SPOTS.exit.r) return { type: 'schoolExit' };
      const gSch = nearestGroundItem3D(1.45);
      if (gSch) return { type: 'pickup', item: gSch };
      if (S.mode === 'open' && S.joints > 0) {
        const buyer = nearestSchoolBuyer3D(2.35);
        if (buyer) return { type: 'sellOpen', customer: buyer };
      }
      return null;
    }
    if (S.inHome) {
      if (S.storageOpen || S.sleepT > 0) return null;
      if (Math.hypot(pino.x - HOME3_SPOTS.exit.x, pino.z - HOME3_SPOTS.exit.z) < HOME3_SPOTS.exit.r) return { type: 'homeExit' };
      if (Math.hypot(pino.x - HOME3_SPOTS.bed.x, pino.z - HOME3_SPOTS.bed.z) < HOME3_SPOTS.bed.r) return { type: 'homeSleep' };
      if (Math.hypot(pino.x - HOME3_SPOTS.wardrobe.x, pino.z - HOME3_SPOTS.wardrobe.z) < HOME3_SPOTS.wardrobe.r) return { type: 'homeWardrobe' };
      if (Math.hypot(pino.x - HOME3_SPOTS.fridge.x, pino.z - HOME3_SPOTS.fridge.z) < HOME3_SPOTS.fridge.r) return { type: 'homeFridge' };
      const gHome = nearestGroundItem3D(1.45);
      if (gHome) return { type: 'pickup', item: gHome };
      return null;
    }
    const atDoor = Math.hypot(pino.x - HOME3_DOOR.x, pino.z - HOME3_DOOR.z) < HOME3_DOOR.r;
    const atSchool = Math.hypot(pino.x - SCH3_DOOR.x, pino.z - SCH3_DOOR.z) < SCH3_DOOR.r;
    const atAuto = Math.hypot(pino.x - AUTOSALONE.spot.x, pino.z - AUTOSALONE.spot.z) < AUTOSALONE.spot.r;
    const nearCar = S.car && Math.hypot(pino.x - S.car.x, pino.z - S.car.z) < 2.75;
    if (S.mode === 'open') {
      if (S.roll || S.koTimer > 0 || S.shopOpen || S.elecOpen) return null;
      const gOpen = nearestGroundItem3D(1.45);
      if (gOpen) return { type: 'pickup', item: gOpen };
      if (!S.carriedNpc && isToolActive()) {
        const dn = nearestDownNpc3D(2.35);
        if (dn) return { type: 'carryDown', npc: dn };
      }
      if (nearCar) return { type: 'carEnter' };
      if (atAuto) return { type: 'autosalone' };
      if (Math.hypot(pino.x - SHOP.frontX, pino.z - SHOP.z) < SHOP.radius && pino.x < 15.2) return { type: 'shop' };
      if (Math.hypot(pino.x - ELECTRO.spot.x, pino.z - ELECTRO.spot.z) < ELECTRO.spot.r) return { type: 'shopElec' };
      if (Math.hypot(pino.x - SHADY.x, pino.z - SHADY.z) < SHADY.r) return { type: 'shady' };
      const dO = Math.hypot(pino.x - SUPPLIER.x, pino.z - SUPPLIER.z);
      if (dO < 2.25) return { type: 'buyWeed' };
      if (S.joints > 0) {
        let best = null, bd = 2.35;
        for (let i = 0; i < S.npcs.length; i++) {
          const c = S.npcs[i];
          if (c.state !== 'walk') continue;
          const d = Math.hypot(c.x - pino.x, c.z - pino.z);
          if (d < bd) { bd = d; best = c; }
        }
        if (best) return { type: 'sellOpen', customer: best };
      }
      if (atSchool) return { type: 'schoolEnter' };
      if (invCount('weed') > 0) return { type: 'rollHint' };
      if (S.joints > 0 && S.highT <= 0) return { type: 'smokeHint' };
      if (atDoor) return { type: 'homeEnter' };
      return null;
    }
    const gStory = nearestGroundItem3D(1.45);
    if (gStory) return { type: 'pickup', item: gStory };
    if (nearCar) return { type: 'carEnter' };
    if (atAuto) return { type: 'autosalone' };
    if (S.phase === 'buy') {
      const d = Math.hypot(pino.x - SUPPLIER.x, pino.z - SUPPLIER.z);
      if (d < 2.25) return { type: 'buy' };
      if (atSchool) return { type: 'schoolEnter' };
      return atDoor ? { type: 'homeEnter' } : null;
    }
    let best = null, bd = 2.35;
    for (let i = 0; i < S.customers.length; i++) {
      const c = S.customers[i];
      if (c.state !== 'active') continue;
      const d = Math.hypot(c.x - pino.x, c.z - pino.z);
      if (d < bd) { bd = d; best = c; }
    }
    if (best) return { type: 'sell', customer: best };
    if (atSchool) return { type: 'schoolEnter' };
    return atDoor ? { type: 'homeEnter' } : null;
  }

  function updatePrompt3D() {
    let key = '', html = '';
    if (S.state === 'play' && S.pendingWin <= 0 && S.target) {
      const tgt = S.target;
      if (tgt.type === 'carExit') {
        key = 'carExit';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Scendi dall\'auto</span><span class="prompt-sub">L\'auto resta parcheggiata qui</span></span>';
      } else if (tgt.type === 'carExitSlow') {
        key = 'carExitSlow';
        html = '<span class="prompt-info">!</span><span class="prompt-text"><span class="prompt-label">Frena per scendere</span><span class="prompt-sub">Premi S o Spazio</span></span>';
      } else if (tgt.type === 'carEnter') {
        key = 'carEnter';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Sali sulla ' + S.car.def.name + '</span><span class="prompt-sub">W A S D guida · Spazio freno a mano · H clacson</span></span>';
      } else if (tgt.type === 'autosalone') {
        key = 'autosalone';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Autosalone di Ruggero</span><span class="prompt-sub">Compra un\'auto · 4 modelli</span></span>';
      } else if (tgt.type === 'schoolEnter') {
        key = 'schoolEnter';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Entra a scuola</span><span class="prompt-sub">5 aule · professori e alunni · 2 bagni</span></span>';
      } else if (tgt.type === 'schoolExit') {
        key = 'schoolExit';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Esci dalla scuola</span><span class="prompt-sub">Torna in cortile</span></span>';
      } else if (tgt.type === 'homeEnter') {
        key = 'homeEnter';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Entra in casa</span><span class="prompt-sub">Dormi, armadio, frigo</span></span>';
      } else if (tgt.type === 'homeExit') {
        key = 'homeExit';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Esci di casa</span><span class="prompt-sub">Torna in strada</span></span>';
      } else if (tgt.type === 'homeSleep') {
        key = 'homeSleep';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Dormi nel letto</span><span class="prompt-sub">Riposati, rifornisci il frigo, salva</span></span>';
      } else if (tgt.type === 'homeWardrobe') {
        key = 'homeWardrobe';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Organizza l\'armadio</span><span class="prompt-sub">' + (S.mode === 'open' ? 'Sposta le canne tra zaino e armadio' : 'Sposta le bustine tra zaino e armadio') + '</span></span>';
      } else if (tgt.type === 'homeFridge') {
        if (S.mode === 'open') {
          if (S.fridgeReady) {
            key = 'homeFridge|ok';
            html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Bevi un\'energetica dal frigo</span><span class="prompt-sub">Una per riposo · +50 vita</span></span>';
          } else {
            key = 'homeFridge|empty';
            html = '<span class="prompt-info">!</span><span class="prompt-text"><span class="prompt-label">Frigo vuoto</span><span class="prompt-sub">Dormi nel letto per rifornirlo</span></span>';
          }
        } else {
          key = 'homeFridge|story';
          html = '<span class="prompt-info">i</span><span class="prompt-text"><span class="prompt-label">Frigo pieno</span><span class="prompt-sub">L\'energetica ti serve in Open World</span></span>';
        }
      } else if (tgt.type === 'pickup') {
        key = 'pickup|' + tgt.item.id + '|' + tgt.item.kind + '|' + tgt.item.n;
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Raccogli ' + invLabel(tgt.item.kind, tgt.item.n) + '</span><span class="prompt-sub">Lo metti nello zaino (5 slot)</span></span>';
      } else if (tgt.type === 'buy') {
        key = 'buy';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Compra da Omar</span><span class="prompt-sub">6 bustine · paghi €20</span></span>';
      } else if (tgt.type === 'sell') {
        key = 'sell|' + tgt.customer.id + '|' + tgt.customer.offer;
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Vendi a ' + tgt.customer.name + '</span></span><span class="prompt-bonus">+€' + tgt.customer.offer + '</span>';
      } else if (tgt.type === 'buyWeed') {
        const weedN = invCount('weed');
        if (S.money >= WEED_PRICE && weedN < MAX_WEED && invCanAdd('weed', 1)) {
          key = 'buyWeed|ok';
          html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Compra erba da Omar</span><span class="prompt-sub">1 porzione · €' + WEED_PRICE + ' · va nello zaino, poi rollala con R</span></span>';
        } else {
          key = 'buyWeed|no|' + (weedN >= MAX_WEED ? 'full' : (!invCanAdd('weed', 1) ? 'slots' : 'cash'));
          let msg, sub;
          if (weedN >= MAX_WEED) { msg = 'Hai già ' + weedN + ' porzioni d\'erba'; sub = 'Rollale con R e vendile'; }
          else if (!invCanAdd('weed', 1)) { msg = 'Zaino pieno'; sub = 'Usa Q o posa qualcosa a terra con X'; }
          else { msg = 'Ti servono €' + WEED_PRICE; sub = 'Vendi una canna a un passante'; }
          html = '<span class="prompt-info">!</span><span class="prompt-text"><span class="prompt-label">' + msg + '</span><span class="prompt-sub">' + sub + '</span></span>';
        }
      } else if (tgt.type === 'shop') {
        key = 'shop';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Shop 24H di Nadia</span><span class="prompt-sub">Sigarette · pacchetto · energetica</span></span>';
      } else if (tgt.type === 'shopElec') {
        const havePhone = invCount('phone') > 0;
        key = 'shopElec';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">ElettroPiù · negozio di elettronica</span><span class="prompt-sub">' + (havePhone ? 'Hai già lo smartphone' : 'Smartphone €' + ELECTRO.phonePrice + ' · Fotocamera, Note, Mappe, Musica') + '</span></span>';
      } else if (tgt.type === 'shady') {
        key = 'shady';
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Tizio losco · armi e munizioni</span><span class="prompt-sub">Pistola €30 · Revolver €45 · Fucile €65 · colpi solo qui</span></span>';
      } else if (tgt.type === 'smokeHint') {
        key = 'smokeHint|' + S.joints + '|' + (isToolActive() ? 'tool' : 'free');
        html = isToolActive()
          ? '<span class="prompt-info">i</span><span class="prompt-text"><span class="prompt-label">Fuma una canna</span><span class="prompt-sub">Slot 1 attivo: G trasporta i corpi. Scegli lo slot canne (2-5) per fumare</span></span>'
          : '<kbd>G</kbd><span class="prompt-text"><span class="prompt-label">Fuma una canna</span><span class="prompt-sub">Sballo ' + JOINT_HIGH_DUR + 's · offerte +€' + JOINT_BONUS + ' · i colpi fanno meno male</span></span>';
      } else if (tgt.type === 'sellOpen') {
        key = 'sellOpen|' + tgt.customer.id + '|' + openOffer(tgt.customer);
        html = '<kbd>E</kbd><span class="prompt-text"><span class="prompt-label">Vendi una canna a ' + tgt.customer.name + '</span>' + (S.highT > 0 ? '<span class="prompt-sub">Prezzo sballato: +€' + JOINT_BONUS + '</span>' : '') + '</span><span class="prompt-bonus">+€' + openOffer(tgt.customer) + '</span>';
      } else if (tgt.type === 'rollHint') {
        key = 'rollHint|' + invCount('weed') + '|' + (isToolActive() ? 'tool' : 'free');
        html = isToolActive()
          ? '<span class="prompt-info">i</span><span class="prompt-text"><span class="prompt-label">Rolla una canna</span><span class="prompt-sub">Slot 1 attivo: R è il colpo destro. Scegli lo slot con l\'erba (2-5) per rollare</span></span>'
          : '<kbd>R</kbd><span class="prompt-text"><span class="prompt-label">Rolla una canna</span><span class="prompt-sub">Erba x' + invCount('weed') + ' · resti fermo mentre rolli</span></span>';
      } else if (tgt.type === 'carryDown') {
        const dn = tgt.npc;
        key = 'carryDown|' + dn.id + '|' + Math.ceil(Math.max(0, dn.downT));
        html = '<kbd>G</kbd><span class="prompt-text"><span class="prompt-label">Trasporta ' + dn.name + '</span><span class="prompt-sub">Svenuto · si rialza tra ' + Math.ceil(Math.max(0, dn.downT)) + 's · premi G per caricarlo</span></span>';
      }
    }
    if (key === lastPrompt3dKey) return;
    lastPrompt3dKey = key;
    if (!key) { prompt3d.classList.add('hidden'); prompt3d.innerHTML = ''; prompt3d.dataset.g = ''; }
    else { prompt3d.innerHTML = html; prompt3d.classList.remove('hidden'); prompt3d.classList.toggle('disabled', html.indexOf('<kbd>') < 0); prompt3d.dataset.g = key.indexOf('carryDown') === 0 ? '1' : ''; }
  }

  /* ---------- CLIENTI ---------- */
  function usedNames3() {
    const out = [];
    for (let i = 0; i < S.customers.length; i++) out.push(S.customers[i].name);
    return out;
  }
  function freeSpot3() {
    for (let i = 0; i < SPOTS3.length; i++) {
      let used = false;
      for (let k = 0; k < S.customers.length; k++) {
        const c = S.customers[k];
        if (c.spot === i && (c.state === 'active' || c.state === 'arriving')) { used = true; break; }
      }
      if (!used) return i;
    }
    return -1;
  }

  function spawnCustomer3D(spotIndex, initial) {
    if (spotIndex == null || spotIndex < 0) spotIndex = freeSpot3();
    if (spotIndex < 0) return null;
    const used = usedNames3();
    const freeNames = NAMES3.filter(n => used.indexOf(n) < 0);
    const name = freeNames.length ? pick(freeNames) : pick(NAMES3);
    const hoodie = pick(HOODIES3);
    const style = pick(['short', 'short', 'long', 'cap', 'beanie', 'bun']);
    const scale = rand(0.9, 0.96);
    const person = createPerson({
      skin: pick(SKINS3), shirt: hoodie.main, shirtDark: hoodie.dark, sleeve: 'long',
      pants: pick(['#27324a', '#2c2f3a', '#3b3346', '#263b3a']),
      shoes: pick(['#e9e5dc', '#d8d4cc', '#2a2d33', '#c8c2b8']), sole: '#cfc9bd',
      hair: pick(HAIRS3), style: style, capColor: pick(CAPS3), hood: true, backpack: true,
      backpackColor: pick(['#2f3a48', '#3c2f44', '#243b36', '#4a3a2c']), scale: scale
    });
    const spot = SPOTS3[spotIndex];
    let offer = MIN_OFFER + Math.floor(Math.random() * (MAX_OFFER - MIN_OFFER + 1));
    const special = Math.random() < 0.16 ? 'generoso' : null;
    if (special) offer += 5;
    let sx, sz, yaw;
    if (initial) { sx = spot.x; sz = spot.z; yaw = 0; }
    else { sx = GATE.x; sz = GATE.outZ; yaw = Math.PI; }
    person.root.position.set(sx, person.baseY, sz);
    person.root.rotation.y = yaw;
    scene.add(person.root);

    const tagEl = document.createElement('div');
    tagEl.className = 'tag3d customer is-hidden' + (special ? ' generoso' : '');
    tagEl.innerHTML = '<span class="tag-dot"></span><span class="price">€' + offer + '</span><span class="tag-who">' + name + '</span>' + (special ? '<span class="tag-star">★</span>' : '');
    tagsEl.appendChild(tagEl);

    const c = {
      id: S.nextId++, name: name, offer: offer, special: special, person: person, root: person.root, tagEl: tagEl,
      state: initial ? 'active' : 'arriving', x: sx, z: sz, yaw: yaw, spot: spotIndex,
      wps: initial ? [] : [{ x: GATE.x, z: GATE.z }, { x: spot.x, z: spot.z }], wp: 0, tagY: 2.04
    };
    S.customers.push(c);
    updateHud3D();
    return c;
  }

  function removeCustomer3D(c) {
    if (c.root) scene.remove(c.root);
    if (c.tagEl && c.tagEl.parentNode) c.tagEl.parentNode.removeChild(c.tagEl);
    const i = S.customers.indexOf(c);
    if (i >= 0) S.customers.splice(i, 1);
  }

  function updateCustomers3D(dt) {
    for (let i = S.customers.length - 1; i >= 0; i--) {
      const c = S.customers[i];
      if (c.state === 'active') {
        const dx = pino.x - c.x, dz = pino.z - c.z;
        if (dx * dx + dz * dz < 30) c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-5 * dt));
        c.root.position.x = c.x; c.root.position.z = c.z; c.root.rotation.y = c.yaw;
        animatePerson(c.person, dt, false);
      } else {
        let rem = dt;
        while (rem > 0 && c.wp < c.wps.length) {
          const w = c.wps[c.wp];
          const dx = w.x - c.x, dz = w.z - c.z, dist = Math.hypot(dx, dz);
          const step = NPC_SPEED * rem;
          if (dist <= step + 0.0001) {
            c.x = w.x; c.z = w.z; c.wp++; rem -= dist / NPC_SPEED;
          } else {
            c.x += dx / dist * step; c.z += dz / dist * step;
            c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
            rem = 0;
          }
        }
        c.root.position.x = c.x; c.root.position.z = c.z; c.root.rotation.y = c.yaw;
        if (c.wp >= c.wps.length) {
          if (c.state === 'arriving') {
            c.state = 'active'; c.wp = 0; c.wps = []; c.yaw = 0;
            c.root.rotation.y = 0;
            animatePerson(c.person, dt, false);
            updateHud3D();
          } else {
            removeCustomer3D(c); updateHud3D();
            continue;
          }
        } else {
          animatePerson(c.person, dt, true);
        }
      }
    }

    if (S.phase === 'sell' && S.state === 'play' && S.stock > 0 && S.spawnTimer > 0) {
      S.spawnTimer -= dt;
      if (S.spawnTimer <= 0) {
        let busy = 0;
        for (let i = 0; i < S.customers.length; i++) if (S.customers[i].state === 'active' || S.customers[i].state === 'arriving') busy++;
        if (busy < CUSTOMER_CAP) {
          const spot = freeSpot3();
          if (spot >= 0) spawnCustomer3D(spot, false);
        }
        S.spawnTimer = 0;
      }
    }
  }

  /* ---------- OPEN WORLD: PASSANTI, PUGNI, ROLLING ---------- */
  function openLanePoint(lane, t) {
    return { x: lerp(lane.a.x, lane.b.x, t), z: lerp(lane.a.z, lane.b.z, t) };
  }

  // Con lo sballo attivo i passanti offrono €JOINT_BONUS in più
  function openOffer(c) { return c.offer + (S.highT > 0 ? JOINT_BONUS : 0); }

  function refreshNpcTag(c) {
    if (!c.tagEl) return;
    let cls = 'tag3d customer is-hidden', html;
    if (c.state === 'dead') {
      cls = 'tag3d down is-hidden';
      html = '<span class="tag-who">💀 ' + c.name + ' · eliminato</span>';
    } else if (c.state === 'angry') {
      cls = 'tag3d customer angry is-hidden';
      html = '<span class="tag-who">' + c.name + '</span><span class="price">HP ' + Math.max(0, c.hp) + '</span><span class="tag-star">!</span>';
    } else if (c.state === 'down') {
      const left = Math.max(0, c.downT || 0);
      const pct = clamp(left / (c.downMax || KO_DURATION) * 100, 0, 100);
      cls = 'tag3d down is-hidden' + (c.carried ? ' carried' : '');
      html = '<span class="tag-who">💤 ' + c.name + ' · ' + (c.carried ? 'in spalla' : 'svenuto') + ' ' + Math.ceil(left) + 's</span>' +
        '<span class="ko-bar" aria-hidden="true"><i style="width:' + pct.toFixed(0) + '%"></i></span>';
    } else if (S.joints > 0) {
      cls = 'tag3d customer is-hidden' + (c.special === 'generoso' ? ' generoso' : '');
      html = '<span class="tag-dot"></span><span class="price">€' + openOffer(c) + '</span><span class="tag-who">' + c.name + '</span>' + (c.special === 'generoso' ? '<span class="tag-star">★</span>' : '');
    } else {
      html = '<span class="tag-who">' + c.name + '</span>';
    }
    c.tagEl.className = cls;
    c.tagEl.innerHTML = html;
  }

  function rollBuyerOffer(c) {
    let offer = 12 + Math.floor(Math.random() * 10);
    c.special = Math.random() < 0.2 ? 'generoso' : null;
    if (c.special) offer += 5;
    c.offer = offer;
  }

  function refreshBuyerTag(c) {
    if (!c.tagEl) return;
    let cls = 'tag3d customer is-hidden', html = '';
    if (c.state === 'idle') {
      if (S.joints > 0) {
        cls = 'tag3d customer is-hidden' + (c.special === 'generoso' ? ' generoso' : '');
        html = '<span class="tag-dot"></span><span class="price">€' + openOffer(c) + '</span><span class="tag-who">' + c.name + '</span>' + (c.special === 'generoso' ? '<span class="tag-star">★</span>' : '');
      } else {
        html = '<span class="tag-who">' + c.name + '</span>';
      }
    }
    c.tagEl.className = cls;
    c.tagEl.innerHTML = html;
  }

  function nearestSchoolBuyer3D(radius) {
    let best = null, bd = radius;
    for (let i = 0; i < schoolBuyers.length; i++) {
      const c = schoolBuyers[i];
      if (c.state !== 'idle') continue;
      const d = Math.hypot(c.x - pino.x, c.z - pino.z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function resetSchoolBuyers3D() {
    for (let i = 0; i < schoolBuyers.length; i++) {
      const c = schoolBuyers[i];
      c.x = c.homeX; c.z = c.homeZ; c.yaw = c.homeYaw; c.state = 'idle'; c.respawnT = 0;
      c.root.position.set(c.x, c.person.baseY, c.z);
      c.root.rotation.set(0, c.yaw, 0);
      c.root.visible = true;
      rollBuyerOffer(c);
      refreshBuyerTag(c);
    }
  }

  function refreshAllNpcTags() {
    for (let i = 0; i < S.npcs.length; i++) if (S.npcs[i].state === 'walk') refreshNpcTag(S.npcs[i]);
    for (let i = 0; i < schoolBuyers.length; i++) refreshBuyerTag(schoolBuyers[i]);
  }

  function spawnNpc3D() {
    if (S.npcs.length >= OPEN_NPC_CAP || !S.active) return null;
    const lane = pick(OPEN_LANES);
    const used = S.npcs.map((n) => n.name);
    const pool = OPEN_NAMES.filter((n) => used.indexOf(n) < 0);
    const name = pool.length ? pick(pool) : pick(OPEN_NAMES);
    const hoodie = pick(HOODIES3);
    const style = pick(['short', 'short', 'long', 'cap', 'beanie', 'bun']);
    const person = createPerson({
      skin: pick(SKINS3), shirt: hoodie.main, shirtDark: hoodie.dark, sleeve: 'long',
      pants: pick(['#27324a', '#2c2f3a', '#3b3346', '#263b3a']),
      shoes: pick(['#e9e5dc', '#d8d4cc', '#2a2d33', '#c8c2b8']), sole: '#cfc9bd',
      hair: pick(HAIRS3), style: style, capColor: pick(CAPS3), hood: Math.random() < 0.6,
      backpack: Math.random() < 0.4, backpackColor: pick(['#2f3a48', '#3c2f44', '#243b36', '#4a3a2c']), scale: rand(0.9, 0.97)
    });
    const pos = openLanePoint(lane, rand(0.06, 0.94));
    const dir = Math.random() < 0.5 ? 1 : -1;
    const end = dir > 0 ? lane.b : lane.a;
    let offer = 13 + Math.floor(Math.random() * 10);
    const special = Math.random() < 0.16 ? 'generoso' : null;
    if (special) offer += 6;
    const yaw = Math.atan2(end.x - pos.x, end.z - pos.z);
    person.root.position.set(pos.x, person.baseY, pos.z);
    person.root.rotation.y = yaw;
    scene.add(person.root);
    const tagEl = document.createElement('div');
    tagEl.className = 'tag3d customer is-hidden';
    tagsEl.appendChild(tagEl);
    const c = {
      id: S.nextNpcId++, name: name, offer: offer, special: special, person: person, root: person.root, tagEl: tagEl,
      state: 'walk', x: pos.x, z: pos.z, yaw: yaw, lane: lane, dir: dir, speed: rand(1.3, 1.9),
      hp: 3, maxHp: 3, hitT: 0, hitSide: 1, downT: 0, downMax: KO_DURATION, carried: false, downSec: -1, attackCd: 0, angryT: 0, fleeT: 0, tagY: 2.04
    };
    refreshNpcTag(c);
    S.npcs.push(c);
    return c;
  }

  function disposePerson3D(root) {
    if (!root) return;
    root.traverse((o) => {
      if (o.isMesh) {
        if (o.geometry && o.geometry.dispose) o.geometry.dispose();
        const m = o.material;
        if (m) {
          if (Array.isArray(m)) m.forEach((mm) => { if (mm && mm.dispose) mm.dispose(); });
          else if (m.dispose) m.dispose();
        }
      }
    });
  }

  function removeNpc3D(c) {
    if (!c) return;
    if (c.root) { scene.remove(c.root); disposePerson3D(c.root); }
    if (c.tagEl && c.tagEl.parentNode) c.tagEl.parentNode.removeChild(c.tagEl);
    const i = S.npcs.indexOf(c);
    if (i >= 0) S.npcs.splice(i, 1);
  }

  function updateNpcs3D(dt) {
    const open = S.mode === 'open';
    for (let i = S.npcs.length - 1; i >= 0; i--) {
      const c = S.npcs[i];
      if (c.state === 'walk') {
        const end = c.dir > 0 ? c.lane.b : c.lane.a;
        const dx = end.x - c.x, dz = end.z - c.z, dist = Math.hypot(dx, dz);
        const step = c.speed * dt;
        if (dist <= step + 0.001) c.dir *= -1;
        else {
          c.x += dx / dist * step; c.z += dz / dist * step;
          c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-8 * dt));
        }
        c.root.position.set(c.x, c.person.baseY, c.z);
        c.root.rotation.set(0, c.yaw, 0);
        animatePerson(c.person, dt, true);
      } else if (c.state === 'angry') {
        c.attackCd -= dt;
        const dx = pino.x - c.x, dz = pino.z - c.z, dist = Math.hypot(dx, dz) || 0.001;
        c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-9 * dt));
        if (dist > 1.25) {
          const step = 2.7 * dt;
          const nx = c.x + dx / dist * step, nz = c.z + dz / dist * step;
          if (!blocked3D(nx, nz)) { c.x = nx; c.z = nz; }
          animatePerson(c.person, dt, true);
          c.angryT += dt;
          if (c.angryT > 5 && dist > 8) {
            c.state = 'walk'; c.hp = c.maxHp; c.angryT = 0; c.root.rotation.z = 0;
            refreshNpcTag(c); updateHud3D();
          }
        } else {
          animatePerson(c.person, dt, false);
          if (c.attackCd <= 0 && S.koTimer <= 0 && !S.roll) { npcAttack(c); c.attackCd = rand(0.95, 1.3); }
        }
        if (c.hitT > 0) {
          c.hitT -= dt;
          const k = Math.max(0, c.hitT / 0.28);
          c.root.rotation.z = Math.sin(k * Math.PI) * 0.24 * (c.hitSide || 1);
        } else c.root.rotation.z = 0;
        c.root.position.set(c.x, c.person.baseY, c.z);
        c.root.rotation.y = c.yaw;
      } else if (c.state === 'dead') {
        c.deadT -= dt;
        const k = 1 - Math.exp(-10 * dt);
        c.root.rotation.x = lerp(c.root.rotation.x, -1.5, k);
        c.root.rotation.z = lerp(c.root.rotation.z, 0, k);
        c.root.rotation.y = c.yaw;
        c.root.position.y = lerp(c.root.position.y, c.person.baseY + 0.24, k);
        c.root.position.x = c.x; c.root.position.z = c.z;
        if (c.deadT <= 0) { removeNpc3D(c); updateHud3D(); continue; }
      } else if (c.state === 'down') {
        // Timer di svenimento in tempo di gioco (15s). In pausa non scorre.
        c.downT -= dt;
        if (c.carried) {
          positionCarried3D(c, dt);
        } else {
          const k = 1 - Math.exp(-10 * dt);
          c.root.rotation.x = lerp(c.root.rotation.x, -1.32, k);
          c.root.rotation.z = lerp(c.root.rotation.z, 0, k);
          c.root.rotation.y = c.yaw;
          c.root.position.y = lerp(c.root.position.y, c.person.baseY + 0.26, k);
          c.root.position.x = c.x; c.root.position.z = c.z;
        }
        const sec = Math.ceil(Math.max(0, c.downT));
        if (sec !== c.downSec) { c.downSec = sec; refreshNpcTag(c); }
        if (c.downT <= 0) {
          if (c.carried) {
            releaseCarried3D(c, true, true);
          } else {
            wakeNpc3D(c);
          }
          updateHud3D();
          S.target = computeTarget3D(); updatePrompt3D();
        }
      } else if (c.state === 'flee') {
        c.fleeT -= dt;
        const dx = c.x - pino.x, dz = c.z - pino.z, dist = Math.hypot(dx, dz) || 1;
        const nx = c.x + dx / dist * 3.4 * dt, nz = c.z + dz / dist * 3.4 * dt;
        if (!blocked3D(nx, nz)) { c.x = nx; c.z = nz; }
        c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        c.root.position.set(c.x, c.person.baseY, c.z);
        c.root.rotation.set(0, c.yaw, 0);
        animatePerson(c.person, dt, true);
        if (c.fleeT <= 0 || c.x < BOUNDS.minX + 0.5 || c.x > BOUNDS.maxX - 0.5 || c.z < BOUNDS.minZ + 0.5 || c.z > BOUNDS.maxZ - 0.5) {
          removeNpc3D(c); updateHud3D(); continue;
        }
      }
    }
    if (open && S.state === 'play' && !S.roll && S.koTimer <= 0) {
      S.npcTimer -= dt;
      if (S.npcTimer <= 0) {
        let walking = 0;
        for (let i = 0; i < S.npcs.length; i++) if (S.npcs[i].state === 'walk') walking++;
        if (walking < OPEN_NPC_CAP - 1) { spawnNpc3D(); updateHud3D(); }
        S.npcTimer = rand(1.8, 3.2);
      }
    }
  }

  function npcAttack(c) {
    if (S.koTimer > 0) return;
    let dmg = Math.floor(rand(7, 12));
    if (S.highT > 0) dmg = Math.max(2, Math.round(dmg * 0.5)); // sballo: i colpi fanno meno male
    S.hp = Math.max(0, S.hp - dmg);
    S.hurtT = 3;
    float3d(pino.x, 2.05, pino.z, '-' + dmg, '#ff7a6b');
    if (window.sfx) window.sfx('deny');
    const dx = pino.x - c.x, dz = pino.z - c.z, dist = Math.hypot(dx, dz) || 1;
    const nx = pino.x + dx / dist * 0.38, nz = pino.z + dz / dist * 0.38;
    if (!blocked3D(nx, nz)) { pino.x = nx; pino.z = nz; }
    updateHpUi();
    if (S.hp <= 0) koPino();
  }

  function koPino() {
    if (S.carriedNpc) releaseCarried3D(S.carriedNpc, false, true);
    S.koTimer = 1.5;
    S.roll = null;
    if (roll3d) roll3d.classList.add('hidden');
    if (rollProp) rollProp.visible = false;
    stopSmoking3D();
    closeShop3D();
    S.reload = null; S.shot = null;
    hideShotFx3D();
    S.wanted = 0; S.chased = false; S.alertT = 0;
    const fine = Math.min(S.money, 12);
    S.money -= fine;
    if (window.sfx) window.sfx('caught');
    toast3d('Ti hanno steso! Perdi €' + fine + ' e torni al parco.', 'warn', 3600);
    for (let i = 0; i < S.npcs.length; i++) {
      const c = S.npcs[i];
      if (c.state === 'angry') { c.state = 'walk'; c.hp = c.maxHp; c.angryT = 0; c.root.rotation.z = 0; refreshNpcTag(c); }
    }
    for (let i = 0; i < S.cops.length; i++) {
      const c = S.cops[i];
      if (c.state === 'chase') { c.state = 'return'; refreshCopTag(c); }
    }
    input.clear();
    hidePrompt3D();
    updateHud3D();
  }

  /* ---------- SMISTAMENTO CONTROLLI (slot 1 attivo = tool corpo a corpo/trasporto) ---------- */
  function actionQ3D() { if (isToolActive()) kickLeft3D(); else useSlot3D(); }
  function actionR3D() { if (isToolActive()) rightStrike3D(); else if (selectedWeapon()) reloadWeapon3D(); else roll3D(); }
  function actionG3D() { if (isToolActive()) carryToggle3D(); else smoke3D('joint'); }
  // Tasto grande Azione su mobile: usa l'oggetto selezionato (sigaretta, canna,
  // e-cig, energetica, erba) oppure fa l'azione E (compra, vendi, entra, rolla se hai erba...).
  function actionSmart3D() {
    if (!S.active || S.state !== 'play') return;
    ensureToolSlot();
    const it = S.inv[S.invSel];
    if (it && it.kind !== TOOL_KIND) { useSlot3D(); return; }
    action3D();
  }

  /* ---------- CORPO A CORPO (SLOT 1): PUGNO, CALCIO, COLPO DESTRO ---------- */
  function strike3D(type) {
    if (!S.active || S.state !== 'play' || S.pendingWin > 0) return;
    if (S.driving || S.autoOpen) return;
    if (S.mode !== 'open') {
      toast3d('I colpi si usano nella modalità 3D Open World.', 'info', 2200);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (S.roll || S.koTimer > 0 || S.punch || S.shopOpen || S.storageOpen || S.sleepT > 0 || S.shot || S.reload) return;
    if (S.smoke && S.smoke.t < SMOKE_ANIM_DUR) return;
    if (S.vape && S.vape.t < 0.75) return;
    S.punch = { t: 0, hitDone: false, side: Math.random() < 0.5 ? -1 : 1, type: type || 'punch' };
    if (window.sfx) window.sfx('click');
  }
  function punch3D() { strike3D('punch'); }
  function rightStrike3D() { strike3D('right'); }
  function kickLeft3D() { strike3D('kick'); }

  function updatePunch3D(dt) {
    const q = S.punch;
    if (!q) return;
    q.t += dt;
    const kind = q.type || 'punch';
    const dur = kind === 'kick' ? PUNCH_DUR * 1.15 : kind === 'right' ? PUNCH_DUR * 1.2 : PUNCH_DUR;
    const ph = clamp(q.t / dur, 0, 1);
    const swing = Math.sin(Math.PI * Math.min(1, ph * 1.15));
    if (kind === 'kick') {
      pino.leftLeg.rotation.x = -1.5 * swing;
      pino.rightLeg.rotation.x = 0.22 * swing;
      pino.leftArm.rotation.x = 0.65 * swing;
      pino.rightArm.rotation.x = 0.65 * swing;
      pino.leftArm.rotation.z = -0.25 * swing;
      pino.rightArm.rotation.z = 0.25 * swing;
      pino.root.rotation.y = pino.yaw - 0.18 * swing;
    } else if (kind === 'right') {
      pino.rightArm.rotation.x = -2.2 * swing;
      pino.rightArm.rotation.z = 0.07 + 0.35 * swing;
      pino.rightArm.rotation.y = -0.45 * swing;
      pino.leftArm.rotation.x = -0.85 * swing;
      pino.leftArm.rotation.z = -0.07 - 0.3 * swing;
      pino.root.rotation.y = pino.yaw - 0.38 * swing;
    } else {
      pino.rightArm.rotation.x = -2.05 * swing;
      pino.rightArm.rotation.z = 0.07 + 0.25 * swing;
      pino.leftArm.rotation.x = -0.35 * swing;
      pino.root.rotation.y = pino.yaw + 0.32 * swing;
    }
    if (!q.hitDone && ph >= (kind === 'kick' ? 0.4 : 0.32)) { q.hitDone = true; doPunchHit(kind); }
    if (ph >= 1) {
      S.punch = null;
      pino.root.rotation.y = pino.yaw;
      pino.rightArm.rotation.set(0, 0, 0.07);
      pino.leftArm.rotation.set(0, 0, -0.07);
      pino.leftLeg.rotation.x = 0; pino.rightLeg.rotation.x = 0;
    }
  }

  function doPunchHit(type) {
    const kind = type || 'punch';
    const power = kind === 'right' ? 2 : 1;
    const range = kind === 'kick' ? 2.3 : kind === 'right' ? 2.15 : 2.0;
    const minDot = kind === 'punch' ? 0.25 : 0.15;
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw);
    let best = null, bd = 1e9;
    for (let i = 0; i < S.npcs.length; i++) {
      const c = S.npcs[i];
      if (c.state !== 'walk' && c.state !== 'angry') continue;
      const dx = c.x - pino.x, dz = c.z - pino.z, d = Math.hypot(dx, dz);
      if (d > range) continue;
      const dot = (dx * fx + dz * fz) / (d || 1);
      if (d > 0.6 && dot < minDot) continue;
      if (d < bd) { bd = d; best = c; }
    }
    if (!best) return;
    best.hp -= power;
    best.hitT = 0.28;
    best.hitSide = (Math.sin(best.yaw - pino.yaw) >= 0 ? -1 : 1);
    const hitLabel = kind === 'kick' ? 'CALCIO!' : kind === 'right' ? 'BOOM!' : 'POW!';
    float3d(best.x, 2.0, best.z, hitLabel, '#ffe26b');
    alertPolice(best.hp <= 1 ? 46 : 26, best.x, best.z, 7.5);
    const dx = best.x - pino.x, dz = best.z - pino.z, d = Math.hypot(dx, dz) || 1;
    const kb = kind === 'right' ? 0.8 : 0.5;
    const nx = best.x + dx / d * kb, nz = best.z + dz / d * kb;
    if (!blocked3D(nx, nz)) { best.x = nx; best.z = nz; }
    if (best.hp <= 0) {
      knockDownNpc3D(best);
    } else {
      best.state = 'angry'; best.angryT = 0; best.attackCd = rand(0.7, 1.1);
      if (Math.random() < 0.55) toast3d(best.name + ': «Ma sei matto?!»', 'warn', 1900);
    }
    refreshNpcTag(best);
    updateHud3D();
    updateToolUi3D();
    S.target = computeTarget3D(); updatePrompt3D();
  }

  function knockDownNpc3D(best) {
    if (!best || best.state === 'down') return;
    best.state = 'down';
    best.downT = KO_DURATION; best.downMax = KO_DURATION; best.downSec = -1;
    best.carried = false; best.attackCd = 0; best.hitT = 0;
    best.root.rotation.set(0, best.yaw, 0);
    const drop = 3 + Math.floor(Math.random() * 5);
    S.money += drop; S.knockouts += 1;
    float3d(best.x, 1.8, best.z, '+€' + drop, '#8ff0b2');
    toast3d(best.name + ' è svenuto per 15s! Con lo slot 1 attivo premi G vicino a lui per trasportarlo.', 'good', 3200);
    if (window.sfx) window.sfx('streak');
    if (window.GameMeta) window.GameMeta.unlock('ko1');
    for (let i = 0; i < S.npcs.length; i++) {
      const o = S.npcs[i];
      if (o !== best && o.state === 'walk' && Math.hypot(o.x - best.x, o.z - best.z) < 5.5 && Math.random() < 0.6) {
        o.state = 'flee'; o.fleeT = 2.6; refreshNpcTag(o);
      }
    }
  }

  function wakeNpc3D(c) {
    if (!c) return;
    c.state = 'walk'; c.hp = c.maxHp; c.downT = 0; c.downSec = -1; c.carried = false; c.angryT = 0; c.fleeT = 0;
    if (S.carriedNpc === c) S.carriedNpc = null;
    resetPose(c.person);
    c.root.position.set(c.x, c.person.baseY, c.z);
    c.root.rotation.set(0, c.yaw, 0);
    refreshNpcTag(c);
    updateToolUi3D();
  }

  /* ---------- TRASPORTO CORPI SVENUTI (SLOT 1 + G) ---------- */
  function nearestDownNpc3D(radius) {
    let best = null, bd = radius;
    for (let i = 0; i < S.npcs.length; i++) {
      const c = S.npcs[i];
      if (!c || c.state !== 'down' || c.carried) continue;
      const d = Math.hypot(c.x - pino.x, c.z - pino.z);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  function positionCarried3D(c, dt) {
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw);
    const rx = Math.cos(pino.yaw), rz = -Math.sin(pino.yaw);
    const tx = pino.x + fx * 0.05 - rx * 0.3;
    const tz = pino.z + fz * 0.05 - rz * 0.3;
    const k = 1 - Math.exp(-14 * dt);
    c.x = tx; c.z = tz;
    animatePerson(c.person, dt, false);
    c.root.position.x = lerp(c.root.position.x, tx, k);
    c.root.position.z = lerp(c.root.position.z, tz, k);
    c.root.position.y = lerp(c.root.position.y, pino.baseY + 1.0 + Math.sin(S.t * 9) * 0.018, k);
    c.root.rotation.x = lerp(c.root.rotation.x, -1.52, k);
    c.root.rotation.y = pino.yaw;
    c.root.rotation.z = lerp(c.root.rotation.z, 0.2, k);
  }
  function carryToggle3D() {
    if (!S.active || S.state !== 'play' || S.pendingWin > 0) return;
    if (S.driving || S.autoOpen || S.shopOpen || S.storageOpen || S.sleepT > 0 || S.roll || S.koTimer > 0 || S.punch) return;
    if (S.mode !== 'open' || !isToolActive()) return;
    if (S.carriedNpc) { releaseCarried3D(S.carriedNpc, false, true); return; }
    const c = nearestDownNpc3D(2.35);
    if (!c) {
      toast3d('Nessun corpo svenuto qui vicino. Metti KO un passante con i pugni.', 'info', 2200);
      if (window.sfx) window.sfx('deny');
      return;
    }
    c.carried = true;
    c.attackCd = 0; c.hitT = 0;
    S.carriedNpc = c;
    if (window.sfx) window.sfx('restock');
    toast3d('Carichi ' + c.name + ' in spalla. Premi G per appoggiarlo a terra.', 'good', 2400);
    refreshNpcTag(c);
    updateToolUi3D();
    S.target = computeTarget3D(); updatePrompt3D();
  }
  function releaseCarried3D(c, forcedWake, drop) {
    if (!c) return;
    const wasCarried = c.carried;
    c.carried = false;
    if (S.carriedNpc === c) S.carriedNpc = null;
    if (!wasCarried && c.state !== 'down') return;
    let dx, dz;
    if (drop) {
      const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw);
      dx = pino.x + fx * 0.85; dz = pino.z + fz * 0.85;
    } else {
      const rx = Math.cos(pino.yaw), rz = -Math.sin(pino.yaw);
      dx = pino.x + rx * 0.55; dz = pino.z + rz * 0.55;
    }
    if (S.inHome) { dx = clamp(dx, HOME3.minX, HOME3.maxX); dz = clamp(dz, HOME3.minZ, HOME3.maxZ); }
    else if (S.inSchool) { dx = clamp(dx, SCH3.minX, SCH3.maxX); dz = clamp(dz, SCH3.minZ, SCH3.maxZ); }
    else { dx = clamp(dx, BOUNDS.minX + 0.4, BOUNDS.maxX - 0.4); dz = clamp(dz, BOUNDS.minZ + 0.4, BOUNDS.maxZ - 0.4); }
    if (blocked3D(dx, dz, S.inHome, S.inSchool)) { dx = c.x; dz = c.z; }
    c.x = dx; c.z = dz;
    if (forcedWake || c.downT <= 0) {
      wakeNpc3D(c);
      if (forcedWake) toast3d(c.name + ' si è svegliato e ti scivola di dosso!', 'warn', 2600);
    } else {
      c.root.position.set(c.x, c.person.baseY + 0.26, c.z);
      c.root.rotation.set(-1.32, c.yaw, 0);
      refreshNpcTag(c);
      if (drop) toast3d(c.name + ' appoggiato a terra. Si rialza tra ' + Math.ceil(Math.max(0, c.downT)) + 's.', 'info', 2200);
    }
    updateToolUi3D();
    S.target = computeTarget3D(); updatePrompt3D();
  }

  function roll3D() {
    if (!S.active || S.state !== 'play' || S.mode !== 'open' || S.driving || S.autoOpen) return;
    if (S.roll || S.koTimer > 0 || S.pendingWin > 0) return;
    if (invCount('weed') <= 0) {
      toast3d("Ti serve l'erba: comprala da Omar al parco (premi E vicino a lui).", 'warn', 3000);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (S.joints >= JOINT_CAP) {
      toast3d('Hai già ' + JOINT_CAP + ' canne pronte. Vendile prima!', 'warn', 2600);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (!invRollFits()) {
      toast3d('Zaino pieno: posa qualcosa a terra con X per fare spazio alla canna.', 'warn', 2800);
      if (window.sfx) window.sfx('deny');
      return;
    }
    S.punch = null;
    S.roll = { t: 0, dur: ROLL_DUR };
    S.target = null;
    hidePrompt3D();
    pino.root.rotation.x = 0; pino.root.rotation.y = pino.yaw; pino.root.rotation.z = 0;
    if (roll3d) { roll3d.classList.remove('hidden'); if (rollFill) rollFill.style.width = '0%'; }
    if (rollProp) rollProp.visible = true;
    if (window.sfx) window.sfx('click');
  }

  function updateRoll3D(dt) {
    const q = S.roll;
    q.t += dt;
    const k = clamp(q.t / q.dur, 0, 1);
    if (rollFill) rollFill.style.width = Math.round(k * 100) + '%';
    const wob = Math.sin(q.t * 26);
    pino.leftArm.rotation.set(-1.02 + wob * 0.07, 0, -0.22);
    pino.rightArm.rotation.set(-1.02 - wob * 0.07, 0, 0.22);
    pino.leftLeg.rotation.x = lerp(pino.leftLeg.rotation.x, 0, 0.3);
    pino.rightLeg.rotation.x = lerp(pino.rightLeg.rotation.x, 0, 0.3);
    pino.root.position.set(pino.x, pino.baseY + 0.008 + Math.sin(S.t * 2.1 + pino.idlePhase) * 0.006, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    if (rollProp) {
      // il rotolino sta davanti a Pino ma spostato a destra, così la telecamera lo vede
      const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw);
      rollProp.position.set(pino.x + fx * 0.4 + fz * 0.34, 1.26 + Math.abs(wob) * 0.02, pino.z + fz * 0.4 - fx * 0.34);
      rollProp.rotation.set(0.2, pino.yaw, Math.sin(q.t * 9) * 0.2);
      const ud = rollProp.userData;
      if (ud && ud.paper) ud.paper.scale.setScalar(lerp(1, 0.55, k));
      if (ud && ud.herb) ud.herb.scale.setScalar(lerp(1, 0.35, clamp(k * 1.4, 0, 1)));
      if (ud && ud.joint) {
        ud.joint.visible = k > 0.45;
        ud.joint.scale.setScalar(lerp(0.4, 1, clamp((k - 0.45) / 0.5, 0, 1)));
        ud.joint.rotation.x = q.t * 14;
      }
    }
    if (k >= 1) {
      S.roll = null;
      invRemove('weed', 1); S.joints += 1;
      if (roll3d) roll3d.classList.add('hidden');
      if (rollProp) rollProp.visible = false;
      resetPose(pino);
      pino.root.position.set(pino.x, pino.baseY, pino.z); pino.root.rotation.set(0, pino.yaw, 0);
      if (window.sfx) window.sfx('restock');
      float3d(pino.x, 2.05, pino.z, '+1 canna', '#8ff0b2');
      toast3d('Canna pronta! È nello zaino: usala con Q o vendila con E a un passante o a un ragazzo nei bagni della scuola.', 'good', 3200);
      if (window.GameMeta) window.GameMeta.unlock('roll1');
      refreshAllNpcTags();
      updateHud3D();
      S.target = computeTarget3D();
      updatePrompt3D();
      queueSave3D();
    }
  }

  function buyWeed3D() {
    if (S.mode !== 'open' || S.state !== 'play') return;
    const weedN = invCount('weed');
    if (weedN >= MAX_WEED) {
      toast3d("Hai già " + weedN + " porzioni d'erba. Rollale con R!", 'warn', 2200);
      if (window.sfx) window.sfx('deny'); return;
    }
    if (S.money < WEED_PRICE) {
      toast3d('Ti servono €' + WEED_PRICE + " per una porzione d'erba.", 'warn', 2200);
      if (window.sfx) window.sfx('deny'); return;
    }
    if (!invCanAdd('weed', 1)) {
      toast3d('Zaino pieno: usa Q o posa qualcosa a terra con X.', 'warn', 2600);
      if (window.sfx) window.sfx('deny'); return;
    }
    S.money -= WEED_PRICE; invAdd('weed', 1);
    if (window.sfx) window.sfx('sale');
    float3d(SUPPLIER.x, 2.25, SUPPLIER.z, '-€' + WEED_PRICE + ' · erba x' + invCount('weed'), '#8ff0b2');
    toast3d("Omar ti passa una porzione d'erba. È nello zaino: premi R per rollarla.", 'good', 2600);
    refreshAllNpcTags();
    updateHud3D();
    S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  /* ---------- OPEN WORLD: SHOP 24H ---------- */
  function shopPrice(kind) {
    if (kind === 'cig') return CIG_PRICE;
    if (kind === 'pack') return PACK_PRICE;
    if (kind === 'energy') return ENERGY_PRICE;
    if (kind === 'ecig') return ECIG_PRICE;
    return 0;
  }

  // Animazione di selezione/acquisto nella card dello shop
  function pulseShopItem3D(kind, ok) {
    if (!shop3d) return;
    const b = shop3d.querySelector('.shop-item[data-shop="' + kind + '"]');
    if (!b) return;
    b.classList.remove('bought', 'denied');
    void b.offsetWidth;
    b.classList.add(ok ? 'bought' : 'denied');
    setTimeout(() => b.classList.remove('bought', 'denied'), 650);
  }

  function updateShopUi() {
    if (shopCash) shopCash.textContent = 'Portafoglio: €' + S.money;
    if (!shop3d) return;
    const items = shop3d.querySelectorAll('.shop-item');
    for (let i = 0; i < items.length; i++) {
      const kind = items[i].dataset.shop;
      items[i].classList.toggle('poor', shopPrice(kind) > S.money);
    }
  }

  function openShop3D() {
    if (S.mode !== 'open' || S.state !== 'play') return;
    if (S.roll || S.koTimer > 0 || S.driving || S.autoOpen) return;
    S.shopOpen = true;
    input.clear();
    releasePointerLock();
    S.target = null;
    hidePrompt3D();
    if (shop3d) shop3d.classList.remove('hidden');
    updateShopUi();
    if (window.sfx) window.sfx('click');
  }

  function closeShop3D() {
    if (!S.shopOpen) return;
    S.shopOpen = false;
    if (shop3d) shop3d.classList.add('hidden');
  }

  function buyShop3D(kind) {
    if (!S.shopOpen || S.mode !== 'open' || S.state !== 'play') return;
    const price = shopPrice(kind);
    if (!price) return;
    let addKind = kind, addN = 1, label = '';
    if (kind === 'cig') { addKind = 'sig'; addN = 1; label = '1 sigaretta'; }
    else if (kind === 'pack') { addKind = 'sig'; addN = PACK_SIZE; label = PACK_SIZE + ' sigarette'; }
    else if (kind === 'energy') { addKind = 'energy'; addN = 1; label = '1 energetica'; }
    else if (kind === 'ecig') { addKind = 'ecig'; addN = ECIG_PUFFS; label = '1 e-cig (' + ECIG_PUFFS + ' tiri)'; }
    const have = invCount(addKind), cap = invCap(addKind);
    if (have + addN > cap) {
      if (addKind === 'ecig') {
        toast3d('Hai già una e-cig carica (' + have + '/' + ECIG_PUFFS + ' tiri). Finite le 10 ricariche, ricomprala qui.', 'warn', 2800);
      } else if (addKind === 'sig') {
        toast3d(kind === 'pack' ? 'Con il pacchetto sforeresti le ' + cap + ' sigarette.' : 'Hai già ' + have + ' sigarette (massimo ' + cap + ').', 'warn', 2400);
      } else {
        toast3d('Hai già ' + have + ' energetiche (massimo ' + cap + ').', 'warn', 2400);
      }
      pulseShopItem3D(kind, false);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (!invCanAdd(addKind, addN)) {
      toast3d('Zaino pieno: posa qualcosa a terra con X per liberare uno slot.', 'warn', 2800);
      pulseShopItem3D(kind, false);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (S.money < price) {
      toast3d('Ti servono €' + price + '.', 'warn', 2000);
      pulseShopItem3D(kind, false);
      if (window.sfx) window.sfx('deny');
      return;
    }
    S.money -= price;
    invAdd(addKind, addN);
    pulseShopItem3D(kind, true);
    if (window.sfx) window.sfx('sale');
    float3d(SHOP.frontX, 2.2, SHOP.z, '-€' + price + ' · ' + label, '#ffe26b');
    toast3d(kind === 'ecig'
      ? 'Comprata: e-cig (€10, ' + ECIG_PUFFS + '/' + ECIG_PUFFS + ' tiri). È nello zaino: sceglila con 1-5 e fai un tiro con Q.'
      : 'Comprato: ' + label + ' (€' + price + '). È nello zaino: scegli lo slot con 1-5, usa con Q o posa con X.', 'good', 2800);
    if (window.GameMeta) window.GameMeta.unlock('shop1');
    updateHud3D();
    updateShopUi();
    queueSave3D();
  }

  /* ---------- OPEN WORLD: NEGOZIO DI ELETTRONICA ELETTROPIÙ ---------- */
  function updateElecUi() {
    if (elecCash) elecCash.textContent = 'Portafoglio: €' + S.money;
    if (!elecBuyBtn) return;
    const have = invCount('phone') > 0;
    const price = ELECTRO.phonePrice;
    const poor = !have && S.money < price;
    elecBuyBtn.classList.toggle('poor', poor);
    elecBuyBtn.classList.toggle('owned', have);
    const priceEl = $('elecPhonePrice');
    if (priceEl) priceEl.textContent = have ? 'Tuo' : (poor ? 'Ti servono €' + (price - S.money) : '€' + price);
    const sub = elecBuyBtn.querySelector('.shop-info small');
    if (sub) sub.textContent = have ? 'Già nello zaino: scegli lo slot e aprilo con Q' : '1 pezzo · app: Fotocamera, Galleria, Note, Mappe, Musica';
  }

  function openElec3D() {
    if (S.mode !== 'open' || S.state !== 'play') return;
    if (S.roll || S.koTimer > 0 || S.driving || S.autoOpen || S.elecOpen || S.phoneOpen || S.unboxing) return;
    S.elecOpen = true;
    input.clear();
    releasePointerLock();
    S.target = null;
    hidePrompt3D();
    updateElecUi();
    if (elecModal) elecModal.classList.remove('hidden');
    if (window.sfx) window.sfx('click');
  }

  function closeElec3D() {
    if (!S.elecOpen) return;
    S.elecOpen = false;
    if (elecModal) elecModal.classList.add('hidden');
    if (S.active && S.state === 'play') { S.target = computeTarget3D(); updatePrompt3D(); }
  }

  function pulseElecPhone3D(ok) {
    if (!elecBuyBtn) return;
    elecBuyBtn.classList.remove('bought', 'denied');
    void elecBuyBtn.offsetWidth;
    elecBuyBtn.classList.add(ok ? 'bought' : 'denied');
    setTimeout(() => elecBuyBtn.classList.remove('bought', 'denied'), 650);
  }

  function buyPhone3D() {
    if (!S.elecOpen || S.mode !== 'open' || S.state !== 'play') return;
    const price = ELECTRO.phonePrice;
    if (invCount('phone') > 0) {
      toast3d('Hai già lo smartphone: aprilo dallo zaino con Q.', 'info', 2400);
      pulseElecPhone3D(false);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (!invCanAdd('phone', 1)) {
      toast3d('Zaino pieno: posa qualcosa a terra con X per liberare uno slot.', 'warn', 2800);
      pulseElecPhone3D(false);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (S.money < price) {
      toast3d('Ti servono €' + price + ' per lo smartphone. Ti mancano €' + (price - S.money) + '.', 'warn', 2600);
      pulseElecPhone3D(false);
      if (window.sfx) window.sfx('deny');
      return;
    }
    S.money -= price;
    invAdd('phone', 1);
    pulseElecPhone3D(true);
    if (window.sfx) window.sfx('sale');
    float3d(ELECTRO.spot.x, 2.2, ELECTRO.spot.z, '-€' + price + ' · Smartphone', '#7de3ff');
    toast3d('Comprato: Smartphone (€' + price + ')! È nello zaino: scegli lo slot con 1-5 e aprilo con Q.', 'good', 3800);
    if (window.GameMeta) window.GameMeta.unlock('shop1');
    updateHud3D();
    updateElecUi();
    closeElec3D();
    startUnbox3D();
    queueSave3D();
  }

  /* ---------- APERTURA SCATOLA + SMARTPHONE ---------- */
  let unboxTimer = 0, phoneBootTimer = 0, phoneClockTimer = 0;

  function startUnbox3D() {
    S.unboxing = true;
    input.clear();
    releasePointerLock();
    S.target = null;
    hidePrompt3D();
    if (unbox3d) {
      unbox3d.classList.remove('hidden', 'open');
      void unbox3d.offsetWidth;
      unbox3d.classList.add('open');
    }
    if (window.sfx) window.sfx('click');
    clearTimeout(unboxTimer);
    unboxTimer = setTimeout(() => { endUnbox3D(true); }, 1900);
  }

  function endUnbox3D(openPhone) {
    clearTimeout(unboxTimer);
    unboxTimer = 0;
    if (unbox3d) { unbox3d.classList.add('hidden'); unbox3d.classList.remove('open'); }
    S.unboxing = false;
    if (openPhone && S.active && S.state === 'play') openPhone3D(true);
  }

  const PHONE_APPS = [
    { id: 'camera', name: 'Fotocamera', icon: '📷', color: '#3a4a5e' },
    { id: 'gallery', name: 'Galleria', icon: '🖼️', color: '#5b3a6e' },
    { id: 'notes', name: 'Note', icon: '📝', color: '#6e5a2a' },
    { id: 'maps', name: 'Mappe', icon: '🗺️', color: '#2f6b4a' },
    { id: 'music', name: 'Musica', icon: '🎵', color: '#7a2f4b' }
  ];
  const PHONE_SCENES = [
    { id: 'park', name: 'Parco', emoji: '🌳', bg: 'linear-gradient(160deg,#7fd6a0,#2f7a52 60%,#1d3f33)' },
    { id: 'street', name: 'Strada', emoji: '🚗', bg: 'linear-gradient(160deg,#9fc7ef,#4a6b8f 55%,#232f3e)' },
    { id: 'school', name: 'Scuola', emoji: '🏫', bg: 'linear-gradient(160deg,#f3d7a0,#b98b52 55%,#4d3626)' },
    { id: 'shop', name: 'Shop 24H', emoji: '🛒', bg: 'linear-gradient(160deg,#ffd27a,#d2643a 55%,#3e1e17)' },
    { id: 'night', name: 'Notte', emoji: '🌙', bg: 'linear-gradient(160deg,#3d4d86,#1b2440 55%,#0a0e1a)' },
    { id: 'selfie', name: 'Selfie', emoji: '😎', bg: 'linear-gradient(160deg,#f0b28a,#b96b58 55%,#4a2a2c)' }
  ];
  const PHONE_TRACKS = [
    { name: 'Ritmo del Parco', notes: [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 440.00, 349.23], step: 0.26 },
    { name: 'Lo-fi Intervallo', notes: [220.00, 261.63, 329.63, 392.00, 349.23, 293.66, 261.63, 246.94], step: 0.34 },
    { name: 'Gita in vista', notes: [392.00, 440.00, 493.88, 587.33, 523.25, 493.88, 440.00, 392.00], step: 0.22 }
  ];

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function phoneNowLabel() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function phoneBatteryPct() {
    const used = Math.max(0, Math.floor((S.t - (S.phone.openT || S.t)) / 45));
    return clamp(86 - used, 12, 86);
  }
  function updatePhoneStatus() {
    if (phoneClock) phoneClock.textContent = phoneNowLabel();
    if (phoneBattery) phoneBattery.textContent = '🔋 ' + phoneBatteryPct() + '%';
  }

  function openPhone3D(boot) {
    if (!S.active || S.state !== 'play' || S.phoneOpen || S.unboxing) return;
    if (S.driving || S.autoOpen || S.roll || S.koTimer > 0 || S.sleepT > 0) return;
    if (invCount('phone') <= 0) return;
    if (S.shopOpen) closeShop3D();
    if (S.elecOpen) closeElec3D();
    if (S.shadyOpen) closeShady3D();
    if (S.storageOpen) closeStorage3D();
    S.phoneOpen = true;
    input.clear();
    releasePointerLock();
    S.target = null;
    hidePrompt3D();
    S.phone.openT = S.t;
    S.phone.app = boot ? 'boot' : 'lock';
    S.phone.photoView = null;
    if (phone3d) phone3d.classList.remove('hidden');
    if (phoneScreen) phoneScreen.classList.remove('booting', 'flash');
    updatePhoneStatus();
    renderPhoneView();
    if (window.sfx) window.sfx('click');
    clearInterval(phoneClockTimer);
    phoneClockTimer = setInterval(() => { if (S.phoneOpen) updatePhoneStatus(); }, 15000);
    clearTimeout(phoneBootTimer);
    if (boot) {
      if (phoneScreen) phoneScreen.classList.add('booting');
      S.phone.booted = false;
      phoneBootTimer = setTimeout(() => {
        phoneBootTimer = 0;
        if (!S.phoneOpen) return;
        if (phoneScreen) phoneScreen.classList.remove('booting');
        S.phone.booted = true;
        S.phone.app = 'lock';
        renderPhoneView();
        if (window.sfx) window.sfx('restock');
      }, 1700);
    } else {
      S.phone.booted = true;
    }
  }

  function closePhone3D() {
    if (!S.phoneOpen) return;
    stopPhoneMusic();
    S.phoneOpen = false;
    clearTimeout(phoneBootTimer);
    clearInterval(phoneClockTimer);
    phoneBootTimer = 0; phoneClockTimer = 0;
    if (phoneScreen) phoneScreen.classList.remove('booting', 'flash');
    if (phone3d) phone3d.classList.add('hidden');
    S.phone.app = 'home';
    S.phone.photoView = null;
    if (S.active && S.state === 'play') { S.target = computeTarget3D(); updatePrompt3D(); }
    if (window.sfx) window.sfx('click');
  }

  function openPhoneApp(id) {
    if (!S.phoneOpen) return;
    const valid = { camera: 1, gallery: 1, notes: 1, maps: 1, music: 1 };
    if (!valid[id]) return;
    if (S.phone.app === 'music' && id !== 'music') stopPhoneMusic();
    S.phone.app = id;
    S.phone.photoView = null;
    renderPhoneView();
    if (window.sfx) window.sfx('click');
  }

  function phoneGoHome() {
    if (!S.phoneOpen) return;
    stopPhoneMusic();
    S.phone.app = 'home';
    S.phone.photoView = null;
    renderPhoneView();
    if (window.sfx) window.sfx('click');
  }

  function takePhonePhoto() {
    if (!S.phoneOpen || S.phone.app !== 'camera') return;
    const sc = PHONE_SCENES[Math.floor(Math.random() * PHONE_SCENES.length)];
    const d = new Date();
    const photo = {
      id: 'p' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      ts: phoneNowLabel(), day: d.toLocaleDateString('it-IT'),
      scene: sc.id, name: sc.name, emoji: sc.emoji, bg: sc.bg
    };
    S.phone.photos.unshift(photo);
    if (S.phone.photos.length > 24) S.phone.photos.length = 24;
    if (window.sfx) window.sfx('click');
    renderPhoneView();
    if (phoneScreen) {
      phoneScreen.classList.remove('flash');
      void phoneScreen.offsetWidth;
      phoneScreen.classList.add('flash');
      setTimeout(() => { if (phoneScreen) phoneScreen.classList.remove('flash'); }, 600);
    }
    queueSave3D();
  }

  function startPhoneMusic() {
    stopPhoneMusic();
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const track = PHONE_TRACKS[S.phone.track % PHONE_TRACKS.length];
      const state = { ctx: ctx, timer: 0, step: 0, playing: true, master: ctx.createGain() };
      state.master.gain.value = 0.1;
      state.master.connect(ctx.destination);
      const tick = () => {
        if (!state.playing) return;
        const f = track.notes[state.step % track.notes.length];
        state.step += 1;
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.85, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + track.step * 1.7);
        osc.connect(g); g.connect(state.master);
        osc.start(t0); osc.stop(t0 + track.step * 2);
      };
      tick();
      state.timer = setInterval(tick, track.step * 1000);
      S.phone.music = state;
    } catch (err) { S.phone.music = null; }
  }

  function stopPhoneMusic() {
    const m = S.phone && S.phone.music;
    if (!m) return;
    m.playing = false;
    clearInterval(m.timer);
    try { m.ctx.close(); } catch (err) { /* ignora */ }
    S.phone.music = null;
  }

  function drawPhoneMap() {
    const cv = $('phoneMapCanvas');
    if (!cv) return;
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    const W = cv.width, H = cv.height, pad = 14;
    const wW = BOUNDS.maxX - BOUNDS.minX, wH = BOUNDS.maxZ - BOUNDS.minZ;
    const sc = Math.min((W - pad * 2) / wW, (H - pad * 2) / wH);
    const mx = (x) => pad + (x - BOUNDS.minX) * sc;
    const mz = (z) => pad + (z - BOUNDS.minZ) * sc;
    const rect = (x1, z1, x2, z2, col) => { ctx.fillStyle = col; ctx.fillRect(mx(x1), mz(z1), (x2 - x1) * sc, (z2 - z1) * sc); };
    ctx.fillStyle = '#121c2b'; ctx.fillRect(0, 0, W, H);
    rect(BOUNDS.minX, BOUNDS.minZ, BOUNDS.maxX, BOUNDS.maxZ, '#1d2b3d');
    rect(-33, -0.3, 30, 12.5, '#28374a');
    rect(-33, -7.3, 52, -0.3, '#3a4557');
    rect(36.3, -37, 43.7, 24, '#3a4557');
    rect(-17.2, 0.2, -2.2, 7.4, '#2b6044');
    rect(-9, -24, 19, -10, '#3d4a58');
    rect(20, -37, 37, -12, '#414c5c');
    rect(ELECTRO.x - ELECTRO.w / 2, ELECTRO.z - ELECTRO.d / 2, ELECTRO.x + ELECTRO.w / 2, ELECTRO.z + ELECTRO.d / 2, '#5b3fa0');
    const dot = (x, z, col, r) => {
      ctx.beginPath(); ctx.arc(mx(x), mz(z), r || 3.2, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.stroke();
    };
    dot(SUPPLIER.x, SUPPLIER.z, '#8ff0b2');
    dot(SHOP.frontX, SHOP.z, '#ffab6b');
    dot(ELECTRO.spot.x, ELECTRO.spot.z, '#7de3ff', 3.8);
    dot(SHADY.x, SHADY.z, '#ff9a5c', 3.8);
    dot(AUTOSALONE.spot.x, AUTOSALONE.z, '#8fd6ff');
    dot(HOME3_DOOR.x, HOME3_DOOR.z, '#f3efe6');
    dot(SCH3_DOOR.x, SCH3_DOOR.z, '#ffe26b');
    if (pino) {
      dot(pino.x, pino.z, '#ff4b5c', 4.2);
      ctx.beginPath(); ctx.arc(mx(pino.x), mz(pino.z), 7 + Math.sin(S.t * 4) * 1.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,75,92,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.fillStyle = '#cfe6ff'; ctx.font = '700 8px Nimbus Sans, Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('ELETTROPIÙ', mx(ELECTRO.x), Math.min(H - 3, mz(ELECTRO.z + ELECTRO.d / 2) + 10));
  }

  function phoneHeader(title) {
    return '<div class="papp-head"><button class="papp-back" type="button" data-phone="home">‹ Indietro</button><strong>' + title + '</strong><span class="papp-head-pad"></span></div>';
  }

  function renderPhoneView() {
    if (!phoneView) return;
    const app = S.phone.app;
    let html = '';
    if (app === 'boot') {
      html = '<div class="phone-lock boot"><span class="phone-logo">📱</span><strong>PINO PHONE</strong><span class="phone-boot-bar"><i></i></span><small>Accensione…</small></div>';
    } else if (app === 'lock') {
      const d = new Date();
      const day = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
      html = '<div class="phone-lock">' +
        '<span class="plock-date">' + escHtml(day) + '</span>' +
        '<strong class="plock-time">' + phoneNowLabel() + '</strong>' +
        '<span class="plock-lock" aria-hidden="true">🔒</span>' +
        '<button class="plock-unlock" type="button" data-phone="unlock">Tocca per sbloccare</button>' +
        '<span class="plock-foot">🔋 ' + phoneBatteryPct() + '% · PIN non serve</span>' +
      '</div>';
    } else if (app === 'home') {
      const d = new Date();
      const day = d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
      let appsHtml = '';
      for (let i = 0; i < PHONE_APPS.length; i++) {
        const a = PHONE_APPS[i];
        appsHtml += '<button class="phone-app" type="button" data-phone-app="' + a.id + '" style="--app-bg:' + a.color + '">' +
          '<span class="phone-app-ico" aria-hidden="true">' + a.icon + '</span><small>' + a.name + '</small></button>';
      }
      html = '<div class="phone-home">' +
        '<div class="phome-head"><span class="phome-hi">Ciao, <b>' + escHtml(heroName3()) + '</b></span><span class="phome-date">' + escHtml(day) + '</span></div>' +
        '<div class="phome-grid">' + appsHtml + '</div>' +
        '<div class="phome-foot">Scegli un\'app · ' + S.phone.photos.length + ' foto</div>' +
      '</div>';
    } else if (app === 'camera') {
      html = '<div class="papp papp-camera">' +
        '<div class="pcam-view"><span class="pcam-sun"></span><span class="pcam-ground"></span><span class="pcam-reticle"></span><span class="pcam-rec">● CAM</span></div>' +
        '<div class="pcam-bar">' +
          '<button class="pcam-shot" type="button" data-phone="shutter" aria-label="Scatta foto"></button>' +
          '<button class="pcam-gallery" type="button" data-phone="goGallery">🖼️ Galleria (' + S.phone.photos.length + ')</button>' +
        '</div>' +
        '<p class="papp-note">Anteprima simulata. Scatta una foto: finisce nella Galleria del telefono.</p>' +
      '</div>';
    } else if (app === 'gallery') {
      let inner = '';
      const view = S.phone.photoView;
      if (view) {
        let ph = null;
        for (let i = 0; i < S.phone.photos.length; i++) if (S.phone.photos[i].id === view) { ph = S.phone.photos[i]; break; }
        if (ph) {
          inner = '<div class="pgall-view" style="background:' + ph.bg + '"><span class="pgall-emoji" aria-hidden="true">' + ph.emoji + '</span>' +
            '<span class="pgall-cap">' + escHtml(ph.name) + ' · ' + escHtml(ph.ts) + '</span></div>' +
            '<button class="papp-btn" type="button" data-phone="galleryBack">‹ Torna alla galleria</button>';
        } else S.phone.photoView = null;
      }
      if (!S.phone.photoView) {
        if (!S.phone.photos.length) {
          inner = '<p class="papp-empty">Nessuna foto. Apri la Fotocamera e scatta!</p>' +
            '<button class="papp-btn" type="button" data-phone-app="camera">📷 Apri Fotocamera</button>';
        } else {
          inner = '<div class="pgall-grid">';
          for (let i = 0; i < S.phone.photos.length; i++) {
            const ph = S.phone.photos[i];
            inner += '<button class="pgall-item" type="button" data-photo="' + ph.id + '" style="background:' + ph.bg + '" aria-label="' + escHtml(ph.name) + ' ' + escHtml(ph.ts) + '">' +
              '<span aria-hidden="true">' + ph.emoji + '</span><small>' + escHtml(ph.ts) + '</small></button>';
          }
          inner += '</div>';
        }
      }
      html = '<div class="papp papp-gallery">' + phoneHeader('Galleria') + inner + '</div>';
    } else if (app === 'notes') {
      html = '<div class="papp papp-notes">' + phoneHeader('Note') +
        '<textarea id="phoneNotes" class="pnotes" placeholder="Scrivi una nota…" aria-label="Note del telefono">' + escHtml(S.phone.notes) + '</textarea>' +
        '<p class="papp-note">La nota si salva da sola mentre scrivi.</p>' +
      '</div>';
    } else if (app === 'maps') {
      html = '<div class="papp papp-maps">' + phoneHeader('Mappe') +
        '<canvas id="phoneMapCanvas" class="pmap" width="260" height="250" aria-label="Mappa della città"></canvas>' +
        '<div class="pmap-legend">' +
          '<span><i style="background:#ff4b5c"></i>Tu</span>' +
          '<span><i style="background:#7de3ff"></i>ElettroPiù</span>' +
          '<span><i style="background:#ffab6b"></i>Shop 24H</span>' +
          '<span><i style="background:#8ff0b2"></i>Omar</span>' +
          '<span><i style="background:#ff9a5c"></i>Tizio losco</span>' +
          '<span><i style="background:#8fd6ff"></i>Autosalone</span>' +
        '</div>' +
      '</div>';
    } else if (app === 'music') {
      const playing = !!S.phone.music;
      const cur = S.phone.track % PHONE_TRACKS.length;
      let tracksHtml = '';
      for (let i = 0; i < PHONE_TRACKS.length; i++) {
        tracksHtml += '<button class="pmus-track' + (i === cur ? ' sel' : '') + '" type="button" data-track="' + i + '">' +
          '<strong>' + PHONE_TRACKS[i].name + '</strong><small>' + (i === cur && playing ? 'In riproduzione' : 'Tocca per scegliere') + '</small></button>';
      }
      html = '<div class="papp papp-music">' + phoneHeader('Musica') +
        '<div class="pmus-eq' + (playing ? ' playing' : '') + '" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="pmus-tracks">' + tracksHtml + '</div>' +
        '<button class="papp-btn pmus-toggle" type="button" data-phone="musicToggle">' + (playing ? '⏸ Stop' : '▶ Riproduci') + '</button>' +
        '<p class="papp-note">Musica sintetica dal telefono.</p>' +
      '</div>';
    } else {
      S.phone.app = 'home';
      renderPhoneView();
      return;
    }
    phoneView.innerHTML = html;
    if (app === 'maps') drawPhoneMap();
  }

  /* ---------- OPEN WORLD: TIZIO LOSCO, ARMI E MUNIZIONI ---------- */
  function weaponDef(kind) { return WEAPON_BY_KIND[kind] || null; }
  function gunState(kind) {
    if (!S.guns) S.guns = {};
    if (!S.guns[kind]) S.guns[kind] = { mag: 0, reserve: 0 };
    return S.guns[kind];
  }
  function selectedWeapon() {
    if (!S.active || S.mode !== 'open') return null;
    ensureToolSlot();
    const it = S.inv[S.invSel];
    return it ? weaponDef(it.kind) : null;
  }
  function ammoPackLeft(d) { return S.shadyStock && S.shadyStock[d.id] != null ? S.shadyStock[d.id] : 0; }

  let lastAmmoKey = '';
  function updateAmmoUi() {
    if (!ammo3d) return;
    const open = S.active && S.mode === 'open' && S.state === 'play';
    const def = open ? selectedWeapon() : null;
    if (!def) {
      ammo3d.classList.add('hidden');
      lastAmmoKey = '';
      return;
    }
    const gs = gunState(def.id);
    const reloading = !!(S.reload && S.reload.kind === def.id);
    const key = def.id + '|' + gs.mag + '|' + gs.reserve + '|' + (reloading ? 'r' : '');
    ammo3d.classList.remove('hidden');
    if (key === lastAmmoKey) return;
    lastAmmoKey = key;
    ammo3d.classList.toggle('empty', gs.mag <= 0);
    ammo3d.classList.toggle('reloading', reloading);
    let hint;
    if (reloading) hint = 'Ricarica…';
    else if (gs.mag <= 0) hint = gs.reserve > 0 ? 'Premi R per ricaricare' : 'Senza colpi: compra dal tizio losco';
    else hint = 'Q / LMB spara · R ricarica';
    ammo3d.innerHTML = '<span class="ammo-ico" aria-hidden="true">' + def.icon + '</span>' +
      '<span class="ammo-main"><strong>' + def.name + '</strong>' +
      '<small>Caricatore <b>' + gs.mag + '</b> · Riserva <b>' + gs.reserve + '</b></small></span>' +
      '<span class="ammo-hint">' + hint + '</span>';
  }

  function renderShady3D() {
    if (shadyCash) shadyCash.textContent = 'Portafoglio: €' + S.money;
    if (!shadyBody) return;
    let html = '';
    for (let i = 0; i < WEAPONS.length; i++) {
      const d = WEAPONS[i];
      const owned = invCount(d.id) > 0;
      const gs = owned ? gunState(d.id) : null;
      const poor = !owned && S.money < d.price;
      const btn = owned ? 'Tuo' : (poor ? 'Ti servono €' + (d.price - S.money) : '€' + d.price);
      const sub = owned
        ? 'Caricatore ' + gs.mag + '/' + d.mag + ' · riserva ' + gs.reserve + '/' + d.reserveMax
        : d.desc + ' · caricatore ' + d.mag + ' · riserva iniziale ' + d.initReserve;
      html += '<button class="shady-item' + (owned ? ' owned' : '') + (poor ? ' poor' : '') + '" type="button" data-shady="' + d.id + '"' + (owned ? ' disabled' : '') + '>' +
        '<span class="shop-ico">' + d.icon + '</span>' +
        '<span class="shop-info"><strong>' + d.name + '</strong><small>' + sub + '</small></span>' +
        '<b>' + btn + '</b></button>';
    }
    html += '<p class="shady-sep">Munizioni (solo dal tizio losco)</p>';
    for (let i = 0; i < WEAPONS.length; i++) {
      const d = WEAPONS[i];
      const owned = invCount(d.id) > 0;
      const gs = owned ? gunState(d.id) : null;
      const stock = ammoPackLeft(d);
      const full = owned && gs.reserve + d.pack > d.reserveMax;
      const poor = S.money < d.packPrice;
      let btn, cls = 'shady-item', dis = '';
      if (!owned) { btn = 'Prima l\'arma'; cls += ' soldout'; dis = ' disabled'; }
      else if (stock <= 0) { btn = 'Esaurito'; cls += ' soldout'; dis = ' disabled'; }
      else if (full) { btn = 'Riserva piena'; cls += ' soldout'; dis = ' disabled'; }
      else if (poor) { btn = 'Ti servono €' + (d.packPrice - S.money); cls += ' poor'; }
      else btn = '€' + d.packPrice;
      const sub = owned
        ? '+' + d.pack + ' colpi · riserva ' + gs.reserve + '/' + d.reserveMax + ' · pacchetti rimasti ' + stock
        : '+' + d.pack + ' colpi per il ' + d.short + ' · prima compra l\'arma';
      html += '<button class="' + cls + '" type="button" data-shady="ammo:' + d.id + '"' + dis + '>' +
        '<span class="shop-ico">🧨</span>' +
        '<span class="shop-info"><strong>Colpi ' + d.short + ' x' + d.pack + '</strong><small>' + sub + '</small></span>' +
        '<b>' + btn + '</b></button>';
    }
    shadyBody.innerHTML = html;
  }

  function updateShadyUi() {
    if (shadyCash) shadyCash.textContent = 'Portafoglio: €' + S.money;
    renderShady3D();
  }

  function pulseShadyItem3D(id, ok) {
    if (!shadyBody) return;
    const b = shadyBody.querySelector('.shady-item[data-shady="' + id + '"]');
    if (!b) return;
    b.classList.remove('bought', 'denied');
    void b.offsetWidth;
    b.classList.add(ok ? 'bought' : 'denied');
    setTimeout(() => b.classList.remove('bought', 'denied'), 650);
  }

  function openShady3D() {
    if (S.mode !== 'open' || S.state !== 'play') return;
    if (S.roll || S.koTimer > 0 || S.driving || S.autoOpen || S.elecOpen || S.shopOpen || S.storageOpen || S.shadyOpen || S.phoneOpen || S.unboxing) return;
    S.shadyOpen = true;
    input.clear();
    releasePointerLock();
    S.target = null;
    hidePrompt3D();
    updateShadyUi();
    if (shadyModal) shadyModal.classList.remove('hidden');
    if (window.sfx) window.sfx('click');
  }

  function closeShady3D() {
    if (!S.shadyOpen) return;
    S.shadyOpen = false;
    if (shadyModal) shadyModal.classList.add('hidden');
    if (S.active && S.state === 'play') { S.target = computeTarget3D(); updatePrompt3D(); }
  }

  function buyShady3D(item) {
    if (!S.shadyOpen || S.mode !== 'open' || S.state !== 'play' || !item) return;
    if (item.indexOf('ammo:') === 0) {
      const kind = item.slice(5);
      const d = weaponDef(kind);
      if (!d) return;
      if (invCount(d.id) <= 0) {
        toast3d('Prima compra ' + d.name + ': i colpi da soli non servono.', 'info', 2200);
        pulseShadyItem3D(item, false); if (window.sfx) window.sfx('deny');
        updateShadyUi(); return;
      }
      const gs = gunState(d.id);
      const stock = ammoPackLeft(d);
      if (stock <= 0) {
        toast3d('Munizioni esaurite: il tizio losco non ha altri colpi per la ' + d.name + '.', 'warn', 2600);
        pulseShadyItem3D(item, false); if (window.sfx) window.sfx('deny');
        updateShadyUi(); return;
      }
      if (gs.reserve + d.pack > d.reserveMax) {
        toast3d('Riserva piena: massimo ' + d.reserveMax + ' colpi per la ' + d.name + '.', 'warn', 2400);
        pulseShadyItem3D(item, false); if (window.sfx) window.sfx('deny');
        updateShadyUi(); return;
      }
      if (S.money < d.packPrice) {
        toast3d('Ti servono €' + d.packPrice + ' per ' + d.pack + ' colpi di ' + d.name + '.', 'warn', 2200);
        pulseShadyItem3D(item, false); if (window.sfx) window.sfx('deny');
        updateShadyUi(); return;
      }
      S.money -= d.packPrice;
      gs.reserve += d.pack;
      S.shadyStock[d.id] = stock - 1;
      if (window.sfx) window.sfx('sale');
      float3d(SHADY.x, 2.2, SHADY.z, '-€' + d.packPrice + ' · +' + d.pack + ' colpi', '#ffb46b');
      toast3d('Comprato: +' + d.pack + ' colpi ' + d.short + ' (€' + d.packPrice + '). Riserva ' + gs.reserve + '/' + d.reserveMax + '. Pacchetti rimasti: ' + (stock - 1) + '.', 'good', 3200);
      updateHud3D(); updateShadyUi();
      pulseShadyItem3D(item, true);
      queueSave3D();
      return;
    }
    const d = weaponDef(item);
    if (!d) return;
    if (invCount(d.id) > 0) {
      toast3d('Hai già ' + d.name + ' nello zaino.', 'info', 2000);
      pulseShadyItem3D(item, false); if (window.sfx) window.sfx('deny');
      return;
    }
    if (!invCanAdd(d.id, 1)) {
      toast3d('Zaino pieno: posa qualcosa a terra con X per liberare uno slot.', 'warn', 2600);
      pulseShadyItem3D(item, false); if (window.sfx) window.sfx('deny');
      return;
    }
    if (S.money < d.price) {
      toast3d('Ti servono €' + d.price + ' per ' + d.name + '. Ti mancano €' + (d.price - S.money) + '.', 'warn', 2400);
      pulseShadyItem3D(item, false); if (window.sfx) window.sfx('deny');
      return;
    }
    S.money -= d.price;
    invAdd(d.id, 1);
    S.guns[d.id] = { mag: d.mag, reserve: d.initReserve };
    if (window.sfx) window.sfx('sale');
    float3d(SHADY.x, 2.25, SHADY.z, '-€' + d.price + ' · ' + d.name, '#ffb46b');
    toast3d('Comprato: ' + d.name + ' (€' + d.price + ', ' + d.mag + '+' + d.initReserve + ' colpi). Nello zaino: scegli lo slot con 1-5, spara con Q o LMB, ricarica con R. I colpi si comprano solo dal tizio losco.', 'good', 4200);
    updateHud3D(); updateShadyUi();
    pulseShadyItem3D(item, true);
    queueSave3D();
  }

  /* ---------- ARMI: RICARICA, MIRA, SPARO, TRACCIANTE, ELIMINAZIONE ---------- */
  function reloadWeapon3D() {
    if (!S.active || S.state !== 'play' || S.mode !== 'open' || S.pendingWin > 0) return;
    if (S.inHome || S.inSchool) return;
    if (S.driving || S.roll || S.koTimer > 0 || S.punch || S.shot || S.reload) return;
    if (S.shopOpen || S.storageOpen || S.autoOpen || S.elecOpen || S.shadyOpen || S.phoneOpen || S.unboxing || S.sleepT > 0) return;
    const d = selectedWeapon();
    if (!d) return;
    const gs = gunState(d.id);
    if (gs.mag >= d.mag) {
      toast3d('Caricatore pieno (' + gs.mag + '/' + d.mag + ').', 'info', 1600);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (gs.reserve <= 0) {
      toast3d('Nessun colpo in riserva: i colpi si comprano solo dal tizio losco.', 'warn', 2600);
      if (window.sfx) window.sfx('deny');
      return;
    }
    S.reload = { t: 0, dur: d.reload, kind: d.id };
    if (window.sfx) window.sfx('reload');
    updateAmmoUi();
  }

  function finishReload3D() {
    const q = S.reload;
    if (!q) return;
    S.reload = null;
    const d = weaponDef(q.kind);
    const gs = gunState(q.kind);
    if (d && gs) {
      const need = Math.min(d.mag - gs.mag, gs.reserve);
      if (need > 0) { gs.mag += need; gs.reserve -= need; }
      float3d(pino.x, 2.06, pino.z, 'Ricarica · ' + gs.mag + '/' + gs.reserve, '#8fe6ff');
      if (window.sfx) window.sfx('restock');
    }
    updateHud3D();
    updateAmmoUi();
    queueSave3D();
  }

  function ensureShotFx() {
    if (shotFx || !scene) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3));
    const mat = new T.LineBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.9, depthWrite: false });
    const line = new T.Line(geo, mat);
    line.frustumCulled = false; line.visible = false; scene.add(line);
    const flashMat = new T.SpriteMaterial({ map: texSmokePuff(), transparent: true, opacity: 0, depthWrite: false, color: 0xfff0b0, blending: T.AdditiveBlending });
    const flash = new T.Sprite(flashMat);
    flash.visible = false; flash.frustumCulled = false; flash.scale.setScalar(0.45); scene.add(flash);
    const light = new T.PointLight(0xffd27a, 0, 7, 2); scene.add(light);
    shotFx = { line: line, mat: mat, flash: flash, flashMat: flashMat, light: light, t: 0, dur: 0.14 };
  }
  function hideShotFx3D() {
    if (!shotFx) return;
    shotFx.t = 0;
    shotFx.line.visible = false; shotFx.flash.visible = false; shotFx.light.intensity = 0;
  }
  function spawnShotFx3D(x0, y0, z0, x1, y1, z1, d) {
    ensureShotFx();
    if (!shotFx) return;
    const pos = shotFx.line.geometry.attributes.position;
    pos.setXYZ(0, x0, y0, z0);
    pos.setXYZ(1, x1, y1, z1);
    pos.needsUpdate = true;
    shotFx.line.geometry.computeBoundingSphere();
    const col = d && d.tracer != null ? d.tracer : 0xfff0b0;
    shotFx.mat.color.setHex(col); shotFx.mat.opacity = 0.9;
    shotFx.line.visible = true;
    shotFx.flash.position.set(x0, y0, z0);
    shotFx.flashMat.color.setHex(col); shotFx.flashMat.opacity = 1;
    shotFx.flash.scale.setScalar(0.45); shotFx.flash.visible = true;
    shotFx.light.position.set(x0, y0, z0); shotFx.light.color.setHex(col); shotFx.light.intensity = 3.2;
    shotFx.t = 0.14; shotFx.dur = 0.14;
  }
  function updateShotFx3D(dt) {
    if (!shotFx || shotFx.t <= 0) return;
    shotFx.t -= dt;
    if (shotFx.t <= 0) { hideShotFx3D(); return; }
    const k = clamp(shotFx.t / shotFx.dur, 0, 1);
    shotFx.mat.opacity = k * 0.9;
    shotFx.flashMat.opacity = k;
    shotFx.light.intensity = 3.2 * k;
    shotFx.flash.scale.setScalar(0.45 + (1 - k) * 0.55);
  }

  function lineClear3D(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz);
    if (d < 0.8) return true;
    const steps = Math.ceil(d / 0.45);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (t * d < 0.7 || (1 - t) * d < 0.55) continue;
      if (blocked3D(x0 + dx * t, z0 + dz * t, false, false)) return false;
    }
    return true;
  }
  function traceEnd3D(x0, z0, fx, fz, range) {
    for (let d = 1.2; d <= range; d += 0.5) {
      if (blocked3D(x0 + fx * d, z0 + fz * d, false, false)) return Math.max(0.8, d - 0.5);
    }
    return range;
  }

  function fireWeapon3D() {
    if (!S.active || S.state !== 'play' || S.mode !== 'open' || S.pendingWin > 0) return;
    if (S.driving || S.roll || S.koTimer > 0 || S.punch || S.reload || S.shot || S.fireCd > 0) return;
    if (S.shopOpen || S.storageOpen || S.autoOpen || S.elecOpen || S.shadyOpen || S.phoneOpen || S.unboxing || S.sleepT > 0) return;
    const def = selectedWeapon();
    if (!def) return;
    if (S.inHome || S.inSchool) {
      toast3d('Qui dentro non si spara: esci in strada.', 'info', 2000);
      return;
    }
    if (S.smoke && S.smoke.t < SMOKE_ANIM_DUR) return;
    if (S.vape && S.vape.t < 0.75) return;
    const gs = gunState(def.id);
    if (gs.mag <= 0) {
      if (window.sfx) window.sfx('empty');
      float3d(pino.x, 2.05, pino.z, 'CLIC · vuoto', '#ffab6b');
      toast3d(gs.reserve > 0 ? 'Caricatore vuoto: premi R per ricaricare (' + gs.reserve + ' colpi in riserva).' : 'Caricatore vuoto e nessuna riserva: i colpi si comprano solo dal tizio losco.', 'warn', 2600);
      S.fireCd = 0.25;
      updateAmmoUi();
      return;
    }
    gs.mag -= 1;
    S.fireCd = def.cooldown;
    S.shot = { t: 0, dur: 0.26, def: def };
    if (window.sfx) window.sfx(def.sfx);
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw);
    let best = null, bd = 1e9;
    for (let i = 0; i < S.npcs.length; i++) {
      const c = S.npcs[i];
      if (!c || c.state === 'down' || c.state === 'dead') continue;
      const dx = c.x - pino.x, dz = c.z - pino.z, d = Math.hypot(dx, dz);
      if (d < 0.25 || d > def.range) continue;
      const dot = (dx * fx + dz * fz) / d;
      const cone = d < 4.5 ? 0.82 : 0.95;
      if (dot < cone) continue;
      if (d < bd && lineClear3D(pino.x, pino.z, c.x, c.z)) { bd = d; best = c; }
    }
    const endD = best ? bd : traceEnd3D(pino.x, pino.z, fx, fz, def.range);
    let mx, my, mz;
    if (isFirstPersonNow() && camera) {
      const pitch = S.fpPitch || 0, cp = Math.cos(pitch);
      mx = camera.position.x + fx * cp * 0.6 + fz * 0.14;
      my = camera.position.y + Math.sin(pitch) * 0.6 - 0.14;
      mz = camera.position.z + fz * cp * 0.6 - fx * 0.14;
    } else {
      mx = pino.x + fx * 0.55 + fz * 0.24; my = 1.44; mz = pino.z + fz * 0.55 - fx * 0.24;
    }
    const ex = (best ? best.x : pino.x + fx * endD);
    const ez = (best ? best.z : pino.z + fz * endD);
    const ey = best ? 1.22 : 1.32;
    spawnShotFx3D(mx, my, mz, ex, ey, ez, def);
    updateHud3D();
    updateAmmoUi();
    if (best) killNpcByShot3D(best, def);
    S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  function killNpcByShot3D(c, def) {
    if (!c || c.state === 'dead') return;
    c.hp = 0;
    c.state = 'dead'; c.deadT = 40; c.deadSec = -1; c.carried = false; c.hitT = 0; c.attackCd = 0; c.angryT = 0;
    const dx = c.x - pino.x, dz = c.z - pino.z, d = Math.hypot(dx, dz) || 1;
    const nx = c.x + dx / d * 0.45, nz = c.z + dz / d * 0.45;
    if (!blocked3D(nx, nz)) { c.x = nx; c.z = nz; }
    S.kills += 1;
    float3d(c.x, 2.0, c.z, '💀 ELIMINATO', '#ff7a6b');
    if (window.sfx) window.sfx('hit');
    toast3d('Colpo a segno: ' + c.name + ' è eliminato. I passanti scappano e la polizia è in allerta!', 'warn', 3000);
    if (window.GameMeta) window.GameMeta.unlock('ko1');
    for (let i = 0; i < S.npcs.length; i++) {
      const o = S.npcs[i];
      if (o !== c && o.state === 'walk' && Math.hypot(o.x - c.x, o.z - c.z) < 9 && Math.random() < 0.9) {
        o.state = 'flee'; o.fleeT = 3.4; refreshNpcTag(o);
      }
    }
    alertPolice(100, c.x, c.z, 32);
    refreshNpcTag(c);
    updateHud3D();
  }

  function updateGuns3D(dt) {
    if (S.fireCd > 0) S.fireCd -= dt;
    updateShotFx3D(dt);
    if (S.shopOpen || S.storageOpen || S.autoOpen || S.elecOpen || S.shadyOpen || S.phoneOpen || S.unboxing || S.sleepT > 0) {
      S.reload = null;
      return;
    }
    if (S.reload) {
      if (S.koTimer > 0 || S.roll || S.driving) {
        S.reload = null;
      } else {
        const q = S.reload; q.t += dt;
        const k = 1 - Math.exp(-12 * dt);
        pino.rightArm.rotation.x = lerp(pino.rightArm.rotation.x, -0.85, k);
        pino.rightArm.rotation.y = lerp(pino.rightArm.rotation.y, 0, k);
        pino.rightArm.rotation.z = lerp(pino.rightArm.rotation.z, 0.42, k);
        pino.leftArm.rotation.x = lerp(pino.leftArm.rotation.x, -0.7, k);
        pino.leftArm.rotation.z = lerp(pino.leftArm.rotation.z, -0.5, k);
        if (q.t >= q.dur) finishReload3D();
        return;
      }
    }
    if (S.shot) {
      const q = S.shot; q.t += dt;
      const d = q.def; const ph = clamp(q.t / q.dur, 0, 1);
      const kick = Math.sin(Math.PI * Math.min(1, ph * 1.3));
      pino.rightArm.rotation.x = -1.48 + (0.34 + 0.18 * d.recoil) * kick;
      pino.rightArm.rotation.y = -0.08;
      pino.rightArm.rotation.z = 0.12;
      pino.leftArm.rotation.x = -1.05 + 0.2 * kick;
      pino.leftArm.rotation.z = -0.32;
      if (ph >= 1) S.shot = null;
      return;
    }
    const d = selectedWeapon();
    if (!d) return;
    if (S.koTimer > 0 || S.roll || S.driving || S.punch) return;
    if (S.smoke && S.smoke.t < SMOKE_ANIM_DUR) return;
    if (S.vape && S.vape.t < 0.75) return;
    const k = 1 - Math.exp(-12 * dt);
    const rifle = d.id === 'rifle';
    pino.rightArm.rotation.x = lerp(pino.rightArm.rotation.x, rifle ? -1.32 : -1.42, k);
    pino.rightArm.rotation.y = lerp(pino.rightArm.rotation.y, rifle ? -0.22 : -0.08, k);
    pino.rightArm.rotation.z = lerp(pino.rightArm.rotation.z, 0.14, k);
    pino.leftArm.rotation.x = lerp(pino.leftArm.rotation.x, -1.2, k);
    pino.leftArm.rotation.z = lerp(pino.leftArm.rotation.z, -0.34, k);
  }

  /* ---------- OPEN WORLD: FUMO (CANNA E SIGARETTA) ---------- */
  function updateFxUi() {
    const high = S.active && S.mode === 'open' && S.highT > 0;
    const nic = S.active && S.mode === 'open' && !high && S.nicT > 0;
    if (fx3d) { fx3d.classList.toggle('high', high); fx3d.classList.toggle('nic', nic); }
    if (modeRoot) { modeRoot.classList.toggle('fx-high', high); modeRoot.classList.toggle('fx-nic', nic); }
    if (fxChip3d) {
      let txt = '', cls = '';
      if (high) { txt = '🌿 Sballo · ' + Math.ceil(S.highT) + 's'; cls = 'high'; }
      else if (nic) { txt = '🚬 Sigaretta · ' + Math.ceil(S.nicT) + 's'; cls = 'nic'; }
      fxChip3d.classList.toggle('hidden', !txt);
      fxChip3d.classList.toggle('nic', cls === 'nic');
      fxChip3d.classList.toggle('high', cls === 'high');
      if (txt && fxChip3d.textContent !== txt) fxChip3d.textContent = txt;
    }
  }

  function stopSmoking3D() {
    S.highT = 0; S.nicT = 0; S.smoke = null; S.vape = null; smokeTimer = 0;
    if (smokeProp) {
      smokeProp.visible = false;
      const ud = smokeProp.userData;
      if (ud && ud.ecig) ud.ecig.visible = false;
      if (ud && ud.led) ud.led.material.emissiveIntensity = 0;
    }
    updateFxUi();
  }

  /* ---------- OPEN WORLD: SIGARETTA ELETTRONICA (10 TIRI) ---------- */
  function vape3D() {
    if (!S.active || S.state !== 'play' || S.mode !== 'open' || S.pendingWin > 0) return;
    if (S.roll || S.koTimer > 0 || S.shopOpen || S.storageOpen || S.driving || S.autoOpen || S.sleepT > 0) return;
    if (S.vape) return;
    if (S.smoke && S.smoke.t < SMOKE_ANIM_DUR) return;
    ensureToolSlot();
    let idx = -1;
    for (let i = 0; i < S.inv.length; i++) {
      const s = S.inv[i];
      if (s && s.kind === 'ecig' && s.n > 0) { idx = i; if (i === S.invSel) break; }
    }
    if (idx < 0) {
      toast3d('Non hai una e-cig carica: comprala allo Shop 24H di Nadia (€' + ECIG_PRICE + ', ' + ECIG_PUFFS + ' tiri).', 'warn', 3000);
      if (window.sfx) window.sfx('deny');
      return;
    }
    const it = S.inv[idx];
    it.n -= 1;
    const left = Math.max(0, it.n);
    if (left <= 0) S.inv[idx] = null;
    if (S.invSel !== idx) { S.invSel = idx; renderHotbar3D(); updateToolUi3D(); }
    S.punch = null;
    S.vape = { t: 0, dur: ECIG_ANIM_DUR, left: left, puffT: 0 };
    if (window.sfx) window.sfx('click');
    float3d(pino.x, 2.1, pino.z, left > 0 ? 'E-cig · ' + left + '/' + ECIG_PUFFS + ' tiri' : 'E-cig scarica 0/' + ECIG_PUFFS, left > 0 ? '#8fe6ff' : '#ffab6b');
    if (left <= 0) toast3d('Ultimo tiro: la sigaretta elettronica è scarica (0/' + ECIG_PUFFS + ').', 'warn', 2600);
    else toast3d('Tiro di e-cig: restano ' + left + '/' + ECIG_PUFFS + ' tiri.', 'good', 1600);
    updateHud3D();
    S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  function spawnVapePuff(atMouth) {
    let puff = null;
    for (let i = 0; i < smokePuffs.length; i++) if (smokePuffs[i].life <= 0) { puff = smokePuffs[i]; break; }
    if (!puff) return;
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw), rx = fz, rz = -fx;
    if (atMouth) puff.sp.position.set(pino.x + fx * 0.34 + rx * 0.08, 1.6, pino.z + fz * 0.34 + rz * 0.08);
    else puff.sp.position.set(pino.x + fx * 0.24 + rx * 0.28, 1.1, pino.z + fz * 0.24 + rz * 0.28);
    puff.vx = fx * rand(0.1, 0.26) + rand(-0.06, 0.06);
    puff.vz = fz * rand(0.1, 0.26) + rand(-0.06, 0.06);
    puff.vy = rand(0.22, 0.46);
    puff.max = rand(1.6, 2.4);
    puff.life = puff.max;
    puff.mat.color.setHex(0xf1f7ff);
    puff.sp.scale.setScalar(atMouth ? 0.14 : 0.22);
    puff.sp.visible = true;
  }

  function updateVape3D(dt) {
    const q = S.vape;
    if (!q) return;
    q.t += dt;
    const drawEnd = 0.7, total = q.dur + 0.5;
    const drawing = q.t < drawEnd;
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw), rx = fz, rz = -fx;
    if (smokeProp) {
      smokeProp.visible = !S.roll && !isFirstPersonNow();
      const ud = smokeProp.userData;
      if (ud && ud.joint) ud.joint.visible = false;
      if (ud && ud.cig) ud.cig.visible = false;
      if (ud && ud.ecig) {
        ud.ecig.visible = true;
        if (drawing) ud.ecig.position.set(pino.x + fx * 0.3 + rx * 0.1, 1.55 + Math.sin(q.t * 22) * 0.006, pino.z + fz * 0.3 + rz * 0.1);
        else ud.ecig.position.set(pino.x + fx * 0.16 + rx * 0.3, 1.02, pino.z + fz * 0.16 + rz * 0.3);
        smokeProp.rotation.set(0.2, pino.yaw, drawing ? -0.35 : 0.15);
      }
      if (ud && ud.led) {
        // LED/resistenza: si illumina e pulsa durante il tiro, poi si spegne
        const pulse = drawing ? 0.55 + 0.45 * Math.abs(Math.sin(q.t * 18)) : Math.max(0, 1 - (q.t - drawEnd) * 4) * 0.5;
        ud.led.material.emissiveIntensity = pulse * 3.4;
      }
    }
    if (drawing) {
      pino.rightArm.rotation.set(-2.05 + Math.sin(q.t * 16) * 0.02, 0.25, -0.42);
      pino.leftArm.rotation.set(0, 0, -0.07);
    }
    q.puffT -= dt;
    if (drawing && q.puffT <= 0) { q.puffT = 0.085; spawnVapePuff(true); }
    else if (!drawing && q.puffT <= 0 && q.t < total - 0.3) { q.puffT = 0.13; spawnVapePuff(false); }
    if (q.t >= total) {
      S.vape = null;
      if (smokeProp) {
        smokeProp.visible = false;
        const ud = smokeProp.userData;
        if (ud && ud.ecig) ud.ecig.visible = false;
        if (ud && ud.led) ud.led.material.emissiveIntensity = 0;
      }
    }
  }

  function smoke3D(kind) {
    if (!S.active || S.state !== 'play' || S.mode !== 'open' || S.pendingWin > 0) return;
    if (S.roll || S.koTimer > 0 || S.shopOpen || S.driving || S.autoOpen) return;
    if (S.vape && S.vape.t < 0.75) return;
    if (kind === 'joint') {
      if (S.highT > 0) { toast3d('Sei già sballato: aspetta che passi.', 'info', 2000); if (window.sfx) window.sfx('deny'); return; }
      if (S.joints <= 0) { toast3d("Non hai canne pronte. Compra l'erba da Omar e rolla con R.", 'warn', 2800); if (window.sfx) window.sfx('deny'); return; }
      S.joints -= 1;
      S.punch = null;
      S.smoke = { kind: 'joint', t: 0 };
      S.highT = JOINT_HIGH_DUR;
      smokeTimer = 0;
      if (window.sfx) window.sfx('restock');
      toast3d('Fumi la canna: sballo per ' + JOINT_HIGH_DUR + 's. Offerte +€' + JOINT_BONUS + ', colpi più leggeri, ma la polizia ti nota di più!', 'good', 3800);
      if (window.GameMeta) window.GameMeta.unlock('smoke1');
    } else {
      if (S.nicT > 0) { toast3d('Stai ancora fumando la sigaretta.', 'info', 1800); if (window.sfx) window.sfx('deny'); return; }
      if (S.smoke && S.smoke.kind === 'joint') { toast3d('Finisci prima la canna.', 'info', 1800); if (window.sfx) window.sfx('deny'); return; }
      if (invCount('sig') <= 0) { toast3d('Non hai sigarette: comprale allo Shop 24H, sul marciapiede a destra.', 'warn', 3000); if (window.sfx) window.sfx('deny'); return; }
      invRemove('sig', 1);
      S.punch = null;
      S.smoke = { kind: 'cig', t: 0 };
      S.nicT = CIG_EFFECT_DUR;
      smokeTimer = 0;
      let calmed = 0;
      for (let i = 0; i < S.npcs.length; i++) {
        const c = S.npcs[i];
        if (c.state === 'angry' && Math.hypot(c.x - pino.x, c.z - pino.z) < 6.5) {
          c.state = 'walk'; c.hp = c.maxHp; c.angryT = 0; c.attackCd = 1; c.root.rotation.z = 0;
          refreshNpcTag(c); calmed++;
        }
      }
      S.hp = Math.min(100, S.hp + 10);
      updateHpUi();
      if (window.sfx) window.sfx('click');
      toast3d(calmed ? 'Fumi una sigaretta: ' + calmed + ' passanti si calmano e tu recuperi 10 di vita.' : 'Fumi una sigaretta: +10 vita e nervi calmi.', 'good', 2800);
    }
    refreshAllNpcTags();
    updateHud3D();
    updateFxUi();
    S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  function updateFxTimers(dt) {
    if (S.highT > 0) S.highT = Math.max(0, S.highT - dt);
    if (S.nicT > 0) S.nicT = Math.max(0, S.nicT - dt);
    if (S.smoke) {
      const over = S.smoke.kind === 'joint' ? S.highT <= 0 : S.nicT <= 0;
      if (over) S.smoke = null;
    }
    updateFxUi();
  }

  function spawnSmokePuff(kind, atMouth) {
    let puff = null;
    for (let i = 0; i < smokePuffs.length; i++) if (smokePuffs[i].life <= 0) { puff = smokePuffs[i]; break; }
    if (!puff) return;
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw), rx = fz, rz = -fx;
    if (atMouth) puff.sp.position.set(pino.x + fx * 0.3 + rx * 0.1, 1.6, pino.z + fz * 0.3 + rz * 0.1);
    else puff.sp.position.set(pino.x + fx * 0.22 + rx * 0.3, 1.02, pino.z + fz * 0.22 + rz * 0.3);
    puff.vx = fx * rand(0.12, 0.3) + rand(-0.08, 0.08);
    puff.vz = fz * rand(0.12, 0.3) + rand(-0.08, 0.08);
    puff.vy = kind === 'joint' ? rand(0.38, 0.6) : rand(0.28, 0.46);
    puff.max = kind === 'joint' ? rand(1.5, 2.0) : rand(1.0, 1.4);
    puff.life = puff.max;
    puff.mat.color.setHex(kind === 'joint' ? 0xcfd8c4 : 0xe9e6e0);
    puff.sp.scale.setScalar(kind === 'joint' ? 0.24 : 0.18);
    puff.sp.visible = true;
  }

  function updateSmokePuffs(dt) {
    for (let i = 0; i < smokePuffs.length; i++) {
      const p = smokePuffs[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.sp.visible = false; p.mat.opacity = 0; continue; }
      const k = p.life / p.max;
      p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt;
      p.vy += 0.12 * dt;
      const sc = p.sp.scale.x;
      if (sc < 0.95) p.sp.scale.setScalar(sc + dt * 0.28);
      p.mat.opacity = Math.min(1, (1 - k) * 6) * Math.min(1, k * 3) * 0.6;
    }
  }

  function updateSmoke3D(dt) {
    const q = S.smoke;
    if (!q) { if (smokeProp && !S.vape) smokeProp.visible = false; return; }
    q.t += dt;
    const anim = q.t < SMOKE_ANIM_DUR;
    const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw), rx = fz, rz = -fx;
    if (smokeProp) {
      smokeProp.visible = !S.roll && !isFirstPersonNow();
      const ud = smokeProp.userData;
      if (ud && ud.joint) ud.joint.visible = q.kind === 'joint';
      if (ud && ud.cig) ud.cig.visible = q.kind === 'cig';
      if (ud && ud.ecig) ud.ecig.visible = false;
      if (anim) smokeProp.position.set(pino.x + fx * 0.3 + rx * 0.12, 1.55 + Math.abs(Math.sin(q.t * 16)) * 0.006, pino.z + fz * 0.3 + rz * 0.12);
      else smokeProp.position.set(pino.x + fx * 0.12 + rx * 0.29, 0.96, pino.z + fz * 0.12 + rz * 0.29);
      smokeProp.rotation.set(0.2, pino.yaw, q.kind === 'joint' ? -0.35 : 0.15);
    }
    if (anim) {
      // braccio alzato: porta la canna/sigaretta alla bocca
      pino.rightArm.rotation.set(-2.05 + Math.sin(q.t * 16) * 0.02, 0, -0.42);
      pino.leftArm.rotation.set(0, 0, -0.07);
      pino.rightArm.rotation.y = 0.25;
    }
    smokeTimer -= dt;
    if (smokeTimer <= 0) {
      smokeTimer = 0.2;
      spawnSmokePuff(q.kind, anim);
    }
  }

  /* ---------- OPEN WORLD: POLIZIA ---------- */
  function copLanePoint(lane, t) {
    return { x: lerp(lane.a.x, lane.b.x, t), z: lerp(lane.a.z, lane.b.z, t) };
  }

  function refreshCopTag(c) {
    if (!c.tagEl) return;
    const chase = c.state === 'chase';
    c.tagEl.className = 'tag3d dealer cop is-hidden' + (chase ? ' chase' : '');
    c.tagEl.innerHTML = chase
      ? '<span class="tag-badge">!</span><span class="tag-dealer-text"><span class="tag-name">Polizia</span><small>ti sta inseguendo</small></span>'
      : '<span class="tag-badge">P</span><span class="tag-dealer-text"><span class="tag-name">Poliziotto</span><small>' + (S.wanted >= POLICE_CHASE ? 'ti cerca' : 'in ronda') + '</small></span>';
  }

  function spawnCop3D(laneIndex) {
    if (!S.active || S.cops.length >= COP_CAP) return null;
    const lane = COP_LANES[laneIndex % COP_LANES.length];
    const person = createPerson({
      hood: false, sleeve: 'long', skin: pick(SKINS3), shirt: '#21457c', shirtDark: '#17325c',
      pants: '#16223a', shoes: '#101114', sole: '#20222a', hair: pick(HAIRS3), style: 'cap', capColor: 0x1b3c70, scale: 1.0
    });
    // mostrina e cintura
    addMesh(person.root, new T.BoxGeometry(0.085, 0.06, 0.02), new T.MeshStandardMaterial({ color: 0xffd84a, emissive: 0xffb400, emissiveIntensity: 0.55, roughness: 0.45 }), 0.12, 1.27, 0.165);
    addMesh(person.root, new T.BoxGeometry(0.42, 0.07, 0.31), std(0x11161f, 0.7, 0.2), 0, 0.92, 0);
    const pos = copLanePoint(lane, rand(0.15, 0.85));
    const dir = Math.random() < 0.5 ? 1 : -1;
    const end = dir > 0 ? lane.b : lane.a;
    const yaw = Math.atan2(end.x - pos.x, end.z - pos.z);
    person.root.position.set(pos.x, person.baseY, pos.z);
    person.root.rotation.y = yaw;
    scene.add(person.root);
    const tagEl = document.createElement('div');
    tagEl.className = 'tag3d dealer cop is-hidden';
    tagsEl.appendChild(tagEl);
    const c = { id: S.nextCopId++, person: person, root: person.root, tagEl: tagEl, state: 'patrol', x: pos.x, z: pos.z, yaw: yaw, lane: lane, dir: dir, speed: COP_SPEED, tagY: 2.46, stuckT: 0 };
    refreshCopTag(c);
    S.cops.push(c);
    return c;
  }

  function removeCop3D(c) {
    if (!c) return;
    if (c.root) { scene.remove(c.root); disposePerson3D(c.root); }
    if (c.tagEl && c.tagEl.parentNode) c.tagEl.parentNode.removeChild(c.tagEl);
    const i = S.cops.indexOf(c);
    if (i >= 0) S.cops.splice(i, 1);
  }

  function removeAllCops3D() {
    for (let i = S.cops.length - 1; i >= 0; i--) removeCop3D(S.cops[i]);
    S.cops.length = 0;
  }

  function nearestCopDist() {
    let best = 1e9;
    for (let i = 0; i < S.cops.length; i++) {
      const c = S.cops[i];
      const d = Math.hypot(c.x - pino.x, c.z - pino.z);
      if (d < best) best = d;
    }
    return best;
  }

  // Un'azione illegale vista da un poliziotto entro "range" aumenta la ricerca
  function alertPolice(amount, x, z, range) {
    if (S.mode !== 'open' || !S.active) return;
    let seen = false;
    for (let i = 0; i < S.cops.length; i++) {
      const c = S.cops[i];
      if (Math.hypot(c.x - x, c.z - z) <= (range || 8)) { seen = true; break; }
    }
    if (!seen) return;
    S.alertT = 2.6;
    S.wanted = clamp(S.wanted + amount, 0, 100);
    updateWantedUi();
  }

  function bustPlayer3D(cop) {
    if (S.bustCd > 0 || S.koTimer > 0) return;
    if (S.driving) forceExitCar3D();
    S.bustCd = 3.0;
    const fine = Math.min(S.money, 8 + Math.floor(Math.random() * 8));
    S.money -= fine;
    const lostJ = S.joints, lostW = invCount('weed');
    S.joints = 0; invRemove('weed', 999);
    S.wanted = 0; S.chased = false; S.alertT = 0;
    stopSmoking3D();
    S.koTimer = 1.45;
    input.clear();
    closeShop3D();
    hidePrompt3D();
    if (window.sfx) window.sfx('caught');
    if (fine > 0) float3d(pino.x, 2.1, pino.z, '-€' + fine, '#ff7a6b');
    let msg = 'La polizia ti ha fermato: multa €' + fine + '.';
    if (lostJ + lostW > 0) msg += ' Merce sequestrata: ' + lostJ + ' canne, ' + lostW + " dosi d'erba.";
    toast3d(msg + ' Torni al parco.', 'warn', 4400);
    for (let i = 0; i < S.cops.length; i++) {
      const c = S.cops[i];
      if (c.state === 'chase') { c.state = 'return'; refreshCopTag(c); }
    }
    for (let i = 0; i < S.npcs.length; i++) {
      const n = S.npcs[i];
      if (n.state === 'angry') { n.state = 'walk'; n.hp = n.maxHp; n.angryT = 0; n.root.rotation.z = 0; refreshNpcTag(n); }
    }
    refreshAllNpcTags();
    updateHud3D();
  }

  function updatePolice3D(dt) {
    if (S.alertT > 0) S.alertT -= dt;
    if (S.bustCd > 0) S.bustCd -= dt;
    const nearest = nearestCopDist();
    // vista della polizia: fumo di canna o merce in vista
    if (S.koTimer <= 0 && S.state === 'play' && S.bustCd <= 0) {
      const seenSmoke = (S.highT > 0 || (S.smoke && S.smoke.kind === 'joint')) && nearest < 6.5;
      const seenGoods = (S.joints > 0 || invCount('weed') > 0) && nearest < 3.0;
      if (seenSmoke) { S.wanted = clamp(S.wanted + 26 * dt, 0, 100); S.alertT = Math.max(S.alertT, 0.6); }
      else if (seenGoods) { S.wanted = clamp(S.wanted + 18 * dt, 0, 100); S.alertT = Math.max(S.alertT, 0.4); }
      if (S.alertT <= 0 && S.wanted > 0) S.wanted = Math.max(0, S.wanted - (nearest > 4.5 ? 11 : 2.5) * dt);
    }
    // da inseguimento a calma: semina
    if (S.wanted >= POLICE_CHASE) {
      if (!S.chased) {
        S.chased = true;
        toast3d('La polizia ti ha visto! Scappa e resta fuori dalla sua vista.', 'warn', 3200);
        if (window.sfx) window.sfx('alert');
      }
    } else if (S.chased && S.wanted <= POLICE_CALM) {
      S.chased = false;
      toast3d('Seminati! La polizia ha smesso di cercarti.', 'good', 2600);
      if (window.sfx) window.sfx('streak');
      if (window.GameMeta) window.GameMeta.unlock('police1');
      for (let i = 0; i < S.cops.length; i++) refreshCopTag(S.cops[i]);
    }
    updateWantedUi();

    const chasing = S.wanted >= POLICE_CHASE && S.koTimer <= 0 && S.state === 'play';
    for (let i = 0; i < S.cops.length; i++) {
      const c = S.cops[i];
      if (chasing) {
        if (c.state !== 'chase') { c.state = 'chase'; refreshCopTag(c); }
        const dx = pino.x - c.x, dz = pino.z - c.z, dist = Math.hypot(dx, dz) || 0.001;
        c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        if (dist > 1.0) {
          const step = COP_CHASE_SPEED * dt;
          const nx = c.x + dx / dist * step, nz = c.z + dz / dist * step;
          const bx = !blocked3D(nx, c.z), bz = !blocked3D(c.x, nz);
          if (bx) c.x = nx;
          if (bz && (bx || !blocked3D(nx, nz))) c.z = nz;
          animatePerson(c.person, dt, true);
        } else {
          animatePerson(c.person, dt, false);
          if (S.bustCd <= 0 && dist < 1.2) bustPlayer3D(c);
        }
        c.root.position.set(c.x, c.person.baseY, c.z);
        c.root.rotation.set(0, c.yaw, 0);
      } else if (c.state === 'chase' || c.state === 'return') {
        if (c.state !== 'return') { c.state = 'return'; refreshCopTag(c); }
        // torna al punto piu vicino della sua corsia (dal cortile passa prima dal cancello)
        const l = c.lane, abx = l.b.x - l.a.x, abz = l.b.z - l.a.z;
        const t = clamp(((c.x - l.a.x) * abx + (c.z - l.a.z) * abz) / (abx * abx + abz * abz), 0.05, 0.95);
        const w = copLanePoint(l, t);
        const inCourt = c.z < -9.9 && Math.abs(c.x) < 17;
        const tx = inCourt ? GATE.x : w.x, tz = inCourt ? GATE.outZ : w.z;
        const dx = tx - c.x, dz = tz - c.z, dist = Math.hypot(dx, dz);
        if (!inCourt && dist < 0.45) {
          c.state = 'patrol'; c.stuckT = 0; c.lastDist = null;
          c.dir = Math.hypot(c.x - l.b.x, c.z - l.b.z) < Math.hypot(c.x - l.a.x, c.z - l.a.z) ? 1 : -1;
          refreshCopTag(c);
        } else {
          const step = 2.3 * dt;
          const nx = c.x + dx / dist * step, nz = c.z + dz / dist * step;
          if (!blocked3D(nx, c.z)) c.x = nx;
          if (!blocked3D(c.x, nz)) c.z = nz;
          c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-8 * dt));
          animatePerson(c.person, dt, true);
          // bloccato da un muro o da un ostacolo: se non avanza, torna sulla corsia
          const nd = Math.hypot(tx - c.x, tz - c.z);
          if (c.lastDist != null && nd > c.lastDist - step * 0.4) c.stuckT += dt; else c.stuckT = 0;
          c.lastDist = nd;
          if (c.stuckT > 1.4) {
            c.x = w.x; c.z = w.z; c.stuckT = 0; c.lastDist = null;
            c.state = 'patrol';
            c.dir = Math.hypot(c.x - l.b.x, c.z - l.b.z) < Math.hypot(c.x - l.a.x, c.z - l.a.z) ? 1 : -1;
            refreshCopTag(c);
          }
        }
        c.root.position.set(c.x, c.person.baseY, c.z);
        c.root.rotation.set(0, c.yaw, 0);
      } else {
        // ronda lungo la corsia
        const end = c.dir > 0 ? c.lane.b : c.lane.a;
        const dx = end.x - c.x, dz = end.z - c.z, dist = Math.hypot(dx, dz);
        const step = c.speed * dt;
        if (dist <= step + 0.001) { c.dir *= -1; }
        else {
          c.x += dx / dist * step; c.z += dz / dist * step;
          c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-7 * dt));
        }
        animatePerson(c.person, dt, true);
        c.root.position.set(c.x, c.person.baseY, c.z);
        c.root.rotation.set(0, c.yaw, 0);
      }
    }
  }

  function finishSaleOpen3D(c, offer) {
    S.joints -= 1;
    S.money += offer;
    pino.root.rotation.z = 0; pino.root.rotation.x = 0;
    c.root.rotation.z = 0; c.root.rotation.x = 0;
    if (window.sfx) window.sfx('sale');
    float3d(c.x, c.tagY + 0.05, c.z, '+€' + offer, '#ffe26b');
    S.state = 'play';
    input.clear(); hidePrompt3D();
    if (c.school) {
      // ragazzo del bagno: esce nel corridoio e torna dopo un po'
      c.state = 'leave';
      c.yaw = Math.atan2(c.leaveX - c.x, c.leaveZ - c.z);
      refreshBuyerTag(c);
      toast3d(c.name + ' esce dal bagno contento. +€' + offer + '.', 'good', 2000);
      refreshAllNpcTags();
    } else {
      alertPolice(36, pino.x, pino.z, 8);
      c.state = 'flee'; c.fleeT = 3.0;
      refreshNpcTag(c);
      toast3d(c.name + ' è andato via contento. +€' + offer + '.', 'good', 2000);
      refreshAllNpcTags();
      if (S.npcs.length < 4) S.npcTimer = Math.min(S.npcTimer, 0.6);
    }
    updateHud3D(); updateZone3D();
    S.target = computeTarget3D(); updatePrompt3D();
    if (window.syncTouch) window.syncTouch();
    queueSave3D();
  }

  function updateOpenPlay3D(dt) {
    animatePerson(dealer, dt, false);
    if (clerk) animatePerson(clerk, dt, false);
    if (autoSeller) animatePerson(autoSeller, dt, false);
    if (shadyNpc) animatePerson(shadyNpc, dt, false);
    updateFxTimers(dt);
    updateSmokePuffs(dt);
    // Pino steso: si rialza al parco
    if (S.koTimer > 0) {
      S.koTimer -= dt;
      if (smokeProp) smokeProp.visible = false;
      const k = 1 - Math.exp(-10 * dt);
      pino.root.rotation.x = lerp(pino.root.rotation.x, -1.3, k);
      pino.root.position.y = lerp(pino.root.position.y, pino.baseY + 0.26, k);
      pino.root.position.x = pino.x; pino.root.position.z = pino.z;
      if (S.koTimer <= 0) {
        pino.x = PLAYER_START.x; pino.z = PLAYER_START.z; pino.yaw = Math.PI;
        S.hp = 100; S.hurtT = 0;
        S.wanted = 0; S.chased = false; S.alertT = 0;
        resetPose(pino);
        pino.root.position.set(pino.x, pino.baseY, pino.z); pino.root.rotation.set(0, pino.yaw, 0);
        toast3d('Sei di nuovo in piedi. Occhio a passanti arrabbiati e polizia!', 'info', 2800);
        desiredCameraPosition(S.camPos); S.camLook.set(pino.x, 1.28, pino.z - 2.2);
        updateHud3D();
      }
      updateNpcs3D(dt);
      updatePolice3D(dt);
      hidePrompt3D();
      updateZone3D();
      return;
    }
    // Rolling in corso
    if (S.roll) {
      updateRoll3D(dt);
      updateNpcs3D(dt);
      updatePolice3D(dt);
      updateZone3D();
      return;
    }
    updatePlayer3D(dt);
    updateSmoke3D(dt);
    updateVape3D(dt);
    updatePunch3D(dt);
    updateGuns3D(dt);
    updateNpcs3D(dt);
    updatePolice3D(dt);
    // rigenerazione lenta della vita (più rapida con lo sballo)
    if (S.hurtT > 0) S.hurtT -= dt;
    else if (S.hp < 100) { S.hp = Math.min(100, S.hp + (S.highT > 0 ? 9 : 5) * dt); updateHpUi(); }
    S.target = computeTarget3D();
    updatePrompt3D();
    updateZone3D();
  }

  /* ---------- MOVIMENTO GIOCATORE ---------- */
  function updatePlayer3D(dt) {
    if (S.pendingWin > 0 || S.sleepT > 0) {
      pino.root.position.x = pino.x; pino.root.position.z = pino.z; pino.root.rotation.y = pino.yaw;
      animatePerson(pino, dt, false);
      return;
    }
    // in auto guida la fisica dell'auto
    if (S.driving) {
      pino.root.position.x = pino.x; pino.root.position.z = pino.z; pino.root.rotation.y = pino.yaw;
      animatePerson(pino, dt, false);
      return;
    }
    // fermo mentre sceglie allo shop, l'armadio, l'autosalone o mentre si porta la canna/sigaretta alla bocca
    if (S.storageOpen || S.shopOpen || S.autoOpen || S.elecOpen || S.shadyOpen || S.phoneOpen || S.unboxing || (S.smoke && S.smoke.t < SMOKE_ANIM_DUR) || (S.vape && S.vape.t < 0.75)) {
      pino.root.position.x = pino.x; pino.root.position.z = pino.z; pino.root.rotation.y = pino.yaw;
      animatePerson(pino, dt, false);
      return;
    }
    let moving = false;
    const moveSpeed = SPEED * (S.carriedNpc ? CARRY_SPEED_MULT : 1);
    if (S.firstPerson) {
      // Prima persona: frecce ← → girano, W/S avanti e indietro, A/D di lato
      let turn = 0;
      if (input.has('ArrowLeft')) turn += 1;
      if (input.has('ArrowRight')) turn -= 1;
      if (turn !== 0) pino.yaw += turn * 2.15 * dt;
      let fwd = 0, str = 0;
      if (input.has('KeyW') || input.has('ArrowUp')) fwd += 1;
      if (input.has('KeyS') || input.has('ArrowDown')) fwd -= 1;
      if (input.has('KeyA')) str -= 1;
      if (input.has('KeyD')) str += 1;
      if (fwd !== 0 || str !== 0) {
        const len = Math.hypot(fwd, str); fwd /= len; str /= len;
        const fx = Math.sin(pino.yaw), fz = Math.cos(pino.yaw);
        const rx = -Math.cos(pino.yaw), rz = Math.sin(pino.yaw);
        const mx = fx * fwd + rx * str, mz = fz * fwd + rz * str;
        const nx = pino.x + mx * moveSpeed * dt;
        if (!blocked3D(nx, pino.z, S.inHome, S.inSchool)) pino.x = nx;
        const nz = pino.z + mz * moveSpeed * dt;
        if (!blocked3D(pino.x, nz, S.inHome, S.inSchool)) pino.z = nz;
        moving = true;
      }
    } else {
      let ix = 0, iz = 0;
      if (input.has('KeyA') || input.has('ArrowLeft')) ix -= 1;
      if (input.has('KeyD') || input.has('ArrowRight')) ix += 1;
      if (input.has('KeyW') || input.has('ArrowUp')) iz -= 1;
      if (input.has('KeyS') || input.has('ArrowDown')) iz += 1;
      if (ix !== 0 || iz !== 0) {
        const len = Math.hypot(ix, iz); ix /= len; iz /= len;
        const nx = pino.x + ix * moveSpeed * dt;
        if (!blocked3D(nx, pino.z, S.inHome, S.inSchool)) pino.x = nx;
        const nz = pino.z + iz * moveSpeed * dt;
        if (!blocked3D(pino.x, nz, S.inHome, S.inSchool)) pino.z = nz;
        pino.yaw = angleLerp(pino.yaw, Math.atan2(ix, iz), 1 - Math.exp(-14 * dt));
        moving = true;
      }
    }
    pino.root.position.x = pino.x; pino.root.position.z = pino.z; pino.root.rotation.y = pino.yaw;
    animatePerson(pino, dt, moving);
  }

  function updatePlay3D(dt) {
    S.time += dt;
    if (S.streakTimer > 0) {
      S.streakTimer -= dt;
      if (S.streakTimer <= 0) { S.streakTimer = 0; S.streak = 0; updateStreak3D(); }
    }
    if (S.sleepT > 0) updateSleep3D(dt);
    if (S.pendingWin > 0) {
      S.pendingWin -= dt;
      if (S.pendingWin <= 0) { win3D(); return; }
    }
    if (S.mode === 'open') {
      updateOpenPlay3D(dt);
    } else {
      updatePlayer3D(dt);
      animatePerson(dealer, dt, false);
      updateCustomers3D(dt);
      S.target = computeTarget3D();
      updatePrompt3D();
      updateZone3D();
    }
    if (S.inSchool) updateSchool3D(dt);
    updateCar3D(dt);
    updateTags3D();
  }

  /* ---------- FASE 1: ACQUISTO (CON CUTSCENE) ---------- */
  function startBuyCutscene() {
    if (S.phase !== 'buy' || S.state !== 'play') return;
    S.state = 'cutscene';
    S.target = null;
    input.clear();
    releasePointerLock();
    hidePrompt3D();
    phase3d.classList.add('hidden');
    if (hud3d) hud3d.classList.add('cinematic');
    cutscene3d.classList.add('show');
    cutsceneCaption.textContent = captions3()[0];
    if (window.sfx) window.sfx('click');
    if (window.syncTouch) window.syncTouch();

    const p0 = { x: pino.x, z: pino.z };
    const f = new T.Vector3(SUPPLIER.x - p0.x, 0, SUPPLIER.z - p0.z);
    if (f.lengthSq() < 0.04) f.set(0.8, 0, 0.6);
    f.normalize();
    const M = new T.Vector3((p0.x + SUPPLIER.x) / 2, 0, (p0.z + SUPPLIER.z) / 2);
    const perp = new T.Vector3(f.z, 0, -f.x);
    const endCamPos = M.clone().addScaledVector(perp, 2.5).addScaledVector(f, 0.28);
    endCamPos.y = 1.55;
    const endCamLook = M.clone().addScaledVector(f, 0.02);
    endCamLook.y = 1.3;

    S.cut = {
      t: 0, dur: 4.9, captionIdx: 0,
      pino: { x: p0.x, z: p0.z, fromYaw: pino.yaw, toYaw: Math.atan2(SUPPLIER.x - p0.x, SUPPLIER.z - p0.z) },
      dealer: { fromYaw: dealer.yaw, toYaw: Math.atan2(p0.x - SUPPLIER.x, p0.z - SUPPLIER.z) },
      startCamPos: S.camPos.clone(), startCamLook: S.camLook.clone(),
      endCamPos: endCamPos, endCamLook: endCamLook, startFov: camera.fov
    };
    bagProp.visible = true; cashProp.visible = true;
    bagProp.scale.setScalar(1.12); cashProp.scale.setScalar(1.15);
    toastStack3d.innerHTML = '';
  }

  function updateCutscene3D(dt) {
    const q = S.cut;
    if (!q) return;
    q.t += dt;
    const t = q.t;

    // camera cinematografica
    const eCam = smooth(t / 0.7), eLook = smooth(t / 0.95);
    S.camPos.lerpVectors(q.startCamPos, q.endCamPos, eCam);
    S.camLook.lerpVectors(q.startCamLook, q.endCamLook, eLook);
    camera.position.copy(S.camPos);
    camera.lookAt(S.camLook);
    const fov = lerp(q.startFov, 42, eCam);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    // i due si mettono uno davanti all'altro
    const face = smooth(t / 0.5);
    pino.yaw = angleLerp(q.pino.fromYaw, q.pino.toYaw, face);
    dealer.yaw = angleLerp(q.dealer.fromYaw, q.dealer.toYaw, face);
    pino.root.position.set(q.pino.x, pino.baseY, q.pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    dealer.root.position.set(SUPPLIER.x, dealer.baseY, SUPPLIER.z);
    dealer.root.rotation.set(0, dealer.yaw, 0);

    // braccia: Pino allunga la mano destra (+X), Omar la sinistra (-X, lato camera)
    const raise = smooth((t - 0.3) / 0.65) * (1 - 0.6 * smooth((t - (q.dur - 0.4)) / 0.4));
    pino.rightArm.rotation.set(-1.22 * raise, 0, 0.07 - 0.22 * raise);
    pino.leftArm.rotation.set(-0.14 * raise, 0, -0.07 - 0.05 * raise);
    pino.leftLeg.rotation.x = 0; pino.rightLeg.rotation.x = 0;
    dealer.leftArm.rotation.set(-1.22 * raise, 0, -0.07 + 0.22 * raise);
    dealer.rightArm.rotation.set(-0.14 * raise, 0, 0.07 + 0.05 * raise);
    dealer.leftLeg.rotation.x = 0; dealer.rightLeg.rotation.x = 0;
    pino.root.position.y = pino.baseY + 0.008 + Math.sin(S.t * 2.1 + pino.idlePhase) * 0.006;
    dealer.root.position.y = dealer.baseY + 0.008 + Math.sin(S.t * 2.1 + dealer.idlePhase) * 0.006;
    pino.root.updateMatrixWorld(true);
    dealer.root.updateMatrixWorld(true);
    pino.handR.getWorldPosition(_v); // mano Pino
    dealer.handL.getWorldPosition(_v2); // mano Omar

    const camDirX = S.camPos.x, camDirZ = S.camPos.z;

    // banconota da €20: da Pino a Omar tra 0.75s e 1.6s
    if (t < 0.75) {
      _v.copy(_v); // resta nella mano di Pino
    } else if (t < 1.6) {
      const s = (t - 0.75) / 0.85, ss = smooth(s);
      _vv.lerpVectors(_v, _v2, ss);
      _vv.y += Math.sin(Math.PI * s) * 0.085;
      _v.copy(_vv);
    } else {
      _v.copy(_v2);
    }
    cashProp.position.copy(_v);
    cashProp.position.y += 0.005;
    _vv.set(cashProp.position.x - camDirX, 0, cashProp.position.z - camDirZ);
    cashProp.rotation.set(-0.12 + Math.sin(t * 2.2) * 0.04, Math.atan2(_vv.x, _vv.z) + 0.25, 0.05);

    // bustina trasparente: da Omar a Pino tra 1.0s e 1.95s
    if (t < 1.0) {
      _v.copy(_v2);
    } else if (t < 1.95) {
      const s = (t - 1.0) / 0.95, ss = smooth(s);
      _vv.lerpVectors(_v2, _v, ss);
      _vv.y += Math.sin(Math.PI * s) * 0.13;
      _v.copy(_vv);
    } else {
      _v.copy(_v); // (già la mano di Pino)
    }
    // _v a questo punto è stata sovrascritta: ricalcoliamo le mani per sicurezza
    pino.handR.getWorldPosition(_v);
    if (t < 1.0) {
      bagProp.position.copy(_v2);
    } else if (t < 1.95) {
      const s = (t - 1.0) / 0.95, ss = smooth(s);
      bagProp.position.lerpVectors(_v2, _v, ss);
      bagProp.position.y += Math.sin(Math.PI * s) * 0.13;
    } else {
      bagProp.position.copy(_v);
    }
    bagProp.position.y += 0.02;
    _vv.set(bagProp.position.x - camDirX, 0, bagProp.position.z - camDirZ);
    const sway = t >= 1.0 && t < 1.95 ? Math.sin(((t - 1.0) / 0.95) * Math.PI) * 0.35 : 0.08 * Math.sin(t * 1.8);
    bagProp.rotation.set(0.06, Math.atan2(_vv.x, _vv.z) + sway, 0.05);
    bagProp.scale.setScalar(1.12 + 0.07 * Math.sin(clamp((t - 1.9) / 0.5, 0, 1) * Math.PI));
    bagLight.position.copy(bagProp.position);
    bagLight.intensity = 1.25 * smooth(t / 0.6) * (1 - 0.3 * smooth((t - (q.dur - 0.5)) / 0.5));

    // didascalia
    const idx = t < 0.85 ? 0 : t < 2.4 ? 1 : 2;
    if (idx !== q.captionIdx) { q.captionIdx = idx; cutsceneCaption.textContent = captions3()[idx]; }

    if (q.t >= q.dur) finishBuyCutscene();
  }

  function finishBuyCutscene() {
    S.cut = null;
    S.phase = 'sell';
    S.stock = STOCK_SIZE;
    S.cost = BUY_PRICE;
    S.money = START_CASH - BUY_PRICE;
    S.sold = 0; S.revenue = 0; S.spawnTimer = 0; S.pendingWin = 0;
    S.state = 'play';
    cutscene3d.classList.remove('show');
    if (hud3d) hud3d.classList.remove('cinematic');
    phase3d.classList.remove('hidden');
    phase3d.classList.add('sell');
    phase3dText.textContent = 'Fase 2 · Vendi';
    bagProp.visible = false; cashProp.visible = false;
    bagProp.scale.setScalar(1); cashProp.scale.setScalar(1);
    bagLight.intensity = 0;
    pino.root.rotation.z = 0; pino.root.rotation.x = 0;
    dealer.root.rotation.z = 0; dealer.root.rotation.x = 0;
    // si torna subito alla telecamera di gioco (niente volo attraverso la città)
    camera.fov = 52; camera.updateProjectionMatrix();
    desiredCameraPosition(S.camPos);
    S.camLook.set(pino.x, 1.28, pino.z - 2.2);
    camera.position.copy(S.camPos);
    camera.lookAt(S.camLook);
    camera.updateMatrixWorld();
    input.clear();
    hidePrompt3D();
    for (let i = 0; i < SPOTS3.length; i++) spawnCustomer3D(i, true);
    updateHud3D(); updateZone3D();
    S.target = computeTarget3D();
    updatePrompt3D();
    if (window.sfx) window.sfx('restock');
    toast3d('Capitolo 2 · Acquisto fatto: 6 bustine. Ora vai alla scuola e vendile ai clienti.', 'good', 5000);
    if (window.syncTouch) window.syncTouch();
  }

  /* ---------- FASE 2: VENDITA ---------- */
  function startSale3D(cust) {
    if (S.state !== 'play' || !cust) return;
    const open = S.mode === 'open';
    if (open) {
      if (S.phase !== 'open' || S.joints <= 0) return;
    } else if (S.phase !== 'sell' || S.stock <= 0) return;
    S.state = 'sale';
    S.target = null;
    input.clear();
    hidePrompt3D();
    if (window.syncTouch) window.syncTouch();
    S.sale = {
      t: 0, dur: 0.95, cust: cust, offer: open ? openOffer(cust) : cust.offer, open: open,
      pinoFromYaw: pino.yaw, pinoToYaw: Math.atan2(cust.x - pino.x, cust.z - pino.z),
      custFromYaw: cust.yaw, custToYaw: Math.atan2(pino.x - cust.x, pino.z - cust.z)
    };
    bagPropSale.visible = true; cashPropSale.visible = true;
    bagPropSale.scale.setScalar(1);
    if (window.sfx) window.sfx('click');
  }

  function updateSale3D(dt) {
    const q = S.sale;
    if (!q) return;
    q.t += dt;
    const t = q.t, c = q.cust;
    const face = smooth(t / 0.2);
    pino.yaw = angleLerp(q.pinoFromYaw, q.pinoToYaw, face);
    c.yaw = angleLerp(q.custFromYaw, q.custToYaw, face);
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    c.root.position.set(c.x, c.person.baseY, c.z);
    c.root.rotation.set(0, c.yaw, 0);

    const raise = smooth(t / 0.2) * (1 - smooth((t - 0.72) / 0.22));
    pino.rightArm.rotation.set(-1.18 * raise, 0, 0.07 - 0.22 * raise);
    pino.leftArm.rotation.set(0, 0, -0.07);
    c.person.leftArm.rotation.set(-1.18 * raise, 0, -0.07 + 0.22 * raise);
    c.person.rightArm.rotation.set(0, 0, 0.07);
    pino.leftLeg.rotation.x = 0; pino.rightLeg.rotation.x = 0;
    c.person.leftLeg.rotation.x = 0; c.person.rightLeg.rotation.x = 0;
    pino.root.position.y = pino.baseY + 0.008 + Math.sin(S.t * 2.1 + pino.idlePhase) * 0.006;
    c.root.position.y = c.person.baseY + 0.008 + Math.sin(S.t * 2.1 + c.person.idlePhase) * 0.006;
    pino.root.updateMatrixWorld(true);
    c.root.updateMatrixWorld(true);
    pino.handR.getWorldPosition(_v);
    c.person.handL.getWorldPosition(_v2);

    // bustina: da Pino al cliente (0.08 - 0.55)
    if (t < 0.52) {
      const s = clamp((t - 0.08) / 0.45, 0, 1), ss = smooth(s);
      bagPropSale.position.lerpVectors(_v, _v2, ss);
      bagPropSale.position.y += Math.sin(Math.PI * s) * 0.08;
    } else {
      bagPropSale.position.copy(_v2);
    }
    bagPropSale.position.y += 0.02;
    _vv.set(bagPropSale.position.x - S.camPos.x, 0, bagPropSale.position.z - S.camPos.z);
    bagPropSale.rotation.set(0.05, Math.atan2(_vv.x, _vv.z) + 0.15, 0.05);

    // banconota: dal cliente a Pino (0.32 - 0.78)
    if (t < 0.78) {
      const s = clamp((t - 0.32) / 0.46, 0, 1), ss = smooth(s);
      cashPropSale.position.lerpVectors(_v2, _v, ss);
      cashPropSale.position.y += Math.sin(Math.PI * s) * 0.07;
    } else {
      cashPropSale.position.copy(_v);
    }
    cashPropSale.position.y += 0.005;
    _vv.set(cashPropSale.position.x - S.camPos.x, 0, cashPropSale.position.z - S.camPos.z);
    cashPropSale.rotation.set(-0.12, Math.atan2(_vv.x, _vv.z) + 0.25, 0.05);

    if (q.t >= q.dur) finishSale3D();
  }

  function finishSale3D() {
    const q = S.sale;
    if (!q) return;
    const c = q.cust;
    S.sale = null;
    bagPropSale.visible = false; cashPropSale.visible = false;
    if (q.open) { finishSaleOpen3D(c, q.offer); return; }
    S.stock -= 1;
    // serie: vendite ravvicinate danno un piccolo bonus
    if (S.streakTimer > 0) S.streak += 1; else S.streak = 1;
    S.streakTimer = 12;
    if (S.streak > S.streakBest) S.streakBest = S.streak;
    const bonus = S.streak >= 2 ? Math.min(S.streak - 1, 5) : 0;
    const payout = q.offer + bonus;
    S.money += payout;
    S.sold += 1;
    S.revenue += payout;
    pino.root.rotation.z = 0; pino.root.rotation.x = 0;
    c.root.rotation.z = 0; c.root.rotation.x = 0;
    if (window.sfx) window.sfx('sale');

    // etichetta volante "+€X" sopra il cliente
    float3d(c.x, c.tagY + 0.05, c.z, '+€' + payout, '#ffe26b');
    if (bonus > 0) float3d(c.x + 0.25, c.tagY + 0.36, c.z, 'Serie x' + S.streak + ' · +€' + bonus, '#ffab6b');
    if (window.GameMeta) window.GameMeta.unlock('first_sale3d');

    // il cliente se ne va: prima al cancello, poi fuori
    c.state = 'leaving';
    c.spot = -1;
    c.wps = [{ x: GATE.x, z: GATE.z }, { x: GATE.x, z: GATE.outZ - 0.8 }];
    c.wp = 0;

    S.state = 'play';
    input.clear();
    hidePrompt3D();
    if (S.stock <= 0) {
      S.pendingWin = 0.7;
      S.target = null;
      updatePrompt3D();
    } else {
      S.spawnTimer = 1.4;
    }
    updateHud3D(); updateZone3D();
    if (S.stock > 0) { S.target = computeTarget3D(); updatePrompt3D(); }
    if (window.syncTouch) window.syncTouch();
  }

  /* ---------- CASA 3D: DORMI, ARMADIO, FRIGO, USCITA ---------- */
  function releasePointerLock() {
    if (document.pointerLockElement === sceneCanvas && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) { /* ignora */ }
    }
  }

  /* Barra azioni (H): ferma il movimento, libera il puntatore e lo riaggancia alla chiusura */
  function onActionBarToggle(open, relock) {
    input.clear();
    if (open) {
      releasePointerLock();
      return;
    }
    if (!relock) return;
    if (!S.active || !S.firstPerson || S.state !== 'play') return;
    if (S.shopOpen || S.storageOpen || S.autoOpen || S.sleepT > 0) return;
    if (sceneCanvas && document.pointerLockElement !== sceneCanvas && sceneCanvas.requestPointerLock) {
      try { sceneCanvas.requestPointerLock(); } catch (err) { /* ignora */ }
    }
  }

  function homeStashBags() {
    const h = window.GameMeta && window.GameMeta.getHome ? window.GameMeta.getHome() : null;
    S.stashBags = h ? Math.max(0, Math.min(12, Number(h.bags) || 0)) : 0;
    return S.stashBags;
  }
  function persistHomeBags() {
    if (!window.GameMeta || !window.GameMeta.setHome) return;
    const h = (window.GameMeta.getHome && window.GameMeta.getHome()) || { energy: 0 };
    window.GameMeta.setHome({ bags: S.stashBags, energy: h.energy || 0 });
  }

  function enterHome3D() {
    if (!S.active || S.state !== 'play' || S.inHome || S.inSchool) return;
    if (S.koTimer > 0 || S.roll || S.sale || S.cut || S.driving || S.autoOpen) return;
    S.homeReturn = { x: pino.x, z: pino.z, yaw: pino.yaw };
    S.inHome = true;
    S.wanted = 0; S.chased = false; S.alertT = 0;
    for (let i = 0; i < S.cops.length; i++) {
      const c = S.cops[i];
      if (c.state === 'chase') { c.state = 'return'; refreshCopTag(c); }
    }
    pino.x = HOME3_SPOTS.enter.x; pino.z = HOME3_SPOTS.enter.z; pino.yaw = HOME3_SPOTS.enter.yaw;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    if (homeGroup) homeGroup.visible = true;
    if (scene && worldFog) scene.fog = null;
    S.sleepT = 0; S.sleepDone = false;
    S.target = null; hidePrompt3D();
    updateWantedUi();
    camSnap3D();
    if (window.sfx) window.sfx('click');
    toast3d('Sei a casa. Dormi nel letto, organizza l\'armadio o bevi un\'energetica dal frigo.', 'info', 3400);
    updateZone3D();
    updateHud3D();
    queueSave3D();
  }

  function exitHome3D() {
    if (!S.inHome) return;
    if (S.storageOpen) closeStorage3D();
    S.inHome = false;
    if (homeGroup) homeGroup.visible = false;
    if (scene && worldFog) scene.fog = worldFog;
    const r = S.homeReturn || { x: HOME3_DOOR.x, z: HOME3_DOOR.z - 0.2, yaw: Math.PI };
    pino.x = r.x; pino.z = r.z; pino.yaw = r.yaw;
    S.homeReturn = null;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    S.target = null; hidePrompt3D();
    camSnap3D();
    if (window.sfx) window.sfx('click');
    toast3d('Sei di nuovo in strada.', 'info', 2200);
    updateZone3D();
    updateHud3D();
    queueSave3D();
  }

  function schoolRoomAt(x, z) {
    for (let i = 0; i < SCH3_ROOMS.length; i++) {
      const r = SCH3_ROOMS[i];
      if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) return r;
    }
    return null;
  }

  function updateSchool3D(dt) {
    for (let i = 0; i < schoolTeachers.length; i++) animatePerson(schoolTeachers[i].person, dt, false);
    for (let i = 0; i < schoolBuyers.length; i++) {
      const c = schoolBuyers[i];
      if (c.state === 'idle') { animatePerson(c.person, dt, false); continue; }
      if (c.state === 'leave') {
        const dx = c.leaveX - c.x, dz = c.leaveZ - c.z, dist = Math.hypot(dx, dz);
        const step = c.speed * dt;
        if (dist <= step + 0.001) {
          c.x = c.leaveX; c.z = c.leaveZ; c.state = 'gone'; c.respawnT = 18;
          c.root.visible = false;
          if (c.tagEl) c.tagEl.classList.add('is-hidden');
        } else {
          c.x += dx / dist * step; c.z += dz / dist * step;
          c.yaw = angleLerp(c.yaw, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        }
        c.root.position.set(c.x, c.person.baseY, c.z);
        c.root.rotation.set(0, c.yaw, 0);
        animatePerson(c.person, dt, true);
        continue;
      }
      if (c.state === 'gone') {
        c.respawnT -= dt;
        if (c.respawnT <= 0) {
          c.x = c.homeX; c.z = c.homeZ; c.yaw = c.homeYaw; c.state = 'idle';
          c.root.position.set(c.x, c.person.baseY, c.z);
          c.root.rotation.set(0, c.yaw, 0);
          c.root.visible = true;
          rollBuyerOffer(c);
          refreshBuyerTag(c);
        }
      }
    }
  }

  function enterSchool3D() {
    if (!S.active || S.state !== 'play' || S.inSchool || S.inHome) return;
    if (S.koTimer > 0 || S.roll || S.sale || S.cut || S.driving || S.autoOpen) return;
    S.schoolReturn = { x: pino.x, z: pino.z, yaw: pino.yaw };
    S.inSchool = true;
    S.wanted = 0; S.chased = false; S.alertT = 0;
    for (let i = 0; i < S.cops.length; i++) {
      const c = S.cops[i];
      if (c.state === 'chase') { c.state = 'return'; refreshCopTag(c); }
    }
    pino.x = SCH3_SPOTS.enter.x; pino.z = SCH3_SPOTS.enter.z; pino.yaw = SCH3_SPOTS.enter.yaw;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    if (schoolGroup) schoolGroup.visible = true;
    if (scene && worldFog) scene.fog = null;
    S.target = null; hidePrompt3D();
    updateWantedUi();
    camSnap3D();
    if (window.sfx) window.sfx('click');
    toast3d('Sei a scuola: 5 aule con professori e alunni, 2 bagni. Esci dalla porta dell\'ingresso.', 'info', 3600);
    updateZone3D();
    updateHud3D();
    queueSave3D();
  }

  function exitSchool3D() {
    if (!S.inSchool) return;
    S.inSchool = false;
    if (schoolGroup) schoolGroup.visible = false;
    if (scene && worldFog) scene.fog = worldFog;
    const r = S.schoolReturn || { x: SCH3_DOOR.x, z: SCH3_DOOR.z + 0.5, yaw: Math.PI };
    pino.x = r.x; pino.z = r.z; pino.yaw = r.yaw;
    S.schoolReturn = null;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    S.target = null; hidePrompt3D();
    camSnap3D();
    if (window.sfx) window.sfx('click');
    toast3d('Sei di nuovo in cortile.', 'info', 2200);
    updateZone3D();
    updateHud3D();
    queueSave3D();
  }

  function sleepHome3D() {
    if (!S.active || S.state !== 'play' || !S.inHome || S.sleepT > 0) return;
    if (S.storageOpen) closeStorage3D();
    S.sleepT = 2.4; S.sleepDone = false;
    S.roll = null; S.punch = null;
    input.clear();
    S.target = null; hidePrompt3D();
    if (sleepFade3) sleepFade3.classList.add('show');
    releasePointerLock();
    if (window.sfx) window.sfx('restock');
  }

  function updateSleep3D(dt) {
    if (S.sleepT <= 0) return;
    S.sleepT = Math.max(0, S.sleepT - dt);
    if (!S.sleepDone && S.sleepT <= 1.25) {
      S.sleepDone = true;
      S.fridgeReady = true;
      S.hp = 100; S.hurtT = 0;
      S.wanted = 0; S.chased = false; S.alertT = 0;
      for (let i = 0; i < S.cops.length; i++) {
        const c = S.cops[i];
        if (c.state === 'chase') { c.state = 'return'; refreshCopTag(c); }
      }
      for (let i = 0; i < S.npcs.length; i++) {
        const n = S.npcs[i];
        if (n.state === 'angry') { n.state = 'walk'; n.hp = n.maxHp; n.angryT = 0; n.root.rotation.z = 0; refreshNpcTag(n); }
      }
      updateHpUi(); updateWantedUi();
      persistHomeBags();
      if (window.GameMeta && window.GameMeta.save) window.GameMeta.save();
      toast3d('Sveglio e riposato: vita al massimo, frigo rifornito, polizia calma.', 'good', 3200);
      queueSave3D();
    }
    if (S.sleepT <= 0 && sleepFade3) sleepFade3.classList.remove('show');
  }

  function useFridge3D() {
    if (!S.active || S.state !== 'play' || !S.inHome) return;
    if (S.mode !== 'open') {
      toast3d('Frigo pieno: l\'energetica ti serve in Open World.', 'info', 2400);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (!S.fridgeReady) {
      toast3d('Frigo vuoto: dormi nel letto per rifornirlo.', 'info', 2400);
      if (window.sfx) window.sfx('deny');
      return;
    }
    if (S.hp >= 100) {
      toast3d('Sei già in forma: la vita è al massimo.', 'info', 2200);
      if (window.sfx) window.sfx('deny');
      return;
    }
    S.fridgeReady = false;
    S.hp = Math.min(100, S.hp + 50);
    updateHpUi();
    float3d(pino.x, 2.0, pino.z, '+50 vita', '#8ff0b2');
    if (window.sfx) window.sfx('restock');
    toast3d('Bevi un\'energetica dal frigo: +50 vita. Una sola per riposo.', 'good', 2800);
    S.target = computeTarget3D(); updatePrompt3D();
    updateHud3D();
    queueSave3D();
  }

  function storage3Info() {
    const open = S.mode === 'open';
    return {
      open: open,
      label: open ? 'Canne' : 'Bustine',
      hand: open ? S.joints : S.stock,
      maxHand: open ? JOINT_CAP : STOCK_SIZE,
      maxStash: 12
    };
  }

  function renderStorage3D() {
    if (!storageBody3) return;
    homeStashBags();
    const it = storage3Info();
    storageBody3.innerHTML =
      '<div class="st-row">' +
        '<div class="st-name"><span class="inv-ico" aria-hidden="true">🌿</span>' + it.label + '</div>' +
        '<div class="st-side"><span class="st-count">Zaino <b>' + it.hand + '/' + it.maxHand + '</b></span>' +
          '<button class="st-btn" type="button" data-t3="in"' + (it.hand > 0 && S.stashBags < it.maxStash ? '' : ' disabled') + '>Deposita →</button></div>' +
        '<div class="st-side"><span class="st-count">Armadio <b>' + S.stashBags + '/' + it.maxStash + '</b></span>' +
          '<button class="st-btn" type="button" data-t3="out"' + (S.stashBags > 0 && it.hand < it.maxHand ? '' : ' disabled') + '>← Prendi</button></div>' +
      '</div>';
  }

  function openStorage3D() {
    if (!S.active || S.state !== 'play' || !S.inHome || S.storageOpen || S.driving || S.autoOpen) return;
    S.storageOpen = true;
    input.clear();
    S.target = null;
    hidePrompt3D();
    releasePointerLock();
    homeStashBags();
    renderStorage3D();
    if (storageModal3) storageModal3.classList.remove('hidden');
    if (window.sfx) window.sfx('click');
  }

  function closeStorage3D() {
    if (!S.storageOpen) return;
    S.storageOpen = false;
    persistHomeBags();
    if (storageModal3) storageModal3.classList.add('hidden');
    if (window.sfx) window.sfx('click');
    if (S.active && S.state === 'play') { S.target = computeTarget3D(); updatePrompt3D(); }
  }

  function transfer3D(dir) {
    if (!S.storageOpen) return;
    homeStashBags();
    const open = S.mode === 'open';
    let ok = false;
    if (dir === 'in') {
      if (open) { if (S.joints > 0 && S.stashBags < 12) { S.joints -= 1; S.stashBags += 1; ok = true; } }
      else if (S.stock > 0 && S.stashBags < 12) { S.stock -= 1; S.stashBags += 1; ok = true; }
    } else {
      if (open) { if (S.stashBags > 0 && S.joints < JOINT_CAP) { S.stashBags -= 1; S.joints += 1; ok = true; } }
      else if (S.stashBags > 0 && S.stock < STOCK_SIZE) { S.stashBags -= 1; S.stock += 1; ok = true; }
    }
    if (!ok) { if (window.sfx) window.sfx('deny'); return; }
    persistHomeBags();
    if (window.sfx) window.sfx('click');
    renderStorage3D();
    updateHud3D();
    if (open) refreshAllNpcTags();
    S.target = computeTarget3D(); updatePrompt3D();
    queueSave3D();
  }

  function setFirstPerson(on) {
    S.firstPerson = !!on;
    if (!S.firstPerson) {
      S.fpPitch = 0;
      releasePointerLock();
      if (pino) pino.root.visible = true;
      if (camera && S.active && (S.state === 'play' || S.state === 'sale')) camSnap3D();
    } else if (S.active && S.state === 'play' && !S.storageOpen && !S.shopOpen) {
      toast3d('Prima persona: clicca sulla scena per guardare col mouse. WASD per muoverti, frecce ← → per girarti.', 'info', 4400);
    }
  }

  /* ---------- SALVATAGGIO OPEN WORLD (localStorage) ---------- */
  const SAVE_PERIOD_MS = 10000;

  function fmtStamp3(ms) {
    if (!ms) return '—';
    const d = new Date(ms), p = (n) => String(n).padStart(2, '0');
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function refreshSaveStateUi3D() {
    if (saveTools3d) saveTools3d.classList.toggle('hidden', S.mode !== 'open');
    if (!save3dState) return;
    let ms = lastSaveMs;
    if (!ms && window.GameSave3D && S.active && S.mode === 'open') {
      const r = window.GameSave3D.read();
      if (r && r.ok) ms = r.savedAt;
    }
    save3dState.textContent = ms
      ? 'Ultimo salvataggio: ' + fmtStamp3(ms) + ' · autosalvataggio ogni 10s'
      : 'Autosalvataggio ogni 10s · nessun salvataggio ancora';
  }

  function disarmResetSave3D() {
    if (resetArmT) { clearTimeout(resetArmT); resetArmT = 0; }
    if (resetSave3dBtn) {
      resetSave3dBtn.classList.remove('armed');
      resetSave3dBtn.textContent = 'Nuova partita / Reset dati';
    }
  }

  // Costruisce l'unico oggetto JSON con tutto lo stato Open World.
  function saveEnvelopeData() {
    ensureToolSlot();
    const back = S.inHome && S.homeReturn ? S.homeReturn : (S.inSchool && S.schoolReturn ? S.schoolReturn : null);
    const px = back ? back.x : pino.x, pz = back ? back.z : pino.z, pyaw = back ? back.yaw : pino.yaw;
    const inv = [];
    for (let i = 0; i < INV_SIZE; i++) {
      const it = S.inv[i];
      inv.push(it ? { kind: it.kind, n: Math.max(1, Math.floor(Number(it.n) || 1)) } : null);
    }
    const guns = {};
    for (let i = 0; i < WEAPONS.length; i++) {
      const d = WEAPONS[i], gs = gunState(d.id);
      guns[d.id] = {
        mag: clamp(Math.floor(Number(gs.mag) || 0), 0, d.mag),
        reserve: clamp(Math.floor(Number(gs.reserve) || 0), 0, d.reserveMax)
      };
    }
    const shadyStock = {};
    for (let i = 0; i < WEAPONS.length; i++) {
      const d = WEAPONS[i];
      shadyStock[d.id] = clamp(Math.floor(Number(S.shadyStock[d.id]) || 0), 0, d.packStock);
    }
    const ground = [];
    for (let i = 0; i < S.ground.length; i++) {
      const g = S.ground[i];
      if (!g || !INV_INFO[g.kind] || WEAPON_BY_KIND[g.kind] || g.kind === TOOL_KIND || g.kind === 'phone') continue;
      ground.push({ kind: g.kind, n: Math.max(1, Math.floor(Number(g.n) || 1)), x: Math.round(g.x * 100) / 100, z: Math.round(g.z * 100) / 100 });
    }
    const photos = [];
    for (let i = 0; i < S.phone.photos.length && photos.length < 24; i++) {
      const ph = S.phone.photos[i];
      if (!ph || typeof ph !== 'object') continue;
      photos.push({
        id: String(ph.id || ('p' + i)).slice(0, 40), ts: String(ph.ts || '').slice(0, 24), day: String(ph.day || '').slice(0, 24),
        scene: String(ph.scene || ''), name: String(ph.name || '').slice(0, 40), emoji: String(ph.emoji || '').slice(0, 8), bg: String(ph.bg || '').slice(0, 240)
      });
    }
    let car = null;
    if (S.car && S.car.def) car = { id: S.car.def.id, x: Math.round(S.car.x * 100) / 100, z: Math.round(S.car.z * 100) / 100, yaw: Math.round(S.car.yaw * 1000) / 1000 };
    else if (S.ownedCar) { const def = carModelById(S.ownedCar); if (def) car = { id: def.id, x: AUTOSALONE.exit.x, z: AUTOSALONE.exit.z, yaw: AUTOSALONE.exit.yaw }; }
    return {
      mode: 'open', name: heroName3(),
      money: Math.max(0, Math.floor(Number(S.money) || 0)),
      hp: clamp(Math.round(Number(S.hp) || 100), 1, 100),
      wanted: clamp(Math.round(Number(S.wanted) || 0), 0, 100),
      kills: Math.max(0, Math.floor(Number(S.kills) || 0)),
      knockouts: Math.max(0, Math.floor(Number(S.knockouts) || 0)),
      playTime: Math.max(0, Math.round((Number(S.time) || 0) * 10) / 10),
      streak: Math.max(0, Math.floor(Number(S.streak) || 0)),
      streakBest: Math.max(0, Math.floor(Number(S.streakBest) || 0)),
      pos: { x: Math.round(px * 100) / 100, z: Math.round(pz * 100) / 100, yaw: Math.round(pyaw * 1000) / 1000, pitch: Math.round((S.fpPitch || 0) * 1000) / 1000 },
      inHome: !!S.inHome, inSchool: !!S.inSchool, driving: !!S.driving,
      inv: inv, invSel: clamp(Math.floor(Number(S.invSel) || 0), 0, INV_SIZE - 1),
      guns: guns, shadyStock: shadyStock, ground: ground,
      phone: { photos: photos, notes: String(S.phone.notes || '').slice(0, 8000), track: clamp(Math.floor(Number(S.phone.track) || 0), 0, PHONE_TRACKS.length - 1) },
      car: car,
      fridgeReady: !!S.fridgeReady,
      stashBags: clamp(Math.floor(Number(S.stashBags) || 0), 0, 12)
    };
  }

  function saveOpen3D(manual) {
    if (!S.active || S.mode !== 'open' || S.state === 'won' || !pino) return false;
    if (!window.GameSave3D) {
      if (manual) toast3d('Salvataggio non disponibile su questo browser.', 'warn', 2800);
      return false;
    }
    const res = window.GameSave3D.write(saveEnvelopeData());
    if (!res || !res.ok) {
      if (manual) toast3d('Salvataggio non riuscito: memoria del browser non disponibile.', 'warn', 3000);
      return false;
    }
    lastSaveMs = res.savedAt;
    refreshSaveStateUi3D();
    if (manual) {
      if (window.sfx) window.sfx('save');
      toast3d('💾 Partita salvata · ' + fmtStamp3(res.savedAt) + '.', 'good', 2400);
    } else {
      toast3d('💾 Salvataggio automatico · ' + fmtStamp3(res.savedAt), 'info', 1600);
    }
    return true;
  }

  // Salvataggio automatico dopo un'azione importante (con breve attesa per unire più azioni).
  function queueSave3D() {
    if (!S.active || S.mode !== 'open' || S.state === 'won' || !pino) return;
    savePending = true;
    if (saveDirtyT) clearTimeout(saveDirtyT);
    saveDirtyT = setTimeout(() => {
      saveDirtyT = 0;
      if (savePending) { savePending = false; saveOpen3D(false); }
    }, 600);
  }

  // Salvataggio silenzioso prima di uscire o tornare al menu.
  function saveExit3D() {
    if (saveDirtyT) { clearTimeout(saveDirtyT); saveDirtyT = 0; }
    savePending = false;
    if (!S.active || S.mode !== 'open' || S.state === 'won' || !pino || !window.GameSave3D) return;
    try { window.GameSave3D.write(saveEnvelopeData()); } catch (e) { /* ignora */ }
  }

  // Ripristina lo stato salvato sullo stato appena azzerato da reset3D().
  function restoreSaveOpen3D(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    const pos = raw.pos && typeof raw.pos === 'object' ? raw.pos : null;
    if (!pos) return false;
    const px = Number(pos.x), pz = Number(pos.z);
    if (!isFinite(px) || !isFinite(pz)) return false;
    let nx = clamp(px, BOUNDS.minX, BOUNDS.maxX), nz = clamp(pz, BOUNDS.minZ, BOUNDS.maxZ);
    if (blocked3D(nx, nz)) { nx = PLAYER_START.x; nz = PLAYER_START.z; }

    S.money = clamp(Math.floor(Number(raw.money) || 0), 0, 999999);
    S.hp = clamp(Math.round(Number(raw.hp) || 100), 1, 100); S.hurtT = 0;
    S.wanted = clamp(Math.round(Number(raw.wanted) || 0), 0, 100);
    S.chased = false; S.alertT = 0;
    S.kills = Math.max(0, Math.floor(Number(raw.kills) || 0));
    S.knockouts = Math.max(0, Math.floor(Number(raw.knockouts) || 0));
    S.time = Math.max(0, Number(raw.playTime) || 0);
    S.streak = Math.max(0, Math.floor(Number(raw.streak) || 0));
    S.streakBest = Math.max(S.streak, Math.floor(Number(raw.streakBest) || 0));
    S.streakTimer = 0;
    S.fridgeReady = raw.fridgeReady !== false;

    // Inventario: 5 slot, slot 1 sempre tool bloccato.
    ensureToolSlot();
    const srcInv = Array.isArray(raw.inv) ? raw.inv : [];
    const inv = [{ kind: TOOL_KIND, n: 1, locked: true }, null, null, null, null];
    const seen = {};
    for (let i = 1; i < INV_SIZE; i++) {
      const it = srcInv[i];
      if (!it || typeof it !== 'object') continue;
      const kind = String(it.kind || '');
      if (kind === TOOL_KIND || kind === 'tool' || !INV_INFO[kind]) continue;
      const cap = invCap(kind);
      if (!cap) continue;
      if (seen[kind] && cap === 1) continue;
      let n = Math.floor(Number(it.n) || 0);
      if (n < 1) continue;
      if (n > cap) n = cap;
      inv[i] = { kind: kind, n: n };
      if (cap === 1) seen[kind] = true;
    }
    S.inv = inv;
    S.invSel = clamp(Math.floor(Number(raw.invSel) || 0), 0, INV_SIZE - 1);
    if (!S.inv[S.invSel]) S.invSel = 0;

    // Armi e munizioni, scorte del tizio losco.
    const rawGuns = raw.guns && typeof raw.guns === 'object' ? raw.guns : {};
    for (let i = 0; i < WEAPONS.length; i++) {
      const d = WEAPONS[i];
      const owned = invCount(d.id) > 0;
      const src = rawGuns[d.id] && typeof rawGuns[d.id] === 'object' ? rawGuns[d.id] : {};
      S.guns[d.id] = owned
        ? { mag: clamp(Math.floor(Number(src.mag) || 0), 0, d.mag), reserve: clamp(Math.floor(Number(src.reserve) || 0), 0, d.reserveMax) }
        : { mag: 0, reserve: 0 };
    }
    const rawStock = raw.shadyStock && typeof raw.shadyStock === 'object' ? raw.shadyStock : {};
    for (let i = 0; i < WEAPONS.length; i++) {
      const d = WEAPONS[i], v = rawStock[d.id];
      S.shadyStock[d.id] = v == null ? d.packStock : clamp(Math.floor(Number(v) || 0), 0, d.packStock);
    }

    // Smartphone: foto, note, brano.
    const rawPhone = raw.phone && typeof raw.phone === 'object' ? raw.phone : {};
    const photos = [];
    if (Array.isArray(rawPhone.photos)) {
      for (let i = 0; i < rawPhone.photos.length && photos.length < 24; i++) {
        const ph = rawPhone.photos[i];
        if (!ph || typeof ph !== 'object') continue;
        photos.push({
          id: String(ph.id || ('p' + i)).slice(0, 40), ts: String(ph.ts || '').slice(0, 24), day: String(ph.day || '').slice(0, 24),
          scene: String(ph.scene || ''), name: String(ph.name || '').slice(0, 40), emoji: String(ph.emoji || '').slice(0, 8), bg: String(ph.bg || '').slice(0, 240)
        });
      }
    }
    S.phone.photos = photos;
    S.phone.notes = String(rawPhone.notes || '').slice(0, 8000);
    S.phone.track = clamp(Math.floor(Number(rawPhone.track) || 0), 0, PHONE_TRACKS.length - 1);
    S.phone.app = 'home'; S.phone.photoView = null; S.phone.music = null; S.phone.booted = true;

    // Oggetti posati a terra.
    clearGroundItems3D();
    if (Array.isArray(raw.ground)) {
      for (let i = 0; i < raw.ground.length && i < 24; i++) {
        const g = raw.ground[i];
        if (!g || typeof g !== 'object') continue;
        const kind = String(g.kind || '');
        if (!INV_INFO[kind] || kind === TOOL_KIND || WEAPON_BY_KIND[kind] || kind === 'phone') continue;
        const cap = invCap(kind);
        if (!cap) continue;
        const gx = Number(g.x), gz = Number(g.z);
        if (!isFinite(gx) || !isFinite(gz)) continue;
        spawnGroundItem3D(kind, clamp(Math.floor(Number(g.n) || 1), 1, cap), clamp(gx, BOUNDS.minX, BOUNDS.maxX), clamp(gz, BOUNDS.minZ, BOUNDS.maxZ));
      }
    }

    // Auto comprata e sua posizione.
    removeCar3D();
    if (raw.car && typeof raw.car === 'object') {
      const def = carModelById(String(raw.car.id || ''));
      if (def) {
        const cx = Number(raw.car.x), cz = Number(raw.car.z), cyaw = Number(raw.car.yaw);
        const ccx = isFinite(cx) ? clamp(cx, BOUNDS.minX + 1, BOUNDS.maxX - 1) : AUTOSALONE.exit.x;
        const ccz = isFinite(cz) ? clamp(cz, BOUNDS.minZ + 1, BOUNDS.maxZ - 1) : AUTOSALONE.exit.z;
        spawnOwnedCar3D(def, ccx, ccz, isFinite(cyaw) ? cyaw : AUTOSALONE.exit.yaw);
        if (raw.driving) {
          const rx = Math.cos(S.car.yaw), rz = -Math.sin(S.car.yaw);
          if (!blocked3D(ccx + rx * 1.7, ccz + rz * 1.7)) { nx = ccx + rx * 1.7; nz = ccz + rz * 1.7; }
          else if (!blocked3D(ccx - rx * 1.7, ccz - rz * 1.7)) { nx = ccx - rx * 1.7; nz = ccz - rz * 1.7; }
          else { nx = PLAYER_START.x; nz = PLAYER_START.z; }
        }
      }
    }

    // Armadio di casa (resta anche in GameMeta).
    if (raw.stashBags != null) {
      S.stashBags = clamp(Math.floor(Number(raw.stashBags) || 0), 0, 12);
      persistHomeBags();
    } else homeStashBags();

    // Posizione e rotazione nel mondo (se era in casa/scuola torna fuori dalla porta).
    S.inHome = false; S.inSchool = false; S.homeReturn = null; S.schoolReturn = null; S.storageOpen = false;
    if (homeGroup) homeGroup.visible = false;
    if (schoolGroup) schoolGroup.visible = false;
    if (scene && worldFog) scene.fog = worldFog;
    pino.x = nx; pino.z = nz;
    pino.yaw = isFinite(Number(pos.yaw)) ? Number(pos.yaw) : Math.PI;
    S.fpPitch = clamp(Number(pos.pitch) || 0, -0.85, 0.85);
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    resetPose(pino); pino.root.position.y = pino.baseY;

    lastAmmoKey = ''; lastWantedKey = ''; lastZone3dKey = ''; lastPrompt3dKey = '';
    updateHud3D(); updateHpUi(); updateWantedUi(); updateAmmoUi(); renderHotbar3D(); updateToolUi3D();
    updateElecUi(); updateShadyUi(); updateShopUi(); updateFxUi();
    refreshAllNpcTags();
    updateZone3D(); updateTags3D();
    camSnap3D();
    S.target = computeTarget3D(); updatePrompt3D();
    updateRadar3D();
    return true;
  }

  function loadOpenSave3D(fresh) {
    nextPeriodicSaveT = 0;
    if (fresh || !window.GameSave3D) { refreshSaveStateUi3D(); return; }
    const res = window.GameSave3D.read();
    lastSaveMs = res.ok ? res.savedAt : 0;
    if (res.ok) {
      let ok = false;
      try { ok = restoreSaveOpen3D(res.data); } catch (e) { ok = false; }
      if (ok) {
        toast3d('💾 Salvataggio caricato · ' + fmtStamp3(res.savedAt) + '.', 'good', 3000);
      } else {
        window.GameSave3D.clear();
        toast3d('Salvataggio non valido: nuova partita Open World.', 'warn', 3200);
      }
    } else if (res.reason === 'version') {
      toast3d('Salvataggio di una versione vecchia: nuova partita Open World.', 'warn', 3200);
    } else if (res.reason === 'corrupt') {
      toast3d('Salvataggio corrotto: nuova partita Open World.', 'warn', 3200);
    }
    refreshSaveStateUi3D();
  }

  function exportSave3D() {
    if (!S.active || S.mode !== 'open' || !window.GameSave3D) return;
    const w = window.GameSave3D.write(saveEnvelopeData());
    if (!w || !w.ok) { toast3d('Esportazione non riuscita: memoria del browser non disponibile.', 'warn', 2800); return; }
    lastSaveMs = w.savedAt;
    const text = window.GameSave3D.exportText(saveEnvelopeData());
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    a.href = url;
    a.download = 'spaccio-openworld-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* ignora */ } }, 1500);
    refreshSaveStateUi3D();
    if (window.sfx) window.sfx('save');
    toast3d('⬇ Backup esportato: ' + a.download, 'good', 3200);
  }

  function importSaveText3D(text) {
    if (!S.active || S.mode !== 'open' || !window.GameSave3D) return false;
    const res = window.GameSave3D.parseImport(text);
    if (!res.ok) {
      toast3d('Backup non valido: file corrotto, non JSON o versione diversa.', 'warn', 3200);
      if (window.sfx) window.sfx('deny');
      return false;
    }
    reset3D();
    let ok = false;
    try { ok = restoreSaveOpen3D(res.data); } catch (e) { ok = false; }
    if (!ok) {
      reset3D();
      refreshSaveStateUi3D();
      toast3d('Backup non valido: nuova partita Open World.', 'warn', 3200);
      if (window.sfx) window.sfx('deny');
      return false;
    }
    const w = window.GameSave3D.write(saveEnvelopeData());
    lastSaveMs = w && w.ok ? w.savedAt : 0;
    updateToolUi3D();
    refreshSaveStateUi3D();
    if (window.sfx) window.sfx('save');
    toast3d('⬆ Backup importato: partita ripristinata.', 'good', 3200);
    if (window.syncTouch) window.syncTouch();
    return true;
  }

  function importSaveFile3D(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { importSaveText3D(reader.result); };
    reader.onerror = () => { toast3d('Lettura del file non riuscita.', 'warn', 3000); if (window.sfx) window.sfx('deny'); };
    reader.readAsText(file);
  }

  function onResetSaveClick3D() {
    if (!S.active || S.mode !== 'open') return;
    if (!resetArmT) {
      if (resetSave3dBtn) { resetSave3dBtn.classList.add('armed'); resetSave3dBtn.textContent = '⚠ Premi ancora per azzerare'; }
      toast3d('Premi di nuovo per cancellare il salvataggio Open World e iniziare una nuova partita.', 'warn', 3500);
      if (window.sfx) window.sfx('click');
      resetArmT = setTimeout(disarmResetSave3D, 3500);
      return;
    }
    disarmResetSave3D();
    if (window.GameSave3D) window.GameSave3D.clear();
    lastSaveMs = 0;
    if (window.sfx) window.sfx('click');
    start3D('open', { fresh: true });
    refreshSaveStateUi3D();
    toast3d('Dati Open World azzerati: nuova partita.', 'good', 3000);
  }

  /* ---------- VITTORIA, PAUSA, AVVIO ---------- */
  function win3D() {
    if (S.state === 'won' || S.mode === 'open') return;
    if (S.stock > 0 && S.money < GOAL3D) return;
    S.state = 'won';
    S.pendingWin = 0; S.target = null;
    input.clear();
    hidePrompt3D();
    releasePointerLock();
    if (S.storageOpen) closeStorage3D();
    phase3d.classList.add('hidden');
    pause3dScreen.classList.add('hidden');
    cutscene3d.classList.remove('show');
    win3dMoney.textContent = '€' + S.money;
    win3dBags.textContent = String(S.sold);
    win3dRevenue.textContent = '€' + S.revenue;
    win3dCost.textContent = '€' + S.cost;
    win3dTime.textContent = formatTime3(S.time);
    if (win3dMissions) win3dMissions.textContent = 'Serie massima x' + Math.max(1, S.streakBest);
    win3dScreen.classList.remove('hidden');
    updateTags3D();
    if (window.sfx) window.sfx('win');
    if (window.syncTouch) window.syncTouch();
    if (window.GameMeta) {
      const m = window.GameMeta;
      m.unlock('win3d');
      if (S.time < 60) m.unlock('speed3d');
      if (S.money >= 120) m.unlock('rich3d');
      m.saveRecord('mode3d', { money: S.money, time: S.time, streak: S.streakBest });
    }
  }

  function pause3D() {
    if (!S.active || S.state !== 'play') return;
    if (window.closeActionBar) window.closeActionBar({ relock: false });
    input.clear();
    if (S.storageOpen) closeStorage3D();
    if (S.autoOpen) closeAuto3D();
    if (S.elecOpen) closeElec3D();
    if (S.shadyOpen) closeShady3D();
    if (S.phoneOpen) closePhone3D();
    if (S.unboxing) endUnbox3D(false);
    releasePointerLock();
    S.state = 'paused';
    S.target = null;
    input.clear();
    closeShop3D();
    hidePrompt3D();
    pause3dScreen.classList.remove('hidden');
    updateTags3D();
    updateToolUi3D();
    disarmResetSave3D();
    refreshSaveStateUi3D();
    if (window.sfx) window.sfx('click');
    if (window.syncTouch) window.syncTouch();
  }

  function resume3D() {
    if (S.state !== 'paused') return;
    pause3dScreen.classList.add('hidden');
    S.state = 'play';
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    updateToolUi3D();
    if (window.sfx) window.sfx('click');
    if (window.syncTouch) window.syncTouch();
  }

  function applyMode3DUI() {
    const open = S.mode === 'open';
    if (modeRoot) modeRoot.classList.toggle('open-mode', open);
    if (money3dLabel) money3dLabel.textContent = open ? 'Portafoglio' : 'Obiettivo gita';
    if (stock3dLabel) stock3dLabel.textContent = open ? 'Canne' : 'Bustine';
    if (clients3dLabel) clients3dLabel.textContent = open ? 'Passanti in zona' : 'Clienti in attesa';
    if (inv3d) inv3d.classList.toggle('hidden', !open);
    if (hp3d) hp3d.classList.toggle('hidden', !open);
    if (wanted3d) wanted3d.classList.toggle('hidden', !open);
    if (openHelp3d) openHelp3d.classList.toggle('hidden', !open);
    if (shop3d) shop3d.classList.add('hidden');
    if (fxChip3d) fxChip3d.classList.add('hidden');
    if (ammo3d) ammo3d.classList.add('hidden');
    lastAmmoKey = '';
    if (fx3d) fx3d.classList.remove('high', 'nic');
    if (modeRoot) modeRoot.classList.remove('fx-high', 'fx-nic');
    if (dealerTag) {
      dealerTag.innerHTML = open
        ? '<span class="tag-badge">€</span><span class="tag-dealer-text"><span class="tag-name">Omar</span><small>fornitore · E compra erba</small></span>'
        : '<span class="tag-badge">€</span><span class="tag-dealer-text"><span class="tag-name">Omar</span><small>fornitore · premi E</small></span>';
    }
  }

  function reset3D() {
    if (!renderer) return;
    const open = S.mode === 'open';
    if (saveDirtyT) { clearTimeout(saveDirtyT); saveDirtyT = 0; }
    savePending = false; nextPeriodicSaveT = 0;
    disarmResetSave3D();
    S.state = 'play'; S.phase = open ? 'open' : 'buy';
    if (open) {
      S.money = OPEN_START_CASH; S.stock = 0; S.sold = 0; S.revenue = 0; S.cost = 0;
      S.joints = 0; S.hp = 100; S.hurtT = 0; S.koTimer = 0; S.knockouts = 0;
      S.npcTimer = 0.8;
    } else {
      S.money = START_CASH; S.stock = 0; S.sold = 0; S.revenue = 0; S.cost = 0;
      S.joints = 0; S.hp = 100; S.hurtT = 0; S.koTimer = 0; S.knockouts = 0;
    }
    S.inv = [null, null, null, null, null]; S.invSel = 0; S.nextGroundId = 1;
    S.carriedNpc = null;
    ensureToolSlot();
    S.wanted = 0; S.chased = false; S.alertT = 0; S.highT = 0; S.nicT = 0; S.smoke = null; S.vape = null;
    S.shopOpen = false; S.bustCd = 0; S.nextCopId = 1; smokeTimer = 0; lastWantedKey = '';
    S.inHome = false; S.homeReturn = null; S.inSchool = false; S.schoolReturn = null; S.fridgeReady = true; S.sleepT = 0; S.sleepDone = false;
    S.fpPitch = 0; S.storageOpen = false;
    if (fpRig) { fpRig.visible = false; fpRig.userData.raise = 0; }
    const stNow = window.GameMeta && window.GameMeta.getSettings ? window.GameMeta.getSettings() : null;
    S.firstPerson = !!(stNow && stNow.firstPerson);
    S.stashBags = homeStashBags();
    if (homeGroup) homeGroup.visible = false;
    if (schoolGroup) schoolGroup.visible = false;
    if (scene && worldFog) scene.fog = worldFog;
    if (storageModal3) storageModal3.classList.add('hidden');
    if (sleepFade3) sleepFade3.classList.remove('show');
    releasePointerLock();
    S.carriedNpc = null;
    ensureToolSlot();
    S.time = 0; S.pendingWin = 0; S.spawnTimer = 0; S.nextId = 1; S.nextNpcId = 1;
    S.streak = 0; S.streakTimer = 0; S.streakBest = 0;
    if (win3dMissions) win3dMissions.textContent = '';
    S.cut = null; S.sale = null; S.target = null; S.roll = null; S.punch = null;
    input.clear();

    for (let i = S.customers.length - 1; i >= 0; i--) {
      const c = S.customers[i];
      if (c.root) scene.remove(c.root);
      if (c.tagEl && c.tagEl.parentNode) c.tagEl.parentNode.removeChild(c.tagEl);
    }
    S.customers.length = 0;
    for (let i = S.npcs.length - 1; i >= 0; i--) removeNpc3D(S.npcs[i]);
    removeAllCops3D();
    for (let i = 0; i < smokePuffs.length; i++) { smokePuffs[i].life = 0; smokePuffs[i].sp.visible = false; smokePuffs[i].mat.opacity = 0; }
    if (smokeProp) smokeProp.visible = false;
    if (shop3d) shop3d.classList.add('hidden');
    if (elecModal) elecModal.classList.add('hidden');
    if (shadyModal) shadyModal.classList.add('hidden');
    if (phone3d) phone3d.classList.add('hidden');
    if (unbox3d) { unbox3d.classList.add('hidden'); unbox3d.classList.remove('open'); }
    if (phoneScreen) phoneScreen.classList.remove('booting', 'flash');
    clearTimeout(unboxTimer); clearTimeout(phoneBootTimer); clearInterval(phoneClockTimer);
    unboxTimer = 0; phoneBootTimer = 0; phoneClockTimer = 0;
    stopPhoneMusic();
    S.elecOpen = false; S.phoneOpen = false; S.unboxing = false;
    S.shadyOpen = false; S.shot = null; S.reload = null; S.fireCd = 0; S.kills = 0;
    S.guns = { pistol: { mag: 0, reserve: 0 }, revolver: { mag: 0, reserve: 0 }, rifle: { mag: 0, reserve: 0 } };
    S.shadyStock = { pistol: 3, revolver: 3, rifle: 3 };
    lastAmmoKey = '';
    hideShotFx3D();
    S.phone.app = 'home'; S.phone.photoView = null; S.phone.photos = []; S.phone.notes = ''; S.phone.track = 0;
    clearGroundItems3D();
    resetSchoolBuyers3D();
    removeCar3D();
    S.driving = false; S.autoOpen = false; S.carShake = 0;
    if (autoModal) autoModal.classList.add('hidden');
    netClearRemotes3D();

    pino.x = PLAYER_START.x; pino.z = PLAYER_START.z; pino.yaw = Math.PI;
    pino.root.position.set(pino.x, pino.baseY, pino.z);
    pino.root.rotation.set(0, pino.yaw, 0);
    resetPose(pino); pino.root.position.y = pino.baseY;
    pino.root.visible = true;

    dealer.yaw = SUPPLIER.yaw;
    dealer.root.position.set(SUPPLIER.x, dealer.baseY, SUPPLIER.z);
    dealer.root.rotation.set(0, dealer.yaw, 0);
    resetPose(dealer); dealer.root.position.y = dealer.baseY;

    bagProp.visible = false; cashProp.visible = false;
    bagPropSale.visible = false; cashPropSale.visible = false;
    bagProp.scale.setScalar(1); cashProp.scale.setScalar(1);
    bagLight.intensity = 0;
    if (rollProp) rollProp.visible = false;
    if (roll3d) roll3d.classList.add('hidden');
    if (smokeProp) smokeProp.visible = false;
    updateFxUi();

    if (clerk) {
      clerk.yaw = -Math.PI / 2;
      clerk.root.position.set(SHOP.clerkX, clerk.baseY, SHOP.clerkZ);
      clerk.root.rotation.set(0, clerk.yaw, 0);
      resetPose(clerk); clerk.root.position.y = clerk.baseY;
    }
    if (shadyNpc) {
      shadyNpc.yaw = SHADY.yaw;
      shadyNpc.root.position.set(SHADY.x, shadyNpc.baseY, SHADY.z);
      shadyNpc.root.rotation.set(0, shadyNpc.yaw, 0);
      resetPose(shadyNpc); shadyNpc.root.position.y = shadyNpc.baseY;
    }

    desiredCameraPosition(S.camPos);
    S.camLook.set(pino.x, 1.28, pino.z - 2.2);
    camera.position.copy(S.camPos);
    camera.lookAt(S.camLook);
    camera.fov = 52; camera.updateProjectionMatrix();

    applyMode3DUI();
    cutscene3d.classList.remove('show');
    if (hud3d) hud3d.classList.remove('cinematic');
    pause3dScreen.classList.add('hidden');
    win3dScreen.classList.add('hidden');
    phase3d.classList.remove('hidden', 'sell');
    toastStack3d.innerHTML = '';
    const floats = tagsEl.querySelectorAll('.float3d');
    for (let i = 0; i < floats.length; i++) floats[i].remove();
    lastZone3dKey = ''; lastPrompt3dKey = '';
    hidePrompt3D();

    if (open) {
      phase3dText.textContent = 'Open World · Gira la città';
      for (let i = 0; i < OPEN_NPC_CAP - 1; i++) spawnNpc3D();
      spawnCop3D(0); spawnCop3D(2);
      updateHud3D(); updateZone3D(); updateTags3D();
      toast3d('Open World: erba da Omar (E), rolla (R), vendi (E), pugni (F), fuma canna (G) o sigaretta (C). Shop 24H a destra, armi dal tizio losco in fondo a sud-ovest. Occhio alla polizia!', 'info', 7800);
    } else {
      phase3dText.textContent = 'Fase 1 · Compra';
      updateHud3D(); updateZone3D(); updateTags3D();
      toast3d('Capitolo 1: raggiungi Omar al parco. Premi E per comprare la merce.', 'info', 5200);
    }
  }

  function start3D(mode, opts) {
    if (!S.available || !renderer) return;
    if (netLobbyOpen3D()) return; // la lobby multiplayer decide lei quando partire
    if (window.closeActionBar) window.closeActionBar({ relock: false });
    S.mode = mode === 'open' ? 'open' : 'story';
    document.body.classList.toggle('mode3d-open', S.mode === 'open');
    const startScreen = $('startScreen'), hud2 = $('hud'), pause2 = $('pauseScreen'), win2 = $('winScreen');
    if (startScreen) startScreen.classList.add('hidden');
    if (hud2) hud2.classList.add('hidden');
    if (pause2) pause2.classList.add('hidden');
    if (win2) win2.classList.add('hidden');
    try { if (window.ensureAudio) window.ensureAudio(); } catch (e) {}
    modeRoot.classList.remove('hidden');
    S.active = true;
    const winHero = $('win3dHero');
    if (winHero) winHero.textContent = heroName3();
    const hpLabel = document.querySelector('#hp3d > span');
    if (hpLabel) hpLabel.textContent = 'Vita di ' + heroName3();
    if (hp3d) hp3d.setAttribute('aria-label', 'Vita di ' + heroName3());
    resize3D();
    reset3D();
    updateToolUi3D();
    if (S.mode === 'open') loadOpenSave3D(!!(opts && opts.fresh));
    refreshSaveStateUi3D();
    if (window.sfx) window.sfx('click');
    if (window.syncTouch) window.syncTouch();
    if (S.mode === 'open') netRefresh3D();
  }

  function deactivate3D() {
    if (S.active && S.mode === 'open') saveExit3D();
    // Uscendo dal 3D la stanza resta aperta (si può rientrare dal menu);
    // si chiude solo quando si esce davvero o si cambia gioco.
    netClearRemotes3D();
    netSendT = 0;
    netUpdateHud3D();
    if (window.closeActionBar) window.closeActionBar({ relock: false });
    document.body.classList.remove('mode3d-open');
    S.active = false; S.state = 'idle';
    S.cut = null; S.sale = null; S.target = null; S.pendingWin = 0;
    input.clear();
    if (modeRoot) modeRoot.classList.add('hidden');
    if (hud3d) hud3d.classList.remove('cinematic');
    if (cutscene3d) cutscene3d.classList.remove('show');
    if (pause3dScreen) pause3dScreen.classList.add('hidden');
    if (win3dScreen) win3dScreen.classList.add('hidden');
    hidePrompt3D();
    for (let i = S.npcs.length - 1; i >= 0; i--) removeNpc3D(S.npcs[i]);
    removeAllCops3D();
    closeShop3D();
    if (S.elecOpen) { S.elecOpen = false; if (elecModal) elecModal.classList.add('hidden'); }
    if (S.shadyOpen) { S.shadyOpen = false; if (shadyModal) shadyModal.classList.add('hidden'); }
    S.shot = null; S.reload = null; S.fireCd = 0;
    hideShotFx3D();
    if (S.phoneOpen) closePhone3D();
    if (S.unboxing) endUnbox3D(false);
    if (phone3d) phone3d.classList.add('hidden');
    if (phoneScreen) phoneScreen.classList.remove('booting', 'flash');
    S.phoneOpen = false; S.unboxing = false;
    S.phone.app = 'home'; S.phone.photoView = null;
    clearGroundItems3D();
    removeCar3D();
    S.driving = false; S.autoOpen = false; S.carShake = 0;
    if (autoModal) autoModal.classList.add('hidden');
    stopSmoking3D();
    for (let i = 0; i < smokePuffs.length; i++) { smokePuffs[i].life = 0; smokePuffs[i].sp.visible = false; smokePuffs[i].mat.opacity = 0; }
    if (smokeProp) smokeProp.visible = false;
    if (fpRig) { fpRig.visible = false; fpRig.userData.raise = 0; }
    S.roll = null; S.punch = null; S.koTimer = 0;
    S.carriedNpc = null;
    updateToolUi3D();
    S.inHome = false; S.homeReturn = null; S.inSchool = false; S.schoolReturn = null; S.sleepT = 0; S.storageOpen = false; S.fpPitch = 0;
    if (homeGroup) homeGroup.visible = false;
    if (schoolGroup) schoolGroup.visible = false;
    if (scene && worldFog) scene.fog = worldFog;
    if (storageModal3) storageModal3.classList.add('hidden');
    if (sleepFade3) sleepFade3.classList.remove('show');
    releasePointerLock();
    if (pino) pino.root.visible = true;
    if (tagsEl) {
      const tags = tagsEl.querySelectorAll('.tag3d');
      for (let i = 0; i < tags.length; i++) tags[i].classList.add('is-hidden');
      const floats = tagsEl.querySelectorAll('.float3d');
      for (let i = 0; i < floats.length; i++) floats[i].remove();
    }
    if (bagProp) {
      bagProp.visible = false; cashProp.visible = false;
      bagPropSale.visible = false; cashPropSale.visible = false;
      bagProp.scale.setScalar(1); cashProp.scale.setScalar(1); bagLight.intensity = 0;
    }
    if (pino) { resetPose(pino); pino.root.position.set(pino.x, pino.baseY, pino.z); pino.root.rotation.set(0, pino.yaw, 0); }
    if (dealer) {
      dealer.yaw = SUPPLIER.yaw;
      dealer.root.position.set(SUPPLIER.x, dealer.baseY, SUPPLIER.z);
      dealer.root.rotation.set(0, dealer.yaw, 0);
      resetPose(dealer);
    }
    if (shadyNpc) {
      shadyNpc.yaw = SHADY.yaw;
      shadyNpc.root.position.set(SHADY.x, shadyNpc.baseY, SHADY.z);
      shadyNpc.root.rotation.set(0, shadyNpc.yaw, 0);
      resetPose(shadyNpc);
    }
    if (camera) { camera.fov = 52; camera.updateProjectionMatrix(); }
    if (window.syncTouch) window.syncTouch();
  }

  function action3D() {
    if (!S.active || S.state !== 'play' || S.pendingWin > 0) return;
    if (S.sleepT > 0) return;
    if (S.autoOpen) { closeAuto3D(); return; }
    if (S.driving) { exitCar3D(); return; }
    if (S.phoneOpen || S.unboxing || S.elecOpen) { return; }
    if (S.mode === 'open' && S.shopOpen) { if (window.sfx) window.sfx('click'); closeShop3D(); return; }
    if (S.mode === 'open' && S.shadyOpen) { if (window.sfx) window.sfx('click'); closeShady3D(); return; }
    if (S.mode === 'open' && (S.roll || S.koTimer > 0)) return;
    const tgt = computeTarget3D();
    if (!tgt) { if (window.sfx) window.sfx('deny'); return; }
    if (tgt.type === 'carEnter') { enterCar3D(); return; }
    if (tgt.type === 'autosalone') { openAuto3D(); return; }
    if (tgt.type === 'rollHint') { roll3D(); return; }
    if (tgt.type === 'smokeHint') { smoke3D('joint'); return; }
    if (tgt.type === 'shop') { openShop3D(); return; }
    if (tgt.type === 'shopElec') { openElec3D(); return; }
    if (tgt.type === 'shady') { openShady3D(); return; }
    if (tgt.type === 'schoolEnter') enterSchool3D();
    else if (tgt.type === 'schoolExit') exitSchool3D();
    else if (tgt.type === 'homeEnter') enterHome3D();
    else if (tgt.type === 'homeExit') exitHome3D();
    else if (tgt.type === 'homeSleep') sleepHome3D();
    else if (tgt.type === 'homeWardrobe') openStorage3D();
    else if (tgt.type === 'homeFridge') useFridge3D();
    else if (tgt.type === 'pickup') pickGround3D(tgt.item);
    else if (tgt.type === 'buy') startBuyCutscene();
    else if (tgt.type === 'sell' || tgt.type === 'sellOpen') startSale3D(tgt.customer);
    else if (tgt.type === 'buyWeed') buyWeed3D();
  }

  /* ---------- CAMERA, ETICHETTE, LOOP ---------- */
  function isFirstPersonNow() {
    return !!(S.firstPerson && !S.driving && S.active && (S.state === 'play' || S.state === 'sale'));
  }

  // Davanti alla casa del marciapiede: la telecamera si alza e guarda il protagonista
  // dall'alto, così il tetto non lo copre.
  function houseCamZone() {
    return !!pino && !S.inHome && !S.inSchool && pino.x > 5.55 && pino.x < 11.45 && pino.z >= 3.2 && pino.z < 8.6;
  }

  function camLookTarget3D(out) {
    if (S.inSchool) out.set(pino.x, 1.0, pino.z + 0.25);
    else if (S.inHome) out.set(pino.x, 1.15, pino.z - 1.35);
    else if (houseCamZone()) out.set(pino.x, 1.35, pino.z);
    else out.set(pino.x, 1.28, pino.z - 2.2);
    return out;
  }

  function camSnap3D() {
    S.fpPitch = S.fpPitch || 0;
    desiredCameraPosition(S.camPos);
    camLookTarget3D(S.camLook);
    if (camera) { camera.position.copy(S.camPos); camera.lookAt(S.camLook); }
  }

  // Telecamera di gioco: libera all'aperto, dentro il cortile si avvicina e si alza
  // per non finire dietro il muro di cinta. In casa resta dentro le mura.
  function desiredCameraPosition(out) {
    if (S.inSchool) {
      // vista dall'alto delle aule: il soffitto si nasconde in terza persona
      out.set(pino.x, 12.2, pino.z + 4.6);
    } else if (S.inHome) {
      const oz = Math.min(HOME3.camZ, pino.z + 3.1);
      out.set(pino.x, 2.52, Math.max(pino.z + 0.85, oz));
    } else if (pino.z < -9.9) {
      const oz = Math.min(6.9, Math.max(0.8, -10.55 - pino.z));
      const oy = 3.72 + (6.9 - oz) * 0.48;
      out.set(pino.x, oy, pino.z + oz);
    } else if (houseCamZone()) {
      // la casa in fondo al marciapiede: la telecamera sale sopra il tetto
      const frac = Math.max(0, Math.min(0.82, (pino.z - 3.2) / 6.9));
      const oy = Math.min(14.5, (4.55 - 1.35 * frac) / Math.max(0.18, 1 - frac));
      out.set(pino.x, oy, pino.z + 6.9);
    } else {
      out.set(pino.x, 3.72, pino.z + 6.9);
    }
    return out;
  }

  function updateCamera3D(dt) {
    if (!camera) return;
    const fp = isFirstPersonNow();
    if (pino) pino.root.visible = !fp && !S.driving;
    if (schoolCeil) schoolCeil.visible = fp;
    const highFx = S.active && S.mode === 'open' && S.highT > 0 && (S.state === 'play' || S.state === 'sale');
    if (S.state === 'cutscene' && S.cut) {
      camera.position.copy(S.camPos);
      camera.lookAt(S.camLook);
    } else if (S.driving && S.car) {
      const car = S.car;
      const speed = Math.hypot(car.vx, car.vz);
      const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
      const back = 6.2 + speed * 0.36, height = 3.05 + speed * 0.065;
      _v.set(car.x - fx * back, height, car.z - fz * back);
      _v2.set(car.x + fx * (2.2 + speed * 0.62), 1.1, car.z + fz * (2.2 + speed * 0.62));
      S.camPos.lerp(_v, 1 - Math.exp(-5.5 * dt));
      S.camLook.lerp(_v2, 1 - Math.exp(-6.5 * dt));
      camera.position.copy(S.camPos);
      camera.lookAt(S.camLook);
      const fovT = 56 + clamp(speed / 20, 0, 1) * 14;
      camera.fov = lerp(camera.fov, fovT, 1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
      if (S.carShake > 0) { S.carShake = Math.max(0, S.carShake - dt); camera.rotation.z += Math.sin(S.t * 55) * 0.035 * S.carShake; }
    } else if (fp) {
      const bob = pino.moving ? Math.abs(Math.sin(pino.walkT || 0)) * 0.045 : Math.sin(S.t * 2.1 + pino.idlePhase) * 0.01;
      const eyeY = 1.6 + bob;
      const pitch = S.fpPitch || 0;
      const cp = Math.cos(pitch);
      camera.position.set(pino.x, eyeY, pino.z);
      _v.set(pino.x + Math.sin(pino.yaw) * cp * 4, eyeY + Math.sin(pitch) * 4, pino.z + Math.cos(pino.yaw) * cp * 4);
      camera.lookAt(_v);
      S.camPos.copy(camera.position);
      S.camLook.copy(_v);
      if (Math.abs(camera.fov - 68) > 0.05) {
        camera.fov = lerp(camera.fov, 68, 1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }
      if (highFx) {
        const hl = clamp(S.highT / 2.5, 0, 1);
        camera.rotation.z += Math.sin(S.t * 0.95) * 0.05 * hl;
        camera.rotation.x += Math.sin(S.t * 0.6 + 1.3) * 0.018 * hl;
        camera.fov = 68 + Math.sin(S.t * 0.7) * 2.2 * hl;
        camera.updateProjectionMatrix();
      }
    } else if (S.state === 'play' || S.state === 'sale') {
      const k = 1 - Math.exp(-7 * dt);
      desiredCameraPosition(_v);
      camLookTarget3D(_v2);
      S.camPos.lerp(_v, k);
      S.camLook.lerp(_v2, k);
      camera.position.copy(S.camPos);
      camera.lookAt(S.camLook);
      if (Math.abs(camera.fov - 52) > 0.02) {
        camera.fov = lerp(camera.fov, 52, 1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }
      // sballo: la telecamera ondeggia e il campo visivo pulsa
      if (highFx) {
        const hl = clamp(S.highT / 2.5, 0, 1);
        camera.rotation.z += Math.sin(S.t * 0.95) * 0.05 * hl;
        camera.rotation.x += Math.sin(S.t * 0.6 + 1.3) * 0.018 * hl;
        camera.fov = 52 + Math.sin(S.t * 0.7) * 2.2 * hl;
        camera.updateProjectionMatrix();
      }
    }
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }

  function projectPoint3D(wx, wy, wz) {
    _v3.set(wx, wy, wz);
    _vv.copy(_v3).applyMatrix4(camera.matrixWorldInverse);
    if (_vv.z > -0.25) { _proj.visible = false; return _proj; }
    _vv.copy(_v3).project(camera);
    _proj.x = (_vv.x * 0.5 + 0.5) * S.viewW;
    _proj.y = (-_vv.y * 0.5 + 0.5) * S.viewH;
    _proj.visible = _vv.x > -1.32 && _vv.x < 1.32 && _vv.y > -1.3 && _vv.y < 1.38;
    return _proj;
  }

  function positionTag(el, wx, wy, wz, visible) {
    if (!el) return;
    const p = projectPoint3D(wx, wy, wz);
    const show = visible && p.visible;
    el.classList.toggle('is-hidden', !show);
    if (show) el.style.transform = 'translate(-50%, -100%) translate(' + p.x.toFixed(1) + 'px, ' + p.y.toFixed(1) + 'px)';
  }

  function updateTags3D() {
    if (!camera) return;
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const open = S.mode === 'open';
    const canShow = S.active && S.state === 'play' && S.pendingWin <= 0;
    const inHome = S.inHome;
    const inSchool = S.inSchool;
    const inside = inHome || inSchool;
    positionTag(homeTag, HOME3_DOOR.x, 3.25, 8.2, canShow && !inside && !S.storageOpen);
    positionTag(schoolTag, SCH3_DOOR.x, 4.25, -20.55, canShow && !inside);
    const cityShow = canShow && !inside;
    positionTag(dealerTag, SUPPLIER.x, 2.42, SUPPLIER.z, cityShow && (open || S.phase === 'buy'));
    positionTag(clerkTag, SHOP.clerkX, 2.5, SHOP.clerkZ, cityShow && open && !S.shopOpen);
    positionTag(autoTag, AUTOSALONE.x, 3.4, AUTOSALONE.z + AUTOSALONE.d / 2 + 0.5, cityShow && !S.driving && !S.autoOpen);
    positionTag(electroTag, ELECTRO.x, 5.35, ELECTRO.z - ELECTRO.d / 2 - 0.4, cityShow && open && !S.elecOpen && !S.phoneOpen && !S.unboxing && !S.driving);
    positionTag(shadyTag, SHADY.x, 2.46, SHADY.z, cityShow && open && !S.shadyOpen && !S.phoneOpen && !S.unboxing && !S.driving);
    if (S.car && S.car.tagEl) positionTag(S.car.tagEl, S.car.x, 1.95, S.car.z, cityShow && !S.driving && !S.shopOpen && !S.roll && S.koTimer <= 0);
    for (let i = 0; i < S.ground.length; i++) {
      const gi = S.ground[i];
      positionTag(gi.tagEl, gi.x, 0.78, gi.z, canShow && !S.storageOpen);
    }
    for (let i = 0; i < schoolTeachers.length; i++) {
      const t = schoolTeachers[i];
      positionTag(t.tagEl, t.x, 2.2, t.z, canShow && inSchool && !S.storageOpen);
    }
    for (let i = 0; i < schoolBuyers.length; i++) {
      const b = schoolBuyers[i];
      positionTag(b.tagEl, b.x, b.tagY, b.z, canShow && inSchool && !S.storageOpen && b.state === 'idle');
    }
    if (open) {
      for (let i = 0; i < S.cops.length; i++) {
        const c = S.cops[i];
        positionTag(c.tagEl, c.x, c.tagY, c.z, cityShow && !S.shopOpen && S.koTimer <= 0);
      }
      for (let i = 0; i < S.npcs.length; i++) {
        const c = S.npcs[i];
        const vis = cityShow && !S.roll && S.koTimer <= 0 && c.state !== 'flee';
        positionTag(c.tagEl, c.x, c.state === 'down' ? (c.carried ? 2.25 : 1.25) : c.tagY, c.z, vis);
      }
      return;
    }
    for (let i = 0; i < S.customers.length; i++) {
      const c = S.customers[i];
      positionTag(c.tagEl, c.x, c.tagY, c.z, cityShow && c.state === 'active');
    }
  }

  /* ============================================================
     MULTIPLAYER OPEN WORLD — stanze 2-8 giocatori (client Net)
     Attivo SOLO quando S.mode === 'open' e si è in una stanza.
     Nessun effetto su modalità 2D né su 3D Storia.
     ============================================================ */
  function netZone3D() {
    return S.inSchool ? 'school' : (S.inHome ? 'house' : 'exterior');
  }

  function netInRoom3D() {
    return !!(window.Net && window.Net.inRoom && window.Net.inRoom());
  }

  function netHashId(id) {
    const s = String(id || '');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function removeRemote3D(id) {
    const r = netRemotes.get(id);
    if (!r) return;
    if (r.root) { scene.remove(r.root); disposePerson3D(r.root); }
    if (r.carRoot) { scene.remove(r.carRoot); disposePerson3D(r.carRoot); }
    if (r.tagEl && r.tagEl.parentNode) r.tagEl.parentNode.removeChild(r.tagEl);
    netRemotes.delete(id);
  }

  function netClearRemotes3D() {
    for (const id of Array.from(netRemotes.keys())) removeRemote3D(id);
  }

  function createRemote3D(p) {
    const h = netHashId(p.id);
    const hoodie = HOODIES3[h % HOODIES3.length];
    const person = createPerson({
      skin: SKINS3[h % SKINS3.length], shirt: hoodie.main, shirtDark: hoodie.dark, sleeve: 'long',
      pants: ['#27324a', '#2c2f3a', '#3b3346', '#263b3a'][h % 4],
      shoes: ['#e9e5dc', '#d8d4cc', '#2a2d33', '#c8c2b8'][h % 4], sole: '#cfc9bd',
      hair: HAIRS3[(h >> 3) % HAIRS3.length], style: ['short', 'long', 'cap', 'bun'][(h >> 5) % 4],
      capColor: CAPS3[h % CAPS3.length], hood: false, backpack: false, scale: 0.95
    });
    scene.add(person.root);

    const tagEl = document.createElement('div');
    tagEl.className = 'tag3d mp is-hidden';
    const badge = document.createElement('span'); badge.className = 'tag-badge'; badge.textContent = '👤';
    const txt = document.createElement('span'); txt.className = 'tag-dealer-text';
    const nameEl = document.createElement('span'); nameEl.className = 'tag-name'; nameEl.textContent = String(p.name || 'Giocatore');
    const sub = document.createElement('small'); sub.textContent = 'giocatore';
    txt.appendChild(nameEl); txt.appendChild(sub);
    tagEl.appendChild(badge); tagEl.appendChild(txt);
    tagsEl.appendChild(tagEl);

    const r = {
      id: p.id, person: person, root: person.root, nameEl: nameEl, tagEl: tagEl,
      carRoot: null, carModel: null, lastX: Number(p.x) || 0, lastZ: Number(p.z) || 0,
      zone: p.zone || 'exterior', vehicle: p.vehicle || null, x: Number(p.x) || 0, z: Number(p.z) || 0,
      rotY: Number(p.rotY) || 0, name: String(p.name || 'Giocatore'), moving: false
    };
    netRemotes.set(p.id, r);
    return r;
  }

  /* ---------- HUD DELLA STANZA ---------- */
  function netUpdateHud3D() {
    if (!netHudEl) return;
    const show = !!(S.active && S.mode === 'open' && netInRoom3D());
    netHudEl.classList.toggle('hidden', !show);
    if (show && netHudTextEl && window.Net) {
      const code = window.Net.roomCode || '-----';
      const others = window.Net.getPlayers().length;
      const total = others + 1;
      const txt = 'Stanza ' + code + ' · ' + total + (total === 1 ? ' giocatore' : ' giocatori');
      if (netHudTextEl.textContent !== txt) netHudTextEl.textContent = txt;
    }
  }

  /* ---------- USCITA DALLA STANZA ---------- */
  function netLeaveAndCleanup3D() {
    netClearRemotes3D();
    if (window.Net && window.Net.inRoom && window.Net.inRoom()) {
      try { window.Net.leaveRoom(); } catch (e) { /* ignora */ }
    }
    netSendT = 0;
    netUpdateHud3D();
  }

  /* ---------- SINCRONIZZAZIONE CON LA STANZA ---------- */
  function netStatePayload() {
    if (!pino) return null;
    const st = { x: pino.x, y: pino.baseY, z: pino.z, rotY: pino.yaw, zone: netZone3D(), vehicle: null };
    if (S.driving && S.car && S.car.def) {
      st.x = S.car.x; st.z = S.car.z; st.rotY = S.car.yaw;
      st.vehicle = { id: S.car.def.id, model: S.car.def.id };
    }
    return st;
  }

  function updateNet3D(dt) {
    netUpdateHud3D();
    // Solo modalità 3D Open World e sola stanza attiva
    if (!S.active || S.mode !== 'open') {
      if (netRemotes.size) netClearRemotes3D();
      return;
    }
    if (!netInRoom3D() || !window.Net || !window.Net.getPlayers) {
      if (netRemotes.size) netClearRemotes3D();
      return;
    }

    // Invio stato a ~20 Hz
    netSendT -= dt;
    if (netSendT <= 0) {
      netSendT = 0.05;
      const st = netStatePayload();
      if (st) { try { window.Net.sendState(st); } catch (e) { /* ignora */ } }
    }

    const myZone = netZone3D();
    const myId = window.Net.playerId;
    const list = window.Net.getPlayers() || [];
    const seen = {};
    const showTags = S.state === 'play' || S.state === 'sale' || S.state === 'cutscene';

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p || !p.id || p.id === myId) continue;
      seen[p.id] = true;
      let r = netRemotes.get(p.id);
      if (!r) r = createRemote3D(p);
      const nm = String(p.name || 'Giocatore');
      if (r.nameEl && r.nameEl.textContent !== nm) r.nameEl.textContent = nm;

      // Mostra solo i giocatori nella stessa zona (exterior / school / house)
      if (p.zone !== myZone) {
        r.root.visible = false;
        if (r.carRoot) r.carRoot.visible = false;
        r.tagEl.classList.add('is-hidden');
        r.moving = false;
        r.lastX = p.x; r.lastZ = p.z;
        continue;
      }

      const modelId = p.vehicle ? String(p.vehicle.model || p.vehicle.id || '') : '';
      const carDef = modelId ? (carModelById(modelId) || CAR_MODELS[0]) : null;

      if (carDef) {
        // Giocatore alla guida: mesh in modalità veicolo
        r.root.visible = false;
        if (!r.carRoot || r.carModel !== carDef.id) {
          if (r.carRoot) { scene.remove(r.carRoot); disposePerson3D(r.carRoot); }
          const cm = createCar3D(carDef);
          scene.add(cm.root);
          r.carRoot = cm.root;
          r.carModel = carDef.id;
        }
        r.carRoot.visible = true;
        r.carRoot.position.set(p.x, 0.02, p.z);
        r.carRoot.rotation.set(0, p.rotY, 0);
        r.root.position.set(p.x, r.person.baseY, p.z);
        r.root.rotation.set(0, p.rotY, 0);
        r.moving = false;
        r.lastX = p.x; r.lastZ = p.z;
        positionTag(r.tagEl, p.x, 2.55, p.z, showTags && !S.inHome && !S.inSchool);
      } else {
        if (r.carRoot) r.carRoot.visible = false;
        r.root.visible = true;
        r.root.position.set(p.x, r.person.baseY, p.z);
        r.root.rotation.set(0, p.rotY, 0);
        const dist = Math.hypot(p.x - r.lastX, p.z - r.lastZ);
        const moving = dist > 0.6 * dt + 0.003;
        animatePerson(r.person, dt, moving);
        r.moving = moving;
        r.lastX = p.x; r.lastZ = p.z;
        positionTag(r.tagEl, p.x, 2.06, p.z, showTags && !S.inHome && !S.inSchool);
      }
    }

    // Rimuove i remoti non più presenti
    for (const id of Array.from(netRemotes.keys())) {
      if (!seen[id]) removeRemote3D(id);
    }
  }

  // Ripristina lo stato appena entrati (o rientrati) in una stanza:
  // svuota i remoti vecchi e manda subito la propria posizione.
  function netRefresh3D() {
    if (!S.active || S.mode !== 'open' || !netInRoom3D()) return;
    netClearRemotes3D();
    netSendT = 0;
    const st = netStatePayload();
    if (st) { try { window.Net.sendState(st); } catch (e) { /* ignora */ } }
    netUpdateHud3D();
  }

  function resize3D() {
    if (!renderer || !camera) return;
    const shell = modeRoot.closest('.game-shell') || modeRoot.parentElement;
    const w = Math.max(320, shell ? shell.clientWidth : window.innerWidth);
    const h = Math.max(200, shell ? shell.clientHeight : window.innerHeight);
    S.viewW = w; S.viewH = h;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /* ---------- INPUT, EVENTI, LOOP ---------- */
  function onKeyDown3(e) {
    if (!S.active) return;
    if (netLobbyOpen3D()) return; // la lobby multiplayer ha la precedenza
    if (window.isActionBarOpen && window.isActionBarOpen()) return;
    const c = e.code;
    if (c === 'KeyM') return; // gestito dal listener globale di game.js
    if (window.isSettingsOpen && window.isSettingsOpen()) return; // le impostazioni si chiudono dal listener globale
    if (S.phoneOpen) {
      if (S.phone.app === 'boot') return;
      if (c === 'Escape' || c === 'KeyP') {
        if (e.repeat) return;
        e.preventDefault();
        if (S.phone.app === 'home' || S.phone.app === 'lock') closePhone3D();
        else if (S.phone.photoView) { S.phone.photoView = null; renderPhoneView(); }
        else phoneGoHome();
        return;
      }
      if (c === 'KeyE' || c === 'KeyR' || c === 'KeyF' || c === 'KeyG' || c === 'KeyC' || c === 'KeyQ' || c === 'KeyX' || c === 'Space' || c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD' || c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight' || c.indexOf('Digit') === 0) {
        e.preventDefault();
        return;
      }
      return;
    }
    if (S.unboxing) { e.preventDefault(); return; }
    if (c === 'KeyP' || c === 'Escape') {
      if (e.repeat) return;
      e.preventDefault();
      if (S.autoOpen) { closeAuto3D(); return; }
      if (S.storageOpen) { closeStorage3D(); return; }
      if (S.elecOpen) { closeElec3D(); return; }
      if (S.shadyOpen) { closeShady3D(); return; }
      if (S.shopOpen) { closeShop3D(); return; }
      if (S.state === 'play') pause3D();
      else if (S.state === 'paused') resume3D();
      return;
    }
    if (c === 'KeyE') {
      if (e.repeat) return;
      e.preventDefault();
      action3D();
      return;
    }
    if (c === 'KeyR') {
      if (e.repeat) return;
      e.preventDefault();
      actionR3D();
      return;
    }
    if (c === 'KeyF') {
      if (e.repeat) return;
      e.preventDefault();
      punch3D();
      return;
    }
    if (c === 'KeyG') {
      if (e.repeat) return;
      e.preventDefault();
      actionG3D();
      return;
    }
    if (c === 'KeyC') {
      if (e.repeat) return;
      e.preventDefault();
      smoke3D('cig');
      return;
    }
    if (c === 'KeyQ') {
      if (e.repeat) return;
      e.preventDefault();
      actionQ3D();
      return;
    }
    if (c === 'KeyX') {
      if (e.repeat) return;
      e.preventDefault();
      dropSlot3D();
      return;
    }
    if (c === 'Digit1' || c === 'Digit2' || c === 'Digit3' || c === 'Digit4' || c === 'Digit5') {
      if (e.repeat) return;
      e.preventDefault();
      selectSlot3D(Number(c.slice(5)) - 1);
      return;
    }
    if (c === 'Space') {
      e.preventDefault();
      if (S.driving) input.add(c);
      return;
    }
    if (c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD' || c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight') {
      if (S.state === 'play' && S.pendingWin <= 0 && !S.shopOpen) {
        e.preventDefault();
        input.add(c);
      }
    }
  }

  function onKeyUp3(e) {
    if (!S.active) return;
    input.delete(e.code);
  }

  let lastT3 = 0;
  function loop3D(now) {
    requestAnimationFrame(loop3D);
    if (!renderer) return;
    if (!lastT3) lastT3 = now;
    let dt = (now - lastT3) / 1000;
    lastT3 = now;
    if (!S.active) return;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    dt *= S.timeScale || 1;
    S.t += dt;
    if (S.active && S.mode === 'open' && S.state === 'play') {
      if (!nextPeriodicSaveT) nextPeriodicSaveT = now + SAVE_PERIOD_MS;
      else if (now >= nextPeriodicSaveT) {
        nextPeriodicSaveT = now + SAVE_PERIOD_MS;
        if (!savePending && !saveDirtyT) saveOpen3D(false);
      }
    }

    if (S.state === 'play') updatePlay3D(dt);
    else if (S.state === 'cutscene') updateCutscene3D(dt);
    else if (S.state === 'sale') updateSale3D(dt);

    updateCamera3D(dt);
    updateFirstPersonHands(dt);
    updateTags3D();
    updateNet3D(dt);
    const nowMs = performance.now();
    if (nowMs > radarNextT && (S.state === 'play' || S.state === 'sale' || S.state === 'paused')) {
      radarNextT = nowMs + 100;
      updateRadar3D();
    }
    renderer.render(scene, camera);
  }

  function goMenuFrom3D() {
    deactivate3D();
    if (window.goToMenu) window.goToMenu();
  }

  function init3D() {
    try {
      buildWorld();
    } catch (err) {
      console.error('Modalità 3D non disponibile:', err);
      S.available = false;
      window.__pino3d = fallback;
      if (startBtn3d) {
        startBtn3d.disabled = true;
        const note = document.querySelector('.start-modes-note');
        if (note) note.textContent = 'Modalità 3D non disponibile su questo browser (WebGL non supportato).';
      }
      return;
    }

    if (startBtn3d) startBtn3d.addEventListener('click', (e) => { e.preventDefault(); start3D('story'); });
    const startOpenBtn = $('start3dOpenBtn');
    if (startOpenBtn) startOpenBtn.addEventListener('click', (e) => { e.preventDefault(); start3D('open'); });
    const openBtnE = $('openBtnE'), openBtnR = $('openBtnR'), openBtnF = $('openBtnF');
    if (openBtnE) openBtnE.addEventListener('click', () => action3D());
    if (openBtnR) openBtnR.addEventListener('click', () => actionR3D());
    if (openBtnF) openBtnF.addEventListener('click', () => punch3D());
    const openBtnG = $('openBtnG'), openBtnC = $('openBtnC');
    if (openBtnG) openBtnG.addEventListener('click', () => actionG3D());
    if (openBtnC) openBtnC.addEventListener('click', () => smoke3D('cig'));
    const openBtnQ = $('openBtnQ'), openBtnX = $('openBtnX');
    if (openBtnQ) openBtnQ.addEventListener('click', () => actionQ3D());
    if (openBtnX) openBtnX.addEventListener('click', () => dropSlot3D());
    const touch3dEl = $('touch3d');
    if (touch3dEl) {
      touch3dEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act]');
        if (!b || !S.active || S.state !== 'play') return;
        e.preventDefault();
        const act = b.dataset.act;
        if (act === 'e') actionSmart3D();
        else if (act === 'q') actionQ3D();
        else if (act === 'r') actionR3D();
        else if (act === 'f') punch3D();
        else if (act === 'g') actionG3D();
        else if (act === 'c') smoke3D('cig');
        else if (act === 'x') dropSlot3D();
        else if (act === 'h') honk3D();
      });
    }
    if (hotbar3d) hotbar3d.addEventListener('click', (e) => {
      const b = e.target.closest('.hslot');
      if (!b) return;
      selectSlot3D(Number(b.dataset.slot));
    });
    if (shop3d) {
      shop3d.addEventListener('click', (e) => { if (e.target === shop3d) closeShop3D(); });
      const shopItems = shop3d.querySelectorAll('.shop-item');
      for (let i = 0; i < shopItems.length; i++) shopItems[i].addEventListener('click', () => buyShop3D(shopItems[i].dataset.shop));
    }
    const shopCloseBtn = $('shopCloseBtn');
    if (shopCloseBtn) shopCloseBtn.addEventListener('click', closeShop3D);
    if (autoModal) {
      autoModal.addEventListener('click', (e) => { if (e.target === autoModal) closeAuto3D(); });
      if (autoBody) autoBody.addEventListener('click', (e) => {
        const b = e.target.closest('[data-car]');
        if (!b) return;
        buyAuto3D(b.dataset.car);
      });
      const autoCloseBtn = $('autoCloseBtn');
      if (autoCloseBtn) autoCloseBtn.addEventListener('click', closeAuto3D);
    }
    if (elecModal) {
      elecModal.addEventListener('click', (e) => { if (e.target === elecModal) closeElec3D(); });
      if (elecBuyBtn) elecBuyBtn.addEventListener('click', buyPhone3D);
      const elecCloseBtn = $('elecCloseBtn');
      if (elecCloseBtn) elecCloseBtn.addEventListener('click', closeElec3D);
    }
    if (shadyModal) {
      shadyModal.addEventListener('click', (e) => { if (e.target === shadyModal) closeShady3D(); });
      if (shadyBody) shadyBody.addEventListener('click', (e) => {
        const b = e.target.closest('[data-shady]');
        if (!b || b.disabled) return;
        buyShady3D(b.dataset.shady);
      });
      const shadyCloseBtn = $('shadyCloseBtn');
      if (shadyCloseBtn) shadyCloseBtn.addEventListener('click', closeShady3D);
    }
    if (saveNow3dBtn) saveNow3dBtn.addEventListener('click', () => { saveOpen3D(true); });
    if (exportSave3dBtn) exportSave3dBtn.addEventListener('click', exportSave3D);
    if (importSave3dBtn) importSave3dBtn.addEventListener('click', () => {
      if (importSave3dInput) { importSave3dInput.value = ''; importSave3dInput.click(); }
    });
    if (importSave3dInput) importSave3dInput.addEventListener('change', () => {
      const f = importSave3dInput.files && importSave3dInput.files[0];
      if (f) importSaveFile3D(f);
    });
    if (resetSave3dBtn) resetSave3dBtn.addEventListener('click', onResetSaveClick3D);
    window.addEventListener('beforeunload', () => { if (S.active && S.mode === 'open') saveExit3D(); });
    window.addEventListener('pagehide', () => { if (S.active && S.mode === 'open') saveExit3D(); });
    if (phone3d) {
      const phoneCloseBtn = $('phoneCloseBtn');
      if (phoneCloseBtn) phoneCloseBtn.addEventListener('click', closePhone3D);
      const phoneHomeBtn = $('phoneHomeBtn');
      if (phoneHomeBtn) phoneHomeBtn.addEventListener('click', phoneGoHome);
      if (phoneView) {
        phoneView.addEventListener('click', (e) => {
          if (!S.phoneOpen) return;
          const appBtn = e.target.closest('[data-phone-app]');
          if (appBtn) { openPhoneApp(appBtn.dataset.phoneApp); return; }
          const photoBtn = e.target.closest('[data-photo]');
          if (photoBtn) { S.phone.photoView = photoBtn.dataset.photo; renderPhoneView(); return; }
          const trackBtn = e.target.closest('[data-track]');
          if (trackBtn) {
            S.phone.track = Number(trackBtn.dataset.track) || 0;
            if (S.phone.music) startPhoneMusic();
            renderPhoneView();
            return;
          }
          const actBtn = e.target.closest('[data-phone]');
          if (!actBtn) return;
          const a = actBtn.dataset.phone;
          if (a === 'unlock') { S.phone.app = 'home'; S.phone.photoView = null; renderPhoneView(); if (window.sfx) window.sfx('click'); }
          else if (a === 'home') phoneGoHome();
          else if (a === 'shutter') takePhonePhoto();
          else if (a === 'goGallery') openPhoneApp('gallery');
          else if (a === 'galleryBack') { S.phone.photoView = null; renderPhoneView(); }
          else if (a === 'musicToggle') { if (S.phone.music) stopPhoneMusic(); else startPhoneMusic(); renderPhoneView(); }
        });
        phoneView.addEventListener('input', (e) => {
          if (e.target && e.target.id === 'phoneNotes') { S.phone.notes = e.target.value; queueSave3D(); }
        });
      }
    }
    const openBtnH = $('openBtnH');
    if (openBtnH) openBtnH.addEventListener('click', () => honk3D());
    if (storageBody3) storageBody3.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t3]');
      if (!b) return;
      transfer3D(b.dataset.t3);
    });
    if (storageCloseBtn) storageCloseBtn.addEventListener('click', () => { if (S.storageOpen) closeStorage3D(); });
    if (storageModal3) storageModal3.addEventListener('click', (e) => { if (e.target === storageModal3 && S.storageOpen) closeStorage3D(); });
    if (sceneCanvas) {
      sceneCanvas.addEventListener('click', () => {
        if (!S.active || !S.firstPerson || S.state !== 'play') return;
        if (S.shopOpen || S.storageOpen || S.sleepT > 0 || S.driving || S.autoOpen || S.elecOpen || S.shadyOpen || S.phoneOpen || S.unboxing) return;
        if (document.pointerLockElement !== sceneCanvas && sceneCanvas.requestPointerLock) {
          try { sceneCanvas.requestPointerLock(); } catch (err) { /* ignora */ }
        }
      });
      // Tasto sinistro del mouse = pugno (slot 1 tool) o sparo (arma selezionata)
      sceneCanvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (!S.active || S.state !== 'play' || S.pendingWin > 0) return;
        if (window.isActionBarOpen && window.isActionBarOpen()) return;
        if (S.mode !== 'open') return;
        const wdef = selectedWeapon();
        if (!isToolActive() && !wdef) return;
        if (S.shopOpen || S.storageOpen || S.autoOpen || S.sleepT > 0 || S.driving || S.elecOpen || S.shadyOpen || S.phoneOpen || S.unboxing) return;
        e.preventDefault();
        if (S.firstPerson && document.pointerLockElement !== sceneCanvas) {
          if (sceneCanvas.requestPointerLock) { try { sceneCanvas.requestPointerLock(); } catch (err) { /* ignora */ } }
          return;
        }
        if (wdef) fireWeapon3D(); else punch3D();
      });
    }
    document.addEventListener('mousemove', (e) => {
      if (!S.active || !S.firstPerson || document.pointerLockElement !== sceneCanvas) return;
      if (S.state !== 'play' && S.state !== 'sale') return;
      if (S.storageOpen || S.shopOpen) return;
      pino.yaw -= (e.movementX || 0) * 0.0026;
      S.fpPitch = clamp((S.fpPitch || 0) - (e.movementY || 0) * 0.0022, -0.85, 0.85);
    });
    const pauseBtn = $('pause3dBtn');
    if (pauseBtn) pauseBtn.addEventListener('click', () => { if (S.state === 'play') pause3D(); else if (S.state === 'paused') resume3D(); });
    const audioBtn = $('audio3dBtn');
    if (audioBtn) audioBtn.addEventListener('click', () => { if (window.toggleMute) window.toggleMute(); });
    const resumeBtn = $('resume3dBtn');
    if (resumeBtn) resumeBtn.addEventListener('click', resume3D);
    const restartBtn = $('restart3dBtn');
    if (restartBtn) restartBtn.addEventListener('click', () => {
      if (window.sfx) window.sfx('click');
      if (S.mode === 'open' && window.GameSave3D) window.GameSave3D.clear();
      start3D(S.mode, { fresh: S.mode === 'open' });
    });
    const menuBtn = $('menu3dBtn');
    if (menuBtn) menuBtn.addEventListener('click', goMenuFrom3D);
    const replayBtn = $('replay3dBtn');
    if (replayBtn) replayBtn.addEventListener('click', () => { if (window.sfx) window.sfx('click'); start3D('story'); });
    const winMenuBtn = $('menu3dWinBtn');
    if (winMenuBtn) winMenuBtn.addEventListener('click', goMenuFrom3D);
    if (prompt3d) prompt3d.addEventListener('click', () => { if (prompt3d.dataset.g === '1') actionG3D(); else action3D(); });

    window.addEventListener('keydown', onKeyDown3);
    window.addEventListener('keyup', onKeyUp3);
    window.addEventListener('blur', () => {
      if (!S.active) return;
      input.clear();
      if (S.state === 'play') pause3D();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && S.active && S.state === 'play') pause3D();
    });
    window.addEventListener('resize', resize3D);
    const shell = modeRoot.closest('.game-shell') || modeRoot.parentElement;
    if (shell && window.ResizeObserver) {
      const ro = new ResizeObserver(() => { if (S.active) resize3D(); });
      ro.observe(shell);
    }

    requestAnimationFrame(loop3D);

    window.__pino3d = {
      available: true,
      isActive: () => S.active,
      isPlaying: () => S.active && S.state === 'play' && S.pendingWin <= 0,
      action: action3D,
      actionSmart: actionSmart3D,
      deactivate: deactivate3D,
      start: start3D,
      startOpen: () => start3D('open'),
      roll: roll3D,
      punch: punch3D,
      smoke: smoke3D,
      openShop: openShop3D,
      closeShop: closeShop3D,
      buyShop: buyShop3D,
      electro: ELECTRO,
      openElec: openElec3D,
      closeElec: closeElec3D,
      buyPhone: buyPhone3D,
      openPhone: openPhone3D,
      closePhone: closePhone3D,
      openPhoneApp: openPhoneApp,
      shady: SHADY,
      weapons: WEAPONS,
      openShady: openShady3D,
      closeShady: closeShady3D,
      buyShady: buyShady3D,
      fire: fireWeapon3D,
      reloadWeapon: reloadWeapon3D,
      get shadyOpen() { return S.shadyOpen; },
      get guns() { return S.guns; },
      get shadyStock() { return S.shadyStock; },
      get kills() { return S.kills; },
      get reloading() { return !!S.reload; },
      saveNow: function () { return saveOpen3D(true); },
      saveSnapshot: saveEnvelopeData,
      exportSave: function () { return window.GameSave3D ? window.GameSave3D.exportText(saveEnvelopeData()) : ''; },
      importSaveText: importSaveText3D,
      resetSave: onResetSaveClick3D,
      get saveState() { return { lastSaveMs: lastSaveMs, pending: !!savePending, key: window.GameSave3D ? window.GameSave3D.KEY : '' }; },
      get elecOpen() { return S.elecOpen; },
      get phoneOpen() { return S.phoneOpen; },
      get unboxing() { return S.unboxing; },
      alertPolice: alertPolice,
      pause: pause3D,
      resume: resume3D,
      setFirstPerson: setFirstPerson,
      setActionBarOpen: onActionBarToggle,
      isFirstPerson: () => !!S.firstPerson,
      enterHome: enterHome3D,
      exitHome: exitHome3D,
      sleepHome: sleepHome3D,
      openStorage: openStorage3D,
      closeStorage: closeStorage3D,
      transfer: transfer3D,
      useFridge: useFridge3D,
      enterSchool: enterSchool3D,
      exitSchool: exitSchool3D,
      get car() { return S.car; },
      get driving() { return S.driving; },
      get ownedCar() { return S.ownedCar; },
      get autoOpen() { return S.autoOpen; },
      autosalone: AUTOSALONE,
      carModels: CAR_MODELS,
      roundabout: ROUNDABOUT,
      avenue: AVENUE,
      lot: LOT,
      openAuto: openAuto3D,
      closeAuto: closeAuto3D,
      buyCar: buyAuto3D,
      enterCar: enterCar3D,
      exitCar: exitCar3D,
      honk: honk3D,
      radar: updateRadar3D,
      get inSchool() { return S.inSchool; },
      school: SCH3,
      schoolSpots: SCH3_SPOTS,
      schoolDoor: SCH3_DOOR,
      schoolRooms: SCH3_ROOMS,
      schoolTeachers: schoolTeachers,
      schoolBuyers: schoolBuyers,
      selectSlot: selectSlot3D,
      useSlot: useSlot3D,
      dropSlot: dropSlot3D,
      kick: kickLeft3D,
      rightStrike: rightStrike3D,
      carryToggle: carryToggle3D,
      updateToolUi: updateToolUi3D,
      pickup: pickGround3D,
      get inv() { ensureToolSlot(); return S.inv; },
      get toolActive() { return isToolActive(); },
      get carried() { return S.carriedNpc || null; },
      get ground() { return S.ground; },
      get inHome() { return S.inHome; },
      teleport(x, z) {
        if (!S.active || !pino) return;
        if (S.driving && S.car) {
          S.car.x = clamp(x, BOUNDS.minX + 1, BOUNDS.maxX - 1);
          S.car.z = clamp(z, BOUNDS.minZ + 1, BOUNDS.maxZ - 1);
          S.car.vx = 0; S.car.vz = 0; S.car.vF = 0;
          pino.x = S.car.x; pino.z = S.car.z; pino.yaw = S.car.yaw;
          S.car.root.position.set(S.car.x, 0.02, S.car.z);
          pino.root.position.set(pino.x, pino.baseY, pino.z);
          return;
        }
        if (S.inHome) {
          pino.x = clamp(x, HOME3.minX, HOME3.maxX);
          pino.z = clamp(z, HOME3.minZ, HOME3.maxZ);
          return;
        }
        if (S.inSchool) {
          pino.x = clamp(x, SCH3.minX, SCH3.maxX);
          pino.z = clamp(z, SCH3.minZ, SCH3.maxZ);
          return;
        }
        pino.x = clamp(x, BOUNDS.minX, BOUNDS.maxX);
        pino.z = clamp(z, BOUNDS.minZ, BOUNDS.maxZ);
      },
      state: S,
      bounds: BOUNDS,
      home: HOME3,
      homeSpots: HOME3_SPOTS,
      homeDoor: HOME3_DOOR,
      supplier: SUPPLIER,
      shop: SHOP,
      spots: SPOTS3,
      get player() { return pino; },
      get dealer() { return dealer; },
      refreshNet: netRefresh3D,
      netLeave: netLeaveAndCleanup3D,
      get netPlayers() { return netRemotes.size; },
      get scene() { return scene; },
      get camera() { return camera; },
      get three() { return T; },
      get customers() { return S.customers; },
      get npcs() { return S.npcs; },
      get cops() { return S.cops; },
      get props() { return { bag: bagProp, cash: cashProp, bagSale: bagPropSale, cashSale: cashPropSale, roll: rollProp, smoke: smokeProp }; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init3D);
  else init3D();
})();
