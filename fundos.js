// Fundos claros da página inicial: os caracteres dos botões, em versão muito discreta. Aparecem só onde o rato passa,
// um pouco mais perto dos cantos do que a meio, e apagam-se logo a seguir. Com o rato parado não fica nada no fundo.
// Fica sempre atrás do conteúdo e nunca por baixo dos textos. Só em computadores com rato e sem "reduzir movimento".
// Para o tornar mais ou menos visível muda-se FORCA; para o retirar basta tirar este ficheiro da página.
(() => {
  if (window.__nivel === "minimo" || !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
  const ALVO = ".paths, .paths__outro, .programs, .call", FORA = ".path, .reveal"; // cartões e floresta não têm fundo claro
  const SINAIS = "01<>{}[]()/=+-*;:.,$#_!|", CW = 15, CH = 17, RAIO = 130, FORCA = .15;
  const sinal = () => SINAIS[(Math.random() * SINAIS.length) | 0];
  const suave = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const cor = getComputedStyle(document.documentElement).getPropertyValue("--vivo").trim() || "#0f62ff";
  let cx = 0, cy = 0, mexeu = 0, actual = null;

  function entra(sec) {
    const w = sec.clientWidth, h = sec.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    const tela = document.createElement("canvas"), g = tela.getContext("2d");
    tela.className = "fundo__codigo"; tela.setAttribute("aria-hidden", "true");
    tela.width = w * dpr; tela.height = h * dpr; g.scale(dpr, dpr);
    g.font = "500 11px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = cor;
    sec.prepend(tela);
    const cels = [];
    for (let y = CH / 2; y < h; y += CH) for (let x = CW / 2; x < w; x += CW) {
      const canto = suave(.5, 1.25, Math.hypot(x / w * 2 - 1, y / h * 2 - 1));
      cels.push({ x, y, s: sinal(), base: (.2 + Math.random() * .8) * (.4 + canto * .6), luz: 0 });
    }
    const e = { dentro: true, anda: false };
    let antes = 0, medido = -1e4, caixas = [];
    const medeTextos = (r) => {
      caixas = [];
      for (const n of sec.querySelectorAll("h2, h3, p, dt, dd, a.link")) {
        if (n.closest(FORA) || (sec.matches(".paths") && n.closest(".paths__outro, .programs"))) continue;
        const faixa = document.createRange(); faixa.selectNodeContents(n);
        for (const c of faixa.getClientRects()) if (c.width) caixas.push([c.left - r.left - 14, c.right - r.left + 14, c.top - r.top - 10, c.bottom - r.top + 10]);
      }
    };
    const noTexto = (c) => caixas.some((b) => c.x > b[0] && c.x < b[1] && c.y > b[2] && c.y < b[3]);
    const passo = (agora) => {
      if (!sec.isConnected) return;
      if (agora - antes < 30) { requestAnimationFrame(passo); return; } // cerca de 30 imagens por segundo chegam
      const dt = Math.min(60, agora - antes) / 1000; antes = agora;
      const r = sec.getBoundingClientRect(), mx = cx - r.left, my = cy - r.top;
      if (agora - medido > 400) { medido = agora; medeTextos(r); }
      const passa = e.dentro && agora - mexeu < 160; // só acende com o rato a andar
      let acesas = 0;
      g.clearRect(0, 0, w, h);
      for (const c of cels) {
        const d = passa ? Math.hypot(c.x - mx, c.y - my) : RAIO, alvo = d < RAIO ? 1 - suave(0, RAIO, d) : 0;
        if (!alvo && !c.luz) continue;
        if (!c.luz) c.s = sinal();
        // acende em cerca de 0,3 s e apaga-se em cerca de 0,9 s
        c.luz = alvo > c.luz ? Math.min(alvo, c.luz + dt / .3) : Math.max(alvo, c.luz - dt / .9);
        if (!c.luz) continue;
        acesas++;
        const a = c.luz * c.base * FORCA;
        if (a < .008 || noTexto(c)) continue;
        g.globalAlpha = a; g.fillText(c.s, c.x, c.y);
      }
      if (acesas || passa) { requestAnimationFrame(passo); return; }
      e.anda = false; // nada aceso: pára de desenhar até o rato voltar a andar
      if (!e.dentro) { tela.remove(); if (sec.__fundo === e) sec.__fundo = null; }
    };
    e.acorda = () => { if (!e.anda) { e.anda = true; antes = performance.now(); requestAnimationFrame(passo); } };
    e.tira = () => { tela.remove(); if (sec.__fundo === e) sec.__fundo = null; };
    return e;
  }

  const seccao = (el) => {
    if (!(el instanceof Element)) return null;
    const s = el.closest(ALVO), f = el.closest(FORA);
    return f && s && s.contains(f) ? null : s;
  };
  const muda = (s) => {
    if (s !== actual && actual && actual.__fundo) { actual.__fundo.dentro = false; actual.__fundo.acorda(); }
    actual = s;
    if (!s) return;
    const e = s.__fundo || (s.__fundo = entra(s));
    e.dentro = true; e.acorda();
  };
  document.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse" || (ev.clientX === cx && ev.clientY === cy)) return; // o scroll com o rato parado não conta
    cx = ev.clientX; cy = ev.clientY; mexeu = performance.now(); muda(seccao(ev.target));
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => muda(null));
  addEventListener("resize", () => { actual = null; for (const s of document.querySelectorAll(ALVO)) if (s.__fundo) s.__fundo.tira(); });
})();
