/**
 * "Da ideia ao cliente": um objeto que atravessa as cinco fases.
 * Fica à frente do texto, muda de lado em cada fase e transforma-se com o scroll.
 *
 * No ecrã largo o scroll vem da linha de tempo de main.js (window.percurso.tour);
 * no telemóvel a própria secção fica presa e calcula o avanço.
 */
const host = document.getElementById('incubadora');

const FASES = [
  { forma: 'Ideia em bruto', fundo: '#ffffff', fim: '#ffffff', tinta: '#0b1f45', ponto: '#1a63d4', destaque: '#52b6ff' },
  { nome: 'Descoberta', destino: 'incubadora/#descoberta', botao: 'Como definir o problema', etiqueta: 'Critérios de entrada', atalho: 'programas/', entra: 'Ideia em bruto', forma: 'Problema definido', fundo: '#e2eeff', fim: '#e2eeff', tinta: '#0b1f45', ponto: '#1a63d4', destaque: '#00a7c4',
    gancho: 'Antes do código, o problema.',
    texto: 'Que problema vai resolver, e quem o sente? Aqui uma ideia solta ganha contornos e fica claro o que vale a pena testar primeiro.' },
  { nome: 'Incubação', destino: 'incubadora/#incubacao', botao: 'Como se constrói o protótipo', etiqueta: 'Entrada gratuita', atalho: 'oportunidades/incubacao-turma-2027/', entra: 'Problema definido', forma: 'Protótipo', fundo: '#0b2a63', fim: '#123c7c', brilho: 0.38, tinta: '#ffffff', ponto: '#ffffff', destaque: '#8ff0ff',
    gancho: 'Construa com a TIS ao seu lado.',
    texto: 'Mentoria e engenharia ajudam a validar o problema e o produto, até ter um protótipo nas mãos. A entrada prevista é gratuita e sem cedência de capital.' },
  { nome: 'Validação com cliente', destino: 'incubadora/#validacao', botao: 'Como funciona a prova', etiqueta: 'Prova de conceito', atalho: 'parcerias/propor/?tipo=desafio', entra: 'Protótipo', forma: 'Solução validada', fundo: '#2360b6', fim: '#3281f0', tinta: '#ffffff', ponto: '#1a63d4', destaque: '#10b981',
    gancho: 'Hora da verdade: um cliente real.',
    texto: 'A sua solução enfrenta um problema concreto numa prova de conceito: um teste acordado com um cliente, para saber se responde ao que ele precisa.' },
  { nome: 'Aceleração', destino: 'incubadora/#aceleracao', botao: 'Preparar a operação', etiqueta: 'Fast Track', atalho: 'programas/fast-track/', entra: 'Solução validada', forma: 'Produto pronto a operar', fundo: '#0b2a63', fim: '#123c7c', brilho: 0.38, tinta: '#ffffff', ponto: '#ffffff', destaque: '#ffb454',
    gancho: 'Já funciona? Agora é a sério.',
    texto: 'Com o que a prova ensinou, afina o produto e prepara a entrada em operação. Tem um produto demonstrável e um desafio de cliente? O Fast Track é a sua porta.' },
  { nome: 'Escala', destino: 'incubadora/#escala', botao: 'Como crescer e medir', etiqueta: 'Resultados medidos', atalho: 'impacto/', entra: 'Produto pronto a operar', forma: 'Negócio a crescer', fundo: '#2f88fc', fim: '#1259d9', tinta: '#ffffff', ponto: '#1a63d4', destaque: '#0fae98',
    gancho: 'De um cliente para muitos.',
    texto: 'Com um primeiro cliente, leva a solução a mais organizações. E cada avanço conta-se em resultados medidos, com data e fonte.' },
];
const ULTIMA = FASES.length - 1;
const LADO = [1, -1, 1, -1, 1, -1]; // lado do objeto: 1 direita, -1 esquerda
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const minimo = window.__nivel === 'minimo'; // sem aceleração gráfica: só os textos, sem 3D
const reduzido = minimo || matchMedia('(prefers-reduced-motion: reduce)').matches;

