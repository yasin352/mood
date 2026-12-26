/* Kilitli sayfa: kod doğruysa bu cihazda açılır ve bir daha sormaz. */
"use strict";
{
  const $ = (i) => document.getElementById(i), goster = () => { $("kapi").hidden = false; }, bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  const sor = (sw, v) => new Promise((ok, h) => { const k = new MessageChannel(), z = setTimeout(() => h(new Error("yanıt yok")), 60000); k.port1.onmessage = (e) => { clearTimeout(z); ok(e.data); }; sw.postMessage(v, [k.port2]); });
  /* yeni sürüm kuruluyorsa onun bitmesini bekler */
  async function gorevli() { const r = await navigator.serviceWorker.register("sw.js"); for (let i = 0; i < 100 && (r.installing || r.waiting || !r.active || r.active.state !== "activated"); i++) await bekle(100); return r.active; }
  const ac = () => { const n = +(sessionStorage.getItem("kapi") || 0); if (n > 3) return false; sessionStorage.setItem("kapi", n + 1); location.reload(); return true; };
  async function basla() {
    if (!("serviceWorker" in navigator) || !globalThis.crypto?.subtle) { goster(); $("f").hidden = true; $("b").textContent = "Bu tarayıcıda açılmıyor."; return; }
    try { const sw = await gorevli(); if ((await sor(sw, { is: "durum" })).acik && ac()) return; } catch (e) { console.warn(e); } goster();
    $("f").onsubmit = async (e) => {
      e.preventDefault(); const kod = $("k").value.replace(/\D/g, ""); if (!kod) return; $("d").disabled = true; $("b").textContent = "";
      try { const y = await sor(await gorevli(), { is: "ac", kod }); if (y.acik) { sessionStorage.removeItem("kapi"); location.reload(); return; } $("b").textContent = y.ag ? "İnternet yok, bağlanınca dene." : "Kod yanlış."; } catch { $("b").textContent = "Olmadı, bir daha dene."; } $("d").disabled = false;
    };
  }
  basla();
}
