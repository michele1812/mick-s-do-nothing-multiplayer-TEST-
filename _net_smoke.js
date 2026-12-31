'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { spawn } = require('child_process');
const LOG = path.join(__dirname, '_net_smoke.log');
function log(s) { fs.appendFileSync(LOG, s + '\n'); }
try { fs.unlinkSync(LOG); } catch (e) {}
let srv = null;
setTimeout(() => { log('WATCHDOG_TIMEOUT'); try { srv.kill(); } catch (e) {} process.exit(2); }, 12000);

const PORT = 3996;
const URL = 'ws://localhost:' + PORT;
srv = spawn(process.execPath, ['index.js'], { cwd: path.join(__dirname, 'server'), env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: 'ignore' });

global.window = global;
global.location = { search: '?ws=' + encodeURIComponent(URL) };
global.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'net.js'), 'utf8'), { filename: 'net.js' });
const Net = window.Net;
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function rawClient() {
  return new Promise((resolve) => {
    const ws = new WebSocket(URL);
    const msgs = [];
    ws.addEventListener('message', (ev) => msgs.push(JSON.parse(ev.data)));
    ws.addEventListener('open', () => resolve({
      ws,
      send: (o) => ws.send(JSON.stringify(o)),
      wait: (pred, ms) => new Promise((res, rej) => {
        const t0 = Date.now();
        const iv = setInterval(() => {
          const i = msgs.findIndex(pred);
          if (i >= 0) { clearInterval(iv); res(msgs.splice(i, 1)[0]); }
          else if (Date.now() - t0 > (ms || 2500)) { clearInterval(iv); rej(new Error('timeout wait')); }
        }, 20);
      })
    }));
  });
}

(async () => {
  await sleep(500);
  assert(Net.resolveUrl() === URL, 'ws URL from query string');
  assert(Net.DEFAULT_WS === 'ws://localhost:3000', 'default ws URL');
  log('url ok');

  const st = await Net.connect(URL);
  assert(st.connected === true, 'connected');
  log('connect ok on ' + Net.url);

  const created = await Net.createRoom('Anna');
  assert(/^[A-Z0-9]{4,6}$/.test(created.code), 'room code');
  assert(Net.inRoom() && Net.roomCode === created.code && Net.playerName === 'Anna', 'in room');
  log('createRoom ok: ' + created.code + ' ' + created.playerId);

  const bob = await rawClient();
  bob.send({ type: 'join_room', code: created.code.toLowerCase(), name: 'Bob' });
  const joined = await bob.wait((m) => m.type === 'room_joined');
  log('raw Bob joined: ' + joined.playerId);

  let snapCount = 0;
  Net.onSnapshot(() => { snapCount++; });
  const lefts = [];
  Net.onPlayerLeave((p) => lefts.push(p));

  bob.send({ type: 'state', x: 10, y: 0, z: -5, rotY: 1.5, zone: 'exterior', vehicle: null });
  await sleep(400);
  let players = Net.getPlayers();
  assert(players.length === 1 && players[0].name === 'Bob', 'Net sees Bob');
  assert(Math.abs(players[0].x - 10) < 0.01 && Math.abs(players[0].z + 5) < 0.01, 'Bob position, got ' + JSON.stringify(players[0]));
  assert(snapCount > 0, 'onSnapshot fired');
  log('snapshot sees Bob; snapCount=' + snapCount);

  bob.send({ type: 'state', x: 12, y: 0, z: -5, rotY: 1.6, zone: 'exterior', vehicle: { id: 'gt', model: 'gt' } });
  await sleep(30);
  const mid = Net.getPlayers()[0];
  await sleep(400);
  const fin = Net.getPlayers()[0];
  assert(mid.x > 10 && mid.x < 12, 'interpolated mid value, got ' + mid.x);
  assert(Math.abs(fin.x - 12) < 0.01, 'interpolation reached target, got ' + fin.x);
  assert(fin.vehicle && fin.vehicle.model === 'gt', 'vehicle synced');
  log('interpolation ok (' + mid.x.toFixed(2) + ' -> ' + fin.x.toFixed(2) + '), vehicle ok');

  bob.send({ type: 'state', x: 206, y: 0, z: 0, rotY: 0, zone: 'school', vehicle: null });
  await sleep(250);
  assert(Net.getPlayers()[0].zone === 'school', 'zone synced');
  log('zone ok');

  bob.send({ type: 'state', x: 4, y: 0, z: 9, rotY: 0, zone: 'exterior', vehicle: null });
  await sleep(250);
  const waitOffer = new Promise((res) => { Net.onTradeOffer(res); });
  const sent = await Net.sendTrade(joined.playerId, 'joint', 5);
  const offer = await waitOffer;
  assert(offer.item === 'joint' && offer.price === 5 && offer.fromName === 'Anna', 'offer content');
  const waitRes = new Promise((res) => { const off = Net.onTradeResult((r) => { off(); res(r); }); });
  bob.send({ type: 'trade_accept', tradeId: offer.tradeId });
  const tr = await waitRes;
  assert(tr.accepted === true && tr.tradeId === sent.tradeId, 'trade accepted');
  log('trade ok');

  await sleep(200);
  bob.ws.close();
  await sleep(300);
  assert(lefts.some((p) => p.name === 'Bob'), 'onPlayerLeave called');
  assert(Net.getPlayers().length === 0, 'list empty after Bob left');
  log('onPlayerLeave ok');

  await Net.leaveRoom();
  assert(!Net.inRoom() && Net.roomCode === null, 'leaveRoom ok');
  log('leaveRoom ok');

  assert(Net.sendState({ x: 1, y: 0, z: 1, rotY: 0, zone: 'exterior' }) === false, 'sendState ignored when not in room');
  log('NET CLIENT TESTS PASSED');
  srv.kill();
  process.exit(0);
})().catch((err) => {
  log('ERR ' + (err && err.stack || err));
  try { srv.kill(); } catch (e) {}
  process.exit(1);
});
