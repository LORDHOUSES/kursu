/* KÜRSÜ — oda mantığı. Saf JS: Durable Object içinde ve tarayıcıda (antrenman modu) aynen çalışır.
   handle()/tick() çağrıları giden mesaj listesi döndürür: [{ to: uid | '*', msg }]. */
(function (root) {
'use strict';
const isNode = typeof module !== 'undefined' && module.exports;
const E = isNode ? require('./engine.js') : root.Engine;
const Gv = isNode ? require('./gov.js') : root.Gov;
const Mod = isNode ? require('./mod.js') : root.Mod;

const DEFAULTS = { maxPlayers: 30, bots: 5, turnSec: 90, govSec: 120, weeks: 8, termQ: 20, nightSec: 28, coalSec: 90, voteSec: 35, termEndSec: 20, debateSec: 45, debateVoteSec: 25, kurultaySec: 60 };
const INACTIVE_MS = 5 * 60 * 1000, OWNER_MS = 15 * 60 * 1000;
const LIMITS = { maxPlayers: [2, 30], bots: [0, 5], turnSec: [0, 600], govSec: [0, 900], weeks: [4, 12], termQ: [4, 20] };
const clampN = (v, [a, b], d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const txt = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

const DEBATE_TOPICS = {
  ekonomi: { q: 'Enflasyon ve hayat pahalılığıyla nasıl mücadele edeceksiniz?', s: [['Faizi yükseltip bütçe disiplini sağlayacağız.', 0.6], ['Maaşları enflasyona ezdirmeyeceğiz, asgari ücrete zam yapacağız.', -0.6], ['Üretimi ve ihracatı artırarak fiyatları düşüreceğiz.', 0]] },
  istihdam: { q: 'Genç işsizliği nasıl çözeceksiniz?', s: [['Vergi teşvikiyle özel sektörün istihdamını artıracağız.', 0.5], ['Kamuda büyük bir istihdam seferberliği başlatacağız.', -0.5], ['Meslek eğitimi ve girişimcilik fonu kuracağız.', 0]] },
  konut: { q: 'Kira ve konut krizini nasıl çözeceksiniz?', s: [['Devlet eliyle yüz binlerce sosyal konut yapacağız.', -0.5], ['İmar ve kredi kolaylığıyla piyasayı canlandıracağız.', 0.5], ['Kira artışlarına geçici tavan getireceğiz.', -0.2]] },
  egitim: { q: 'Eğitimde fırsat eşitliğini nasıl sağlayacaksınız?', s: [['Ücretsiz yemek, yurt ve burs herkese.', -0.5], ['Okullara özerklik ve rekabet getireceğiz.', 0.5], ['Öğretmen maaşlarını ve sayısını artıracağız.', -0.1]] },
  saglik: { q: 'Hastanelerdeki randevu krizine çözümünüz ne?', s: [['Katkı paylarını kaldırıp kamu hastanelerini büyüteceğiz.', -0.5], ['Özel sağlıkla iş birliğini artıracağız.', 0.5], ['Aile hekimliğini güçlendirip yükü dağıtacağız.', 0]] },
  deprem: { q: 'Büyük depreme nasıl hazırlanacaksınız?', s: [['Devlet garantili kentsel dönüşüm seferberliği.', -0.3], ['Müteahhide teşvik, vatandaşa kredi desteği.', 0.4], ['Önce okul ve hastaneleri güçlendireceğiz.', 0]] },
  dis: { q: 'Dış politikada önceliğiniz ne olacak?', s: [['Batı ile ilişkileri onarıp yatırım çekeceğiz.', 0.3], ['Bağımsız ve çok yönlü bir dış politika izleyeceğiz.', 0], ['Önce komşularla ticaret ve barış.', -0.2]] },
  guvenlik: { q: 'Sokakta güvenliği nasıl artıracaksınız?', s: [['Polis sayısını artırıp cezaları ağırlaştıracağız.', 0.4], ['Sosyal politikalarla suçun kökenine ineceğiz.', -0.4], ['Teknoloji ve akıllı şehir sistemleri kuracağız.', 0.1]] },
};
const BOT_POSTS = {
  campaign: ['{p}: "{i} meselesini biz çözeceğiz. Sandıkta görüşürüz!"', '{p}: "Bu kampanyada kimseyi ötekileştirmeden 81 ilin tamamına gidiyoruz."', '{p}: "Rakiplerimiz vaat dağıtıyor, biz hesabını yapıyoruz."', '{p}: "Gençlere sesleniyoruz: Gelecek sizin, oyunuz da öyle."'],
  gov: ['{p}: "Verdiğimiz sözleri bir bir yerine getiriyoruz."', '{p}: "Ekonomide zor günler geride kalacak, sabır istiyoruz."'],
  opp: ['{p}: "Enflasyon %{inf}! Bu hükümet halkı ezdi."', '{p}: "Seçimde verilen sözler nerede?"', '{p}: "Erken seçim şart, millet bu yönetimden bıktı."'],
};

function cleanOpts(o) {
  const out = { ...DEFAULTS };
  for (const k in LIMITS) if (o && o[k] != null) out[k] = clampN(o[k], LIMITS[k], DEFAULTS[k]);
  return out;
}

class Room {
  constructor(data) {
    Object.assign(this, data); this._out = []; this._dirty = false;
    for (const [k, v] of Object.entries({ banned: {}, muted: {}, lastSeen: {}, feed: [], feedSeq: 1, feedFx: {}, lastPost: {}, kurultay: {}, debate: null, debateDone: {}, aiQueue: [] })) if (this[k] == null) this[k] = v;
    for (const [k, v] of Object.entries(DEFAULTS)) if (this.opts && this.opts[k] == null) this.opts[k] = v;
  }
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
  presLeader(uid) { const g = this.g; if (!g) return false; return g.presUid ? g.presUid === uid : this.st.parties[g.president].leader === uid; }
  isMinister(uid, key) { const g = this.g; return !!g && !!g.ministers[key] && g.ministers[key].uid === uid; }
  onlineCount() { return Object.keys(this.online).filter(k => this.online[k]).length; }
  humanVoters() { const g = this.g; return g && g.mp ? Object.keys(g.mp).filter(u => this.st.users[u] && g.mp[u].w > 0) : []; }
  mpOf(uid) { const g = this.g; return g && g.mp ? g.mp[uid] : null; }

  publicState() {
    const { provs, rng, ...st } = this.st;
    return {
      id: this.id, name: this.name, owner: this.owner, opts: this.opts, phase: this.phase, deadline: this.deadline, paused: this.paused,
      pending: this.pending.map(p => ({ id: p.id, kind: p.kind, title: p.title, proposer: p.proposer, choices: p.choices, deadline: p.deadline, voters: this.humanVoters() })),
      coal: this.coal, ready: this.ready, online: this.online, termSummary: this.termSummary, st,
      muted: this.muted, feed: this.feed.slice(-60), kurultay: this.kurultay, debate: this.debate, aiWait: this.aiQueue.map(q => q.cid),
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
    if (this.banned[uid]) { this.send(uid, { t: 'kicked' }); return this.flush(); }
    if (!users[uid] && Object.keys(users).length >= this.opts.maxPlayers) { this.send(uid, { t: 'full' }); return this.flush(); }
    this.lastSeen[uid] = now;
    E.addUser(this.st, uid, txt(name, 24));
    this.online[uid] = true;
    if (this.paused) { this.deadline = now + this.paused; this.paused = 0; }
    const p = this.party(uid);
    const chat = this.chat.filter(m => !m.hidden && (m.ch === 'all' || (p && m.ch === 'p' + p.id))).slice(-50);
    this.send(uid, { t: 'welcome', you: uid, seed: this.st.seed, chat, now });
    this.dirty();
    return this.flush();
  }
  disconnect(uid, now) {
    if (this.online[uid]) { delete this.online[uid]; delete this.ready[uid]; }
    this.lastSeen[uid] = now;
    if (!this.onlineCount() && this.deadline) { this.paused = Math.max(5000, this.deadline - now); this.deadline = 0; }
    this.dirty(); return this.flush();
  }

  // ---------- zaman ----------
  nextWake() {
    const t = [this.deadline, this.coal && this.coal.deadline, this.debate && this.debate.deadline, ...this.pending.map(p => p.deadline), ...Object.values(this.kurultay).map(k => k.deadline)].filter(x => x > 0);
    return t.length ? Math.min(...t) : 0;
  }
  tick(now) {
    for (const p of this.pending.slice()) if (p.deadline && now >= p.deadline) this.resolveVote(p, now);
    if (this.phase === 'coalition' && this.coal && now >= this.coal.deadline) this.coalTimeout(now);
    if (this.phase === 'debate' && this.debate && this.debate.deadline && now >= this.debate.deadline) this.debateStep(now, true);
    for (const pid of Object.keys(this.kurultay)) if (now >= this.kurultay[pid].deadline) this.resolveKurultay(+pid, now);
    this.housekeeping(now);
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
    this.feedFx = {};
    this.handoverInactive(now);
    if (this.phase === 'campaign') {
      E.endTurn(st);
      this.botPost('campaign');
      if (st.phase === 'campaign' && !this.debateDone[st.term] && st.maxWeeks >= 4 && st.week === st.maxWeeks - 1) { this.startDebate(now); return this.dirty(); }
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
      if (this.g.lastLocal) this.send('*', { t: 'local', r: this.g.lastLocal });
      if (this.g.lastRefRes) this.send('*', { t: 'referendum', r: this.g.lastRefRes });
      this.botPost(Math.random() < 0.5 ? 'gov' : 'opp');
      if (res.ended) this.enterTermEnd(now);
      else this.setDeadline(this.opts.govSec, now);
    } else if (this.phase === 'termend') {
      const early = this.termSummary && this.termSummary.early;
      Gv.closeTerm(st);
      if (!early) st.maxWeeks = this.opts.weeks;
      this.termSummary = null; this.pending = [];
      this.phase = 'campaign'; this.setDeadline(this.opts.turnSec, now);
    }
    this.dirty();
  }

  // ---------- bakım: liderlik devri, oda sahipliği ----------
  housekeeping(now) {
    const owner = this.owner;
    if (owner && !this.online[owner] && (this.lastSeen[owner] || 0) + OWNER_MS < now) {
      const cand = Object.keys(this.online).filter(u => this.online[u] && !this.banned[u]).sort((a, b) => (this.lastSeen[a] || 0) - (this.lastSeen[b] || 0))[0];
      if (cand) { this.owner = cand; E.addNews(this.st, 'Odanın yönetimi devredildi', `${this.st.users[cand].name} artık oda sahibi.`, 'info'); this.dirty(); }
    }
    for (const u in this.muted) if (this.muted[u] < now) { delete this.muted[u]; this.dirty(); }
  }
  handoverInactive(now) {
    const st = this.st;
    for (const p of st.parties) {
      if (!p.human || !p.leader || this.online[p.leader]) continue;
      if ((this.lastSeen[p.leader] || 0) + INACTIVE_MS > now) continue;
      const heir = p.members.filter(u => this.online[u]).sort((a, b) => (this.lastSeen[b] || 0) - (this.lastSeen[a] || 0))[0];
      if (!heir) continue;
      const old = p.leader;
      p.leader = heir; p.members = [old, ...p.members.filter(u => u !== heir)]; p.leaderName = st.users[heir].name;
      E.addNews(st, `${p.short}'de liderlik devri`, `${st.users[old].name} uzun süredir yok. Partiyi geçici olarak ${p.leaderName} yönetiyor.`, 'info');
      if (this.g && this.g.presUid === old) { this.g.presUid = heir; E.addNews(st, 'Cumhurbaşkanı vekili', `${p.leaderName} cumhurbaşkanlığına vekâlet ediyor.`, 'info'); }
      this.dirty();
    }
  }

  // ---------- moderasyon ----------
  isOwner(uid) { return this.owner === uid; }
  moderate(uid, m, now) {
    if (!this.isOwner(uid)) return this.err(uid, 'Bunu sadece oda sahibi yapabilir.');
    const target = String(m.uid || ''); if (!this.st.users[target] || target === uid) return this.err(uid, 'Kullanıcı bulunamadı.');
    const name = this.st.users[target].name;
    if (m.t === 'mute') { this.muted[target] = now + Math.max(1, Math.min(60, +m.min || 10)) * 60000; this.toast(uid, `${name} susturuldu.`); this.send(target, { t: 'err', msg: `Oda sahibi seni ${Math.round((this.muted[target] - now) / 60000)} dakika susturdu.` }); }
    else if (m.t === 'unmute') { delete this.muted[target]; this.toast(uid, `${name} artık konuşabilir.`); }
    else if (m.t === 'kick') {
      if (this.st.users[target].party != null) { const tp = this.st.parties[this.st.users[target].party]; if (this.g) Gv.mpLeave(this.st, target, tp.id, 'istifa'); E.leaveParty(this.st, target); this.afterDissolve(tp); }
      if (this.g) { delete this.g.free[target]; Gv.distributeMPs(this.st); }
      if (this.g && this.g.presUid === target) this.g.presUid = null;
      this.banned[target] = true; delete this.online[target]; delete this.ready[target];
      this.send(target, { t: 'kicked' });
      E.addNews(this.st, `${name} odadan atıldı`, 'Oda sahibi kararıyla.', 'scandal');
    }
    this.dirty();
  }
  report(uid, m, now) {
    const list = m.kind === 'feed' ? this.feed : this.chat; const item = list.find(x => x.id === +m.id);
    if (!item || item.uid === uid || item.hidden) return;
    item.reporters = item.reporters || [];
    if (item.reporters.includes(uid)) return this.toast(uid, 'Zaten şikâyet ettin.');
    item.reporters.push(uid); item.rep = item.reporters.length;
    const need = Math.max(2, Math.min(3, Math.ceil(this.onlineCount() / 3)));
    if (item.rep >= need || this.isOwner(uid)) {
      item.hidden = true; this.muted[item.uid] = now + 10 * 60000;
      this.send('*', { t: 'hide', kind: m.kind === 'feed' ? 'feed' : 'chat', id: item.id });
      this.send(item.uid, { t: 'err', msg: 'Mesajın şikâyet üzerine kaldırıldı, 10 dakika susturuldun.' });
    } else this.toast(uid, 'Şikâyetin alındı.');
    this.dirty();
  }
  mutedErr(uid, now) { if (this.muted[uid] && this.muted[uid] > now) { this.err(uid, `Susturuldun. ${Math.ceil((this.muted[uid] - now) / 60000)} dakika sonra yazabilirsin.`); return true; } return false; }

  // ---------- Kürsü akışı ----------
  post(uid, m, now) {
    if (this.mutedErr(uid, now)) return;
    const raw = txt(m.text, 200); if (raw.length < 3) return;
    if (this.lastPost[uid] && now - this.lastPost[uid] < 45000) return this.err(uid, 'Akışa 45 saniyede bir paylaşım yapabilirsin.');
    this.lastPost[uid] = now;
    const p = this.party(uid);
    this.feed.push({ id: this.feedSeq++, uid, name: this.st.users[uid].name, party: p ? p.id : null, text: Mod.censor(raw).text, at: now, likes: [] });
    if (this.feed.length > 80) this.feed.shift();
    this.dirty();
  }
  like(uid, m) {
    const it = this.feed.find(x => x.id === +m.id); if (!it || it.hidden) return;
    const i = it.likes.indexOf(uid);
    if (i >= 0) { it.likes.splice(i, 1); return this.dirty(); }
    it.likes.push(uid);
    const p = it.party != null ? this.st.parties[it.party] : null; const mine = this.party(uid);
    if (p && it.uid !== uid && (!mine || mine.id !== p.id)) {
      const used = this.feedFx[p.id] || 0;
      if (used < 0.05) {
        this.feedFx[p.id] = used + 0.005;
        if (this.phase === 'campaign') p.momentum += 0.005;
        else if (this.g) this.g.approval += (this.g.parties.includes(p.id) ? 0.06 : -0.06);
      }
    }
    this.dirty();
  }
  botPost(kind) {
    const st = this.st; if (Math.random() > 0.5) return;
    const bots = st.parties.filter(p => !p.human && !p.independent && !p.dissolved && (!st.result || kind === 'campaign' || (kind === 'gov' ? this.g && this.g.parties.includes(p.id) : this.g && !this.g.parties.includes(p.id))));
    if (!bots.length) return;
    const p = bots[Math.floor(Math.random() * bots.length)];
    const tpl = BOT_POSTS[kind][Math.floor(Math.random() * BOT_POSTS[kind].length)];
    const issue = E.ISSUE_LABEL[E.ISSUES[Math.floor(Math.random() * E.ISSUES.length)]];
    const text = tpl.replace('{p}', p.leaderName || p.short).replace('{i}', issue).replace('{inf}', this.g ? this.g.econ.infl.toFixed(0) : '');
    this.feed.push({ id: this.feedSeq++, uid: null, name: p.leaderName || p.short, party: p.id, text, at: Date.now(), likes: [], bot: true });
    if (this.feed.length > 80) this.feed.shift();
  }

  // Kapanan parti hükümetteyse hükümetten düşer, kalan sandalyesi (varsa) sıfırlanır, bekleyen işleri temizlenir
  afterDissolve(p) {
    if (!p || !p.dissolved) return;
    const g = this.g;
    if (this.st.result && this.st.result.seats[p.id]) { if (g) g.free = g.free || {}; this.st.result.seats[p.id] = 0; }
    if (g && g.parties.includes(p.id) && p.id !== g.president) { g.parties = g.parties.filter(j => j !== p.id); E.addNews(this.st, 'Hükümet ortağı dağıldı', `${p.short} kapandığı için hükümetten düştü.`, 'scandal'); }
    if (this.kurultay[p.id]) delete this.kurultay[p.id];
    if (this.coal && this.coal.offer && this.coal.offer.includes(p.id)) { this.coal.offer = null; this.coal.answers = {}; this.coal.rejected.push(p.id); }
    this.dirty();
  }
  // ---------- disiplin ----------
  expel(uid, target, now) {
    const p = this.party(uid);
    if (!p || p.leader !== uid) return this.err(uid, 'Partiden ihracı genel başkan yapar.');
    if (!p.members.includes(target)) return this.err(uid, 'Bu kişi partinin üyesi değil.');
    if (this.g) Gv.mpLeave(this.st, target, p.id, 'ihrac');
    E.leaveParty(this.st, target);
    if (this.g) Gv.distributeMPs(this.st);
    else E.addNews(this.st, `${this.st.users[target].name}, ${p.short}'den ihraç edildi`, 'Disiplin kurulu kararıyla.', 'scandal');
    this.send(target, { t: 'err', msg: `${p.short} disiplin kurulu seni partiden ihraç etti.` });
    if (this.kurultay[p.id]) delete this.kurultay[p.id];
    this.dirty();
  }

  // ---------- kurultay ----------
  callKurultay(uid, now) {
    const p = this.party(uid);
    if (!p || p.independent || !p.human) return this.err(uid, 'Kurultay için bir partide olmalısın.');
    if (p.leader === uid) return this.err(uid, 'Genel başkan kurultay çağıramaz, üyeler çağırır.');
    const k = this.kurultay[p.id];
    if (k) { if (!k.cands.includes(uid)) { k.cands.push(uid); k.votes[uid] = uid; E.addNews(this.st, `${p.short} kurultayında yeni aday`, `${this.st.users[uid].name} de genel başkanlığa aday.`, 'info'); } return this.dirty(); }
    if (p.lastKurultay && now - p.lastKurultay < 8 * 60000) return this.err(uid, 'Partide yakın zamanda kurultay yapıldı.');
    this.kurultay[p.id] = { cands: [p.leader, uid], votes: { [p.leader]: p.leader, [uid]: uid }, deadline: now + this.opts.kurultaySec * 1000 };
    E.addNews(this.st, `${p.short} olağanüstü kurultaya gidiyor`, `${this.st.users[uid].name}, genel başkan ${p.leaderName}'e karşı aday oldu.`, 'event');
    this.dirty();
  }
  kurultayVote(uid, cand, now) {
    const p = this.party(uid); const k = p && this.kurultay[p.id];
    if (!k) return this.err(uid, 'Partinde süren bir kurultay yok.');
    if (!k.cands.includes(cand)) return;
    if (k.cands.includes(uid)) return this.err(uid, 'Adaylar kendilerine oy verir.');
    k.votes[uid] = cand;
    const voters = [p.leader, ...p.members].filter(u => this.online[u]);
    if (voters.every(u => k.votes[u])) this.resolveKurultay(p.id, now);
    this.dirty();
  }
  resolveKurultay(pid, now) {
    const k = this.kurultay[pid]; const p = this.st.parties[pid]; delete this.kurultay[pid]; if (!k || !p) return;
    // oyuncu oyları 3 delege değerinde; ayrıca 6 parti delegesi oy kullanır (görevdeki lider hafif avantajlı, parti kötü gidiyorsa avantaj azalır)
    const tally = {}; for (const c of k.cands) tally[c] = 0; for (const v of Object.values(k.votes)) if (v in tally) tally[v] += 3;
    const hist = this.st.pollHistory; const trend = hist.length > 1 ? (hist[hist.length - 1].shares[pid] || 0) - (hist[Math.max(0, hist.length - 4)].shares[pid] || 0) : 0;
    const incP = Math.max(0.25, Math.min(0.75, 0.55 + trend * 4));
    for (let i = 0; i < 6; i++) { const c = Math.random() < incP ? p.leader : k.cands.filter(x => x !== p.leader)[Math.floor(Math.random() * (k.cands.length - 1))]; if (c in tally) tally[c]++; }
    let win = p.leader; for (const c of k.cands) if (tally[c] > tally[win]) win = c;
    p.lastKurultay = now;
    const res = { party: pid, tally, winner: win, changed: win !== p.leader && !!this.st.users[win] && (win === p.leader || p.members.includes(win)) };
    if (res.changed) {
      const old = p.leader; p.leader = win; p.members = [old, ...p.members.filter(u => u !== win)]; p.leaderName = this.st.users[win].name;
      E.addNews(this.st, `${p.short}'nin yeni genel başkanı ${p.leaderName}`, `Kurultay sonucu: ${k.cands.map(c => (this.st.users[c] ? this.st.users[c].name : '?') + ' ' + tally[c]).join(', ')}.`, 'boost');
    } else E.addNews(this.st, `${p.short} kurultayı: ${p.leaderName} görevde kaldı`, `Oylar: ${k.cands.map(c => (this.st.users[c] ? this.st.users[c].name : '?') + ' ' + tally[c]).join(', ')}.`, 'info');
    this.send('*', { t: 'kurultay', r: { ...res, names: Object.fromEntries(k.cands.map(c => [c, this.st.users[c] ? this.st.users[c].name : '?'])) } });
    this.dirty();
  }

  // ---------- canlı münazara ----------
  startDebate(now) {
    const st = this.st;
    const top = st.parties.filter(p => !p.independent && !p.dissolved).map(p => [st.polls.shown[p.id], p.id]).sort((a, b) => b[0] - a[0]);
    if (top.length < 2) return;
    const keys = Object.keys(DEBATE_TOPICS).sort(() => Math.random() - 0.5).slice(0, 3);
    this.debateDone[st.term] = true;
    this.debate = { a: top[0][1], b: top[1][1], topics: keys, round: 0, stage: 'answer', answers: {}, votes: {}, results: [], deadline: now + this.opts.debateSec * 1000 };
    this.phase = 'debate'; this.deadline = 0; this.ready = {};
    E.addNews(st, `Canlı münazara: ${st.parties[top[0][1]].short} - ${st.parties[top[1][1]].short}`, 'Seçim öncesi liderler karşı karşıya. Bütün Türkiye ekran başında.', 'event');
    this.botDebaters(); this.debateStep(now, false);
  }
  botDebaters() {
    const d = this.debate; const T = DEBATE_TOPICS[d.topics[d.round]];
    for (const side of ['a', 'b']) {
      const p = this.st.parties[d[side]];
      if (!p.human && !d.answers[side]) { let best = 0; T.s.forEach((x, i) => { if (Math.abs(x[1] - p.econ) < Math.abs(T.s[best][1] - p.econ)) best = i; }); d.answers[side] = { s: best, text: '', bot: true }; }
    }
  }
  debateAnswer(uid, m, now) {
    const d = this.debate; if (!d || d.stage !== 'answer') return this.err(uid, 'Şu an cevap sırası değil.');
    const side = ['a', 'b'].find(sd => this.st.parties[d[sd]].leader === uid); if (!side) return this.err(uid, 'Münazarada sadece iki parti lideri konuşur.');
    if (d.answers[side]) return;
    const T = DEBATE_TOPICS[d.topics[d.round]]; const s = Math.max(0, Math.min(T.s.length - 1, +m.s || 0));
    d.answers[side] = { s, text: Mod.censor(txt(m.text, 160)).text };
    this.debateStep(now, false); this.dirty();
  }
  debateVote(uid, side, now) {
    const d = this.debate; if (!d || d.stage !== 'vote') return;
    if (['a', 'b'].some(sd => this.st.parties[d[sd]].leader === uid)) return this.err(uid, 'Münazaracılar oy veremez.');
    if (side !== 'a' && side !== 'b') return;
    d.votes[uid] = side; this.debateStep(now, false); this.dirty();
  }
  debateVoters() { const d = this.debate; return Object.keys(this.online).filter(u => this.online[u] && !['a', 'b'].some(sd => this.st.parties[d[sd]].leader === u)); }
  debateStep(now, timeout) {
    const d = this.debate; if (!d) return;
    if (d.stage === 'answer') {
      if (!(d.answers.a && d.answers.b) && !timeout) return;
      for (const sd of ['a', 'b']) if (!d.answers[sd]) d.answers[sd] = { s: -1, text: '' };
      d.stage = 'vote'; d.votes = {}; d.deadline = now + this.opts.debateVoteSec * 1000;
      if (!this.debateVoters().length) return this.debateStep(now, true);
      return this.dirty();
    }
    if (d.stage === 'vote') {
      if (!timeout && !this.debateVoters().every(u => d.votes[u])) return;
      const T = DEBATE_TOPICS[d.topics[d.round]];
      const score = sd => { const a = d.answers[sd]; const p = this.st.parties[d[sd]]; if (a.s < 0) return -0.4; const lean = T.s[a.s][1];
        return 1 - Math.abs(lean - 0.05) * 0.6 + (Math.abs(lean - p.econ) < 0.4 ? 0.15 : -0.1) + (a.text && a.text.length >= 20 ? 0.1 : 0) + p.charisma * 0.2; };
      const hv = Object.values(d.votes); const hA = hv.filter(v => v === 'a').length, hB = hv.length - hA;
      const pA = Math.max(0.05, Math.min(0.95, 0.5 + 0.35 * (score('a') - score('b')) + Math.max(-0.3, Math.min(0.3, (hA - hB) * 0.06)) + (Math.random() - 0.5) * 0.06));
      d.results.push({ topic: d.topics[d.round], sa: d.answers.a.s, sb: d.answers.b.s, ta: d.answers.a.text, tb: d.answers.b.text, pA, hA, hB, winner: pA >= 0.5 ? 'a' : 'b' });
      d.round++; d.answers = {}; d.votes = {};
      if (d.round >= d.topics.length) return this.endDebate(now);
      d.stage = 'answer'; d.deadline = now + this.opts.debateSec * 1000; this.botDebaters();
      this.dirty();
      if (d.answers.a && d.answers.b) this.debateStep(now, false);
    }
  }
  endDebate(now) {
    const d = this.debate, st = this.st;
    const wa = d.results.filter(r => r.winner === 'a').length, wb = d.results.length - wa;
    const win = wa > wb ? 'a' : 'b', lose = win === 'a' ? 'b' : 'a';
    const W = st.parties[d[win]], L = st.parties[d[lose]];
    W.momentum += 0.08 + 0.04 * Math.abs(wa - wb); L.momentum -= 0.05; W.recog = Math.min(1, W.recog + 0.03); L.recog = Math.min(1, L.recog + 0.02);
    E.addNews(st, `Münazarayı ${W.short} kazandı (${Math.max(wa, wb)}-${Math.min(wa, wb)})`, `${W.leaderName || W.short}, ${L.leaderName || L.short} karşısında öne çıktı. Anketlere yansıması bekleniyor.`, 'boost');
    E.updatePolls(st, true);
    this.send('*', { t: 'debateEnd', r: { a: d.a, b: d.b, wa, wb, winner: d[win], results: d.results, topics: d.topics } });
    d.stage = 'done'; d.deadline = 0;
    this.phase = 'campaign'; this.setDeadline(this.opts.turnSec, now);
    this.dirty();
  }

  // ---------- yapay zeka diplomasisi ----------
  negotiate(uid, m, now) {
    const g = this.g; if (!this.presLeader(uid) && !this.isMinister(uid, 'disisleri')) return this.err(uid, 'Müzakereyi cumhurbaşkanı ya da Dışişleri bakanı yürütür.');
    const cid = txt(m.c, 4); if (!Gv.COUNTRIES.some(c => c.id === cid)) return;
    const text = Mod.censor(txt(m.text, 300)).text; if (text.length < 4) return this.err(uid, 'Mesaj çok kısa.');
    if (this.aiQueue.some(q => q.cid === cid)) return this.err(uid, 'Karşı taraf hâlâ cevap yazıyor.');
    if (g.dp < 1) return this.err(uid, 'Bu çeyrek diplomasi puanın bitti.');
    g.dp -= 1;
    (g.talks[cid] = g.talks[cid] || []).push({ from: 'tr', text, by: this.st.users[uid].name });
    this.aiQueue.push({ uid, cid, text, prompt: Gv.negotiationPrompt(this.st, cid, text) });
    this.dirty();
  }
  takeAI() { return this.aiQueue.slice(); }
  applyAI(item, raw, now) {
    this.aiQueue = this.aiQueue.filter(q => q !== item && !(q.cid === item.cid && q.text === item.text));
    if (!this.g) return this.flush();
    const parsed = Gv.parseNegotiation(raw) || Gv.fallbackNegotiation(this.st, item.cid, item.text);
    const r = Gv.applyNegotiation(this.st, item.cid, parsed);
    const C = Gv.COUNTRIES.find(c => c.id === item.cid);
    if (r.deal) this.openVote('deal', { c: item.cid, k: r.deal }, `${C.n} ile ${Gv.DEALS[r.deal].t.toLowerCase()}`, this.g.president, now, item.uid);
    this.send('*', { t: 'talk', c: item.cid, delta: r.delta, deal: r.deal });
    this.dirty(); return this.flush();
  }
  runFallbackAI(now) { let out = []; for (const it of this.takeAI()) out = out.concat(this.applyAI(it, Gv.fallbackNegotiation(this.st, it.cid, it.text), now)); return out.concat(this.flush()); }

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
  openVote(kind, arg, title, proposer, now, byUid) {
    if (this.pending.some(p => p.kind === kind && JSON.stringify(p.arg) === JSON.stringify(arg))) return null;
    const choices = { party: {}, mp: {} };
    const pp = proposer != null ? this.st.parties[proposer] : null;
    if (byUid && this.mpOf(byUid)) choices.mp[byUid] = 'evet';
    if (pp && (!pp.human || (byUid && pp.leader === byUid))) choices.party[proposer] = 'evet';
    const v = { id: this.voteSeq++, kind, arg, title, proposer, by: byUid || null, choices, deadline: now + this.opts.voteSec * 1000 };
    this.pending.push(v);
    E.addNews(this.st, `Meclis gündeminde: ${title}`, `${byUid && this.st.users[byUid] ? this.st.users[byUid].name : pp ? pp.short : 'Meclis'} teklif etti. Oylama ${this.opts.voteSec} saniye sürecek.`, 'info');
    this.maybeResolve(v, now);
    this.dirty();
    return v;
  }
  castVote(uid, id, choice, now) {
    const v = this.pending.find(p => p.id === id); const mp = this.mpOf(uid);
    if (!v) return this.err(uid, 'Oylama bitti.');
    if (!mp) return this.err(uid, 'Sadece milletvekilleri oy kullanır.');
    if (!['evet', 'hayir', 'cekimser'].includes(choice)) return;
    if (!v.choices.mp) v.choices = { party: {}, mp: {} };
    v.choices.mp[uid] = choice;
    const p = this.party(uid);
    if (p && p.leader === uid && mp.party === p.id) v.choices.party[p.id] = choice; // genel başkanın oyu grup kararıdır
    this.maybeResolve(v, now); this.dirty();
  }
  maybeResolve(v, now) { const on = this.humanVoters().filter(u => this.online[u]); if (on.every(u => v.choices.mp && v.choices.mp[u])) this.resolveVote(v, now); }
  resolveVote(v, now) {
    this.pending = this.pending.filter(p => p !== v);
    const st = this.st, g = this.g; if (!g) return;
    let res = null;
    switch (v.kind) {
      case 'promise': res = Gv.proposePromiseLaw(st, v.arg, v.choices); break;
      case 'reform': res = Gv.proposeReform(st, v.arg, v.choices); break;
      case 'budget': res = Gv.proposeBudget(st, v.choices); break;
      case 'anayasa': res = Gv.proposeConstitution(st, v.arg, v.choices); break;
      case 'mpbill': res = Gv.mpBillVote(st, v.arg, v.choices); break;
      case 'arastirma': res = Gv.inquiryVote(st, v.arg, v.by, v.choices); break;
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
    if (!msg || typeof msg.t !== 'string' || !this.st.users[uid] || this.banned[uid]) return this.flush();
    this.lastSeen[uid] = now;
    try { this.route(uid, msg, now); } catch (e) { this.err(uid, 'Sunucu hatası: ' + (e && e.message)); }
    return this.flush();
  }
  route(uid, m, now) {
    const st = this.st, g = this.g;
    const done = r => { if (r && r.ok === false) this.err(uid, r.msg); else { if (r && r.msg) this.toast(uid, r.msg); this.dirty(); } };
    switch (m.t) {
      case 'ping': this.send(uid, { t: 'pong', now }); return;
      case 'join': {
        let r;
        if (m.mode === 'found') r = E.foundParty(st, uid, { name: m.name, short: m.short, color: m.color, econ: m.econ, soc: m.soc });
        else if (m.mode === 'party') r = E.joinParty(st, uid, +m.pid);
        else if (m.mode === 'indep') r = E.foundIndependent(st, uid, { prov: m.prov, econ: m.econ, soc: m.soc });
        else return;
        if (r && r.ok && this.g && st.result) { while (st.result.seats.length < st.parties.length) st.result.seats.push(0); Gv.mpJoin(st, uid, r.party); Gv.distributeMPs(st); }
        return done(r);
      }
      case 'leave': {
        const p = this.party(uid);
        if (p && this.g) Gv.mpLeave(st, uid, p.id, 'istifa');
        const r = E.leaveParty(st, uid);
        this.afterDissolve(p);
        if (this.g) Gv.distributeMPs(st);
        if (r.ok && this.g && this.g.presUid === uid) this.g.presUid = p && p.leader ? p.leader : null;
        if (p && this.kurultay[p.id]) delete this.kurultay[p.id];
        return done(r);
      }
      case 'ready':
        this.ready[uid] = !!m.v; this.dirty(); this.checkReady(now); return;
      case 'chat': {
        if (this.mutedErr(uid, now)) return;
        const text = Mod.censor(txt(m.text, 280)).text; if (!text) return;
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
      case 'mute': case 'unmute': case 'kick': return this.moderate(uid, m, now);
      case 'report': return this.report(uid, m, now);
      case 'post': return this.post(uid, m, now);
      case 'like': return this.like(uid, m);
      case 'kurultay': return this.callKurultay(uid, now);
      case 'expel': return this.expel(uid, String(m.uid || ''), now);
      case 'kurultayOy': return this.kurultayVote(uid, String(m.cand || ''), now);
      case 'debateAnswer': return this.debateAnswer(uid, m, now);
      case 'debateVote': return this.debateVote(uid, m.side, now);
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
          return void this.openVote(kind, null, kind === 'gensoru' ? `Hazine ve Maliye Bakanı ${g.ministers.hazine.name} hakkında gensoru` : 'Seçimlerin yenilenmesi önergesi', myParty.id, now, uid);
        }
        if (!this.presLeader(uid)) return this.err(uid, 'Kanun teklifini cumhurbaşkanı verir.');
        if (kind === 'promise' || kind === 'reform') {
          if (g.lawsThisQ + this.lawPending() >= 2) return this.err(uid, 'Bu çeyrekte en fazla 2 kanun teklifi verilebilir.');
          if (kind === 'promise') { const p = g.projects[+m.arg]; if (!p || p.status !== 'bekliyor' || !p.needsLaw) return this.err(uid, 'Bu vaat için kanun gerekmiyor.'); return void this.openVote('promise', +m.arg, E.PROMISE_BY_ID[p.id].t, g.president, now, uid); }
          const rf = Gv.REFORMS.find(x => x.id === m.arg); if (!rf || g.reformsDone.includes(rf.id)) return this.err(uid, 'Reform bulunamadı.');
          return void this.openVote('reform', rf.id, rf.t, g.president, now, uid);
        }
        if (kind === 'anayasa') {
          const a = Gv.CONST_REFORMS.find(x => x.id === m.arg);
          if (!a || g.constDone.includes(a.id)) return this.err(uid, 'Bu değişiklik zaten yapıldı.');
          if (g.referendum || this.pending.some(p => p.kind === 'anayasa')) return this.err(uid, 'Önce süren anayasa süreci bitmeli.');
          return void this.openVote('anayasa', a.id, a.t, g.president, now, uid);
        }
        if (kind === 'budget') { if (g.budgetPassed) return this.err(uid, 'Bu yılın bütçesi zaten kabul edildi.'); return void this.openVote('budget', null, `${Gv.quarterLabel(g.q).slice(0, 4)} yılı bütçe kanunu`, g.president, now, uid); }
        return;
      }
      case 'vote': return this.castVote(uid, +m.id, m.choice, now);
      case 'refStance': { if (!myParty || myParty.leader !== uid) return this.err(uid, 'Partinin tutumunu genel başkan belirler.'); if (!Gv.setRefStance(st, myParty.id, m.s)) return this.err(uid, 'Süren bir referandum yok.'); this.dirty(); return; }
      case 'negotiate': return this.negotiate(uid, m, now);
      case 'mpBill': {
        const r = Gv.mpBillPropose(st, uid, txt(m.id, 4)); if (!r.ok) return done(r);
        if (r.ready) { r.item.status = 'oylamada'; this.openVote('mpbill', r.item.n, Gv.MP_BILLS.find(b => b.id === r.item.bid).t, r.item.party, now, uid); }
        return done({ ok: true, msg: r.ready ? 'Teklifin yeterli imzayla meclise geldi.' : 'Teklifin imzaya açıldı.' });
      }
      case 'sign': {
        const r = Gv.mpBillSign(st, uid, +m.n); if (!r.ok) return done(r);
        if (r.ready) { r.item.status = 'oylamada'; this.openVote('mpbill', r.item.n, Gv.MP_BILLS.find(b => b.id === r.item.bid).t, r.item.party, now, r.item.by); }
        return done({ ok: true, msg: r.ready ? 'İmzalar tamam, teklif meclis gündeminde.' : `İmza verdin (${r.total}/${Gv.SIG_NEED}).` });
      }
      case 'question': { if (this.mutedErr(uid, now)) return; return done(Gv.askQuestion(st, uid, txt(m.target, 10), Mod.censor(txt(m.text, 200)).text)); }
      case 'answer': return done(Gv.answerQuestion(st, uid, +m.n, Mod.censor(txt(m.text, 300)).text));
      case 'inquiry': {
        const mp = this.mpOf(uid); const topic = txt(m.topic, 10);
        if (!mp) return this.err(uid, 'Araştırma önergesini milletvekilleri verir.');
        if (!Gv.INQ_TOPICS[topic]) return;
        const key = (mp.party != null ? 'p' + mp.party : uid); g.inqQ = g.inqQ || {};
        if (g.inqQ[key] === g.q) return this.err(uid, 'Grubun bu çeyrek zaten bir araştırma önergesi verdi.');
        if ((g.inquiries || []).some(i => i.topic === topic && !i.done)) return this.err(uid, 'Bu konuda süren bir araştırma var.');
        g.inqQ[key] = g.q;
        return void this.openVote('arastirma', topic, `Meclis araştırması önergesi: ${Gv.INQ_TOPICS[topic]}`, mp.party, now, uid);
      }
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
        return void this.openVote('deal', { c, k: a }, `${C.n} ile ${Gv.DEALS[a].t.toLowerCase()}`, g.president, now, uid);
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

const API = { Room, DEFAULTS, cleanOpts, DEBATE_TOPICS };
if (isNode) module.exports = API; else root.RoomLib = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
