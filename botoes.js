// Todos os botões com caixa: ao passar o rato, uma onda abre a partir do cursor, como uma pedra na água: um anel de
// caracteres mais claros à frente, os caracteres ténues e o azul vibrante atrás. Ao sair, a onda recolhe-se. Tudo por baixo do texto.
// O botão nunca se mexe. Só em computadores com rato e sem "reduzir movimento".
// Para retirar o efeito basta tirar este ficheiro das páginas.
(() => {
  if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
  document.documentElement.classList.add("onda"); // o azul vibrante passa a ser desenhado aqui
  const ALVO = ".btn--blue, .fase__cta, .hero__cta, .btn--outline, .btn--linha, .pilula";
  const SINAIS = "01<>{}[]()/=+-*;:.,$#_!|", CW = 7, CH = 9, LARG = 20;
  const sinal = () => SINAIS[(Math.random() * SINAIS.length) | 0];

  function entra(b) {
    const r = b.getBoundingClientRect(), w = b.clientWidth, h = b.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    const tela = document.createElement("canvas"), g = tela.getContext("2d");
    tela.className = "btn__codigo"; tela.setAttribute("aria-hidden", "true");
    tela.width = w * dpr; tela.height = h * dpr; g.scale(dpr, dpr);
    g.font = "600 8px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    // zona do texto, onde os caracteres quase se apagam
    const faixa = document.createRange(); faixa.selectNodeContents(b); const t = faixa.getBoundingClientRect();
    const tx0 = t.left - r.left - 4, tx1 = t.right - r.left + 4, ty0 = t.top - r.top, ty1 = t.bottom - r.top;
    b.append(tela);
    const cols = Math.ceil(w / CW), lins = Math.ceil(h / CH), dx = (w - cols * CW) / 2, dy = (h - lins * CH) / 2, cels = [];
    for (let l = 0; l < lins; l++) for (let c = 0; c < cols; c++) {
      const x = dx + (c + .5) * CW, y = dy + (l + .5) * CH, noTexto = x > tx0 && x < tx1 && y > ty0 && y < ty1;
      cels.push({ x, y, s: sinal(), base: .06 + Math.random() * .24, crista: .35 + Math.random() * .4, texto: noTexto ? .16 : 1, passou: false, troca: Math.random() * 1600, ruido: Math.random() * 12 });
    }
    let vivo, letra, forca;
    const cores = () => { const est = getComputedStyle(b); vivo = est.getPropertyValue("--onda-cor").trim() || est.getPropertyValue("--vivo").trim() || "#0f62ff"; letra = est.getPropertyValue("--onda-letra").trim() || "#fff";
    forca = parseFloat(est.getPropertyValue("--onda-forca")) || 1; }; // menos de 1: um azul mais suave
    cores();
    const e = { r, cores, dentro: true, x: w / 2, y: h / 2, raio: 0 };
    let antes = performance.now();
    const passo = (agora) => {
      const dt = Math.min(50, agora - antes) / 1000; antes = agora;
      const fim = Math.hypot(Math.max(e.x, w - e.x), Math.max(e.y, h - e.y)) + LARG * 2;
      // abre em cerca de 0,8 s e recolhe-se em cerca de 0,5 s
      e.raio = e.dentro ? Math.min(fim, e.raio + dt * fim / .8) : Math.max(0, e.raio - dt * fim / .5);
      g.clearRect(0, 0, w, h);
      if (e.raio > 0) {
        const luz = g.createRadialGradient(e.x, e.y, Math.max(0, e.raio - LARG * 2), e.x, e.y, e.raio);
        luz.addColorStop(0, vivo); luz.addColorStop(1, vivo + "00");
        g.globalAlpha = Math.min(1, e.raio / 40) * forca; g.fillStyle = luz; g.fillRect(0, 0, w, h); g.fillStyle = letra;
      }
      for (const c of cels) {
        const atras = e.raio - Math.hypot(c.x - e.x, c.y - e.y) - c.ruido; // > 0: a onda já passou por aqui
        if (atras < 0) { c.passou = false; continue; }
        if (!c.passou) { c.passou = true; c.s = sinal(); }
        else if ((c.troca -= dt * 1000) < 0) { c.s = sinal(); c.troca = 900 + Math.random() * 1600; }
        const crista = e.raio < fim || !e.dentro ? Math.exp(-(((atras - LARG * .5) / (LARG * .6)) ** 2)) : 0;
        g.globalAlpha = Math.min(1, atras / 6) * (c.base + crista * c.crista) * c.texto;
        g.fillText(c.s, c.x, c.y);
      }
      if ((e.dentro || e.raio > 0) && b.isConnected) requestAnimationFrame(passo);
      else { tela.remove(); if (b.__codigo === e) b.__codigo = null; }
    };
    requestAnimationFrame(passo);
    return e;
  }

  const botao = (ev) => ev.pointerType === "mouse" && ev.target instanceof Element ? ev.target.closest(ALVO) : null;
  document.addEventListener("pointerover", (ev) => {
    const b = botao(ev);
    if (!b || b.disabled || b.contains(ev.relatedTarget)) return;
    if (b.__codigo) { b.__codigo.dentro = true; return; }
    const e = b.__codigo = entra(b);
    e.x = ev.clientX - e.r.left; e.y = ev.clientY - e.r.top;
  });
  // filtros: ao escolher um, o botão passa a azul e a onda acompanha a cor nova
  document.addEventListener("click", (ev) => {
    const b = ev.target instanceof Element && ev.target.closest(".pilula");
    if (b && b.__codigo) b.__codigo.cores();
  });
  document.addEventListener("pointerout", (ev) => {
    const b = botao(ev);
    if (!b || b.contains(ev.relatedTarget)) return;
    if (b.__codigo) b.__codigo.dentro = false;
  });
})();
