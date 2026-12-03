{
'use strict';
const E = window.Engine, Gv = window.Gov, RL = window.RoomLib, MAP = window.MAP;
const $ = s => document.querySelector(s);
const fmt = n => Math.round(n).toLocaleString('tr-TR');
const pct = (v, d = 1) => '%' + (v * 100).toFixed(d).replace('.', ',');
const n1 = v => (+v).toFixed(1).replace('.', ',');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };

// ================= DİL =================
const I18N = {
  tr: { tagline:'Türkiye Siyaset Simülasyonu', h1:'Partini kur.', h2:'81 ili kazan.', h3:'Ülkeyi yönet.', lead:'Arkadaşlarınla aynı odaya gir. Parti kur, bir partinin başına geç ya da bağımsız aday ol. Vaat ver, miting yap, seçim gecesini canlı izle. Kazanırsan bütçeyi, meclisi ve dış politikayı sen yönet.', t1:'30 kişilik odalar', t2:'81 il · 600 sandalye', t3:'Koalisyon ve meclis oylamaları', t4:'Ekonomi ve dış politika', username:'Kullanıcı adı', enter:'Oyuna gir', training:'Antrenman modu (tek kişilik, botlara karşı)', rooms:'Odalar', refresh:'Yenile', join:'Katıl', createRoom:'Oda kur', roomName:'Oda adı', maxPlayers:'Oyuncu sınırı', botParties:'Bot parti', turnTime:'Hafta süresi', campaign:'Kampanya', quarterTime:'Çeyrek süresi', term:'Dönem', create:'Odayı kur', leaveRoom:'← Odadan çık', watch:'İzle', pickTitle:'Siyasete nasıl gireceksin?', joinParty:'Partiye katıl', foundParty:'Parti kur', indep:'Bağımsız aday ol', tapProv:'Bir ile dokun', tabProv:'İl', tabProm:'Vaatler', tabPoll:'Anket', tabNews:'Gündem', live:'CANLI · SEÇİM GECESİ', ballots:'Sandıklar açılıyor', opened:'Açılan sandık', seeResults:'Sonuçları gör', chatAll:'Genel', chatParty:'Parti', send:'Gönder', ready:'Hazırım', notReady:'Hazır', waitAll:'Herkes bekleniyor', noRooms:'Henüz oda yok. İlk odayı sen kur!', offline:'Sunucuya ulaşılamadı. Antrenman modunu oynayabilirsin.' },
  en: { tagline:'Turkish Politics Simulator', h1:'Found your party.', h2:'Win 81 provinces.', h3:'Run the country.', lead:'Join a room with friends. Found a party, take over one, or run as an independent. Make promises, hold rallies, watch election night live. Win, and you run the budget, parliament and foreign policy.', t1:'30-player rooms', t2:'81 provinces · 600 seats', t3:'Coalitions and votes', t4:'Economy and diplomacy', username:'Username', enter:'Play', training:'Training mode (solo vs bots)', rooms:'Rooms', refresh:'Refresh', join:'Join', createRoom:'Create room', roomName:'Room name', maxPlayers:'Max players', botParties:'Bot parties', turnTime:'Week length', campaign:'Campaign', quarterTime:'Quarter length', term:'Term', create:'Create room', leaveRoom:'← Leave room', watch:'Watch', pickTitle:'How will you enter politics?', joinParty:'Join a party', foundParty:'Found a party', indep:'Run independent', tapProv:'Tap a province', tabProv:'Province', tabProm:'Promises', tabPoll:'Polls', tabNews:'News', live:'LIVE · ELECTION NIGHT', ballots:'Counting the votes', opened:'Ballots counted', seeResults:'See results', chatAll:'All', chatParty:'Party', send:'Send', ready:'Ready', notReady:'Ready', waitAll:'Waiting for everyone', noRooms:'No rooms yet. Create the first one!', offline:'Server unreachable. You can play training mode.' },
  ru: { tagline:'Симулятор политики Турции', h1:'Создай партию.', h2:'Выиграй 81 провинцию.', h3:'Управляй страной.', lead:'Заходи в комнату с друзьями. Создай партию, возглавь существующую или иди независимым кандидатом. Давай обещания, проводи митинги, смотри ночь выборов вживую.', t1:'Комнаты до 30 игроков', t2:'81 провинция · 600 мест', t3:'Коалиции и голосования', t4:'Экономика и дипломатия', username:'Имя пользователя', enter:'Играть', training:'Тренировка (один против ботов)', rooms:'Комнаты', refresh:'Обновить', join:'Войти', createRoom:'Создать комнату', roomName:'Название', maxPlayers:'Игроков', botParties:'Боты', turnTime:'Длина недели', campaign:'Кампания', quarterTime:'Длина квартала', term:'Срок', create:'Создать', leaveRoom:'← Выйти', watch:'Смотреть', pickTitle:'Как ты придёшь в политику?', joinParty:'Вступить в партию', foundParty:'Создать партию', indep:'Независимый кандидат', tapProv:'Выбери провинцию', tabProv:'Провинция', tabProm:'Обещания', tabPoll:'Опросы', tabNews:'Новости', live:'ПРЯМОЙ ЭФИР · НОЧЬ ВЫБОРОВ', ballots:'Подсчёт голосов', opened:'Подсчитано', seeResults:'Результаты', chatAll:'Общий', chatParty:'Партия', send:'Отправить', ready:'Готов', notReady:'Готов', waitAll:'Ждём всех', noRooms:'Комнат пока нет. Создай первую!', offline:'Сервер недоступен. Доступен режим тренировки.' },
  ar: { tagline:'محاكاة السياسة التركية', h1:'أسّس حزبك.', h2:'اكسب 81 ولاية.', h3:'احكم البلاد.', lead:'ادخل غرفة مع أصدقائك. أسّس حزبًا أو تولَّ قيادة حزب أو ترشّح مستقلًا. قدّم الوعود، نظّم التجمعات، وتابع ليلة الانتخابات مباشرة.', t1:'غرف حتى 30 لاعبًا', t2:'81 ولاية · 600 مقعد', t3:'تحالفات وتصويت', t4:'اقتصاد وسياسة خارجية', username:'اسم المستخدم', enter:'ادخل اللعبة', training:'وضع التدريب (فردي ضد الروبوتات)', rooms:'الغرف', refresh:'تحديث', join:'انضم', createRoom:'إنشاء غرفة', roomName:'اسم الغرفة', maxPlayers:'عدد اللاعبين', botParties:'أحزاب آلية', turnTime:'مدة الأسبوع', campaign:'الحملة', quarterTime:'مدة الربع', term:'الولاية', create:'أنشئ الغرفة', leaveRoom:'→ مغادرة', watch:'مشاهدة', pickTitle:'كيف ستدخل السياسة؟', joinParty:'انضم إلى حزب', foundParty:'أسّس حزبًا', indep:'ترشّح مستقلًا', tapProv:'اختر ولاية', tabProv:'الولاية', tabProm:'الوعود', tabPoll:'الاستطلاع', tabNews:'الأخبار', live:'مباشر · ليلة الانتخابات', ballots:'فرز الأصوات', opened:'نسبة الفرز', seeResults:'النتائج', chatAll:'عام', chatParty:'الحزب', send:'إرسال', ready:'جاهز', notReady:'جاهز', waitAll:'بانتظار الجميع', noRooms:'لا توجد غرف بعد. أنشئ أول غرفة!', offline:'تعذّر الوصول إلى الخادم. يمكنك اللعب في وضع التدريب.' },
};
const LANGS = [['tr','TR'],['en','EN'],['ru','RU'],['ar','AR']];
let lang = store.get('kursu_lang') || (() => { const n = (navigator.language || 'tr').slice(0, 2).toLowerCase(); return I18N[n] ? n : 'tr'; })();
const t = k => (I18N[lang] && I18N[lang][k]) || I18N.tr[k] || k;
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
  const html = LANGS.map(([k, l]) => `<button type="button" data-lang="${k}" class="${k === lang ? 'on' : ''}">${l}</button>`).join('');
  $('#langs').innerHTML = html; $('#langs2').innerHTML = html;
  if (st) render();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) { lang = b.dataset.lang; store.set('kursu_lang', lang); applyLang(); } });

// ================= GENEL =================
let auth = null, net = null, S = null, st = null, myUid = null, clockOff = 0, provCache = {};
let screen = null, spectate = false, sel = null, tab = 'il', gsel = null, gtab = 'ozet', unreadNews = 0;
let chatMsgs = [], chatOpen = false, chatCh = 'all', chatUnread = 0, kicked = false;
let nightKey = null, nightShown = false, termKey = null, pickMode = 'party', pickColor = null;
const eventQueue = [];

function show(id) { screen = id; document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); $('#chatFab').hidden = !S || id === 'login' || id === 'lobby'; }
function toast(msg, ok = true) { const el = $('#toast'); el.textContent = msg; el.style.borderColor = ok ? 'rgba(47,191,113,.5)' : 'rgba(229,72,77,.6)'; el.classList.add('on'); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove('on'), 2600); }
const modalOpen = () => $('#modal').classList.contains('on');
function openModal(html, opts = {}) { $('#modalBox').innerHTML = (opts.lock ? '' : '<button class="x" data-close>×</button>') + html; $('#modal').classList.add('on'); $('#modal').dataset.lock = opts.lock ? '1' : ''; $('#modal')._after = opts.after || null; }
function closeModal() { $('#modal').classList.remove('on'); $('#modal').dataset.lock = ''; const a = $('#modal')._after; $('#modal')._after = null; if (a) a(); setTimeout(nextEvent, 50); }
$('#modal').addEventListener('click', e => { if ((e.target.id === 'modal' && !$('#modal').dataset.lock) || e.target.closest('[data-close]')) closeModal(); });
function queueEvent(fn) { eventQueue.push(fn); if (!modalOpen()) nextEvent(); }
function nextEvent() { if (modalOpen()) return; const f = eventQueue.shift(); if (f) f(); }

const meU = () => st && st.users[myUid];
const myP = () => { const u = meU(); return u && u.party != null ? st.parties[u.party] : null; };
const isLeader = () => { const p = myP(); return !!p && p.leader === myUid; };
const now = () => Date.now() + clockOff;
function provsFor(seed) { if (!provCache[seed]) provCache = { [seed]: E.buildProvinces(MAP, seed) }; return provCache[seed]; }

// ================= GİRİŞ & LOBİ =================
const api = (p, b) => fetch(p, b ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) } : undefined).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Hata'); return j; });
let serverOk = location.protocol !== 'file:';
async function boot() {
  applyLang();
  setTimeout(async () => {
    $('#intro').classList.add('gone');
    const tok = store.get('kursu_token');
    if (serverOk && tok) { try { auth = await api('/api/me', { token: tok }); auth.token = tok; return enterLobby(); } catch (e) { if (/geçersiz/i.test(e.message)) store.del('kursu_token'); else serverOk = false; } }
    show('login'); if (!serverOk) $('#lErr').textContent = t('offline');
  }, 1700);
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); $('#lErr').textContent = '';
  try { auth = await api('/api/login', { name: $('#lName').value.trim() }); store.set('kursu_token', auth.token); enterLobby(); }
  catch (er) { $('#lErr').textContent = er.message === 'Failed to fetch' || /JSON|Unexpected/.test(er.message) ? t('offline') : er.message; }
});
$('#offlineBtn').onclick = () => startLocal();
async function enterLobby() {
  show('lobby'); $('#meName').textContent = '@' + auth.name;
  const code = (location.hash || '').slice(1).toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(code)) return enterRoom(code);
  loadRooms();
}
const PHASE_LABEL = { campaign: 'Kampanya', night: 'Seçim gecesi', coalition: 'Koalisyon görüşmesi', govern: 'Yönetim', termend: 'Dönem sonu' };
async function loadRooms() {
  try {
    const list = await api('/api/rooms');
    $('#roomList').innerHTML = list.length ? list.map(r => `<div class="roomc"><div class="t"><b>${esc(r.name)}</b><small>${r.players}/${r.max} oyuncu · ${r.online} çevrimiçi · ${PHASE_LABEL[r.phase] || r.phase}${r.phase === 'campaign' ? ' · hafta ' + Math.min(r.week, r.maxWeeks) + '/' + r.maxWeeks : r.q ? ' · ' + r.q + '. çeyrek' : ''}</small><div class="code">${esc(r.id)}</div></div><button class="btn primary" style="padding:9px 16px;font-size:13px" data-room="${esc(r.id)}" ${r.players >= r.max ? 'disabled' : ''}>${t('join')}</button></div>`).join('') : `<p class="empty">${t('noRooms')}</p>`;
  } catch (e) { $('#roomList').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}
$('#refreshRooms').onclick = loadRooms;
$('#roomList').onclick = e => { const b = e.target.closest('[data-room]'); if (b) enterRoom(b.dataset.room); };
$('#codeForm').onsubmit = e => { e.preventDefault(); const c = $('#codeIn').value.trim().toUpperCase(); if (/^[A-Z0-9]{6}$/.test(c)) enterRoom(c); else toast('Oda kodu 6 karakter', false); };
$('#createForm').onsubmit = async e => {
  e.preventDefault(); $('#cErr').textContent = '';
  try {
    const r = await api('/api/rooms', { token: auth.token, name: $('#cName').value.trim() || `${auth.name} odası`, opts: { maxPlayers: +$('#cMax').value, bots: +$('#cBots').value, turnSec: +$('#cTurn').value, weeks: +$('#cWeeks').value, govSec: +$('#cGov').value, termQ: +$('#cTerm').value } });
    enterRoom(r.id);
  } catch (er) { $('#cErr').textContent = er.message; }
};

// ================= AĞ =================
function enterRoom(id) {
  if (net) net.close(); kicked = false;
  S = null; st = null; spectate = false; chatMsgs = []; nightKey = null; termKey = null; sel = null; gsel = null;
  try { history.replaceState(null, '', '#' + id); } catch {}
  const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/rooms/' + id + '/ws?token=' + encodeURIComponent(auth.token);
  let ws = null, tries = 0, closed = false, pingT = null;
  const open = () => {
    ws = new WebSocket(url);
    ws.onopen = () => { tries = 0; };
    ws.onmessage = e => { try { onMsg(JSON.parse(e.data)); } catch (er) { console.error(er); } };
    ws.onclose = ev => { if (closed || kicked || ev.code === 4003) return; if (tries > 6) { toast('Odaya bağlanılamadı', false); leaveRoom(); return; } toast('Bağlantı koptu, yeniden bağlanılıyor…', false); setTimeout(open, Math.min(8000, 600 * 2 ** tries++)); };
  };
  open();
  pingT = setInterval(() => { if (ws && ws.readyState === 1) ws.send('{"t":"ping"}'); }, 25000);
  net = { id, local: false, send: m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); else toast('Bağlantı bekleniyor…', false); }, close: () => { closed = true; clearInterval(pingT); try { ws.close(); } catch {} } };
}
function startLocal() {
  if (net) net.close();
  S = null; st = null; spectate = false; chatMsgs = []; nightKey = null; termKey = null;
  const room = RL.Room.create({ id: 'LOCAL1', name: 'Antrenman', owner: 'me', opts: { turnSec: 0, govSec: 0, maxPlayers: 1, bots: 5, weeks: 8, termQ: 20 }, map: MAP, seed: Date.now() & 0x7fffffff, now: Date.now() });
  room.opts.nightSec = 0; room.opts.termEndSec = 0;
  const deliver = out => { for (const o of out) if (o.to === '*' || o.to === 'me') onMsg(JSON.parse(JSON.stringify(o.msg))); };
  const iv = setInterval(() => deliver(room.tick(Date.now())), 1000);
  net = { id: 'LOCAL1', local: true, send: m => setTimeout(() => { deliver(room.handle('me', m, Date.now())); if (room.aiQueue.length) setTimeout(() => deliver(room.runFallbackAI(Date.now())), 1200); }, 0), close: () => clearInterval(iv) };
  deliver(room.connect('me', auth ? auth.name : 'Sen', Date.now()));
  window.__kursuLocal = room; // yalnızca antrenman modu: geliştirici testi
}
function leaveRoom() {
  if (net) net.close(); net = null; S = null; st = null;
  try { history.replaceState(null, '', location.pathname); } catch {}
  $('#chat').classList.remove('on'); $('#voteBar').classList.remove('on');
  if (auth && serverOk) enterLobby(); else show('login');
}
function send(m) { if (net) net.send(m); }

