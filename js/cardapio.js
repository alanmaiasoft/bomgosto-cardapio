// Bom Gosto: ÚNICO lugar com itens e preços. Usado pelo site, pelo painel da TV e pela página de impressão.
// Itens e preços: quadro de preços da lanchonete (foto de jan/2026 no Google Maps).
// `est: true` = preço provisório (fora do quadro); confirmar com o dono. Ver PRECOS-A-CONFIRMAR.md.
window.BG = (() => {
  // endereço da raiz do site, calculado a partir deste arquivo (funciona em / , /tv/ e /imprimir/)
  const ROOT = new URL("../", document.currentScript.src).href;
  const IG = ROOT + "assets/img/menu/";
  const ST = ROOT + "assets/stock/img/";
  const CATS = [
    { id: "combos", name: "Combos" },
    { id: "salgados", name: "Salgados e lanches" },
    { id: "geladas", name: "Bebidas geladas" },
    { id: "quentes", name: "Bebidas quentes" },
    { id: "caldos", name: "Sopas, caldos e farofa" },
    { id: "doces", name: "Doces" },
  ];

  const MENU = [
    // Combos (divulgados pela casa; preço a confirmar)
    { id: "combo-cafe", cat: "combos", name: "Café da estrada", sub: "Café com leite + pão de queijo", price: 13, est: true, img: IG + "combo-cafe.jpg" },
    { id: "combo-pastel", cat: "combos", name: "Combo perfeito", sub: "Pastel de queijo + refri lata", price: 14, est: true, img: IG + "combo-pastel.jpg" },

    // Salgados e lanches
    { id: "coxinha", cat: "salgados", name: "Coxinha de frango", price: 8, img: IG + "coxinha.jpg", top: true },
    { id: "unha", cat: "salgados", name: "Unha de caranguejo", price: 8, img: ST + "unha-caranguejo.webp", top: true },
    { id: "pastel-queijo", cat: "salgados", name: "Pastel de queijo", price: 8, img: IG + "pastel-queijo.jpg", top: true },
    { id: "pao-de-queijo", cat: "salgados", name: "Pão de queijo", price: 8, img: IG + "pao-de-queijo.jpg" },
    { id: "risoles", cat: "salgados", name: "Risoles de carne", price: 8, img: ST + "risole.webp" },
    { id: "quibe", cat: "salgados", name: "Quibe", price: 8, img: ST + "quibe.webp" },
    { id: "enrolado", cat: "salgados", name: "Enrolado", img: ST + "enrolado-salsicha.webp",
      opts: [{ k: "salsicha", label: "Salsicha", price: 8 }, { k: "qp", label: "Queijo e presunto", price: 8 }] },
    { id: "folheado", cat: "salgados", name: "Folheado de camarão", price: 8, img: ST + "folheado.webp" },
    { id: "empada", cat: "salgados", name: "Empada", price: 7, img: ST + "empada.webp" },
    { id: "esfirra", cat: "salgados", name: "Esfirra", price: 10, img: ST + "esfirra.webp" },
    { id: "piroski", cat: "salgados", name: "Piroski", price: 10, img: ST + "piroski.webp" },
    { id: "lanchao", cat: "salgados", name: "Lanchão", price: 10, img: IG + "lanchao-limpo.jpg" },
    { id: "croissant", cat: "salgados", name: "Croissant", price: 10, img: ST + "croissant.webp" },
    { id: "orelha", cat: "salgados", name: "Orelha", price: 7, img: ST + "orelha.webp" },
    { id: "pao-chapa", cat: "salgados", name: "Pão francês na chapa", img: ST + "pao-manteiga.webp",
      opts: [
        { k: "manteiga", label: "Manteiga", price: 5 },
        { k: "ovo", label: "Ovo", price: 7 },
        { k: "queijo", label: "Queijo", price: 8 },
        { k: "queijo-ovo", label: "Queijo e ovo", price: 12 },
        { k: "completo", label: "Queijo, presunto e ovo", price: 12 },
      ] },
    { id: "misto", cat: "salgados", name: "Misto", sub: "Pão com queijo e presunto", price: 8, img: ST + "misto-quente.webp" },

    // Bebidas geladas
    { id: "suco", cat: "geladas", name: "Suco natural", sub: "Frutas da estação", price: 7, img: IG + "sucos.jpg" },
    { id: "refri", cat: "geladas", name: "Refrigerante", img: ST + "refri-copo.webp",
      opts: [{ k: "lata", label: "Lata", price: 7 }, { k: "600", label: "600 ml", price: 10 }, { k: "1l", label: "1 L", price: 12 }] },
    { id: "agua", cat: "geladas", name: "Água mineral", img: ST + "agua-copo.webp",
      opts: [{ k: "500", label: "500 ml", price: 3 }, { k: "1500", label: "1,5 L", price: 7 }, { k: "gas", label: "Com gás", price: 4 }] },
    { id: "coco", cat: "geladas", name: "Água de coco", sub: "300 ml", price: 8, img: ST + "agua-coco.webp" },
    { id: "cana", cat: "geladas", name: "Suco de cana", sub: "330 ml", price: 8, img: ST + "caldo-cana.webp" },
    { id: "energetico", cat: "geladas", name: "Energético", img: ST + "energetico-lata.webp",
      opts: [{ k: "redbull", label: "Red Bull", price: 12 }, { k: "monster", label: "Monster", price: 12 }] },
    { id: "iogurte", cat: "geladas", name: "Iogurte", img: ST + "iogurte-pote.webp",
      opts: [{ k: "170", label: "170 ml", price: 6 }, { k: "300", label: "300 ml", price: 8 }, { k: "natural", label: "Natural", price: 10 }] },
    { id: "nescau-cx", cat: "geladas", name: "Nescau caixinha", price: 5, img: ST + "nescau.webp" },
    { id: "isotonico", cat: "geladas", name: "Isotônico", price: 10, img: ST + "isotonico-garrafas.webp" },
    { id: "h2oh", cat: "geladas", name: "H2OH!", price: 7, img: ST + "h2oh.webp" },
    { id: "whey", cat: "geladas", name: "Whey proteína", sub: "Bebida pronta", price: 10, img: ST + "whey-shake.webp" },

    // Bebidas quentes
    { id: "cafe", cat: "quentes", name: "Café puro", price: 5, img: ST + "cafe.webp" },
    { id: "cafe-leite", cat: "quentes", name: "Café com leite", price: 6, img: ST + "cafe-leite.webp" },
    { id: "nescau-q", cat: "quentes", name: "Nescau quente", price: 6, img: ST + "chocolate-quente.webp" },
    { id: "leite", cat: "quentes", name: "Leite", price: 5, img: ST + "leite.webp" },

    // Sopas, caldos e farofa
    { id: "farofa", cat: "caldos", name: "Farofa de carne", sub: "A melhor farofa da região", price: 20, img: IG + "farofa-carne.jpg", top: true },
    { id: "sopa", cat: "caldos", name: "Sopa de carne", price: 20, img: IG + "sopa-carne.jpg", top: true },
    { id: "caldo", cat: "caldos", name: "Caldo de carne", img: IG + "caldo-carne.jpg",
      opts: [{ k: "simples", label: "Simples", price: 20 }, { k: "ovo", label: "Com ovo", price: 23 }] },

    // Doces
    { id: "pudim", cat: "doces", name: "Pudim", price: 10, img: IG + "pudim.jpg" },
    { id: "bolo-simples", cat: "doces", name: "Bolo simples", sub: "Fatia · sabor do dia", price: 7, img: IG + "bolo-mesclado.jpg" },
    { id: "bolo-recheado", cat: "doces", name: "Bolo recheado", sub: "Fatia", price: 15, img: IG + "bolo-recheado.jpg" },
    { id: "bolo-pote", cat: "doces", name: "Bolo de pote", price: 20, img: ST + "bolo-pote.webp" },
    { id: "cremes", cat: "doces", name: "Cremes", sub: "Sabores variados", price: 8, img: ST + "pave.webp" },
    { id: "pao-rosas", cat: "doces", name: "Pão de rosas", price: 8, img: ST + "pao-rosa.webp" },
    { id: "sonho", cat: "doces", name: "Sonho", price: 8, img: ST + "sonho.webp" },
    { id: "enr-coco", cat: "doces", name: "Enrolado de queijo com coco", price: 8, img: ST + "enrolado-qp.webp" },
    { id: "sanduiche", cat: "doces", name: "Sanduíche natural", price: 10, img: ST + "sanduiche-natural.webp" },
    { id: "torta", cat: "doces", name: "Torta salgada", sub: "Fatia", price: 15, img: ST + "torta-salgada.webp" },
  ];
  return { ROOT, CATS, MENU };
})();
