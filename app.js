// Bom Gosto: cardápio + pedido pelo WhatsApp (EngenhoSoft)
// Itens e preços ficam em js/cardapio.js (um só lugar para site, TV e impressão).
(() => {
  "use strict";

  const WA_NUMBER = "5591996022940";
  const STORE_KEY = "bomgosto-cart-v3";
  const { CATS, MENU } = window.BG; // itens e preços: js/cardapio.js
  const ALL = Object.fromEntries(MENU.map((i) => [i.id, i]));

  const $ = (s, el = document) => el.querySelector(s);
  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // chave do carrinho: "id" ou "id|opção"
  const sel = {};
  const curOpt = (it) => sel[it.id] || it.opts[0].k;
  const keyOf = (it) => (it.opts ? `${it.id}|${curOpt(it)}` : it.id);
  const info = (key) => {
    const [id, k] = key.split("|");
    const it = ALL[id];
    if (!it) return null;
    if (!it.opts) return k ? null : { it, name: it.name, price: it.price };
    const o = it.opts.find((x) => x.k === k);
    return o ? { it, name: `${it.name} (${o.label})`, price: o.price } : null;
  };
  const priceOf = (it) => (it.opts ? it.opts.find((o) => o.k === curOpt(it)).price : it.price);

  // ---------- estado ----------
  let cart = {};
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    for (const [k, q] of Object.entries(saved)) if (info(k) && q > 0) cart[k] = Math.min(99, q | 0);
  } catch { cart = {}; }
  const NOTES_KEY = "bomgosto-notes-v1";
  let notes = {};
  try { notes = JSON.parse(localStorage.getItem(NOTES_KEY) || "{}") || {}; } catch { notes = {}; }
  const save = () => {
    for (const k of Object.keys(notes)) if (!cart[k]) delete notes[k];
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch {}
  };
  const setQty = (key, q) => {
    q = Math.max(0, Math.min(99, q));
    if (q === 0) delete cart[key]; else cart[key] = q;
    save();
    syncItem(key.split("|")[0]);
    renderCart();
  };

  // ---------- cardápio ----------
  const ctlHTML = (key, label) => {
    const q = cart[key] || 0;
    if (!q) return `<button class="add" type="button" data-add="${key}" aria-label="Adicionar ${esc(label)}"><span aria-hidden="true">+</span> Adicionar</button>`;
    return `<span class="qty" role="group" aria-label="Quantidade de ${esc(label)}">
      <button type="button" data-dec="${key}" aria-label="Tirar um">−</button>
      <output aria-live="polite">${q}</output>
      <button type="button" data-inc="${key}" aria-label="Pôr mais um">+</button>
    </span>`;
  };

  const optsHTML = (it) =>
    `<div class="opts" role="radiogroup" aria-label="Escolha: ${esc(it.name)}">${it.opts.map((o) =>
      `<button type="button" class="opt" role="radio" aria-checked="${o.k === curOpt(it)}" data-item="${it.id}" data-opt="${o.k}">${esc(o.label)}</button>`).join("")}</div>`;

  const dishHTML = (it) => {
    const key = keyOf(it);
    const words = [it.name, it.sub || "", ...(it.opts || []).map((o) => o.label)].join(" ");
    return `
    <li class="dish" data-id="${it.id}" data-name="${esc(words.toLowerCase())}">
      <button type="button" class="dish__media" data-view="${it.id}" aria-label="Ver ${esc(it.name)}">
        <img src="${it.img}" alt="${esc(it.name)}" loading="lazy" decoding="async" width="400" height="400">
        ${it.top ? `<span class="badge">Mais pedido</span>` : ""}
      </button>
      <div class="dish__body">
        <h4 class="dish__name"><button type="button" data-view="${it.id}">${esc(it.name)}</button></h4>
        ${it.opts ? optsHTML(it) : `<p class="dish__sub">${it.sub ? esc(it.sub) : ""}</p>`}
        <div class="dish__foot">
          <p class="dish__price" data-price="${it.id}">${brl.format(priceOf(it))}</p>
          <span class="dish__ctl" data-ctl-item="${it.id}">${ctlHTML(key, info(key).name)}</span>
        </div>
      </div>
    </li>`;
  };

  const renderMenu = () => {
    const hl = MENU.filter((m) => m.top || m.cat === "combos");
    $("#menu-cats").innerHTML = `
      <section class="hl" id="mais-pedidos" aria-labelledby="h-hl">
        <h3 class="cat__title" id="h-hl">Mais pedidos</h3>
        <div class="hl__row">${hl.map((it) => `<button type="button" class="hl__it" data-view="${it.id}">
          <img src="${it.img}" alt="" loading="lazy" width="300" height="300"><span>${esc(it.name)}</span><b>${it.opts ? "a partir de " : ""}${brl.format(it.opts ? Math.min(...it.opts.map((o) => o.price)) : it.price)}</b></button>`).join("")}</div>
      </section>` + CATS.map((c) => `
      <section class="cat" id="${c.id}" aria-labelledby="h-${c.id}">
        <h3 class="cat__title" id="h-${c.id}">${c.name}</h3>
        <ul class="dishes">${MENU.filter((i) => i.cat === c.id).map(dishHTML).join("")}</ul>
      </section>`).join("");
  };

  // completa a última linha da grade: em vez de um card sozinho, um bloco "peça pelo WhatsApp"
  const FILL_TXT = {
    combos: "Quer montar outro combo?", salgados: "Tem salgado saindo agora", geladas: "Procurando outra bebida?",
    quentes: "Quer outro sabor de café?", caldos: "Quer saber o caldo do dia?", doces: "Tem doce novo na vitrine",
  };
  const fillRows = () => {
    document.querySelectorAll(".dishes").forEach((ul) => {
      ul.querySelector(".dish-fill")?.remove();
      const cols = getComputedStyle(ul).gridTemplateColumns.split(" ").filter(Boolean).length;
      const n = ul.querySelectorAll(".dish:not([hidden])").length, gap = n % cols;
      if (cols < 2 || !gap || $("#search").value.trim()) return;
      const cat = ul.closest(".cat").id, name = CATS.find((c) => c.id === cat).name.toLowerCase();
      const li = document.createElement("li");
      li.className = "dish-fill";
      li.style.gridColumn = `span ${cols - gap}`;
      li.innerHTML = `<p class="dish-fill__t">${FILL_TXT[cat] || "Não achou o que queria?"}</p>
        <p class="dish-fill__s">Pergunte pra gente o que tem de ${esc(name)} hoje.</p>
        <a class="btn btn--line" target="_blank" rel="noopener" href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(`Olá, Bom Gosto! O que tem de ${name} hoje?`)}">${cols - gap > 1 ? "Perguntar no WhatsApp" : "Perguntar"}</a>`;
      ul.appendChild(li);
    });
  };
  let fillT;
  addEventListener("resize", () => { clearTimeout(fillT); fillT = setTimeout(fillRows, 120); });

  // atualiza preço e botão de um card sem redesenhar o cardápio
  const syncItem = (id) => {
    const it = ALL[id];
    const key = keyOf(it);
    const ctl = document.querySelector(`[data-ctl-item="${id}"]`);
    if (ctl) ctl.innerHTML = ctlHTML(key, info(key).name);
    const pr = document.querySelector(`[data-price="${id}"]`);
    if (pr) pr.textContent = brl.format(priceOf(it));
  };

  // ---------- sacola ----------
  const totals = () => {
    let total = 0, count = 0;
    for (const [k, q] of Object.entries(cart)) { count += q; total += info(k).price * q; }
    return { total, count };
  };

  const cartEl = $("#cart"), backdrop = $("#backdrop"), bar = $("#cartbar");
  const renderCart = () => {
    const keys = Object.keys(cart);
    const { total, count } = totals();
    const has = keys.length > 0;
    $("#cart-empty").hidden = has;
    $("#cart-filled").hidden = !has;
    $("#cart-list").innerHTML = keys.map((k) => {
      const x = info(k), q = cart[k];
      return `<li>
        <img src="${x.it.img}" alt="" width="52" height="52" loading="lazy">
        <span class="c-name">${esc(x.name)}${notes[k] ? `<small>Obs.: ${esc(notes[k])}</small>` : ""}</span>
        <span class="c-price">${brl.format(x.price * q)}</span>
        <span class="c-ctl">${ctlHTML(k, x.name)}</span>
      </li>`;
    }).join("");
    $("#cart-total").textContent = brl.format(total);
    $("#cart-count").textContent = count ? String(count) : "";
    $("#cart-count").hidden = !count;

    const wasHidden = bar.hidden;
    bar.hidden = count === 0;
    $("#cartbar-count").textContent = count === 1 ? "1 item" : `${count} itens`;
    $("#cartbar-total").textContent = brl.format(total);
    if (!wasHidden && count) { bar.classList.remove("bump"); void bar.offsetWidth; bar.classList.add("bump"); }
    if (count === 0) closeCart();
  };

  const isDesktop = () => matchMedia("(min-width: 1024px)").matches;
  function openCart() {
    if (isDesktop()) return;
    cartEl.classList.add("is-open");
    backdrop.hidden = false;
    bar.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    setTimeout(() => $("#cart-close").focus(), 50);
  }
  function closeCart() {
    if (!cartEl.classList.contains("is-open")) return;
    cartEl.classList.remove("is-open");
    backdrop.hidden = true;
    bar.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }
  bar.addEventListener("click", openCart);
  backdrop.addEventListener("click", closeCart);
  $("#cart-close").addEventListener("click", closeCart);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });

  document.addEventListener("click", (e) => {
    const o = e.target.closest("[data-opt]");
    if (o) {
      sel[o.dataset.item] = o.dataset.opt;
      o.parentElement.querySelectorAll(".opt").forEach((b) => b.setAttribute("aria-checked", String(b === o)));
      syncItem(o.dataset.item);
      return;
    }
    const b = e.target.closest("[data-add],[data-inc],[data-dec]");
    if (!b) return;
    const key = b.dataset.add || b.dataset.inc || b.dataset.dec;
    const wrap = b.closest(".dish__ctl");
    setQty(key, (cart[key] || 0) + (b.dataset.dec ? -1 : 1));
    if (wrap && document.contains(wrap)) {
      const next = wrap.querySelector(b.dataset.dec ? "[data-dec]" : "[data-inc]") || wrap.querySelector("[data-add]");
      if (next) next.focus({ preventScroll: true });
    }
  });

  // ---------- ficha do produto (foto grande, sabor, quantidade, observação) ----------
  const pd = $("#pd");
  let pdIt = null, pdOpt = null, pdQ = 1;
  const pdPrice = () => (pdOpt ? pdIt.opts.find((o) => o.k === pdOpt).price : pdIt.price);
  const pdSync = () => { $("#pd-q").textContent = pdQ; $("#pd-total").textContent = brl.format(pdPrice() * pdQ); };
  const openView = (id) => {
    pdIt = ALL[id]; pdOpt = pdIt.opts ? curOpt(pdIt) : null; pdQ = 1;
    const k = pdOpt ? `${id}|${pdOpt}` : id;
    $("#pd-img").src = pdIt.img; $("#pd-img").alt = pdIt.name;
    $("#pd-t").textContent = pdIt.name;
    $("#pd-sub").textContent = pdIt.sub || ""; $("#pd-sub").hidden = !pdIt.sub;
    $("#pd-opts").hidden = !pdIt.opts;
    $("#pd-opts").innerHTML = pdIt.opts ? `<legend>Escolha uma opção</legend>${pdIt.opts.map((o) =>
      `<label><input type="radio" name="pd-o" value="${o.k}"${o.k === pdOpt ? " checked" : ""}><span>${esc(o.label)}</span><b>${brl.format(o.price)}</b></label>`).join("")}` : "";
    $("#pd-obs").value = notes[k] || "";
    $("#pd-badge").hidden = !pdIt.top;
    pdSync();
    if (typeof pd.showModal === "function") pd.showModal(); else pd.setAttribute("open", "");
  };
  pd.addEventListener("change", (e) => { if (e.target.name === "pd-o") { pdOpt = e.target.value; pdSync(); } });
  pd.addEventListener("click", (e) => {
    if (e.target === pd) return pd.close();
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.pdq) { pdQ = Math.max(1, Math.min(99, pdQ + +t.dataset.pdq)); pdSync(); }
    if (t.id === "pd-close") pd.close();
    if (t.id === "pd-add") {
      if (pdOpt) { sel[pdIt.id] = pdOpt; document.querySelectorAll(`[data-item="${pdIt.id}"]`).forEach((b) => b.setAttribute("aria-checked", String(b.dataset.opt === pdOpt))); }
      const k = pdOpt ? `${pdIt.id}|${pdOpt}` : pdIt.id;
      const o = $("#pd-obs").value.trim();
      if (o) notes[k] = o.slice(0, 120); else delete notes[k];
      setQty(k, (cart[k] || 0) + pdQ);
      pd.close();
    }
  });
  document.addEventListener("click", (e) => { const v = e.target.closest("[data-view]"); if (v && !pd.contains(v)) openView(v.dataset.view); });

  // ---------- busca ----------
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  $("#search").addEventListener("input", (e) => {
    const q = norm(e.target.value.trim());
    let shown = 0;
    document.querySelectorAll(".dish").forEach((li) => {
      const ok = !q || norm(li.dataset.name).includes(q);
      li.hidden = !ok; if (ok) shown++;
    });
    document.querySelectorAll(".cat").forEach((c) => {
      c.hidden = !c.querySelector(".dish:not([hidden])");
    });
    $("#search-empty").hidden = shown > 0;
    $("#mais-pedidos").hidden = !!q;
    fillRows();
  });

  // ---------- de onde veio o cliente (QR da mesa, Instagram, Google…) ----------
  // ?mesa=5 → pedido da mesa; ?origem=instagram|google|whatsapp|tv|folheto|sacola → aparece no pedido
  const ORIGENS = { instagram: "Instagram", google: "Google", whatsapp: "WhatsApp", tv: "QR da TV do balcão", folheto: "cardápio impresso", sacola: "adesivo da sacola" };
  const qs = new URLSearchParams(location.search);
  const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { return null; } };
  if (qs.has("mesa")) ss("bg-mesa", (qs.get("mesa") || "").replace(/\D/g, "").slice(0, 3) || null);
  if (qs.has("origem") && ORIGENS[qs.get("origem")]) ss("bg-origem", qs.get("origem"));
  let mesa = ss("bg-mesa") || "";
  const origem = ORIGENS[ss("bg-origem")] || (mesa ? "QR da mesa" : "");

  const applyMesa = () => {
    document.body.classList.toggle("is-mesa", !!mesa);
    $("#mesa-bar").hidden = !mesa;
    document.querySelectorAll("[data-mesa-n]").forEach((el) => { el.textContent = mesa; });
    $("#step-receber").hidden = $("#step-pagar").hidden = !!mesa;
    $("#step-mesa").hidden = !mesa;
    $("#nome-opc").hidden = !mesa;
    $("#dados-n").textContent = mesa ? "2" : "3";
    $("#order-hint").textContent = mesa
      ? "Seu pedido vai pelo WhatsApp para o nosso balcão e a gente leva na sua mesa. Você paga no caixa."
      : "Seu pedido abre no WhatsApp já escrito. É só enviar: a gente responde com o tempo de preparo.";
  };
  const waOpen = (text) => window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-mesa-act]"); if (!t) return;
    const act = t.dataset.mesaAct;
    if (act === "sair") { mesa = ""; ss("bg-mesa", null); applyMesa(); return; }
    waOpen(act === "conta" ? `Olá, Bom Gosto! Pode trazer a conta da mesa ${mesa}, por favor?` : `Olá, Bom Gosto! Pode vir um atendente na mesa ${mesa}, por favor?`);
  });

  // ---------- pedido ----------
  const form = $("#order");
  const syncFields = () => {
    $("#field-endereco").hidden = form.modo.value !== "entrega";
    $("#field-troco").hidden = form.pag.value !== "dinheiro";
  };
  form.addEventListener("change", syncFields);
  // nada vem marcado; tocar de novo na opção marcada desmarca
  form.addEventListener("pointerdown", (e) => {
    const lab = e.target.closest(".seg label"); if (!lab) return;
    const inp = lab.querySelector("input"); inp.dataset.was = inp.checked ? "1" : "";
  });
  form.addEventListener("click", (e) => {
    const inp = e.target.closest(".seg input"); if (!inp) return;
    if (inp.dataset.was === "1") { inp.checked = false; syncFields(); }
    inp.dataset.was = "";
  });

  const PAG = { cartao: "Cartão na maquininha (crédito, débito ou aproximação)", pix: "Pix", dinheiro: "Dinheiro" };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $("#order-error");
    const nome = $("#nome"), end = $("#endereco");
    const modo = form.modo.value, pag = form.pag.value;
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    err.textContent = "";
    const fail = (msg, el) => { err.textContent = msg; if (el) { el.setAttribute("aria-invalid", "true"); el.focus(); } };

    if (!Object.keys(cart).length) return fail("Escolha pelo menos um item do cardápio.");
    if (!mesa) {
      if (!modo) return fail("Escolha se vai retirar no balcão ou receber em casa.", form.querySelector("[name=modo]"));
      if (modo === "entrega" && !end.value.trim()) return fail("Informe o endereço de entrega.", end);
      if (!pag) return fail("Escolha como vai pagar.", form.querySelector("[name=pag]"));
      if (!nome.value.trim()) return fail("Diga seu nome para o pedido.", nome);
    }

    const { total } = totals();
    const lines = Object.entries(cart).map(([k, q]) => { const x = info(k); return `• ${q}x ${x.name} – ${brl.format(x.price * q)}${notes[k] ? `\n   obs.: ${notes[k]}` : ""}`; });
    const troco = $("#troco").value.trim();
    const obs = $("#obs").value.trim();
    const n = nome.value.trim();
    const msg = (mesa ? [
      `PEDIDO DA MESA ${mesa}`,
      "",
      ...lines,
      "",
      `Total: ${brl.format(total)}`,
      n ? `Nome: ${n}` : null,
      obs ? `Observação: ${obs}` : null,
    ] : [
      "Olá, Bom Gosto! Quero fazer um pedido:",
      "",
      ...lines,
      "",
      `Subtotal: ${brl.format(total)}`,
      modo === "entrega" ? `Entrega em: ${end.value.trim()} (taxa de entrega a combinar)` : "Vou retirar no balcão",
      `Pagamento: ${PAG[pag]}${pag === "cartao" && modo === "entrega" ? " – levar a maquininha" : ""}${pag === "dinheiro" && troco ? ` – troco para ${troco}` : ""}`,
      `Nome: ${n}`,
      obs ? `Observação: ${obs}` : null,
    ]).concat(["", `(Pedido pelo cardápio digital${origem ? ` · veio de: ${origem}` : ""})`]).filter((l) => l !== null).join("\n");

    waOpen(msg);
  });
  applyMesa();

  // ---------- aberto agora? (horário de Belém) ----------
  const statusEls = document.querySelectorAll("[data-status]");
  const updateStatus = () => {
    const parts = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Belem", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const h = +parts.find((p) => p.type === "hour").value, m = +parts.find((p) => p.type === "minute").value;
    const t = h * 60 + m;
    const lanch = t >= 300 && t < 1320, rest = t >= 660 && t < 870;
    const txt = !lanch ? "Fechado agora · abre às 05:00"
      : rest ? "Aberto agora · almoço até 14:30"
      : t < 660 ? "Aberto agora · almoço a partir das 11:00"
      : "Aberto agora · até as 22:00";
    statusEls.forEach((el) => { el.classList.toggle("is-open", lanch); el.classList.toggle("is-closed", !lanch); el.textContent = txt; });
  };
  updateStatus();
  setInterval(updateStatus, 60_000);

  renderMenu();
  fillRows();
  renderCart();

  // ---------- aba ativa ----------
  const tabs = [...document.querySelectorAll(".tabs a")];
  const tabsBox = $(".tabs__inner");
  const targets = tabs.map((a) => document.querySelector(a.getAttribute("href")));
  let active = -1, ticking = false;
  const updateTab = () => {
    ticking = false;
    let k = -1;
    targets.forEach((el, i) => { if (el && el.getBoundingClientRect().top < 150) k = i; });
    if (k === active) return;
    active = k;
    tabs.forEach((a, i) => a.classList.toggle("is-active", i === k));
    if (k >= 0) tabsBox.scrollTo({ left: tabs[k].offsetLeft - 16, behavior: "smooth" });
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(updateTab); } }, { passive: true });
  updateTab();
})();