function onMsg(m) {
  switch (m.t) {
    case 'welcome': myUid = m.you; clockOff = m.now - Date.now(); chatMsgs = m.chat || []; renderChat(); break;
    case 'state': {
      const prevPhase = S && S.phase;
      S = m.s; st = Object.assign({}, S.st, { provs: provsFor(S.st.seed) });
      if (prevPhase && prevPhase !== S.phase) onPhase(prevPhase);
      route(); break;
    }
    case 'err': toast(m.msg, false); break;
    case 'toast': toast(m.msg, true); break;
    case 'chat': chatMsgs.push(m.m); if (chatMsgs.length > 200) chatMsgs.shift(); if (!chatOpen && m.m.uid !== myUid) { chatUnread++; } renderChat(); break;
    case 'vote': queueEvent(() => showVote(m.v)); window.FX && FX.gavel(); break;
    case 'kicked': toast('Oda sahibi seni odadan çıkardı.', false); kicked = true; leaveRoom(); break;
    case 'hide': { const x = chatMsgs.find(c => c.id === m.id); if (m.kind === 'chat' && x) { x.hidden = true; renderChat(); } break; }
    case 'kurultay': queueEvent(() => kurultayModal(m.r)); window.FX && FX.chime(); break;
    case 'debateEnd': queueEvent(() => debateEndModal(m.r)); window.FX && FX.chime(); break;
    case 'talk': window.FX && FX.notify(); break;
    case 'local': queueEvent(() => localModal(m.r)); window.FX && FX.chime(); break;
    case 'referendum': queueEvent(() => refModal(m.r)); break;
    case 'report': queueEvent(() => yearReport(m.r)); break;
    case 'partyVote': queueEvent(() => openModal(`<div class="sub">PARTİ İÇİ OYLAMA</div><div class="h3" style="margin-top:4px">Bakan değişikliği</div><div class="vt"><div><b>${m.r.yes}</b><small>Evet</small></div><div><b>${m.r.no}</b><small>Hayır</small></div></div><div class="verdict" style="color:${m.r.ok ? 'var(--ok)' : 'var(--bad)'}">${m.r.ok ? 'Bakan değişti' : 'Bakan görevde kaldı'}</div><button class="btn primary" style="width:100%;margin-top:14px" data-close>Tamam</button>`)); break;
    case 'full': toast('Oda dolu.', false); leaveRoom(); break;
  }
}
function onPhase(prev) {
  unreadNews++;
  if (S.phase === 'campaign' && prev === 'termend') { toast('Yeni seçim kampanyası başladı!'); tab = 'gundem'; }
  if (S.phase === 'govern' && prev !== 'govern') { gtab = 'ozet'; }
}

// ================= YÖNLENDİRME =================
function route() {
  if (!S) return;
  const inParty = !!myP();
  if (!inParty && !spectate && S.phase !== 'night' && S.phase !== 'debate') return renderPick();
  $('#modBtn').hidden = S.owner !== myUid;
  refreshNeg();
  if (S.phase === 'campaign') { if (screen !== 'game') { show('game'); buildMap($('#map')); } render(); }
  else if (S.phase === 'debate') { renderDebate(); }
  else if (S.phase === 'night') { if (nightKey !== st.term) { nightKey = st.term; nightShown = false; startNight(); } else if (nightShown) renderResults(); }
  else if (S.phase === 'coalition') { if (screen !== 'results') show('results'); renderResults(); }
  else if (S.phase === 'govern' || S.phase === 'termend') {
    if (screen !== 'gov') { show('gov'); buildMap($('#gmap')); }
    gRender();
    if (S.phase === 'termend' && termKey !== st.term) { termKey = st.term; queueEvent(termEndModal); }
  }
  renderVoteBar();
}
function render() { if (!st) return; if (screen === 'debate') return renderDebate(); if (screen === 'game') renderCampaign(); else if (screen === 'gov') gRender(); else if (screen === 'results') renderResults(); else if (screen === 'pick') renderPick(); }

// ================= HARİTA =================
function buildMap(svg) {
  svg.setAttribute('viewBox', `0 0 ${MAP.w} ${MAP.h}`);
  svg.innerHTML = MAP.provs.map((p, i) => `<path data-i="${i}" d="${p.d}"><title>${esc(p.n)}</title></path>`).join('');
}
$('#map').addEventListener('click', e => { const i = e.target.getAttribute('data-i'); if (i != null) { sel = +i; $('#mapHint').style.display = 'none'; setTab('il'); } });
$('#gmap').addEventListener('click', e => { const i = e.target.getAttribute('data-i'); if (i != null) { gsel = +i; gSetTab('il'); } });
function provColor(i) {
  const s = st.polls.prov[i]; let a = 0; s.forEach((v, j) => { if (v > s[a]) a = j; });
  let b = -1; s.forEach((v, j) => { if (j !== a && (b < 0 || v > s[b])) b = j; });
  return [st.parties[a].color, Math.min(1, 0.6 + (s[a] - (b < 0 ? 0 : s[b])) * 2.5)];
}
function paintMap() {
  document.querySelectorAll('#map path').forEach(el => { const i = +el.dataset.i; const [c, o] = provColor(i); el.style.fill = c; el.style.fillOpacity = o; el.classList.toggle('sel', i === sel); });
  const s = $('#map path.sel'); if (s) s.parentNode.appendChild(s);
}

// ================= ZAMANLAYICI & HAZIR =================
function activeUsers() { return Object.keys(S.online).filter(u => S.online[u] && st.users[u] && st.users[u].party != null); }
function timerText() {
  if (!S) return '';
  if (S.paused) return '⏸';
  if (!S.deadline) return net && net.local ? '' : t('waitAll');
  const s = Math.max(0, Math.ceil((S.deadline - now()) / 1000));
  return `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function readyLabel() {
  const act = activeUsers(); const r = act.filter(u => S.ready[u]).length; const on = !!S.ready[myUid];
  return [(on ? '✓ ' : '') + t('ready') + (act.length > 1 ? ` ${r}/${act.length}` : ''), on];
}
setInterval(() => {
  if (!S) return;
  const tt = timerText();
  for (const id of ['#hTimer', '#gTimer']) { const el = $(id); if (el) { el.textContent = tt; el.hidden = !tt; el.classList.toggle('low', S.deadline && S.deadline - now() < 10000); } }
  renderVoteBarTimer();
}, 500);
function setReadyBtn(el) { const [l, on] = readyLabel(); el.textContent = l; el.classList.toggle('on', on); el.disabled = !myP(); }
$('#readyBtn').onclick = () => { const u = meU(); if (!S.ready[myUid] && u && u.ap > 0 && !$('#readyBtn')._w) { $('#readyBtn')._w = 1; toast(`Daha ${u.ap} AP'n var. Yine de hazır olmak için tekrar bas.`, false); return; } $('#readyBtn')._w = 0; send({ t: 'ready', v: !S.ready[myUid] }); };
$('#gReady').onclick = () => send({ t: 'ready', v: !S.ready[myUid] });

// ================= PARTİ SEÇİMİ =================
function renderPick() {
  if (screen !== 'pick') show('pick');
  $('#pickRoom').textContent = `${S.name} · ${S.id}`;
  document.querySelectorAll('#pickSeg button').forEach(b => b.classList.toggle('on', b.dataset.m === pickMode));
  const b = $('#pickBody');
  if (pickMode === 'party') {
    const list = st.parties.filter(p => !p.independent && !p.dissolved);
    b.innerHTML = `<div class="plist">${list.map(p => { const mem = [p.leader, ...p.members].filter(Boolean).map(u => st.users[u] ? `<span class="${S.online[u] ? 'on-dot' : 'off-dot'}"></span>${esc(st.users[u].name)}` : '').join(' · ');
      return `<div class="prom"><div class="logo" style="background:${p.color}">${esc(p.short)}</div><div class="t"><b>${esc(p.name)}</b><small>${p.leader ? 'Genel başkan: ' + esc(p.leaderName) : 'Yapay zeka yönetiyor · başına geçebilirsin'} · ${E.ideologyLabel(p.econ, p.soc)} · anket ${pct(st.polls.shown[p.id])}${S.phase === 'govern' && st.result ? ' · ' + (st.result.seats[p.id] || 0) + ' vekil' : ''}</small>${mem ? `<div class="members">${mem}</div>` : ''}</div><button data-joinp="${p.id}">${p.leader ? 'Üye ol' : 'Başına geç'}</button></div>`; }).join('')}</div>`;
  } else if (pickMode === 'found') {
    const used = new Set(st.parties.map(p => p.color));
    if (!pickColor || used.has(pickColor)) pickColor = E.PARTY_COLORS.find(c => !used.has(c));
    b.innerHTML = `<form class="card glass" id="foundForm" style="max-width:560px">
      <div class="preview"><div class="logo" id="pvLogo" style="background:${pickColor}">YP</div><div><b id="pvName" class="serif" style="font-size:19px">Yeni Parti</b><div class="sub" id="pvIdeo">Merkez, ılımlı</div></div></div>
      <div class="field row2"><div><label>Parti adı</label><input type="text" id="fName" maxlength="40" required placeholder="Örn. Umut Partisi"></div><div><label>Kısaltma</label><input type="text" id="fShort" maxlength="4" required placeholder="UP"></div></div>
      <div class="field"><label>Parti rengi</label><div class="swatches">${E.PARTY_COLORS.map(c => `<button type="button" data-col="${c}" style="background:${c}" class="${c === pickColor ? 'sel' : ''} ${used.has(c) ? 'taken' : ''}"></button>`).join('')}</div></div>
      ${ideoFields()}
      <button class="btn gold" style="width:100%">Partiyi kur ve genel başkan ol</button>
      <p class="sub" style="margin-top:8px">Genel başkan olarak ulusal vaatleri sen verirsin, partine katılan oyuncular il il kampanya yürütür.</p></form>`;
    updPreview();
  } else {
    const opts = st.provs.map(p => [p.name, p.idx]).sort((a, c) => a[0].localeCompare(c[0], 'tr'));
    const taken = new Set(st.parties.filter(p => p.independent).map(p => p.homeProv));
    b.innerHTML = `<form class="card glass" id="indepForm" style="max-width:560px"><p class="sub" style="line-height:1.6;margin-bottom:14px">Bağımsız aday sadece kendi ilinde yarışır. Baraj yok. Ulusal vaat veremez ama yerel vaatleri ve mitingleriyle o ilden milletvekili çıkarabilir. Mecliste kilit oy olabilirsin.</p>
      <div class="field"><label>Aday olacağın il</label><select id="iProv">${opts.map(([n, i]) => `<option value="${i}" ${taken.has(i) ? 'disabled' : ''}>${esc(n)} · ${st.provs[i].seats} vekil${taken.has(i) ? ' (dolu)' : ''}</option>`).join('')}</select></div>
      ${ideoFields()}<button class="btn gold" style="width:100%">Bağımsız aday ol</button></form>`;
  }
}
function ideoFields() { return `<div class="field"><label>Ekonomi</label><input type="range" id="fEcon" min="-100" max="100" value="0"><div class="axis"><span>Sol · devletçi</span><span>Sağ · serbest piyasa</span></div></div><div class="field"><label>Toplum</label><input type="range" id="fSoc" min="-100" max="100" value="0"><div class="axis"><span>Liberal</span><span>Muhafazakâr</span></div></div>`; }
function updPreview() {
  if (!$('#pvName')) return;
  const name = $('#fName').value.trim() || 'Yeni Parti';
  $('#pvName').textContent = name; $('#pvLogo').textContent = ($('#fShort').value.trim() || name.split(/\s+/).map(w => w[0]).join('').slice(0, 3)).toLocaleUpperCase('tr-TR');
  $('#pvLogo').style.background = pickColor; $('#pvIdeo').textContent = E.ideologyLabel($('#fEcon').value / 100, $('#fSoc').value / 100);
}
$('#pickSeg').onclick = e => { const b = e.target.closest('button'); if (b) { pickMode = b.dataset.m; renderPick(); } };
$('#pickBody').addEventListener('input', updPreview);
$('#pickBody').addEventListener('click', e => {
  const c = e.target.closest('[data-col]'); if (c) { pickColor = c.dataset.col; document.querySelectorAll('[data-col]').forEach(x => x.classList.toggle('sel', x === c)); updPreview(); return; }
  const j = e.target.closest('[data-joinp]'); if (j) send({ t: 'join', mode: 'party', pid: +j.dataset.joinp });
});
$('#pickBody').addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'foundForm') send({ t: 'join', mode: 'found', name: $('#fName').value, short: $('#fShort').value, color: pickColor, econ: $('#fEcon').value / 100, soc: $('#fSoc').value / 100 });
  else send({ t: 'join', mode: 'indep', prov: +$('#iProv').value, econ: $('#fEcon').value / 100, soc: $('#fSoc').value / 100 });
});
$('#pickBack').onclick = leaveRoom;
$('#watchBtn').onclick = () => { spectate = true; screen = null; route(); };

