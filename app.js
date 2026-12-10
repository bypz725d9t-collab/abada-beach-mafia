// ============================================================
//  INFORMAÇÕES DA VENDA — edite só este bloco.
//  O que estiver vazio aparece no site como "Em breve".
// ============================================================
const CONFIG = {
  whatsapp: "5591985144274", // só números, com 55 e DDD. Ex.: "5591999999999"
  preco: "",               // ex.: "R$ 120,00"
  lote: "1º lote",
  tamanhos: ["P", "M", "G", "GG"],
  data: "",                // ex.: "Sábado, 13 de fevereiro de 2027"
  local: "",               // ex.: "Orla do Maçarico, Salinópolis"
  retirada: "",            // ex.: "Na concentração, a partir das 14h"
};
// ============================================================

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = () => innerWidth <= 860;

  /* ---------- Dados da venda ---------- */
  const soon = "Em breve";
  const fone = CONFIG.whatsapp.replace(/\D/g, "");
  const fmtFone = (n) => n.length >= 12 ? `(${n.slice(2, 4)}) ${n.slice(4, n.length - 4)}-${n.slice(-4)}` : "";
  const vals = { ...CONFIG, preco: CONFIG.preco || "Preço em breve", whatsappTxt: fone ? fmtFone(fone) : soon };
  $$("[data-cfg]").forEach((el) => { el.textContent = vals[el.dataset.cfg] || soon; });

  /* ==========================================================
     O FILME — uma linha do tempo guiada pela rolagem.
     1 unidade = uma altura de tela rolada.
     ========================================================== */
  const FILM = 9.6;
  // posição do abadá em cada momento: x (vw), y (svh), escala, giro Y, inclinação
  const K = [
    { u: -1,   x: 0,   y: 3,  s: .88,    ry: 0,    rz: -3 },
    { u: 0,    x: 0,   y: 3,  s: .88,    ry: 0,    rz: -3 },
    { u: 1,    x: 17,  y: 2,  s: .98,  ry: -22,  rz: 4 },
    { u: 1.35, x: 17,  y: 2,  s: .98,  ry: -22,  rz: 4 },
    { u: 2.0,  x: -17, y: 2,  s: .98,  ry: -200, rz: -4 },
    { u: 2.55, x: -17, y: 2,  s: .98,  ry: -200, rz: -4 },
    { u: 3.3,  x: 14,  y: 11, s: 1.75, ry: -360, rz: 0, my: 30 },
    { u: 4.05, x: 14,  y: 11, s: 1.75, ry: -360, rz: 0, my: 30 },
    { u: 4.8,  x: 0,   y: 2,  s: .62,  ry: -360, rz: 7 },
    { u: 5.7,  x: 0,   y: -2, s: .62,  ry: -372, rz: -5 },
    { u: 6.4,  x: 16,  y: 4,  s: .78,  ry: -345, rz: -3 },
    { u: 7.3,  x: 16,  y: 4,  s: .78,  ry: -345, rz: -3 },
    { u: 8.0,  x: 0,   y: -10, s: .42, ry: -360, rz: 0, my: -8 },
    { u: 9.6,  x: 0,   y: -12, s: .42, ry: -360, rz: 0, my: -10 },
  ];
  // no celular o abadá anda menos para os lados e fica um pouco mais baixo
  const MOB = { x: .28, y: 7 };

  const film = $(".film"), stage = $("#stage");
  const shirtPos = $("#shirtPos"), shirt = $("#shirt");
  const layers = $$("[data-win]", stage).map((el) => {
    const [a, b, f] = el.dataset.win.split(",").map(Number);
    return { el, a, b, f, tone: el.dataset.tone };
  });
  const hots = $$(".hot");
  const clouds = $(".clouds");
  const ringImgs = $$("#ring img");
  const bar = $("#filmBar");
  const nav = $("#nav");

  // estrelas
  const stars = $(".stars");
  for (let i = 0; i < 70; i++) {
    const s = document.createElement("i");
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 70}%;animation-delay:${(Math.random() * 3).toFixed(2)}s;transform:scale(${(.5 + Math.random()).toFixed(2)})`;
    stars.append(s);
  }

  const setFilmHeight = () => { film.style.height = `calc(${FILM + 1} * 100svh)`; };
  setFilmHeight();

  const pose = (u) => {
    let i = 0;
    while (i < K.length - 2 && u > K[i + 1].u) i++;
    const A = K[i], B = K[i + 1];
    const t = ease(clamp((u - A.u) / (B.u - A.u)));
    const o = {};
    for (const k of ["x", "y", "s", "ry", "rz"]) o[k] = lerp(A[k], B[k], t);
    // no celular, alguns momentos têm altura própria
    const ma = A.my ?? A.y + MOB.y, mb = B.my ?? B.y + MOB.y;
    o.my = lerp(ma, mb, t);
    return o;
  };
  // janela: entra em [a-f, a], fica até b, sai em [b, b+f]
  const vis = (u, l) => clamp((u - (l.a - l.f)) / l.f) * clamp(((l.b + l.f) - u) / l.f);

  // inclinação pelo mouse (só no computador)
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  if (!reduce) addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    tmx = (e.clientX / innerWidth - .5) * 2;
    tmy = (e.clientY / innerHeight - .5) * 2;
  }, { passive: true });

  let u = 0;
  const render = () => {
    const vh = innerHeight;
    const r = film.getBoundingClientRect();
    u = clamp(-r.top / vh, 0, FILM);
    const mob = mobile();

    // abadá
    const p = pose(u);
    mx = lerp(mx, tmx, .08); my = lerp(my, tmy, .08);
    const x = p.x * (mob ? MOB.x : 1), y = mob ? p.my : p.y;
    shirtPos.style.transform = `translate3d(${x}vw,${y}svh,0) scale(${p.s}) rotate(${p.rz}deg)`;
    shirt.style.transform = `rotateY(${p.ry + mx * 10}deg) rotateX(${-my * 6}deg)`;
    shirtPos.style.setProperty("--sh", u > 7.6 || (u > 2.8 && u < 4.3) ? .9 : .5);

    // camadas
    let bestTone = "dark", bestV = 0;
    layers.forEach((l) => {
      const v = vis(u, l);
      if (l.v !== v) { l.el.style.setProperty("--v", v.toFixed(3)); l.v = v; }
      l.el.classList.toggle("live", v > .6);
      if (l.tone && v > bestV) { bestV = v; bestTone = l.tone; }
    });
    nav.classList.toggle("light", r.bottom > 80 ? bestTone === "light" : nav.classList.contains("light"));

    // pontos de detalhe: só de perto, compensando a escala
    const hv = clamp((u - 3.15) / .2) * clamp((4.15 - u) / .2);
    hots.forEach((h, i) => {
      h.style.setProperty("--hv", clamp(hv * 1.6 - i * .15).toFixed(3));
      h.style.setProperty("--inv", (1 / p.s).toFixed(3));
    });

    // nuvens com profundidade
    clouds.style.setProperty("--p", clamp((u - 4.2) / 1.8).toFixed(3));

    // anel de ilustrações
    const rp = ease(clamp((u - 7.55) / 1));
    const R = Math.min(innerWidth * (mob ? .4 : .32), vh * .34);
    ringImgs.forEach((img, i) => {
      const a = (i / ringImgs.length) * Math.PI * 2 - Math.PI / 2 + u * .35;
      img.style.setProperty("--tx", `${Math.cos(a) * R * rp}px`);
      img.style.setProperty("--ty", `${Math.sin(a) * R * rp * .78 - vh * (mob ? .14 : .12)}px`);
      img.style.setProperty("--sc", (.3 + rp * .7).toFixed(3));
      img.style.setProperty("--rt", `${(1 - rp) * 90 - 6 + i * 2}deg`);
      img.style.setProperty("--w", mob ? "18vw" : "13vmin");
    });

    bar.style.transform = `scaleX(${(u / FILM).toFixed(4)})`;
  };

  /* ---------- Atalhos do menu que levam a um ponto do filme ---------- */
  $$("[data-go]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const top = film.offsetTop + parseFloat(a.dataset.go) * innerHeight;
    scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }));

  /* ---------- Fora do filme ---------- */
  const sticky = $("#sticky"), buy = $("#comprar");
  const after = $$("main > section:not(.film), .foot");
  const toneObs = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && film.getBoundingClientRect().bottom < 80) nav.classList.toggle("light", e.target.dataset.tone === "light");
  }), { rootMargin: "-30px 0px -94% 0px" });
  after.forEach((s) => toneObs.observe(s));

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: .15 });
  $$(".rv").forEach((el) => io.observe(el));

  $$("video[data-autoplay]").forEach((v) => {
    new IntersectionObserver(([e]) => { e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { threshold: .2 }).observe(v);
  });

  const side = () => {
    const vh = innerHeight, br = buy.getBoundingClientRect();
    sticky.classList.toggle("show", film.getBoundingClientRect().bottom < vh * .5 && !(br.top < vh * .85 && br.bottom > vh * .15));
  };

  /* ---------- Laço ---------- */
  let raf = 0;
  const loop = () => { render(); side(); raf = requestAnimationFrame(loop); };
  const filmObs = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(loop);
    else { render(); side(); }
  });
  filmObs.observe(film);
  addEventListener("scroll", () => { if (film.getBoundingClientRect().bottom < 0) side(); }, { passive: true });
  addEventListener("resize", () => { setFilmHeight(); render(); });
  render();


  /* ---------- Rolagem suave (só mouse, computador) ---------- */
  if (!reduce && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    let target = scrollY, cur = scrollY, running = false, lastSet = -1;
    const maxY = () => document.documentElement.scrollHeight - innerHeight;
    const step = () => {
      cur += (target - cur) * .11;
      if (Math.abs(target - cur) < .5) cur = target;
      lastSet = Math.round(cur);
      scrollTo(0, cur);
      if (cur !== target) requestAnimationFrame(step); else running = false;
    };
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (e.target.closest && e.target.closest(".areia-cards")) return;
      e.preventDefault();
      if (!running) { cur = scrollY; target = scrollY; }
      const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      target = Math.max(0, Math.min(maxY(), target + d));
      if (!running) { running = true; requestAnimationFrame(step); }
    }, { passive: false });
    // teclado, barra de rolagem e links: acompanha sem brigar
    addEventListener("scroll", () => { if (!running) { target = cur = scrollY; } }, { passive: true });
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.dataset.go) return;
      const el = document.querySelector(a.getAttribute("href"));
      if (!el) return;
      e.preventDefault();
      cur = scrollY; target = Math.min(maxY(), el.getBoundingClientRect().top + scrollY);
      if (!running) { running = true; requestAnimationFrame(step); }
    });
  }

  /* ---------- Cursor ---------- */
  const cursor = $("#cursor");
  if (cursor && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.documentElement.classList.add("has-cursor");
    let cx = -100, cy = -100, tx = -100, ty = -100;
    addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; cursor.classList.remove("hide"); }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.add("hide"));
    document.addEventListener("pointerover", (e) => {
      cursor.classList.toggle("big", !!(e.target.closest && e.target.closest("a,button,.ac,.flip")));
    });
    const tick = () => {
      cx += (tx - cx) * .22; cy += (ty - cy) * .22;
      cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- Virar o abadá na compra ---------- */
  const flip = $("#flip");
  flip.addEventListener("click", () => flip.classList.toggle("turned"));

  /* ---------- Tamanho, quantidade e WhatsApp ---------- */
  const sizesEl = $("#sizes"), hint = $("#hint"), qEl = $("#qty");
  let size = "", qty = 1;
  CONFIG.tamanhos.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = t; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      size = t;
      $$("button", sizesEl).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      hint.textContent = "";
    });
    sizesEl.append(b);
  });
  $("#qMinus").addEventListener("click", () => { qty = Math.max(1, qty - 1); qEl.textContent = qty; });
  $("#qPlus").addEventListener("click", () => { qty = Math.min(20, qty + 1); qEl.textContent = qty; });

  $("#buyForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!size) {
      hint.textContent = "Escolhe o teu tamanho primeiro.";
      sizesEl.classList.remove("shake"); void sizesEl.offsetWidth; sizesEl.classList.add("shake");
      return;
    }
    if (!fone) { hint.textContent = "As vendas abrem em breve. Volta logo!"; return; }
    const msg = `Olá! Quero garantir meu abadá do Bloco Beach Máfia.\n\nTamanho: ${size}\nQuantidade: ${qty}\nLote: ${CONFIG.lote}`;
    window.open(`https://wa.me/${fone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  });
})();
