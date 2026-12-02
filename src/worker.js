/* KÜRSÜ — Cloudflare Worker: lobi, giriş, oda yönlendirme ve oda sunucusu (Durable Objects). */
import { DurableObject } from 'cloudflare:workers';
import RoomLib from './room.js';
import GovLib from './gov.js';
import Mod from './mod.js';
import MAP from './map.json';

const { Room } = RoomLib;
const ID_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const NAME_RE = /^[A-Za-z0-9_çğıöşüÇĞİÖŞÜ.\-]{3,20}$/;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const randHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
async function sha256(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
const lobby = env => env.LOBBY.get(env.LOBBY.idFromName('lobby'));
const roomStub = (env, id) => env.ROOM.get(env.ROOM.idFromName(id));
async function body(req) { try { const t = await req.text(); return t.length > 8000 ? {} : JSON.parse(t || '{}'); } catch { return {}; } }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;
    if (p === '/api/login' && req.method === 'POST') return lobby(env).fetch('https://lobby/login', { method: 'POST', body: JSON.stringify(await body(req)) });
    if (p === '/api/me' && req.method === 'POST') return lobby(env).fetch('https://lobby/verify', { method: 'POST', body: JSON.stringify(await body(req)) });
    if (p === '/api/rooms' && req.method === 'GET') return lobby(env).fetch('https://lobby/rooms');
    if (p === '/api/rooms' && req.method === 'POST') return lobby(env).fetch('https://lobby/create', { method: 'POST', body: JSON.stringify(await body(req)) });
    const m = p.match(/^\/api\/rooms\/([A-Z0-9]{6})\/ws$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket bekleniyor' }, 426);
      const v = await (await lobby(env).fetch('https://lobby/verify', { method: 'POST', body: JSON.stringify({ token: url.searchParams.get('token') || '', room: m[1] }) })).json();
      if (!v.uid) return json({ error: v.error || 'Giriş geçersiz' }, 401);
      const h = new Headers(req.headers); h.set('X-Uid', v.uid); h.set('X-Name', encodeURIComponent(v.name));
      return roomStub(env, m[1]).fetch(new Request('https://room/ws', { headers: h }));
    }
    if (p.startsWith('/api/')) return json({ error: 'Bulunamadı' }, 404);
    return env.ASSETS.fetch(req);
  },
};

// ---------------- Lobi ----------------
export class LobbyDO extends DurableObject {
  async fetch(req) {
    const p = new URL(req.url).pathname;
    const s = this.ctx.storage;
    const b = req.method === 'POST' ? await body(req) : {};
    if (p === '/login') {
      if (b.token) { const u = await s.get('t:' + await sha256(String(b.token))); if (u) return json({ uid: u.uid, name: u.name, token: b.token }); }
      const name = String(b.name || '').trim();
      if (!NAME_RE.test(name)) return json({ error: 'Kullanıcı adı 3-20 karakter olmalı (harf, rakam, _ . -).' }, 400);
      if (Mod.hasBad(name)) return json({ error: 'Bu kullanıcı adı uygun değil.' }, 400);
      const key = 'n:' + name.toLocaleLowerCase('tr-TR');
      if (await s.get(key)) return json({ error: 'Bu kullanıcı adı alınmış.' }, 409);
      const uid = crypto.randomUUID(), token = randHex(24), hash = await sha256(token);
      await s.put({ [key]: { uid, name, hash }, ['t:' + hash]: { uid, name } });
      return json({ uid, name, token });
    }
    if (p === '/verify') {
      const u = b.token ? await s.get('t:' + await sha256(String(b.token))) : null;
      if (!u) return json({ error: 'Oturum geçersiz, tekrar giriş yap.' }, 401);
      if (b.room && !(await s.get('r:' + b.room))) return json({ error: 'Oda bulunamadı.' }, 404);
      return json(u);
    }
    if (p === '/rooms') {
      const list = [...(await s.list({ prefix: 'r:' })).values()];
      const now = Date.now();
      const stale = list.filter(r => r.online === 0 && now - r.updated > 3 * 864e5);
      if (stale.length) await s.delete(stale.map(r => 'r:' + r.id));
      return json(list.filter(r => !stale.includes(r)).sort((a, c) => c.online - a.online || c.updated - a.updated).slice(0, 100));
    }
    if (p === '/create') {
      const u = b.token ? await s.get('t:' + await sha256(String(b.token))) : null;
      if (!u) return json({ error: 'Önce giriş yap.' }, 401);
      const rl = (await s.get('c:' + u.uid)) || []; const now = Date.now();
      const recent = rl.filter(t => now - t < 3600e3);
      if (recent.length >= 5) return json({ error: 'Saatte en fazla 5 oda kurabilirsin.' }, 429);
      let id; do { id = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ID_ABC[x % ID_ABC.length]).join(''); } while (await s.get('r:' + id));
      const res = await roomStub(this.env, id).fetch('https://room/init', { method: 'POST', body: JSON.stringify({ id, name: b.name, owner: u.uid, opts: b.opts || {} }) });
      const summary = await res.json();
      await s.put({ ['r:' + id]: summary, ['c:' + u.uid]: [...recent, now] });
      return json(summary);
    }
    if (p === '/report') { if (b && b.id && await s.get('r:' + b.id)) await s.put('r:' + b.id, b); return json({ ok: true }); }
    return json({ error: 'yok' }, 404);
  }
}

