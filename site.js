// Comum a todas as páginas: menu móvel e estado das chamadas.
(() => {
  const header = document.querySelector('.site-header');
  // Links da barra: a palavra rola para cima ao passar o rato (a cópia é a sombra do texto)
  header?.querySelectorAll('.nav a:not(.btn)').forEach((a) => {
    const fora = document.createElement('span');
    const dentro = document.createElement('span');
    fora.className = 'roll';
    dentro.textContent = a.textContent.trim();
    fora.append(dentro);
    a.replaceChildren(fora);
  });
  const botao = header?.querySelector('.nav-toggle');
  if (botao) {
    const fechar = () => {
      header.classList.remove('menu-aberto');
      botao.setAttribute('aria-expanded', 'false');
      botao.setAttribute('aria-label', 'Abrir menu');
    };
    botao.addEventListener('click', () => {
      const abrir = !header.classList.contains('menu-aberto');
      if (!abrir) return fechar();
      header.classList.add('menu-aberto');
      botao.setAttribute('aria-expanded', 'true');
      botao.setAttribute('aria-label', 'Fechar menu');
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('menu-aberto')) { fechar(); botao.focus(); }
    });
    header.querySelector('.nav').addEventListener('click', (e) => { if (e.target.closest('a')) fechar(); });
  }

  // Ligações que funcionam como botões: caixa aberta (a do percurso), letras que rolam e seta fina
  const SETA = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  document.querySelectorAll('a.link, a.seta').forEach((a) => {
    const comSeta = a.querySelector('svg') || a.textContent.trim().endsWith('→');
    if (!comSeta) return; // ligações dentro de uma frase ficam como texto
    const texto = a.textContent.replace('→', '').trim();
    const caixa = document.createElement('span');
    const fora = document.createElement('span');
    const dentro = document.createElement('span');
    caixa.className = 'caixa';
    fora.className = 'roll';
    dentro.textContent = texto;
    fora.append(dentro);
    caixa.append(fora);
    caixa.insertAdjacentHTML('beforeend', SETA);
    a.replaceChildren(caixa);
  });

  // O estado sai sempre das datas: lista, ficha, formulário e página inicial não divergem.
  const NOMES = { aberta: 'Aberta', anunciada: 'Anunciada', encerrada: 'Encerrada' };
  const estadoDe = (el) => {
    const agora = Date.now();
    if (agora < Date.parse(el.dataset.abre)) return 'anunciada';
    return agora <= Date.parse(el.dataset.fecha) ? 'aberta' : 'encerrada';
  };
  const actualizar = () => {
    document.querySelectorAll('[data-chamada]').forEach((el) => {
      const estado = estadoDe(el);
      el.dataset.estadoActual = estado;
      el.querySelectorAll('[data-estado-texto]').forEach((alvo) => {
        alvo.dataset.estado = estado;
        alvo.textContent = NOMES[estado];
      });
      el.querySelectorAll('[data-quando]').forEach((alvo) => {
        alvo.hidden = !alvo.dataset.quando.split(' ').includes(estado);
      });
    });
    document.querySelectorAll('[data-ordenar]').forEach((lista) => {
      const ordem = { aberta: 0, anunciada: 1, encerrada: 2 };
      [...lista.children]
        .sort((a, b) => ordem[a.dataset.estadoActual] - ordem[b.dataset.estadoActual])
        .forEach((el) => lista.appendChild(el));
      const semAbertas = document.querySelector('[data-sem-abertas]');
      if (semAbertas) semAbertas.hidden = !!lista.querySelector('[data-estado-actual="aberta"]');
    });
  };
  // Oportunidades: filtro por estado
  const filtros = [...document.querySelectorAll('[data-filtro]')];
  filtros.forEach((b) => b.addEventListener('click', () => {
    let visiveis = 0;
    document.querySelectorAll('[data-ordenar] > [data-chamada]').forEach((el) => {
      el.hidden = !!b.dataset.filtro && el.dataset.estadoActual !== b.dataset.filtro;
      if (!el.hidden) visiveis += 1;
    });
    filtros.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    document.querySelector('[data-filtro-vazio]').hidden = visiveis > 0;
  }));
  window.chamadas = { estadoDe, actualizar };
  actualizar();
})();