// ================= KAMPANYA =================
function setTab(x) { tab = x; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === x)); if (x === 'gundem') unreadNews = 0; renderPanel(); }
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.t); };
function renderCampaign() {
  const u = meU(), P = myP();
  $('#hWeek').textContent = `Hafta ${Math.min(st.week, st.maxWeeks)}/${st.maxWeeks}${st.term > 1 ? ' · ' + st.term + '. dönem' : ''}`;
  $('#hAp').innerHTML = 'AP ' + Array.from({ length: E.AP_PER_TURN }, (_, i) => `<i class="${u && i < u.ap ? '' : 'off'}"></i>`).join('');
  if (P) { const cr = E.credibility(P); $('#hCred').textContent = 'Güven ' + pct(cr, 0); $('#hCred').style.color = cr < 0.8 ? 'var(--bad)' : ''; $('#hCred').hidden = false; } else $('#hCred').hidden = true;
  setReadyBtn($('#readyBtn'));
  const order = st.parties.filter(p => !p.dissolved).map(p => p.id).sort((a, b) => st.polls.shown[b] - st.polls.shown[a]);
  $('#stack').innerHTML = order.map(j => `<i style="width:${st.polls.shown[j] * 100}%;background:${st.parties[j].color}"></i>`).join('');
  $('#legend').innerHTML = order.filter(j => !st.parties[j].independent || st.polls.shown[j] > 0.003).map(j => `<span><span class="dot" style="background:${st.parties[j].color}"></span>${P && j === P.id ? '<b>' : ''}${esc(st.parties[j].short)} ${pct(st.polls.shown[j])}${P && j === P.id ? '</b>' : ''}</span>`).join('');
  if (sel == null && P && P.independent) sel = P.homeProv;
  paintMap(); renderPanel();
}
function partyBars(shares, limit, hl) {
  const ord = shares.map((v, j) => [v, j]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0]).slice(0, limit || 99);
  const P = myP(); const mx = Math.max(ord.length ? ord[0][0] : 0.01, 0.01);
  return ord.map(([v, j]) => `<div class="bar"><span>${P && j === P.id ? '<b>' : ''}${esc(st.parties[j].short)}${P && j === P.id ? '</b>' : ''}</span><span class="tr"><i style="width:${Math.min(100, v * 100 / mx)}%;background:${st.parties[j].color}"></i></span><span>${pct(v)}</span></div>`).join('');
}
function stars(v) { const n = Math.max(1, Math.min(5, Math.round(v * 30))); return '★'.repeat(n) + '☆'.repeat(5 - n); }
function renderPanel() {
  const b = $('#pbody'); if (!b) return;
  if (tab === 'akis' && document.activeElement && document.activeElement.id === 'postIn') return;
  b.innerHTML = tab === 'il' ? ilPanel() : tab === 'vaat' ? vaatPanel() : tab === 'anket' ? anketPanel() : tab === 'akis' ? feedPanel() : gundemPanel();
}
function ilPanel() {
  if (sel == null) return '<p class="empty">Haritada bir il seç.</p>';
  const q = st.provs[sel], P = myP(), u = meU(); const ap = u ? u.ap : 0;
  const needs = E.ISSUES.slice().sort((a, c) => q.need[c] - q.need[a]).slice(0, 4);
  const mine = P ? P.promises.filter(x => x.prov === sel) : [];
  const indepBlocked = P && P.independent && P.homeProv !== sel;
  return `<div class="h3">${esc(q.name)}</div>
  <div class="sub">${E.REGION_LABEL[q.region]} · ${fmt(q.pop)} nüfus · ${fmt(q.voters)} seçmen · <b style="color:var(--text)">${q.seats} milletvekili</b></div>
  <div class="sec"><h4>Seçmenin öncelikleri</h4>${needs.map(k => `<div class="bar"><span>${E.ISSUE_LABEL[k]}</span><span class="tr"><i style="width:${q.need[k] * 100 / q.need[needs[0]]}%;background:var(--gold)"></i></span><span>${st.salience[k] > 1 ? '🔥' : ''}</span></div>`).join('')}</div>
  <div class="sec"><h4>İl anketi</h4>${partyBars(st.polls.prov[sel], 5)}</div>
  ${P ? `<div class="sec"><h4>Kampanya · ${ap} AP kaldı</h4>${indepBlocked ? '<p class="empty">Bağımsız aday olarak sadece kendi ilinde çalışabilirsin.</p>' : `
    <div class="acts">
      <button class="act" data-a="miting" ${ap < 3 ? 'disabled' : ''}><b>Miting</b><small>3 AP · il + komşular</small></button>
      <button class="act" data-a="saha" ${ap < 1 ? 'disabled' : ''}><b>Saha çalışması</b><small>1 AP · sadece bu il</small></button>
      <button class="act" data-a="reklam" ${ap < 4 ? 'disabled' : ''}><b>Reklam</b><small>4 AP · ${E.REGION_LABEL[q.region]}</small></button>
      <button class="act" data-a="yerel" ${ap < 2 ? 'disabled' : ''}><b>Yerel vaat</b><small>2 AP · bu ile özel</small></button>
    </div>`}</div>
  <div class="sec"><h4>Partinin bu ildeki vaatleri</h4>${mine.length ? '<div class="plist">' + mine.map(x => { const d = E.PROMISE_BY_ID[x.id]; return `<div class="prom done"><div class="t"><b>${esc(d.t)}</b><small>${E.ISSUE_LABEL[d.i]} · ${d.c} milyar ₺${x.by && st.users[x.by] ? ' · ' + esc(st.users[x.by].name) : ''}</small></div></div>`; }).join('') + '</div>' : '<p class="empty">Henüz yerel vaat yok.</p>'}</div>` : '<p class="sub sec">İzleyici modundasın.</p>'}
  <p class="sub" style="margin-top:14px">Komşu iller: ${esc(q.nb.map(i => st.provs[i].name).join(', '))}</p>`;
}
function budgetBlock(P) {
  const space = P.independent ? 150 : E.FISCAL_SPACE;
  const cost = E.promiseCost(P), cr = E.credibility(P), w = Math.min(100, cost / (space * 1.6) * 100);
  return `<div class="card glass" style="padding:14px;border-radius:16px"><div style="display:flex;justify-content:space-between;font-size:13px"><span>Vaatlerin toplam maliyeti</span><b>${fmt(cost)} / ${fmt(space)} milyar ₺</b></div>
    <div class="meter" style="margin-top:9px"><i style="width:${w}%;background:${cost > space ? 'var(--bad)' : 'var(--gold)'}"></i><span class="mark" style="left:${100 / 1.6}%"></span></div>
    <div class="sub" style="margin-top:8px">Güvenilirlik <b style="color:${cr < .8 ? 'var(--bad)' : 'var(--ok)'}">${pct(cr, 0)}</b>. Bütçeyi aşan ya da ideolojiye ters vaatler seçmeni soğutur.</div></div>`;
}
function vaatPanel() {
  const P = myP(); if (!P) return '<p class="empty">Bir partiye katıl.</p>';
  const u = meU(); const lead = isLeader();
  const nat = E.PROMISES.filter(d => d.s === 'N'); const local = P.promises.filter(x => x.prov != null);
  return budgetBlock(P) + (P.independent ? '' : `
  <div class="sec"><h4>Ulusal vaatler · 2 AP${lead ? '' : ' · sadece genel başkan verebilir'}</h4><div class="plist">${nat.map(d => { const has = P.promises.some(x => x.id === d.id);
    const fit = d.lean && d.lean * P.econ < -0.1 ? ' · <span style="color:var(--bad)">ideolojine ters</span>' : '';
    return `<div class="prom ${has ? 'done' : ''}"><div class="t"><b>${esc(d.t)}</b><small>${E.ISSUE_LABEL[d.i]}${st.salience[d.i] > 1 ? ' 🔥' : ''} · ${d.c ? d.c + ' milyar ₺' : 'maliyetsiz'}${fit}</small></div><button data-p="${d.id}" ${has || u.ap < 2 || !lead ? 'disabled' : ''}>${has ? 'Verildi' : 'Ver'}</button></div>`; }).join('')}</div></div>`) +
  `<div class="sec"><h4>Yerel vaatler (${local.length})</h4>${local.length ? '<div class="plist">' + local.map(x => { const d = E.PROMISE_BY_ID[x.id]; return `<div class="prom done"><div class="t"><b>${esc(st.provs[x.prov].name)}: ${esc(d.t)}</b><small>${d.c} milyar ₺${x.by && st.users[x.by] ? ' · ' + esc(st.users[x.by].name) : ''}</small></div></div>`; }).join('') + '</div>' : '<p class="empty">Yerel vaat için haritadan il seç.</p>'}</div>`;
}
function spark() {
  const H = st.pollHistory, W = 340, Ht = 110; if (H.length < 2) return '<p class="empty">Grafik ikinci haftadan itibaren görünür.</p>';
  const max = Math.max(...H.flatMap(h => h.shares)) * 1.1; const P = myP();
  const x = i => i / (H.length - 1) * (W - 10) + 5, y = v => Ht - 6 - (v || 0) / max * (Ht - 12);
  return `<svg viewBox="0 0 ${W} ${Ht}" style="width:100%">${st.parties.filter(p => !p.dissolved).map(p => `<polyline fill="none" stroke="${p.color}" stroke-width="${P && p.id === P.id ? 3 : 1.6}" stroke-linejoin="round" points="${H.map((h, i) => x(i) + ',' + y(h.shares[p.id])).join(' ')}"/>`).join('')}</svg>`;
}
function partyRow(p, val) {
  const P = myP(); const mem = [p.leader, ...p.members].filter(u => u && st.users[u]);
  return `<div class="party-row"><div class="logo" style="background:${p.color}">${esc(p.short)}</div><div class="t"><b>${esc(p.name)}</b>${P && P.id === p.id ? ' <span class="pill" style="padding:2px 8px">Senin partin</span>' : ''}<small>${p.leader ? esc(p.leaderName) : 'Yapay zeka'} · ${p.independent ? 'Bağımsız · ' + esc(st.provs[p.homeProv].name) : E.ideologyLabel(p.econ, p.soc)}</small>${mem.length ? `<div class="members">${mem.map(u => `<span class="${S.online[u] ? 'on-dot' : 'off-dot'}"></span>${esc(st.users[u].name)}${u === p.leader ? ' ★' : ''}`).join(' · ')}</div>` : ''}</div><div class="v">${val}</div></div>`;
}
function anketPanel() {
  const ord = st.parties.filter(p => !p.dissolved).sort((a, b) => st.polls.shown[b.id] - st.polls.shown[a.id]);
  const P = myP();
  return `<div class="h3">Genel anket</div><div class="sub">Hata payı ±1,5 puan · Baraj %${Math.round((st.threshold || E.THRESHOLD) * 100)} (bağımsızlara baraj yok)</div>
  <div class="sec">${ord.map(p => partyRow(p, `<span style="color:${!p.independent && st.polls.shown[p.id] < (st.threshold || E.THRESHOLD) ? 'var(--dim)' : ''}">${pct(st.polls.shown[p.id])}</span>`)).join('')}</div>
  <div class="sec"><h4>Haftalık seyir</h4>${spark()}</div>
  ${kurultayBlock()}${groupBlock()}
  ${P ? `<button class="btn ghost" style="width:100%;margin-top:10px" id="leaveParty">${P.independent ? 'Adaylıktan çekil' : 'Partiden ayrıl'}</button>` : ''}`;
}
function gundemPanel() { return `<div class="h3">Türkiye Gündemi</div><div class="sec news">${st.news.map(n => `<div class="n ${n.kind}"><em>${esc((n.label || 'Hafta ' + n.week).toLocaleUpperCase('tr-TR'))}</em><b>${esc(n.title)}</b>${n.body ? `<small>${esc(n.body)}</small>` : ''}</div>`).join('')}</div>`; }
$('#pbody').addEventListener('click', e => {
  if (e.target.id === 'leaveParty') { if (confirmLeave()) send({ t: 'leave' }); return; }
  const a = e.target.closest('[data-a]'), p = e.target.closest('[data-p]');
  if (a) {
    const k = a.dataset.a;
    if (k === 'miting' || k === 'saha') send({ t: 'act', a: { type: k, prov: sel } });
    else if (k === 'reklam') send({ t: 'act', a: { type: 'reklam', region: st.provs[sel].region } });
    else if (k === 'yerel') openLocal();
  } else if (p) send({ t: 'act', a: { type: 'vaat', promise: p.dataset.p } });
});
function confirmLeave() { const b = $('#leaveParty'); if (b._w) return true; b._w = 1; const mp = myMP(); b.textContent = mp ? `${mp.w} sandalyeyle birlikte ayrılırsın. Emin misin? Tekrar bas` : 'Emin misin? Tekrar bas'; return false; }
function openLocal() {
  const q = st.provs[sel], P = myP(), u = meU();
  const list = E.PROMISES.filter(d => d.s === 'L').sort((a, b) => q.need[b.i] - q.need[a.i]);
  openModal(`<div class="h3">${esc(q.name)} için vaat</div><div class="sub">Yıldızlar, vaadin bu ilin önceliklerine uyumunu gösterir.</div>
  <div class="plist sec">${list.map(d => { const has = P.promises.some(x => x.id === d.id && x.prov === sel);
    return `<div class="prom ${has ? 'done' : ''}"><div class="t"><b>${esc(d.t)}</b><small><span class="stars">${stars(q.need[d.i] * st.salience[d.i])}</span> · ${E.ISSUE_LABEL[d.i]} · ${d.c} milyar ₺</small></div><button data-lp="${d.id}" ${has || u.ap < 2 ? 'disabled' : ''}>${has ? 'Verildi' : 'Ver'}</button></div>`; }).join('')}</div>`);
}
$('#modalBox').addEventListener('click', e => {
  const b = e.target.closest('[data-lp]'); if (b) { send({ t: 'act', a: { type: 'vaat', promise: b.dataset.lp, prov: sel } }); closeModal(); }
  const c = e.target.closest('[data-cab]'); if (c) { send({ t: 'appoint', key: c.dataset.key, idx: +c.dataset.cab }); closeModal(); }
});