// Como mostrar as formas neste computador:
//  'vivo'    3D com as partículas a fervilhar
//  'pontos'  3D leve, de pontos parados, num computador fraco: gráficos integrados Intel ou AMD, ou
//            pouca memória ou poucos núcleos
//  'imagens' imagens das formas, quando não há placa gráfica
// Para experimentar: ?3d=vivo, ?3d=pontos ou ?3d=imagens.
let modoVisto;
const modo3D = () => {
  if (modoVisto) return modoVisto;
  const forcado = new URLSearchParams(location.search).get('3d');
  if (['vivo', 'pontos', 'imagens'].includes(forcado)) return (modoVisto = forcado);
  const gl = document.createElement('canvas').getContext('webgl');
  if (!gl) return (modoVisto = 'imagens');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software|basic render/i.test(placa)) return (modoVisto = 'imagens');
  // todos os gráficos Intel (HD, UHD, Iris, «Intel Graphics», Arc integrado) e os AMD integrados;
  // só as placas dedicadas médias e altas e os Mac com chip Apple ficam com o 'vivo'
  const integrada = /intel(?!.*\barc(\(tm\))? a\d{3})|radeon(\(tm\))?( r\d| vega \d+| \d{3}m)? graphics/i;
  // um pouco acima: placas dedicadas de entrada (GeForce MX, GT e séries M, GTX 9xx, 1050 e 1650,
  // Radeon 500 e Intel Arc A3) também ficam no 3D leve
  const entrada = /geforce (mx ?\d|gt ?\d|\d{3}mx?\b|gtx ?\d{3}m?\b|gtx ?(1050|1650))|radeon( \(tm\))?( rx)? 5\d{2}\b|arc(\(tm\))? a3\d{2}/i;
  // nível i7 de 10.ª a 13.ª geração (UHD ou Iris Xe com 8 ou mais processadores) e AMD equivalente
  // (Radeon integrada com 12 ou mais) aguentam o 'vivo'. Os Core Ultra («Intel Graphics») ficam no leve
  const n = navigator.hardwareConcurrency || 8;
  const forte = (/intel.*\b(uhd graphics|iris(\(r\))? xe)/i.test(placa) && n >= 8) || (/radeon(?!.*\br\d).*graphics/i.test(placa) && n >= 12);
  // Mac com Intel de 2018 para cima (Core i7 ou i9: 8 ou mais processadores) também aguenta o 'vivo';
  // o navegador não diz o processador, por isso reconhecem-se os gráficos desses modelos
  const macForte = /mac/i.test(navigator.userAgent || '') && n >= 8 && /iris(\(tm\))? plus|uhd graphics 630|radeon pro (5\d\dx|vega|5[3-7]00)/i.test(placa);
  const fraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || (!macForte && ((integrada.test(placa) && !forte) || entrada.test(placa)));
  return (modoVisto = fraco ? 'pontos' : 'vivo');
};

