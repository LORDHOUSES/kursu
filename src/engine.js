/* KÜRSÜ — seçim motoru (saf JS, DOM yok). Sunucuda (Durable Object) ve tarayıcıda (antrenman modu) aynı kod çalışır. */
(function (root) {
'use strict';
const Mod = (typeof module !== 'undefined' && module.exports) ? require('./mod.js') : root.Mod;

const ISSUES = ['ekonomi','istihdam','konut','ulasim','saglik','egitim','tarim','guvenlik','cevre','deprem','turizm'];
const ISSUE_LABEL = { ekonomi:'Ekonomi', istihdam:'İstihdam', konut:'Konut', ulasim:'Ulaşım', saglik:'Sağlık', egitim:'Eğitim', tarim:'Tarım', guvenlik:'Güvenlik', cevre:'Çevre', deprem:'Deprem', turizm:'Turizm' };
const REGION_LABEL = { MAR:'Marmara', EGE:'Ege', AKD:'Akdeniz', IC:'İç Anadolu', KAR:'Karadeniz', DOG:'Doğu Anadolu', GDA:'Güneydoğu Anadolu' };

const FISCAL_SPACE = 1500;      // milyar ₺ — inandırıcı vaat bütçesi
const TOTAL_SEATS = 600;
const THRESHOLD = 0.07;
const AP_PER_TURN = 10;
const BOT_AP = 8;
const CAMPAIGN_WEEKS = 8;
const MAX_PARTIES = 14;
const PARTY_COLORS = ['#ff7a45','#e9c46a','#00c2c7','#ff5fa2','#8bd450','#6c7bff','#f2f2f2','#c08457','#ff9f1c','#5ad1ff','#d96bff','#b5e48c','#9aa1b2','#f28482'];

const PROMISES = [
  { id:'n1',  s:'N', t:'Asgari ücrete büyük zam',            i:'ekonomi',  e:1.0, c:450, lean:-0.6 },
  { id:'n2',  s:'N', t:'Emekli ikramiyesini artırma',        i:'ekonomi',  e:0.7, c:250, lean:-0.3 },
  { id:'n3',  s:'N', t:'Gelir vergisinde indirim',           i:'ekonomi',  e:0.7, c:300, lean:0.6 },
  { id:'n15', s:'N', t:'Enflasyonla sıkı mücadele',          i:'ekonomi',  e:0.6, c:0,   lean:0.7 },
  { id:'n4',  s:'N', t:'Gençlere 1 milyon istihdam',         i:'istihdam', e:1.0, c:280, lean:-0.2 },
  { id:'n5',  s:'N', t:'Ücretsiz üniversite ve yurt',        i:'egitim',   e:0.9, c:120, lean:-0.5 },
  { id:'n6',  s:'N', t:'Öğretmen ataması ve yeni okullar',   i:'egitim',   e:0.8, c:150, lean:-0.1 },
  { id:'n7',  s:'N', t:'Sağlıkta katkı payını kaldırma',     i:'saglik',   e:0.9, c:90,  lean:-0.4 },
  { id:'n8',  s:'N', t:'Çiftçiye mazot ve gübre desteği',    i:'tarim',    e:1.0, c:110, lean:-0.1 },
  { id:'n9',  s:'N', t:'Deprem ve kentsel dönüşüm seferberliği', i:'deprem', e:1.2, c:400, lean:0 },
  { id:'n10', s:'N', t:'500 bin sosyal konut',               i:'konut',    e:1.1, c:350, lean:-0.3 },
  { id:'n11', s:'N', t:'Hızlı tren ağını büyütme',           i:'ulasim',   e:0.8, c:260, lean:0.1 },
  { id:'n12', s:'N', t:'Güvenlik ve emniyet reformu',        i:'guvenlik', e:0.8, c:70,  lean:0.3 },
  { id:'n13', s:'N', t:'Sıfır atık ve temiz enerji',         i:'cevre',    e:0.8, c:140, lean:-0.3 },
  { id:'n14', s:'N', t:'Turizme vergi teşviki',              i:'turizm',   e:0.8, c:60,  lean:0.4 },
  { id:'l1',  s:'L', t:'Metro / raylı sistem',               i:'ulasim',   e:1.4, c:45 },
  { id:'l2',  s:'L', t:'Şehir hastanesi',                    i:'saglik',   e:1.3, c:25 },
  { id:'l3',  s:'L', t:'Yeni üniversite kampüsü',            i:'egitim',   e:1.1, c:12 },
  { id:'l4',  s:'L', t:'Organize sanayi bölgesi',            i:'istihdam', e:1.3, c:20 },
  { id:'l5',  s:'L', t:'Sosyal konut projesi',               i:'konut',    e:1.3, c:30 },
  { id:'l6',  s:'L', t:'Baraj ve sulama projesi',            i:'tarim',    e:1.3, c:18 },
  { id:'l7',  s:'L', t:'Deprem dönüşüm projesi',             i:'deprem',   e:1.5, c:35 },
  { id:'l8',  s:'L', t:'Turizm yatırım bölgesi',             i:'turizm',   e:1.2, c:15 },
  { id:'l9',  s:'L', t:'Yeni otoyol ve havalimanı',          i:'ulasim',   e:1.0, c:30 },
  { id:'l10', s:'L', t:'Doğa koruma alanı',                  i:'cevre',    e:1.0, c:5 },
];
const PROMISE_BY_ID = Object.fromEntries(PROMISES.map(p => [p.id, p]));

const ACTIONS = {
  miting: { ap:3, label:'Miting' },
  saha:   { ap:1, label:'Saha çalışması' },
  reklam: { ap:4, label:'Bölgesel reklam' },
  tv:     { ap:5, label:'Ulusal TV programı' },
  vaat:   { ap:2, label:'Vaat' },
};

const BOT_PARTIES = [
  { name:'Halkın Sesi Partisi',        short:'HSP', color:'#e5484d', leaderName:'Selin Arıkan',  econ:-0.55, soc:-0.30, charisma:0.62, base:0.55 },
  { name:'Millet ve Kalkınma Partisi', short:'MKP', color:'#f5a524', leaderName:'Kemal Doğanay', econ:0.30,  soc:0.55,  charisma:0.70, base:0.65 },
  { name:'Yeni Yol Partisi',           short:'YYP', color:'#3e8ef7', leaderName:'Deniz Yalçın',  econ:0.60,  soc:-0.20, charisma:0.55, base:0.35 },
  { name:'Vatan Birliği Partisi',      short:'VBP', color:'#a26bf5', leaderName:'Orhan Tekeli',  econ:0.10,  soc:0.45,  charisma:0.50, base:0.20 },
  { name:'Yeşil Gelecek Partisi',      short:'YGP', color:'#2fbf71', leaderName:'Ece Karataş',   econ:-0.35, soc:-0.65, charisma:0.48, base:-0.10 },
];

const EVENTS = [
  { t:'Kur şoku: dolar bir haftada %12 yükseldi', d:'Seçmenin gündemi ekonomiye kaydı.', sal:{ ekonomi:1.6, istihdam:1.2 } },
  { t:'Marmara\'da 5,2 büyüklüğünde deprem', d:'Can kaybı yok ama deprem hazırlığı yeniden gündemde.', sal:{ deprem:2.0, konut:1.3 } },
  { t:'Kira artışları rekor kırdı', d:'Büyükşehirlerde konut krizi tartışılıyor.', sal:{ konut:1.8 } },
  { t:'Gençlerde işsizlik %20\'yi aştı', d:'Üniversite mezunları iş bulamıyor.', sal:{ istihdam:1.7, egitim:1.2 } },
  { t:'Kuraklık alarmı: barajlar %25\'te', d:'Çiftçiler ve çevreciler tepkili.', sal:{ tarim:1.7, cevre:1.5 } },
  { t:'Hastanelerde randevu krizi', d:'Aylarca bekleyen hastalar sosyal medyada gündem oldu.', sal:{ saglik:1.8 } },
  { t:'Turizm sezonu rekorla kapandı', d:'Kıyı illerinde turizm beklentisi yükseldi.', sal:{ turizm:1.6, ekonomi:0.9 } },
  { t:'Trafik kazalarında artış', d:'Ulaşım altyapısı sorgulanıyor.', sal:{ ulasim:1.6, guvenlik:1.2 } },
  { t:'Asayiş olayları gündemde', d:'Güvenlik konusu öne çıktı.', sal:{ guvenlik:1.8 } },
];
const SCANDALS = ['{p} yöneticisinin ihale skandalı ortaya çıktı','{p} liderinin eski açıklamaları yeniden gündem oldu','{p} il başkanlığında istifa depremi'];
const BOOSTS = ['{p} liderinin canlı yayını izlenme rekoru kırdı','{p} mitingine beklenenden çok katılım oldu'];

// ---------- yardımcılar ----------
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function gauss(rnd) { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function rand(st) { const f = mulberry32(st.rng); const v = f(); st.rng = (st.rng + 0x6D2B79F5) | 0; return v; }
const R = st => rand(st);
const G = st => gauss(() => rand(st));

// ---------- il özellikleri (tohumdan deterministik: istemci de aynısını üretir) ----------
const QUAKE = ['Hatay','Kahramanmaraş','Adıyaman','Malatya','Osmaniye','Gaziantep','Adana','Diyarbakır','Elazığ','Kocaeli','Sakarya','Yalova','Düzce','Bolu','Bingöl','Erzincan','Van'];
const TOURISM = { Antalya:3, Muğla:3, Aydın:1.8, İzmir:1.6, Nevşehir:2.5, İstanbul:1.4, Çanakkale:1.2, Mersin:1, Trabzon:1, Rize:0.8, Balıkesir:1, Denizli:1 };
const INCOME = { MAR:0.72, EGE:0.64, AKD:0.56, IC:0.56, KAR:0.5, DOG:0.32, GDA:0.32 };
const SOC_REG = { MAR:-0.12, EGE:-0.35, AKD:-0.05, IC:0.15, KAR:0.22, DOG:0.08, GDA:0.1 };

function buildProvinces(map, seed) {
  const rnd = mulberry32(seed ^ 0x9e37);
  const provs = map.provs.map((p, idx) => {
    const urban = clamp(0.3 + Math.log10(p.p / 200000) * 0.36, 0.22, 0.96);
    const r = p.r; const nd = {};
    for (const k of ISSUES) nd[k] = 1;
    nd.ekonomi += 2.2;
    nd.istihdam += (r === 'DOG' || r === 'GDA' || r === 'KAR') ? 1.6 : 0.8;
    nd.konut += urban * 2.6; nd.ulasim += urban * 2.0; nd.saglik += 0.9;
    nd.egitim += (r === 'DOG' || r === 'GDA') ? 1.7 : 0.9;
    nd.tarim += (1 - urban) * 3 + ((r === 'KAR' || r === 'IC') ? 0.8 : 0);
    nd.guvenlik += (r === 'DOG' || r === 'GDA') ? 1.3 : 0.5;
    nd.cevre += 0.3 + ((r === 'EGE' || r === 'AKD' || r === 'MAR') ? 0.7 : 0);
    nd.deprem += QUAKE.includes(p.k) ? 3.2 : (p.k === 'İstanbul' ? 2.6 : (r === 'MAR' ? 0.6 : 0));
    nd.turizm += (TOURISM[p.k] || 0) - 0.6;
    for (const k of ISSUES) nd[k] = Math.max(0.15, nd[k] * (0.85 + rnd() * 0.3));
    const s = ISSUES.reduce((a, k) => a + nd[k], 0);
    for (const k of ISSUES) nd[k] /= s;
    const income = clamp(INCOME[r] + (urban - 0.5) * 0.25 + (rnd() - 0.5) * 0.1, 0.15, 0.95);
    return { idx, name: p.n, key: p.k, region: r, pop: p.p, nb: p.nb, c: p.c, voters: Math.round(p.p * 0.72), urban, income, need: nd,
      econ: clamp((income - 0.5) * 0.7 + (rnd() - 0.5) * 0.35, -1, 1),
      soc: clamp(0.38 - urban * 0.55 + SOC_REG[r] + (rnd() - 0.5) * 0.3, -1, 1),
      turnout: 0.8 + rnd() * 0.1, seats: 0 };
  });
  const rest = TOTAL_SEATS - provs.length, tot = provs.reduce((a, p) => a + p.pop, 0);
  const q = provs.map(p => rest * p.pop / tot);
  provs.forEach((p, i) => p.seats = 1 + Math.floor(q[i]));
  const left = TOTAL_SEATS - provs.reduce((a, p) => a + p.seats, 0);
  provs.map((p, i) => [q[i] - Math.floor(q[i]), i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => provs[i].seats++);
  return provs;
}

// ---------- partiler ve kullanıcılar ----------
function makeParty(st, def, opts) {
  const n = st.provs.length;
  const p = {
    id: st.parties.length, name: def.name, short: def.short, color: def.color,
    leader: null, leaderName: def.leaderName || '', members: [], human: false,
    independent: !!opts.independent, homeProv: opts.homeProv ?? null,
    econ: clamp(def.econ ?? 0, -1, 1), soc: clamp(def.soc ?? 0, -1, 1), charisma: def.charisma ?? 0.55,
    base: def.base ?? 0.25, recog: opts.recog ?? 0.9, momentum: 0, ap: BOT_AP,
    promises: [], presence: new Array(n).fill(0), provBonus: null, founded: st.week,
  };
  st.parties.push(p);
  return p;
}
function createGame(map, opts, seed) {
  opts = opts || {};
  seed = seed ?? (Date.now() & 0x7fffffff);
  const st = {
    seed, rng: seed >>> 0, week: 1, maxWeeks: opts.weeks || CAMPAIGN_WEEKS, phase: 'campaign', term: 1,
    provs: buildProvinces(map, seed), parties: [], users: {},
    salience: Object.fromEntries(ISSUES.map(k => [k, 1])), salTimer: 0,
    news: [], polls: null, pollHistory: [], result: null, gov: null,
  };
  const nb = opts.bots ?? 5;
  BOT_PARTIES.slice(0, nb).forEach(b => makeParty(st, b, { recog: 0.9 }));
  for (const p of st.parties) botOpeningPromises(st, p);
  addNews(st, 'Seçim takvimi başladı', `Sandık ${st.maxWeeks} hafta sonra kurulacak.`, 'info');
  updatePolls(st);
  return st;
}
function addUser(st, uid, name) {
  if (!st.users[uid]) st.users[uid] = { id: uid, name, party: null, ap: AP_PER_TURN };
  else st.users[uid].name = name;
  return st.users[uid];
}
function usedColors(st) { return new Set(st.parties.filter(alive).map(p => p.color)); }
function freeColor(st) { const u = usedColors(st); return PARTY_COLORS.find(c => !u.has(c)) || '#9aa1b2'; }
function cleanText(s, n) { return String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }

function foundParty(st, uid, def) {
  const u = st.users[uid]; if (!u) return { ok: false, msg: 'Kullanıcı yok.' };
  if (u.party != null) return { ok: false, msg: 'Önce mevcut partinden ayrıl.' };
  if (st.parties.filter(alive).length >= MAX_PARTIES) return { ok: false, msg: 'Bu odada parti sınırına ulaşıldı.' };
  if (st.parties.length >= 40) return { ok: false, msg: 'Bu odada çok fazla parti kurulup kapandı.' };
  const name = cleanText(def.name, 40), short = cleanText(def.short, 4).toLocaleUpperCase('tr-TR');
  if (name.length < 3 || short.length < 2) return { ok: false, msg: 'Parti adı ve kısaltması gerekli.' };
  if (Mod.hasBad(name) || Mod.hasBad(short)) return { ok: false, msg: 'Parti adında uygunsuz ifade var.' };
  if (st.parties.some(p => alive(p) && (p.short === short || p.name.toLocaleLowerCase('tr-TR') === name.toLocaleLowerCase('tr-TR')))) return { ok: false, msg: 'Bu isim ya da kısaltma alınmış.' };
  const color = def.color && !usedColors(st).has(def.color) && /^#[0-9a-f]{6}$/i.test(def.color) ? def.color : freeColor(st);
  const late = st.phase === 'campaign' ? Math.max(0, st.week - 1) * 0.02 : 0;
  const p = makeParty(st, { name, short, color, leaderName: u.name, econ: +def.econ || 0, soc: +def.soc || 0, charisma: 0.55, base: 0.25 }, { recog: 0.7 - late });
  p.leader = uid; p.human = true; p.userFounded = true; u.party = p.id;
  addNews(st, `Yeni parti: ${name}`, `${u.name} liderliğinde ${short} kuruldu. ${E_ideologyLabel(p.econ, p.soc)}.`, 'boost');
  if (st.polls) updatePolls(st, true);
  return { ok: true, party: p.id };
}
function foundIndependent(st, uid, def) {
  const u = st.users[uid]; if (!u) return { ok: false, msg: 'Kullanıcı yok.' };
  if (u.party != null) return { ok: false, msg: 'Önce mevcut partinden ayrıl.' };
  if (st.parties.filter(alive).length >= MAX_PARTIES || st.parties.length >= 40) return { ok: false, msg: 'Bu odada aday sınırına ulaşıldı.' };
  const prov = +def.prov; if (!(prov >= 0 && prov < st.provs.length)) return { ok: false, msg: 'Bir il seçmelisin.' };
  if (st.parties.some(p => alive(p) && p.independent && p.homeProv === prov)) return { ok: false, msg: 'Bu ilde zaten bir bağımsız aday var.' };
  const p = makeParty(st, { name: `${u.name} (Bağımsız)`, short: 'BĞM', color: freeColor(st), leaderName: u.name, econ: +def.econ || 0, soc: +def.soc || 0, charisma: 0.6, base: 0.55 }, { independent: true, homeProv: prov, recog: 0.6 });
  p.leader = uid; p.human = true; p.userFounded = true; u.party = p.id;
  addNews(st, `${st.provs[prov].name}'de bağımsız aday`, `${u.name}, ${st.provs[prov].name}'den bağımsız milletvekili adayı oldu.`, 'info');
  if (st.polls) updatePolls(st, true);
  return { ok: true, party: p.id };
}
function joinParty(st, uid, pid) {
  const u = st.users[uid]; const p = st.parties[pid];
  if (!u || !p || p.dissolved) return { ok: false, msg: 'Parti bulunamadı.' };
  if (u.party != null) return { ok: false, msg: 'Önce mevcut partinden ayrıl.' };
  if (p.independent) return { ok: false, msg: 'Bağımsız adaya üye olunamaz.' };
  if (!p.leader) { p.leader = uid; p.human = true; p.leaderName = u.name; addNews(st, `${p.short}'nin yeni genel başkanı ${u.name}`, `${p.name} artık bir oyuncu tarafından yönetiliyor.`, 'boost'); }
  else { p.members.push(uid); addNews(st, `${u.name}, ${p.short}'ye katıldı`, `${p.name} kadrosunu güçlendiriyor.`, 'info'); }
  u.party = pid;
  return { ok: true, party: pid };
}
function leaveParty(st, uid) {
  const u = st.users[uid]; if (!u || u.party == null) return { ok: false, msg: 'Bir partide değilsin.' };
  const p = st.parties[u.party];
  if (p.leader === uid) {
    if (p.members.length) { p.leader = p.members.shift(); p.leaderName = st.users[p.leader].name; addNews(st, `${p.short}'de liderlik değişti`, `Yeni genel başkan ${p.leaderName}.`, 'info'); }
    else if (p.userFounded || p.independent) { dissolveParty(st, p); }
    else { p.leader = null; p.human = false; addNews(st, `${p.short} lidersiz kaldı`, 'Parti yönetimini yapay zeka devraldı.', 'info'); }
  } else p.members = p.members.filter(x => x !== uid);
  u.party = null;
  return { ok: true };
}
// Oyuncunun kurduğu parti (ya da bağımsız adaylık) boşalınca odadan kalkar.
// Parti kimlikleri dizideki sıraya bağlı olduğu için kayıt silinmez, "kapandı" olarak işaretlenir ve her yerde gizlenir.
function dissolveParty(st, p) {
  p.dissolved = true; p.leader = null; p.human = false; p.members = [];
  p.promises = []; p.presence = p.presence.map(() => 0); p.momentum = 0; p.recog = 0.01;
  addNews(st, p.independent ? `${p.name} adaylıktan çekildi` : `${p.name} kapandı`, p.independent ? 'Bağımsız aday yarıştan çekildi.' : 'Partide hiç üye kalmadığı için parti odadan kaldırıldı.', 'scandal');
  if (st.polls) updatePolls(st, true);
}
const alive = p => !p.dissolved;
function partyOf(st, uid) { const u = st.users[uid]; return u && u.party != null ? st.parties[u.party] : null; }
function userRole(st, uid) { const p = partyOf(st, uid); if (!p) return 'none'; return p.leader === uid ? 'leader' : 'member'; }

function addNews(st, title, body, kind) {
  st.news.unshift({ week: st.week, label: st.gov ? st.gov.label : 'Hafta ' + st.week, title, body, kind: kind || 'info' });
  if (st.news.length > 60) st.news.pop();
}

// ---------- vaat hesapları ----------
function promiseCost(p) { return p.promises.reduce((a, x) => a + PROMISE_BY_ID[x.id].c, 0); }
function credibility(p) {
  const space = p.independent ? 150 : FISCAL_SPACE;
  const over = Math.max(0, promiseCost(p) - space) / space;
  let incons = 0;
  for (const x of p.promises) { const d = PROMISE_BY_ID[x.id]; if (d.lean) incons += Math.max(0, -d.lean * p.econ) * 0.06; }
  return clamp(1 - over * 1.4 - incons, 0.15, 1);
}
function promiseScore(st, party, pi) {
  const prov = st.provs[pi]; const x = {};
  for (const pr of party.promises) {
    const d = PROMISE_BY_ID[pr.id]; let v = 0;
    if (d.s === 'N') v = d.e;
    else if (pr.prov === pi) v = d.e * 2.6;
    else if (prov.nb.includes(pr.prov)) v = d.e * 0.5;
    if (v) x[d.i] = (x[d.i] || 0) + v;
  }
  let s = 0;
  for (const k in x) s += prov.need[k] * st.salience[k] * 11 * (1 - Math.exp(-x[k]));
  return s;
}

// ---------- seçmen modeli ----------
function utilities(st, pi, cache) {
  const prov = st.provs[pi];
  return st.parties.map((p, j) => {
    if (p.dissolved || (p.independent && p.homeProv !== pi)) return -Infinity;
    const cred = cache ? cache[j] : credibility(p);
    const dist = Math.hypot(p.econ - prov.econ, (p.soc - prov.soc) * 1.2);
    return p.base + 1.5 * Math.log(p.recog) - 2.1 * dist + promiseScore(st, p, pi) * cred
      - 1.1 * (1 - cred) + 0.85 * Math.log1p(p.presence[pi]) + p.momentum + (p.provBonus ? p.provBonus[pi] : 0);
  });
}
function sharesFor(st, pi, cache, noise) {
  const u = utilities(st, pi, cache);
  const ex = u.map((v, j) => v === -Infinity ? 0 : Math.exp(0.95 * v + (noise ? noise[j] : 0)));
  const s = ex.reduce((a, b) => a + b, 0) || 1;
  return ex.map(v => v / s);
}
function nationalShares(st, provShares) {
  const tot = new Array(st.parties.length).fill(0); let all = 0;
  st.provs.forEach((p, i) => { const w = p.voters * p.turnout; all += w; provShares[i].forEach((s, j) => tot[j] += s * w); });
  return tot.map(v => v / all);
}
function updatePolls(st, silent) {
  const cache = st.parties.map(credibility);
  const prov = st.provs.map((_, i) => sharesFor(st, i, cache));
  const nat = nationalShares(st, prov);
  const shown = nat.map((v, j) => st.parties[j].dissolved ? 0 : Math.max(0.001, v + G(st) * 0.008 * Math.min(1, v * 8)));
  const sum = shown.reduce((a, b) => a + b, 0);
  st.polls = { prov: prov.map(r => r.map(v => Math.round(v * 10000) / 10000)), nat, shown: shown.map(v => v / sum) };
  if (!silent) st.pollHistory.push({ week: st.week, shares: st.polls.shown.slice() });
  else if (st.pollHistory.length) st.pollHistory[st.pollHistory.length - 1].shares = st.polls.shown.slice();
  else st.pollHistory.push({ week: st.week, shares: st.polls.shown.slice() });
}

// ---------- aksiyonlar ----------
function actCore(st, p, a, budget) {
  const def = ACTIONS[a.type]; if (!def) return { ok: false, msg: 'Geçersiz aksiyon.' };
  if (budget.ap < def.ap) return { ok: false, msg: 'Yeterli aksiyon puanın yok.' };
  const prov = a.prov != null ? st.provs[a.prov] : null;
  if ((a.type === 'miting' || a.type === 'saha') && !prov) return { ok: false, msg: 'İl seçmelisin.' };
  if (p.independent) {
    if ((a.type === 'miting' || a.type === 'saha') && a.prov !== p.homeProv) return { ok: false, msg: 'Bağımsız aday sadece kendi ilinde çalışabilir.' };
    if (a.type === 'reklam' && a.region !== st.provs[p.homeProv].region) return { ok: false, msg: 'Bağımsız aday sadece kendi bölgesinde reklam verebilir.' };
  }
  let msg = '';
  switch (a.type) {
    case 'miting':
      p.presence[a.prov] += 1.1; for (const n of prov.nb) p.presence[n] += 0.3;
      p.recog = Math.min(1, p.recog + 0.035 * (0.5 + prov.pop / 4e6));
      msg = `${prov.name} mitingi yapıldı.`; break;
    case 'saha': p.presence[a.prov] += 0.45; msg = `${prov.name}'de saha çalışması.`; break;
    case 'reklam': {
      const r = a.region; if (!REGION_LABEL[r]) return { ok: false, msg: 'Bölge yok.' };
      st.provs.forEach((q, i) => { if (q.region === r) p.presence[i] += 0.4; });
      p.recog = Math.min(1, p.recog + 0.04); msg = `${REGION_LABEL[r]} bölgesinde reklam kampanyası.`; break; }
    case 'tv': p.momentum += 0.05 + 0.07 * p.charisma; p.recog = Math.min(1, p.recog + 0.06); msg = 'Ulusal kanalda canlı yayın.'; break;
    case 'vaat': {
      const d = PROMISE_BY_ID[a.promise]; if (!d) return { ok: false, msg: 'Vaat bulunamadı.' };
      if (d.s === 'N' && p.independent) return { ok: false, msg: 'Bağımsız aday ulusal vaat veremez.' };
      if (d.s === 'N' && budget.role === 'member') return { ok: false, msg: 'Ulusal vaatleri sadece genel başkan verebilir.' };
      if (d.s === 'L' && a.prov == null) return { ok: false, msg: 'Bu vaat için il seçmelisin.' };
      if (d.s === 'L' && p.independent && a.prov !== p.homeProv) return { ok: false, msg: 'Sadece kendi iline vaat verebilirsin.' };
      const dup = p.promises.some(x => x.id === d.id && (d.s === 'N' || x.prov === a.prov));
      if (dup) return { ok: false, msg: 'Bu vaat zaten verildi.' };
      p.promises.push({ id: d.id, prov: d.s === 'L' ? +a.prov : null, week: st.week, by: budget.by || null });
      p.recog = Math.min(1, p.recog + 0.012);
      msg = d.s === 'L' ? `${prov.name}: ${d.t}` : d.t; break; }
  }
  budget.ap -= def.ap;
  p.recog = Math.min(1, p.recog + 0.01 * def.ap);
  return { ok: true, msg };
}
function act(st, uid, a) {
  if (st.phase !== 'campaign') return { ok: false, msg: 'Kampanya dönemi değil.' };
  const u = st.users[uid]; const p = partyOf(st, uid);
  if (!u || !p) return { ok: false, msg: 'Önce bir partiye katıl.' };
  const budget = { ap: u.ap, role: userRole(st, uid), by: uid };
  const r = actCore(st, p, a, budget);
  if (r.ok) { p.apSpent = (p.apSpent || 0) + (u.ap - budget.ap); if (a.prov != null) { u.camp = u.camp || {}; u.camp[a.prov] = (u.camp[a.prov] || 0) + (u.ap - budget.ap); } u.ap = budget.ap; updatePolls(st, true); }
  return r;
}

// ---------- botlar ----------
function botOpeningPromises(st, p) {
  const fit = PROMISES.filter(d => d.s === 'N').map(d => [d, (d.lean || 0) * p.econ + R(st) * 0.6]).sort((a, b) => b[1] - a[1]);
  for (const [d] of fit.slice(0, 3)) p.promises.push({ id: d.id, prov: null, week: 0 });
}
function botTurn(st, p, apOverride, staffOnly) {
  const myShare = i => st.polls.prov[i][p.id];
  const lead = i => Math.max(...st.polls.prov[i]);
  const targets = st.provs.map((q, i) => [i, q.voters * (1 - Math.abs(lead(i) - myShare(i)) * 1.5) * (0.7 + R(st) * 0.6)]).sort((a, b) => b[1] - a[1]);
  const budget = { ap: apOverride ?? p.ap, role: staffOnly ? 'member' : 'leader' };
  let guard = 0;
  while (budget.ap > 0 && guard++ < 20) {
    const r = R(st); const cost = promiseCost(p);
    if (r < 0.35 && budget.ap >= 2 && cost < FISCAL_SPACE * (0.85 + p.charisma * 0.2)) {
      if (!staffOnly && R(st) < 0.45) {
        const opts = PROMISES.filter(d => d.s === 'N' && !p.promises.some(x => x.id === d.id) && cost + d.c <= FISCAL_SPACE * 1.05);
        if (opts.length) { const best = opts.map(d => [d, (d.lean || 0) * p.econ * 0.8 + R(st)]).sort((a, b) => b[1] - a[1])[0][0]; actCore(st, p, { type: 'vaat', promise: best.id }, budget); continue; }
      } else {
        const ti = targets[Math.floor(R(st) * 8)][0]; const q = st.provs[ti];
        const top = ISSUES.slice().sort((a, b) => q.need[b] - q.need[a]);
        const d = PROMISES.find(d => d.s === 'L' && top.slice(0, 3).includes(d.i) && !p.promises.some(x => x.id === d.id && x.prov === ti));
        if (d && cost + d.c <= FISCAL_SPACE * 1.05) { actCore(st, p, { type: 'vaat', promise: d.id, prov: ti }, budget); continue; }
      }
    }
    if (!staffOnly && r < 0.5 && budget.ap >= 5 && R(st) < 0.4) { actCore(st, p, { type: 'tv' }, budget); continue; }
    if (p.independent) { if (budget.ap >= 3) actCore(st, p, { type: 'miting', prov: p.homeProv }, budget); else actCore(st, p, { type: 'saha', prov: p.homeProv }, budget); continue; }
    if (budget.ap >= 3) { actCore(st, p, { type: 'miting', prov: targets[Math.floor(R(st) * 6)][0] }, budget); continue; }
    if (budget.ap >= 1) { actCore(st, p, { type: 'saha', prov: targets[Math.floor(R(st) * 12)][0] }, budget); continue; }
  }
}

// ---------- tur sonu ----------
function endTurn(st) {
  if (st.phase !== 'campaign') return;
  // botlar tam oynar; oyuncu partilerinde il teşkilatı küçük destek verir (lider pasifse daha fazla)
  for (const p of st.parties) { if (p.dissolved) continue; if (!p.human) botTurn(st, p); else botTurn(st, p, Math.max(2, BOT_AP - (p.apSpent || 0)), true); p.apSpent = 0; }
  if (st.salTimer > 0 && --st.salTimer === 0) for (const k of ISSUES) st.salience[k] = 1;
  const r = R(st);
  const nonIndep = st.parties.filter(p => !p.independent && !p.dissolved);
  if (r < 0.55 && st.salTimer === 0) {
    const ev = EVENTS[Math.floor(R(st) * EVENTS.length)];
    for (const k in ev.sal) st.salience[k] = ev.sal[k];
    st.salTimer = 2; addNews(st, ev.t, ev.d, 'event');
  } else if (r < 0.75 && nonIndep.length) {
    const p = nonIndep[Math.floor(R(st) * nonIndep.length)]; p.momentum -= 0.13;
    addNews(st, SCANDALS[Math.floor(R(st) * SCANDALS.length)].replace('{p}', p.short), 'Anketlerde düşüş bekleniyor.', 'scandal');
  } else if (r < 0.9 && nonIndep.length) {
    const p = nonIndep[Math.floor(R(st) * nonIndep.length)]; p.momentum += 0.12;
    addNews(st, BOOSTS[Math.floor(R(st) * BOOSTS.length)].replace('{p}', p.short), 'Parti rüzgârı arkasına aldı.', 'boost');
  }
  for (const p of st.parties) { p.presence = p.presence.map(v => Math.round(v * 0.9 * 1000) / 1000); p.momentum *= 0.8; p.ap = BOT_AP; }
  for (const k in st.users) st.users[k].ap = AP_PER_TURN;
  st.week++;
  updatePolls(st);
  const order = st.polls.shown.map((v, j) => [v, j]).filter(([, j]) => !st.parties[j].independent && !st.parties[j].dissolved).sort((a, b) => b[0] - a[0]);
  if (order.length) addNews(st, `Haftanın anketi: ${st.parties[order[0][1]].short} önde`, order.slice(0, 4).map(([v, j]) => `${st.parties[j].short} %${(v * 100).toFixed(1)}`).join(' · '), 'poll');
  if (st.week > st.maxWeeks) st.phase = 'election';
}

// ---------- seçim ----------
function dhondt(votes, seats) {
  const res = new Array(votes.length).fill(0);
  for (let s = 0; s < seats; s++) {
    let best = -1, bv = -1;
    votes.forEach((v, j) => { const q = v / (res[j] + 1); if (v > 0 && q > bv) { bv = q; best = j; } });
    if (best < 0) break; res[best]++;
  }
  return res;
}
function runElection(st) {
  const cache = st.parties.map(credibility);
  const swing = st.parties.map(() => G(st) * 0.06);
  const provVotes = st.provs.map((q, i) => {
    const local = st.parties.map(() => G(st) * 0.05);
    const s = sharesFor(st, i, cache, swing.map((v, j) => v + local[j]));
    const cast = Math.round(q.voters * clamp(q.turnout + (R(st) - 0.5) * 0.04, 0.6, 0.95));
    return { cast, votes: s.map(x => Math.round(x * cast)) };
  });
  const natVotes = st.parties.map((_, j) => provVotes.reduce((a, v) => a + v.votes[j], 0));
  const totalCast = natVotes.reduce((a, b) => a + b, 0);
  const natShare = natVotes.map(v => v / totalCast);
  const TH = st.threshold ?? THRESHOLD;
  const passed = natShare.map((s, j) => st.parties[j].independent || s >= TH);
  const seats = new Array(st.parties.length).fill(0);
  const provSeats = provVotes.map((pv, i) => {
    const r = dhondt(pv.votes.map((v, j) => passed[j] ? v : 0), st.provs[i].seats);
    r.forEach((s, j) => seats[j] += s); return r;
  });
  // cumhurbaşkanlığı: bağımsızlar aday olamaz
  const cbRaw = st.parties.map((p, j) => p.independent || p.dissolved ? 0 : natShare[j] * (0.8 + 0.4 * p.charisma));
  const cbSum = cbRaw.reduce((a, b) => a + b, 0);
  const round1 = cbRaw.map(v => v / cbSum);
  const order = round1.map((v, j) => [v, j]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0]);
  let round2 = null, president = order[0][1];
  if (order[0][0] < 0.5 && order.length > 1) {
    const [a, b] = [order[0][1], order[1][1]]; const pa = st.parties[a], pb = st.parties[b];
    let va = round1[a], vb = round1[b];
    for (const [v, j] of order.slice(2)) {
      const pj = st.parties[j];
      const ea = Math.exp(-2.2 * Math.hypot(pj.econ - pa.econ, pj.soc - pa.soc)), eb = Math.exp(-2.2 * Math.hypot(pj.econ - pb.econ, pj.soc - pb.soc));
      va += v * 0.85 * ea / (ea + eb); vb += v * 0.85 * eb / (ea + eb);
    }
    va *= 1 + G(st) * 0.03;
    const t = va + vb; round2 = { a, b, sa: va / t, sb: vb / t };
    president = va > vb ? a : b;
  }
  st.result = { provVotes, natVotes, natShare, totalCast, passed, seats, provSeats, round1, round2, president };
  st.phase = 'results';
  const pp = st.parties[president];
  addNews(st, `Seçim sonuçlandı: ${pp.leaderName || pp.short} cumhurbaşkanı`, `${st.parties[seats.indexOf(Math.max(...seats))].short} meclisin en büyük partisi.`, 'info');
  return st.result;
}
function coalitionOptions(st, exclude) {
  const r = st.result; exclude = exclude || [];
  const ids = st.parties.filter(p => !p.independent && !p.dissolved && r.seats[p.id] > 0 && !exclude.includes(p.id)).map(p => p.id);
  const out = []; const n = ids.length;
  for (let m = 1; m < (1 << n); m++) {
    const set = ids.filter((_, k) => m & (1 << k));
    if (set.length > 3) continue;
    const s = set.reduce((a, j) => a + r.seats[j], 0);
    if (s < 301 || set.some(j => s - r.seats[j] >= 301)) continue;
    let spread = 0; for (const a of set) for (const b of set) spread = Math.max(spread, Math.hypot(st.parties[a].econ - st.parties[b].econ, st.parties[a].soc - st.parties[b].soc));
    out.push({ set, seats: s, spread });
  }
  return out.sort((a, b) => a.spread - b.spread || b.seats - a.seats).slice(0, 6);
}
function newCampaign(st, weeks) {
  st.week = 1; st.maxWeeks = weeks || CAMPAIGN_WEEKS; st.phase = 'campaign'; st.term = (st.term || 1) + 1;
  st.pollHistory = []; st.result = null;
  for (const k of ISSUES) st.salience[k] = 1; st.salTimer = 0;
  for (const p of st.parties) { p.promises = []; p.presence = p.presence.map(() => 0); p.ap = BOT_AP; p.momentum = 0; p.recog = Math.max(p.recog, 0.75); }
  for (const k in st.users) { st.users[k].ap = AP_PER_TURN; st.users[k].camp = {}; }
  for (const p of st.parties) if (!p.human && !p.independent && !p.dissolved) botOpeningPromises(st, p);
  addNews(st, 'Yeni seçim takvimi başladı', `Sandık ${st.maxWeeks} hafta sonra kurulacak. Seçmen bu kez hükümetin karnesine de bakacak.`, 'info');
  updatePolls(st);
}
function E_ideologyLabel(econ, soc) {
  const e = econ < -0.45 ? 'Sol' : econ < -0.15 ? 'Merkez sol' : econ <= 0.15 ? 'Merkez' : econ <= 0.45 ? 'Merkez sağ' : 'Sağ';
  const s = soc < -0.4 ? 'liberal' : soc < -0.1 ? 'özgürlükçü' : soc <= 0.15 ? 'ılımlı' : soc <= 0.45 ? 'muhafazakâr' : 'gelenekçi';
  return `${e}, ${s}`;
}

const API = {
  ISSUES, ISSUE_LABEL, REGION_LABEL, PROMISES, PROMISE_BY_ID, ACTIONS, BOT_PARTIES, PARTY_COLORS,
  FISCAL_SPACE, TOTAL_SEATS, THRESHOLD, AP_PER_TURN, CAMPAIGN_WEEKS, MAX_PARTIES,
  buildProvinces, createGame, addUser, foundParty, foundIndependent, joinParty, leaveParty, partyOf, userRole,
  act, endTurn, runElection, newCampaign, updatePolls, addNews, rand, gauss, dhondt, credibility, promiseCost, coalitionOptions,
  ideologyLabel: E_ideologyLabel, freeColor, sharesFor, dissolveParty,
};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Engine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