// ================= SEÇİM GECESİ =================
function startNight() {
  const r = st.result; show('night');
  const svg = $('#nightmap'); buildMap(svg); $('#nDone').disabled = true; svg.style.display = '';
  if (night3d) { night3d.dispose(); night3d = null; }
  const counted = [];
  if (window.FX3D) FX3D.night($('#night3d'), MAP).then(c => { if (!c || screen !== 'night') { if (c) c.dispose(); return; } night3d = c; svg.style.display = 'none'; for (const [i, col, sh] of counted) c.set(i, col, sh); });
  window.FX && FX.whoosh();
  const order = st.provs.map((_, i) => i).sort(() => Math.random() - 0.5);
  const run = new Array(st.parties.length).fill(0); let cast = 0, k = 0;
  const step = () => {
    if (screen !== 'night') return;
    const i = order[k++]; const pv = r.provVotes[i];
    pv.votes.forEach((v, j) => run[j] += v); cast += pv.cast;
    const w = pv.votes.indexOf(Math.max(...pv.votes));
    const el = svg.querySelector(`path[data-i="${i}"]`); if (el) el.style.fill = st.parties[w].color;
    const sh = pv.votes[w] / pv.cast; counted.push([i, st.parties[w].color, sh]); if (night3d) night3d.set(i, st.parties[w].color, sh);
    if (k % 2 === 0) window.FX && FX.tick();
    $('#nCount').textContent = pct(cast / r.totalCast, 1);
    $('#nTick').textContent = `${st.provs[i].name}: ${st.parties[w].short} birinci (${pct(pv.votes[w] / pv.cast)})`;
    const tot = run.reduce((a, b) => a + b, 0);
    $('#nBars').innerHTML = '<h4 style="font-size:11px;color:var(--dim);letter-spacing:.08em;margin-bottom:9px">MİLLETVEKİLİ · GENEL</h4>' + partyBars(run.map(v => v / tot), 8);
    if (k < order.length) setTimeout(step, 110 + Math.random() * 110);
    else { $('#nTick').textContent = 'Bütün sandıklar açıldı.'; $('#nDone').disabled = false; $('#nCount').textContent = '%100'; window.FX && FX.chime(); }
  };
  setTimeout(step, 700);
}
let night3d = null;
$('#nDone').onclick = () => { nightShown = true; if (night3d) { night3d.dispose(); night3d = null; } show('results'); renderResults(); };
function hemiData(seats) {
  const order = st.parties.map(p => p.id).filter(j => seats[j] > 0).sort((a, b) => (st.parties[a].independent - st.parties[b].independent) || st.parties[a].econ - st.parties[b].econ);
  const rows = 12, R0 = 0.38, pts = [];
  const radii = Array.from({ length: rows }, (_, i) => R0 + (1 - R0) * i / (rows - 1));
  const sumR = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map(r => Math.round(E.TOTAL_SEATS * r / sumR)); counts[rows - 1] += E.TOTAL_SEATS - counts.reduce((a, b) => a + b, 0);
  radii.forEach((r, ri) => { const n = counts[ri]; for (let s = 0; s < n; s++) { const a = Math.PI * (1 - s / (n - 1)); pts.push({ a, x: Math.cos(a) * r, y: Math.sin(a) * r, row: ri }); } });
  pts.sort((p, q) => q.a - p.a);
  const cols = []; order.forEach(j => { for (let s = 0; s < seats[j]; s++) cols.push(st.parties[j].color); });
  return { pts, cols };
}
function hemicycle(seats) {
  const order = st.parties.map(p => p.id).filter(j => seats[j] > 0).sort((a, b) => (st.parties[a].independent - st.parties[b].independent) || st.parties[a].econ - st.parties[b].econ);
  const rows = 12, R0 = 0.38, pts = [];
  const radii = Array.from({ length: rows }, (_, i) => R0 + (1 - R0) * i / (rows - 1));
  const sumR = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map(r => Math.round(E.TOTAL_SEATS * r / sumR)); counts[rows - 1] += E.TOTAL_SEATS - counts.reduce((a, b) => a + b, 0);
  radii.forEach((r, ri) => { const n = counts[ri]; for (let s = 0; s < n; s++) { const a = Math.PI * (1 - s / (n - 1)); pts.push({ a, x: Math.cos(a) * r, y: Math.sin(a) * r }); } });
  pts.sort((p, q) => q.a - p.a);
  const cols = []; order.forEach(j => { for (let s = 0; s < seats[j]; s++) cols.push(st.parties[j].color); });
  const W = 400, H = 215, sc = 190;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%">${pts.map((p, i) => `<circle cx="${(W / 2 + p.x * sc).toFixed(1)}" cy="${(H - 8 - p.y * sc).toFixed(1)}" r="4.1" fill="${cols[i] || '#2a2f3b'}"/>`).join('')}<text x="${W / 2}" y="${H - 22}" text-anchor="middle" fill="#eef0f5" font-family="Fraunces,Georgia,serif" font-size="30">600</text><text x="${W / 2}" y="${H - 6}" text-anchor="middle" fill="#9aa1b2" font-size="10">çoğunluk 301</text></svg>`;
}
function coalBox() {
  const c = S.coal, P = st.parties;
  if (S.phase === 'night') return `<div class="banner-wait">Koalisyon görüşmeleri birazdan başlayacak. <button class="readyb ${S.ready[myUid] ? 'on' : ''}" id="nightReady" style="margin-inline-start:8px">${readyLabel()[0]}</button></div>`;
  if (S.phase !== 'coalition' || !c) return '';
  const pres = P[c.president]; const me = myP();
  const secs = Math.max(0, Math.ceil((c.deadline - now()) / 1000));
  let inner = '';
  if (pres.leader === myUid) {
    if (!c.offer) inner = `<p class="sub" style="margin-bottom:9px">Hiçbir parti 301'e ulaşamadı. Ortak seç ve teklif gönder:</p>${c.options.map((o, i) => `<div class="coal"><span>${o.set.map(j => `<span class="dot" style="background:${P[j].color}"></span>${esc(P[j].short)}${P[j].human ? ' 👤' : ''}`).join(' + ')} · <b>${o.seats}</b></span><button class="btn primary" style="padding:7px 14px;font-size:12px" data-coal="${i}">Teklif et</button></div>`).join('')}<button class="btn ghost" style="width:100%;margin-top:6px" data-coal="-1">Azınlık hükümeti kur</button>`;
    else inner = `<p>Teklifin: <b>${c.offer.map(j => esc(P[j].short)).join(' + ')}</b></p><p class="sub">${Object.entries(c.answers).map(([j, v]) => `${esc(P[j].short)}: ${v === true ? '✓ kabul' : v === false ? '✗ ret' : 'cevap bekleniyor'}`).join(' · ')}</p>`;
  } else if (me && c.offer && c.offer.includes(me.id) && me.leader === myUid && c.answers[me.id] === null) {
    inner = `<p style="line-height:1.6">${esc(pres.leaderName || pres.short)} (${esc(pres.short)}) sana hükümet ortaklığı teklif ediyor: <b>${c.offer.map(j => esc(P[j].short)).join(' + ')}</b>, ${c.offer.reduce((a, j) => a + st.result.seats[j], 0)} sandalye.</p><div style="display:flex;gap:8px;margin-top:12px"><button class="btn gold" style="flex:1" data-ans="1">Kabul et</button><button class="btn ghost" style="flex:1" data-ans="0">Reddet</button></div>`;
  } else inner = `<p class="sub">${c.offer ? `Masada: ${c.offer.map(j => esc(P[j].short)).join(' + ')}. Cevaplar bekleniyor.` : `${esc(pres.short)} ortak arıyor.`}</p>`;
  return `<div class="card glass coalbox"><div style="display:flex;justify-content:space-between;align-items:center"><div class="h3">Koalisyon görüşmeleri</div><span class="pill">⏱ ${secs} sn</span></div><div class="sec">${inner}</div></div>`;
}
function renderResults() {
  const r = st.result; if (!r) return; const P = st.parties; const me = myP();
  if (screen !== 'results') show('results');
  const pres = P[r.president];
  const ord = P.slice().sort((a, b) => r.natShare[b.id] - r.natShare[a.id]);
  let verdict = '';
  if (me) { if (r.president === me.id) verdict = `Tebrikler! ${esc(me.leaderName)} Türkiye'nin yeni cumhurbaşkanı.`; else if (r.seats[me.id] > 0) verdict = `${esc(me.short)} meclise ${r.seats[me.id]} milletvekiliyle girdi.`; else verdict = me.independent ? 'Bağımsız aday seçilemedi.' : `${esc(me.short)} %${Math.round((st.threshold || E.THRESHOLD) * 100)} barajını geçemedi.`; }
  $('#resWrap').innerHTML = `
  <div class="banner glass" style="border-color:${pres.color}"><div class="pill" style="margin-bottom:12px">Cumhurbaşkanı</div><h2>${esc(pres.leaderName || pres.short)}</h2><p>${esc(pres.name)} · ${r.round2 ? 'ikinci turda ' + pct(r.president === r.round2.a ? r.round2.sa : r.round2.sb) : 'ilk turda ' + pct(r.round1[r.president])}</p>${verdict ? `<p style="color:var(--text);margin-top:14px;font-weight:600">${verdict}</p>` : ''}</div>
  ${coalBox()}
  <div class="res-grid">
    <div class="card glass"><div class="h3">Meclis dağılımı</div><div class="hemi3d" id="hemiSlot" hidden></div><div id="hemiSvg">${hemicycle(r.seats)}</div>
      <table class="tbl"><tr><th>Parti</th><th class="r">Oy</th><th class="r">Sandalye</th></tr>${ord.filter(p => r.natShare[p.id] > 0.0005).map(p => `<tr><td><span class="dot" style="background:${p.color}"></span>${me && p.id === me.id ? '<b>' : ''}${esc(p.independent ? p.name : p.short)}${me && p.id === me.id ? '</b>' : ''}</td><td class="r">${pct(r.natShare[p.id])}</td><td class="r" style="${r.passed[p.id] ? '' : 'color:var(--dim)'}">${r.passed[p.id] ? r.seats[p.id] : 'baraj altı'}</td></tr>`).join('')}</table>
      <p class="sub" style="margin-top:10px">${fmt(r.totalCast)} geçerli oy</p></div>
    <div class="card glass"><div class="h3">Cumhurbaşkanlığı</div><div class="sec"><h4>1. tur</h4>${partyBars(r.round1)}</div>
      ${r.round2 ? `<div class="sec"><h4>2. tur</h4>${partyBars(P.map(p => p.id === r.round2.a ? r.round2.sa : p.id === r.round2.b ? r.round2.sb : 0), 2)}</div>` : '<p class="sub sec">Aday ilk turda %50\'yi geçti.</p>'}</div>
  </div>`;
  attachHemi3D();
}
function attachHemi3D() {
  const slot = $('#hemiSlot'); if (!slot || !window.FX3D) return;
  const r = st.result; const key = st.term + ':' + r.seats.join(',');
  slot.hidden = false;
  FX3D.hemi(slot, hemiData(r.seats), key).then(ok => { if (ok && $('#hemiSvg') && slot.isConnected) $('#hemiSvg').hidden = true; else slot.hidden = true; });
}
$('#resWrap').addEventListener('click', e => {
  if (e.target.id === 'nightReady') { send({ t: 'ready', v: !S.ready[myUid] }); return; }
  const c = e.target.closest('[data-coal]'); if (c) { send({ t: 'coalPick', idx: +c.dataset.coal }); return; }
  const a = e.target.closest('[data-ans]'); if (a) send({ t: 'coalAnswer', accept: a.dataset.ans === '1' });
});
setInterval(() => { if (S && S.phase === 'coalition' && screen === 'results') { const el = document.querySelector('.coalbox .pill'); if (el && S.coal) el.textContent = `⏱ ${Math.max(0, Math.ceil((S.coal.deadline - now()) / 1000))} sn`; } }, 1000);

