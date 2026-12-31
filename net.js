/* ============================================================
   NET.JS — Client di rete per il 3D Open World
   API: Net.connect(url), Net.createRoom(name), Net.joinRoom(code, name),
        Net.leaveRoom(), Net.sendState(state), Net.onSnapshot(cb),
        Net.onPlayerLeave(cb)
   URL server: default ws://localhost:3000, sovrascrivibile con ?ws=
   ============================================================ */
(function () {
  'use strict';

  // Indirizzo del server multiplayer.
  // Se il gioco è pubblicato online (https) e non è stato indicato ?ws=,
  // si usa il server configurato qui sotto: basta cambiarlo una volta e
  // il link del gioco resta unico per tutti.
  const PUBLIC_WS = 'wss://mick-s-do-nothing-multiplayer-test.onrender.com';

  const DEFAULT_WS = PUBLIC_WS || (function () {
    try {
      const loc = window.location;
      if (loc && loc.protocol === 'https:' && loc.hostname && loc.hostname !== 'localhost') {
        return 'wss://' + loc.hostname + ':3000';
      }
    } catch (e) { /* ignora */ }
    return 'ws://localhost:3000';
  })();

  function resolveUrl(explicit) {
    if (explicit) return String(explicit);
    try {
      const q = new URLSearchParams(window.location.search).get('ws');
      if (q) return q;
    } catch (e) { /* ignora */ }
    return DEFAULT_WS;
  }

  const status = {
    url: resolveUrl(),
    connected: false,
    connecting: false,
    inRoom: false,
    code: null,
    playerId: null,
    name: null,
    error: null
  };

  let ws = null;
  let pending = new Map(); // type -> [{resolve, reject, timer}]
  const snapshotCbs = [];
  const playerLeaveCbs = [];
  const playerJoinCbs = [];
  const statusCbs = [];
  const tradeOfferCbs = [];
  const tradeResultCbs = [];
  const errorCbs = [];

  // Remotes: id -> { id, name, zone, vehicle, from{x,z,rotY,start}, to{x,z,rotY}, cur{x,z,rotY}, dur }
  const remotes = new Map();
  let interpRaf = 0;

  function emitError(code, message) {
    status.error = message || code || 'Errore di rete';
    for (let i = 0; i < errorCbs.length; i++) { try { errorCbs[i]({ code: code, message: message }); } catch (e) {} }
  }

  function emitStatus() {
    const snap = getStatus();
    for (let i = 0; i < statusCbs.length; i++) { try { statusCbs[i](snap); } catch (e) {} }
  }

  function getStatus() {
    return {
      url: status.url, connected: status.connected, connecting: status.connecting,
      inRoom: status.inRoom, code: status.code, playerId: status.playerId,
      name: status.name, error: status.error, players: remotes.size + (status.inRoom ? 1 : 0)
    };
  }

  function setStatus(obj) {
    Object.assign(status, obj);
    emitStatus();
  }

  function on(type, resolve, reject, timeoutMs) {
    const entry = { resolve: resolve, reject: reject, timer: 0 };
    entry.timer = setTimeout(() => {
      const list = pending.get(type);
      if (list) {
        const i = list.indexOf(entry);
        if (i >= 0) list.splice(i, 1);
      }
      reject(new Error('Timeout in attesa di ' + type));
    }, timeoutMs || 6000);
    if (!pending.has(type)) pending.set(type, []);
    pending.get(type).push(entry);
  }

  function waitFor(type, timeoutMs) { return new Promise((resolve, reject) => on(type, resolve, reject, timeoutMs)); }

  function resolvePending(type, value) {
    const list = pending.get(type);
    if (!list || !list.length) return false;
    pending.delete(type);
    for (let i = 0; i < list.length; i++) {
      clearTimeout(list[i].timer);
      list[i].resolve(value);
    }
    return true;
  }

  function rejectPending(type, err) {
    const list = pending.get(type);
    if (!list || !list.length) return;
    pending.delete(type);
    for (let i = 0; i < list.length; i++) {
      clearTimeout(list[i].timer);
      list[i].reject(err);
    }
  }

  function rejectAllPending(err) {
    for (const type of Array.from(pending.keys())) rejectPending(type, err);
  }

  function rawSend(obj) {
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  }

  /* ---------- INTERPOLAZIONE ---------- */
  function normalizePi(a) {
    a = (a + Math.PI) % (Math.PI * 2);
    if (a < 0) a += Math.PI * 2;
    return a - Math.PI;
  }

  function advanceRemote(r, now) {
    let t = (now - r.from.start) / r.dur;
    if (!(t >= 0)) t = 0;
    if (t > 1) t = 1;
    const k = t * t * (3 - 2 * t);
    r.cur.x = r.from.x + (r.to.x - r.from.x) * k;
    r.cur.z = r.from.z + (r.to.z - r.from.z) * k;
    r.cur.rotY = r.from.rotY + normalizePi(r.to.rotY - r.from.rotY) * k;
  }

  function sameTarget(a, b) {
    return Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.z - b.z) < 1e-6 &&
      Math.abs(normalizePi(a.rotY - b.rotY)) < 1e-6;
  }

  function tickInterp() {
    const now = performance.now();
    let active = false;
    for (const r of remotes.values()) {
      advanceRemote(r, now);
      if (now - r.from.start < r.dur) active = true;
    }
    if (active && remotes.size) {
      interpRaf = requestAnimationFrame(tickInterp);
    } else {
      interpRaf = 0;
    }
  }

  function ensureInterp() {
    if (!interpRaf && remotes.size) interpRaf = requestAnimationFrame(tickInterp);
  }

  function applySnapshot(msg) {
    const players = Array.isArray(msg.players) ? msg.players : [];
    const now = performance.now();
    const seen = new Set();
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p || !p.id || p.id === status.playerId) continue;
      seen.add(p.id);
      let r = remotes.get(p.id);
      const x = Number(p.x) || 0, z = Number(p.z) || 0, rotY = Number(p.rotY) || 0;
      if (!r) {
        r = {
          id: p.id, name: String(p.name || 'Giocatore'), zone: p.zone || 'exterior',
          vehicle: p.vehicle || null,
          from: { x: x, z: z, rotY: rotY, start: now },
          to: { x: x, z: z, rotY: rotY },
          cur: { x: x, z: z, rotY: rotY },
          dur: 120
        };
        remotes.set(p.id, r);
      } else {
        // parte dalla posizione interpolata attuale per evitare scatti
        advanceRemote(r, now);
        // solo se la destinazione cambia si ricomincia l'interpolazione;
        // altrimenti si continua verso lo stesso obiettivo senza reset
        if (!sameTarget(r.to, { x: x, z: z, rotY: rotY })) {
          r.from = { x: r.cur.x, z: r.cur.z, rotY: r.cur.rotY, start: now };
          r.to = { x: x, z: z, rotY: rotY };
          r.dur = 150;
        }
        r.name = String(p.name || r.name);
        r.zone = p.zone || 'exterior';
        r.vehicle = p.vehicle || null;
      }
    }
    // giocatori assenti dallo snapshot: usciti
    for (const id of Array.from(remotes.keys())) {
      if (!seen.has(id)) {
        const r = remotes.get(id);
        remotes.delete(id);
        emitPlayerLeave(r);
      }
    }
    ensureInterp();
    if (!snapshotCbs.length) return;
    const out = [];
    for (const r of remotes.values()) out.push(serializeRemote(r));
    const snap = { t: msg.t || Date.now(), code: msg.code || status.code, players: out };
    for (let i = 0; i < snapshotCbs.length; i++) { try { snapshotCbs[i](snap); } catch (e) {} }
  }

  function serializeRemote(r) {
    return {
      id: r.id, name: r.name, zone: r.zone, vehicle: r.vehicle,
      x: r.cur.x, y: 0, z: r.cur.z, rotY: r.cur.rotY
    };
  }

  function emitPlayerLeave(r) {
    if (!r) return;
    for (let i = 0; i < playerLeaveCbs.length; i++) { try { playerLeaveCbs[i]({ id: r.id, name: r.name }); } catch (e) {} }
  }

  function clearRemotes() {
    for (const r of remotes.values()) emitPlayerLeave(r);
    remotes.clear();
    if (interpRaf) { cancelAnimationFrame(interpRaf); interpRaf = 0; }
  }

  /* ---------- CONNESSIONE ---------- */
  function connect(url) {
    const target = resolveUrl(url);
    if (ws && (ws.readyState === 1 || ws.readyState === 0) && status.url === target) {
      if (ws.readyState === 1) return Promise.resolve(getStatus());
      return waitFor('open', 8000).then(getStatus);
    }
    if (ws) {
      try { ws.onclose = null; ws.close(); } catch (e) { /* ignora */ }
      ws = null;
    }
    if (typeof WebSocket === 'undefined') {
      return Promise.reject(new Error('WebSocket non supportato dal browser.'));
    }
    status.url = target;
    status.error = null;
    setStatus({ connecting: true, connected: false, inRoom: false, code: null, playerId: null });
    return new Promise((resolve, reject) => {
      let sock;
      try { sock = new WebSocket(target); }
      catch (e) {
        setStatus({ connecting: false });
        emitError('CONNECT_FAILED', 'Impossibile connettersi al server: ' + target);
        reject(e);
        return;
      }
      ws = sock;
      let opened = false;
      sock.onopen = () => {
        opened = true;
        setStatus({ connecting: false, connected: true, error: null });
        resolvePending('open', getStatus());
        resolve(getStatus());
      };
      sock.onmessage = (ev) => {
        let msg = null;
        try { msg = JSON.parse(ev.data); } catch (e) { return; }
        if (!msg || typeof msg !== 'object') return;
        handleServerMessage(msg);
      };
      sock.onerror = () => {
        if (!opened) emitError('CONNECT_FAILED', 'Server non raggiungibile su ' + target);
      };
      sock.onclose = () => {
        if (ws !== sock) return;
        ws = null;
        const wasInRoom = status.inRoom;
        clearRemotes();
        setStatus({ connected: false, connecting: false, inRoom: false, code: null, playerId: null });
        rejectAllPending(new Error('Connessione chiusa.'));
        if (!opened) reject(new Error('Connessione chiusa prima dell\'avvio.'));
        if (wasInRoom) emitError('DISCONNECTED', 'Disconnesso dal server.');
      };
      // timeout di connessione
      setTimeout(() => {
        if (!opened && ws === sock) {
          try { sock.close(); } catch (e) { /* ignora */ }
          try { ws = null; } catch (e) { /* ignora */ }
          setStatus({ connecting: false, connected: false });
          emitError('CONNECT_TIMEOUT', 'Timeout di connessione al server: ' + target);
          reject(new Error('Timeout di connessione'));
        }
      }, 8000);
    });
  }

  function handleServerMessage(msg) {
    const type = msg.type;
    if (type === 'snapshot') { applySnapshot(msg); return; }
    if (type === 'room_created' || type === 'room_joined') {
      status.error = null;
      setStatus({
        inRoom: true, code: msg.code, playerId: msg.playerId, name: msg.name || status.name,
        connected: true, connecting: false
      });
      // azzera i remoti e inserisce subito gli altri giocatori della stanza
      clearRemotes();
      const now = performance.now();
      const list = Array.isArray(msg.players) ? msg.players : [];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p || !p.id || p.id === msg.playerId) continue;
        remotes.set(p.id, {
          id: p.id, name: String(p.name || 'Giocatore'), zone: p.zone || 'exterior', vehicle: p.vehicle || null,
          from: { x: Number(p.x) || 0, z: Number(p.z) || 0, rotY: Number(p.rotY) || 0, start: now },
          to: { x: Number(p.x) || 0, z: Number(p.z) || 0, rotY: Number(p.rotY) || 0 },
          cur: { x: Number(p.x) || 0, z: Number(p.z) || 0, rotY: Number(p.rotY) || 0 },
          dur: 1
        });
      }
      resolvePending(type, {
        code: msg.code, playerId: msg.playerId, name: status.name,
        players: remotes.size ? Array.from(remotes.values()).map(serializeRemote) : []
      });
      return;
    }
    if (type === 'player_joined') {
      const p = msg.player;
      if (p && p.id && p.id !== status.playerId && !remotes.has(p.id)) {
        const now = performance.now();
        remotes.set(p.id, {
          id: p.id, name: String(p.name || 'Giocatore'), zone: p.zone || 'exterior', vehicle: p.vehicle || null,
          from: { x: Number(p.x) || 0, z: Number(p.z) || 0, rotY: Number(p.rotY) || 0, start: now },
          to: { x: Number(p.x) || 0, z: Number(p.z) || 0, rotY: Number(p.rotY) || 0 },
          cur: { x: Number(p.x) || 0, z: Number(p.z) || 0, rotY: Number(p.rotY) || 0 },
          dur: 1
        });
        for (let i = 0; i < playerJoinCbs.length; i++) { try { playerJoinCbs[i](p); } catch (e) {} }
      }
      return;
    }
    if (type === 'player_left') {
      const r = remotes.get(msg.id);
      if (r) {
        remotes.delete(msg.id);
        emitPlayerLeave(r);
      }
      return;
    }
    if (type === 'left_room') {
      clearRemotes();
      setStatus({ inRoom: false, code: null, playerId: null });
      resolvePending('left', { code: msg.code || null });
      return;
    }
    if (type === 'trade_offer') {
      for (let i = 0; i < tradeOfferCbs.length; i++) { try { tradeOfferCbs[i](msg); } catch (e) {} }
      return;
    }
    if (type === 'trade_sent') {
      resolvePending('trade_sent', msg);
      return;
    }
    if (type === 'trade_result') {
      for (let i = 0; i < tradeResultCbs.length; i++) { try { tradeResultCbs[i](msg); } catch (e) {} }
      return;
    }
    if (type === 'pong') return;
    if (type === 'error') {
      const err = new Error(msg.message || msg.code || 'Errore');
      err.code = msg.code;
      // se c'è una richiesta in attesa che può fallire, la rifiuta
      if (msg.code === 'ROOM_NOT_FOUND' || msg.code === 'ROOM_FULL' || msg.code === 'BAD_CODE') {
        rejectPending('room_joined', err);
      } else if (msg.code === 'NOT_IN_ROOM' || msg.code === 'BAD_TRADE' || msg.code === 'BAD_TARGET' ||
                 msg.code === 'OTHER_ZONE' || msg.code === 'TOO_FAR' || msg.code === 'DUPLICATE_TRADE' ||
                 msg.code === 'BAD_ITEM' || msg.code === 'BAD_PRICE') {
        if (pending.has('trade_sent')) rejectPending('trade_sent', err);
      }
      emitError(msg.code, msg.message);
      return;
    }
  }

  function requireConnection() {
    if (ws && ws.readyState === 1) return Promise.resolve();
    return connect();
  }

  /* ---------- API PUBBLICA ---------- */
  function createRoom(name) {
    return requireConnection().then(() => {
      status.name = String(name || '').trim().slice(0, 16) || 'Giocatore';
      const p = waitFor('room_created', 6000);
      if (!rawSend({ type: 'create_room', name: status.name })) {
        rejectPending('room_created', new Error('Connessione non pronta.'));
      }
      return p;
    });
  }

  function joinRoom(code, name) {
    const clean = String(code == null ? '' : code).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4 || clean.length > 6) {
      return Promise.reject(new Error('Il codice stanza deve avere 4-6 caratteri.'));
    }
    return requireConnection().then(() => {
      status.name = String(name || '').trim().slice(0, 16) || 'Giocatore';
      const p = waitFor('room_joined', 6000);
      if (!rawSend({ type: 'join_room', code: clean, name: status.name })) {
        rejectPending('room_joined', new Error('Connessione non pronta.'));
      }
      return p;
    });
  }

  function leaveRoom() {
    if (!status.inRoom || !ws || ws.readyState !== 1) {
      clearRemotes();
      if (status.inRoom) setStatus({ inRoom: false, code: null, playerId: null });
      return Promise.resolve({ code: null });
    }
    const p = waitFor('left', 2500).catch(() => ({ code: status.code }));
    rawSend({ type: 'leave_room' });
    return p;
  }

  function sendState(state) {
    if (!status.inRoom || !ws || ws.readyState !== 1 || !state) return false;
    return rawSend({
      type: 'state',
      x: Number(state.x) || 0,
      y: Number(state.y) || 0,
      z: Number(state.z) || 0,
      rotY: Number(state.rotY) || 0,
      zone: state.zone || 'exterior',
      vehicle: state.vehicle || null
    });
  }

  function sendTrade(to, item, price) {
    if (!status.inRoom) return Promise.reject(new Error('Non sei in una stanza.'));
    const tradeId = status.playerId + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
    const p = waitFor('trade_sent', 4000);
    if (!rawSend({ type: 'trade', tradeId: tradeId, to: to, item: item, price: price })) {
      rejectPending('trade_sent', new Error('Connessione non pronta.'));
    }
    return p.then((m) => ({ tradeId: m.tradeId, to: m.to }));
  }

  function acceptTrade(tradeId) { return rawSend({ type: 'trade_accept', tradeId: tradeId }); }
  function declineTrade(tradeId) { return rawSend({ type: 'trade_decline', tradeId: tradeId }); }

  function addCb(list, cb) {
    if (typeof cb !== 'function') return function () {};
    list.push(cb);
    return function () {
      const i = list.indexOf(cb);
      if (i >= 0) list.splice(i, 1);
    };
  }

  window.Net = {
    // API richiesta
    connect: connect,
    createRoom: createRoom,
    joinRoom: joinRoom,
    leaveRoom: leaveRoom,
    sendState: sendState,
    onSnapshot: (cb) => addCb(snapshotCbs, cb),
    onPlayerLeave: (cb) => addCb(playerLeaveCbs, cb),
    // API di supporto
    onPlayerJoin: (cb) => addCb(playerJoinCbs, cb),
    onStatus: (cb) => addCb(statusCbs, cb),
    onTradeOffer: (cb) => addCb(tradeOfferCbs, cb),
    onTradeResult: (cb) => addCb(tradeResultCbs, cb),
    onError: (cb) => addCb(errorCbs, cb),
    sendTrade: sendTrade,
    acceptTrade: acceptTrade,
    declineTrade: declineTrade,
    getPlayers: () => {
      const now = performance.now();
      const out = [];
      for (const r of remotes.values()) { advanceRemote(r, now); out.push(serializeRemote(r)); }
      return out;
    },
    inRoom: () => !!status.inRoom,
    isConnected: () => !!status.connected,
    getStatus: getStatus,
    get url() { return status.url; },
    get roomCode() { return status.code; },
    get playerId() { return status.playerId; },
    get playerName() { return status.name; },
    DEFAULT_WS: DEFAULT_WS,
    resolveUrl: resolveUrl
  };

  // Risolve l'URL all'avvio (anche con ?ws=...)
  status.url = resolveUrl();
})();
