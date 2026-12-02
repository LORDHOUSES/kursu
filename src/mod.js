/* KÜRSÜ — moderasyon: küfür/hakaret filtresi. Sunucuda, Worker'da ve tarayıcıda aynı kod. */
(function (root) {
'use strict';
// Kelimenin tamamı eşleşirse sansürlenir
const EXACT = ['amk','aq','amq','sik','sg','siq','göt','oç','piç','mk','fuck','shit','cunt','dick','twat','slut','whore','bitch'];
// Kelime bu köklerle başlarsa sansürlenir (masum kelimelerle çakışmayacak şekilde seçildi)
const ROOTS = ['orospu','siktir','sikerim','sikeyim','sikiyim','sikik','sikim','sikiş','sikiyor','sokarım','sokayım','yarrak','yarak','amcık','amına','amını','ananı','ananın','pezevenk','kahpe','yavşak','şerefsiz','dalyarak','gavat','ibne','götveren','kaltak','sürtük','puşt','godoş','fuck','bitch','nigg','fagg','asshole','motherf'];

function norm(w) {
  return w.toLocaleLowerCase('tr-TR')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/@/g, 'a').replace(/\$/g, 's')
    .replace(/[^a-zçğıöşü]/g, '')
    .replace(/(.)\1{2,}/g, '$1$1');
}
function variants(n) {
  // aksansız yazımları da yakala: s→ş, c→ç, g→ğ, o→ö, u→ü, i→ı
  const plain = n.replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ı/g, 'i');
  return [n, plain, n.replace(/(.)\1+/g, '$1'), plain.replace(/(.)\1+/g, '$1')];
}
const PLAIN = s => s.replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ı/g, 'i');
const SKIP_PLAIN = new Set(['got', 'pic']); // İngilizcede masum kelimeler
const EXACT_SET = new Set(EXACT.flatMap(w => SKIP_PLAIN.has(PLAIN(w)) ? [w] : [w, PLAIN(w)]));
const ROOT_LIST = [...new Set(ROOTS.flatMap(w => [w, PLAIN(w)]))];
function isBad(word) {
  const n = norm(word); if (n.length < 2) return false;
  // Türkçe karakterle yazılmış kelimeyi aksansızlaştırma (sıkıntı ≠ sikinti)
  const vs = /[şçğöüı]/.test(n) ? [n, n.replace(/(.)\1+/g, '$1')] : variants(n);
  return vs.some(v => EXACT_SET.has(v) || ROOT_LIST.some(r => v.startsWith(r)));
}
function censor(text) {
  let hit = false;
  const out = String(text).replace(/[^\s.,!?;:()"'«»\-]+/g, w => { if (isBad(w)) { hit = true; return w[0] + '*'.repeat(Math.max(2, w.length - 1)); } return w; });
  return { text: out, hit };
}
function hasBad(text) { return censor(text).hit; }

const API = { censor, hasBad, isBad };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Mod = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