// ================= YÖNETİM =================
function role() {
  const g = st.gov; const p = myP(); if (!g || !p) return 'izleyici';
  if (st.parties[g.president].leader === myUid) return 'cb';
  if (g.ministers.hazine && g.ministers.hazine.uid === myUid) return 'hazine';
  if (g.ministers.disisleri && g.ministers.disisleri.uid === myUid) return 'disisleri';
  if (g.parties.includes(p.id)) return p.leader === myUid ? 'ortak' : 'iktidar';
  if (st.result.seats[p.id] > 0) return p.leader === myUid ? 'muhalefet' : 'muhalefet-uye';
  return 'disarida';
}
const ROLE_LABEL = { cb: 'Cumhurbaşkanı', hazine: 'Hazine ve Maliye Bakanı', disisleri: 'Dışişleri Bakanı', ortak: 'Koalisyon ortağı lideri', iktidar: 'İktidar partisi üyesi', muhalefet: 'Muhalefet lideri', 'muhalefet-uye': 'Muhalefet partisi üyesi', disarida: 'Meclis dışı', izleyici: 'İzleyici' };
const canBudget = () => ['cb', 'hazine'].includes(role());
const canDip = () => ['cb', 'disisleri'].includes(role());
function satColor(v) { const k = Math.max(0, Math.min(1, (v - 30) / 45)); return `rgb(${Math.round(229 - 182 * k)},${Math.round(72 + 119 * k)},${Math.round(77 + 36 * k)})`; }
function tabsFor() {
  const r = role(); const x = [['ozet', 'Özet'], ['butce', 'Bütçe'], ['vaat', 'Vaatler'], ['meclis', 'Meclis'], ['dis', 'Dış politika']];
  if (r === 'cb') x.push(['kabine', 'Kabine']);
  x.push(['partiler', 'Partiler'], ['akis', 'Akış']);
  if (st.local) x.push(['yerel', 'Belediyeler']);
  x.push(['il', 'İl'], ['gundem', 'Gündem']);
  return x;
}
function gSetTab(x) { gtab = x; gRender(); }
$('#gTabs').onclick = e => { const b = e.target.closest('button'); if (b) gSetTab(b.dataset.t); };
function gRender() {
  const g = st.gov; if (!g) return;
  $('#gQ').textContent = Gv.quarterLabel(Math.min(g.q, g.maxQ));
  $('#gAppr').innerHTML = `Halk desteği <b style="color:${g.approval < 40 ? 'var(--bad)' : g.approval > 55 ? 'var(--ok)' : 'var(--text)'}">${pct(g.approval / 100, 0)}</b>`;
  $('#gRole').textContent = ROLE_LABEL[role()];
  setReadyBtn($('#gReady'));
  const r = st.result, P = st.parties; const gs = g.parties.reduce((a, j) => a + r.seats[j], 0);
  $('#gStrip').innerHTML = `<div class="stack">${P.filter(p => r.seats[p.id]).sort((a, b) => (g.parties.includes(b.id) - g.parties.includes(a.id)) || r.seats[b.id] - r.seats[a.id]).map(p => `<i style="width:${r.seats[p.id] / 6}%;background:${p.color};opacity:${g.parties.includes(p.id) ? 1 : .45}"></i>`).join('')}</div><div class="legend"><span>Hükümet <b>${g.parties.map(j => esc(P[j].short)).join(' + ')}</b> · ${gs}/600 ${gs < 301 ? '<span style="color:var(--bad)">(azınlık)</span>' : ''}</span><span>Harita: il memnuniyeti</span></div>`;
  const tabs = tabsFor(); if (!tabs.some(([k]) => k === gtab)) gtab = 'ozet';
  $('#gTabs').innerHTML = tabs.map(([k, l]) => `<button data-t="${k}" class="${k === gtab ? 'on' : ''}">${l}${k === 'meclis' && S.pending.length ? ' •' : ''}</button>`).join('');
  document.querySelectorAll('#gmap path').forEach(el => { const i = +el.dataset.i; el.style.fill = gtab === 'yerel' && st.local ? st.parties[st.local.winners[i]].color : satColor(g.provSat[i]); el.style.fillOpacity = .85; el.classList.toggle('sel', i === gsel); });
  // kaydırıcı sürüklenirken paneli yeniden çizme
  if (gtab === 'butce' && document.activeElement && document.activeElement.dataset && document.activeElement.dataset.bs) { $('#bsum').innerHTML = budgetSummary(); return; }
  gRenderPanel();
}
function sparkline(key) { const H = st.gov.hist; if (H.length < 2) return ''; const v = H.map(h => h[key]); const mn = Math.min(...v), mx = Math.max(...v), rg = mx - mn || 1; return `<svg viewBox="0 0 100 26" preserveAspectRatio="none"><polyline fill="none" stroke="#e9c46a" stroke-width="2" vector-effect="non-scaling-stroke" points="${v.map((x, i) => (i / (v.length - 1) * 100).toFixed(1) + ',' + (24 - (x - mn) / rg * 22).toFixed(1)).join(' ')}"/></svg>`; }
function kpi(label, key, val, goodDown) {
  const H = st.gov.hist; const prev = H.length > 1 ? H[H.length - 2][key] : null; const cur = H[H.length - 1][key];
  let d = ''; if (prev != null) { const dd = cur - prev; const good = goodDown ? dd < 0 : dd > 0; if (Math.abs(dd) >= 0.05) d = `<span class="d ${good ? 'up' : 'down'}">${dd > 0 ? '▲' : '▼'}${n1(Math.abs(dd))}</span>`; }
  return `<div class="kpi"><small>${label}</small><b>${val}</b>${d}${sparkline(key)}</div>`;
}
function gRenderPanel() {
  const g = st.gov; if (!g) return;
  if (gtab === 'akis' && document.activeElement && document.activeElement.id === 'postIn') return;
  if (gtab === 'meclis' && document.activeElement && document.activeElement.closest && document.activeElement.closest('.ansForm')) return;
  const fn = { ozet: gOzet, butce: gButce, vaat: gVaat, meclis: gMeclis, dis: gDis, kabine: gKabine, partiler: gPartiler, akis: feedPanel, yerel: gYerel, il: gIl, gundem: gundemPanel }[gtab] || gOzet;
  $('#gBody').innerHTML = fn();
}
function gOzet() {
  const g = st.gov, e = g.econ, P = st.parties; const r = role();
  const kept = g.projects.filter(p => p.status === 'tamam').length;
  const warn = [];
  if (r === 'cb' && !g.budgetPassed) warn.push(`<b>${Gv.quarterLabel(g.q).slice(0, 4)} bütçesi henüz meclisten geçmedi.</b> Meclis sekmesinden ya da Bütçe sekmesinden gönder.`);
  if (r === 'cb' && (!g.ministers.hazine || !g.ministers.disisleri)) warn.push('<b>Boş bakanlık var.</b> Kabine sekmesinden ata (yoksa çeyrek sonunda otomatik atanır).');
  if (g.crisis === 'butce') warn.push('<b>Bütçe krizi:</b> Bütçe reddedildi, piyasalar tedirgin.');
  return `${warn.length ? `<div style="border:1px solid rgba(229,72,77,.5);border-radius:16px;padding:12px;margin-bottom:12px;font-size:13.5px;line-height:1.5">${warn.join('<br>')}</div>` : ''}
  ${myMP() ? `<p class="sub" style="margin-bottom:8px">Sen: ${myMP().prov != null ? esc(st.provs[myMP().prov].name) + ' milletvekili' : 'milletvekili'} · ${myMP().w} sandalyelik oy</p>` : ''}
  <div class="h3">Ülkenin durumu</div><div class="sub">${Gv.quarterLabel(Math.min(g.q, g.maxQ))} · dönemin ${Math.min(g.q, g.maxQ)}/${g.maxQ}. çeyreği</div>
  <div class="kpis sec">${kpi('Enflasyon (yıllık)', 'infl', '%' + n1(e.infl), true)}${kpi('İşsizlik', 'unemp', '%' + n1(e.unemp), true)}${kpi('Büyüme', 'growth', '%' + n1(e.growth), false)}${kpi('Bütçe açığı / GSYH', 'deficit', '%' + n1(e.deficit), true)}${kpi('Politika faizi', 'rate', '%' + n1(e.rate), false)}${kpi('Dolar/₺', 'fx', n1(e.fx), true)}${kpi('Kamu borcu / GSYH', 'debt', '%' + n1(e.debt), true)}${kpi('Halk desteği', 'approval', '%' + Math.round(g.approval), false)}</div>
  <div class="sec"><h4>Hükümet</h4><div class="party-row"><div class="logo" style="background:${P[g.president].color}">${esc(P[g.president].short)}</div><div class="t"><b>${esc(P[g.president].leaderName || P[g.president].short)}</b><small>Cumhurbaşkanı${P[g.president].human ? '' : ' (yapay zeka)'}</small></div></div>
  ${['hazine', 'disisleri'].map(k => { const m = g.ministers[k]; return `<div class="party-row"><div class="logo" style="background:#2a2f3b">${k === 'hazine' ? '₺' : '🌐'}</div><div class="t"><b>${m ? esc(m.name) + (m.uid ? ' 👤' : '') : 'Boş'}</b><small>${k === 'hazine' ? 'Hazine ve Maliye Bakanı' : 'Dışişleri Bakanı'}${m ? ' · yetkinlik ' + Math.round(m.comp * 100) : ''}</small></div></div>`; }).join('')}</div>
  <div class="sec"><h4>Vaat karnesi</h4><div class="meter"><i style="width:${kept / Math.max(1, g.projects.length) * 100}%;background:var(--ok)"></i></div><p class="sub" style="margin-top:6px">${kept}/${g.projects.length} vaat tamamlandı · ${g.projects.filter(p => p.status === 'yapimda').length} yapımda · ${g.projects.filter(p => p.status === 'bekliyor').length} bekliyor</p></div>`;
}
function sliderRow(id, label, val, min, max, step, shown, dis) { return `<div class="slider"><div class="top"><span>${label}</span><b id="${id}_v">${shown}</b></div><input type="range" data-bs="${id}" min="${min}" max="${max}" step="${step}" value="${val}" ${dis ? 'disabled' : ''}></div>`; }
function budgetSummary() { const e = st.gov.econ; return `<div class="card glass" style="padding:14px;border-radius:16px;background:#151a24"><div style="display:flex;justify-content:space-between;font-size:13px"><span>Gelir</span><b>%${n1(e.revenue)}</b></div><div style="display:flex;justify-content:space-between;font-size:13px"><span>Harcama + faiz + projeler</span><b>%${n1(e.spending + e.interest + e.projSpend)}</b></div><div style="display:flex;justify-content:space-between;font-size:15px;margin-top:6px"><span>Bütçe açığı (GSYH)</span><b style="color:${e.deficit > 5 ? 'var(--bad)' : e.deficit < 3 ? 'var(--ok)' : 'var(--gold)'}">%${n1(e.deficit)}</b></div><p class="sub" style="font-size:12px">%3'ün altı güven verir, %5'in üstü kuru ve enflasyonu zorlar.</p></div>`; }
function gButce() {
  const g = st.gov, e = g.econ, dis = !canBudget();
  return `${dis ? '<p class="sub" style="margin-bottom:10px">Bütçeyi cumhurbaşkanı ve Hazine ve Maliye Bakanı yönetir. Sen sadece görüntülüyorsun.</p>' : ''}<div id="bsum">${budgetSummary()}</div>
  <div class="sec"><h4>Para politikası</h4>${sliderRow('rate', 'Politika faizi', e.rate, 5, 80, 1, '%' + Math.round(e.rate), dis)}<p class="sub" style="margin-top:-6px">Reel faiz: ${n1(e.rate - e.infl)} puan.</p></div>
  <div class="sec"><h4>Vergiler (puan değişimi)</h4>${Gv.TAXES.map(x => sliderRow('t_' + x.k, x.t, g.tax[x.k], -5, 5, 1, (g.tax[x.k] > 0 ? '+' : '') + g.tax[x.k], dis)).join('')}</div>
  <div class="sec"><h4>Harcamalar</h4>${Gv.SPEND.map(s => sliderRow('s_' + s.k, s.t, g.spend[s.k], 0.6, 1.5, 0.05, '%' + Math.round(g.spend[s.k] * 100), dis)).join('')}</div>
  ${role() === 'cb' ? `<button class="btn gold" data-prop="budget" style="width:100%" ${g.budgetPassed ? 'disabled' : ''}>${g.budgetPassed ? 'Bu yılın bütçesi kabul edildi' : 'Bütçe kanununu meclise gönder'}</button>` : ''}`;
}
$('#gBody').addEventListener('input', e => {
  const k = e.target.dataset.bs; if (!k) return; const v = +e.target.value;
  $('#' + k + '_v').textContent = k === 'rate' ? '%' + v : k.startsWith('t_') ? (v > 0 ? '+' : '') + v : '%' + Math.round(v * 100);
});
$('#gBody').addEventListener('change', e => {
  const k = e.target.dataset.bs; if (!k) return; const v = +e.target.value;
  send({ t: 'budget', patch: k === 'rate' ? { rate: v } : k.startsWith('t_') ? { tax: { [k.slice(2)]: v } } : { spend: { [k.slice(2)]: v } } });
  setTimeout(() => e.target.blur(), 0);
});
const STATUS = { bekliyor: 'Bekliyor', yapimda: 'Yapımda', tamam: 'Tamamlandı', iptal: 'İptal' };
function gVaat() {
  const g = st.gov, can = role() === 'cb'; const lawLeft = 2 - g.lawsThisQ - S.pending.filter(p => p.kind === 'promise' || p.kind === 'reform').length;
  const rank = s => ['bekliyor', 'yapimda', 'tamam', 'iptal'].indexOf(s);
  const rows = g.projects.map((p, i) => [p, i]).sort((a, b) => rank(a[0].status) - rank(b[0].status));
  return `<div class="h3">Hükümetin vaatleri</div><div class="sub">Ulusal vaatler önce meclisten kanun olarak geçmeli. Yerel projeler doğrudan bütçeyle başlar.${can ? ` Bu çeyrek ${Math.max(0, lawLeft)} kanun teklifi hakkın var.` : ''}</div>
  <div class="plist sec">${rows.map(([p, i]) => { const d = E.PROMISE_BY_ID[p.id]; const pend = S.pending.some(v => v.kind === 'promise' && v.arg === i);
    let btn = '';
    if (can && p.status === 'bekliyor') btn = pend ? '<button disabled>Oylamada</button>' : p.needsLaw ? `<button class="main" data-law="${i}" ${lawLeft <= 0 ? 'disabled' : ''}>Kanun teklifi</button>` : `<button class="main" data-start="${i}">Başlat</button>`;
    if (can && (p.status === 'bekliyor' || p.status === 'yapimda') && !pend) btn += `<button data-cancel="${i}">İptal</button>`;
    return `<div class="prom ${p.status === 'tamam' ? 'done' : ''}"><div class="t"><b>${p.prov != null ? esc(st.provs[p.prov].name) + ': ' : ''}${esc(d.t)}</b><small><span class="st ${p.status}">${STATUS[p.status]}</span> · ${d.c} milyar ₺ · ${p.dur} çeyrek${g.parties.length > 1 ? ' · ' + esc(st.parties[p.party].short) : ''}${p.failed ? ' · ' + p.failed + ' kez reddedildi' : ''}</small>${p.status === 'yapimda' ? `<div class="prog"><i style="width:${p.progress / p.dur * 100}%"></i></div>` : ''}</div><div class="minbtns">${btn}</div></div>`; }).join('') || '<p class="empty">Hükümetin hiç vaadi yok.</p>'}</div>`;
}
function pendingList() {
  if (!S.pending.length) return '';
  const P = st.parties;
  return `<div class="sec"><h4>Meclis gündemi · oylamalar</h4>${S.pending.map(v => `<div class="prom"><div class="t"><b>${esc(v.title)}</b><small>Teklif: ${v.proposer != null && P[v.proposer] ? esc(P[v.proposer].short) : 'Bağımsız'} · ${Math.max(0, Math.ceil((v.deadline - now()) / 1000))} sn · ${Object.entries((v.choices && v.choices.party) || {}).map(([j, c]) => `${esc(P[j].short)} grubu: ${c === 'evet' ? 'Evet' : c === 'hayir' ? 'Hayır' : 'Çekimser'}`).join(', ')}${v.choices && v.choices.mp ? ` · ${Object.keys(v.choices.mp).length}/${(v.voters || []).length} vekil oy verdi` : ''}</small></div></div>`).join('')}</div>`;
}
function gMeclis() {
  const g = st.gov, r = role(), P = st.parties; const me = myP();
  const govSeats = g.parties.reduce((a, j) => a + st.result.seats[j], 0); const oppSeats = 600 - govSeats;
  const lawLeft = 2 - g.lawsThisQ - S.pending.filter(p => p.kind === 'promise' || p.kind === 'reform').length;
  let acts = '';
  if (r === 'cb') acts = `<div class="sec"><h4>Reform kanunları · bu çeyrek ${Math.max(0, lawLeft)} hak</h4><div class="plist">${Gv.REFORMS.map(rf => { const done = g.reformsDone.includes(rf.id); const pend = S.pending.some(v => v.kind === 'reform' && v.arg === rf.id); return `<div class="prom ${done ? 'done' : ''}"><div class="t"><b>${esc(rf.t)}</b><small>${esc(rf.d)}</small></div><div class="minbtns"><button class="main" data-reform="${rf.id}" ${done || pend || lawLeft <= 0 ? 'disabled' : ''}>${done ? 'Yasalaştı' : pend ? 'Oylamada' : 'Teklif et'}</button></div></div>`; }).join('')}</div>
    ${!g.budgetPassed ? '<button class="btn gold" data-prop="budget" style="width:100%;margin-top:12px">Bütçe kanununu meclise gönder</button>' : ''}
    <button class="btn ghost" style="width:100%;margin-top:10px" id="earlyCB">Seçimleri yenile (erken seçim)</button></div>`;
  else if (r === 'muhalefet') acts = `<div class="sec"><h4>Muhalefet lideri olarak · ${st.result.seats[me.id]} vekil</h4><div class="acts"><button class="act" data-opp="elestiri" ${me.lastCrit === g.q ? 'disabled' : ''}><b>Eleştiri kampanyası</b><small>Çeyrekte 1 kez</small></button><button class="act" data-prop="gensoru" ${g.ministers.hazine ? '' : 'disabled'}><b>Gensoru ver</b><small>Hazine bakanını düşür · 301</small></button><button class="act" data-prop="erken"><b>Erken seçim önergesi</b><small>Muhalefet ${oppSeats} · gereken 360</small></button></div></div>`;
  else if (r === 'ortak') acts = `<div class="sec"><h4>Koalisyon ortağı lideri</h4><button class="act" style="width:100%" data-opp="koalisyon-cik"><b>Koalisyondan çekil</b><small>Hükümet çoğunluğu kaybedebilir</small></button></div>`;
  else if (r !== 'cb') acts = `<p class="sub sec">Meclisteki oylarda partin adına genel başkan oy kullanır.</p>`;
  return `<div class="h3">Türkiye Büyük Millet Meclisi</div><div class="sub">Hükümet ${govSeats} · Muhalefet ${oppSeats}</div>${hemicycle(st.result.seats)}
  ${mpCard()}${pendingList()}${constBlock()}${acts}${motionsBlock()}
  <div class="sec"><h4>Son oylamalar</h4>${g.votes.length ? g.votes.slice(0, 10).map(v => `<div class="prom"><div class="t"><b>${esc(v.title)}</b><small>${v.yes} evet · ${v.no} hayır · ${v.abst} çekimser</small></div><span class="st ${v.passed ? 'tamam' : 'iptal'}">${v.passed ? 'Kabul' : 'Ret'}</span></div>`).join('') : '<p class="empty">Henüz oylama yapılmadı.</p>'}</div>`;
}
function gDis() {
  const g = st.gov, can = canDip();
  return `<div class="h3">Dış politika</div><div class="sub">${can ? `Bu çeyrek <b style="color:var(--text)">${g.dp} diplomasi puanın</b> var. Anlaşmalar karşı tarafın kabulü ve meclis onayı gerektirir.` : 'Dış politikayı cumhurbaşkanı ve Dışişleri Bakanı yürütür.'}</div>
  <div class="sec">${Gv.COUNTRIES.map(c => { const rel = g.relations[c.id]; const col = rel < 35 ? 'var(--bad)' : rel < 60 ? 'var(--gold)' : 'var(--ok)';
    return `<div class="ctry"><div class="h"><b>${esc(c.n)}</b><span style="color:${col};font-weight:700">${Math.round(rel)}/100</span></div><div class="relbar"><i style="width:${rel}%;background:${col}"></i></div>
    ${can ? `<div class="bt"><button data-neg="${c.id}" class="ok">💬 Müzakere et</button><button data-dip="${c.id}:ziyaret" ${g.dp < 1 ? 'disabled' : ''}>Resmi ziyaret · 1</button>${c.deals.map(k => { const has = g.deals.some(x => x.c === c.id && x.k === k); const D = Gv.DEALS[k]; return `<button class="${has ? 'ok' : ''}" data-dip="${c.id}:${k}" ${has || g.dp < D.dp ? 'disabled' : ''}>${has ? '✓ ' : ''}${D.t} · ${D.dp}</button>`; }).join('')}<button data-dip="${c.id}:sert" ${g.dp < 1 ? 'disabled' : ''}>Sert açıklama · 1</button></div>` : (g.deals.filter(x => x.c === c.id).length ? `<p class="sub">${g.deals.filter(x => x.c === c.id).map(x => Gv.DEALS[x.k].t).join(', ')}</p>` : '') + (g.talks && g.talks[c.id] && g.talks[c.id].length ? `<div class="bt"><button data-neg="${c.id}">Görüşmeleri gör</button></div>` : '')}</div>`; }).join('')}</div>`;
}
function gKabine() {
  const g = st.gov; const P = st.parties[g.president];
  const players = P.members.filter(u => st.users[u]).map(u => ({ name: st.users[u].name, uid: u }));
  return `<div class="h3">Kabine</div><div class="sub">Partindeki oyuncuları bakan yapabilirsin (👤). Görevdeki bakanı değiştirmek için parti delegeleri oylama yapar.</div>
  ${['hazine', 'disisleri'].map(k => { const m = g.ministers[k]; const cands = g.cands[k].slice(); for (const p of players) if (!cands.some(c => c.uid === p.uid) && !(m && m.uid === p.uid)) cands.push({ ...p, comp: 0.62 });
    return `<div class="sec"><h4>${k === 'hazine' ? 'Hazine ve Maliye Bakanı' : 'Dışişleri Bakanı'}</h4><div class="prom done"><div class="t"><b>${m ? esc(m.name) + (m.uid ? ' 👤' : '') : 'Boş'}</b><small>${m ? 'Yetkinlik ' + Math.round(m.comp * 100) : 'Atama bekleniyor'}</small></div></div>
    <div class="plist" style="margin-top:8px">${cands.map((c, i) => `<div class="prom"><div class="t"><b>${esc(c.name)}${c.uid ? ' 👤' : ''}</b><small>${c.uid ? 'Oyuncu · partinin üyesi' : 'Aday · yetkinlik ' + Math.round(c.comp * 100)}</small></div><div class="minbtns"><button class="main" data-min="${k}:${i}">${m ? 'Oylamaya sun' : 'Ata'}</button></div></div>`).join('')}</div></div>`; }).join('')}`;
}
function groupBlock() {
  const P = myP(); if (!P || P.independent) return '';
  const g = st.gov; const hum = [P.leader, ...P.members].filter(u => u && st.users[u]);
  if (hum.length < 2 && !(g && g.mp)) return '';
  const lead = P.leader === myUid;
  return `<div class="sec"><h4>${esc(P.short)} ${g ? 'meclis grubu' : 'kadrosu'}</h4><div class="plist">${hum.map(u => { const mp = g && g.mp ? g.mp[u] : null; const f = g && g.fires ? g.fires[u] || 0 : 0;
    return `<div class="prom"><div class="t"><b><span class="${S.online[u] ? 'on-dot' : 'off-dot'}"></span>${esc(st.users[u].name)}${u === P.leader ? ' ★' : ''}</b><small>${mp ? `${mp.prov != null ? esc(st.provs[mp.prov].name) + ' milletvekili · ' : ''}${mp.w} sandalyelik oy` : 'Üye'}${f ? ` · <span style="color:var(--bad)">${f} fire</span>` : ''}</small></div>${lead && u !== myUid ? `<button data-expel="${esc(u)}">İhraç et</button>` : ''}</div>`; }).join('')}</div>${lead ? '<p class="sub" style="margin-top:6px">İhraç edilen vekil sandalyelerini de götürür, dikkatli ol.</p>' : ''}</div>`;
}
function gPartiler() {
  const r = st.result; const g = st.gov;
  const free = Object.entries(g.free || {}).filter(([u, n]) => n > 0 && st.users[u]);
  return `${kurultayBlock()}${groupBlock()}<div class="h3" style="margin-top:12px">Partiler ve oyuncular</div>${free.length ? `<p class="sub">Bağımsız vekiller: ${free.map(([u, n]) => esc(st.users[u].name) + ' (' + n + ')').join(', ')}</p>` : ''}<div class="sec">${st.parties.filter(p => !p.dissolved).sort((a, b) => (r.seats[b.id] || 0) - (r.seats[a.id] || 0)).map(p => partyRow(p, `${r.seats[p.id] || 0}<small class="sub" style="font-size:11px;display:block;text-align:end">${g.parties.includes(p.id) ? 'iktidar' : r.seats[p.id] ? 'muhalefet' : 'meclis dışı'}</small>`)).join('')}</div>${myP() ? `<button class="btn ghost" style="width:100%;margin-top:10px" id="leaveParty">Partiden ayrıl</button>` : ''}`;
}
function gYerel() {
  const L = st.local; if (!L) return '<p class="empty">Yerel seçim henüz yapılmadı.</p>';
  const order = Object.entries(L.count).sort((a, b) => b[1] - a[1]);
  return `<div class="h3">Belediyeler</div><div class="sub">${Gv.quarterLabel(L.q)} yerel seçim sonuçları. Harita belediye başkanlarının partisine göre boyandı.</div><div class="sec">${order.map(([j, c]) => `<div class="bar"><span><span class="dot" style="background:${st.parties[j].color}"></span>${esc(st.parties[j].short)}</span><span class="tr"><i style="width:${c / 81 * 100}%;background:${st.parties[j].color}"></i></span><span>${c} il</span></div>`).join('')}</div>`;
}
function gIl() {
  const g = st.gov; if (gsel == null) return '<p class="empty">Haritadan bir il seç.</p>';
  const q = st.provs[gsel]; const pr = g.projects.filter(p => p.prov === gsel);
  return `<div class="h3">${esc(q.name)}</div><div class="sub">${E.REGION_LABEL[q.region]} · ${q.seats} milletvekili</div>
  ${st.local ? `<p class="sub" style="margin-top:6px">Belediye başkanı: <b style="color:${st.parties[st.local.winners[gsel]].color}">${esc(st.parties[st.local.winners[gsel]].short)}</b></p>` : ''}
  <div class="sec"><h4>Hükümetten memnuniyet</h4><div class="meter"><i style="width:${g.provSat[gsel]}%;background:${satColor(g.provSat[gsel])}"></i></div><p class="sub" style="margin-top:6px">${pct(g.provSat[gsel] / 100, 0)} · Türkiye ortalaması ${pct(g.approval / 100, 0)}</p></div>
  <div class="sec"><h4>Bu ildeki vaatler</h4>${pr.length ? '<div class="plist">' + pr.map(p => `<div class="prom"><div class="t"><b>${esc(E.PROMISE_BY_ID[p.id].t)}</b><small><span class="st ${p.status}">${STATUS[p.status]}</span></small></div></div>`).join('') + '</div>' : '<p class="empty">Hükümetin bu ile özel vaadi yok.</p>'}</div>`;
}
$('#gBody').addEventListener('click', e => {
  if (e.target.id === 'leaveParty') { if (confirmLeave()) send({ t: 'leave' }); return; }
  if (e.target.id === 'earlyCB') { openModal(`<div class="h3">Erken seçim?</div><p class="sub" style="margin-top:8px;line-height:1.6">Seçimleri yenilersen meclis ve cumhurbaşkanlığı seçimi birlikte yapılır. Halk desteğin şu an ${pct(st.gov.approval / 100, 0)}.</p><div style="display:flex;gap:8px;margin-top:16px"><button class="btn gold" style="flex:1" id="yesEarly">Seçime git</button><button class="btn ghost" style="flex:1" data-close>Vazgeç</button></div>`); $('#yesEarly').onclick = () => { closeModal(); send({ t: 'earlyCB' }); }; return; }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.law != null) send({ t: 'propose', kind: 'promise', arg: +d.law });
  else if (d.start != null) send({ t: 'start', idx: +d.start });
  else if (d.cancel != null) send({ t: 'cancel', idx: +d.cancel });
  else if (d.reform) send({ t: 'propose', kind: 'reform', arg: d.reform });
  else if (d.prop) send({ t: 'propose', kind: d.prop });
  else if (d.dip) { const [c, a] = d.dip.split(':'); send({ t: 'dip', c, a }); }
  else if (d.min) { const [k, i] = d.min.split(':'); const g = st.gov; const P = st.parties[g.president]; const players = P.members.filter(u => st.users[u]); const cands = g.cands[k].slice(); for (const u of players) if (!cands.some(c => c.uid === u) && !(g.ministers[k] && g.ministers[k].uid === u)) cands.push({ uid: u }); const c = cands[+i];
    // sunucu da oyuncu adaylarını aynı sırayla listeye ekler
    send({ t: g.ministers[k] ? 'replace' : 'appoint', key: k, idx: +i }); if (c && c.uid) toast('Bakanlık teklifi gönderildi.'); }
  else if (d.opp) send({ t: 'opp', kind: d.opp });
});

