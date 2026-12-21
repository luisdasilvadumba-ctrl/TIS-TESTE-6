// Fotografia da Hero à resolução original, com a luz do holograma a mexer por cima.
// A tela apresenta-se ao main.js como um vídeo (play, pause, paused, readyState, videoWidth).
window.heroViva = (c) => {
  if (c.play) return c;
  const W = 1920, H = 944;
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  // em computadores modestos a fotografia fica parada (não se redesenha a cada quadro)
  const quieto = () => reduzido.matches || (window.__nivel || "normal") !== "normal";
  const foto = new Image();
  let quadro = 0, pronta = false;
  const linhas = [
    [[1570, 238], [1665, 205], [1812, 171]],
    [[1572, 356], [1625, 352], [1900, 245]],
    [[1575, 402], [1690, 372], [1920, 300]],
    [[1645, 440], [1780, 405], [1920, 335]],
    [[1262, 380], [1158, 392], [1156, 632], [1258, 636]],
    [[1262, 182], [1570, 88], [1572, 360]],
    [[1636, 482], [1636, 688], [1502, 682]]
  ];
  const nos = [[1570, 238], [1645, 440], [1812, 171], [1262, 380], [1570, 390], [1785, 432], [1158, 485]];
  const barras = [[1447, 348], [1463, 338], [1479, 333], [1495, 323], [1511, 313], [1527, 299], [1543, 275]];
  const pó = Array.from({ length: 34 }, (_, i) => ({ x: 1170 + (i * 197) % 720, y: (i * 131) % 700, v: 8 + (i % 7) * 3, f: i }));

  function luz(x, y, r, a) {
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `rgba(190,235,255,${a})`);
    s.addColorStop(.35, `rgba(50,160,255,${a * .45})`);
    s.addColorStop(1, "rgba(30,120,255,0)");
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function ponto(l, p) {
    const d = l.slice(1).map((b, i) => Math.hypot(b[0] - l[i][0], b[1] - l[i][1]));
    let s = p * d.reduce((a, b) => a + b, 0), i = 0;
    while (s > d[i] && i < d.length - 1) s -= d[i++];
    const k = s / d[i];
    return [l[i][0] + (l[i + 1][0] - l[i][0]) * k, l[i][1] + (l[i + 1][1] - l[i][1]) * k];
  }
  // O painel do holograma é recortado da própria fotografia (com as bordas esbatidas) para poder
  // flutuar sozinho; as pessoas e a mesa ficam paradas.
  const P = { x: 1244, y: 52, w: 436, h: 672, f: 14 };
  const painel = document.createElement("canvas");
  painel.width = P.w; painel.height = P.h;
  function recortar() {
    const p = painel.getContext("2d");
    p.drawImage(foto, P.x, P.y, P.w, P.h, 0, 0, P.w, P.h);
    p.globalCompositeOperation = "destination-in";
    [[P.w, 0, P.w], [0, P.h, P.h]].forEach(([gx, gy, lado]) => {
      const m = p.createLinearGradient(0, 0, gx, gy), f = P.f / lado;
      m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(f, "#000");
      m.addColorStop(1 - f, "#000"); m.addColorStop(1, "rgba(0,0,0,0)");
      p.fillStyle = m; p.fillRect(0, 0, P.w, P.h);
    });
  }
  // balanço: sobe e desce, desliza um pouco e inclina-se, com ritmos diferentes para não parecer mecânico
  function balancar(t) {
    const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
    g.translate(cx + 5 * Math.sin(t * .8), cy + 9 * Math.sin(t * 1.25));
    g.rotate(.008 * Math.sin(t * .95 + 1));
    const e = 1 + .006 * Math.sin(t * .7 + 2);
    g.scale(e, e);
    g.translate(-cx, -cy);
  }

  function desenhar(t) {
    g.globalCompositeOperation = "source-over";
    g.drawImage(foto, 0, 0, W, H);
    if (quieto()) return;
    g.globalCompositeOperation = "lighter";
    // o painel flutua por cima da fotografia
    g.save();
    g.globalCompositeOperation = "source-over";
    balancar(t);
    g.drawImage(painel, P.x, P.y);
    g.restore();
    g.globalCompositeOperation = "lighter";
    const comPainel = (desenho) => { g.save(); balancar(t); desenho(); g.restore(); };
    const comOuSem = (preso, desenho) => (preso ? comPainel(desenho) : desenho());
    // impulsos de luz a correr pelas linhas, cada um com cauda
    linhas.forEach((l, i) => comOuSem(i >= 4, () => {
      const p = (t / (3.2 + i % 3) + i * .29) % 1;
      for (let k = 0; k < 12; k++) {
        const q = p - k * .012;
        if (q >= 0) { const [x, y] = ponto(l, q); luz(x, y, 14 - k * .7, .8 * (1 - k / 12) * Math.sin(Math.PI * p)); }
      }
    }));
    nos.forEach(([x, y], i) => luz(x, y, 20, .15 + .45 * Math.max(0, Math.sin(t * 1.7 + i * 1.9)) ** 3));
    comPainel(() => {
      // o foguetão e o gráfico
      luz(1395, 240, 150, .07 + .06 * Math.sin(t * 1.6));
      barras.forEach(([x, y], i) => {
        const a = .42 * Math.max(0, Math.sin(t * 2.2 - i * .55)) ** 4;
        g.fillStyle = `rgba(110,200,255,${a})`; g.fillRect(x, y, 11, 369 - y);
      });
      // varrimento do painel
      const y = 100 + ((t * 120) % 760);
      if (y < 650) {
        const s = g.createLinearGradient(0, y - 40, 0, y + 4);
        s.addColorStop(0, "rgba(60,170,255,0)"); s.addColorStop(1, "rgba(90,190,255,.13)");
        g.fillStyle = s; g.fillRect(1266, y - 40, 304, 44);
      }
    });
    pó.forEach((p) => {
      const py = ((p.y - t * p.v) % 700 + 700) % 700;
      luz(p.x, py + 40, 5, .25 + .25 * Math.sin(t * 2 + p.f));
    });
  }

  const ciclo = (ms) => { desenhar(ms / 1000); if (!quieto()) quadro = requestAnimationFrame(ciclo); };
  Object.assign(c, { videoWidth: W, videoHeight: H, readyState: 0, paused: true, poster: c.dataset.foto });
  c.play = () => {
    if (c.paused) { c.paused = false; if (pronta) quadro = requestAnimationFrame(ciclo); }
    return Promise.resolve();
  };
  c.pause = () => { c.paused = true; cancelAnimationFrame(quadro); };
  foto.onload = () => {
    recortar();
    pronta = true; c.readyState = 4;
    desenhar(0);
    if (!c.paused) quadro = requestAnimationFrame(ciclo);
  };
  foto.src = c.dataset.foto;
  return c;
};
