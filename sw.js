/* Sayfa kilitlidir: içerik paket.bin içinde şifreli durur. Kodu bilen cihazda açılır, sonra internetsiz de çalışır. */
"use strict";
const SURUM = "0898618299ec", TUZ = "rg9/akWIsJv+EQtTegpAjw==", TUR = 600000, KABUK = "k-" + SURUM, ICERIK = "i-" + SURUM, DOSYA = ["./", "kapi.js"];
const TURLER = { html: "text/html; charset=utf-8", js: "application/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", webp: "image/webp", woff2: "font/woff2", yml: "text/plain; charset=utf-8" };

/* anahtar bu cihazda ayrı bir kasada durur */
const kasa = (kip, is) => new Promise((ok, h) => { const r = indexedDB.open("kapi", 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onerror = () => h(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction("a", kip), q = is(t.objectStore("a")); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); h(t.error); }; }; });
const anahtarOku = () => kasa("readonly", (b) => b.get("a")).catch(() => undefined);
const baytlar = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function anahtarYap(kod) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(kod), "PBKDF2", false, ["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: baytlar(TUZ), iterations: TUR }, k, 256)); }

/* paketi indirir, açar, dosyaları kasaya koyar; anahtar yanlışsa OperationError verir */
async function paketAc(anahtar) {
  let r; try { r = await fetch("paket.bin?" + SURUM, { cache: "no-store" }); } catch { throw { ag: true }; } if (!r.ok) throw { ag: true };
  const p = new Uint8Array(await r.arrayBuffer()), k = await crypto.subtle.importKey("raw", anahtar, "AES-GCM", false, ["decrypt"]), z = await crypto.subtle.decrypt({ name: "AES-GCM", iv: p.subarray(0, 12) }, k, p.subarray(12));
  const a = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), n = new DataView(a.buffer).getUint32(0), l = JSON.parse(new TextDecoder().decode(a.subarray(4, 4 + n))), c = await caches.open(ICERIK); let y = 4 + n, son;
  for (const [ad, boy] of l) { const v = new Response(a.slice(y, y + boy), { headers: { "Content-Type": TURLER[ad.split(".").pop()] || "application/octet-stream" } }); y += boy; if (ad === "index.html") son = v; else if (!ad.startsWith("kaynak/")) await c.put(ad, v); } await c.put("./", son); // sayfanın kendisi en son: yarım kalan paket açılmış sayılmaz
}
const acikMi = async () => !!(await (await caches.open(ICERIK)).match("./"));

self.addEventListener("install", (e) => e.waitUntil((async () => { await (await caches.open(KABUK)).addAll(DOSYA.map((d) => new Request(d, { cache: "reload" }))); const a = await anahtarOku(); if (a) await paketAc(a.anahtar).catch((h) => { if (h?.ag) throw new Error("paket inmedi"); }); await self.skipWaiting(); })()));
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^[ki]-/.test(k) && k !== KABUK && k !== ICERIK) await caches.delete(k); /* aynı adresteki öbür uygulamanın dosyalarına dokunma */ await self.clients.claim(); })()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => { const s = e.request.mode === "navigate" ? "./" : e.request, o = { ignoreSearch: true }; for (const k of [ICERIK, KABUK]) { const r = await (await caches.open(k)).match(s, o); if (r) return r; } return fetch(e.request); })());
});
self.addEventListener("message", (e) => {
  const y = e.ports[0], v = e.data || {}; if (!y) return;
  e.waitUntil((async () => {
    if (v.is === "durum") { if (await acikMi()) return y.postMessage({ acik: true }); const a = await anahtarOku(); if (a) try { await paketAc(a.anahtar); return y.postMessage({ acik: true }); } catch { /* kod yeniden sorulur */ } y.postMessage({ acik: false }); }
    else if (v.is === "ac") try { const anahtar = await anahtarYap(String(v.kod)); await paketAc(anahtar); await kasa("readwrite", (b) => b.put({ kod: String(v.kod), anahtar }, "a")); y.postMessage({ acik: true }); } catch (h) { y.postMessage({ acik: false, ag: !!h?.ag }); }
    else if (v.is === "kod") y.postMessage({ kod: (await anahtarOku())?.kod || "" });
  })());
});

/* gelen bildirimde ayrıntı yazmaz; bugünün sözü bu cihazda duruyorsa o gösterilir. Yeni iPhone bildirimi hazır verir (e.notification), eskisi veri olarak */
self.addEventListener("push", (e) => {
  let n = e.notification; if (!n) try { const v = e.data.json(); n = v.notification || v; } catch { n = { body: e.data?.text() }; }
  e.waitUntil((async () => { const l = await kasa("readonly", (b) => b.get("h")).catch(() => null), g = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date()); return self.registration.showNotification(n.title || "Hatırlatma", { body: (/^alarm/.test(n.tag) && l?.[g]) || n.body || "", icon: "simge/192.png", tag: n.tag || "h", data: { adres: n.navigate } }); })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { const c = l.find((x) => x.url.startsWith(self.registration.scope)); if (!c) return self.clients.openWindow(e.notification.data?.adres || "./#planli"); c.postMessage({ git: "planli" }); return c.focus(); }));
});