// ================= OYLAMA ÇUBUĞU =================
const myMP = () => st && st.gov && st.gov.mp ? st.gov.mp[myUid] || null : null;
function myPendingVote() {
  if (!S || !myMP()) return null;
  return S.pending.find(v => !(v.choices.mp && v.choices.mp[myUid])) || null;
}
function myKurultay() { const P = myP(); if (!S || !P || !S.kurultay) return null; const k = S.kurultay[P.id]; return k && !k.cands.includes(myUid) && !k.votes[myUid] ? k : null; }
function renderVoteBar() {
  const v = myPendingVote(); const bar = $('#voteBar');
  const k = !v ? myKurultay() : null;
  if (k) {
    if (!bar.classList.contains('on') || bar.dataset.k !== '1') window.FX && FX.notify();
    bar.classList.add('on'); bar.dataset.k = '1';
    bar.innerHTML = `<div class="sub" style="font-size:11px;letter-spacing:.08em">${esc(myP().short)} KURULTAYI · GENEL BAŞKANLIK SEÇİMİ</div><div class="row">${k.cands.map(c => `<button data-kv="${esc(c)}">${esc(st.users[c] ? st.users[c].name : '?')}</button>`).join('')}</div>`;
    return;
  }
  bar.dataset.k = '';
  if (!v || S.phase !== 'govern') { bar.classList.remove('on'); return; }
  if (bar.dataset.id !== String(v.id)) window.FX && FX.notify();
  bar.classList.add('on');
  const mp = myMP(); const P = myP();
  const lead = P && P.leader === myUid && mp.party === P.id;
  const grp = mp.party != null && v.choices.party ? v.choices.party[mp.party] : null;
  const hint = lead ? 'Senin oyun grubun kararı olur' : grp ? `Grup kararı: ${grp === 'evet' ? 'Evet' : grp === 'hayir' ? 'Hayır' : 'Çekimser'} · ters oy fire sayılır` : mp.free ? 'Bağımsız vekilsin' : 'Grup kararı henüz yok';
  bar.innerHTML = `<div class="sub" style="font-size:11px;letter-spacing:.08em">MECLİS OYLAMASI · ${mp.w} SANDALYELİK OYUN · <span id="vbT"></span></div><b style="display:block;margin-top:4px">${esc(v.title)}</b><div class="sub" style="font-size:12px;margin-top:2px">${hint}</div><div class="row"><button class="y" data-vote="evet">Evet</button><button class="n" data-vote="hayir">Hayır</button><button data-vote="cekimser">Çekimser</button></div>`;
  bar.dataset.id = v.id; renderVoteBarTimer();
}
function renderVoteBarTimer() { const v = myPendingVote(); const el = $('#vbT'); if (v && el) el.textContent = Math.max(0, Math.ceil((v.deadline - now()) / 1000)) + ' sn'; }
$('#voteBar').onclick = e => { const b = e.target.closest('[data-vote]'); if (b) send({ t: 'vote', id: +$('#voteBar').dataset.id, choice: b.dataset.vote }); };

function showVote(v) {
  const P = st.parties;
  openModal(`<div class="sub">MECLİS OYLAMASI</div><div class="h3" style="margin-top:4px">${esc(v.title)}</div>
    <div class="vt"><div><b id="vy">0</b><small>Evet</small></div><div><b id="vn">0</b><small>Hayır</small></div><div><b id="va">0</b><small>Çekimser</small></div></div>
    <div>${v.rows.map(r => { const col = c => c === 'evet' ? 'var(--ok)' : c === 'hayir' ? 'var(--bad)' : 'var(--mute)'; const lab = c => c === 'evet' ? 'Evet' : c === 'hayir' ? 'Hayır' : 'Çekimser';
      const head = `<div class="bar" style="grid-template-columns:90px 1fr 80px"><span><span class="dot" style="background:${r.party != null ? P[r.party].color : '#9aa1b2'}"></span>${r.party != null ? esc(P[r.party].short) : esc(r.name)}</span><span class="sub" style="margin:0">${r.seats} sandalye${r.free ? ' · bağımsız' : ''}${r.rebels ? ' · ' + r.rebels + ' fire' : ''}</span><span style="color:${col(r.choice)};font-weight:700">${lab(r.choice)}</span></div>`;
      const mem = r.members ? r.members.map(m => `<div class="bar" style="grid-template-columns:90px 1fr 80px;opacity:.85;font-size:12px"><span style="padding-inline-start:14px">${esc(m.name)}</span><span class="sub" style="margin:0">${m.w} oy${m.fire ? ' · <b style="color:var(--bad)">fire</b>' : ''}${m.own ? '' : ' · grupla'}</span><span style="color:${col(m.c)}">${lab(m.c)}</span></div>`).join('') : '';
      return head + mem; }).join('')}</div>
    <div class="verdict" id="vv" style="opacity:0">${v.passed ? 'Kabul edildi' : 'Reddedildi'}</div>${v.need ? `<p class="sub" style="text-align:center">Gereken: ${v.need} evet</p>` : ''}
    <button class="btn primary" style="width:100%;margin-top:14px" data-close>Tamam</button>`);
  const t0 = performance.now();
  const tick = tt => { const k = Math.min(1, (tt - t0) / 1100); const ez = 1 - Math.pow(1 - k, 3); if (!$('#vy')) return;
    $('#vy').textContent = Math.round(v.yes * ez); $('#vn').textContent = Math.round(v.no * ez); $('#va').textContent = Math.round(v.abst * ez);
    if (k < 1) requestAnimationFrame(tick); else { const el = $('#vv'); el.style.opacity = 1; el.style.color = v.passed ? 'var(--ok)' : 'var(--bad)'; } };
  requestAnimationFrame(tick);
}
function yearReport(rp) {
  const a = rp.from, b = rp.to;
  const row = (l, x, y, goodDown, unit) => { const better = goodDown ? y < x : y > x; const f = v => unit ? n1(v) + ' ' + unit : '%' + n1(v); return `<tr><td>${l}</td><td class="r">${f(x)}</td><td class="r" style="color:${better ? 'var(--ok)' : 'var(--bad)'}">${f(y)}</td></tr>`; };
  openModal(`<div class="sub">TÜRKİYE GÜNDEMİ · YIL SONU RAPORU</div><div class="h3" style="margin-top:4px">${rp.year} yılı karnesi</div>
  <table class="tbl sec"><tr><th></th><th class="r">Yıl başı</th><th class="r">Yıl sonu</th></tr>${row('Enflasyon', a.infl, b.infl, true)}${row('İşsizlik', a.unemp, b.unemp, true)}${row('Büyüme', a.growth, b.growth, false)}${row('Bütçe açığı', a.deficit, b.deficit, true)}${row('Kamu borcu', a.debt, b.debt, true)}${row('Dolar/₺', a.fx, b.fx, true, '₺')}${row('Halk desteği', a.approval, b.approval, false)}</table>
  <p class="sub" style="margin-top:10px">${rp.kept}/${rp.total} vaat tamamlandı.</p><button class="btn primary" style="width:100%;margin-top:14px" data-close>Devam</button>`);
}
function termEndModal() {
  const s = S.termSummary; if (!s) return;
  openModal(`<div class="sub">${s.early ? 'ERKEN SEÇİM' : 'DÖNEM SONU'}</div><div class="h3" style="margin-top:4px">${s.early ? 'Türkiye erken seçime gidiyor' : 'Dönem tamamlandı'}</div>
  <p class="sub" style="margin-top:8px;line-height:1.6">${esc(s.leader)} hükümeti halk desteği ${pct(s.approval / 100, 0)} ile sandığa gidiyor. Enflasyon %${n1(s.infl)}, işsizlik %${n1(s.unemp)}. ${s.kept}/${s.total} vaat tutuldu.</p>
  <p class="sub" style="margin-top:8px">Seçmen bu kez hükümetin karnesine bakacak. Yeni kampanya birazdan başlıyor.</p>
  <button class="btn gold" style="width:100%;margin-top:14px" data-close id="termReady">Hazırım</button>`, { after: () => send({ t: 'ready', v: true }) });
}