// Quem chegou aqui a partir de um card da Home e continua a fazer scroll para cima, já no topo,
// volta aos cards (a foto do cabeçalho encolhe até ao card, do outro lado)
(() => {
  let g = null;
  try { g = JSON.parse(sessionStorage.getItem("tis-volta") || "null"); } catch (e) { return; }
  const topo = document.querySelector(".pg-topo--foto");
  if (!g || !topo || new URL(g.href, location.origin).pathname !== location.pathname) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let pronto = false, esp = null, acc = 0, feito = false, y0 = null;
  // só vale depois de se estar no topo um instante: o balanço do scroll que chega ao topo não conta
  const arma = () => { clearTimeout(esp); pronto = false; acc = 0; if (window.scrollY <= 0) esp = setTimeout(() => { pronto = true; }, 450); };
  const vai = () => {
    if (feito) return;
    feito = true;
    const cs = getComputedStyle(topo), r0 = topo.getBoundingClientRect();
    const mesmoEcra = g.rect && Math.abs(g.vw - innerWidth) < 2 && Math.abs(g.vh - innerHeight) < 2;
    try { sessionStorage.setItem("tis-volta-go", "1"); } catch (e) { /* sem armazenamento */ }
    const sair = () => {
      const daHome = document.referrer && new URL(document.referrer).pathname === g.home && history.length > 1;
      // se veio da Home, volta atrás (o navegador devolve a Home como estava); senão abre-a
      if (daHome) { history.back(); setTimeout(() => { location.href = g.home; }, 1500); } else location.href = g.home;
    };
    if (!g.rect || !mesmoEcra) { document.documentElement.classList.add("a-voltar"); setTimeout(sair, 200); return; }
    // a foto do cabeçalho encolhe até ao sítio do card, nesta página, e só depois se muda de página
    const dur = 1100, ease = "cubic-bezier(.65,0,.35,1)", f = { duration: dur, easing: ease, fill: "both" };
    const url = (cs.backgroundImage.match(/url\([^)]*\)/) || [cs.backgroundImage])[0];
    const posDest = cs.backgroundPosition.split(",").pop().trim();
    const [l, t, w, h] = g.rect;
    const caixa = document.createElement("div");
    caixa.style.cssText = "position:fixed;inset:0;z-index:40;pointer-events:none";
    const papel = document.createElement("div");
    papel.style.cssText = "position:absolute;inset:0;background:var(--paper)";
    const foto = document.createElement("div");
    foto.style.cssText = `position:absolute;overflow:hidden;background:${g.bg} ${posDest}/cover no-repeat;`;
    const sDest = document.createElement("div");
    sDest.style.cssText = "position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,12,29,.82) 0%,rgba(4,12,29,.45) 50%,rgba(4,12,29,.08) 100%)";
    if (url === cs.backgroundImage) sDest.style.background = "none";
    const sCard = document.createElement("div");
    sCard.style.cssText = "position:absolute;inset:0;background:linear-gradient(180deg,rgba(30,44,64,0) 37.6%,rgba(29,45,69,.634) 61.4%,#081c46 94.75%)";
    if (!g.sombra) sCard.style.background = "none";
    foto.append(sDest, sCard);
    caixa.append(papel, foto);
    document.body.appendChild(caixa);
    document.documentElement.classList.add("a-voltar");
    papel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur * 0.6, easing: "ease-in-out", fill: "both" });
    foto.animate([
      { left: r0.left + "px", top: r0.top + "px", width: r0.width + "px", height: r0.height + "px", borderRadius: "0px", backgroundPosition: posDest },
      { left: l + "px", top: t + "px", width: w + "px", height: h + "px", borderRadius: "20px", backgroundPosition: g.pos },
    ], f).onfinish = sair;
    sDest.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.6, easing: "ease-in-out", fill: "both" });
    sCard.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur * 0.6, delay: dur * 0.4, easing: "ease-in-out", fill: "both" });
  };
  window.addEventListener("scroll", arma, { passive: true });
  arma();
  window.addEventListener("wheel", (e) => {
    if (e.deltaY > 0) { acc = 0; return; }
    if (pronto && window.scrollY <= 0) { acc -= e.deltaY; if (acc > 40) vai(); }
  }, { passive: true });
  window.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; }, { passive: true });
  window.addEventListener("touchmove", (e) => { if (pronto && window.scrollY <= 0 && y0 !== null && e.touches[0].clientY - y0 > 70) vai(); }, { passive: true });
  window.addEventListener("keydown", (e) => { if (pronto && window.scrollY <= 0 && (e.key === "ArrowUp" || e.key === "PageUp")) vai(); });
})();

