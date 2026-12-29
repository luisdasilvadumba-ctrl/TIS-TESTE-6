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
  // A barra é branca no topo da página e fica translúcida quando o conteúdo passa por baixo dela
  if (header) {
    const ver = () => header.classList.toggle('a-deslizar', scrollY > 24);
    addEventListener('scroll', ver, { passive: true });
    ver();
    // A barra sai ao descer, para não tapar os títulos, e volta logo que se puxa para cima.
    // Na página inicial só depois dos cards que rodam; nas outras, depois do topo da página.
    const depois = document.querySelector('.spin') && document.querySelector('.paths');
    // No telemóvel e no tablet some logo, em todas as páginas: sem barra, o logótipo e o menu cairiam em cima dos cartões.
    const semBarra = matchMedia('(max-width: 1000px)');
    const noInicio = (y) => (semBarra.matches ? y < 60 : depois ? depois.getBoundingClientRect().top > innerHeight * .25 : y < 120);
    {
      let ultimo = scrollY, soma = 0;
      addEventListener('scroll', () => {
        const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight)); // o ressalto do Mac não conta
        const d = y - ultimo;
        ultimo = y;
        header.classList.toggle('a-meio', !noInicio(y));
        if (noInicio(y)) { soma = 0; header.classList.remove('escondida'); return; }
        if (!d) return;
        soma = Math.sign(d) === Math.sign(soma) ? soma + d : d; // tremores de poucos píxeis não a mexem
        if (soma > 8) header.classList.add('escondida');
        else if (soma < -8) header.classList.remove('escondida');
      }, { passive: true });
    }
  }
  const botao = header?.querySelector('.nav-toggle');
  // Telemóvel: sem barra branca, o logótipo e o menu ficam brancos sobre fundos escuros e escuros sobre os claros
  if (header && botao) {
    const pequeno = matchMedia('(max-width: 1000px)');
    const luz = (cores) => cores.reduce((t, c) => t + (.2126 * c[0] + .7152 * c[1] + .0722 * c[2]) / 255, 0) / cores.length;
    const ler = (texto) => [...texto.matchAll(/rgba?\(([^)]+)\)/g)].map((m) => m[1].split(/[\s,/]+/).filter(Boolean).map(Number)).filter((c) => (c[3] ?? 1) > .5);
    const escuro = (el) => {
      const r = el.getBoundingClientRect();
      for (const e of document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)) {
        if (header.contains(e)) continue;
        if (e.matches('img, video, .hero__impact, .hero__media')) return true; // as fotografias do site são escuras em cima
        const cs = getComputedStyle(e);
        if (cs.backgroundImage.includes('url(')) return true;
        const cores = cs.backgroundImage === 'none' ? ler(cs.backgroundColor) : ler(cs.backgroundImage);
        if (cores.length) return luz(cores) < .5;
      }
      return false;
    };
    let espera = 0;
    const pintar = () => {
      espera = 0;
      if (!pequeno.matches || header.classList.contains('escondida')) return;
      [header.querySelector('.brand'), botao].forEach((el) => el.classList.toggle('sobre-escuro', escuro(el)));
    };
    const pedir = () => { espera ||= setTimeout(pintar, 90); };
    ['scroll', 'resize'].forEach((ev) => addEventListener(ev, pedir, { passive: true }));
    addEventListener('load', () => { pintar(); setTimeout(pintar, 1200); setTimeout(pintar, 3000); });
    // na página inicial, a fotografia da Hero abre com uma animação: volta a ver quando ela mexe na barra ou mostra os textos
    const vigia = new MutationObserver(pedir);
    [header, document.querySelector('.hero__impact')].forEach((el) => el && vigia.observe(el, { attributes: true, attributeFilter: ['class', 'style'] }));
    pintar();
  }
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
  const VIAS = { aberta: 'Candidaturas abertas', anunciada: 'Candidaturas por abrir', encerrada: 'Candidaturas encerradas' };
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
    // Vias (página inicial): o estado junta todas as chamadas da via, «abre/fecha» separadas por espaço
    document.querySelectorAll('[data-via-chamadas]').forEach((alvo) => {
      const estados = alvo.dataset.viaChamadas.split(' ').map((p) => {
        const [abre, fecha] = p.split('/');
        return estadoDe({ dataset: { abre, fecha } });
      });
      const estado = ['aberta', 'anunciada', 'encerrada'].find((e) => estados.includes(e));
      alvo.dataset.estado = estado;
      alvo.textContent = VIAS[estado];
    });
    // Hero: um só bilhete, o da chamada aberta que fecha primeiro; sem abertas, o da próxima a abrir; sem nenhuma, o simples
    const bilhetes = document.querySelector('[data-bilhetes]');
    if (bilhetes) {
      const primeiro = (estado, data) => [...bilhetes.children].filter((b) => b.dataset.estadoActual === estado)
        .sort((a, b) => Date.parse(a.dataset[data]) - Date.parse(b.dataset[data]))[0];
      const aberta = primeiro('aberta', 'fecha');
      const escolhido = aberta || primeiro('anunciada', 'abre') || bilhetes.querySelector('[data-sem-chamada]');
      [...bilhetes.children].forEach((b) => { b.hidden = b !== escolhido; });
    }
    document.querySelectorAll('[data-ordenar]').forEach((lista) => {
      const ordem = { aberta: 0, anunciada: 1, encerrada: 2 };
      [...lista.children]
        .sort((a, b) => ordem[a.dataset.estadoActual] - ordem[b.dataset.estadoActual])
        .forEach((el) => lista.appendChild(el));
      // sem chamadas abertas: o aviso pode depender de haver alguma anunciada ("anunciada") ou nenhuma ("encerrada")
      const ha = (e) => !!lista.querySelector(`[data-estado-actual="${e}"]`);
      document.querySelectorAll('[data-sem-abertas]').forEach((aviso) => {
        const caso = aviso.dataset.semAbertas;
        aviso.hidden = ha('aberta') || (!!caso && caso !== (ha('anunciada') ? 'anunciada' : 'encerrada'));
      });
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
    else sDest.style.background = `${cs.backgroundImage} ${posDest}/cover no-repeat`; // a fotografia do cabeçalho desfaz-se na do card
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

/* Empresas e parceiros: o painel apontado (rato ou teclado) abre e os outros encolhem. Com o dedo, num ecrã largo,
   o primeiro toque abre e o segundo segue a ligação. */
(() => {
  const itens = [...document.querySelectorAll('.pn__item')];
  const lado = matchMedia('(min-width: 1001px)');
  const abre = (el) => itens.forEach((outro) => outro.classList.toggle('activa', outro === el));
  itens.forEach((el) => {
    let segura = false;
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') abre(el); });
    el.addEventListener('pointerdown', (e) => { segura = e.pointerType !== 'mouse' && lado.matches && !el.classList.contains('activa'); });
    el.addEventListener('focusin', () => abre(el));
    el.addEventListener('click', (e) => { if (segura) { e.preventDefault(); segura = false; abre(el); } });
  });
})();

/* «Onde está a sua solução hoje?» em colunas: a escolhida (rato, toque ou teclado) alarga e mostra o texto; a anterior fecha. O movimento é todo do CSS. */
(() => {
  const lista = document.querySelector('.cl');
  if (!lista) return;
  const itens = [...lista.children];
  // as fotografias carregam todas quando a secção se aproxima
  const perto = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    lista.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
    perto.disconnect();
  }, { rootMargin: '900px' });
  perto.observe(lista);
  const abre = (el) => {
    const antes = lista.querySelector('.activa');
    if (antes === el) return;
    antes?.classList.remove('activa');
    el.classList.add('activa');
    lista.dataset.activa = itens.indexOf(el) + 1;
  };
  // só conta o rato que se mexeu: parado, não abre nada quando a página desliza por baixo dele
  let onde = '';
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const agora = `${e.screenX},${e.screenY}`, mexeu = onde && onde !== agora;
    onde = agora;
    const el = mexeu && e.target.closest?.('.cl__item');
    if (el) abre(el);
  }, { passive: true });
  itens.forEach((el) => {
    el.addEventListener('focusin', () => abre(el));
    // toque: abre a coluna; com o rato, que já a abriu ao passar, o clique segue a ligação do botão
    el.addEventListener('click', (e) => {
      if (!el.classList.contains('activa')) abre(el);
      else if (e.pointerType === 'mouse' && !e.target.closest('a')) el.querySelector('a').click();
    });
  });
})();

