/* KÜRSÜ — oda mantığı. Saf JS: Durable Object içinde ve tarayıcıda (antrenman modu) aynen çalışır.
   handle()/tick() çağrıları giden mesaj listesi döndürür: [{ to: uid | '*', msg }]. */
(function (root) {
'use strict';
const isNode = typeof module !== 'undefined' && module.exports;
const E = isNode ? require('./engine.js') : root.Engine;
const Gv = isNode ? require('./gov.js') : root.Gov;

const DEFAULTS = { maxPlayers: 30, bots: 5, turnSec: 90, govSec: 120, weeks: 8, termQ: 20, nightSec: 28, coalSec: 90, voteSec: 35, termEndSec: 20 };
const LIMITS = { maxPlayers: [2, 30], bots: [0, 5], turnSec: [0, 600], govSec: [0, 900], weeks: [4, 12], termQ: [4, 20] };
const clampN = (v, [a, b], d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const txt = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

function cleanOpts(o) {
  const out = { ...DEFAULTS };
  for (const k in LIMITS) if (o && o[k] != null) out[k] = clampN(o[k], LIMITS[k], DEFAULTS[k]);
  return out;
}

class Room {
  constructor(data) { Object.assign(this, data); this._out = []; this._dirty = false; }
  static create({ id, name, owner, opts, map, seed, now }) {
    const o = cleanOpts(opts);
    const st = E.createGame(map, { bots: o.bots, weeks: o.weeks }, seed);
    const r = new Room({ id, name: txt(name, 40) || 'KÜRSÜ odası', owner, opts: o, st, phase: 'campaign', deadline: 0, paused: 0,
      pending: [], coal: null, chat: [], ready: {}, online: {}, voteSeq: 1, chatSeq: 1, created: now, lastChat: {}, termSummary: null });
    r.setDeadline(o.turnSec, now);
    return r;
  }
  static load(data) { return new Room(data); }
  toJSON() { const { _out, _dirty, ...rest } = this; return rest; }

  // ---------- yardımcılar ----------
  send(to, msg) { this._out.push({ to, msg }); }
  dirty() { this._dirty = true; }
  flush() {
    if (this._dirty) { this._out.push({ to: '*', msg: { t: 'state', s: this.publicState() } }); this._dirty = false; }
    const o = this._out; this._out = []; return o;
  }
  err(uid, m) { this.send(uid, { t: 'err', msg: m }); }
  toast(uid, m) { this.send(uid, { t: 'toast', msg: m }); }
  setDeadline(sec, now) { this.deadline = sec ? now + sec * 1000 : 0; }
  get g() { return this.st.gov; }
  party(uid) { return E.partyOf(this.st, uid); }
  isLeader(uid) { const p = this.party(uid); return !!p && p.leader === uid; }
  seatsOf(pid) { return this.st.result ? this.st.result.seats[pid] || 0 : 0; }
  presLeader(uid) { const g = this.g; return !!g && this.st.parties[g.president].leader === uid; }
  isMinister(uid, key) { const g = this.g; return !!g && !!g.ministers[key] && g.ministers[key].uid === uid; }
  onlineCount() { return Object.keys(this.online).filter(k => this.online[k]).length; }
  humanVoters() { return this.st.parties.filter(p => p.human && p.leader && this.seatsOf(p.id) > 0).map(p => p.id); }

  publicState() {
    const { provs, rng, ...st } = this.st;
    return {
      id: this.id, name: this.name, owner: this.owner, opts: this.opts, phase: this.phase, deadline: this.deadline, paused: this.paused,
      pending: this.pending.map(p => ({ id: p.id, kind: p.kind, title: p.title, proposer: p.proposer, choices: p.choices, deadline: p.deadline, voters: this.humanVoters() })),
      coal: this.coal, ready: this.ready, online: this.online, termSummary: this.termSummary, st,
    };
  }
  summary() {
    return { id: this.id, name: this.name, players: Object.keys(this.st.users).length, online: this.onlineCount(), max: this.opts.maxPlayers,
      phase: this.phase, week: this.st.week, maxWeeks: this.st.maxWeeks, q: this.g ? this.g.q : 0, term: this.st.term,
      parties: this.st.parties.length, updated: Date.now() };
  }

  // ---------- bağlantı ----------
  connect(uid, name, now) {
    const users = this.st.users;
    if (!users[uid] && Object.keys(users).length >= this.opts.maxPlayers) { this.send(uid, { t: 'full' }); return this.flush(); }
    E.addUser(this.st, uid, txt(name, 24));
    this.online[uid] = true;
    if (this.paused) { this.deadline = now + this.paused; this.paused = 0; }
    const p = this.party(uid);
    const chat = this.chat.filter(m => m.ch === 'all' || (p && m.ch === 'p' + p.id)).slice(-50);
    this.send(uid, { t: 'welcome', you: uid, seed: this.st.seed, chat, now });
    this.dirty();
    return this.flush();
  }
  disconnect(uid, now) {
    if (this.online[uid]) { delete this.online[uid]; delete this.ready[uid]; }
    if (!this.onlineCount() && this.deadline) { this.paused = Math.max(5000, this.deadline - now); this.deadline = 0; }
    this.dirty(); return this.flush();
  }

  // ---------- zaman ----------
  nextWake() {
    const t = [this.deadline, this.coal && this.coal.deadline, ...this.pending.map(p => p.deadline)].filter(x => x > 0);
    return t.length ? Math.min(...t) : 0;
  }
  tick(now) {
    for (const p of this.pending.slice()) if (p.deadline && now >= p.deadline) this.resolveVote(p, now);
    if (this.phase === 'coalition' && this.coal && now >= this.coal.deadline) this.coalTimeout(now);
    if (this.deadline && now >= this.deadline) this.advance(now);
    return this.flush();
  }
  checkReady(now) {
    if (this.phase !== 'campaign' && this.phase !== 'govern' && this.phase !== 'night' && this.phase !== 'termend') return;
    const active = Object.keys(this.online).filter(uid => this.online[uid] && this.st.users[uid] && this.st.users[uid].party != null);
    if (active.length && active.every(uid => this.ready[uid])) this.advance(now);
  }
  advance(now) {
    const st = this.st;
    this.ready = {};
    if (this.phase === 'campaign') {
      E.endTurn(st);
      if (st.phase === 'election') {
        E.runElection(st);
        this.phase = 'night'; this.setDeadline(this.opts.nightSec, now);
      } else this.setDeadline(this.opts.turnSec, now);
    } else if (this.phase === 'night') {
      this.startCoalition(now);
    } else if (this.phase === 'govern') {
      for (const p of this.pending.slice()) this.resolveVote(p, now);
      if (this.phase !== 'govern') return this.dirty();
      const res = Gv.endQuarter(st);
      if (this.g.lastReport) this.send('*', { t: 'report', r: this.g.lastReport });
      if (res.ended) this.enterTermEnd(now);
      else this.setDeadline(this.opts.govSec, now);
    } else if (this.phase === 'termend') {
      Gv.closeTerm(st);
      this.termSummary = null; this.pending = [];
      this.phase = 'campaign'; this.setDeadline(this.opts.turnSec, now);
    }
    this.dirty();
  }

  // ---------- koalisyon ----------
  startCoalition(now) {
    const st = this.st, r = st.result, P = r.president;
    if (r.seats[P] >= 301) return this.startGov([P], now);
    const f = Gv.formGovernment(st);
    if (!f.options.length) return this.startGov([P], now);
    this.phase = 'coalition'; this.deadline = 0;
    this.coal = { president: P, options: f.options, offer: null, answers: {}, rejected: [], deadline: now + this.opts.coalSec * 1000 };
    if (!st.parties[P].human) this.botCoalPick(now);
    this.dirty();
  }
  coalOptions() { return Gv.formGovernment(this.st, this.coal.rejected).options; }
  botCoalPick(now) {
    const opts = this.coalOptions();
    if (!opts.length) return this.startGov([this.coal.president], now);
    this.coal.options = opts; this.setOffer(opts[0].set, now);
  }
  setOffer(set, now) {
    const c = this.coal; c.offer = set; c.answers = {};
    for (const j of set) if (j !== c.president) c.answers[j] = this.st.parties[j].human ? null : true;
    const pp = this.st.parties[c.president];
    E.addNews(this.st, `${pp.short} koalisyon teklif etti`, `Masadaki formül: ${set.map(j => this.st.parties[j].short).join(' + ')}.`, 'info');
    this.checkCoal(now);
  }
  checkCoal(now) {
    const c = this.coal; if (!c || !c.offer) return;
    if (Object.values(c.answers).every(v => v === true)) this.startGov(c.offer, now);
  }
  coalAnswer(uid, accept, now) {
    const c = this.coal; const p = this.party(uid);
    if (!c || !c.offer || !p || p.leader !== uid || !(p.id in c.answers) || c.answers[p.id] !== null) return this.err(uid, 'Cevap bekleyen bir teklif yok.');
    if (accept) { c.answers[p.id] = true; E.addNews(this.st, `${p.short} koalisyon teklifini kabul etti`, '', 'boost'); this.checkCoal(now); }
    else {
      c.rejected.push(p.id); c.offer = null; c.answers = {};
      E.addNews(this.st, `${p.short} koalisyon teklifini reddetti`, 'Pazarlıklar yeniden başlıyor.', 'scandal');
      if (!this.st.parties[c.president].human) this.botCoalPick(now);
      else c.options = this.coalOptions();
    }
    this.dirty();
  }
  coalPick(uid, idx, now) {
    const c = this.coal; if (!c || this.st.parties[c.president].leader !== uid) return this.err(uid, 'Koalisyonu sadece cumhurbaşkanı kurar.');
    if (idx === -1) return this.startGov([c.president], now);
    const o = c.options[idx]; if (!o) return this.err(uid, 'Seçenek yok.');
    this.setOffer(o.set, now); this.dirty();
  }
  coalTimeout(now) {
    const c = this.coal; let set = [c.president];
    if (c.offer && Object.values(c.answers).every(v => v !== false)) {
      const ok = c.offer.filter(j => j === c.president || c.answers[j] === true);
      if (ok.reduce((a, j) => a + this.seatsOf(j), 0) >= 301) set = ok;
    }
    if (set.length === 1) { const bot = this.coalOptions().find(o => o.set.every(j => j === c.president || !this.st.parties[j].human)); if (bot) set = bot.set; }
    this.startGov(set, now);
  }
  startGov(parties, now) {
    Gv.start(this.st, parties);
    this.g.maxQ = this.opts.termQ;
    this.coal = null; this.phase = 'govern'; this.setDeadline(this.opts.govSec, now);
    this.dirty();
  }
  enterTermEnd(now) {
    const g = this.g, P = this.st.parties;
    this.termSummary = { early: g.early, approval: g.approval, infl: g.econ.infl, unemp: g.econ.unemp, kept: g.projects.filter(p => p.status === 'tamam').length,
      total: g.projects.length, president: g.president, leader: P[g.president].leaderName || P[g.president].short, q: g.q };
    this.pending = [];
    this.phase = 'termend'; this.setDeadline(this.opts.termEndSec, now);
    this.dirty();
  }

  // ---------- oylamalar ----------
  lawPending() { return this.pending.filter(p => p.kind === 'promise' || p.kind === 'reform').length; }
  openVote(kind, arg, title, proposer, now) {
    if (this.pending.some(p => p.kind === kind && JSON.stringify(p.arg) === JSON.stringify(arg))) return null;
    const v = { id: this.voteSeq++, kind, arg, title, proposer, choices: { [proposer]: kind === 'gensoru' || kind === 'erken' ? 'evet' : 'evet' }, deadline: now + this.opts.voteSec * 1000 };
    this.pending.push(v);
    E.addNews(this.st, `Meclis gündeminde: ${title}`, `${this.st.parties[proposer].short} teklif etti. Oylama ${this.opts.voteSec} saniye sürecek.`, 'info');
    this.maybeResolve(v, now);
    this.dirty();
    return v;
  }
  castVote(uid, id, choice, now) {
    const v = this.pending.find(p => p.id === id); const p = this.party(uid);
    if (!v) return this.err(uid, 'Oylama bitti.');
    if (!p || p.leader !== uid || !this.seatsOf(p.id)) return this.err(uid, 'Grup adına sadece meclisteki partilerin genel başkanı oy verir.');
    if (!['evet', 'hayir', 'cekimser'].includes(choice)) return;
    v.choices[p.id] = choice; this.maybeResolve(v, now); this.dirty();
  }
  maybeResolve(v, now) { if (this.humanVoters().every(j => v.choices[j])) this.resolveVote(v, now); }
  resolveVote(v, now) {
    this.pending = this.pending.filter(p => p !== v);
    const st = this.st, g = this.g; if (!g) return;
    let res = null;
    switch (v.kind) {
      case 'promise': res = Gv.proposePromiseLaw(st, v.arg, v.choices); break;
      case 'reform': res = Gv.proposeReform(st, v.arg, v.choices); break;
      case 'budget': res = Gv.proposeBudget(st, v.choices); break;
      case 'deal': res = Gv.dealRatify(st, v.arg.c, v.arg.k, v.choices).vote; break;
      case 'gensoru': res = Gv.oppositionMove(st, 'gensoru', v.proposer, v.choices); break;
      case 'erken': res = Gv.oppositionMove(st, 'erken', v.proposer, v.choices); break;
    }
    if (res && !res.error) this.send('*', { t: 'vote', v: res });
    if (g.ended && this.phase === 'govern') this.enterTermEnd(now);
    this.dirty();
  }

  // ---------- mesajlar ----------
  handle(uid, msg, now) {
    if (!msg || typeof msg.t !== 'string' || !this.st.users[uid]) return this.flush();
    try { this.route(uid, msg, now); } catch (e) { this.err(uid, 'Sunucu hatası: ' + (e && e.message)); }
    return this.flush();
  }
  route(uid, m, now) {
    const st = this.st, g = this.g;
    const done = r => { if (r && r.ok === false) this.err(uid, r.msg); else { if (r && r.msg) this.toast(uid, r.msg); this.dirty(); } };
    switch (m.t) {
      case 'ping': this.send(uid, { t: 'pong', now }); return;
      case 'join':
        if (m.mode === 'found') return done(E.foundParty(st, uid, { name: m.name, short: m.short, color: m.color, econ: m.econ, soc: m.soc }));
        if (m.mode === 'party') return done(E.joinParty(st, uid, +m.pid));
        if (m.mode === 'indep') return done(E.foundIndependent(st, uid, { prov: m.prov, econ: m.econ, soc: m.soc }));
        return;
      case 'leave': return done(E.leaveParty(st, uid));
      case 'ready':
        this.ready[uid] = !!m.v; this.dirty(); this.checkReady(now); return;
      case 'chat': {
        const text = txt(m.text, 280); if (!text) return;
        if (this.lastChat[uid] && now - this.lastChat[uid] < 800) return this.err(uid, 'Biraz yavaş kanka.');
        this.lastChat[uid] = now;
        const p = this.party(uid); const ch = m.ch === 'party' && p ? 'p' + p.id : 'all';
        const msg = { id: this.chatSeq++, uid, name: st.users[uid].name, party: p ? p.id : null, ch, text, at: now };
        this.chat.push(msg); if (this.chat.length > 150) this.chat.shift();
        if (ch === 'all') this.send('*', { t: 'chat', m: msg });
        else for (const u of [p.leader, ...p.members]) if (u) this.send(u, { t: 'chat', m: msg });
        return;
      }
      case 'act': {
        if (this.phase !== 'campaign') return this.err(uid, 'Kampanya dönemi değil.');
        const a = m.a || {};
        return done(E.act(st, uid, { type: txt(a.type, 10), prov: a.prov == null ? null : +a.prov, region: txt(a.region, 4), promise: txt(a.promise, 4) }));
      }
      case 'coalPick': return this.coalPick(uid, +m.idx, now);
      case 'coalAnswer': return this.coalAnswer(uid, !!m.accept, now);
    }
    // --- yönetim ---
    if (this.phase !== 'govern' || !g) return this.err(uid, 'Bu işlem şu an yapılamaz.');
    const myParty = this.party(uid);
    switch (m.t) {
      case 'budget': {
        if (!this.presLeader(uid) && !this.isMinister(uid, 'hazine')) return this.err(uid, 'Bütçeyi cumhurbaşkanı ya da Hazine bakanı yönetir.');
        const patch = {};
        if (m.patch && m.patch.rate != null) patch.rate = +m.patch.rate;
        if (m.patch && m.patch.tax) { patch.tax = {}; for (const t of Gv.TAXES) if (m.patch.tax[t.k] != null) patch.tax[t.k] = +m.patch.tax[t.k]; }
        if (m.patch && m.patch.spend) { patch.spend = {}; for (const s of Gv.SPEND) if (m.patch.spend[s.k] != null) patch.spend[s.k] = +m.patch.spend[s.k]; }
        Gv.setBudget(st, patch); this.dirty(); return;
      }
      case 'propose': {
        const kind = m.kind;
        if (kind === 'gensoru' || kind === 'erken') {
          if (!myParty || myParty.leader !== uid || !this.seatsOf(myParty.id) || g.parties.includes(myParty.id)) return this.err(uid, 'Önergeyi muhalefet partilerinin genel başkanı verir.');
          if (kind === 'gensoru' && !g.ministers.hazine) return this.err(uid, 'Gensoru verilecek bakan yok.');
          return void this.openVote(kind, null, kind === 'gensoru' ? `Hazine ve Maliye Bakanı ${g.ministers.hazine.name} hakkında gensoru` : 'Seçimlerin yenilenmesi önergesi', myParty.id, now);
        }
        if (!this.presLeader(uid)) return this.err(uid, 'Kanun teklifini cumhurbaşkanı verir.');
        if (kind === 'promise' || kind === 'reform') {
          if (g.lawsThisQ + this.lawPending() >= 2) return this.err(uid, 'Bu çeyrekte en fazla 2 kanun teklifi verilebilir.');
          if (kind === 'promise') { const p = g.projects[+m.arg]; if (!p || p.status !== 'bekliyor' || !p.needsLaw) return this.err(uid, 'Bu vaat için kanun gerekmiyor.'); return void this.openVote('promise', +m.arg, E.PROMISE_BY_ID[p.id].t, g.president, now); }
          const rf = Gv.REFORMS.find(x => x.id === m.arg); if (!rf || g.reformsDone.includes(rf.id)) return this.err(uid, 'Reform bulunamadı.');
          return void this.openVote('reform', rf.id, rf.t, g.president, now);
        }
        if (kind === 'budget') { if (g.budgetPassed) return this.err(uid, 'Bu yılın bütçesi zaten kabul edildi.'); return void this.openVote('budget', null, `${Gv.quarterLabel(g.q).slice(0, 4)} yılı bütçe kanunu`, g.president, now); }
        return;
      }
      case 'vote': return this.castVote(uid, +m.id, m.choice, now);
      case 'start': if (!this.presLeader(uid)) return this.err(uid, 'Yetkin yok.'); return done(Gv.startLocal(st, +m.idx) ? { ok: true, msg: 'Proje başladı.' } : { ok: false, msg: 'Başlatılamadı.' });
      case 'cancel': if (!this.presLeader(uid)) return this.err(uid, 'Yetkin yok.'); return done(Gv.cancelProject(st, +m.idx) ? { ok: true, msg: 'Vaat iptal edildi.' } : { ok: false, msg: 'İptal edilemedi.' });
      case 'appoint': case 'replace': {
        if (!this.presLeader(uid)) return this.err(uid, 'Bakanları cumhurbaşkanı atar.');
        const key = m.key === 'disisleri' ? 'disisleri' : 'hazine';
        for (const c of Gv.playerCands(st, g.president)) if (!g.cands[key].some(x => x.uid === c.uid) && !(g.ministers[key] && g.ministers[key].uid === c.uid)) g.cands[key].push(c);
        if (m.t === 'appoint' || !g.ministers[key]) return done(Gv.appointMinister(st, key, +m.idx));
        const r = Gv.replaceMinister(st, key, +m.idx);
        this.send('*', { t: 'partyVote', r: { ...r, key } }); this.dirty(); return;
      }
      case 'dip': {
        if (!this.presLeader(uid) && !this.isMinister(uid, 'disisleri')) return this.err(uid, 'Dış politikayı cumhurbaşkanı ya da Dışişleri bakanı yürütür.');
        const c = txt(m.c, 4), a = txt(m.a, 10);
        if (a === 'ziyaret' || a === 'sert') return done(Gv.diplomacy(st, c, a));
        const r = Gv.diplomacy(st, c, a, null, { offerOnly: true });
        if (!r.ok) return done(r);
        this.toast(uid, r.msg);
        const C = Gv.COUNTRIES.find(x => x.id === c);
        return void this.openVote('deal', { c, k: a }, `${C.n} ile ${Gv.DEALS[a].t.toLowerCase()}`, g.president, now);
      }
      case 'opp': {
        if (!myParty || myParty.leader !== uid) return this.err(uid, 'Bunu partinin genel başkanı yapar.');
        if (m.kind === 'elestiri') { if (g.parties.includes(myParty.id)) return this.err(uid, 'İktidar ortağı hükümeti eleştiremez.'); if (myParty.lastCrit === g.q) return this.err(uid, 'Bu çeyrek zaten eleştiri kampanyası yaptın.'); myParty.lastCrit = g.q; Gv.oppositionMove(st, 'elestiri', myParty.id); this.dirty(); return; }
        if (m.kind === 'koalisyon-cik') { if (!g.parties.includes(myParty.id) || myParty.id === g.president) return this.err(uid, 'Koalisyon ortağı değilsin.'); Gv.oppositionMove(st, 'koalisyon-cik', myParty.id); this.dirty(); return; }
        return;
      }
      case 'earlyCB': if (!this.presLeader(uid)) return this.err(uid, 'Yetkin yok.'); Gv.earlyElectionByPresident(st); this.enterTermEnd(now); return;
    }
  }
}

const API = { Room, DEFAULTS, cleanOpts };
if (isNode) module.exports = API; else root.RoomLib = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