// ---------------- Oda ----------------
export class RoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.room = null; this.lastReport = ''; this.aiBusy = false;
    ctx.blockConcurrencyWhile(async () => { const d = await ctx.storage.get('room'); if (d) this.room = Room.load(d); });
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/init') {
      const b = await body(req);
      if (!this.room) {
        this.room = Room.create({ id: b.id, name: b.name, owner: b.owner, opts: b.opts, map: MAP, seed: crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff, now: Date.now() });
        await this.save();
      }
      return json(this.room.summary());
    }
    if (url.pathname === '/ws') {
      if (!this.room) return json({ error: 'Oda yok' }, 404);
      const uid = req.headers.get('X-Uid'), name = decodeURIComponent(req.headers.get('X-Name') || '');
      const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, [uid]);
      server.serializeAttachment({ uid, name });
      this.deliver(this.room.connect(uid, name, Date.now()));
      await this.save();
      return new Response(null, { status: 101, webSocket: client });
    }
    return json({ error: 'yok' }, 404);
  }
  async webSocketMessage(ws, data) {
    if (!this.room || typeof data !== 'string' || data.length > 6000) return;
    let msg; try { msg = JSON.parse(data); } catch { return; }
    const { uid } = ws.deserializeAttachment() || {};
    if (!uid) return;
    if (msg.t === 'ping') { ws.send(JSON.stringify({ t: 'pong', now: Date.now() })); return; }
    this.deliver(this.room.handle(uid, msg, Date.now()));
    await this.save();
    if (this.room.aiQueue.length) this.ctx.waitUntil(this.processAI());
  }
  // Workers AI ile ülke müzakeresi; erişilemezse kural tabanlı yedek devreye girer
  async processAI() {
    if (this.aiBusy) return; this.aiBusy = true;
    try {
      for (const it of this.room.takeAI()) {
        let raw = null;
        if (this.env.AI && it.prompt) {
          try {
            const r = await this.env.AI.run(AI_MODEL, { messages: it.prompt.messages, max_tokens: 320, temperature: 0.6 });
            raw = r && (r.response !== undefined ? r.response : r);
          } catch (e) { raw = null; }
        }
        if (!raw || !GovLib.parseNegotiation(raw)) raw = this.room.g ? GovLib.fallbackNegotiation(this.room.st, it.cid, it.text) : null;
        this.deliver(this.room.applyAI(it, raw, Date.now()));
        await this.save();
      }
    } finally { this.aiBusy = false; }
  }
  async webSocketClose(ws) { await this.dropSocket(ws); }
  async webSocketError(ws) { await this.dropSocket(ws); }
  async dropSocket(ws) {
    if (!this.room) return;
    const { uid } = ws.deserializeAttachment() || {};
    const others = this.ctx.getWebSockets(uid).filter(s => s !== ws && s.readyState === 1);
    if (uid && !others.length) { this.deliver(this.room.disconnect(uid, Date.now())); await this.save(); }
  }
  async alarm() {
    if (!this.room) return;
    this.deliver(this.room.tick(Date.now()));
    await this.save();
    if (this.room.aiQueue.length) await this.processAI();
  }
  deliver(out) {
    const cache = new Map();
    const enc = m => { if (!cache.has(m)) cache.set(m, JSON.stringify(m)); return cache.get(m); };
    for (const o of out) {
      const socks = o.to === '*' ? this.ctx.getWebSockets() : this.ctx.getWebSockets(o.to);
      for (const s of socks) { try { s.send(enc(o.msg)); if (o.msg.t === 'kicked') s.close(4003, 'kicked'); } catch {} }
    }
  }
  async save() {
    await this.ctx.storage.put('room', this.room.toJSON());
    const w = this.room.nextWake();
    if (w) await this.ctx.storage.setAlarm(w); else await this.ctx.storage.deleteAlarm();
    const sum = this.room.summary(); const key = JSON.stringify({ ...sum, updated: 0 });
    if (key !== this.lastReport) {
      this.lastReport = key;
      this.ctx.waitUntil(lobby(this.env).fetch('https://lobby/report', { method: 'POST', body: JSON.stringify(sum) }).catch(() => {}));
    }
  }
}
