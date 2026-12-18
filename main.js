(() => {
  gsap.registerPlugin(ScrollTrigger);

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll suave (Lenis) ligado ao ScrollTrigger
  if (!reduce && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const mm = gsap.matchMedia();

  // Abertura do hero: surge uma linha fina no meio do título, que se torna um círculo
  // e depois uma cápsula com a foto, afastando "Construindo" e "Inovação" para os lados.
  // As medidas finais vêm do CSS (estado sem animação); aqui só se anima até lá.
  // Depois, sozinha: a foto abre-se com uma curva suave até preencher o hero e entram os textos.
  // Com o scroll, o hero fica fixo e segue para a 2.ª fase (os cards).
  mm.add("(max-width: 700px) and (prefers-reduced-motion: no-preference)", () => {
    const foto = document.querySelector(".hero__pill img");
    const v = document.createElement("canvas");
    v.className = "hero__viva";
    v.dataset.foto = foto.getAttribute("src");
    v.setAttribute("role", "img");
    v.setAttribute("aria-label", foto.alt);
    foto.hidden = true;
    foto.after(v);
    window.heroViva(v);
    const ver = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play() : v.pause()));
    ver.observe(v);
    return () => { ver.disconnect(); v.pause(); v.remove(); foto.hidden = false; };
  });

  mm.add({ desktop: "(min-width: 701px)", reduce: "(prefers-reduced-motion: reduce)" }, (ctx) => {
    if (ctx.conditions.reduce) return;
    const hero = document.querySelector(".hero");
    const pill = hero.querySelector(".hero__pill");
    const media = hero.querySelector(".hero__media");
    const img = window.heroViva(media.querySelector(".hero__viva")); // a foto animada da Hero (ver hero-viva.js)
    img.play().catch(() => {});
    const halves = hero.querySelectorAll(".hero__half");
    const W = pill.offsetWidth, H = pill.offsetHeight;
    const R0 = parseFloat(getComputedStyle(pill).borderTopLeftRadius) || 0; // cantos ligeiramente arredondados (não uma pílula)
    hero.classList.add("is-anim");

    // A foto ocupa o hero todo, recortada à forma da cápsula. p = quanto já abriu (0 → 1).
    let p = 0;
    const zoom = { v: 1.35 }; // ligeiro zoom-out da foto durante a abertura
    const render = () => {
      const h = hero.getBoundingClientRect(), r = pill.getBoundingClientRect();
      const k = 1 - p;
      // a foto encolhe para caber inteira na cápsula e cresce com ela até ao tamanho do hero
      const s0 = Math.max(W / h.width, H / h.height) * 1.02;
      // o centro da foto parte do centro da cápsula (que nem sempre é o do hero) e volta ao do hero:
      // assim a foto cobre sempre a cápsula inteira, sem faixas vazias nos lados
      const dx = r.left + r.width / 2 - (h.left + h.width / 2), dy = r.top + r.height / 2 - (h.top + h.height / 2);
      img.style.transformOrigin = "50% 50%";
      img.style.transform = `translate3d(${(dx * k).toFixed(2)}px,${(dy * k).toFixed(2)}px,0) scale(${(s0 + (1 - s0) * p) * zoom.v})`;
      const radius = Math.min(R0, Math.min(r.width, r.height) / 2) * k;
      media.style.clipPath = `inset(${(r.top - h.top) * k}px ${(h.right - r.right) * k}px ${(h.bottom - r.bottom) * k}px ${(r.left - h.left) * k}px round ${radius}px)`;
      // as duas palavras saem pelos lados enquanto a foto cresce (translate3d: fica na GPU)
      const push = p * h.width * 0.6;
      halves[0].style.transform = `translate3d(${-push}px,0,0)`;
      halves[1].style.transform = `translate3d(${push}px,0,0)`;
    };
    // Inércia na abertura (como na página de referência): o scroll define o alvo
    // e a foto aproxima-se dele suavemente a cada frame, em vez de saltar
    let pTarget = 0;
    const EASE_RATE = 5; // quanto maior, mais depressa alcança o scroll
    const glide = (time, dt) => {
      // já na 2.ª fase (a foto a rodar): a abertura tem de estar completa, sem atraso
      if (q2 > T.turn[0]) {
        if (p !== 1) { p = pTarget = 1; render(); render2(); } // salto rápido: completa a foto e volta a desenhar a rotação
        return;
      }
      if (pTarget === p) return;
      const d = pTarget - p;
      p = Math.abs(d) < 0.0005 ? pTarget : p + d * (1 - Math.exp(-(dt / 1000) * EASE_RATE));
      render();
    };
    const line = Math.max(2, Math.round(H * 0.035));
    // no ecrã largo a cápsula abre na horizontal; no telemóvel (palavras empilhadas) abre na vertical
    const wide = ctx.conditions.desktop;
    const along = wide ? "width" : "height";   // eixo em que a cápsula cresce
    const across = wide ? "height" : "width";  // eixo da "linha" inicial
    const full = wide ? W : H, cross = wide ? H : W;

    const tl = gsap.timeline({ delay: 0.25, defaults: { ease: "power3.inOut" }, onUpdate: render });
    gsap.set(pill, { [along]: 0, [across]: 0 });
    gsap.set(img, { opacity: 0 });
    gsap.set(".site-header", { autoAlpha: 0, y: -16 }); // a barra só se revela quando a foto da Hero abre

    // tempos medidos no vídeo de referência: linha 0,2s · círculo até 0,75s · pausa · cápsula até 1,57s
    tl.to(pill, { [along]: line, [across]: cross, duration: 0.2, ease: "power2.out" })        // a linha fina
      .to(pill, { [along]: cross, duration: 0.6, ease: "power2.inOut" }, 0.15)                  // abre num círculo
      .to(img, { opacity: 1, duration: 0.35, ease: "power2.out" }, 0.05)
      .to(pill, { [along]: full, duration: 0.6, ease: "power2.inOut" }, 0.97)                   // estica até à cápsula
      .to(zoom, { v: 1, duration: 1.45, ease: "power2.out" }, 0.12);
    render();

    // Abertura automática: depois da cápsula, uma pausa curta e a foto enche o hero com o mesmo ritmo
    // das primeiras fases (sem a inércia do scroll, que arrastava o fim); depois entram os textos
    const auto = { p: 0, copy: 0 };
    const autoTl = gsap.timeline({ delay: 2.07 })
      .to(auto, { p: 1, duration: 1.4, ease: "sine.inOut", onUpdate: () => { p = pTarget = auto.p; render(); } })
      .to(auto, { copy: 1, duration: 1.2, ease: "sine.out" }, "-=0.2")
      .to(".site-header", { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, 1.25); // a foto já quase cheia
    const header = document.querySelector(".site-header").offsetHeight;
    // ---- 2.ª fase (igual à página de referência): a foto roda 90° e encolhe até ser um card,
    // o card 1 entra a deslizar por dentro dela e depois os cards giram num prisma 3D ----
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const seg = (q, a, b) => clamp((q - a) / (b - a));
    const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const ss = (t) => t * t * (3 - 2 * t);
    const mix = (a, b, t) => a + (b - a) * t;
    // fracções da 2.ª fase (as mesmas da referência): rodar, afastar os cards, girar,
    // e depois o portal: abrir, texto final, partículas a dispersar
    // sem portal: depois do último card (q = 0.65) o prisma fica um instante parado e a Hero larga o scroll fixo
    const T = { turn: [0.03, 0.26], gap: [0.26, 0.3], spin: [0.29, 0.65], open: [9, 10], blur: [9, 10], text: [9, 10], burst: [9, 10], end: 0.68 };

    const spin = document.querySelector(".spin");
    const ring = spin.querySelector(".spin__ring");
    const cards = gsap.utils.toArray(".card", ring);
    const stage = hero.querySelector(".hero__stage");
    const ticker = hero.querySelector(".hero__marquee");
    const covered = [hero.querySelector(".hero__title")];
    hero.querySelector(".hero__view").appendChild(ring);
    spin.classList.add("is-moved");
    // texto do card 1: entra uma linha de cada vez enquanto ele roda para a frente
    const firstText = [...cards[0].querySelector(".card__body").children];
    const lastCard = cards[cards.length - 1];
    // Sombras do prisma: cada card ganha uma camada de luz (escurece ao virar de lado, com um
    // reflexo que corre pela face enquanto roda), e por baixo do prisma há uma sombra no "chão"
    // (sem camada de luz por frame nos cards: como na referência, e bem mais leve)
    const floor = document.createElement("div");
    floor.className = "hero__floor";
    floor.setAttribute("aria-hidden", "true");
    floor.innerHTML = "<i></i><i></i>";
    hero.querySelector(".hero__view").prepend(floor);
    // a foto da Hero também é uma face do prisma enquanto roda: assim fica na mesma cena 3D que os
    // cards e a profundidade é real (nenhum card de trás se desenha por cima dela)
    const photoFace = document.createElement("div");
    photoFace.className = "hero__photo-face";
    photoFace.setAttribute("aria-hidden", "true");
    // a face mostra o mesmo fotograma do vídeo (uma tela copiada a cada frame, sem um 2.º vídeo)
    const photoImg = document.createElement("canvas");
    photoImg.width = 1920; // passa a ter o tamanho real do vídeo (ver copiarFotograma)
    photoImg.height = 944;
    photoImg.style.transformOrigin = "50% 50%";
    const photoCtx = photoImg.getContext("2d");
    const copiarFotograma = () => {
      const semImagem = img.readyState < 2;
      photoImg.style.background = semImagem ? `url("${img.poster}") 50% 40% / cover` : "";
      if (semImagem) return;
      // a tela tem sempre as proporções do vídeo: se fossem outras, a imagem saía esticada
      if (photoImg.width !== img.videoWidth || photoImg.height !== img.videoHeight) { photoImg.width = img.videoWidth; photoImg.height = img.videoHeight; }
      photoCtx.drawImage(img, 0, 0, photoImg.width, photoImg.height);
    };
    photoFace.appendChild(photoImg);
    ring.appendChild(photoFace);
    // Como na referência: faces finas, sem sombreamento; pelas aberturas entre elas vê-se o
    // interior do prisma (o verso dos cards de trás)
    const view = hero.querySelector(".hero__view");
    const sineIO = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
    const quartOut = (t) => 1 - (1 - t) ** 4;
    // a mesma curva de cada passo do prisma (meio linear, meio suave)
    // a mesma curva de cada passo do prisma da referência (meio linear, meio suave)
    const spinEase = (x) => mix(x, ss(x), 0.75);

    // ---- 3.ª fase: portal. O símbolo TIS do último card fica por cima de tudo e, à volta dele,
    // abre-se uma forma que vai de estrela a círculo, com um contorno de partículas, até cobrir o
    // ecrã com a cor da secção seguinte (--mist); no fim o símbolo desfoca-se e, no mesmo sítio, entra o texto final ----
    const lastMark = lastCard.querySelector(".card__mark");
    const star = lastMark.cloneNode(true);
    star.setAttribute("class", "hero__star");
    hero.appendChild(star);
    const portal = hero.querySelector(".hero__portal");
    const finale = document.querySelector(".hero__finale");
    const fim = finale.closest(".hero-fim");
    // Para ver a Home sem a secção "A primeira chamada abriu" (anel de partículas + texto): SEM_FIM = true. Para a repor: false.
    const SEM_FIM = true;
    if (!SEM_FIM) fim.classList.add("is-on");
    fim.insertBefore(portal, finale); // a tela das partículas passa para a secção final
    fim.appendChild(star); // (o símbolo desenhado em SVG já não se usa: no centro está o de grãos 3D, logo-tis.js)
    star.style.display = "none";
    const logo = fim.querySelector(".fim-logo");
    let fimA = 0; // quanto a secção final já entrou no ecrã (0..1): as partículas reorganizam-se com ele
    let fimX = 0; // avanço (0..1) com que a secção final entra no ecrã
    const finaleTxt = finale.querySelector(".soon__txt");
    finale.querySelectorAll(".soon__line").forEach((line) => {
      if (line.dataset.done) return;
      line.dataset.done = "1";
      line.innerHTML = line.textContent.split(" ").map((w) =>
        `<span class="soon__wd">${[...w].map((c) => `<span class="soon__ltr">${c}</span>`).join("")}</span>`).join(" ");
    });
    const letters = [...finale.querySelectorAll(".soon__ltr")];
    // luz que atravessa o título final: cada letra leva o mesmo gradiente da linha, deslocado
    // pela sua posição, para a faixa passar de forma contínua por cima das letras
    const finLines = [...finale.querySelectorAll(".soon__line")].map((el) => ({ el, ltrs: [...el.querySelectorAll(".soon__ltr")], W: 0 }));
    let finKey = "";
    const finMeasure = () => {
      const key = finale.offsetWidth + "x" + window.innerWidth;
      if (key === finKey) return;
      finKey = key;
      finLines.forEach((ln) => {
        const last = ln.ltrs[ln.ltrs.length - 1];
        ln.W = last ? last.offsetLeft + last.offsetWidth : 0;
        ln.ltrs.forEach((l) => { l.dataset.x = l.offsetLeft; l.style.backgroundSize = (ln.W * 2.5) + "px 100%"; });
      });
    };
    const gl = portal.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    const program = (vs, fs, x = gl) => {
      const P = x.createProgram();
      for (const [kind, src] of [[x.VERTEX_SHADER, vs], [x.FRAGMENT_SHADER, fs]]) {
        const s = x.createShader(kind);
        x.shaderSource(s, src);
        x.compileShader(s);
        if (!x.getShaderParameter(s, x.COMPILE_STATUS)) console.error(x.getShaderInfoLog(s));
        x.attachShader(P, s);
      }
      x.bindAttribLocation(P, 0, "p");
      x.linkProgram(P);
      const u = {};
      for (const n of ["r", "c", "n", "R", "px", "g", "t", "b", "k", "hs", "rr", "A", "bd", "m", "k1", "k2", "tr"]) u[n] = x.getUniformLocation(P, n);
      return { P, u };
    };
    const NA = 560, NB = 80; // partículas: 560 à volta × 80 em profundidade
    let FILL, DUST, fillBuf, dustBuf;
    if (gl) {
      // interior do portal: a cor --mist (#e8eff9) com uma luz azul muito leve a entrar por cima
      // (a base fica lisa, para continuar sem corte na secção seguinte)
      FILL = program("attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}", `
precision highp float;uniform vec2 r,c;uniform float n,R,px,g;
void main(){vec2 u=abs(gl_FragCoord.xy-c)/px;float q=pow(pow(u.x+1e-4,n)+pow(u.y+1e-4,n),1./n);
 float a=1.-smoothstep(R-1.5,R+1.5,q);vec2 v=gl_FragCoord.xy/r;
 vec3 col=vec3(.910,.937,.976);
 vec2 d=(v-vec2(.12,1.08))*vec2(1.6,2.6);
 col=mix(col,vec3(.80,.89,1.),g*.55*exp(-dot(d,d)));
 gl_FragColor=vec4(col*a,a);}`);
      // contorno: partículas nos azuis da marca (#308CFF), mais claras na orla
      DUST = program(`
attribute vec2 p;uniform vec2 r,c;uniform float n,R,px,t,b,k,g;varying vec4 col;varying float vb;
float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
void main(){
 float a=p.x*6.2831853,w=p.y;vec2 d=vec2(cos(a),sin(a));
 float e=pow(pow(abs(d.x)+1e-3,n)+pow(abs(d.y)+1e-3,n),-1./n);
 float wob=sin(a*3.+t*.7+w*3.)*.035+sin(a*7.-t*.9+w*6.)*.022+sin(a*13.+t*.6-w*9.)*.012;
 float rad=R*e*(mix(.56,1.,pow(w,.6))+wob*k);
 float h1=h(p),h2=h(p+7.3);
 vec2 q=d*rad;
 q+=d*b*R*(h1*.75-.1)+vec2(sin(h2*40.+a*5.),cos(h1*40.+a*4.))*b*R*.22;
 gl_Position=vec4((c+q*px)*2./r-1.,0,1);
 vb=g;
 gl_PointSize=px*mix(1.1,2.1,h2*w)*(1.+b*.5)*(1.+g*2.4);
 float s=sin(a*2.+1.+t*.25)*.5+.5;
 vec3 cl=mix(vec3(.07,.35,.85),vec3(.19,.55,1.),smoothstep(.1,.75,w));
 cl=mix(cl,vec3(.42,.68,1.),smoothstep(.6,1.,w)*(.3+.7*s));
 float al=smoothstep(0.,.5,w)*(.3+.7*(sin(w*34.+a*9.+t)*.5+.5))*smoothstep(0.,.35,k)*pow(1.-b,1.3)*step(h1,1.-b*.5);
 col=vec4(cl*al,al);}`, "precision mediump float;varying vec4 col;varying float vb;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=col*(1.-smoothstep(.5-.5*clamp(vb,0.,1.)-.01,.5,d))*(1.-.45*clamp(vb,0.,1.));}");
      fillBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, fillBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const pts = new Float32Array(NA * NB * 2);
      let j = 0;
      for (let a = 0; a < NA; a++) for (let b = 0; b < NB; b++) { pts[j++] = (a + (b % 2) * 0.5) / NA; pts[j++] = b / (NB - 1); }
      dustBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    //@@@
    // ---- Pontos líquidos no fundo da Hero (só na 1.ª parte): a mesma grelha fina de pequenos
    // pontos quadrados do vídeo de referência, mas agora a forma vem de um "líquido": um ruído
    // que se deforma a si próprio e corre devagar, sozinho. O rato só o afasta à sua passagem. Onde o líquido
    // se junta, os pontos aparecem; a cor alterna devagar entre o azul da marca e um violeta-azul ----
    const rimCanvas = document.createElement("canvas");
    rimCanvas.className = "hero__rim";
    rimCanvas.setAttribute("aria-hidden", "true");
    hero.insertBefore(rimCanvas, media);
    const rgl = rimCanvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    let LIQ, liqBuf;
    if (rgl) {
      LIQ = program("attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}", `
precision highp float;
uniform vec2 r;uniform float px,t,A;uniform vec4 tr[13];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){
 vec2 f=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y);     // píxeis a partir do canto de cima
 float sp=7.*px;                                      // passo da grelha: 7 px
 vec2 cell=floor(f/sp),ctr=(cell+.5)*sp;
 vec2 uv=ctr/r;
 // rato: cada ponto do rasto (e o próprio cursor) afasta o líquido à sua volta, com um leve
 // remoinho; o líquido empurrado junta-se numa orla um pouco mais densa à volta do vazio
 vec2 disp=vec2(0.);float hole=0.,ring=0.;
 for(int i=0;i<13;i++){
  vec4 P=tr[i]; if(P.z<.002) continue;
  vec2 dv=ctr-P.xy; float dl=length(dv)+1e-3, R=P.w;
  float fo=P.z*exp(-dl*dl/(R*R));
  vec2 nd=dv/dl;
  disp+=(nd*.62+vec2(-nd.y,nd.x)*.2)*fo*R;
  hole+=fo;
  float rr=(dl-R*1.08)/(R*.42); ring+=P.z*exp(-rr*rr);
 }
 hole=clamp(hole,0.,1.); ring=clamp(ring,0.,1.);
 vec2 sc=ctr-disp;                                   // o líquido é lido "mais perto" do rato → afasta-se
 vec2 q=(sc/r)*vec2(r.x/r.y,1.)*1.7;
 float T=t*.6;                                        // tempo lento: escorre, não salta
 // líquido: o ruído é empurrado por outro ruído (deformação de domínio), em duas camadas
 vec2 w=vec2(fbm(q+vec2(0.,T*.06)),fbm(q+vec2(5.2,1.3)-vec2(T*.05,0.)));
 vec2 w2=vec2(fbm(q+3.*w+vec2(1.7,9.2)+T*.03),fbm(q+3.*w+vec2(8.3,2.8)-T*.025));
 float v=fbm(q+2.6*w2);
 float m=smoothstep(.53,.78,v);                        // só as "poças" mais densas mostram pontos
 m*=1.-.92*smoothstep(0.,1.,hole);                    // abre-se um vazio onde o rato passa
 m=min(1.,m*(1.+.85*ring));                           // e a orla à volta fica mais cheia
 // o centro, onde está o título, fica mais calmo
 float dc=length((uv-vec2(.5,.48))*vec2(1.,1.5));
 m*=mix(.1,1.,smoothstep(.2,.56,dc));
 // ponto quadrado; cresce um pouco onde o líquido é mais denso
 float sc_=min(1.,hole+ring*.5);
 vec2 jit=vec2(h(cell),h(cell+vec2(7.3,1.9)))-.5;
 vec2 dd=length(disp)>.01?normalize(disp):vec2(0.);
 vec2 d=abs(f-ctr-(dd*.14+jit*.16)*sp*sc_);
 float half_=sp*mix(.13,.21,m);
 float a=(1.-smoothstep(half_-.6*px,half_+.6*px,max(d.x,d.y)))*m*.26*A;                 // discreto: as partículas são apoio, não protagonistas
 // cor: azul-céu nas margens; no corpo alterna devagar entre #308CFF e violeta-azul #7C6CFF
 float k=smoothstep(.35,.65,fbm(q*.8+w*1.5+vec2(T*.04,-T*.03)));
 vec3 deep=mix(vec3(.19,.55,1.),vec3(.49,.42,1.),k);
 vec3 c=mix(vec3(.66,.81,1.),deep,smoothstep(.1,.7,m)*.75);
 gl_FragColor=vec4(c*a,a);}`, rgl);
      liqBuf = rgl.createBuffer();
      rgl.bindBuffer(rgl.ARRAY_BUFFER, liqBuf);
      rgl.bufferData(rgl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), rgl.STATIC_DRAW);
      rgl.enableVertexAttribArray(0);
      rgl.enable(rgl.BLEND);
      rgl.blendFunc(rgl.ONE, rgl.ONE_MINUS_SRC_ALPHA);
    }
    // Rato (só com rato/caneta, não ao toque): o cursor é seguido com suavidade e, à volta dele,
    // o líquido afasta-se. Ao andar, larga pontos de rasto a cada ~22 px: cada um entra depressa,
    // abre-se um pouco (como uma gota a espalhar) e apaga-se devagar, e o líquido volta a fechar
    const TRAIL = 12;
    const trail = Array.from({ length: TRAIL }, () => ({ x: 0, y: 0, s: 0, g: 0, R: 0 }));
    const cur = { x: 0, y: 0, tx: 0, ty: 0, on: false, seen: false, s: 0, v: 0, lx: 0, ly: 0 };
    let trailHead = 0;
    const trData = new Float32Array((TRAIL + 1) * 4);
    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      cur.tx = e.clientX; cur.ty = e.clientY; cur.on = true;
      if (!cur.seen) { cur.seen = true; cur.x = cur.lx = e.clientX; cur.y = cur.ly = e.clientY; }
    };
    const onOut = (e) => { if (!e.relatedTarget) cur.on = false; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onOut);
    const stepMouse = (dt) => {
      const px = cur.x, py = cur.y;
      const k = 1 - Math.exp(-dt * 9);
      cur.x += (cur.tx - cur.x) * k;
      cur.y += (cur.ty - cur.y) * k;
      const sp = Math.hypot(cur.x - px, cur.y - py) / Math.max(dt, 1e-3); // px/s
      cur.v += (Math.min(sp / 1400, 1) - cur.v) * (1 - Math.exp(-dt * 5));
      // o cursor parado continua a afastar o líquido, mas com menos força; a andar, mais
      const target = cur.on ? 0.55 + 0.4 * cur.v : 0;
      cur.s += (target - cur.s) * (1 - Math.exp(-dt * (cur.on ? 5 : 2.2)));
      if (cur.on && Math.hypot(cur.x - cur.lx, cur.y - cur.ly) > 22) {
        trail[trailHead] = { x: cur.x, y: cur.y, s: 0, g: 0.5 + 0.5 * cur.v, R: 0 };
        trailHead = (trailHead + 1) % TRAIL;
        cur.lx = cur.x; cur.ly = cur.y;
      }
      for (const p of trail) {
        if (p.g <= 0 && p.s <= 0) continue;
        p.s += (p.g - p.s) * (1 - Math.exp(-dt * 10)); // entra depressa
        p.g *= Math.exp(-dt * 1.15);                    // e apaga-se devagar (~2 s)
        p.R += (1 - p.R) * (1 - Math.exp(-dt * 1.6));   // abre-se enquanto se apaga
        if (p.g < 0.003 && p.s < 0.003) p.s = p.g = 0;
      }
    };
    const drawRim = (A, time, dt = 1 / 60) => {
      stepMouse(Math.min(dt, 0.1));
      rimCanvas.style.visibility = A > 0.001 ? "visible" : "hidden";
      if (!rgl || A <= 0.001) return;
      const hb = rimCanvas.getBoundingClientRect(); // o canvas cobre a tela toda, por trás da barra
      const base = Math.min(hb.width, hb.height) * 0.11 + 40;
      trail.forEach((p, i) => {
        trData.set([(p.x - hb.left) * dpr, (p.y - hb.top) * dpr, p.s, base * (0.7 + 0.55 * p.R) * dpr], i * 4);
      });
      trData.set([(cur.x - hb.left) * dpr, (cur.y - hb.top) * dpr, cur.s, base * (0.95 + 0.3 * cur.v) * dpr], TRAIL * 4);
      rgl.clearColor(0, 0, 0, 0);
      rgl.clear(rgl.COLOR_BUFFER_BIT);
      rgl.useProgram(LIQ.P);
      rgl.bindBuffer(rgl.ARRAY_BUFFER, liqBuf);
      rgl.vertexAttribPointer(0, 2, rgl.FLOAT, false, 0, 0);
      rgl.uniform2f(LIQ.u.r, rimCanvas.width, rimCanvas.height);
      rgl.uniform1f(LIQ.u.px, dpr);
      rgl.uniform1f(LIQ.u.t, time);
      rgl.uniform1f(LIQ.u.A, A);
      rgl.uniform4fv(LIQ.u.tr, trData);
      rgl.drawArrays(rgl.TRIANGLES, 0, 3);
    };
    let dpr = 1;
    const sizePortal = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      portal.width = Math.round(M.W * dpr);
      portal.height = Math.round(M.H * 2 * dpr); // o dobro da altura: margem de meio ecrã acima e abaixo, para as partículas soltas não serem cortadas
      if (gl) gl.viewport(0, 0, portal.width, portal.height);
      rimCanvas.width = Math.round(rimCanvas.clientWidth * dpr);
      rimCanvas.height = Math.round(rimCanvas.clientHeight * dpr);
      if (rgl) rgl.viewport(0, 0, rimCanvas.width, rimCanvas.height);
    };
    // centro do portal = centro do símbolo do card 5 (a 40% da altura do card)
    const portalCenter = () => [M.W / 2, M.H / 2 - 0.1 * M.ch];
    const drawPortal = (q, time) => {
      const o = seg(q, ...T.open);
      portal.style.visibility = o > 0 ? "visible" : "hidden";
      if (!gl) { portal.style.background = "var(--mist)"; portal.style.opacity = ss(o); return; }
      if (o <= 0) return;
      const [cx, cy] = portalCenter();
      const ringR = Math.min(M.W, M.H) * 0.42;
      const R = mix(M.ch * 0.06, ringR, ss(seg(o, 0, 0.8)));
      const n = mix(5, 14, ss(seg(o, 0.1, 0.7))); // forma de quadrado: cantos arredondados que se vão afiando (5 → 14)
      const cover = Math.pow(seg(o, 0.5, 1), 2.2);
      const c = [cx * dpr, (M.H - cy) * dpr];
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(FILL.P);
      gl.bindBuffer(gl.ARRAY_BUFFER, fillBuf);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(FILL.u.r, portal.width, portal.height);
      gl.uniform2f(FILL.u.c, c[0], c[1]);
      gl.uniform1f(FILL.u.px, dpr);
      gl.uniform1f(FILL.u.n, n);
      gl.uniform1f(FILL.u.R, R * (1 + o * 0.06) + cover * (M.W + M.H) * 1.2);
      gl.uniform1f(FILL.u.g, seg(q, 0.83, 0.93));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const b = seg(q, ...T.burst);
      if (b < 1) {
        gl.useProgram(DUST.P);
        gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(DUST.u.r, portal.width, portal.height);
        gl.uniform2f(DUST.u.c, c[0], c[1]);
        gl.uniform1f(DUST.u.px, dpr);
        gl.uniform1f(DUST.u.n, n);
        gl.uniform1f(DUST.u.R, R);
        gl.uniform1f(DUST.u.t, time);
        gl.uniform1f(DUST.u.b, b);
        gl.uniform1f(DUST.u.k, seg(o, 0.15, 0.75));
        gl.drawArrays(gl.POINTS, 0, NA * NB);
      }
    };
    // O anel de partículas com o símbolo TIS ao centro (como no portal), que se dispersa quando o texto final entra
    let fimDesenhado = false;
    const drawFim = (time) => {
      if (SEM_FIM) return;
      const r = fim.getBoundingClientRect();
      const a = ss(clamp((window.innerHeight - r.top) / (window.innerHeight - header)));
      if (a !== fimA) { fimA = a; renderStar(); }
      // reorganiza-se à entrada (de nuvem solta a anel) e dispersa-se mais tarde
      const b = Math.max(0.8 * (1 - a), seg(fimX, 0.25, 0.7));
      if (!gl || r.bottom < -M.H * 0.5 || r.top > window.innerHeight + M.H * 0.5 || b >= 1) {
        if (fimDesenhado) { portal.style.visibility = "hidden"; fimDesenhado = false; }
        return;
      }
      fimDesenhado = true;
      portal.style.visibility = "visible";
      const [cx, cy] = portalCenter();
      const ringR = Math.min(M.W, M.H) * 0.42;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(DUST.P);
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(DUST.u.r, portal.width, portal.height);
      gl.uniform2f(DUST.u.c, cx * dpr, (1.5 * M.H - cy) * dpr);
      gl.uniform1f(DUST.u.g, Math.max(1 - a, seg(fimX, 0.2, 0.6) * 0.7)); // desfocadas ao aparecer e ao dispersar
      gl.uniform1f(DUST.u.px, dpr);
      gl.uniform1f(DUST.u.n, 2);
      gl.uniform1f(DUST.u.R, ringR * 1.06);
      gl.uniform1f(DUST.u.t, time);
      gl.uniform1f(DUST.u.b, b);
      gl.uniform1f(DUST.u.k, ss(seg(a, 0, 0.75)));
      gl.drawArrays(gl.POINTS, 0, NA * NB);
    };
    // símbolo por cima do portal (no mesmo sítio e tamanho do símbolo do card) e, no fim, desfoca-se
    // o símbolo TIS ao centro do anel: forma-se com as partículas (sai do desfoque) e, depois delas, desfoca-se e desaparece
    const renderStar = () => {
      const ap = ss(seg(fimA, 0.2, 1));
      const bl = ss(seg(fimX, 0.2, 0.45));
      const so = ap * (1 - bl);
      const size = Math.round(Math.min(window.innerHeight * 0.46, 400, window.innerWidth * 0.5));
      const [cx, cy] = portalCenter();
      window.__logoP = Math.min(ap, 1 - bl); // monta-se com as partículas e desfaz-se em grãos quando elas se dispersam
      logo.style.visibility = so > 0.005 ? "visible" : "hidden";
      logo.style.width = logo.style.height = size + "px";
      logo.style.transform = `translate3d(${(cx - size / 2).toFixed(1)}px,${(cy - size / 2).toFixed(1)}px,0)`;
      const bv = bl * 14 + (1 - ap) * 10;
      logo.style.filter = bv > 0.05 ? `blur(${bv.toFixed(1)}px)` : "";
      logo.style.opacity = so < 1 ? so.toFixed(3) : "";
    };
    const renderFinale = (q) => {
      renderStar();
      // ...e, no mesmo sítio, entra o texto final: o título letra a letra (a sair do desfoque),
      // depois o texto e o botão
      const x = seg(fimX, 0.28, 0.75);
      finale.style.visibility = x > 0 ? "visible" : "hidden";
      letters.forEach((l, i) => {
        const v = ss(seg(x * 1.6, i / letters.length * 0.9, i / letters.length * 0.9 + 0.45));
        l.style.opacity = v.toFixed(3);
        l.style.filter = v < 1 ? `blur(${((1 - v) * 18).toFixed(1)}px)` : "none";
      });
      if (x > 0) {
        finMeasure();
        finLines.forEach((ln, li) => {
          const sp = ss(seg(x, 0.12 + li * 0.18, 0.72 + li * 0.23));
          ln.ltrs.forEach((l) => { l.style.backgroundPosition = `${(-1.5 * ln.W * (1 - sp) - l.dataset.x).toFixed(1)}px 50%`; });
        });
      }
      const tv = ss(seg(x, 0.62, 1));
      finaleTxt.style.opacity = tv.toFixed(3);
      finaleTxt.style.transform = tv < 1 ? `translate3d(0,${((1 - tv) * 20).toFixed(1)}px,0)` : "";
    };

    // a barra acompanha os cards: marca o link da página que está no card da frente
    const navLinks = [...document.querySelectorAll(".site-header .nav a:not(.btn)")];
    let marcado = "./";
    let saiu = false; // a Hero já largou o scroll fixo e está a sair: a barra fica em "Home"
    const marcar = (href) => {
      if (href === marcado) return;
      marcado = href;
      navLinks.forEach((l) => {
        if (l.getAttribute("href") === href) l.setAttribute("aria-current", href === "./" ? "page" : "true");
        else l.removeAttribute("aria-current");
      });
    };

    const STEP = 90; // prisma de 4 faces, como na referência
    const GAP = 0.085; // afastamento entre as faces (fração da largura do card), igual à referência
    const M = {};
    const measure = () => {
      M.W = hero.offsetWidth; M.H = hero.offsetHeight;
      // altura dos cards igual à referência: 66% do ecrã (máx. 680px)
      M.ch = Math.min(window.innerHeight * 0.66, M.W * 0.98, 680, M.H * 0.86);
      // largura dos cards: 900px (ou o que couber no ecrã)
      M.cw = Math.min(900, M.W - 40);
      // proporção do card do Figma (927×509); no telemóvel fica mais alto, para o texto caber
      M.ch = Math.min(M.ch, Math.max(M.cw * (509 / 927), 420));
      // perspetiva proporcional à largura do card: o prisma mantém a profundidade do vídeo de
      // referência e os cards do lado veem-se de frente enquanto rodam
      M.P = 1500; // perspetiva da referência
      view.style.perspective = M.P + "px";
      M.s = Math.max(M.ch / M.W, M.cw / M.H);
      // a imagem da face tem o tamanho da Hero, centrada, como a foto original (mesmo enquadramento)
      Object.assign(photoImg.style, { width: M.W + "px", height: M.H + "px", margin: `${-M.H / 2}px 0 0 ${-M.W / 2}px` });
      M.r0 = (M.cw / 2) / Math.tan(Math.PI / cards.length); // raio em que os cards se tocam nas arestas
      // raio com a mesma separação entre faces desde o início (a foto da Hero incluída)
      M.R = M.r0 + M.cw * 0.085;
      hero.style.setProperty("--cw", M.cw + "px");
      hero.style.setProperty("--ch", M.ch + "px");
      M.tw = ticker.firstElementChild.offsetWidth;
      sizePortal();
    };
    measure();
    ScrollTrigger.addEventListener("refreshInit", measure);

    let q2 = 0; // progresso da 2.ª fase, nas mesmas fracções da referência
    let faded = false; // a foto do hero já começou a desaparecer (2.ª fase)
    // Textos de impacto por cima da foto: entram um a um (sobem e ganham nitidez) quando a foto acaba de abrir
    const impact = media.querySelector(".hero__impact");
    const impactParts = [...impact.querySelectorAll(".hero__impact-title span"), impact.querySelector(".hero__impact-lead")];
    let cIn = 0, cOut = 0;
    const renderCopy = () => {
      impact.style.visibility = cIn > 0 && cOut < 1 ? "visible" : "hidden";
      impact.classList.toggle("is-live", cIn > 0.9 && cOut < 0.1);
      impact.style.setProperty("--shade", (ss(seg(cIn, 0, 0.5)) * (1 - cOut)).toFixed(3));
      impactParts.forEach((el, i) => {
        const v = ss(seg(cIn, i * 0.14, i * 0.14 + 0.58));
        const blur = (1 - v) * 14 + cOut * 14;
        el.style.opacity = (v * (1 - cOut)).toFixed(3);
        el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px)` : "none";
        el.style.transform = `translate3d(0,${((1 - v) * 28).toFixed(1)}px,0)`;
      });
    };
    const render2 = () => {
      const q = q2;
      // t: progresso desta etapa
      // e: a foto encolhe até ao tamanho e ao lugar do card da frente (primeira metade)
      // u: depois roda para fora como mais uma face do prisma (o mesmo prisma de 4 faces da
      //    referência), e o card 1 entra a rodar do outro lado
      const t = seg(q, ...T.turn), on = q < T.turn[1];
      const e = sineIO(seg(t, 0, 0.56)), u = on ? spinEase(seg(t, 0.5, 1)) : 1;
      media.style.visibility = on ? "" : "hidden";
      covered.forEach((el) => { el.style.visibility = t > 0 ? "hidden" : ""; });
      if (t > 0 && on) {
        faded = true;
        const x0 = (M.W - M.cw) / 2, y0 = (M.H - M.ch) / 2;
        media.style.clipPath = `inset(${y0 * e}px ${x0 * e}px round 0px)`;
        // a imagem reduz-se ao mesmo tempo, para chegar ao card com o mesmo enquadramento que ele tem
        const nw = img.videoWidth || 1920, nh = img.videoHeight || 944;
        const k = Math.max(Math.max(M.cw / nw, M.ch / nh) / Math.max(M.W / nw, M.H / nh), M.cw / M.W, M.ch / M.H);
        img.style.transformOrigin = "50% 50%";
        img.style.transform = `scale(${mix(1, k, e)})`;
        // a foto roda no mesmo prisma dos cards (mesmo raio, passo e perspetiva) e desvanece no fim,
        // quando chega ao lugar da face do lado, onde o card 4 a substitui
        // quando começa a rodar, a foto passa para a face do prisma (mesmo tamanho e enquadramento)
        media.style.visibility = u > 0 ? "hidden" : "";
        photoFace.style.visibility = u > 0 ? "visible" : "hidden";
        photoImg.style.transform = `scale(${k})`;
        if (u > 0) copiarFotograma();
        photoFace.style.opacity = (1 - ss(seg(u, 0.62, 1))).toFixed(3);
      } else photoFace.style.visibility = "hidden";
      if (t === 0) {
        photoFace.style.visibility = "hidden";
        if (faded) faded = false;
        media.style.transform = media.style.filter = media.style.opacity = "";
        render(); // devolve o recorte e a escala da 1.ª fase
      }
      // texto do card 1: sobe e ganha nitidez, uma linha de cada vez, enquanto o card chega à frente
      firstText.forEach((el, i) => {
        const v = on ? quartOut(seg(u, 0.5 + i * 0.07, 0.86 + i * 0.04)) : 1;
        el.style.opacity = v < 1 ? v.toFixed(3) : "";
        el.style.filter = v < 1 ? `blur(${((1 - v) * 8).toFixed(1)}px)` : "";
        el.style.transform = v < 1 ? `translate3d(0,${((1 - v) * 18).toFixed(1)}px,0)` : "";
      });
      cOut = seg(t, 0, 0.32); // os textos de impacto saem com desfoque logo que a foto começa a encolher
      renderCopy();
      // 2. letreiro e prisma
      const m = seg(q, 0.15, 0.25);
      ticker.style.opacity = m;
      ticker.style.visibility = m > 0 ? "visible" : "hidden";
      ticker.style.filter = m < 1 ? `blur(${(1 - m) * 16}px)` : "none";
      ticker.style.transform = `translate(${mix(M.W * 0.12, M.W - M.tw, seg(q, 0.12, 0.85))}px,-50%)`;
      // prisma de 4 faces (90° por passo), como na referência; os cards afastam-se um pouco logo
      // no início e depois giram. O 5.º card ocupa a face do 1.º, que nessa altura está escondida atrás
      const show = (!on || u > 0) && q < T.open[1]; // o portal acaba por cobrir os cards
      stage.style.visibility = show ? "visible" : "hidden";
      if (!show || (on && u < 0.6) || q >= T.open[0] + 0.05) marcar("./");
      if (show) {
        const r = M.cw / 2 + M.cw * GAP; // separação constante, a foto incluída
        const k = seg(q, ...T.spin) * (cards.length - 1), i = Math.floor(k);
        // durante a entrada o prisma está um passo atrás (a = -1 → 0), com a foto no lugar do card 4
        const a = on ? u - 1 : i + spinEase(k - i);
        ring.style.transform = `translateZ(${-r}px) rotateY(${-a * STEP}deg)`;
        photoFace.style.transform = `rotateY(${3 * STEP}deg) translateZ(${r}px)`;
        const frente = Math.round(Math.max(0, a));
        if (!saiu && !(on && u < 0.6) && q < T.open[0] + 0.05) marcar(cards[frente].querySelector(".card__link").getAttribute("href"));
        cards.forEach((c, n) => {
          c.inert = n !== Math.round(Math.max(0, a));
          c.style.transform = `rotateY(${n * STEP}deg) translateZ(${r}px)`;
          let th = ((n - a) * STEP) % 360; if (th > 180) th -= 360; if (th < -180) th += 360;
          let op = "";
          // o card 4 só aparece quando a foto, que está no lugar dele, se desvanece
          if (on && n === 3) op = ss(seg(u, 0.62, 1)).toFixed(3);
          // a foto ainda parada fica sozinha: as faces do lado entram suaves logo que ela começa a rodar
          if (on && n !== 3 && Math.abs(th) > 60) op = ss(seg(u, 0, 0.3)).toFixed(3);
          c.style.opacity = op;
          // na face de trás o texto ver-se-ia ao espelho
          c.querySelector(".card__body").style.visibility = Math.abs(th) > 120 ? "hidden" : "";
        });
      }
      renderFinale(q);
    };

    // Uma só linha de tempo, presa ao scroll: 1.ª fase (a foto abre-se) e 2.ª fase (cards).
    // A duração está em "ecrãs de scroll", com as mesmas proporções da referência (750vh para a fase toda).
    // HOLD: a foto aberta e os textos ficam a ler-se; PHASE2: cards (a abertura é automática, acima)
    // A parte do portal (a partir do fim da rotação) leva muito mais scroll, para a animação ser calma
    // e dar tempo de a assimilar: aqui, cerca de 2,4 vezes mais devagar do que o resto
    const SLOW_FROM = 0.65, SLOW = 3;
    const LEN_A = (SLOW_FROM - T.turn[0]) * 7.5, LEN_B = (T.end - SLOW_FROM) * 7.5 * SLOW;
    const HOLD = 0.5, PHASE2 = LEN_A + LEN_B;
    const tl2 = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: hero,
        start: `top top+=${header}`,
        end: () => "+=" + Math.round(window.innerHeight * (HOLD + PHASE2)),
        pin: true,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => { if (q2 <= T.turn[0]) render(); render2(); },
      },
    });
    tl2.to({}, { duration: HOLD + PHASE2 }, 0); // só dá a duração; o desenho é feito em drive()
    render2();
    // Depois do último card: a Hero solta-se e sobe com scroll normal, a desfocar-se, e a secção final entra por baixo
    const fimTriggers = [
      ScrollTrigger.create({
        start: () => tl2.scrollTrigger.end, end: () => tl2.scrollTrigger.end + Math.round(window.innerHeight * 0.85),
        onUpdate: (s) => {
          hero.style.filter = s.progress > 0.01 ? `blur(${(s.progress * 18).toFixed(1)}px)` : "";
          // o fundo da Hero passa devagar à cor da secção seguinte: sem linha entre as duas
          hero.style.setProperty("--saida", s.progress.toFixed(3));
          hero.parentElement.style.background = s.progress > 0.01 ? "var(--mist)" : ""; // o bordo desfocado da Hero não deixa ver o fundo claro da página
          hero.style.background = s.progress > 0.01 ? `color-mix(in srgb, var(--paper) ${(Math.max(0, 1 - s.progress * 2.2) * 100).toFixed(1)}%, var(--mist))` : "";
          saiu = s.progress > 0.01;
          marcar(saiu ? "./" : lastCard.querySelector(".card__link").getAttribute("href")); // a barra volta a "Home" ao sair do prisma
        },
        onLeaveBack: () => { hero.style.filter = ""; hero.style.background = ""; hero.style.setProperty("--saida", "0"); hero.parentElement.style.background = ""; },
      }),
      ...(SEM_FIM ? [] : [
      ScrollTrigger.create({
        trigger: fim, start: `top top+=${header}`, end: () => "+=" + Math.round(window.innerHeight * 1.5), pin: true, anticipatePin: 1,
        onUpdate: (s) => { fimX = s.progress; renderFinale(q2); },
        onRefresh: (s) => { fimX = s.progress; renderFinale(q2); },
      })
      ]),
    ];
    // Um só ciclo por frame: lê o tempo (já suavizado) da linha de tempo e desenha tudo a partir dele.
    // Assim nada fica preso depois de o ecrã mudar de tamanho ou de um salto de scroll.
    // Clique nos cards: o teste de toque do navegador falha com o prisma 3D parado de frente (o card
    // fica no mesmo plano das caixas que o seguram); por isso decide-se pela área do card da frente
    const cardEm = (e) => {
      if (marcado === "./" || e.target.closest("a, button")) return null;
      const c = cards.find((k) => !k.inert);
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom ? c : null;
    };
    // ao clicar num card, a foto expande-se até ao tamanho do cabeçalho da página de destino
    // (o mesmo que o cabeçalho dessa página tem) e só depois se muda de página; ali o scroll é normal
    const DUR = 1.4;
    let abrindo = null, cobertura = null;
    const expandir = (c, href) => {
      abrindo = { href };
      window.__lenis?.stop();
      const r = c.getBoundingClientRect();
      {
        // guarda de onde veio e como é o card, para a página de destino poder voltar aos cards
        // ao fazer scroll para cima: é ela que encolhe a foto até aqui, sem esperar que a Home recarregue
        const im = c.querySelector(".card__img");
        const ci = getComputedStyle(im || c);
        try {
          sessionStorage.setItem("tis-volta", JSON.stringify({
            i: cards.indexOf(c), href: new URL(href, location.href).pathname, home: location.pathname,
            rect: [r.left, r.top, r.width, r.height], vw: window.innerWidth, vh: window.innerHeight, bg: ci.backgroundImage, pos: im ? ci.backgroundPosition : "50% 50%", sombra: !!im,
          }));
        } catch (e) { /* sem armazenamento */ }
        const pre = document.createElement("link"); // a página de destino vai carregando enquanto a foto cresce
        pre.rel = "prefetch"; pre.href = href; document.head.appendChild(pre);
      }
      const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 80;
      const H = Math.min(640, window.innerHeight - hh);
      const caixa = document.createElement("div");
      caixa.style.cssText = `position:fixed;inset:0;z-index:40;pointer-events:none;`;
      const papel = document.createElement("div");
      papel.style.cssText = "position:absolute;inset:0;background:var(--paper);opacity:0";
      const clone = c.cloneNode(true);
      clone.classList.add("card--exp");
      clone.removeAttribute("inert");
      clone.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;min-height:0;margin:0;transform:none;opacity:1;overflow:hidden;border-radius:20px;will-change:left,top,width,height;`;
      clone.querySelector(".card__img").style.setProperty("--sem-borrao", "1");
      const sombra = document.createElement("div");
      sombra.style.cssText = "position:absolute;inset:0;opacity:0;background:linear-gradient(90deg,rgba(4,12,29,.82) 0%,rgba(4,12,29,.45) 50%,rgba(4,12,29,.08) 100%)";
      if (c.classList.contains("card--5")) sombra.style.background = "none";
      clone.appendChild(sombra);
      caixa.append(papel, clone);
      document.body.appendChild(caixa);
      cobertura = caixa;
      const fora = clone.querySelectorAll(".card__body, .card__shade, .card__deco");
      const tl = gsap.timeline({ onComplete: () => { window.location.href = href; } });
      // a foto assenta no enquadramento do cabeçalho de destino (o de Programas é um pouco mais alto)
      if (c.classList.contains("card--2")) tl.to(clone.querySelector(".card__img"), { backgroundPosition: "50% 72%", duration: DUR, ease: "power2.inOut" }, 0);
      tl.to(clone, { left: 0, top: hh, width: window.innerWidth, height: H, borderRadius: 0, duration: DUR, ease: "power2.inOut" }, 0)
        .to(fora, { opacity: 0, duration: 0.16, ease: "power1.out" }, 0) // o rodapé do card (sombra, pontos, texto) sairia esticado se ficasse enquanto cresce
        .to(sombra, { opacity: 1, duration: DUR * 0.7, ease: "sine.inOut" }, DUR * 0.2)
        .to(papel, { opacity: 1, duration: DUR * 0.6, ease: "sine.inOut" }, DUR * 0.4);
    };
    const aoClicar = (e) => {
      const ligacao = e.target.closest(".card a.card__link");
      const c = ligacao ? ligacao.closest(".card") : cardEm(e);
      if (!c || c.inert) return;
      const { href } = c.querySelector(".card__link");
      if (e.metaKey || e.ctrlKey || e.shiftKey) { if (!ligacao) window.open(href, "_blank", "noopener"); return; }
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      if (!abrindo) expandir(c, href);
    };
    // quem volta atrás no navegador encontra a Hero como estava (sem a foto expandida por cima)
    const aoVoltar = () => { abrindo = null; cobertura?.remove(); cobertura = null; window.__lenis?.start(); };
    window.addEventListener("pagehide", () => { cobertura?.remove(); cobertura = null; });
    window.addEventListener("pageshow", aoVoltar);
    // Vindo da página de um card (scroll para cima no topo dela): põe o prisma com esse card à frente
    // e a foto do cabeçalho encolhe até ele
    const voltarAoCard = () => {
      let g = null;
      try { if (sessionStorage.getItem("tis-volta-go")) g = JSON.parse(sessionStorage.getItem("tis-volta")); sessionStorage.removeItem("tis-volta-go"); } catch (e) { /* sem armazenamento */ }
      if (!g || !cards[g.i]) { document.documentElement.classList.remove("volta"); return; }
      const st = tl2.scrollTrigger;
      const q = T.spin[0] + (g.i / (cards.length - 1)) * (T.spin[1] - T.spin[0]);
      const xs = q <= SLOW_FROM ? ((q - T.turn[0]) / (SLOW_FROM - T.turn[0])) * LEN_A : LEN_A + ((q - SLOW_FROM) / (T.end - SLOW_FROM)) * LEN_B;
      const tt = HOLD + xs;
      const y = st.start + (tt / (HOLD + PHASE2)) * (st.end - st.start);
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      tl2.time(tt);
      let n = 0;
      // o prisma já está com o card à frente: a foto do card (posta por cima durante o carregamento) desvanece-se
      const espera = () => {
        if (++n < 4) { requestAnimationFrame(espera); return; }
        const h = document.documentElement;
        h.classList.add("volta-fim");
        setTimeout(() => h.classList.remove("volta", "volta-fim"), 450);
      };
      requestAnimationFrame(espera);
    };
    // sem esperar pelo fim do carregamento da página (imagens, vídeo): o encolher começa logo
    if (sessionStorage.getItem("tis-volta-go")) { ScrollTrigger.refresh(); setTimeout(voltarAoCard, 0); }
    // quem volta atrás no navegador e a Home vem guardada (sem recarregar): a foto já chegou ao card na outra página
    window.addEventListener("pageshow", (e) => { if (e.persisted && sessionStorage.getItem("tis-volta-go")) { sessionStorage.removeItem("tis-volta-go"); aoVoltar(); } });
    const aoMover = (e) => { hero.style.cursor = cardEm(e) ? "pointer" : ""; };
    hero.addEventListener("click", aoClicar);
    hero.addEventListener("pointermove", aoMover);

    const drive = (time, dt) => {
      if (abrindo) return; // durante a expansão só ela mexe: assim não há nada a competir pelos frames
      const tt = tl2.time();
      // quem já está mais abaixo (scroll rápido ou página recarregada) encontra a abertura feita
      if (q2 > T.turn[0] && autoTl.progress() < 1) autoTl.progress(1);
      pTarget = auto.p;
      if (auto.copy !== cIn) { cIn = auto.copy; renderCopy(); }
      const xs = clamp((tt - HOLD) / PHASE2) * PHASE2;
      const q = xs < LEN_A ? T.turn[0] + (xs / LEN_A) * (SLOW_FROM - T.turn[0]) : SLOW_FROM + ((xs - LEN_A) / LEN_B) * (T.end - SLOW_FROM);
      if (q !== q2) { q2 = q; render2(); } // a inércia vem só do scroll suave (Lenis), como a da referência
      glide(time, dt);
      // o portal mexe-se sozinho (partículas), por isso desenha-se a cada frame enquanto se vê
      const st = tl2.scrollTrigger;
      drawFim(time);
      // pontos de meio-tom: entram com a foto na abertura e só existem na 1.ª parte da Hero
      // (a foto aberta tapa-os; quando ela começa a encolher até virar card, já não estão lá)
      const rimA = q2 > T.turn[0] ? 0 : (+gsap.getProperty(img, "opacity") || 0) * (1 - seg(p, 0.85, 1));
      drawRim(rimA, time, dt / 1000);
      // o vídeo só corre enquanto se vê (nele próprio ou na face do prisma)
      const naFace = photoFace.style.visibility === "visible";
      const visto = (media.style.visibility !== "hidden" || naFace) && !(st && window.scrollY > st.end + window.innerHeight);
      if (visto && img.paused) img.play().catch(() => {});
      else if (!visto && !img.paused) img.pause();
      if (naFace) copiarFotograma();
    };
    gsap.ticker.add(drive);

    return () => {
      autoTl.kill();
      tl2.scrollTrigger?.kill();
      tl2.kill();
      fimTriggers.forEach((t) => t.kill());
      fim.classList.remove("is-on");
      gsap.ticker.remove(drive);
      window.removeEventListener("pageshow", aoVoltar);
      ScrollTrigger.removeEventListener("refreshInit", measure);
      spin.appendChild(ring);
      spin.classList.remove("is-moved");
      ring.style.cssText = "";
      cards.forEach((c) => { c.style.cssText = ""; c.inert = false; });
      hero.classList.remove("is-anim");
      [media, ticker, stage, impact, ...impactParts, ...covered, ...firstText, portal, finale, finaleTxt, lastMark, hero, ...letters].forEach((el) => { el.style.cssText = ""; });
      star.remove();
      hero.appendChild(portal); // volta à Hero, onde estava
      photoFace.remove();
      img.pause();
      view.style.perspective = "";
      floor.remove();
      rimCanvas.remove();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
      impact.classList.remove("is-live");
      marcar("./");
      hero.removeEventListener("click", aoClicar);
      hero.removeEventListener("pointermove", aoMover);
      hero.style.cursor = "";
      gsap.set([pill, img, ...halves, ".site-header"], { clearProps: "all" });
    };
  });

  // ---- Luz nos títulos (como no site da NRG): o título começa apagado e, com o scroll, uma faixa
  // de luz azul da marca atravessa-o da esquerda para a direita, deixando-o na cor final.
  // O texto usa um gradiente recortado nas letras; só se mexe a posição do fundo ----
  const sweepPrep = (el, light) => {
    if (!el) return { parts: [], undo: () => {} };
    el.classList.add("sweep");
    if (light) el.classList.add("sweep--light");
    let parts = [...el.querySelectorAll(".line > span")];
    let wrap = null;
    if (parts.length) parts.forEach((p) => p.classList.add("sw"));
    else {
      // título sem linhas: um só span em linha; a luz passa linha a linha, pela ordem de leitura
      wrap = document.createElement("span");
      wrap.className = "sw";
      while (el.firstChild) wrap.appendChild(el.firstChild);
      el.appendChild(wrap);
      parts = [wrap];
    }
    gsap.set(parts, { backgroundPosition: "100% 50%" });
    return {
      parts,
      undo: () => {
        gsap.set(parts, { clearProps: "backgroundPosition" });
        parts.forEach((p) => p.classList.remove("sw"));
        el.classList.remove("sweep", "sweep--light");
        if (wrap) { while (wrap.firstChild) el.insertBefore(wrap.firstChild, wrap); wrap.remove(); }
      },
    };
  };
  // a luz presa ao scroll enquanto o título entra no ecrã
  const sweepOnScroll = (el, light) => {
    const s = sweepPrep(el, light);
    if (!s.parts.length) return s.undo;
    const tw = gsap.to(s.parts, {
      backgroundPosition: "0% 50%", ease: "none", stagger: 0.3,
      scrollTrigger: { trigger: el, start: "top 90%", end: "top 8%", scrub: 1.4 },
    });
    return () => { tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); s.undo(); };
  };
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const undo = [
      sweepOnScroll(document.getElementById("call-title"), true),
      sweepOnScroll(document.getElementById("impact-title")),
      sweepOnScroll(document.getElementById("partners-title")),
      sweepOnScroll(document.getElementById("footer-title"), true),
    ];
    return () => undo.forEach((u) => u());
  });
  // em ecrãs estreitos a secção dos percursos não fica presa: os dois títulos dela usam o scroll normal
  mm.add("(max-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
    const undo = [sweepOnScroll(document.getElementById("paths-title")), sweepOnScroll(document.getElementById("reveal-title")), sweepOnScroll(document.getElementById("programs-title"))];
    return () => undo.forEach((u) => u());
  });

  // Faixa horizontal de "Programas" (como a secção de etapas da NRG): as três vias correm na
  // horizontal; a via à vista acende-se e as outras ficam esbatidas. É conduzida pela linha de tempo
  // da secção dos percursos, por isso entra pela direita logo a seguir à esteira
  const programsStage = (sec) => {
    const stage = sec.querySelector(".programs__stage");
    const grid = sec.querySelector(".programs__grid");
    const cards = [...sec.querySelectorAll(".program")];
    sec.classList.add("is-stage");
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    let maxShift = 0;
    return {
      // no fim, o conteúdo da última via alinha-se com a margem do título (a primeira via já está nela)
      layout() { const last = cards[cards.length - 1]; maxShift = Math.max(0, last.offsetLeft + (parseFloat(getComputedStyle(last).paddingLeft) || 0)); },
      update(p) {
        const s = clamp01(p);
        gsap.set(grid, { x: -maxShift * s });
        const t = s * (cards.length - 1);
        cards.forEach((c, i) => {
          const k = clamp01(1 - Math.abs(t - i) * 0.9);
          c.style.opacity = (0.32 + 0.68 * k).toFixed(3);
          c.classList.toggle("is-active", Math.abs(t - i) < 0.55);
        });
      },
      destroy() {
        sec.classList.remove("is-stage");
        gsap.set(grid, { clearProps: "transform" });
        cards.forEach((c) => { c.style.opacity = ""; c.classList.remove("is-active"); });
      },
    };
  };

  // Secção "Qual é o seu próximo passo?": pin + painéis de altura total da direita para a esquerda
  mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
    const section = document.querySelector(".paths");
    const track = section.querySelector(".paths__track");
    const photos = gsap.utils.toArray(".path__photo i");
    const lines = gsap.utils.toArray(".paths__head .line > span");
    const outroLines = gsap.utils.toArray(".paths__outro .line > span");
    const outroText = gsap.utils.toArray(".paths__outro .eyebrow, .paths__outro-text");
    const outro = section.querySelector(".paths__outro");
    const reveal = section.querySelector(".reveal");
    const frame = reveal.querySelector(".reveal__frame");
    const scene = reveal.querySelector(".reveal__scene");
    const header = document.querySelector(".site-header").offsetHeight;

    reveal.classList.add("is-pinned");
    // "Programas" passa a ser o último painel desta linha de tempo: entra pela direita depois da esteira
    const progSec = document.querySelector(".programs");
    const progHome = document.createComment("programas");
    progSec.before(progHome);
    section.appendChild(progSec);
    progSec.classList.add("programs--panel");
    const prog = programsStage(progSec);
    const swProg = sweepPrep(document.getElementById("programs-title"));
    // luz nos dois títulos desta secção, presa à mesma linha de tempo
    const swHead = sweepPrep(document.getElementById("paths-title"));
    const swOutro = sweepPrep(document.getElementById("reveal-title"));

    const progState = { p: 0 };
    // Os painéis só entram quando a luz acabar de preencher o título (a luz termina em 0,54):
    // tudo o que vem depois do título é adiado este tempo na linha de tempo
    const ESPERA = 0.8; // inclui uma pausa para ler depois da luz (cerca de um ecrã de scroll)
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      // a esteira só aceita rato/toque depois de o painel de texto ter saído
      onUpdate: () => frame.classList.toggle("is-live", tl.time() > 4.25 + ESPERA && tl.time() < 10.9 + ESPERA),
      scrollTrigger: {
        trigger: section,
        start: `top top+=${header}`,
        end: () => "+=" + Math.round(window.innerHeight * 1.6 * tl.duration()),
        onRefresh: () => { prog.layout(); prog.update(progState.p); },
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // Estado inicial: painéis fora do ecrã, à direita; título pronto a entrar
    gsap.set(track, { xPercent: 100 });
    gsap.set(reveal, { yPercent: 101 }); // fora de vista (não gasta GPU) até os cartões taparem o ecrã
    gsap.set(photos, { xPercent: 11 });
    gsap.set(lines, { yPercent: 115 });
    gsap.set(".paths__intro", { opacity: 0, y: 20 });
    gsap.set(".paths__head .eyebrow", { opacity: 0, y: 14 }); // a etiqueta entra com o título, não antes

    // 0 → 0.3: o título aparece e o utilizador tem tempo de o ler
    tl.to(lines, { yPercent: 0, duration: 0.25, stagger: 0.05, ease: "power3.out" }, 0)
      .to(".paths__head .eyebrow", { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" }, 0)
      .to(".paths__intro", { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" }, 0.08)
      .to(swHead.parts, { backgroundPosition: "0% 50%", duration: 0.4, stagger: 0.1 }, 0.04);

    // 0.45 → 1.65: os 3 painéis atravessam o ecrã até o preencherem;
    // 1.65 → 2.85: sem parar e à mesma velocidade, a faixa continua até os painéis saírem todos e ficar só o texto "O processo"
    tl.fromTo(track, { xPercent: 100 }, { xPercent: -100, duration: 2.4, immediateRender: false }, 0.45)
      .to(photos, { xPercent: -11, duration: 2.4 }, 0.45)                   // parallax das fotos
      .to(".paths__inner", { xPercent: -6, duration: 1.2 }, 0.45)         // o título inicial recua
      .to(".paths__shade", { opacity: 0.75, duration: 1.2, ease: "power1.in" }, 0.45)
      .fromTo(outroLines, { yPercent: 115 }, { yPercent: 0, duration: 0.4, stagger: 0.1, ease: "power3.out" }, 1.95)
      .fromTo(outroText, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.12, ease: "power2.out" }, 1.98)
      .to(swOutro.parts, { backgroundPosition: "0% 50%", duration: 0.9, stagger: 0.22 }, 2.0);

    // 2.85 → 3.1: pausa curta para ler o texto
    // 3.1 → 4.3: o scroll horizontal continua; o painel de texto sai pela esquerda e revela a esteira por trás
    tl.set(reveal, { yPercent: 0 }, 1.7)
      .fromTo(outro, { borderRadius: "0px 0px 0px 0px" }, { borderRadius: "0px 56px 56px 0px", duration: 0.12 }, 3.1)
      .to(track, { xPercent: -207, duration: 1.24 }, 3.1) // 7% a mais para a sombra do painel também sair
      .fromTo(scene, { scale: 1.15, xPercent: 6 }, { scale: 1, xPercent: 0, duration: 1.2 }, 3.1);

    // 4.3 → 10.7: com o ecrã todo, o scroll leva o objeto pelas cinco fases (percurso/percurso.js)
    const tour = { t: 0 };
    tl.to(tour, { t: 1, duration: 6.4, ease: "none", onUpdate: () => window.percurso?.tour(tour.t) }, 4.3);
    // para os botões do percurso: a posição de scroll de um dado avanço
    if (window.percurso) window.percurso.posicao = (t) => {
      const st = tl.scrollTrigger;
      return st.start + ((4.3 + ESPERA + t * 6.4) / tl.duration()) * (st.end - st.start);
    };
    tl.to({}, { duration: 0.1 });

    // 10.9 → 12.2: depois do percurso, o painel "Programas" entra pela direita, na horizontal
    // 12.3 → 14.7: as três vias correm na horizontal, uma a uma
    tl.fromTo(progSec, { xPercent: 0 }, { xPercent: -100, duration: 1.3, immediateRender: false }, 10.9)
      .to(progSec, { borderTopLeftRadius: 0, borderBottomLeftRadius: 0, boxShadow: "0 0 0 rgba(10,22,48,0)", duration: 0.5, immediateRender: false }, 11.7) // ao chegar, o painel assenta sem cantos nem sombra
      .to(swProg.parts, { backgroundPosition: "0% 50%", duration: 0.9, stagger: 0.2 }, 11.5)
      .to(progState, { p: 1, duration: 1.2, onUpdate: () => prog.update(progState.p) }, 12.3)
      .to({}, { duration: 0.15 });
    tl.shiftChildren(ESPERA, false, 0.44); // adia tudo a partir da entrada dos painéis (0,45)

    // Quando a secção deixa de estar fixa e começa a subir, o conteúdo esbate-se e desfoca-se
    // à medida que sobe, para não se misturar com a secção que chega por baixo
    const progInner = progSec.querySelector(".programs__inner");
    const saida = gsap.fromTo(progInner, { opacity: 1, filter: "blur(0px)" }, {
      opacity: 0, filter: "blur(10px)", ease: "none", immediateRender: false,
      scrollTrigger: {
        start: () => tl.scrollTrigger.end,
        end: () => tl.scrollTrigger.end + window.innerHeight * 0.7,
        scrub: true,
        invalidateOnRefresh: true,
      },
    });

    return () => {
      if (window.percurso) window.percurso.posicao = undefined;
      saida.scrollTrigger && saida.scrollTrigger.kill(); saida.kill();
      gsap.set(progInner, { clearProps: "opacity,filter" });
      prog.destroy();
      swProg.undo();
      gsap.set(progSec, { clearProps: "all" });
      progSec.classList.remove("programs--panel");
      progHome.replaceWith(progSec);
      reveal.classList.remove("is-pinned");
      frame.classList.remove("is-live");
      swHead.undo();
      swOutro.undo();
      gsap.set([track, photos, lines, outro, outroLines, outroText, reveal, scene, ".paths__intro", ".paths__head .eyebrow", ".paths__inner", ".paths__shade"], { clearProps: "all" });
    };
  });

  // Entradas suaves (texto e cartão da chamada em destaque)
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.utils.toArray(".call [data-reveal]").forEach((el, i) => {
      gsap.from(el, {
        y: 36, opacity: 0, duration: 0.9, ease: "power3.out", delay: i * 0.12,
        scrollTrigger: { trigger: ".call", start: "top 70%", once: true },
      });
    });
  });

  // Entrada suave da secção "Impacto e confiança" (cartão e linhas, em cascata)
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(".impact [data-reveal]", {
      y: 32, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.1,
      scrollTrigger: { trigger: ".impact__body", start: "top 78%", once: true },
    });
  });

  // Entradas suaves das secções "Programas" (só no telemóvel) e "Empresas e parceiros"
  mm.add("(max-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
    gsap.from(".programs [data-reveal]", {
      y: 36, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.12,
      scrollTrigger: { trigger: ".programs__grid", start: "top 80%", once: true },
    });
  });
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(".partners [data-reveal]", {
      y: 32, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.1,
      scrollTrigger: { trigger: ".partners__inner", start: "top 70%", once: true },
    });
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