/* «Onde está…» em linha: a parte azul da linha chega sempre a 52% da altura do ecrã; cada número acende quando ela lhe toca. */
(() => {
  const lista = document.querySelector('.ln');
  if (!lista) return;
  const itens = [...lista.children];
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  let agora = null, pedido = 0;
  const desenha = () => {
    pedido = 0;
    const caixa = lista.getBoundingClientRect();
    const traco = getComputedStyle(lista, '::before');
    const cima = parseFloat(traco.top), alto = caixa.height - cima - parseFloat(traco.bottom);
    // comprimento pintado, em píxeis, a contar do início da linha
    const fim = Math.min(alto, Math.max(0, innerHeight * 0.52 - caixa.top - cima));
    agora = agora === null || calma.matches ? fim : agora + (fim - agora) * 0.18;
    if (Math.abs(fim - agora) < 0.5) agora = fim;
    lista.style.setProperty('--p', (agora / alto).toFixed(5));
    itens.forEach((el) => el.classList.toggle('acesa', agora + cima >= el.offsetTop));
    if (agora !== fim) pede();
  };
  const pede = () => { pedido ||= requestAnimationFrame(desenha); };
  lista.classList.add('ln--viva');
  addEventListener('scroll', pede, { passive: true });
  addEventListener('resize', pede);
  desenha();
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

/* Cartões do início no telemóvel: as setas de cima puxam o cartão anterior ou o seguinte. Nas pontas, a seta sem destino apaga-se. */
(() => {
  const fila = document.querySelector('.spin__ring'), volta = document.querySelector('.spin__volta'), avanca = document.querySelector('.spin__avanca');
  if (!fila || !volta || !avanca) return;
  const cartoes = [...fila.querySelectorAll('.card')], ultimo = cartoes.length - 1;
  const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  let alvo = 0, espera;
  const pinta = () => { volta.setAttribute('aria-disabled', alvo === 0); avanca.setAttribute('aria-disabled', alvo === ultimo); };
  const vai = (d) => {
    alvo = Math.max(0, Math.min(ultimo, alvo + d)); // conta a partir do destino: dois toques seguidos avançam dois cartões
    fila.scrollTo({ left: cartoes[alvo].offsetLeft - cartoes[0].offsetLeft, behavior: suave });
    pinta();
  };
  volta.addEventListener('click', () => vai(-1));
  avanca.addEventListener('click', () => vai(1));
  // ao deslizar com o dedo, acerta as setas quando a fila pára
  fila.addEventListener('scroll', () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      const fim = fila.scrollWidth - fila.clientWidth;
      alvo = fim > 0 ? Math.round((fila.scrollLeft / fim) * ultimo) : 0;
      pinta();
    }, 120);
  }, { passive: true });
  pinta();
})();
