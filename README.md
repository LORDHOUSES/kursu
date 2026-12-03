# KÜRSÜ — Online Türkiye Seçim ve Siyaset Simülasyonu

30 kişilik odalarda canlı oynanan seçim + yönetim oyunu. Sunucu: Cloudflare Workers + Durable Objects. İstemci: tek dosya `public/index.html`.

## Yayına alma (5 dakika)

Gerekenler: Node.js 18+, ücretsiz bir Cloudflare hesabı.

```bash
npm install
npx wrangler login          # tarayıcıda Cloudflare hesabına izin ver
npm run build               # client/ + src/ -> public/index.html
npx wrangler deploy         # https://kursu.<hesabın>.workers.dev adresinde yayında
```

Kendi alan adını bağlamak için: Cloudflare paneli → Workers & Pages → kursu → Settings → Domains & Routes → Add custom domain.

Durable Objects, Workers ücretsiz planında SQLite tabanlı olarak çalışır; ek ayar gerekmez.

## Yerelde çalıştırma

```bash
npm run build
npx wrangler dev            # http://127.0.0.1:8787
```

İki farklı tarayıcıda (ya da biri gizli pencere) açıp iki kullanıcıyla aynı odaya girerek test edebilirsin.

## Klasör yapısı

| Dosya | Ne işe yarar |
|---|---|
| `src/engine.js` | Seçim motoru: iller, seçmen modeli, vaatler, kampanya, botlar, seçim, D'Hondt, cumhurbaşkanlığı 2. tur |
| `src/gov.js` | Yönetim: ekonomi, bütçe, vaat projeleri, meclis oylamaları, dış politika, muhalefet, dönem sonu |
| `src/room.js` | Oda mantığı: fazlar, zamanlayıcı, hazır sistemi, oylamalar, koalisyon pazarlığı, sohbet, yetkiler |
| `src/worker.js` | Cloudflare Worker + LobbyDO (giriş, oda listesi) + RoomDO (WebSocket, alarm) |
| `src/map.json` | 81 il sınırları, komşuluklar, nüfus |
| `client/shell.html`, `client/base.css`, `client/app.js` | Arayüz |
| `build.mjs` | Hepsini tek `public/index.html` dosyasında birleştirir |
| `test/` | Motor, oda ve uçtan uca testler |

Motor ve oda dosyaları DOM kullanmaz; aynı kod sunucuda ve tarayıcıdaki antrenman modunda çalışır.

## v1.1 ile gelenler

- **Moderasyon:** Sohbet, akış, parti adı ve kullanıcı adlarında küfür filtresi. Mesajlarda ⚑ ile şikâyet (yeterli şikâyet gelirse mesaj kalkar, yazan 10 dk susturulur). Oda sahibi ⚙ menüsünden susturur ya da atar. Oda sahibi 15 dk yoksa yönetim devredilir.
- **Liderlik devri:** 5 dakikadan uzun süredir bağlı olmayan parti liderinin yerine çevrimiçi bir üye geçer (cumhurbaşkanıysa vekâlet eder).
- **Kurultay:** Üyeler genel başkana karşı aday olur. Oyuncu oyları + parti delegeleri.
- **Canlı münazara:** Seçimden bir hafta önce anketin ilk iki partisinin liderleri 3 tur karşı karşıya gelir, seyirciler oy verir.
- **Kürsü akışı:** Kısa açıklamalar ve beğeniler (anket ve halk desteğine küçük etki).
- **Yerel seçimler:** Dönem ortasında belediye seçimleri. Kazanan parti o ilde sonraki seçimde avantajlı.
- **Anayasa ve referandum:** 400+ oy doğrudan, 360-399 halk oylaması. Örneğin seçim barajını %3'e indirmek.
- **Yapay zeka diplomasisi:** Cumhurbaşkanı ya da Dışişleri bakanı ülke heyetleriyle yazışarak pazarlık eder. Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`). Ücretsiz günlük kota biterse ya da yapay zeka cevap vermezse kural tabanlı yedek devreye girer.
- **3D:** Sinematik seçim gecesi ve dönen 3D meclis (Three.js). WebGL yoksa 2D'ye döner.
- **Ses:** Sayım, tokmak, bildirim ve zafer sesleri (dosyasız, WebAudio). 🔊 ile kapatılabilir.

Yerelde yapay zekasız test için: `npx wrangler dev -c wrangler.dev.toml`

## v1.2 ile gelenler

- **Ağırlıklı milletvekilliği:** Partinin sandalyeleri partideki oyuncular arasında bölünür (örneğin 120 sandalye, 3 oyuncu → her biri 40 oy). Her vekil kampanyada en çok çalıştığı ilin milletvekili olur.
- **Bireysel oy, grup kararı ve fire:** Mecliste her vekil kendi oyunu kullanır. Genel başkanın oyu grup kararıdır, ters oy fire sayılır.
- **Disiplin ve transfer:** Genel başkan üyeyi ihraç edebilir. Partiden ayrılan ya da ihraç edilen vekil sandalyelerini yanında götürür (bağımsız vekil olur), başka partiye geçerse o partinin sandalyesi artar.
- **Vekil önergeleri:** İmza toplanan kanun teklifleri (20 sandalyelik imza), CB ve bakanlara soru önergesi (1 çeyrekte yanıtlanmazsa hükümet puan kaybeder), meclis araştırması önergesi (komisyon raporu hükümeti sarsabilir).
- **Boş partiler kalkar:** Oyuncunun kurduğu parti ya da bağımsız adaylık, içinde oyuncu kalmayınca odadan kaldırılır. Başlangıçtaki yapay zeka partileri kalır.

## Oyun akışı

1. Kullanıcı adıyla giriş → lobi → oda kur ya da kodla katıl (link: `site/#ODAKODU`)
2. Partiye katıl / bot partinin başına geç / parti kur / bağımsız aday ol
3. Kampanya haftaları (herkes hazır olunca ya da süre bitince geçer)
4. Seçim gecesi → koalisyon pazarlığı (cumhurbaşkanı teklif eder, oyuncu liderler kabul/ret)
5. Yönetim çeyrekleri: bütçe (CB veya Hazine bakanı), kanunlar (CB), dış politika (CB veya Dışişleri bakanı), muhalefet önergeleri, parti liderlerinin canlı meclis oyları
6. Dönem sonu ya da erken seçim → yeni kampanya

## Testler

```bash
node test/engine.test.js
node test/room.test.js
node test/room2.test.js
npx wrangler dev &  node test/server.test.mjs
```
