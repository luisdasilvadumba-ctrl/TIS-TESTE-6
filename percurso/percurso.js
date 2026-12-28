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
  { nome: 'Descoberta', destino: 'incubadora/#descoberta', botao: 'Encontrar o problema certo', etiqueta: 'Comparar os programas', atalho: 'programas/', entra: 'Ideia em bruto', forma: 'Problema definido', fundo: '#e2eeff', fim: '#e2eeff', tinta: '#0b1f45', ponto: '#1a63d4', destaque: '#00a7c4',
    gancho: 'A semente é um bom problema.',
    texto: 'Antes de escrever código, descubra quem sofre com o problema e porquê. A ideia ganha contornos e fica claro o que testar primeiro.' },
  { nome: 'Incubação', destino: 'incubadora/#incubacao', botao: 'Dar forma ao protótipo', etiqueta: 'Turma de 2027', atalho: 'oportunidades/incubacao-turma-2027/', entra: 'Problema definido', forma: 'Protótipo', fundo: '#0b2a63', fim: '#123c7c', brilho: 0.38, tinta: '#ffffff', ponto: '#ffffff', destaque: '#8ff0ff',
    gancho: 'Criar raízes, com a TIS ao lado.',
    texto: 'Com mentoria e engenharia, a ideia passa a algo que se pode experimentar. A entrada é gratuita, sem cedência de capital.' },
  { nome: 'Validação com cliente', destino: 'incubadora/#validacao', botao: 'Preparar o teste real', etiqueta: 'Fast Track', atalho: 'programas/fast-track/', entra: 'Protótipo', forma: 'Solução validada', fundo: '#2360b6', fim: '#3281f0', tinta: '#ffffff', ponto: '#1a63d4', destaque: '#10b981',
    gancho: 'O primeiro rebento: um cliente.',
    texto: 'Um teste acordado com um cliente mostra se a solução resolve. O Fast Track pressupõe produto demonstrável e desafio de cliente.' },
  { nome: 'Aceleração', destino: 'incubadora/#aceleracao', botao: 'Pôr o produto a operar', etiqueta: 'Falar com a equipa', atalho: 'contactos/', entra: 'Solução validada', forma: 'Produto pronto a operar', fundo: '#0b2a63', fim: '#123c7c', brilho: 0.38, tinta: '#ffffff', ponto: '#ffffff', destaque: '#ffb454',
    gancho: 'Ganhar tronco para aguentar o uso.',
    texto: 'O piloto mostrou o que funciona e o que falta. Agora a solução passa a produto fiável, pronto para o dia-a-dia.' },
  { nome: 'Escala', destino: 'incubadora/#escala', botao: 'Chegar a mais clientes', etiqueta: 'O que vamos medir', atalho: 'impacto/', entra: 'Produto pronto a operar', forma: 'Negócio a crescer', fundo: '#2f88fc', fim: '#1259d9', tinta: '#ffffff', ponto: '#1a63d4', destaque: '#0fae98',
    gancho: 'De uma árvore, uma floresta.',
    texto: 'O que resultou com um cliente chega a muitos. E cada passo conta-se em resultados medidos, com data e fonte.' },
];
const ULTIMA = FASES.length - 1;
const LADO = [1, -1, 1, -1, 1, -1]; // lado do objeto: 1 direita, -1 esquerda
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Computador: em cada fase o centro da forma fica à altura do centro do texto, a meio do ecrã.
// DESCE é o que cada forma desce a partir daí, como foi ajustado no Figma, fase a fase.
// CENTRO é a altura do centro de cada forma, medida no ecrã, nas unidades da cena 3D.
const CENTRO = [-0.547, -0.539, -0.39, -0.06, -0.145, 0.067];
const DESCE = [0, 0.125, 0.09, 0.08, 0, 0.042]; // 0.125 são 18 px num ecrã com 924 px de altura
const MEIA = 12 * Math.tan(Math.PI / 12); // meia altura visível da cena
const alturaDe = (u, escala, H) => {
  const k = Math.min(Math.floor(u), ULTIMA - 1), f = u - k, s = f * f * (3 - 2 * f);
  const centro = CENTRO[k] + (CENTRO[k + 1] - CENTRO[k]) * s;
  const desce = DESCE[k] + (DESCE[k + 1] - DESCE[k]) * s;
  // a meio da viagem a forma desce, e volta a subir com o texto que chega: encontram-se na mesma linha
  const mergulho = 0.8 * Math.sin(Math.PI * u) ** 2;
  return (36 / (H / 2)) * MEIA - centro * escala - desce - mergulho; // 36 px: o que a barra.css desce a tela
};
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
  const integrada = /intel(?!.*\barc(\(tm\))? a\d{3})|radeon(\(tm\))?( r\d| (rx )?vega \d+| \d{3}m)? graphics/i;
  // um pouco acima: placas dedicadas de entrada (GeForce MX, GT e séries M, GTX 9xx, 1050 e 1650,
  // Radeon 500 e Intel Arc A3) também ficam no 3D leve
  const entrada = /geforce (mx ?\d|gt ?\d|\d{3}mx?\b|gtx ?\d{3}m?\b|gtx ?(1050|1650))|radeon( \(tm\))?( rx)? 5\d{2}\b|arc(\(tm\))? a3\d{2}/i;
  const n = navigator.hardwareConcurrency || 8;
  // Mac com Intel de 2018 para cima (Core i7 ou i9: 8 ou mais processadores) também aguenta o 'vivo';
  // o navegador não diz o processador, por isso reconhecem-se os gráficos desses modelos
  const macForte = /mac/i.test(navigator.userAgent || '') && n >= 8 && /iris(\(tm\))? plus|uhd graphics 630|radeon pro (5\d\dx|vega|5[3-7]00)/i.test(placa);
  const fraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || (!macForte && (integrada.test(placa) || entrada.test(placa)));
  return (modoVisto = fraco ? 'pontos' : 'vivo');
};