// ================= KÜRSÜ AKIŞI =================
function timeAgo(at) { const s = Math.max(0, Math.round((now() - at) / 1000)); return s < 60 ? s + ' sn' : s < 3600 ? Math.round(s / 60) + ' dk' : Math.round(s / 3600) + ' sa'; }
function feedPanel() {
  const list = (S.feed || []).filter(p => !p.hidden).slice().reverse();
  return `<div class="h3">Kürsü akışı</div><div class="sub">Kısa açıklamalar paylaş. Beğeniler kampanyada partine rüzgâr, yönetimde hükümete destek ya da baskı olarak yansır.</div>
  <form id="postForm" class="sec" style="display:flex;gap:8px"><input id="postIn" maxlength="200" placeholder="Bir açıklama yap…" style="flex:1;padding:12px 14px;border-radius:999px;background:rgba(0,0,0,.25);border:1px solid var(--line);outline:none;font-size:16px"><button class="btn primary" style="padding:10px 16px">Paylaş</button></form>
  <div class="sec">${list.map(p => { const P = p.party != null ? st.parties[p.party] : null; const liked = p.likes.includes(myUid);
    return `<div class="post"><div class="hd"><span class="dot" style="background:${P ? P.color : '#888'}"></span><b>${esc(p.name)}</b>${P ? `<span class="sub" style="margin:0">${esc(P.short)}</span>` : ''}${p.bot ? '<span class="pill" style="padding:1px 7px;font-size:10px">YZ</span>' : ''}<small>${timeAgo(p.at)}</small></div><p>${esc(p.text)}</p>
    <div class="ft"><button data-like="${p.id}" class="${liked ? 'on' : ''}">♥ ${p.likes.length}</button>${p.uid && p.uid !== myUid ? `<button data-repf="${p.id}">⚑ Şikâyet</button>` : ''}</div></div>`; }).join('') || '<p class="empty">Akış boş. İlk açıklamayı sen yap!</p>'}</div>`;
}
document.addEventListener('submit', e => {
  if (e.target.id === 'postForm') { e.preventDefault(); const v = $('#postIn').value.trim(); if (v.length >= 3) { send({ t: 'post', text: v }); $('#postIn').value = ''; } }
  if (e.target.id === 'negForm') { e.preventDefault(); const v = $('#negIn').value.trim(); if (v.length >= 4) { send({ t: 'negotiate', c: e.target.dataset.c, text: v }); $('#negIn').value = ''; } }
  if (e.target.id === 'askForm') { e.preventDefault(); const v = $('#askText').value.trim(); if (v.length >= 5) { send({ t: 'question', target: $('#askT').value, text: v }); closeModal(); } return; }
  if (e.target.classList.contains('ansForm')) { e.preventDefault(); const v = e.target.querySelector('input').value.trim(); if (v.length >= 2) send({ t: 'answer', n: +e.target.dataset.n, text: v }); return; }
  if (e.target.id === 'debForm') { e.preventDefault(); const sel = document.querySelector('.stance.sel'); if (!sel) { toast('Bir görüş seç', false); return; } send({ t: 'debateAnswer', s: +sel.dataset.s, text: $('#debText').value }); }
});
document.addEventListener('click', e => {
  const l = e.target.closest('[data-like]'); if (l) { send({ t: 'like', id: +l.dataset.like }); return; }
  const rf = e.target.closest('[data-repf]'); if (rf) { send({ t: 'report', kind: 'feed', id: +rf.dataset.repf }); return; }
  const k = e.target.closest('[data-kurultay]'); if (k) { send({ t: 'kurultay' }); return; }
  const kv = e.target.closest('[data-kv]'); if (kv) { send({ t: 'kurultayOy', cand: kv.dataset.kv }); return; }
  const neg = e.target.closest('[data-neg]'); if (neg) { negotiateModal(neg.dataset.neg); return; }
  const rs = e.target.closest('[data-refs]'); if (rs) { send({ t: 'refStance', s: rs.dataset.refs }); return; }
  const an = e.target.closest('[data-anayasa]'); if (an) { send({ t: 'propose', kind: 'anayasa', arg: an.dataset.anayasa }); return; }
  const stc = e.target.closest('.stance'); if (stc) { document.querySelectorAll('.stance').forEach(x => x.classList.toggle('sel', x === stc)); return; }
  const dv = e.target.closest('[data-dv]'); if (dv) { send({ t: 'debateVote', side: dv.dataset.dv }); return; }
  const mm = e.target.closest('[data-mod]'); if (mm) { const [act, uid, min] = mm.dataset.mod.split(':'); send({ t: act, uid, min: +min || undefined }); closeModal(); return; }
  if (e.target.closest('[data-mpbill]')) { mpBillModal(); return; }
  if (e.target.closest('[data-askq]')) { askModal(); return; }
  if (e.target.closest('[data-inq]')) { inqModal(); return; }
  const bi = e.target.closest('[data-billid]'); if (bi) { send({ t: 'mpBill', id: bi.dataset.billid }); closeModal(); return; }
  const sg = e.target.closest('[data-sign]'); if (sg) { send({ t: 'sign', n: +sg.dataset.sign }); return; }
  const iq = e.target.closest('[data-inqt]'); if (iq) { send({ t: 'inquiry', topic: iq.dataset.inqt }); closeModal(); return; }
  const ex = e.target.closest('[data-expel]'); if (ex) { if (ex._w) { send({ t: 'expel', uid: ex.dataset.expel }); } else { ex._w = 1; ex.textContent = 'Emin misin?'; } return; }
  const sb = e.target.closest('[data-snd]'); if (sb) { window.FX && FX.toggle(); document.querySelectorAll('[data-snd]').forEach(b => b.textContent = window.FX && FX.on ? '🔊' : '🔇'); return; }
});

// ================= KURULTAY =================
function kurultayBlock() {
  const P = myP(); if (!P || P.independent) return '';
  const k = S.kurultay && S.kurultay[P.id];
  if (k) {
    const secs = Math.max(0, Math.ceil((k.deadline - now()) / 1000)); const iCand = k.cands.includes(myUid);
    return `<div class="sec"><h4>Olağanüstü kurultay · ${secs} sn</h4><div class="plist">${k.cands.map(c => `<div class="prom"><div class="t"><b>${esc(st.users[c] ? st.users[c].name : '?')}${c === P.leader ? ' (genel başkan)' : ''}</b><small>${Object.values(k.votes).filter(v => v === c).length} oyuncu oyu</small></div>${!iCand ? `<button data-kv="${esc(c)}" ${k.votes[myUid] === c ? 'disabled' : ''}>${k.votes[myUid] === c ? 'Oyun' : 'Oy ver'}</button>` : ''}</div>`).join('')}</div>${!iCand && P.leader !== myUid ? '<button class="btn ghost" style="width:100%;margin-top:8px" data-kurultay>Ben de aday olacağım</button>' : ''}<p class="sub" style="margin-top:6px">Oyuncu oyları 3 delege sayılır, 6 parti delegesi de oy kullanır. Eşitlikte genel başkan kalır.</p></div>`;
  }
  if (P.leader !== myUid) return `<div class="sec"><h4>Parti içi</h4><button class="btn ghost" style="width:100%" data-kurultay>Kurultay çağır ve genel başkanlığa aday ol</button></div>`;
  return P.members.length ? `<p class="sub sec">Partinin üyeleri seni kurultayda devirmeye çalışabilir. Onları memnun tut.</p>` : '';
}
function kurultayModal(r) {
  const P = st.parties[r.party];
  openModal(`<div class="sub">KURULTAY SONUCU · ${esc(P.short)}</div><div class="h3" style="margin-top:4px">${r.changed ? 'Yeni genel başkan: ' + esc(r.names[r.winner]) : esc(r.names[r.winner]) + ' görevde kaldı'}</div>
  <div class="sec">${Object.entries(r.tally).map(([u, v]) => `<div class="bar"><span>${esc(r.names[u])}</span><span class="tr"><i style="width:${v / Math.max(...Object.values(r.tally)) * 100}%;background:${P.color}"></i></span><span>${v} delege</span></div>`).join('')}</div><button class="btn primary" style="width:100%;margin-top:12px" data-close>Tamam</button>`);
}

// ================= MÜNAZARA =================
function renderDebate() {
  const d = S.debate; if (!d) return;
  if (screen !== 'debate') { show('debate'); window.FX && FX.whoosh(); }
  const T = RL.DEBATE_TOPICS[d.topics[Math.min(d.round, d.topics.length - 1)]];
  const A = st.parties[d.a], B = st.parties[d.b];
  const mySide = A.leader === myUid ? 'a' : B.leader === myUid ? 'b' : null;
  const secs = d.deadline ? Math.max(0, Math.ceil((d.deadline - now()) / 1000)) : 0;
  const side = (P, sd) => `<div class="deb-side glass"><div class="logo" style="background:${P.color}">${esc(P.short)}</div><b>${esc(P.leaderName || P.short)}</b><span class="sub">${esc(P.name)}</span><div class="sub" style="margin-top:6px">${d.results.filter(r => r.winner === sd).length} tur</div></div>`;
  let body = '';
  if (d.stage === 'answer') {
    if (mySide && !d.answers[mySide]) body = `<form id="debForm" class="card glass">${T.s.map((x, i) => `<button type="button" class="stance" data-s="${i}">${esc(x[0])}</button>`).join('')}<textarea id="debText" maxlength="160" placeholder="İstersen kendi cümlenle ekle (en fazla 160 karakter)"></textarea><button class="btn gold" style="width:100%;margin-top:10px">Cevabı ver</button></form>`;
    else body = `<div class="banner-wait" style="text-align:center">Liderler cevaplarını hazırlıyor… ${secs} sn</div>`;
  } else if (d.stage === 'vote') {
    const ans = sd => { const a = d.answers[sd]; return a && a.s >= 0 ? `${esc(T.s[a.s][0])}${a.text ? `<small>"${esc(a.text)}"</small>` : ''}` : '<i>Cevap veremedi.</i>'; };
    const canVote = !mySide && !d.votes[myUid];
    body = `<div style="display:grid;gap:10px"><div class="deb-ans"><b style="color:${A.color}">${esc(A.short)}:</b> ${ans('a')}</div><div class="deb-ans"><b style="color:${B.color}">${esc(B.short)}:</b> ${ans('b')}</div></div>
    ${canVote ? `<p class="sub" style="text-align:center;margin-top:14px">Bu turu kim kazandı? · ${secs} sn</p><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" style="flex:1;background:${A.color};color:#fff" data-dv="a">${esc(A.short)}</button><button class="btn" style="flex:1;background:${B.color};color:#fff" data-dv="b">${esc(B.short)}</button></div>` : `<div class="banner-wait" style="text-align:center;margin-top:12px">${mySide ? 'Seyirciler oy veriyor' : 'Oyun alındı'} · ${secs} sn</div>`}`;
  }
  $('#debWrap').innerHTML = `<span class="live"><i></i>CANLI · LİDERLER MÜNAZARASI</span>
  <div class="deb-top">${side(A, 'a')}<div class="deb-vs">VS</div>${side(B, 'b')}</div>
  <div class="sub" style="text-align:center;margin-top:16px">Tur ${Math.min(d.round + 1, d.topics.length)}/${d.topics.length} · ${E.ISSUE_LABEL[d.topics[d.round]] || (d.topics[d.round] === 'dis' ? 'Dış politika' : '')}</div>
  <div class="deb-q">${esc(T.q)}</div>${body}
  ${d.results.length ? `<div class="sec"><h4>Önceki turlar</h4>${d.results.map(r => `<div class="prom"><div class="t"><b>${esc(RL.DEBATE_TOPICS[r.topic].q)}</b><div class="audience"><i style="width:${r.pA * 100}%;background:${A.color}"></i><i style="width:${(1 - r.pA) * 100}%;background:${B.color}"></i></div><small>Seyirci: ${esc(A.short)} ${pct(r.pA, 0)} · ${esc(B.short)} ${pct(1 - r.pA, 0)}</small></div></div>`).join('')}</div>` : ''}`;
}
function debateEndModal(r) {
  const W = st.parties[r.winner], A = st.parties[r.a], B = st.parties[r.b];
  openModal(`<div class="sub">MÜNAZARA SONUCU</div><div class="h3" style="margin-top:4px">${esc(W.leaderName || W.short)} kazandı</div><p class="sub" style="margin-top:6px">${esc(A.short)} ${r.wa} - ${r.wb} ${esc(B.short)}. Kazanan parti anketlerde rüzgâr yakaladı.</p><button class="btn primary" style="width:100%;margin-top:14px" data-close>Kampanyaya dön</button>`);
}
setInterval(() => { if (S && S.phase === 'debate' && screen === 'debate' && !document.activeElement.matches('textarea')) renderDebate(); }, 1000);

