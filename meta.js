'use strict';

/* ============================================================
   PROGRESSIONE CONDIVISA — traguardi, record, difficoltà
   Salva tutto in localStorage. Nessuna dipendenza esterna.
   ============================================================ */
(function () {
  const KEY = 'spaccio_meta_v2';

  const ACHIEVEMENTS = [
    { id: 'first_sale', icon: '💶', title: 'Primo affare', desc: 'Vendi la prima bustina in 2D.' },
    { id: 'streak3', icon: '🔥', title: 'Catena di vendite', desc: 'Raggiungi una serie x3 in 2D.' },
    { id: 'clean3', icon: '🕶️', title: 'Mani pulite', desc: 'Vendi 3 bustine di fila senza sequestri.' },
    { id: 'vice_evade', icon: '🧑‍🏫', title: 'Tollis distratto', desc: 'Arriva a €55 senza sequestri.' },
    { id: 'all_missions', icon: '✅', title: 'Missione compiuta', desc: 'Completa tutti e 3 gli obiettivi secondari in una partita 2D.' },
    { id: 'no_missed', icon: '😊', title: 'Tutti contenti', desc: 'Vinci in 2D senza far scappare nessun cliente.' },
    { id: 'speed_win', icon: '⚡', title: 'Intervallo lampo', desc: 'Vinci in 2D in meno di 100 secondi.' },
    { id: 'rich_win', icon: '💰', title: 'Piano B', desc: 'Vinci in 2D con almeno €140.' },
    { id: 'hard_win', icon: '🕒', title: 'Ultima ora', desc: 'Vinci in 2D a difficoltà Difficile.' },
    { id: 'first_win', icon: '🎒', title: 'Gita pagata (2D)', desc: 'Vinci una partita in 2D.' },
    { id: 'first_sale3d', icon: '🌇', title: 'Primo cliente in 3D', desc: 'Vendi una bustina nel cortile in 3D.' },
    { id: 'win3d', icon: '🚌', title: 'Gita pagata (3D)', desc: 'Vinci una partita in 3D.' },
    { id: 'speed3d', icon: '🏃', title: 'Giro lampo (3D)', desc: 'Vinci in 3D in meno di 60 secondi.' },
    { id: 'rich3d', icon: '🪙', title: 'Affare d\'oro (3D)', desc: 'Vinci in 3D con almeno €120.' },
    { id: 'roll1', icon: '🌀', title: 'Roller provetto', desc: 'Rolla la prima canna in 3D Open World.' },
    { id: 'ko1', icon: '💥', title: 'Rissa in strada', desc: 'Metti KO un passante in 3D Open World.' },
    { id: 'smoke1', icon: '🌿', title: 'Fumo in libertà', desc: 'Fuma la prima canna in 3D Open World.' },
    { id: 'shop1', icon: '🛒', title: 'Spesa veloce', desc: 'Compra qualcosa allo Shop 24H in 3D Open World.' },
    { id: 'police1', icon: '🚓', title: 'Seminati', desc: 'Semina la polizia dopo un inseguimento in 3D Open World.' }
  ];

  function fresh() {
    return {
      achievements: {},
      records: {
        mode2d: { bestMoney: 0, bestTime: 0, wins: 0, bestStreak: 0 },
        mode3d: { bestMoney: 0, bestTime: 0, wins: 0, bestStreak: 0 }
      },
      difficulty: 'normale',
      name: 'Pino',
      home: { bags: 0, energy: 0 },
      settings: { firstPerson: false }
    };
  }

  function cleanName(v) {
    const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 14);
    return s || 'Pino';
  }

  function load() {
    const base = fresh();
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return base;
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        base.achievements = (p.achievements && typeof p.achievements === 'object') ? p.achievements : {};
        base.difficulty = ['facile', 'normale', 'difficile'].indexOf(p.difficulty) >= 0 ? p.difficulty : 'normale';
        base.name = cleanName(p.name);
        if (p.settings && typeof p.settings === 'object') {
          base.settings.firstPerson = !!p.settings.firstPerson;
        }
        if (p.home && typeof p.home === 'object') {
          base.home.bags = Math.max(0, Math.min(12, Math.floor(Number(p.home.bags) || 0)));
          base.home.energy = Math.max(0, Math.min(6, Math.floor(Number(p.home.energy) || 0)));
        }
        if (p.records && typeof p.records === 'object') {
          ['mode2d', 'mode3d'].forEach((m) => {
            if (p.records[m] && typeof p.records[m] === 'object') {
              Object.assign(base.records[m], p.records[m]);
            }
          });
        }
      }
    } catch (e) { /* localStorage non disponibile: si gioca senza salvare */ }
    return base;
  }

  let data = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignora */ }
  }

  function byId(id) {
    for (let i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i];
    return null;
  }

  function showPopup(ach) {
    const host = document.getElementById('gameShell') || document.body;
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'ach-pop';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="ach-pop-icon" aria-hidden="true">' + ach.icon + '</span>' +
      '<span class="ach-pop-text"><small>Traguardo sbloccato</small><strong>' + ach.title + '</strong></span>';
    host.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, 3200);
  }

  const unlockedCount = () => ACHIEVEMENTS.filter((a) => !!data.achievements[a.id]).length;

  function unlock(id) {
    const ach = byId(id);
    if (!ach || data.achievements[id]) return false;
    data.achievements[id] = Date.now();
    save();
    showPopup(ach);
    if (window.sfx) {
      try { window.sfx('achieve'); } catch (e) { /* audio non pronto */ }
    }
    refreshUi();
    return true;
  }

  function has(id) { return !!data.achievements[id]; }

  function saveRecord(mode, rec) {
    if (!data.records[mode]) return null;
    const r = data.records[mode];
    const out = { newMoney: false, newTime: false, newStreak: false };
    r.wins = (r.wins || 0) + 1;
    if (rec.money > (r.bestMoney || 0)) { r.bestMoney = rec.money; out.newMoney = true; }
    if (rec.time > 0 && (!r.bestTime || rec.time < r.bestTime)) { r.bestTime = rec.time; out.newTime = true; }
    if (rec.streak > (r.bestStreak || 0)) { r.bestStreak = rec.streak; out.newStreak = true; }
    save();
    refreshUi();
    return out;
  }

  function bestRecord(mode) {
    return (data.records[mode] && data.records[mode].bestTime) || 0;
  }

  function getName() { return data.name || 'Pino'; }
  function setName(n) { data.name = cleanName(n); save(); return data.name; }
  function getHome() { return { bags: data.home.bags || 0, energy: data.home.energy || 0 }; }
  function setHome(h) {
    if (!h || typeof h !== 'object') return;
    data.home.bags = Math.max(0, Math.min(12, Math.floor(Number(h.bags) || 0)));
    data.home.energy = Math.max(0, Math.min(6, Math.floor(Number(h.energy) || 0)));
    save();
  }

  function getSettings() { return { firstPerson: !!data.settings.firstPerson }; }
  function setSettings(s) {
    if (!s || typeof s !== 'object') return;
    if ('firstPerson' in s) data.settings.firstPerson = !!s.firstPerson;
    save();
  }

  function getDifficulty() { return data.difficulty || 'normale'; }
  function setDifficulty(d) {
    if (['facile', 'normale', 'difficile'].indexOf(d) < 0) return;
    data.difficulty = d;
    save();
    refreshUi();
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function refreshUi() {
    const list = document.getElementById('achList');
    const count = document.getElementById('achCount');
    const badges = document.getElementById('achBadges');
    const records = document.getElementById('achRecords');
    const total = ACHIEVEMENTS.length;
    const got = unlockedCount();
    if (count) count.textContent = got + '/' + total;

    if (badges) {
      let html = '';
      ACHIEVEMENTS.forEach((a) => {
        const on = !!data.achievements[a.id];
        html += '<span class="ach-badge' + (on ? ' on' : '') + '" title="' + a.title + '">' + a.icon + '</span>';
      });
      badges.innerHTML = html;
    }

    if (list) {
      let html = '';
      ACHIEVEMENTS.forEach((a) => {
        const on = !!data.achievements[a.id];
        html += '<div class="ach-item' + (on ? ' on' : '') + '">' +
          '<span class="ach-icon" aria-hidden="true">' + (on ? a.icon : '🔒') + '</span>' +
          '<span class="ach-body"><strong>' + a.title + '</strong><small>' + a.desc + '</small></span>' +
          '<span class="ach-state">' + (on ? 'Sbloccato' : 'Bloccato') + '</span></div>';
      });
      list.innerHTML = html;
    }

    if (records) {
      const r2 = data.records.mode2d, r3 = data.records.mode3d;
      records.innerHTML =
        '<div class="ach-rec-col"><h3>Modalità 2D</h3>' +
        '<div><span>Vittorie</span><strong>' + (r2.wins || 0) + '</strong></div>' +
        '<div><span>Miglior incasso</span><strong>' + (r2.bestMoney ? '€' + r2.bestMoney : '—') + '</strong></div>' +
        '<div><span>Miglior tempo</span><strong>' + (r2.bestTime ? fmtTime(r2.bestTime) : '—') + '</strong></div>' +
        '<div><span>Serie record</span><strong>' + (r2.bestStreak ? 'x' + r2.bestStreak : '—') + '</strong></div></div>' +
        '<div class="ach-rec-col"><h3>Modalità 3D</h3>' +
        '<div><span>Vittorie</span><strong>' + (r3.wins || 0) + '</strong></div>' +
        '<div><span>Miglior incasso</span><strong>' + (r3.bestMoney ? '€' + r3.bestMoney : '—') + '</strong></div>' +
        '<div><span>Miglior tempo</span><strong>' + (r3.bestTime ? fmtTime(r3.bestTime) : '—') + '</strong></div>' +
        '<div><span>Serie record</span><strong>' + (r3.bestStreak ? 'x' + r3.bestStreak : '—') + '</strong></div></div>';
    }

    document.querySelectorAll('.diff-btn').forEach((b) => {
      const on = b.dataset.diff === data.difficulty;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  /* ============================================================
     SALVATAGGIO OPEN WORLD 3D — un solo oggetto JSON in localStorage
     Chiave: spaccio_openworld_save_v1
     ============================================================ */
  const SAVE3D_KEY = 'spaccio_openworld_save_v1';
  const SAVE3D_VERSION = 1;
  const SAVE3D_APP = 'spaccio-in-intervallo';
  const SAVE3D_TYPE = 'openworld-save';

  function makeEnvelope3D(data) {
    return {
      app: SAVE3D_APP,
      type: SAVE3D_TYPE,
      version: SAVE3D_VERSION,
      savedAt: Date.now(),
      data: data
    };
  }

  function validEnvelope3D(env) {
    return !!(env && typeof env === 'object' && !Array.isArray(env) &&
      env.app === SAVE3D_APP && env.type === SAVE3D_TYPE &&
      env.version === SAVE3D_VERSION &&
      env.data && typeof env.data === 'object' && !Array.isArray(env.data));
  }

  function save3D(data) {
    if (!data || typeof data !== 'object') return { ok: false, savedAt: 0 };
    try {
      const env = makeEnvelope3D(data);
      localStorage.setItem(SAVE3D_KEY, JSON.stringify(env));
      return { ok: true, savedAt: env.savedAt };
    } catch (e) {
      return { ok: false, savedAt: 0 };
    }
  }

  // Legge il salvataggio. Se corrotto o di una versione vecchia lo elimina e
  // restituisce il motivo, così il gioco riparte pulito.
  function read3D() {
    let raw = null;
    try { raw = localStorage.getItem(SAVE3D_KEY); } catch (e) { return { ok: false, reason: 'unavailable' }; }
    if (!raw) return { ok: false, reason: 'none' };
    let env = null;
    try { env = JSON.parse(raw); } catch (e) { env = null; }
    if (!validEnvelope3D(env)) {
      const oldVersion = !!(env && typeof env === 'object' && env.version !== undefined && env.version !== SAVE3D_VERSION);
      try { localStorage.removeItem(SAVE3D_KEY); } catch (e2) { /* ignora */ }
      return { ok: false, reason: oldVersion ? 'version' : 'corrupt' };
    }
    return { ok: true, savedAt: Number(env.savedAt) || 0, data: env.data };
  }

  function clear3D() {
    try { localStorage.removeItem(SAVE3D_KEY); } catch (e) { /* ignora */ }
  }

  function export3D(data) {
    return JSON.stringify(makeEnvelope3D(data), null, 2);
  }

  function parseImport3D(text) {
    let env = null;
    try { env = JSON.parse(String(text == null ? '' : text)); } catch (e) { env = null; }
    if (!validEnvelope3D(env)) return { ok: false, reason: 'invalid' };
    return { ok: true, savedAt: Number(env.savedAt) || 0, data: env.data };
  }

  window.GameSave3D = {
    KEY: SAVE3D_KEY,
    VERSION: SAVE3D_VERSION,
    write: save3D,
    read: read3D,
    clear: clear3D,
    exportText: export3D,
    parseImport: parseImport3D
  };

  window.GameMeta = {
    ACHIEVEMENTS: ACHIEVEMENTS,
    unlock: unlock,
    has: has,
    saveRecord: saveRecord,
    bestRecord: bestRecord,
    getDifficulty: getDifficulty,
    setDifficulty: setDifficulty,
    getName: getName,
    setName: setName,
    getHome: getHome,
    setHome: setHome,
    getSettings: getSettings,
    setSettings: setSettings,
    save: save,
    refreshUi: refreshUi,
    unlockedCount: unlockedCount,
    total: ACHIEVEMENTS.length
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refreshUi);
  else refreshUi();
})();