if (host) {
  const reveal = host.closest('.reveal');
  const root = document.createElement('div');
  root.className = 'perc';
  root.innerHTML = `
    <div class="perc__fundo" aria-hidden="true"></div>
    <canvas class="perc__canvas" aria-hidden="true"></canvas>
    <div class="perc__textos">
      <article class="perc__bloco perc__bloco--abre">
        <p class="perc__olho"><img src="assets/percurso-figma/marca.svg" alt="">Da ideia ao cliente</p>
        <h3>Da primeira ideia ao <br>primeiro cliente.</h3>
        <p class="perc__gancho perc__gancho--min">Toda a árvore começa numa semente</p>
        <p>Veja a sua ideia crescer em cinco fases, de suposição a prova. Não precisa de começar do zero: entre onde a sua solução já está.</p>
        <a class="perc__mais" href="incubadora/#onde"><span class="roll"><span>Descobrir por onde começar</span></span><img src="assets/percurso-figma/seta.svg" alt=""></a>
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
  const ETIQUETA = ['--etiqueta', '--etiqueta', '--etiqueta-escuro', '--etiqueta-azul', '--etiqueta-escuro', '--etiqueta-azul']; // fundo claro, azul-escuro ou azul
  blocos.forEach((el, i) => { el.style.color = FASES[i].tinta; el.style.setProperty('--etiqueta-fase', `var(${ETIQUETA[i]})`); }); // cada texto vai preso à cor do seu fundo
  const botoes = [...root.querySelectorAll('[data-fase]')];
  const textos = root.querySelector('.perc__textos');

  // avanço alvo (0..1) e o que está no ecrã (persegue o alvo, para o movimento ser macio)
  let alvo = 0;
  let u = 0;
  // de avanço para "fase": em cada fase o objeto pára um pouco ao lado do texto e depois desliza
  const PAUSA = 0.8; // duração da paragem, comparada com a viagem (= 1)
  const TOTAL = (ULTIMA + 1) * PAUSA + ULTIMA;
  const paraFase = (t) => {
    const s = clamp(t) * TOTAL;
    const k = Math.min(ULTIMA, Math.floor(s / (1 + PAUSA)));
    if (k === ULTIMA) return ULTIMA;
    const x = clamp(s - k * (1 + PAUSA) - PAUSA);
    // arranca e chega com suavidade, sem solavanco na paragem
    return k + x + (x * x * (3 - 2 * x) - x) * 0.85;
  };
  const avancoDe = (fase) => (fase * (1 + PAUSA) + PAUSA / 2) / TOTAL;

  window.percurso = { tour: (t) => { alvo = paraFase(t); }, avancoDe };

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
      const lugar = estreito && alturaDe.estreito(u, W, H);
      const escala = lugar ? lugar.escala : Math.min(1, (meia * W) / H / 5.2);
      const onda = Math.cos(Math.PI * u);
      const x = estreito ? onda * W * 0.02 : (alturaDe.lado(u, escala, W, H) * H) / (2 * meia);
      const alvoY = lugar ? lugar.y : alturaDe(u, escala, H);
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

  // Telemóvel: a forma ocupa todo o espaço entre a barra, em cima, e o texto da fase, em baixo.
  // ALTO e LARGO são a altura e a largura de cada forma, nas unidades da cena 3D.
  const ALTO = [1.85, 3.6, 3.95, 4.7, 4.45, 4.9];
  const LARGO = [1.6, 2.4, 3.6, 4.1, 4, 4.9];
  const FOLGA = 26; // entre a forma e o texto
  let topos = null; // onde começa cada texto, em píxeis
  const esquece = () => { topos = null; };
  window.addEventListener('resize', esquece);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(esquece);
  const medeTopos = () => { if (!topos) topos = blocos.map((el) => textos.offsetTop + el.offsetTop); };
  // a linha que separa a forma do texto, em píxeis: acompanha a passagem de uma fase para a outra
  const linhaDe = (u) => {
    medeTopos();
    const k = Math.min(Math.floor(u), ULTIMA - 1), f = u - k, s = f * f * (3 - 2 * f);
    return topos[k] + (topos[k + 1] - topos[k]) * s - FOLGA;
  };
  alturaDe.estreito = (u, W, H) => {
    medeTopos();
    const px = (2 * MEIA) / H, DE = 84, desce = 36; // 36 px: o que a barra.css desce a tela
    const fase = (i) => {
      const livre = Math.max(80, topos[i] - FOLGA - DE);
      const escala = Math.min(1.05, (W * 0.94 * px) / LARGO[i], (livre * px) / ALTO[i]);
      return { escala, y: MEIA - (DE + livre / 2 - desce) * px - CENTRO[i] * escala };
    };
    const k = Math.min(Math.floor(u), ULTIMA - 1), f = u - k, s = f * f * (3 - 2 * f), a = fase(k), b = fase(k + 1);
    return { escala: a.escala + (b.escala - a.escala) * s, y: a.y + (b.y - a.y) * s };
  };

  // Computador: a forma e o texto ficam à mesma distância do meio do ecrã, um de cada lado.
  // Quando a forma é larga demais para isso, afasta-se só o preciso para não tocar no texto.
  const LARGURA = [1.6, 2.2, 4.3, 4.2, 4.4, 6.2]; // de cada forma, com as folhas todas, nas unidades da cena
  const AR = 56; // espaço mínimo entre os dois, em píxeis
  let meios = null; // de cada texto: a distância do meio do ecrã ao centro dele e ao lado de dentro
  const esqueceMeios = () => { meios = null; };
  window.addEventListener('resize', esqueceMeios);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(esqueceMeios);
  const medeMeios = (W) => {
    meios = blocos.map((el, i) => {
      const caixa = el.getBoundingClientRect(), z = caixa.width / el.offsetWidth || 1;
      let e = Infinity, d = -Infinity;
      for (const filho of el.children) {
        const r = document.createRange();
        r.selectNodeContents(filho);
        const c = r.getBoundingClientRect();
        if (c.width) { e = Math.min(e, c.left); d = Math.max(d, c.right); }
      }
      e = el.offsetLeft + (e - caixa.left) / z; d = el.offsetLeft + (d - caixa.left) / z;
      return LADO[i] > 0 ? { centro: W / 2 - (e + d) / 2, dentro: W / 2 - d } : { centro: (e + d) / 2 - W / 2, dentro: e - W / 2 };
    });
  };
  alturaDe.lado = (u, escala, W, H) => { // na horizontal, nas unidades da cena
    if (!meios) medeMeios(W);
    const px = H / (2 * MEIA);
    const fase = (i) => Math.min(W * 0.23, Math.max(meios[i].centro, (LARGURA[i] / 2) * escala * px + AR - meios[i].dentro));
    const k = Math.min(Math.floor(u), ULTIMA - 1), f = u - k, s = f * f * (3 - 2 * f), a = fase(k);
    return (Math.cos(Math.PI * u) * (a + (fase(k + 1) - a) * s)) / px;
  };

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
    // o trilho toma a cor que está por trás dele
    const tintaEm = (y) => FASES[Math.min(ULTIMA, Math.max(0, Math.floor((u * PASSO + y + 0.18) / PASSO)))].tinta;
    root.style.setProperty('--tinta-baixo', tintaEm(0.95));
    root.style.setProperty('--linha-trilho', tintaEm(0.95) === '#ffffff' ? '#ffffff' : '#308cff'); // a barra: azul principal em fundo claro, branca em fundo azul
    // preenchimento da barra: avança com o scroll de um ponto para o seguinte
    root.style.setProperty('--prog', clamp((u - 1) / (ULTIMA - 1)).toFixed(4));
    root.style.setProperty('--fundo-trilho', FASES[Math.min(ULTIMA, Math.max(0, Math.floor((u * PASSO + 0.95 + 0.18) / PASSO)))].fundo);
    botoes.forEach((b) => b.classList.toggle('is-chegou', u >= Number(b.dataset.fase) - 0.03));
    // telemóvel: o texto que sai desaparece nesta linha, sem passar por cima da forma
    if (host.clientWidth <= 900) textos.style.setProperty('--corte', `${(linhaDe(u) + 10 - textos.offsetTop).toFixed(1)}px`);
    blocos.forEach((el, i) => {
      // o texto sobe com o scroll, como o resto de uma página
      const d = i - u;
      const estreito = host.clientWidth <= 900;
      const v = 1 - clamp((Math.abs(d) - (estreito ? 0.12 : 0.1)) / (estreito ? 0.3 : 0.32)); // a meio da travessia não há texto por baixo da forma
      el.style.opacity = v.toFixed(3);
      el.style.visibility = v > 0.001 ? 'visible' : 'hidden';
      el.style.setProperty('--sobe', `${(d * host.clientHeight * (estreito ? 0.4 : 1)).toFixed(1)}px`);
    });

    const agora = f > 0.5 ? k + 1 : k;
    if (agora !== activa) {
      activa = agora;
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
        const { criarPontos } = await import('./pontos3d.js?v=10');
        desenhar = criarPontos(root.querySelector('canvas'), FASES, alturaDe);
      } catch (erro) {
        console.error('[percurso] sem 3D leve:', erro);
        desenhar = formasEmImagem();
      }
      return;
    }
    try {
      const { criarObjeto } = await import('./objeto.js?v=59');
      desenhar = criarObjeto(root.querySelector('canvas'), FASES, LADO, alturaDe);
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
      else import('./objeto.js?v=59').catch(() => {});
    }
    if (ver && !ligado) { ligado = true; antes = performance.now(); quadro = requestAnimationFrame(ciclo); }
    if (!ver && ligado) { ligado = false; cancelAnimationFrame(quadro); }
  }, { rootMargin: '60% 0px' }).observe(pinned ? host.closest('.paths') : reveal);
  pintar(0, 1);
}