// ================= MÜZAKERE =================
let openNeg = null;
function talkHtml(cid) {
  const g = st.gov; const C = Gv.COUNTRIES.find(c => c.id === cid); const list = (g.talks && g.talks[cid]) || [];
  const wait = (S.aiWait || []).includes(cid);
  return list.map(m => m.from === 'tr' ? `<div class="b tr">${esc(m.text)}<small>${esc(m.by || 'Türkiye')}</small></div>` : `<div class="b c">${esc(m.text)}<small>${esc(C.n)} heyeti${m.delta ? ' · ilişki ' + (m.delta > 0 ? '+' : '') + m.delta : ''}</small></div>`).join('') + (wait ? `<div class="b c"><i>${esc(C.n)} heyeti yazıyor…</i></div>` : '') || `<p class="empty">Henüz görüşme yok. Somut bir teklifle başla: ticaret, enerji, yatırım ya da vize.</p>`;
}
function negotiateModal(cid) {
  const C = Gv.COUNTRIES.find(c => c.id === cid); const g = st.gov; openNeg = cid;
  openModal(`<div class="sub">YAPAY ZEKA DİPLOMASİSİ · her mesaj 1 diplomasi puanı</div><div class="h3" style="margin-top:4px">${esc(C.n)} ile müzakere</div><p class="sub">İlişki ${Math.round(g.relations[cid])}/100 · Kalan puan ${g.dp}</p>
  <div class="talk sec" id="talkBox">${talkHtml(cid)}</div>
  ${canDip() ? `<form id="negForm" data-c="${cid}" style="display:flex;gap:8px"><input id="negIn" maxlength="300" placeholder="Teklifini yaz…" style="flex:1;padding:12px 14px;border-radius:999px;background:rgba(0,0,0,.25);border:1px solid var(--line);outline:none;font-size:16px"><button class="btn primary" style="padding:10px 16px" ${g.dp < 1 ? 'disabled' : ''}>Gönder</button></form>` : '<p class="sub">Müzakereyi cumhurbaşkanı ve Dışişleri bakanı yürütür.</p>'}`, { after: () => { openNeg = null; } });
  const tb = $('#talkBox'); tb.scrollTop = tb.scrollHeight;
}
function refreshNeg() { if (openNeg && modalOpen() && $('#talkBox') && st.gov) { const tb = $('#talkBox'); tb.innerHTML = talkHtml(openNeg); tb.scrollTop = tb.scrollHeight; } }

// ================= YEREL SEÇİM & REFERANDUM =================
function localModal(r) {
  const P = st.parties; const order = Object.entries(r.count).sort((a, b) => b[1] - a[1]);
  openModal(`<div class="sub">YEREL SEÇİMLER</div><div class="h3" style="margin-top:4px">Belediye başkanlıkları belli oldu</div>
  <svg viewBox="0 0 ${MAP.w} ${MAP.h}" style="width:100%;margin-top:10px">${MAP.provs.map((p, i) => `<path d="${p.d}" fill="${P[r.winners[i]].color}" stroke="#0a0c11" stroke-width=".7"/>`).join('')}</svg>
  <div class="sec">${order.map(([j, c]) => `<div class="bar"><span><span class="dot" style="background:${P[j].color}"></span>${esc(P[j].short)}</span><span class="tr"><i style="width:${c / 81 * 100}%;background:${P[j].color}"></i></span><span>${c} il</span></div>`).join('')}</div>
  <p class="sub">Belediyeyi kazanan parti o ilde bir sonraki genel seçimde avantajlı olacak.</p><button class="btn primary" style="width:100%;margin-top:12px" data-close>Tamam</button>`);
}
function refModal(r) {
  openModal(`<div class="sub">HALK OYLAMASI</div><div class="h3" style="margin-top:4px">${esc(r.title)}</div><div class="vt"><div><b>${pct(r.yes, 1)}</b><small>Evet</small></div><div><b>${pct(1 - r.yes, 1)}</b><small>Hayır</small></div></div><div class="verdict" style="color:${r.passed ? 'var(--ok)' : 'var(--bad)'}">${r.passed ? 'Kabul edildi' : 'Reddedildi'}</div><button class="btn primary" style="width:100%;margin-top:14px" data-close>Tamam</button>`);
  window.FX && FX.gavel();
}
function mpCard() {
  const mp = myMP(); const g = st.gov; if (!mp) return '<p class="sub sec">Milletvekili değilsin. Meclisteki bir partiye katılırsan partinin sandalyeleri sizin aranızda bölünür.</p>';
  const P = mp.party != null ? st.parties[mp.party] : null; const f = (g.fires || {})[myUid] || 0;
  return `<div class="card glass sec" style="padding:14px;border-radius:16px;display:flex;gap:12px;align-items:center"><div class="logo" style="background:${P ? P.color : '#9aa1b2'}">${P ? esc(P.short) : 'BĞM'}</div><div style="flex:1"><b class="serif" style="font-size:18px">${mp.prov != null ? esc(st.provs[mp.prov].name) + ' milletvekili' : 'Milletvekili'}</b><div class="sub">${mp.w} sandalyelik oy gücü · ${P ? esc(P.short) + ' grubu' : 'bağımsız'}${f ? ` · ${f} fire` : ''}</div></div></div>`;
}
function motionsBlock() {
  const g = st.gov; const mp = myMP();
  const bills = (g.bills || []).slice().reverse().slice(0, 8);
  const qs = (g.questions || []).slice().reverse().slice(0, 8);
  const mine = (g.questions || []).filter(q => !q.answer && Gv.targetUid(st, q.target) === myUid);
  const ST = { imza: 'İmza topluyor', oylamada: 'Oylamada', kabul: 'Kabul edildi', ret: 'Reddedildi', 'düştü': 'Süresi doldu' };
  return `<div class="sec"><h4>Vekil önergeleri</h4>
  ${mine.length ? `<div style="border:1px solid rgba(233,196,106,.45);border-radius:16px;padding:12px;margin-bottom:10px"><b>Sana sorulan sorular</b>${mine.map(q => `<div style="margin-top:10px"><div class="sub">${esc(q.byName)}: "${esc(q.text)}"</div><form class="ansForm" data-n="${q.n}" style="display:flex;gap:6px;margin-top:6px"><input maxlength="300" placeholder="Yanıtın" style="flex:1;padding:10px 12px;border-radius:999px;background:rgba(0,0,0,.25);border:1px solid var(--line);outline:none;font-size:16px"><button class="btn primary" style="padding:8px 14px">Yanıtla</button></form></div>`).join('')}<p class="sub" style="margin-top:6px">Çeyrek sonuna kadar yanıtlamazsan hükümet desteği düşer.</p></div>` : ''}
  ${mp ? `<div class="acts"><button class="act" data-mpbill><b>Kanun teklifi ver</b><small>${Gv.SIG_NEED} sandalyelik imza gerekir</small></button><button class="act" data-askq><b>Soru önergesi</b><small>Bakana ya da CB'ye sor</small></button><button class="act" data-inq style="grid-column:1/-1"><b>Meclis araştırması önergesi</b><small>Komisyon kurulur, rapor hükümeti sarsabilir</small></button></div>` : ''}
  <div class="plist" style="margin-top:10px">${bills.map(b => { const B = Gv.MP_BILLS.find(x => x.id === b.bid); const tot = Gv.sigTotal(b); const signed = b.sigs[myUid] != null;
    return `<div class="prom"><div class="t"><b>${esc(B.t)}</b><small>${esc(b.byName)} · ${ST[b.status] || b.status}${b.status === 'imza' ? ` · ${tot}/${Gv.SIG_NEED} imza` : ''}</small></div>${b.status === 'imza' && mp && !signed ? `<button data-sign="${b.n}">İmzala</button>` : ''}</div>`; }).join('')}
  ${qs.map(q => `<div class="prom"><div class="t"><b>${esc(q.byName)} → ${Gv.Q_TARGETS[q.target]}</b><small>"${esc(q.text)}"${q.answer ? `<br>Yanıt${q.answeredBy ? ' (' + esc(q.answeredBy) + ')' : ''}: ${esc(q.answer)}` : ' · yanıt bekleniyor'}</small></div></div>`).join('')}</div></div>`;
}
function mpBillModal() {
  const g = st.gov;
  openModal(`<div class="h3">Kanun teklifi ver</div><p class="sub">Teklifin ${Gv.SIG_NEED} sandalyelik imzaya ulaşınca meclis gündemine gelir. Senin oy gücün de imza sayılır.</p><div class="plist sec">${Gv.MP_BILLS.map(b => { const busy = (g.bills || []).some(x => x.bid === b.id && ['imza', 'oylamada', 'kabul'].includes(x.status));
    return `<div class="prom"><div class="t"><b>${esc(b.t)}</b><small>${esc(b.d)}</small></div><button data-billid="${b.id}" ${busy ? 'disabled' : ''}>${busy ? 'Var' : 'Teklif et'}</button></div>`; }).join('')}</div>`);
}
function askModal() {
  openModal(`<div class="h3">Soru önergesi</div><p class="sub">Muhatap 1 çeyrek içinde yanıtlamazsa hükümet puan kaybeder. Çeyrekte 1 soru hakkın var.</p>
  <form id="askForm" class="sec"><div class="field"><label>Muhatap</label><select id="askT">${Object.entries(Gv.Q_TARGETS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div><div class="field"><label>Sorun</label><textarea id="askText" maxlength="200" placeholder="Örn. Enflasyon neden hâlâ yüksek?"></textarea></div><button class="btn gold" style="width:100%">Önergeyi ver</button></form>`);
}
function inqModal() {
  openModal(`<div class="h3">Meclis araştırması önergesi</div><p class="sub">Meclis kabul ederse komisyon kurulur, rapor gelecek çeyrek açıklanır. Grubun çeyrekte 1 önerge verebilir.</p><div class="plist sec">${Object.entries(Gv.INQ_TOPICS).map(([k, l]) => `<button class="btn ghost" data-inqt="${k}">${esc(l)}</button>`).join('')}</div>`);
}
function constBlock() {
  const g = st.gov; const r = role(); const P = myP(); let out = '';
  if (g.referendum) {
    const ref = g.referendum;
    out += `<div class="sec"><h4>Referandum · ${Gv.quarterLabel(ref.q)} sonunda</h4><div class="prom done"><div class="t"><b>${esc(ref.title)}</b><small>${Object.entries(ref.stances).map(([j, s]) => `${esc(st.parties[j].short)}: ${s === 'evet' ? 'Evet' : 'Hayır'}`).join(' · ') || 'Partiler tutum belirliyor'}</small></div></div>
    ${P && P.leader === myUid && st.result.seats[P.id] ? `<div style="display:flex;gap:8px;margin-top:8px"><button class="btn" style="flex:1;background:rgba(47,191,113,.25)" data-refs="evet">Evet kampanyası</button><button class="btn" style="flex:1;background:rgba(229,72,77,.25)" data-refs="hayir">Hayır kampanyası</button></div>` : ''}</div>`;
  }
  if (r === 'cb') out += `<div class="sec"><h4>Anayasa değişiklikleri · 400+ doğrudan, 360-399 referandum</h4><div class="plist">${Gv.CONST_REFORMS.map(a => { const done = g.constDone.includes(a.id); const busy = g.referendum || S.pending.some(p => p.kind === 'anayasa'); return `<div class="prom ${done ? 'done' : ''}"><div class="t"><b>${esc(a.t)}</b><small>${esc(a.d)}</small></div><div class="minbtns"><button class="main" data-anayasa="${a.id}" ${done || busy ? 'disabled' : ''}>${done ? 'Yürürlükte' : 'Teklif et'}</button></div></div>`; }).join('')}</div></div>`;
  return out;
}

// ================= MODERASYON =================
function userMenu(uid) {
  const u = st.users[uid]; if (!u || uid === myUid) return;
  if (S.owner !== myUid) return;
  const muted = S.muted && S.muted[uid] > now();
  openModal(`<div class="h3">${esc(u.name)}</div><p class="sub">Oda sahibi olarak bu oyuncuyu yönetebilirsin.</p><div class="plist sec">
    ${muted ? `<button class="btn ghost" data-mod="unmute:${esc(uid)}">Susturmayı kaldır</button>` : `<button class="btn ghost" data-mod="mute:${esc(uid)}:10">10 dakika sustur</button><button class="btn ghost" data-mod="mute:${esc(uid)}:60">1 saat sustur</button>`}
    <button class="btn" style="background:rgba(229,72,77,.3)" data-mod="kick:${esc(uid)}">Odadan at ve engelle</button></div>`);
}
function modModal() {
  const users = Object.values(st.users).filter(u => u.id !== myUid);
  const reported = chatMsgs.filter(m => m.rep && !m.hidden);
  openModal(`<div class="h3">Oda yönetimi</div><p class="sub">Oda kodu: <b style="color:var(--gold)">${esc(S.id)}</b></p>
  ${reported.length ? `<div class="sec"><h4>Şikâyet edilen mesajlar</h4>${reported.map(m => `<div class="prom"><div class="t"><b>${esc(m.name)}</b><small>${esc(m.text)} · ${m.rep} şikâyet</small></div><button data-mod="mute:${esc(m.uid)}:10">Sustur</button></div>`).join('')}</div>` : ''}
  <div class="sec"><h4>Oyuncular</h4>${users.map(u => `<div class="prom"><div class="t"><b><span class="${S.online[u.id] ? 'on-dot' : 'off-dot'}"></span>${esc(u.name)}</b><small>${u.party != null ? esc(st.parties[u.party].short) : 'partisiz'}${S.muted && S.muted[u.id] > now() ? ' · susturuldu' : ''}</small></div><div class="minbtns"><button data-mod="mute:${esc(u.id)}:10">Sustur</button><button data-mod="kick:${esc(u.id)}" style="color:#ff9fa2">At</button></div></div>`).join('') || '<p class="empty">Odada başka oyuncu yok.</p>'}</div>`);
}
$('#modBtn').onclick = () => modModal();

// ================= SOHBET =================
function renderChat() {
  const P = myP(); const ch = chatCh === 'party' && P ? 'p' + P.id : 'all';
  $('#chatMsgs').innerHTML = chatMsgs.filter(m => m.ch === ch && !m.hidden).slice(-100).map(m => { const p = m.party != null && st ? st.parties[m.party] : null; return `<div class="m"><b class="nm" data-u="${esc(m.uid)}" style="color:${p ? p.color : 'var(--text)'}">${esc(m.name)}${p ? ' · ' + esc(p.short) : ''}</b>${esc(m.text)} <small>${new Date(m.at - clockOff).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</small>${m.uid !== myUid ? `<button class="rp" data-repc="${m.id}" title="Şikâyet et">⚑</button>` : ''}</div>`; }).join('') || '<p class="empty">Henüz mesaj yok. İttifak kurmak için yaz!</p>';
  const box = $('#chatMsgs'); box.scrollTop = box.scrollHeight;
  $('#chatBadge').hidden = !chatUnread; $('#chatBadge').textContent = chatUnread > 9 ? '9+' : chatUnread;
}
$('#chatMsgs').addEventListener('click', e => {
  const r = e.target.closest('[data-repc]'); if (r) { send({ t: 'report', kind: 'chat', id: +r.dataset.repc }); return; }
  const n = e.target.closest('.nm'); if (n && S && S.owner === myUid) userMenu(n.dataset.u);
});
$('#chatFab').onclick = () => { chatOpen = !chatOpen; $('#chat').classList.toggle('on', chatOpen); chatUnread = 0; renderChat(); if (chatOpen) setTimeout(() => $('#chatIn').focus(), 50); };
$('#chatClose').onclick = () => { chatOpen = false; $('#chat').classList.remove('on'); };
$('#chatSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; chatCh = b.dataset.c; document.querySelectorAll('#chatSeg button').forEach(x => x.classList.toggle('on', x === b)); renderChat(); };
$('#chatForm').onsubmit = e => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (!v) return; send({ t: 'chat', text: v, ch: chatCh }); $('#chatIn').value = ''; };

window.__kursu = { get S() { return S; }, get st() { return st; }, send };
boot();
}
