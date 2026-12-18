// Bom Gosto: funções comuns do painel da TV e da página de impressão (preço, horário, QR).
// Depende de js/cardapio.js (window.BG). qrcode.js: só onde há QR.
(() => {
  "use strict";
  const { CATS, MENU } = window.BG;

  const INFO = {
    name: "Bom Gosto",
    full: "Lanchonete e Restaurante Bom Gosto",
    wa: "5591996022940",
    phone: "(91) 99602-2940",
    tel: "+5591996022940",
    insta: "https://www.instagram.com/bomgostoofc_/",
    instaUser: "@bomgostoofc_",
    address: "BR-316, Km 115, s/n – Vila Jeju, Santa Maria do Pará – PA",
    route: "https://www.google.com/maps/dir/?api=1&destination=" +
      encodeURIComponent("Lanchonete e Restaurante Bom Gosto, BR-316 Km 115, Vila Jeju, Santa Maria do Pará - PA"),
    hours: [["Lanchonete", "05:00 às 22:00"], ["Restaurante", "11:00 às 14:30"]],
    rating: "4,3",
    reviews: "3.009",
    almoco: "R$ 75,00 o quilo",
  };

  const ALL = Object.fromEntries(MENU.map((i) => [i.id, i]));
  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const money = (v) => brl.format(v);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const wa = (text) => `https://wa.me/${INFO.wa}?text=${encodeURIComponent(text)}`;

  // chave: "id" ou "id|opção"
  const info = (key) => {
    const [id, k] = String(key).split("|");
    const it = ALL[id];
    if (!it) return null;
    if (!it.opts) return k ? null : { it, name: it.name, price: it.price };
    const o = it.opts.find((x) => x.k === k);
    return o ? { it, name: `${it.name} (${o.label})`, price: o.price } : null;
  };
  const minPrice = (it) => (it.opts ? Math.min(...it.opts.map((o) => o.price)) : it.price);
  const priceLabel = (it) => {
    if (!it.opts) return money(it.price);
    const ps = [...new Set(it.opts.map((o) => o.price))];
    return ps.length === 1 ? money(ps[0]) : `a partir de ${money(Math.min(...ps))}`;
  };

  // sacola guardada por modelo
  const makeCart = (storeKey, onChange) => {
    let cart = {};
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) || "{}");
      for (const [k, q] of Object.entries(saved)) if (info(k) && q > 0) cart[k] = Math.min(99, q | 0);
    } catch { cart = {}; }
    const save = () => { try { localStorage.setItem(storeKey, JSON.stringify(cart)); } catch {} };
    const api = {
      get: (k) => cart[k] || 0,
      set(k, q) {
        q = Math.max(0, Math.min(99, q | 0));
        if (!info(k)) return;
        if (q) cart[k] = q; else delete cart[k];
        save(); onChange && onChange(k);
      },
      add(k, n = 1) { api.set(k, api.get(k) + n); },
      clear() { cart = {}; save(); onChange && onChange(null); },
      entries: () => Object.entries(cart).map(([k, q]) => ({ key: k, q, ...info(k) })),
      totals() {
        let total = 0, count = 0;
        for (const [k, q] of Object.entries(cart)) { count += q; total += info(k).price * q; }
        return { total, count };
      },
      lines: () => api.entries().map((e) => `• ${e.q}x ${e.name} – ${money(e.price * e.q)}`),
    };
    return api;
  };

  // aberto agora? (horário de Belém)
  const status = (now = new Date()) => {
    const parts = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Belem", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
    const h = +parts.find((p) => p.type === "hour").value, m = +parts.find((p) => p.type === "minute").value;
    const t = h * 60 + m;
    const open = t >= 300 && t < 1320, lunch = t >= 660 && t < 870;
    const text = !open ? "Fechado agora · abre às 05:00"
      : lunch ? "Aberto agora · almoço até 14:30"
      : t < 660 ? "Aberto agora · almoço a partir das 11:00"
      : "Aberto agora · até as 22:00";
    return { open, lunch, text, hhmm: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` };
  };
  const bindStatus = (sel = "[data-status]") => {
    const run = () => {
      const s = status();
      document.querySelectorAll(sel).forEach((el) => {
        el.textContent = s.text;
        el.classList.toggle("is-open", s.open);
        el.classList.toggle("is-closed", !s.open);
      });
    };
    run(); setInterval(run, 60_000);
  };

  // QR em SVG (precisa de qrcode.js)
  const qrSVG = (text, { dark = "#000", light = "#fff", margin = 2 } = {}) => {
    const q = window.qrcode(0, "M");
    q.addData(text); q.make();
    const n = q.getModuleCount(), size = n + margin * 2;
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`;
    return `<svg viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${size}" height="${size}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
  };

  // endereço do cardápio publicado (troca ao publicar); local mostra o próprio servidor
  const siteURL = (path = "") => new URL(path, window.BG.ROOT).href;

  // nunca deixa card sozinho: completa a última linha com um bloco (html) que ocupa o espaço que sobra
  const fillGrid = (ul, html, cls = "fill") => {
    ul.querySelector(":scope > ." + cls)?.remove();
    const cols = getComputedStyle(ul).gridTemplateColumns.split(" ").filter(Boolean).length;
    const n = [...ul.children].filter((c) => !c.hidden).length, gap = n % cols;
    if (cols < 2 || !gap) return;
    const li = document.createElement("li");
    li.className = cls; li.style.gridColumn = `span ${cols - gap}`; li.innerHTML = html;
    ul.appendChild(li);
  };
  const onResize = (fn) => { let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(fn, 120); }); };

  window.BGCore = { fillGrid, onResize, CATS, MENU, ALL, INFO, money, esc, wa, info, minPrice, priceLabel, makeCart, status, bindStatus, qrSVG, siteURL };
})();