/* «Onde está a sua solução hoje?»: o rato (ou o teclado) marca a frase, troca a fotografia e mostra o botão.
   O scroll não mexe nas frases: segue para a secção seguinte. */
(() => {
  const itens = [...document.querySelectorAll('.on__item')];
  const fotos = [...document.querySelectorAll('.on__fotos img')];
  const marca = (i) => {
    itens.forEach((el, k) => el.classList.toggle('activa', k === i));
    fotos.forEach((el, k) => el.classList.toggle('activa', k === i));
  };
  const aponta = (el) => itens.forEach((outro) => outro.classList.toggle('apontado', outro === el));
  itens.forEach((el, i) => {
    el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { marca(i); aponta(el); } });
    el.addEventListener('pointerleave', () => el.classList.remove('apontado'));
    el.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) marca(i); });
  });
})();

/* Fases em pilha: enquanto o cartão seguinte sobe (a altura de um cartão no ecrã), o que vai ficando tapado encolhe e desfoca. */
(() => {
  const fases = [...document.querySelectorAll('.fg-pilha .fase')];
  if (!fases.length) return;
  const pilha = matchMedia('(min-width: 1001px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
  const cab = document.querySelector('.fg-cab');
  let pedido = 0;
  const desenha = () => {
    pedido = 0;
    const topo = parseFloat(getComputedStyle(fases[0]).top) || 0;
    // o título apaga-se nos últimos 160px antes de o primeiro cartão chegar ao centro
    cab.style.opacity = pilha.matches ? Math.min(1, Math.max(0, (cab.getBoundingClientRect().bottom - topo) / 160)) : '';
    const tops = fases.map((f) => f.getBoundingClientRect().top);
    fases.forEach((f, i) => {
      // 0 quando o seguinte ainda está um cartão abaixo, 1 quando o tapa por inteiro
      const p = pilha.matches && i < fases.length - 1 ? Math.min(1, Math.max(0, 1 - (tops[i + 1] - topo) / f.offsetHeight)) : 0;
      const cartao = f.firstElementChild;
      cartao.style.transform = p ? `scale(${1 - 0.1 * p})` : '';
      cartao.style.filter = p ? `blur(${(8 * p).toFixed(2)}px)` : '';
    });
  };
  const pede = () => { pedido ||= requestAnimationFrame(desenha); };
  addEventListener('scroll', pede, { passive: true });
  addEventListener('resize', pede);
  // com o teclado, um cartão já tapado volta a ficar à vista
  fases.forEach((f) => f.addEventListener('focusin', (e) => {
    if (pilha.matches && e.target.matches(':focus-visible')) f.previousElementSibling.scrollIntoView();
  }));
  desenha();
})();

/* Scroll suave (Lenis), nas páginas que o carregam: é o que dá macieza à pilha de cartões. */
(() => {
  if (!window.Lenis || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
  // ligações dentro da página (#descoberta …): deslizam e respeitam a margem do cabeçalho
  document.addEventListener('click', (e) => {
    const alvo = e.target.closest('a[href^="#"]')?.getAttribute('href');
    const destino = alvo && alvo.length > 1 && document.getElementById(alvo.slice(1));
    if (!destino || e.defaultPrevented) return;
    e.preventDefault();
    history.pushState(null, '', alvo);
    lenis.scrollTo(destino, { offset: -(parseFloat(getComputedStyle(destino).scrollMarginTop) || 0) });
  });
  const passo = (t) => { lenis.raf(t); requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
})();
