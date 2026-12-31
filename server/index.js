'use strict';

/* ============================================================
   SERVER WEBSOCKET — stanze 3D Open World (2-8 giocatori)
   Node.js + ws. Server autoritativo sullo stato delle stanze.
   ============================================================ */

const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const MAX_PLAYERS = 8;
const MIN_CODE_LEN = 4;
const MAX_CODE_LEN = 6;
const SNAPSHOT_MS = 60;          // ~16,7 Hz (intervallo richiesto 15-20 Hz)
const HEARTBEAT_MS = 30000;
const TRADE_TTL_MS = 30000;
const ZONES = ['exterior', 'school', 'house'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** @type {Map<string, Room>} */
const rooms = new Map();
let nextPlayerId = 1;
let nextTradeSeq = 1;

function makeRoomCode() {
  let code = '';
  do {
    code = '';
    // 5 caratteri: sempre tra 4 e 6
    for (let i = 0; i < 5; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  } while (rooms.has(code));
  return code;
}

function cleanName(v) {
  const s = String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return s || 'Giocatore';
}

function cleanCode(v) {
  return String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function send(ws, obj) {
  if (!ws || ws.readyState !== ws.OPEN) return;
  try { ws.send(JSON.stringify(obj)); } catch (e) { /* ignora */ }
}

function publicPlayer(p) {
  return {
    id: p.id,
    name: p.name,
    x: p.x, y: p.y, z: p.z,
    rotY: p.rotY,
    zone: p.zone,
    vehicle: p.vehicle
  };
}

function roomPlayers(room) {
  const out = [];
  for (const p of room.players.values()) out.push(publicPlayer(p));
  return out;
}

function broadcast(room, obj, exceptId) {
  for (const p of room.players.values()) {
    if (exceptId && p.id === exceptId) continue;
    send(p.ws, obj);
  }
}

function sendRoomSnapshot(room) {
  const t = Date.now();
  const players = roomPlayers(room);
  for (const p of room.players.values()) {
    // Non inviare al giocatore la propria posizione (il client filtra comunque per id)
    send(p.ws, { type: 'snapshot', t: t, code: room.code, players: players });
  }
}

function playerByWs(ws) {
  const ctx = ws._ctx;
  if (!ctx || !ctx.roomCode) return null;
  const room = rooms.get(ctx.roomCode);
  if (!room) return null;
  const player = room.players.get(ctx.playerId);
  return player ? { room, player } : null;
}

function leaveCurrentRoom(ws) {
  const ctx = ws._ctx;
  if (!ctx || !ctx.roomCode) return null;
  const room = rooms.get(ctx.roomCode);
  const player = room ? room.players.get(ctx.playerId) : null;
  const code = ctx.roomCode;
  const id = ctx.playerId;
  ctx.roomCode = null;
  ctx.playerId = null;
  if (!room) return null;
  if (player) {
    room.players.delete(id);
    // pulizia degli scambi pendenti che coinvolgono il giocatore
    for (const [tid, t] of room.trades) {
      if (t.from === id || t.to === id) room.trades.delete(tid);
    }
    broadcast(room, { type: 'player_left', id: id, name: player.name, code: code });
    if (room.hostId === id) {
      const first = room.players.values().next();
      room.hostId = first.done ? null : first.value.id;
    }
  }
  if (room.players.size === 0) {
    rooms.delete(code);
  }
  return { code: code, id: id };
}

/* ---------- GESTIONE MESSAGGI ---------- */
function handleMessage(ws, msg) {
  if (!msg || typeof msg !== 'object') return;
  const type = msg.type;

  if (type === 'ping') { send(ws, { type: 'pong', t: Date.now() }); return; }

  if (type === 'create_room') {
    leaveCurrentRoom(ws);
    const name = cleanName(msg.name);
    const code = makeRoomCode();
    const id = 'p' + (nextPlayerId++);
    const player = {
      id: id, name: name, ws: ws,
      x: 3, y: 0, z: 9.2, rotY: Math.PI, zone: 'exterior', vehicle: null,
      joinedAt: Date.now()
    };
    const room = { code: code, hostId: id, players: new Map(), trades: new Map(), seenTrades: new Map(), createdAt: Date.now() };
    room.players.set(id, player);
    rooms.set(code, room);
    ws._ctx = { roomCode: code, playerId: id };
    send(ws, { type: 'room_created', code: code, playerId: id, name: name, players: roomPlayers(room), maxPlayers: MAX_PLAYERS });
    return;
  }

  if (type === 'join_room') {
    const code = cleanCode(msg.code);
    if (code.length < MIN_CODE_LEN || code.length > MAX_CODE_LEN) {
      send(ws, { type: 'error', code: 'BAD_CODE', message: 'Codice stanza non valido.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      send(ws, { type: 'error', code: 'ROOM_NOT_FOUND', message: 'Stanza non trovata.' });
      return;
    }
    const cur = playerByWs(ws);
    if (cur && cur.room.code === code) {
      send(ws, { type: 'room_joined', code: code, playerId: cur.player.id, name: cur.player.name, players: roomPlayers(room), maxPlayers: MAX_PLAYERS });
      return;
    }
    if (room.players.size >= MAX_PLAYERS) {
      send(ws, { type: 'error', code: 'ROOM_FULL', message: 'Stanza piena (max ' + MAX_PLAYERS + ' giocatori).' });
      return;
    }
    leaveCurrentRoom(ws);
    const name = cleanName(msg.name);
    const id = 'p' + (nextPlayerId++);
    const player = {
      id: id, name: name, ws: ws,
      x: 3, y: 0, z: 9.2, rotY: Math.PI, zone: 'exterior', vehicle: null,
      joinedAt: Date.now()
    };
    room.players.set(id, player);
    ws._ctx = { roomCode: code, playerId: id };
    send(ws, { type: 'room_joined', code: code, playerId: id, name: name, players: roomPlayers(room), maxPlayers: MAX_PLAYERS });
    broadcast(room, { type: 'player_joined', code: code, player: publicPlayer(player) }, id);
    return;
  }

  if (type === 'leave_room') {
    const left = leaveCurrentRoom(ws);
    if (left) send(ws, { type: 'left_room', code: left.code });
    else send(ws, { type: 'left_room', code: null });
    return;
  }

  // Tutti i messaggi seguenti richiedono una stanza attiva
  const ctx = playerByWs(ws);
  if (!ctx) {
    send(ws, { type: 'error', code: 'NOT_IN_ROOM', message: 'Non sei in nessuna stanza.' });
    return;
  }
  const room = ctx.room;
  const player = ctx.player;

  if (type === 'state') {
    // Validazione minima e clamp dei valori di posizione
    const num = (v, fb) => (typeof v === 'number' && isFinite(v)) ? v : fb;
    player.x = Math.max(-500, Math.min(500, num(msg.x, player.x)));
    player.y = Math.max(-10, Math.min(80, num(msg.y, player.y)));
    player.z = Math.max(-500, Math.min(500, num(msg.z, player.z)));
    player.rotY = num(msg.rotY, player.rotY);
    player.zone = (ZONES.indexOf(msg.zone) >= 0) ? msg.zone : 'exterior';
    let veh = null;
    if (msg.vehicle && typeof msg.vehicle === 'object') {
      const model = String(msg.vehicle.model || msg.vehicle.id || '').slice(0, 16);
      if (model) veh = { id: model, model: model };
    }
    player.vehicle = veh;
    // snapshot immediato: gli altri giocatori vedono la mossa subito
    sendRoomSnapshot(room);
    return;
  }

  if (type === 'trade') {
    // Offerta di scambio tra due giocatori nella stessa stanza e stessa zona.
    const tradeId = String(msg.tradeId || '').slice(0, 40);
    if (!tradeId) { send(ws, { type: 'error', code: 'BAD_TRADE', message: 'Scambio senza identificativo.' }); return; }
    const dedupeKey = player.id + ':' + tradeId;
    if (room.seenTrades.has(dedupeKey)) {
      send(ws, { type: 'error', code: 'DUPLICATE_TRADE', message: 'Scambio già inviato.' });
      return;
    }
    const target = room.players.get(String(msg.to || ''));
    if (!target || target.id === player.id) {
      send(ws, { type: 'error', code: 'BAD_TARGET', message: 'Giocatore non disponibile.' });
      return;
    }
    if (target.zone !== player.zone) {
      send(ws, { type: 'error', code: 'OTHER_ZONE', message: 'Il giocatore non è nella tua zona.' });
      return;
    }
    const dist = Math.hypot((target.x - player.x), (target.z - player.z));
    if (dist > 5.5) {
      send(ws, { type: 'error', code: 'TOO_FAR', message: 'Il giocatore è troppo lontano.' });
      return;
    }
    const item = String(msg.item || '').slice(0, 24);
    if (!item) { send(ws, { type: 'error', code: 'BAD_ITEM', message: 'Oggetto non valido.' }); return; }
    const price = Math.floor(Number(msg.price));
    if (!isFinite(price) || price < 0 || price > 10000) {
      send(ws, { type: 'error', code: 'BAD_PRICE', message: 'Prezzo non valido.' });
      return;
    }
    // Deduplica: un solo scambio pendente per coppia mittente->destinatario
    for (const [sid, t] of room.trades) {
      if (t.from === player.id && t.to === target.id) room.trades.delete(sid);
    }
    room.seenTrades.set(dedupeKey, Date.now());
    if (room.seenTrades.size > 400) {
      const oldest = room.seenTrades.keys().next();
      if (!oldest.done) room.seenTrades.delete(oldest.value);
    }
    const pending = { tradeId: tradeId, from: player.id, fromName: player.name, to: target.id, item: item, price: price, at: Date.now() };
    room.trades.set(tradeId, pending);
    // l'offerta viene vista sia dal mittente (come conferma) sia dal destinatario
    const offerMsg = { type: 'trade_offer', tradeId: tradeId, from: player.id, fromName: player.name, to: target.id, item: item, price: price };
    send(target.ws, offerMsg);
    send(ws, offerMsg);
    send(ws, { type: 'trade_sent', tradeId: tradeId, to: target.id });
    return;
  }

  if (type === 'trade_accept' || type === 'trade_decline') {
    const tradeId = String(msg.tradeId || '').slice(0, 40);
    const pending = room.trades.get(tradeId);
    if (!pending || pending.to !== player.id) {
      send(ws, { type: 'error', code: 'NO_TRADE', message: 'Scambio non trovato.' });
      return;
    }
    room.trades.delete(tradeId);
    if (Date.now() - pending.at > TRADE_TTL_MS) {
      send(ws, { type: 'error', code: 'TRADE_EXPIRED', message: 'Scambio scaduto.' });
      return;
    }
    const accepted = type === 'trade_accept';
    const from = room.players.get(pending.from);
    const result = {
      type: 'trade_result', tradeId: tradeId, accepted: accepted,
      from: pending.from, to: pending.to, item: pending.item, price: pending.price
    };
    if (from) send(from.ws, result);
    send(ws, result);
    return;
  }

  send(ws, { type: 'error', code: 'UNKNOWN', message: 'Messaggio sconosciuto.' });
}

/* ---------- SERVER HTTP + WEBSOCKET ---------- */
const httpServer = http.createServer((req, res) => {
  // /health per i controlli automatici dell'hosting (Render, Railway, ...)
  if (req.url && req.url.indexOf('/health') === 0) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, up: Math.round(process.uptime()) }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Spaccio in Intervallo — server stanze Open World attivo. Stanze: ' + rooms.size);
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  ws._ctx = { roomCode: null, playerId: null };
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (data) => {
    let msg = null;
    try { msg = JSON.parse(String(data)); } catch (e) { return; }
    try { handleMessage(ws, msg); }
    catch (err) {
      console.error('Errore gestione messaggio:', err && err.message ? err.message : err);
      send(ws, { type: 'error', code: 'SERVER_ERROR', message: 'Errore interno del server.' });
    }
  });
  ws.on('close', () => { leaveCurrentRoom(ws); });
  ws.on('error', () => { try { ws.terminate(); } catch (e) { /* ignora */ } });
});

/* Snapshot periodico a ~16,7 Hz per ogni stanza attiva */
setInterval(() => {
  const t = Date.now();
  for (const room of rooms.values()) {
    // scarta scambi scaduti
    for (const [tid, tr] of room.trades) {
      if (t - tr.at > TRADE_TTL_MS) {
        room.trades.delete(tid);
        send((room.players.get(tr.from) || {}).ws, { type: 'error', code: 'TRADE_EXPIRED', message: 'Scambio scaduto.' });
      }
    }
    sendRoomSnapshot(room);
  }
}, SNAPSHOT_MS);

/* Heartbeat: chiude le connessioni morte e pulisce le stanze */
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) { leaveCurrentRoom(ws); try { ws.terminate(); } catch (e) {} return; }
    ws.isAlive = false;
    try { ws.ping(); } catch (e) { /* ignora */ }
  });
  // pulizia di sicurezza per stanze vuote
  for (const [code, room] of rooms) {
    if (room.players.size === 0) rooms.delete(code);
  }
}, HEARTBEAT_MS);

httpServer.listen(PORT, () => {
  console.log('Server stanze Open World in ascolto su http://localhost:' + PORT + ' (WebSocket ws://localhost:' + PORT + ')');
});
