/* KÜRSÜ — yönetim aşaması motoru (saf JS). engine.js ile aynı state üzerinde çalışır. */
(function (root) {
'use strict';
const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.Engine;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const R = st => E.rand(st);
const G = st => E.gauss(() => E.rand(st));
const news = (st, t, b, k) => E.addNews(st, t, b, k);

const TERM_QUARTERS = 20;          // 5 yıl
const START_YEAR = 2027;

const SPEND = [
  { k: 'egitim',  t: 'Eğitim',            base: 3.0 },
  { k: 'saglik',  t: 'Sağlık',            base: 3.0 },
  { k: 'altyapi', t: 'Altyapı ve yatırım', base: 3.5 },
  { k: 'sosyal',  t: 'Sosyal yardım ve emekli', base: 5.0 },
  { k: 'savunma', t: 'Savunma ve güvenlik', base: 2.0 },
  { k: 'maas',    t: 'Memur maaşları',    base: 9.0 },
];
const TAXES = [
  { k: 'gelir',    t: 'Gelir vergisi', rev: 0.55 },
  { k: 'kdv',      t: 'KDV',           rev: 0.75 },
  { k: 'kurumlar', t: 'Kurumlar vergisi', rev: 0.3 },
];
const BASE_REVENUE = 24.6; // GSYH %

// Vaatlerin ekonomik etkileri (tamamlanınca)
const PROMISE_FX = {
  n1: { infl: 3, appr: 6 }, n2: { appr: 4 }, n3: { revenue: -0.8, appr: 3, growth: 0.3 }, n15: { conf: 10, inflTarget: -4 },
  n4: { unemp: -1.2, growth: 0.2 }, n5: { appr: 2 }, n6: { appr: 2 }, n7: { appr: 3 }, n8: { appr: 2, infl: -0.5 },
  n9: { appr: 3 }, n10: { appr: 3, infl: -0.5 }, n11: { growth: 0.3 }, n12: { appr: 1 }, n13: { appr: 1 }, n14: { growth: 0.2 },
  l1: { growth: 0.02 }, l4: { unemp: -0.05, growth: 0.03 }, l8: { growth: 0.02 }, l9: { growth: 0.03 },
};

const REFORMS = [
  { id: 'r1', t: 'Merkez Bankası bağımsızlık yasası', d: 'Piyasaya güven verir, faiz kararları daha etkili olur.', lean: 0.4, pop: -0.1, fx: { conf: 12 } },
  { id: 'r2', t: 'Asgari ücrete ara zam', d: 'Halk memnun olur ama enflasyonu iter.', lean: -0.6, pop: 0.9, fx: { appr: 5, infl: 2.5 } },
  { id: 'r3', t: 'Vergi affı ve yapılandırma', d: 'Kasaya hızlı para girer, güven biraz düşer.', lean: 0.2, pop: 0.4, fx: { oneOff: 0.8, conf: -4 } },
  { id: 'r4', t: 'Emeklilik yaşı düzenlemesi', d: 'Uzun vadede bütçeyi rahatlatır, halk tepkili.', lean: 0.5, pop: -0.7, fx: { spendCut: 0.5, appr: -5, conf: 6 } },
  { id: 'r5', t: 'Yargı ve hukuk reformu', d: 'Yatırımcı güveni ve AB ilişkileri iyileşir.', lean: 0, pop: 0.2, fx: { conf: 6, rel: { AB: 10 } } },
  { id: 'r6', t: 'Kamu tasarruf paketi', d: 'Harcamalar kısılır, bütçe açığı düşer.', lean: 0.5, pop: -0.4, fx: { spendCut: 0.8, appr: -3 } },
];

const CONST_REFORMS = [
  { id: 'a1', t: 'Seçim barajını %3\'e indiren anayasa değişikliği', d: 'Küçük partilerin meclise girmesi kolaylaşır.', fx: { threshold: 0.03 } },
  { id: 'a2', t: 'Yerel yönetimlere özerklik veren anayasa değişikliği', d: 'İllerde hükümet memnuniyeti artar, merkezin yükü azalır.', fx: { provSat: 6, conf: 2 } },
  { id: 'a3', t: 'Yargı bağımsızlığını güçlendiren anayasa değişikliği', d: 'Piyasa güveni ve AB ilişkileri iyileşir.', fx: { conf: 8, rel: { AB: 12, ABD: 5 } } },
];
const COUNTRIES = [
  { id: 'AB',  n: 'Avrupa Birliği', rel: 50, deals: ['ticaret', 'vize'], wants: 'hukuk reformları, düzensiz göçün kontrolü, gümrük birliğinin güncellenmesi', voice: 'kurallara bağlı, temkinli ve bürokratik' },
  { id: 'ABD', n: 'ABD',            rel: 48, deals: ['ticaret', 'yatirim'], wants: 'güvenlik iş birliği, savunma alımları, bölgesel istikrar', voice: 'doğrudan, pazarlıkçı ve güvenlik odaklı' },
  { id: 'RUS', n: 'Rusya',          rel: 55, deals: ['enerji', 'ticaret'], wants: 'doğalgaz satışı, turizm, yaptırımlara katılmama', voice: 'soğukkanlı, çıkarcı ve sert' },
  { id: 'CIN', n: 'Çin',            rel: 52, deals: ['yatirim', 'ticaret'], wants: 'altyapı ihaleleri, Orta Koridor ticaret yolu, pazar erişimi', voice: 'sabırlı, uzun vadeli ve resmi' },
  { id: 'KRF', n: 'Körfez ülkeleri', rel: 58, deals: ['yatirim', 'enerji'], wants: 'yatırım getirisi, savunma sanayii iş birliği, bölgesel nüfuz', voice: 'cömert ama karşılık bekleyen, nazik' },
  { id: 'AZE', n: 'Azerbaycan',     rel: 85, deals: ['enerji', 'ticaret'], wants: 'kardeşlik ilişkileri, enerji hatları, ulaşım koridorları', voice: 'sıcak, samimi ve dostane' },
  { id: 'YUN', n: 'Yunanistan',     rel: 38, deals: ['ticaret'], wants: 'Ege ve Doğu Akdeniz meselelerinde gerginliğin azalması, turizm', voice: 'mesafeli, şüpheci ama diyaloğa açık' },
  { id: 'IRN', n: 'İran',           rel: 46, deals: ['enerji', 'ticaret'], wants: 'yaptırımlara rağmen ticaret, doğalgaz satışı, sınır güvenliği', voice: 'temkinli, ideolojik ve pazarlıkçı' },
  { id: 'IRK', n: 'Irak',           rel: 54, deals: ['ticaret', 'enerji'], wants: 'su paylaşımı, Kalkınma Yolu projesi, petrol ihracatı', voice: 'pragmatik ve iş odaklı' },
];
const DEALS = {
  ticaret: { t: 'Ticaret anlaşması', need: 55, dp: 2, fx: { growth: 0.25 } },
  enerji:  { t: 'Enerji anlaşması',  need: 50, dp: 2, fx: { infl: -1.2, conf: 2 } },
  yatirim: { t: 'Yatırım anlaşması', need: 58, dp: 2, fx: { conf: 5, growth: 0.2 } },
  vize:    { t: 'Vize serbestisi',   need: 75, dp: 3, fx: { appr: 4 } },
};

const NAMES = ['Ayşe Korkmaz','Murat Erdem','Zeynep Aksoy','Burak Şahin','Elif Çınar','Hakan Polat','Seda Uysal','Cem Arslan','Derya Tunç','Okan Kaya','Nihan Bulut','Tolga Ateş','Gül Ersoy','Serkan Yıldız','Pınar Özkan','Emre Sezer','Aslı Demirtaş','Kaan Oral'];

// ---------- yardımcılar ----------
function gov(st) { return st.gov; }
function isGov(st, pid) { return st.gov && st.gov.parties.includes(pid); }
function seatsOf(st, ids) { return ids.reduce((a, j) => a + st.result.seats[j], 0); }
function quarterLabel(q) { return `${START_YEAR + Math.floor((q - 1) / 4)} · ${((q - 1) % 4) + 1}. çeyrek`; }

function candidates(st, partyId, n) {
  const out = []; const used = new Set();
  for (let i = 0; i < n; i++) {
    let nm; do { nm = NAMES[Math.floor(R(st) * NAMES.length)]; } while (used.has(nm)); used.add(nm);
    out.push({ name: nm, party: partyId, comp: Math.round((0.4 + R(st) * 0.5) * 100) / 100, loyal: Math.round((0.4 + R(st) * 0.55) * 100) / 100 });
  }
  return out;
}

// ---------- hükümet kurma ----------
function formGovernment(st, exclude) {
  const r = st.result, P = r.president;
  if (r.seats[P] >= 301) return { parties: [P], options: [] };
  const opts = E.coalitionOptions(st, exclude).filter(c => c.set.includes(P));
  return { parties: opts.length ? opts[0].set : [P], options: opts };
}
function start(st, govParties) {
  const r = st.result;
  const n = st.provs.length;
  st.phase = 'govern';
  const promises = [];
  for (const pid of govParties) for (const x of st.parties[pid].promises) {
    const d = E.PROMISE_BY_ID[x.id];
    promises.push({ id: x.id, prov: x.prov, party: pid, status: 'bekliyor', progress: 0, needsLaw: d.s === 'N', dur: d.s === 'N' ? 4 : (d.c > 25 ? 3 : 2) });
  }
  st.gov = {
    q: 1, maxQ: TERM_QUARTERS, president: r.president, parties: govParties.slice(),
    ministers: { hazine: null, disisleri: null },
    cands: { hazine: candidates(st, r.president, 3).concat(playerCands(st, r.president)), disisleri: candidates(st, r.president, 3).concat(playerCands(st, r.president)) },
    econ: { gdp: 42000, growth: 3.2, infl: 38, unemp: 9.4, rate: 45, debt: 30, deficit: 0, conf: 50, fx: 41.5, inflTarget: 10 },
    hist: [],
    tax: { gelir: 0, kdv: 0, kurumlar: 0 },
    spend: Object.fromEntries(SPEND.map(s => [s.k, 1])),
    mods: { revenue: 0, spendCut: 0, growth: 0, unemp: 0, appr: 0, oneOff: 0 },
    projects: promises,
    reformsDone: [],
    budgetPassed: false, budgetFails: 0,
    relations: Object.fromEntries(COUNTRIES.map(c => [c.id, c.rel])),
    deals: [], dp: 3,
    approval: 58, honeymoon: 10,
    provSat: r.provVotes.map(pv => { const tot = pv.votes.reduce((a, b) => a + b, 0) || 1; const gs = govParties.reduce((a, j) => a + pv.votes[j], 0) / tot; return clamp(32 + gs * 55, 15, 85); }),
    votes: [], reports: [], lastReport: null,
    crisis: null, early: false, ended: false,
    lawsThisQ: 0, label: quarterLabel(1),
    presUid: st.parties[r.president].leader || null, talks: {}, referendum: null, constDone: [], localDone: false,
    mp: {}, free: {}, fires: {}, bills: [], questions: [], inquiries: [],
  };
  const g = st.gov;
  // botun cumhurbaşkanı ise bakanları kendisi seçer
  if (!st.parties[r.president].human) autoMinisters(st);
  distributeMPs(st);
  computeDeficit(st);
  g.hist.push(snapshot(st));
  const names = govParties.map(j => st.parties[j].short).join(' + ');
  news(st, `${st.parties[r.president].leader} yemin ederek görevine başladı`, `Hükümet: ${names} (${seatsOf(st, govParties)} sandalye). Muhalefet: ${st.parties.filter(p => !govParties.includes(p.id) && r.seats[p.id] > 0).map(p => p.short).join(', ') || 'yok'}.`, 'info');
}
function playerCands(st, pid) {
  const p = st.parties[pid];
  return p.members.filter(uid => st.users[uid]).map(uid => ({ name: st.users[uid].name, uid, party: pid, comp: 0.62, loyal: 0.85 }));
}
function autoMinisters(st) {
  const g = st.gov;
  for (const k of ['hazine', 'disisleri']) if (!g.ministers[k]) g.ministers[k] = g.cands[k].slice().sort((a, b) => b.comp - a.comp)[0];
}
function appointMinister(st, key, idx) {
  const g = st.gov; const c = g.cands[key][idx]; if (!c) return { ok: false, msg: 'Aday yok.' };
  const other = key === 'hazine' ? 'disisleri' : 'hazine';
  if (c.uid && g.ministers[other] && g.ministers[other].uid === c.uid) return { ok: false, msg: 'Bu kişi zaten diğer bakanlıkta.' };
  const old = g.ministers[key];
  g.ministers[key] = c; g.cands[key] = g.cands[key].filter((_, i) => i !== idx).concat(c.uid ? [] : candidates(st, g.president, 1)).concat(old && old.uid ? [old] : []);
  news(st, `${c.name} ${key === 'hazine' ? 'Hazine ve Maliye' : 'Dışişleri'} Bakanı oldu`, `Yetkinlik ${Math.round(c.comp * 100)}/100.`, 'info');
  return { ok: true };
}
// parti içi oylama ile bakan değiştirme
function replaceMinister(st, key, idx) {
  const g = st.gov; const cur = g.ministers[key]; const c = g.cands[key][idx];
  const partySat = clamp(g.approval / 100, 0.2, 0.8);
  const delegates = 1000;
  let yes = 0;
  for (let i = 0; i < 20; i++) { const block = delegates / 20; const p = 0.45 + (c.comp - cur.comp) * 0.8 + (0.6 - partySat) * 0.5 + (R(st) - 0.5) * 0.3; yes += R(st) < p ? block : 0; }
  yes = Math.round(yes + (R(st) - 0.5) * 60);
  const ok = yes > delegates / 2;
  if (ok) { g.ministers[key] = c; g.cands[key] = g.cands[key].filter((_, i) => i !== idx).concat([cur]); }
  news(st, ok ? `Parti içi oylama: ${cur.name} görevden alındı` : `Parti içi oylama: ${cur.name} görevde kaldı`, `${yes} evet, ${delegates - yes} hayır. ${ok ? c.name + ' yeni bakan.' : ''}`, ok ? 'info' : 'scandal');
  return { ok, yes, no: delegates - yes };
}

// ---------- bütçe ----------
function projectSpend(st) {
  const g = st.gov; let s = 0;
  for (const p of g.projects) if (p.status === 'yapimda') s += E.PROMISE_BY_ID[p.id].c / p.dur;
  return s * 4 / g.econ.gdp * 100; // yıllıklandırılmış GSYH %
}
function computeDeficit(st) {
  const g = st.gov, e = g.econ;
  const rev = BASE_REVENUE + TAXES.reduce((a, t) => a + g.tax[t.k] * t.rev, 0) + g.mods.revenue;
  const spend = SPEND.reduce((a, s) => a + s.base * g.spend[s.k], 0) - g.mods.spendCut;
  const interest = e.debt * (0.2 * e.rate) / 100;
  const proj = projectSpend(st);
  e.revenue = rev; e.spending = spend; e.interest = interest; e.projSpend = proj;
  e.deficit = spend + interest + proj - rev - g.mods.oneOff;
  return e.deficit;
}
function setBudget(st, patch) {
  const g = st.gov;
  if (patch.tax) for (const k in patch.tax) g.tax[k] = clamp(patch.tax[k], -5, 5);
  if (patch.spend) for (const k in patch.spend) g.spend[k] = clamp(patch.spend[k], 0.6, 1.5);
  if (patch.rate != null) g.econ.rate = clamp(patch.rate, 5, 80);
  computeDeficit(st);
}

// ---------- meclis oylaması ----------
// bill: { kind:'promise'|'reform'|'budget'|'deal'|'gensoru'|'erken', lean, pop, title }
// Botun/oyuncusu oy vermeyen grubun eğilimi
function botLean(st, bill, p) {
  const g = st.gov; const inGov = p ? g.parties.includes(p.id) : false; const econ = p ? p.econ : 0;
  let s;
  if (bill.kind === 'gensoru' || bill.kind === 'erken' || bill.kind === 'arastirma') {
    s = inGov ? -2 + (g.approval < 30 && p && p.id !== g.president ? 1.6 : 0) : 0.8 + (50 - g.approval) * 0.04;
  } else if (inGov) {
    s = 2.4 - (bill.kind === 'anayasa' ? 0.6 : 0) - Math.max(0, -(bill.lean || 0) * econ) * 2 - (p.id !== g.president && g.approval < 35 ? 1.2 : 0) - (bill.kind === 'mpbill' && !bill.govBill ? 1.4 : 0);
  } else {
    s = -1.2 - (bill.kind === 'anayasa' ? 0.6 : 0) + (bill.pop || 0) * 1.4 - Math.abs((bill.lean || 0) - econ) * 0.8 + (bill.kind === 'deal' ? 1 : 0) - (bill.kind === 'budget' ? 1.5 : 0);
  }
  const pr = 1 / (1 + Math.exp(-s));
  return R(st) < pr ? 'evet' : (R(st) < 0.2 ? 'cekimser' : 'hayir');
}
// choices: { party: { [partiId]: grup kararı }, mp: { [uid]: vekilin kendi oyu } }
// Eski biçim ({ [partiId]: oy }) de kabul edilir.
function vote(st, bill, choices) {
  const r = st.result, g = st.gov;
  choices = choices || {};
  const partyC = choices.party || (choices.mp ? {} : choices), mpC = choices.mp || {};
  const rows = [];
  let yes = 0, no = 0, abst = 0;
  const add = (c, n) => { if (c === 'evet') yes += n; else if (c === 'hayir') no += n; else abst += n; };
  g.mp = g.mp || {}; g.free = g.free || {}; g.fires = g.fires || {};
  st.parties.forEach(p => {
    const seats = r.seats[p.id]; if (!seats) return;
    const members = Object.keys(g.mp).filter(u => g.mp[u].party === p.id && st.users[u]);
    if (p.human && members.length) {
      const group = partyC[p.id] || null;
      const fallback = group || botLean(st, bill, p);
      let fireSeats = 0; const mem = [];
      let used = 0;
      for (const u of members) {
        const w = g.mp[u].w; used += w;
        const c = mpC[u] || fallback;
        const fire = !!group && c !== group;
        if (fire) { fireSeats += w; g.fires[u] = (g.fires[u] || 0) + 1; }
        add(c, w); mem.push({ uid: u, name: st.users[u].name, w, c, fire, own: !!mpC[u] });
      }
      if (seats > used) add(fallback, seats - used);
      rows.push({ party: p.id, choice: group || fallback, group: !!group, seats, rebels: fireSeats, members: mem });
    } else {
      const choice = partyC[p.id] || botLean(st, bill, p);
      const rebels = Math.round(seats * R(st) * 0.04);
      add(choice, seats - rebels); add(choice === 'evet' ? 'hayir' : 'evet', rebels);
      rows.push({ party: p.id, choice, seats, rebels });
    }
  });
  for (const u of Object.keys(g.free)) {
    if (!st.users[u] || !g.free[u]) continue;
    const c = mpC[u] || botLean(st, bill, null);
    add(c, g.free[u]);
    rows.push({ party: null, free: true, uid: u, name: st.users[u].name, choice: c, seats: g.free[u], rebels: 0 });
  }
  const need = bill.kind === 'erken' || bill.kind === 'anayasa' ? 360 : bill.kind === 'gensoru' ? 301 : 0;
  const passed = need ? yes >= need : yes > no;
  const v = { title: bill.title, kind: bill.kind, yes, no, abst, passed, rows, q: g.q, need };
  g.votes.unshift(v); if (g.votes.length > 30) g.votes.pop();
  const fires = rows.filter(x => x.rebels && x.members).map(x => `${st.parties[x.party].short} grubunda ${x.members.filter(m => m.fire).map(m => m.name).join(', ')} fire verdi`).join('. ');
  news(st, `Meclis: "${bill.title}" ${passed ? 'kabul edildi' : 'reddedildi'}`, `${yes} evet, ${no} hayır, ${abst} çekimser.${need ? ' Gereken: ' + need + '.' : ''}${fires ? ' ' + fires + '.' : ''}`, passed ? 'boost' : 'scandal');
  return v;
}

// ---------- vekillik: sandalyeleri partideki oyunculara böl ----------
function mpProv(st, uid, pid) {
  const r = st.result, u = st.users[uid];
  const camp = (u && u.camp) || {};
  let best = -1, bv = -1;
  st.provs.forEach((q, i) => { if (r.provSeats[i][pid] > 0) { const v = (camp[i] || 0) * 1000 + r.provSeats[i][pid]; if (v > bv) { bv = v; best = i; } } });
  return best >= 0 ? best : null;
}
function distributeMPs(st) {
  const g = st.gov, r = st.result; if (!g) return;
  const old = g.mp || {}; g.mp = {}; g.free = g.free || {};
  for (const p of st.parties) {
    const S = r.seats[p.id] || 0;
    const hum = [p.leader, ...p.members].filter(u => u && st.users[u]);
    if (!S || !p.human || !hum.length || p.dissolved) continue;
    const base = Math.floor(S / hum.length); const rem = S - base * hum.length;
    hum.forEach((u, i) => { g.mp[u] = { party: p.id, w: base + (i < rem ? 1 : 0), prov: old[u] && old[u].party === p.id && old[u].prov != null ? old[u].prov : mpProv(st, u, p.id) }; });
  }
  for (const u of Object.keys(g.free)) if (st.users[u] && g.free[u] > 0) g.mp[u] = { party: null, w: g.free[u], prov: old[u] ? old[u].prov : null, free: true };
}
// Vekil partiden ayrılınca sandalyelerini yanında götürür
function mpLeave(st, uid, pid, reason) {
  const g = st.gov; if (!g || !g.mp || !g.mp[uid] || g.mp[uid].party !== pid) return 0;
  const n = g.mp[uid].w; const r = st.result;
  r.seats[pid] = Math.max(0, (r.seats[pid] || 0) - n);
  g.free[uid] = (g.free[uid] || 0) + n;
  const p = st.parties[pid];
  news(st, reason === 'ihrac' ? `${st.users[uid].name}, ${p.short}'den ihraç edildi` : `${st.users[uid].name}, ${p.short}'den istifa etti`, `${n} sandalyelik oy gücüyle bağımsız vekil oldu. ${p.short} artık ${r.seats[pid]} sandalye.`, 'scandal');
  return n;
}
function mpJoin(st, uid, pid) {
  const g = st.gov; if (!g || !g.free || !g.free[uid]) return 0;
  const n = g.free[uid]; delete g.free[uid];
  st.result.seats[pid] = (st.result.seats[pid] || 0) + n;
  news(st, `${st.users[uid].name}, ${st.parties[pid].short}'ye geçti`, `${n} sandalyelik oy gücü ${st.parties[pid].short}'ye eklendi. ${st.parties[pid].short} artık ${st.result.seats[pid]} sandalye.`, 'boost');
  return n;
}
function seatTotal(st) { const g = st.gov; return st.result.seats.reduce((a, b) => a + b, 0) + Object.values((g && g.free) || {}).reduce((a, b) => a + b, 0); }

// ---------- vekil önergeleri ----------
const MP_BILLS = [
  { id: 'm1', t: 'Emekliye bayram ikramiyesini artırma kanun teklifi', d: 'Emekliler sevinir, bütçe yükü artar.', lean: -0.4, pop: 0.9, fx: { appr: 3, spendCut: -0.3 } },
  { id: 'm2', t: 'Sokak hayvanlarını koruma kanun teklifi', d: 'Kamuoyunda geniş destek görür.', lean: -0.2, pop: 0.5, fx: { appr: 1 } },
  { id: 'm3', t: 'Sosyal medya düzenlemesi kanun teklifi', d: 'Tartışmalı: güvenliği artırır, özgürlük kaygısı doğurur.', lean: 0.3, pop: -0.2, fx: { conf: -2, appr: -1 } },
  { id: 'm4', t: 'Öğrenci yurtlarına ücretsiz internet kanun teklifi', d: 'Gençler memnun, maliyeti düşük.', lean: -0.3, pop: 0.7, fx: { appr: 1.5, spendCut: -0.05 } },
  { id: 'm5', t: 'Küçük esnafa vergi muafiyeti kanun teklifi', d: 'Esnaf rahatlar, vergi geliri azalır.', lean: 0.3, pop: 0.7, fx: { appr: 2, revenue: -0.3 } },
  { id: 'm6', t: 'Milletvekili maaşlarını dondurma kanun teklifi', d: 'Halk sever, vekiller pek sevmez.', lean: 0, pop: 0.8, fx: { appr: 2 } },
  { id: 'm7', t: 'İklim kanunu teklifi', d: 'Yatırımcı güveni artar, sanayi kısa vadede yavaşlar.', lean: -0.3, pop: 0.2, fx: { conf: 3, growth: -0.1 } },
  { id: 'm8', t: 'Kamu ihalelerinde şeffaflık kanun teklifi', d: 'Yolsuzluğa karşı güçlü sinyal.', lean: 0, pop: 0.5, fx: { conf: 4, appr: 1 } },
];
const SIG_NEED = 20;
function mpBillPropose(st, uid, id) {
  const g = st.gov; const mp = g.mp && g.mp[uid]; const b = MP_BILLS.find(x => x.id === id);
  if (!mp) return { ok: false, msg: 'Kanun teklifini milletvekilleri verir.' };
  if (!b) return { ok: false, msg: 'Teklif bulunamadı.' };
  if (g.bills.some(x => x.bid === id && (x.status === 'imza' || x.status === 'oylamada' || x.status === 'kabul'))) return { ok: false, msg: 'Bu konuda zaten bir teklif var.' };
  if (g.bills.some(x => x.by === uid && x.status === 'imza')) return { ok: false, msg: 'İmza toplayan bir teklifin zaten var.' };
  const item = { n: (g.billSeq = (g.billSeq || 0) + 1), bid: id, by: uid, byName: st.users[uid].name, party: mp.party, sigs: { [uid]: mp.w }, status: 'imza', q: g.q };
  g.bills.push(item);
  news(st, `${st.users[uid].name} kanun teklifi verdi`, `${b.t}. Meclise gelmesi için ${SIG_NEED} vekil imzası gerekiyor.`, 'info');
  return { ok: true, item, ready: mp.w >= SIG_NEED };
}
function mpBillSign(st, uid, n) {
  const g = st.gov; const mp = g.mp && g.mp[uid]; const it = g.bills.find(x => x.n === n);
  if (!mp) return { ok: false, msg: 'Sadece milletvekilleri imza verebilir.' };
  if (!it || it.status !== 'imza') return { ok: false, msg: 'Bu teklif imzaya açık değil.' };
  it.sigs[uid] = mp.w;
  const total = Object.values(it.sigs).reduce((a, b) => a + b, 0);
  return { ok: true, item: it, ready: total >= SIG_NEED, total };
}
function sigTotal(it) { return Object.values(it.sigs).reduce((a, b) => a + b, 0); }
function mpBillVote(st, n, choices) {
  const g = st.gov; const it = g.bills.find(x => x.n === n); if (!it) return null;
  const b = MP_BILLS.find(x => x.id === it.bid);
  const v = vote(st, { kind: 'mpbill', title: b.t, lean: b.lean, pop: b.pop, govBill: g.parties.includes(it.party) }, choices);
  it.status = v.passed ? 'kabul' : 'ret';
  if (v.passed) { applyFx(st, b.fx); computeDeficit(st); }
  return v;
}
const Q_TARGETS = { cb: 'Cumhurbaşkanı', hazine: 'Hazine ve Maliye Bakanı', disisleri: 'Dışişleri Bakanı' };
function askQuestion(st, uid, target, text) {
  const g = st.gov; const mp = g.mp && g.mp[uid];
  if (!mp) return { ok: false, msg: 'Soru önergesini milletvekilleri verir.' };
  if (!Q_TARGETS[target]) return { ok: false, msg: 'Muhatap seçmelisin.' };
  if (g.questions.some(x => x.by === uid && x.q === g.q)) return { ok: false, msg: 'Bu çeyrek zaten bir soru önergesi verdin.' };
  const q = { n: (g.qSeq = (g.qSeq || 0) + 1), by: uid, byName: st.users[uid].name, party: mp.party, target, text, q: g.q, answer: null };
  g.questions.push(q); if (g.questions.length > 40) g.questions.shift();
  news(st, `Soru önergesi: ${st.users[uid].name} → ${Q_TARGETS[target]}`, `"${text}"`, 'event');
  return { ok: true };
}
function targetUid(st, target) {
  const g = st.gov; if (target === 'cb') return g.presUid || st.parties[g.president].leader || null;
  return g.ministers[target] && g.ministers[target].uid || null;
}
function answerQuestion(st, uid, n, text) {
  const g = st.gov; const q = g.questions.find(x => x.n === n);
  if (!q || q.answer) return { ok: false, msg: 'Bu soru cevaplanmış ya da yok.' };
  if (targetUid(st, q.target) !== uid) return { ok: false, msg: 'Bu soru sana sorulmadı.' };
  q.answer = text; q.answeredBy = st.users[uid].name;
  news(st, `${Q_TARGETS[q.target]} soru önergesini yanıtladı`, `${q.byName}: "${q.text}" — Yanıt: "${text}"`, 'info');
  return { ok: true };
}
const NPC_ANSWERS = ['Konuyla ilgili çalışmalarımız titizlikle sürmektedir.', 'Gerekli adımlar atılmış olup süreç takip edilmektedir.', 'Bakanlığımız bu konuda kapsamlı bir eylem planı hazırlamıştır.'];
const INQ_TOPICS = { ekonomi: 'Hayat pahalılığı ve enflasyon', deprem: 'Deprem hazırlığı', ihale: 'Kamu ihalelerindeki usulsüzlük iddiaları', saglik: 'Hastanelerdeki randevu krizi', egitim: 'Eğitimde fırsat eşitsizliği' };
function inquiryResult(st, topic) {
  const g = st.gov, e = g.econ;
  let bad;
  if (topic === 'ekonomi') bad = e.infl > 30 || e.unemp > 11;
  else if (topic === 'deprem') bad = !g.projects.some(p => (p.id === 'n9' || p.id === 'l7') && p.status === 'tamam');
  else if (topic === 'ihale') bad = !g.reformsDone.includes('r5') && R(st) < 0.55;
  else if (topic === 'saglik') bad = g.spend.saglik < 1.05;
  else bad = g.spend.egitim < 1.05;
  return bad;
}
function startInquiry(st, topic, by) {
  const g = st.gov; g.inquiries = g.inquiries || [];
  g.inquiries.push({ topic, by, q: g.q + 1, done: false });
  news(st, `Meclis araştırma komisyonu kuruldu: ${INQ_TOPICS[topic]}`, 'Rapor gelecek çeyrek sonunda açıklanacak.', 'event');
}
function inquiryVote(st, topic, by, choices) {
  const v = vote(st, { kind: 'arastirma', title: `Meclis araştırması önergesi: ${INQ_TOPICS[topic]}` }, choices);
  if (v.passed) startInquiry(st, topic, by);
  return v;
}
function processMotions(st) {
  const g = st.gov;
  for (const q of g.questions) if (!q.answer && q.q < g.q) {
    if (targetUid(st, q.target)) { q.answer = '(yanıtsız bırakıldı)'; g.approval -= 0.8; news(st, `${Q_TARGETS[q.target]} soru önergesini yanıtsız bıraktı`, `${q.byName}: "${q.text}"`, 'scandal'); }
    else { q.answer = NPC_ANSWERS[Math.floor(R(st) * NPC_ANSWERS.length)]; q.answeredBy = 'Bakanlık'; }
  }
  for (const it of (g.inquiries || [])) if (!it.done && it.q === g.q) {
    it.done = true; it.bad = inquiryResult(st, it.topic);
    g.approval += it.bad ? -3 : 1;
    news(st, `Araştırma komisyonu raporu: ${INQ_TOPICS[it.topic]}`, it.bad ? 'Rapor hükümeti ağır şekilde eleştirdi. Muhalefet istifa çağrısı yaptı.' : 'Rapor hükümetin adımlarını yeterli buldu.', it.bad ? 'scandal' : 'boost');
  }
  for (const it of g.bills) if (it.status === 'imza' && g.q - it.q >= 3) { it.status = 'düştü'; }
}

// ---------- vaat projeleri ----------
function proposePromiseLaw(st, idx, choices) {
  const g = st.gov, p = g.projects[idx]; if (!p || p.status !== 'bekliyor' || !p.needsLaw) return null;
  if (g.lawsThisQ >= 2) return { error: 'Bu çeyrekte meclise en fazla 2 kanun teklifi gönderebilirsin.' };
  const d = E.PROMISE_BY_ID[p.id];
  g.lawsThisQ++;
  const v = vote(st, { kind: 'promise', title: d.t, lean: d.lean || 0, pop: 0.5 }, choices);
  if (v.passed) { p.status = 'yapimda'; p.progress = 0; }
  else p.failed = (p.failed || 0) + 1;
  computeDeficit(st);
  return v;
}
function startLocal(st, idx) {
  const g = st.gov, p = g.projects[idx]; if (!p || p.status !== 'bekliyor' || p.needsLaw) return false;
  p.status = 'yapimda'; p.progress = 0; computeDeficit(st); return true;
}
function cancelProject(st, idx) {
  const g = st.gov, p = g.projects[idx]; if (!p || p.status === 'tamam' || p.status === 'iptal') return false;
  p.status = 'iptal'; g.approval -= 1.5;
  if (p.prov != null) g.provSat[p.prov] -= 10;
  news(st, `Vaat iptal edildi: ${E.PROMISE_BY_ID[p.id].t}`, 'Muhalefet "sözünüzü tutmadınız" diyerek hükümeti eleştirdi.', 'scandal');
  computeDeficit(st); return true;
}
function applyFx(st, fx, sign) {
  const g = st.gov, e = g.econ; sign = sign || 1;
  if (!fx) return;
  if (fx.infl) e.infl += fx.infl * sign;
  if (fx.conf) e.conf += fx.conf * sign;
  if (fx.inflTarget) e.inflTarget += fx.inflTarget;
  if (fx.appr) g.mods.appr += fx.appr * sign;
  if (fx.growth) g.mods.growth += fx.growth * sign;
  if (fx.unemp) g.mods.unemp += fx.unemp * sign;
  if (fx.revenue) g.mods.revenue += fx.revenue * sign;
  if (fx.spendCut) g.mods.spendCut += fx.spendCut * sign;
  if (fx.oneOff) g.mods.oneOff += fx.oneOff;
  if (fx.threshold) st.threshold = fx.threshold;
  if (fx.provSat) g.provSat = g.provSat.map(v => clamp(v + fx.provSat, 2, 98));
  if (fx.rel) for (const k in fx.rel) g.relations[k] = clamp(g.relations[k] + fx.rel[k], 0, 100);
}
function proposeReform(st, id, choices) {
  const g = st.gov, rf = REFORMS.find(x => x.id === id); if (!rf || g.reformsDone.includes(id)) return null;
  if (g.lawsThisQ >= 2) return { error: 'Bu çeyrekte meclise en fazla 2 kanun teklifi gönderebilirsin.' };
  g.lawsThisQ++;
  const v = vote(st, { kind: 'reform', title: rf.t, lean: rf.lean, pop: rf.pop }, choices);
  if (v.passed) { g.reformsDone.push(id); applyFx(st, rf.fx); computeDeficit(st); }
  return v;
}
function proposeBudget(st, choices) {
  const g = st.gov; if (g.budgetPassed) return null;
  const e = g.econ;
  const pop = 0.2 - Math.max(0, e.deficit - 4) * 0.15 + (g.spend.sosyal - 1) * 1.5 - (g.tax.gelir + g.tax.kdv) * 0.1;
  const v = vote(st, { kind: 'budget', title: `${START_YEAR + Math.floor((g.q - 1) / 4)} yılı bütçe kanunu`, lean: 0, pop }, choices);
  if (v.passed) { g.budgetPassed = true; g.crisis = null; }
  else { g.budgetFails++; g.approval -= 5; e.conf -= 8; g.crisis = 'butce'; }
  return v;
}

// ---------- dış politika ----------
function diplomacy(st, cid, action, choices, opts) {
  const g = st.gov, c = COUNTRIES.find(x => x.id === cid); if (!c) return { ok: false, msg: 'Ülke yok.' };
  const comp = g.ministers.disisleri ? g.ministers.disisleri.comp : 0.5;
  const rel = g.relations[cid];
  if (action === 'ziyaret') {
    if (g.dp < 1) return { ok: false, msg: 'Diplomasi puanın kalmadı.' };
    g.dp -= 1; g.relations[cid] = clamp(rel + 4 + comp * 6, 0, 100);
    return { ok: true, msg: `${c.n} ile resmi ziyaret. İlişkiler +${Math.round(4 + comp * 6)}.` };
  }
  if (action === 'sert') {
    if (g.dp < 1) return { ok: false, msg: 'Diplomasi puanın kalmadı.' };
    g.dp -= 1; g.relations[cid] = clamp(rel - 12, 0, 100); g.mods.appr += 0.6; g.econ.conf -= 2;
    news(st, `Hükümetten ${c.n}'ye sert mesaj`, 'İçeride alkış aldı, piyasalar tedirgin.', 'event');
    return { ok: true, msg: `${c.n}'ye sert açıklama yapıldı.` };
  }
  const D = DEALS[action]; if (!D || !c.deals.includes(action)) return { ok: false, msg: 'Bu ülkeyle bu anlaşma yapılamaz.' };
  if (g.deals.some(x => x.c === cid && x.k === action)) return { ok: false, msg: 'Bu anlaşma zaten var.' };
  if (g.dp < D.dp) return { ok: false, msg: 'Diplomasi puanın yetmiyor.' };
  g.dp -= D.dp;
  const pAccept = clamp(0.15 + (rel - D.need) * 0.03 + comp * 0.35, 0.03, 0.95);
  if (R(st) > pAccept) {
    g.relations[cid] = clamp(rel - 2, 0, 100);
    news(st, `${c.n} ${D.t.toLowerCase()} teklifini reddetti`, `İlişkiler yeterince güçlü değil (${Math.round(rel)}/100).`, 'scandal');
    return { ok: false, msg: `${c.n} teklifi reddetti. İlişkiyi önce ziyaretlerle geliştir.`, rejected: true };
  }
  if (opts && opts.offerOnly) return { ok: true, accepted: true, msg: `${c.n} teklifi kabul etti. Anlaşma meclis onayına gidiyor.` };
  return dealRatify(st, cid, action, choices);
}
function dealRatify(st, cid, action, choices) {
  const g = st.gov, c = COUNTRIES.find(x => x.id === cid), D = DEALS[action];
  const v = vote(st, { kind: 'deal', title: `${c.n} ile ${D.t.toLowerCase()}`, lean: 0, pop: 0.6 }, choices);
  if (v.passed) { g.deals.push({ c: cid, k: action, q: g.q }); applyFx(st, D.fx); g.relations[cid] = clamp(g.relations[cid] + 8, 0, 100); }
  return { ok: v.passed, msg: v.passed ? `${c.n} ile ${D.t.toLowerCase()} imzalandı ve meclisten geçti.` : 'Anlaşma meclisten geçemedi.', vote: v };
}

// ---------- muhalefet ----------
function oppositionMove(st, kind, partyId, choices) {
  const g = st.gov;
  if (kind === 'gensoru') {
    const v = vote(st, { kind: 'gensoru', title: `Hazine ve Maliye Bakanı ${g.ministers.hazine ? g.ministers.hazine.name : ''} hakkında gensoru` }, choices);
    if (v.passed && g.ministers.hazine) {
      const old = g.ministers.hazine; g.ministers.hazine = null;
      if (st.parties[g.president].human) news(st, `${old.name} düşürüldü`, 'Yeni bir Hazine ve Maliye Bakanı ataman gerekiyor.', 'scandal');
      else autoMinisters(st);
      g.approval -= 3;
    }
    return v;
  }
  if (kind === 'erken') {
    const v = vote(st, { kind: 'erken', title: 'Seçimlerin yenilenmesi önergesi' }, choices);
    if (v.passed) { g.early = true; g.ended = true; }
    return v;
  }
  if (kind === 'elestiri') {
    g.approval -= 1.2 + R(st);
    const me = st.parties[partyId]; me.momentum += 0.06;
    news(st, `${me.short}: "Hükümet halkı enflasyona ezdirdi"`, `Muhalefet lideri ${me.leader} hükümeti sert sözlerle eleştirdi.`, 'event');
    return { passed: true };
  }
  if (kind === 'koalisyon-cik') {
    const me = st.parties[partyId];
    g.parties = g.parties.filter(j => j !== me.id);
    news(st, `${me.short} koalisyondan çekildi`, `Hükümet ${seatsOf(st, g.parties)} sandalyeyle azınlığa düştü.`, 'scandal');
    g.approval -= 3; g.econ.conf -= 6;
    return { passed: true };
  }
}
function earlyElectionByPresident(st) { st.gov.early = true; st.gov.ended = true; news(st, 'Cumhurbaşkanı seçimleri yeniledi', 'Ülke erken seçime gidiyor.', 'event'); }

// ---------- bot hükümet ----------
function botGovern(st) {
  const g = st.gov, e = g.econ;
  if (e.infl > 30 && e.rate - e.infl < 5) e.rate = clamp(e.rate + 2 + R(st) * 2, 5, 80);
  else if (e.infl < 20 && e.rate - e.infl > 8) e.rate = clamp(e.rate - 2, 5, 80);
  if (g.q % 4 === 1 && !g.budgetPassed) proposeBudget(st);
  g.projects.forEach((p, i) => {
    if (p.status !== 'bekliyor' || e.deficit > 5.5) return;
    if (p.needsLaw) { if (g.lawsThisQ < 2 && R(st) < 0.5) proposePromiseLaw(st, i); }
    else if (R(st) < 0.6) startLocal(st, i);
    computeDeficit(st);
  });
  if (R(st) < 0.4) { const c = COUNTRIES[Math.floor(R(st) * COUNTRIES.length)]; diplomacy(st, c.id, 'ziyaret'); }
}
function botOpposition(st) {
  const g = st.gov;
  const opp = st.parties.filter(p => !p.human && !p.independent && !p.dissolved && !g.parties.includes(p.id) && st.result.seats[p.id] > 0);
  if (!opp.length) return;
  const loud = opp[Math.floor(R(st) * opp.length)];
  if (g.approval < 45) news(st, `${loud.short} lideri ${loud.leader}: "Bu hükümet ülkeyi yönetemiyor"`, `Enflasyon %${g.econ.infl.toFixed(0)}, işsizlik %${g.econ.unemp.toFixed(1)}.`, 'event');
  const oppSeats = st.parties.filter(p => !g.parties.includes(p.id)).reduce((a, p) => a + st.result.seats[p.id], 0);
  if (g.approval < 38 && g.ministers.hazine && R(st) < 0.35 && oppSeats > 250) oppositionMove(st, 'gensoru', loud.id);
  if (g.approval < 30 && oppSeats >= 300 && R(st) < 0.3 && g.q > 4) oppositionMove(st, 'erken', loud.id);
}

// ---------- çeyrek sonu ----------
const GEVENTS = [
  { t: 'Küresel petrol fiyatları fırladı', d: 'Enerji faturası kabardı.', fx: { infl: 3, growth: -0.3 } },
  { t: 'Doğu Anadolu\'da 6,1 büyüklüğünde deprem', d: 'Yaralar sarılıyor, bütçeye ek yük geldi.', fx: { oneOff: -0.4, appr: -1 } },
  { t: 'İhracat rekor kırdı', d: 'Sanayici mutlu, kur sakin.', fx: { growth: 0.3, conf: 3 } },
  { t: 'Küresel faiz artışı', d: 'Gelişmekte olan piyasalardan para çıkıyor.', fx: { conf: -6 } },
  { t: 'Turizmde rekor sezon', d: 'Döviz girişi arttı.', fx: { growth: 0.2, conf: 2 } },
  { t: 'Kuraklık hasadı vurdu', d: 'Gıda fiyatları yükseliyor.', fx: { infl: 2 } },
  { t: 'Hükümette rüşvet iddiası', d: 'Muhalefet istifa çağrısı yaptı.', fx: { appr: -3, conf: -3 } },
];
function snapshot(st) { const e = st.gov.econ; return { q: st.gov.q, infl: e.infl, unemp: e.unemp, growth: e.growth, deficit: e.deficit, approval: st.gov.approval, rate: e.rate, debt: e.debt, fx: e.fx }; }

function endQuarter(st) {
  const g = st.gov, e = g.econ;
  const presHuman = st.parties[g.president].human;
  if (!presHuman) botGovern(st);
  if (!g.ministers.hazine || !g.ministers.disisleri) autoMinisters(st);
  computeDeficit(st);

  // olay
  let ev = null;
  if (R(st) < 0.45) { ev = GEVENTS[Math.floor(R(st) * GEVENTS.length)]; }
  const evfx = ev ? ev.fx : {};
  if (ev) news(st, ev.t, ev.d, 'event');

  // ekonomi
  const hz = g.ministers.hazine ? g.ministers.hazine.comp : 0.4;
  const real = e.rate - e.infl;
  const dealGrowth = g.mods.growth;
  const target = 4 + 0.35 * (e.deficit - 3.5) - 0.06 * real + 0.04 * (e.conf - 50) + 0.8 * (g.spend.altyapi - 1) - 0.25 * g.tax.kurumlar - 0.12 * g.tax.kdv - 0.07 * Math.max(0, e.infl - 35) - 0.08 * Math.max(0, 35 - e.conf) + dealGrowth + (evfx.growth || 0) + G(st) * 0.4;
  e.growth = clamp(0.55 * e.growth + 0.45 * target, -8, 12);
  const fxDep = Math.max(-2, e.infl / 4 * 0.9 - 0.35 * real / 4 - 0.035 * (e.conf - 50) + 0.4 * Math.max(0, e.deficit - 4) - (hz - 0.5) * 1.5 + G(st) * 0.8);
  e.fx *= 1 + fxDep / 100;
  let infl = 0.7 * e.infl + 0.3 * (e.inflTarget + 3.5 * fxDep) + 0.5 * (e.growth - 4) + 0.5 * g.tax.kdv + 0.35 * (e.deficit - 3.5) + (evfx.infl || 0);
  e.infl = clamp(infl, 1.5, 150);
  e.unemp = clamp(e.unemp - 0.12 * (e.growth - 4) + g.mods.unemp * 0.25 + G(st) * 0.12, 3, 28);
  if (g.mods.unemp) g.mods.unemp *= 0.75;
  e.debt = clamp(e.debt * (1 - (e.growth + Math.min(e.infl, 50)) / 400) + e.deficit / 4 + e.debt * 0.45 * Math.max(0, fxDep) / 100, 5, 200);
  e.gdp *= 1 + (e.growth + e.infl) / 400;
  e.conf = clamp(e.conf + 0.15 * (50 - e.conf) - 1.2 * Math.max(0, e.deficit - 3.5) + (real > 0 ? 1.5 : -2.5) + (hz - 0.6) * 4 + (avgRel(g) - 55) * 0.05 + (evfx.conf || 0) + (g.crisis ? -4 : 0), 0, 100);
  if (evfx.appr) g.mods.appr += evfx.appr;
  if (evfx.oneOff) g.mods.oneOff += evfx.oneOff;

  // projeler
  const done = [];
  for (const p of g.projects) if (p.status === 'yapimda') {
    p.progress++;
    if (p.progress >= p.dur) {
      p.status = 'tamam'; done.push(p);
      const d = E.PROMISE_BY_ID[p.id];
      applyFx(st, PROMISE_FX[p.id]);
      if (p.prov != null) { g.provSat[p.prov] += 12 * d.e; for (const n of st.provs[p.prov].nb) g.provSat[n] += 3; }
      else st.provs.forEach((q, i) => { g.provSat[i] += q.need[d.i] * 40 * d.e; });
      g.mods.appr += d.s === 'N' ? 1 : 0.15;
    }
  }
  if (done.length) news(st, `${done.length} vaat tamamlandı`, done.map(p => (p.prov != null ? st.provs[p.prov].name + ': ' : '') + E.PROMISE_BY_ID[p.id].t).slice(0, 4).join(' · '), 'boost');

  // onay
  const waiting = g.projects.filter(p => p.status === 'bekliyor').length;
  const broken = g.projects.filter(p => p.status === 'iptal').length;
  const target2 = 56 - 0.55 * Math.max(0, e.infl - 10) - 2 * Math.max(0, e.unemp - 8) + 1.2 * (e.growth - 3)
    - 1.6 * (Math.max(0, g.tax.gelir) + Math.max(0, g.tax.kdv)) + 1.2 * (-Math.min(0, g.tax.gelir) - Math.min(0, g.tax.kdv))
    + 8 * (g.spend.sosyal - 1) + 5 * (g.spend.egitim - 1) + 5 * (g.spend.saglik - 1) + 4 * (g.spend.maas - 1)
    - (g.q > 6 ? 0.5 * waiting : 0) - broken * 0.8 + g.mods.appr + g.honeymoon - (g.crisis ? 6 : 0);
  g.approval = clamp(0.65 * g.approval + 0.35 * target2 + G(st) * 1.2, 5, 92);
  g.honeymoon *= 0.7; g.mods.appr *= 0.92;
  // il memnuniyeti
  g.provSat = g.provSat.map((v, i) => { const q = st.provs[i]; const local = (g.spend.egitim - 1) * q.need.egitim * 60 + (g.spend.saglik - 1) * q.need.saglik * 60 + (g.spend.altyapi - 1) * (q.need.ulasim + q.need.konut) * 40; return clamp(0.8 * v + 0.2 * (g.approval + local + (v - g.approval) * 0.9), 2, 98); });

  // ilişkiler
  for (const k in g.relations) g.relations[k] = clamp(g.relations[k] + (50 - g.relations[k]) * 0.03 + G(st) * 1.5, 0, 100);
  const cold = COUNTRIES.find(c => g.relations[c.id] < 30 && R(st) < 0.3);
  if (cold) { e.growth -= 0.3; e.conf -= 3; news(st, `${cold.n} Türk mallarına ek gümrük vergisi koydu`, 'Gerilen ilişkiler ihracatı vurdu.', 'scandal'); }

  botOpposition(st);
  // koalisyon ortağı (bot) huzursuzluğu
  const partner = g.parties.find(j => j !== g.president && !st.parties[j].human);
  if (partner != null && g.approval < 28 && R(st) < 0.2) {
    g.parties = g.parties.filter(j => j !== partner);
    news(st, `${st.parties[partner].short} koalisyondan çekildi`, 'Hükümet meclis çoğunluğunu kaybetti.', 'scandal');
    e.conf -= 6;
  }

  g.hist.push(snapshot(st));
  // yıl sonu raporu
  if (g.q % 4 === 0) {
    const a = g.hist[Math.max(0, g.hist.length - 5)], b = g.hist[g.hist.length - 1];
    const kept = g.projects.filter(p => p.status === 'tamam').length;
    g.lastReport = { year: START_YEAR + Math.floor((g.q - 1) / 4), from: a, to: b, kept, total: g.projects.length, approval: g.approval };
    g.reports.push(g.lastReport);
    news(st, `${g.lastReport.year} yıl sonu raporu`, `Enflasyon %${a.infl.toFixed(1)} → %${b.infl.toFixed(1)}, işsizlik %${b.unemp.toFixed(1)}, büyüme %${b.growth.toFixed(1)}. ${kept}/${g.projects.length} vaat tutuldu.`, 'poll');
  } else g.lastReport = null;

  processMotions(st);
  // yerel seçimler (dönem ortası) ve referandum
  g.lastLocal = null; g.lastRefRes = null;
  if (!g.localDone && g.maxQ >= 8 && g.q === Math.floor(g.maxQ / 2)) g.lastLocal = runLocalElections(st);
  if (g.referendum && g.referendum.q === g.q) g.lastRefRes = resolveReferendum(st);
  // çeyrek ilerle
  g.q++; g.lawsThisQ = 0; g.label = quarterLabel(Math.min(g.q, g.maxQ));
  g.dp = 2 + Math.round((g.ministers.disisleri ? g.ministers.disisleri.comp : 0.5) * 2);
  g.mods.oneOff *= 0.3;
  if (g.q % 4 === 1) { g.budgetPassed = false; }
  computeDeficit(st);
  if (g.q > g.maxQ) g.ended = true;
  if (g.ended) return { ended: true };
  return { ended: false };
}
// ---------- anayasa ve referandum ----------
function proposeConstitution(st, id, choices) {
  const g = st.gov, a = CONST_REFORMS.find(x => x.id === id);
  if (!a || g.constDone.includes(id) || g.referendum) return null;
  const v = vote(st, { kind: 'anayasa', title: a.t, lean: 0, pop: 0.2 }, choices);
  if (v.yes >= 400) { g.constDone.push(id); applyFx(st, a.fx); v.note = '400 ve üzeri oyla doğrudan kabul edildi.'; news(st, 'Anayasa değişikliği doğrudan kabul edildi', a.t, 'boost'); }
  else if (v.yes >= 360) {
    g.referendum = { id, title: a.t, q: g.q + 1, stances: {} };
    for (const p of st.parties) if (st.result.seats[p.id] > 0 && !p.human) g.referendum.stances[p.id] = g.parties.includes(p.id) ? 'evet' : (g.approval > 52 && R(st) < 0.5 ? 'evet' : 'hayir');
    v.note = '360-399 arası oy: halk oylamasına gidiyor.'; v.passed = true;
    news(st, 'Türkiye referanduma gidiyor', `${a.t} gelecek çeyrek sonunda halkın oyuna sunulacak.`, 'event');
  } else v.note = '360 oyun altında kaldı, teklif düştü.';
  return v;
}
function setRefStance(st, pid, s) { const g = st.gov; if (!g || !g.referendum || !st.result.seats[pid]) return false; g.referendum.stances[pid] = s === 'evet' ? 'evet' : 'hayir'; return true; }
function resolveReferendum(st) {
  const g = st.gov, ref = g.referendum; if (!ref) return null;
  const sh = st.polls ? st.polls.shown : st.parties.map(() => 1 / st.parties.length);
  let yes = 0.5 + (g.approval - 50) * 0.004 + G(st) * 0.03;
  for (const p of st.parties) { const s = ref.stances[p.id]; if (s) yes += (s === 'evet' ? 1 : -1) * (st.result.natShare[p.id] || sh[p.id] || 0) * 0.3; }
  yes = clamp(yes, 0.2, 0.8);
  const passed = yes > 0.5; const a = CONST_REFORMS.find(x => x.id === ref.id);
  if (passed) { g.constDone.push(ref.id); applyFx(st, a.fx); }
  g.approval += (g.parties.some(j => ref.stances[j] === 'evet') ? (passed ? 3 : -4) : 0);
  const res = { title: ref.title, yes, passed, stances: ref.stances };
  news(st, `Referandum sonucu: %${(yes * 100).toFixed(1)} evet`, passed ? `${ref.title} kabul edildi.` : `${ref.title} reddedildi.`, passed ? 'boost' : 'scandal');
  g.referendum = null; g.lastRef = res;
  return res;
}
// ---------- yerel seçimler ----------
function runLocalElections(st) {
  const g = st.gov; const n = st.provs.length;
  const noiseBase = st.parties.map(p => (g.parties.includes(p.id) ? (g.approval - 50) * 0.025 : 0));
  const winners = [], shares = [];
  for (let i = 0; i < n; i++) {
    const noise = st.parties.map((p, j) => noiseBase[j] + (g.parties.includes(j) ? (g.provSat[i] - g.approval) * 0.02 : 0) + G(st) * 0.12);
    const s = E.sharesFor(st, i, null, noise);
    const w = s.indexOf(Math.max(...s)); winners.push(w); shares.push(Math.round(s[w] * 1000) / 1000);
  }
  const count = {}; winners.forEach(w => count[w] = (count[w] || 0) + 1);
  for (const p of st.parties) { if (!p.provBonus) p.provBonus = new Array(n).fill(0); }
  winners.forEach((w, i) => { st.parties[w].provBonus[i] += 0.12; });
  const big = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya'].map(k => st.provs.findIndex(p => p.key === k || p.name === k)).filter(i => i >= 0);
  const govBig = big.filter(i => g.parties.includes(winners[i])).length;
  g.approval += govBig >= 3 ? 2 : -2;
  const order = Object.entries(count).sort((a, b) => b[1] - a[1]);
  g.localDone = true;
  st.local = { q: g.q, winners, shares, count };
  news(st, `Yerel seçimler: ${order.map(([j, c]) => st.parties[j].short + ' ' + c + ' il').slice(0, 4).join(', ')}`, `Büyükşehirlerin ${govBig}/${big.length} tanesini hükümet partileri kazandı.`, 'event');
  return st.local;
}
// ---------- yapay zeka diplomasisi ----------
function negotiationPrompt(st, cid, text) {
  const g = st.gov, c = COUNTRIES.find(x => x.id === cid); if (!c) return null;
  const e = g.econ; const rel = Math.round(g.relations[cid]);
  const have = g.deals.filter(d => d.c === cid).map(d => DEALS[d.k].t).join(', ') || 'yok';
  const avail = c.deals.filter(k => !g.deals.some(d => d.c === cid && d.k === k)).map(k => `${k} (${DEALS[k].t}, gereken ilişki ${DEALS[k].need})`).join('; ') || 'yok';
  const system = `Sen bir strateji oyununda ${c.n} hükümetinin müzakere heyetisin ve Türkiye'nin temsilcisiyle konuşuyorsun. Üslubun: ${c.voice}. Çıkarların: ${c.wants}.
Türkiye ile ilişki puanı: ${rel}/100. Mevcut anlaşmalar: ${have}. Masadaki olası anlaşmalar: ${avail}.
Türkiye'nin durumu: enflasyon %${e.infl.toFixed(0)}, büyüme %${e.growth.toFixed(1)}, kur ${e.fx.toFixed(0)} TL, piyasa güveni ${e.conf.toFixed(0)}/100.
Kurallar: Gerçek kişilerin adını kullanma, kendini sadece "${c.n} heyeti" olarak tanıt. Kendi çıkarını koru, ilişki puanı düşükse kolay ikna olma, karşılık iste. Hakaret ya da oyun dışı taleplere nazikçe ama kısa cevap ver ve ilişkiyi düşür. Sadece listedeki anlaşmaları kabul edebilirsin.
Cevabını SADECE şu JSON biçiminde ver, başka hiçbir şey yazma:
{"reply":"en fazla 3 cümlelik Türkçe cevabın","decision":"accept|reject|counter|talk","deal":"ticaret|enerji|yatirim|vize|null","relation_change":-8 ile 8 arası tam sayı}`;
  const hist = (g.talks[cid] || []).slice(-6).map(m => ({ role: m.from === 'tr' ? 'user' : 'assistant', content: m.from === 'tr' ? m.text : JSON.stringify({ reply: m.text }) }));
  return { messages: [{ role: 'system', content: system }, ...hist, { role: 'user', content: text }] };
}
function parseNegotiation(raw) {
  if (raw && typeof raw === 'object' && raw.reply) return raw;
  const s = String(raw || ''); const m = s.match(/\{[\s\S]*\}/);
  try { const j = JSON.parse(m ? m[0] : s); if (j && j.reply) return j; } catch {}
  return s.trim() ? { reply: s.trim().slice(0, 400), decision: 'talk', deal: null, relation_change: 0 } : null;
}
function fallbackNegotiation(st, cid, text) {
  const g = st.gov, c = COUNTRIES.find(x => x.id === cid), rel = g.relations[cid];
  const t = String(text).toLocaleLowerCase('tr-TR');
  const want = c.deals.find(k => ({ ticaret: /ticaret|gümrük|ihracat|serbest/, enerji: /enerji|gaz|petrol|elektrik|boru/, yatirim: /yatırım|fon|sermaye|altyapı/, vize: /vize|seyahat|pasaport/ })[k].test(t));
  const rude = /aptal|salak|tehdit|savaş|yok edece/.test(t);
  if (rude) return { reply: `${c.n} heyeti bu üslubu kabul edilemez buluyor. Görüşmeye ara veriyoruz.`, decision: 'reject', deal: null, relation_change: -6 };
  if (!want) return { reply: `${c.n} heyeti olarak iyi niyetinizi not ettik. Somut bir teklifiniz varsa (ticaret, enerji, yatırım) masaya koyun.`, decision: 'talk', deal: null, relation_change: 2 };
  const has = g.deals.some(d => d.c === cid && d.k === want);
  if (has) return { reply: `Bu konuda zaten bir anlaşmamız var. Başka bir alanda iş birliği konuşabiliriz.`, decision: 'talk', deal: null, relation_change: 1 };
  const need = DEALS[want].need;
  if (rel >= need) return { reply: `${DEALS[want].t} teklifinizi olumlu karşılıyoruz. Meclisiniz onaylarsa imzaya hazırız.`, decision: 'accept', deal: want, relation_change: 3 };
  if (rel >= need - 12) return { reply: `Teklif ilginç ama karşılığında daha fazlasını bekliyoruz: ${c.wants.split(',')[0]}. Bir adım atarsanız tekrar konuşalım.`, decision: 'counter', deal: null, relation_change: 2 };
  return { reply: `İlişkilerimiz bu seviyede bir anlaşma için henüz yeterli değil. Önce güven inşa etmeliyiz.`, decision: 'reject', deal: null, relation_change: 0 };
}
function applyNegotiation(st, cid, res) {
  const g = st.gov, c = COUNTRIES.find(x => x.id === cid);
  const delta = clamp(Math.round(+res.relation_change || 0), -8, 8);
  g.relations[cid] = clamp(g.relations[cid] + delta, 0, 100);
  const reply = String(res.reply || '').replace(/[<>]/g, '').slice(0, 500);
  (g.talks[cid] = g.talks[cid] || []).push({ from: cid, text: reply, delta });
  if (g.talks[cid].length > 14) g.talks[cid].splice(0, g.talks[cid].length - 14);
  let deal = null;
  if (res.decision === 'accept' && res.deal && c.deals.includes(res.deal) && !g.deals.some(d => d.c === cid && d.k === res.deal) && g.relations[cid] >= DEALS[res.deal].need - 15) deal = res.deal;
  return { reply, delta, deal };
}
function avgRel(g) { const v = Object.values(g.relations); return v.reduce((a, b) => a + b, 0) / v.length; }

// dönem sonu: performansı bir sonraki seçime taşı
function closeTerm(st) {
  const g = st.gov;
  const n = st.provs.length;
  for (const p of st.parties) {
    if (!p.provBonus) p.provBonus = new Array(n).fill(0);
    const inGov = g.parties.includes(p.id) || p.id === g.president;
    p.provBonus = p.provBonus.map((v, i) => 0.4 * v + (inGov ? (g.provSat[i] - 50) * 0.035 : (50 - g.approval) * 0.012));
    if (inGov) p.base += (g.approval - 50) * 0.01;
  }
  const kept = g.projects.filter(x => x.status === 'tamam').length;
  st.lastTerm = { approval: g.approval, kept, total: g.projects.length, early: g.early, q: g.q, president: g.president, parties: g.parties.slice() };
  st.history = st.history || []; st.history.push(st.lastTerm);
  st.gov = null;
  E.newCampaign(st, g.early ? 6 : 8);
}

const API = { inquiryVote, MP_BILLS, SIG_NEED, Q_TARGETS, INQ_TOPICS, distributeMPs, mpLeave, mpJoin, seatTotal, mpBillPropose, mpBillSign, mpBillVote, sigTotal, askQuestion, answerQuestion, targetUid, startInquiry, TERM_QUARTERS, SPEND, TAXES, REFORMS, CONST_REFORMS, COUNTRIES, DEALS, proposeConstitution, setRefStance, resolveReferendum, runLocalElections, negotiationPrompt, parseNegotiation, fallbackNegotiation, applyNegotiation, quarterLabel, formGovernment, start, appointMinister, replaceMinister,
  setBudget, computeDeficit, proposePromiseLaw, dealRatify, autoMinisters, playerCands, startLocal, cancelProject, proposeReform, proposeBudget, diplomacy, oppositionMove,
  earlyElectionByPresident, endQuarter, closeTerm, isGov, seatsOf };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Gov = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