if (host) {
  const reveal = host.closest('.reveal');
  const root = document.createElement('div');
  root.className = 'perc';
  root.innerHTML = `
    <div class="perc__fundo" aria-hidden="true"></div>
    <canvas class="perc__canvas" aria-hidden="true"></canvas>
    <p class="perc__forma" aria-hidden="true"></p>
    <div class="perc__textos">
      <article class="perc__bloco perc__bloco--abre">
        <p class="perc__olho"><img src="assets/percurso-figma/marca.svg" alt="">Da ideia ao cliente</p>
        <h3>Da primeira ideia ao primeiro cliente.</h3>
        <p class="perc__gancho perc__gancho--min">Antes de passar para o papel</p>
        <p>Cinco fases para trocar suposições por provas. Não precisa de começar do zero: entra no ponto em que a sua solução está.</p>
        <a class="perc__mais" href="incubadora/#onde"><span class="roll"><span>Encontrar o meu ponto de partida</span></span><img src="assets/percurso-figma/seta.svg" alt=""></a>
      </article>
      ${FASES.slice(1).map((f, i) => `
      <article class="perc__bloco">
        <p class="perc__olho"><img src="assets/percurso-figma/marca.svg" alt=""><span>0${i + 1} · <a class="perc__tag" href="${f.atalho}">${f.etiqueta}</a></span></p>
        <h3>${f.nome.replace(" com ", " com<br>")}</h3>
        <p class="perc__gancho">${f.gancho}</p>
        <p>${f.texto}</p>
        <p class="perc__troca"><span><small>Entra</small>${f.entra}</span><i></i><span><small>Sai</small>${f.forma}</span></p>
        <a class="perc__mais" href="${f.destino}"><span class="roll"><span>${f.botao}</span></span><img src="assets/percurso-figma/seta.svg" alt=""></a>
      </article>`).join('')}
    </div>
    <nav class="perc__trilho" aria-label="Fases do percurso"><i></i>
      ${FASES.slice(1).map((f, i) => `<button type="button" data-fase="${i + 1}"><b></b><small>0${i + 1}</small><span>${f.nome}</span></button>`).join('')}
    </nav>`;
  host.appendChild(root);

  // centra o grupo visível do trilho (do 1.º ponto ao fim do último nome) no meio do ecrã
  const trilhoEl = root.querySelector('.perc__trilho');
  const centraTrilho = () => {
    // medidas de layout (offset*) para não depender das transformações da secção
    const ult = trilhoEl.querySelector('button:last-of-type');
    const visivel = ult.offsetLeft + Math.max(...[...ult.children].map((c) => c.offsetLeft + c.offsetWidth));
    trilhoEl.style.setProperty('--desloc-trilho', `${((trilhoEl.offsetWidth - visivel) / 2).toFixed(1)}px`);
  };
  requestAnimationFrame(centraTrilho);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(centraTrilho);
  window.addEventListener('resize', centraTrilho);

  // o fundo é uma faixa contínua que sobe com o scroll: cada fase tem a sua cor, ligadas em degradê
  const PASSO = 1.35; // quantos ecrãs sobe o fundo por fase
  const fundo = root.querySelector('.perc__fundo');
  const altura = ULTIMA * PASSO + 1;
  const em = (v) => `${((v / altura) * 100).toFixed(2)}%`;
  fundo.style.height = `${altura * 100}%`;
  const faixa = `linear-gradient(180deg, ${FASES.map((f, i) => `${f.fundo} ${em(i * PASSO)}, ${f.fim} ${em(i * PASSO + 1)}`).join(', ')})`;
  // a luz azul no canto inferior direito, como nos cartões dos três percursos
  const brilhos = FASES.map((f, i) => (f.brilho
    ? `radial-gradient(75% ${em(0.75)} at 100% ${em(i * PASSO + 0.9)}, rgba(48,140,255,${f.brilho}), rgba(48,140,255,0) 70%), ` : '')).join('');
  fundo.style.background = brilhos + faixa;

  const blocos = [...root.querySelectorAll('.perc__bloco')];
  blocos.forEach((el, i) => { el.style.color = FASES[i].tinta; }); // cada texto vai preso à cor do seu fundo
  const botoes = [...root.querySelectorAll('[data-fase]')];
  const rotulo = root.querySelector('.perc__forma');

  // avanço alvo (0..1) e o que está no ecrã (persegue o alvo, para o movimento ser macio)
  let alvo = 0;
  let u = 0;
  // de avanço para "fase": em cada fase o objeto pára um pouco ao lado do texto e depois desliza
  const PAUSA = 0.45; // duração da paragem, comparada com a viagem (= 1)
  const TOTAL = (ULTIMA + 1) * PAUSA + ULTIMA;
  const paraFase = (t) => {
    const s = clamp(t) * TOTAL;
    const k = Math.min(ULTIMA, Math.floor(s / (1 + PAUSA)));
    if (k === ULTIMA) return ULTIMA;
    const x = clamp(s - k * (1 + PAUSA) - PAUSA);
    // arranca e chega com suavidade, sem solavanco na paragem
    return k + x + (x * x * (3 - 2 * x) - x) * 0.6;
  };
  const avancoDe = (fase) => (fase * (1 + PAUSA) + PAUSA / 2) / TOTAL;

  window.percurso = { tour: (t) => { alvo = paraFase(t); } };

  // Nesses computadores, cada forma é uma imagem tirada do próprio 3D. Segue o mesmo caminho
  // (lado a lado, com um mergulho a meio) e passa suavemente à seguinte; só se mexem posição e opacidade.
  function formasEmImagem() {
    const palco = document.createElement('div');
    palco.className = 'perc__imagens';
    palco.setAttribute('aria-hidden', 'true');
    const imagens = FASES.map((_, i) => {
      const img = new Image();
      img.src = `assets/percurso-fases/fase-${i}.webp?v=2`;
      img.alt = '';
      img.decoding = 'async';
      palco.appendChild(img);
      return img;
    });
    root.querySelector('canvas').replaceWith(palco);
    const meia = 12 * Math.tan(Math.PI / 12); // meia altura visível da cena 3D, em unidades dela
    const desvio = (i) => 1 - 0.65 * clamp((i - 2.5) / 2.5); // altura a que cada imagem foi tirada
    // o rato inclina o objecto um pouco, como no 3D
    const rato = { x: 0, sx: 0 };
    addEventListener('pointermove', (e) => { rato.x = e.clientX / innerWidth - 0.5; }, { passive: true });
    return (tempo, k, m, u) => {
      const W = palco.clientWidth, H = palco.clientHeight;
      if (!W || !H) return;
      const estreito = W <= 900;
      const escala = Math.min(estreito ? 0.62 : 1, (meia * W) / H / (estreito ? 2.7 : 5.2));
      const onda = Math.cos(Math.PI * u), mergulho = -Math.abs(Math.sin(Math.PI * u)) * (estreito ? 0.55 : 0.15);
      const x = onda * W * (estreito ? 0.06 : 0.23);
      const alvoY = estreito ? meia * 0.4 + mergulho * 0.5 : desvio(u) + mergulho;
      const mistura = m * m * (3 - 2 * m);
      // balanço: vira-se devagar para um lado e para o outro, como o 3D; só transformações, quase sem custo
      rato.sx += (rato.x - rato.sx) * 0.05;
      const vira = reduzido ? 0 : Math.sin(tempo * 0.7) * 11 + rato.sx * 14;
      const inclina = reduzido ? 0 : Math.sin(tempo * 0.45) * 1.4;
      imagens.forEach((img, i) => {
        const o = i === k ? 1 - mistura : i === k + 1 ? mistura : 0;
        img.style.visibility = o > 0.001 ? 'visible' : 'hidden';
        if (o <= 0.001) return;
        const y = -((alvoY - desvio(i) * escala) / (2 * meia)) * H;
        img.style.opacity = o.toFixed(3);
        img.style.height = `${(H * escala).toFixed(1)}px`;
        img.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) perspective(1600px) rotateY(${vira.toFixed(2)}deg) rotate(${inclina.toFixed(2)}deg) scale(${(0.94 + 0.06 * o).toFixed(3)})`;
      });
    };
  }

  let desenhar = null;
  let activa = -1;
  function pintar(tempo, dt) {
    const preso = reveal.classList.contains('is-pinned');
    if (!preso) { // telemóvel: o avanço vem da posição da própria secção
      const r = reveal.getBoundingClientRect();
      const folga = r.height - host.clientHeight;
      alvo = folga > 0 ? paraFase(clamp(-(r.top - 90) / folga)) : 0;
    }
    u += (alvo - u) * (reduzido ? 1 : 1 - Math.exp(-dt * 5));
    const k = Math.min(Math.floor(u), ULTIMA - 1);
    // a forma muda a meio da viagem; perto de cada fase está inteira e lê-se
    const f = u - k;
    const m = clamp((f - 0.3) / 0.4);
    const A = FASES[k];
    fundo.style.transform = `translate3d(0,${(-u * PASSO * host.clientHeight).toFixed(1)}px,0)`;
    // o trilho (em baixo) e o nome da forma (em cima) tomam a cor que está por trás deles
    const tintaEm = (y) => FASES[Math.min(ULTIMA, Math.max(0, Math.floor((u * PASSO + y + 0.18) / PASSO)))].tinta;
    root.style.setProperty('--tinta-baixo', tintaEm(0.95));
    root.style.setProperty('--tinta-cima', tintaEm(0.08));
    root.style.setProperty('--linha-trilho', tintaEm(0.95) === '#ffffff' ? '#ffffff' : '#308cff'); // a barra: azul principal em fundo claro, branca em fundo azul
    // preenchimento da barra: avança com o scroll de um ponto para o seguinte
    root.style.setProperty('--prog', clamp((u - 1) / (ULTIMA - 1)).toFixed(4));
    root.style.setProperty('--fundo-trilho', FASES[Math.min(ULTIMA, Math.max(0, Math.floor((u * PASSO + 0.95 + 0.18) / PASSO)))].fundo);
    botoes.forEach((b) => b.classList.toggle('is-chegou', u >= Number(b.dataset.fase) - 0.03));
    blocos.forEach((el, i) => {
      // o texto sobe com o scroll, como o resto de uma página
      const d = i - u;
      const estreito = host.clientWidth <= 900;
      const v = 1 - clamp((Math.abs(d) - (estreito ? 0.12 : 0.3)) / (estreito ? 0.3 : 0.55));
      el.style.opacity = v.toFixed(3);
      el.style.visibility = v > 0.001 ? 'visible' : 'hidden';
      el.style.setProperty('--sobe', `${(d * host.clientHeight * (estreito ? 0.4 : 1)).toFixed(1)}px`);
    });

    const agora = f > 0.5 ? k + 1 : k;
    if (agora !== activa) {
      activa = agora;
      rotulo.textContent = FASES[agora].forma;
      root.dataset.lado = LADO[agora] > 0 ? 'direita' : 'esquerda';
      botoes.forEach((b) => {
        const n = Number(b.dataset.fase);
        b.classList.toggle('is-on', n === agora);
        b.classList.toggle('is-feito', n < agora);
        if (n === agora) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
    }
    desenhar?.(tempo, k, m, u);
  }

  botoes.forEach((b) => b.addEventListener('click', () => {
    const t = avancoDe(Number(b.dataset.fase));
    let y;
    if (reveal.classList.contains('is-pinned')) y = window.percurso.posicao?.(t);
    else {
      const r = reveal.getBoundingClientRect();
      y = r.top + scrollY - 90 + t * (r.height - host.clientHeight);
    }
    if (y == null) return;
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: reduzido ? 'auto' : 'smooth' });
  }));

  // só anima quando está perto do ecrã
  let ligado = false, antes = 0, quadro = 0;
  const pinned = !minimo && matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)').matches;
  let carregada = false;
  const carregar = async () => {
    if (carregada || minimo) return;
    carregada = true;
    const modo = modo3D();
    if (modo === 'imagens') { desenhar = formasEmImagem(); return; } // sem 3D: nem se descarrega
    if (modo === 'pontos') {
      try {
        const { criarPontos } = await import('./pontos3d.js?v=6');
        desenhar = criarPontos(root.querySelector('canvas'), FASES);
      } catch (erro) {
        console.error('[percurso] sem 3D leve:', erro);
        desenhar = formasEmImagem();
      }
      return;
    }
    try {
      const { criarObjeto } = await import('./objeto.js?v=54');
      desenhar = criarObjeto(root.querySelector('canvas'), FASES, LADO);
    } catch (erro) {
      console.error('[percurso] sem vista 3D:', erro);
    }
  };
  const ciclo = (agora) => {
    quadro = requestAnimationFrame(ciclo);
    // na esteira, a secção está no ecrã muito antes de o percurso aparecer: só se carrega, calcula
    // e desenha o 3D quando ele está prestes a ver-se (main.js avisa em window.percurso.perto)
    if (pinned && !window.percurso.perto) { antes = agora; return; }
    carregar();
    // o relógio do primeiro quadro pode vir antes de `antes`: o passo nunca é negativo
    const dt = clamp((agora - antes) / 1000 || 0.016, 0, 0.05);
    antes = agora;
    pintar(agora / 1000, dt);
  };
  new IntersectionObserver((entradas) => {
    const ver = entradas[entradas.length - 1].isIntersecting;
    // nos fracos, o 3D leve (ou as imagens) carrega logo que a secção se aproxima; nos outros, só se vai
    // buscar o código do 3D, que é criado mais tarde
    if (ver && !carregada) {
      if (!pinned) carregar();
      else if (modo3D() !== 'vivo') carregar().then(() => pintar(0, 1));
      else import('./objeto.js?v=54').catch(() => {});
    }
    if (ver && !ligado) { ligado = true; antes = performance.now(); quadro = requestAnimationFrame(ciclo); }
    if (!ver && ligado) { ligado = false; cancelAnimationFrame(quadro); }
  }, { rootMargin: '60% 0px' }).observe(pinned ? host.closest('.paths') : reveal);
  pintar(0, 1);
}
