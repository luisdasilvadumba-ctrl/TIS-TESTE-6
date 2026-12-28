/**
 * Objectos em grãos, no mesmo estilo da árvore. «Na mesa»: bússola (mentoria), engrenagem (engenharia)
 * e pessoa (clientes). «A missão»: lupa (seleccionar), prancheta (preparar) e carimbo (registar). Cada forma é um campo de distância; os grãos assentam na superfície uma
 * vez e, ao mudar de linha, escorrem de uma forma para a outra num redemoinho (no vértice).
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';

const caixa2 = (x, y) => Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0);
const extrude = (d, z, h) => caixa2(d, Math.abs(z) - h);
const toro = (x, y, z, R, r) => Math.hypot(Math.hypot(x, y) - R, z) - r;

// devolvem [distância, tom: 0 cinzento / 1 azul]
const bussola = (x, y, z) => {
  const c = Math.cos(0.62), s = Math.sin(0.62);
  const u = c * x + s * y, v = -s * x + c * y; // agulha inclinada
  const agulha = extrude((Math.abs(u) / 0.24 + Math.abs(v) / 0.95 - 1) * 0.23, z - 0.2, 0.08);
  const aro = toro(x, y, z, 1.18, 0.15);
  const eixo = Math.hypot(x, y, z - 0.24) - 0.14; // mostrador aberto: só o aro, a agulha e o eixo
  const argola = toro(x, y - 1.5, z, 0.2, 0.07);
  const d = Math.min(agulha, aro, eixo, argola);
  return [d, d === agulha ? 1 : 0];
};
const engrenagem = (x, y, z) => {
  const r = Math.hypot(x, y), a = Math.atan2(y, x);
  const dente = 1.14 + 0.2 * Math.max(-1, Math.min(1, 3 * Math.cos(9 * a)));
  const corpo = extrude(Math.max((r - dente) * 0.7, 0.5 - r), z, 0.24);
  const cubo = toro(x, y, z - 0.24, 0.62, 0.11);
  const d = Math.min(corpo, cubo);
  return [d, d === cubo ? 1 : 0];
};
const pessoa = (x, y, z) => {
  const cabeca = Math.hypot(x, y - 0.7, z) - 0.55;
  // ombros: metade de cima de um ovo, cortada por baixo
  const k = Math.hypot(x / 1.15, (y + 1.15) / 1.15, z / 0.65);
  const tronco = Math.max((k - 1) * 0.65, -1.15 - y);
  const d = Math.min(cabeca, tronco);
  return [d, d === cabeca ? 1 : 0];
};

const capsula = (x, y, z, ax, ay, bx, by, r) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy, z) - r;
};
const bloco = (x, y, z, a, b, c, r) => { // paralelepípedo de cantos redondos
  const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r;
  return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r;
};
const lupa = (x, y, z) => {
  const aro = toro(x + 0.35, y - 0.4, z, 0.88, 0.15);
  const cabo = capsula(x, y, z, 0.42, -0.37, 1.12, -1.07, 0.2);
  const d = Math.min(aro, cabo);
  return [d, d === cabo ? 1 : 0];
};
const prancheta = (x, y, z) => {
  const placa = bloco(x, y + 0.08, z, 0.98, 1.24, 0.1, 0.08);
  const mola = bloco(x, y - 1.18, z - 0.08, 0.4, 0.17, 0.17, 0.08);
  const visto = Math.min(capsula(x, y, z - 0.2, -0.48, -0.12, -0.12, -0.5, 0.12), capsula(x, y, z - 0.2, -0.12, -0.5, 0.5, 0.36, 0.12));
  const d = Math.min(placa, mola, visto);
  return [d, d === visto ? 1 : 0];
};
const carimbo = (x, y, z) => {
  const punho = Math.hypot(x, y - 0.82, z) - 0.46;
  const haste = extrude(Math.hypot(x, z) - 0.2 - 0.12 * Math.max(0, -y), y + 0.05, 0.72) * 0.9;
  const corpo = bloco(x, y + 0.8, z, 0.95, 0.22, 0.55, 0.1);
  const borracha = bloco(x, y + 1.17, z, 0.86, 0.13, 0.48, 0.04);
  const d = Math.min(punho, haste, corpo, borracha);
  return [d, d === borracha || d === punho ? 1 : 0];
};
// Fast Track: elos (ligação ao cliente), frasco de ensaio (piloto), folha com lápis (candidatura) e peças que encaixam (enquadramento)
const elos = (x, y, z) => {
  const u = (x + y) * Math.SQRT1_2, v = (y - x) * Math.SQRT1_2, c = Math.cos(0.7), s = Math.sin(0.7);
  const elo = (a, b, w) => Math.hypot(Math.hypot(a - Math.max(-0.4, Math.min(0.4, a)), b) - 0.46, w) - 0.17;
  const um = elo(u + 0.62, c * v + s * z, -s * v + c * z), dois = elo(u - 0.62, c * v - s * z, s * v + c * z);
  const d = Math.min(um, dois);
  return [d, d === dois ? 1 : 0];
};
const frasco = (x, y, z) => {
  const r = Math.hypot(x, z), perfil = y > 0.4 ? 0.3 : 0.3 + (0.4 - y) * 0.5;
  const corpo = Math.max((r - perfil) * (y > 0.4 ? 1 : 0.89), y - 1.2, -1.2 - y);
  const boca = toro(x, z, y - 1.2, 0.32, 0.1);
  const bolha = Math.min(Math.hypot(x - 0.62, y - 0.62, z) - 0.15, Math.hypot(x - 0.86, y - 1.1, z) - 0.1);
  const d = Math.min(corpo, boca, bolha);
  return [d, d === bolha || (d === corpo && y < -0.25) ? 1 : 0];
};
const folha = (x, y, z) => {
  const papel = bloco(x + 0.25, y, z, 0.95, 1.28, 0.09, 0.07);
  const linhas = Math.min(capsula(x, y, z - 0.1, -0.85, 0.78, 0.3, 0.78, 0.08), capsula(x, y, z - 0.1, -0.85, 0.36, 0.3, 0.36, 0.08), capsula(x, y, z - 0.1, -0.85, -0.06, -0.15, -0.06, 0.08));
  const X = x + 0.1, Y = y + 0.85, u = X * 0.64 + Y * 0.768, v = -X * 0.768 + Y * 0.64; // lápis inclinado, com o bico na folha
  const lapis = Math.max(Math.hypot(v, z - 0.34) - Math.min(0.19, 0.03 + Math.max(0, u) * 0.4), -u, u - 1.9) * 0.9;
  const d = Math.min(papel, linhas, lapis);
  return [d, d === linhas || (d === lapis && u > 0.42) ? 1 : 0];
};
const encaixe = (x, y, z) => {
  const quad = (a, b) => caixa2(Math.abs(a) - 0.6, Math.abs(b) - 0.6), disco = (a, b, r) => Math.hypot(a, b) - r;
  const esq = Math.max(Math.min(quad(x + 0.7, y), disco(x - 0.08, y, 0.25), disco(x + 0.7, y - 0.76, 0.25)), -disco(x + 0.7, y + 0.44, 0.27));
  const dir = Math.max(Math.min(quad(x - 0.7, y), disco(x - 0.7, y + 0.76, 0.25)), -disco(x - 0.08, y, 0.35), -disco(x - 0.7, y - 0.44, 0.27));
  const a = extrude(esq, z, 0.2), b = extrude(dir, z, 0.2), d = Math.min(a, b);
  return [d, d === b ? 1 : 0];
};
// Incubação: um rebento, como na segunda fase da árvore do percurso
const rebento = (x, y, z) => {
  const folhinha = (lado) => {
    const X = x * lado - 0.66, Y = y - 0.72, u = X * 0.8 + Y * 0.6, v = -X * 0.6 + Y * 0.8;
    const a = Math.hypot(u / 0.8, v / 0.4, z / 0.16), b = Math.hypot(u / 0.64, v / 0.16, z / 0.0256);
    return a * (a - 1) / Math.max(b, 1e-4);
  };
  const folhas = Math.min(folhinha(1), folhinha(-1));
  const caule = capsula(x, y, z, 0, -1, 0, 0.3, 0.13);
  const k = Math.hypot(x / 0.95, (y + 1.2) / 0.38, z / 0.6), terra = Math.max((k - 1) * 0.38, -1.2 - y);
  const d = Math.min(folhas, caule, terra);
  return [d, d === folhas ? 1 : 0];
};
const CONJUNTOS = { mesa: [bussola, engrenagem, pessoa], missao: [lupa, prancheta, carimbo], incubacao: [bussola, engrenagem], 'incubacao-etapas': [folha, lupa, rebento], fasttrack: [elos, frasco], 'fasttrack-etapas': [folha, encaixe, frasco] };

// superfície quase coberta, com pequenos intervalos, como na semente e na árvore do percurso; as maiores levam mais grãos
const N = 54000;
const GRAOS = new Map([[bussola, 14000], [engrenagem, 46000], [pessoa, 22000], [lupa, 14000], [prancheta, 54000], [carimbo, 23000], [elos, 26000], [frasco, 40000], [folha, 52000], [encaixe, 44000], [rebento, 30000]]);
const TAM = 120, GRAO_TOM = 0.12; // tamanho do grão (canvas / TAM) e variação de tom
function semear(campo, total) {
  const pos = new Float32Array(N * 3), dado = new Float32Array(N * 2); // luz, tom
  let s = 7;
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const luz = new THREE.Vector3(0.55, 0.7, 0.45).normalize(), n = new THREE.Vector3(), e = 0.004;
  const dist = (x, y, z) => campo(x, y, z)[0];
  for (let i = 0; i < total;) {
    let x = sorte() * 3.2 - 1.6, y = sorte() * 3.5 - 1.6, z = sorte() * 1.6 - 0.8, d = 0;
    for (let k = 0; k < 5; k += 1) {
      d = dist(x, y, z);
      n.set(dist(x + e, y, z) - dist(x - e, y, z), dist(x, y + e, z) - dist(x, y - e, z), dist(x, y, z + e) - dist(x, y, z - e)).normalize();
      x -= n.x * d; y -= n.y * d; z -= n.z * d;
    }
    if (Math.abs(dist(x, y, z)) > 0.02) continue;
    pos.set([x, y, z], i * 3);
    dado.set([Math.max(0, (n.dot(luz) + 0.35) / 1.35), campo(x, y, z)[1]], i * 2);
    i += 1;
  }
  for (let i = total; i < N; i += 1) { pos.copyWithin(i * 3, (i % total) * 3, (i % total) * 3 + 3); dado.copyWithin(i * 2, (i % total) * 2, (i % total) * 2 + 2); }
  return { pos: new THREE.BufferAttribute(pos, 3), dado: new THREE.BufferAttribute(dado, 2) };
}

const VERTICE = `
attribute vec3 destino;
attribute vec2 dado, dadoB;
attribute float sorte;
uniform float uM, uT, uTam;
varying float vLuz, vTom, vSorte;
void main() {
  float m = smoothstep(0., 1., clamp(uM * 1.5 - sorte * .5, 0., 1.)); // cada grão parte no seu tempo
  vec3 p = mix(position, destino, m);
  vec3 q = p * 3.1 + uT * (.7 + sorte);
  vec3 fluxo = vec3(sin(q.y) * cos(q.z * 1.3), sin(q.z) * cos(q.x * 1.3), sin(q.x) * cos(q.y * 1.3));
  p += fluxo * (.025 + .55 * sin(3.14159 * m));
  vLuz = mix(dado.x, dadoB.x, m);
  vTom = mix(dado.y, dadoB.y, step(.5, m));
  vSorte = sorte;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uTam * (.7 + .65 * sorte) * (12. / -mv.z);
}`;
const GRAO = `
uniform vec3 uEscuro, uClaro, uEscuro1, uClaro1;
uniform float uGrao;
varying float vLuz, vTom, vSorte;
void main() {
  vec2 c = gl_PointCoord * 2. - 1.;
  float r = dot(c, c);
  if (r > 1.) discard;
  float bola = max(0., dot(vec3(c.x, -c.y, sqrt(1. - r)), normalize(vec3(.5, .65, .57))));
  float t = clamp(vLuz * (.45 + .75 * bola) + (vSorte - .5) * uGrao, 0., 1.);
  gl_FragColor = vec4(mix(mix(uEscuro, uEscuro1, step(.5, vTom)), mix(uClaro, uClaro1, step(.5, vTom)), t), 1.);
  #include <colorspace_fragment>
}`;

export function criar(canvas, conjunto = 'mesa') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(19, 1, 0.1, 40);
  camera.position.z = 12;
  const formas = CONJUNTOS[conjunto].map((campo) => semear(campo, GRAOS.get(campo)));
  const geo = new THREE.BufferGeometry();
  const sorte = new Float32Array(N).map(() => Math.random());
  sorte.forEach((_, i) => { sorte[i] = sorte[i % GRAOS.get(CONJUNTOS[conjunto][0])]; }); // os sobrepostos mexem-se juntos
  geo.setAttribute('sorte', new THREE.BufferAttribute(sorte, 1));
  const copia = (a) => new THREE.BufferAttribute(a.array.slice(), a.itemSize);
  geo.setAttribute('position', copia(formas[0].pos));
  geo.setAttribute('destino', copia(formas[0].pos));
  geo.setAttribute('dado', copia(formas[0].dado));
  geo.setAttribute('dadoB', copia(formas[0].dado));
  const cor = (c) => ({ value: new THREE.Color(c) });
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTICE, fragmentShader: GRAO,
    uniforms: { uM: { value: 1 }, uT: { value: 0 }, uTam: { value: 1 }, uGrao: { value: GRAO_TOM }, uEscuro: cor('#262d3a'), uClaro: cor('#c9ced8'), uEscuro1: cor('#0a3f9e'), uClaro1: cor('#4ea3ff') },
  });
  const pontos = new THREE.Points(geo, material);
  pontos.frustumCulled = false;
  scene.add(pontos);

  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let actual = 0, visivel = true, antes = 0;
  const desenha = (ms) => {
    const t = ms / 1000, dt = Math.min(0.1, t - antes);
    antes = t;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.floor(w * dpr)) renderer.setSize(w, h, false);
    material.uniforms.uM.value = parado ? 1 : Math.min(1, material.uniforms.uM.value + dt / 0.5); // meio segundo, ao passo do objecto que desce
    material.uniforms.uT.value = parado ? 0 : t;
    material.uniforms.uTam.value = dpr * w / TAM;
    pontos.rotation.set(0.15, parado ? -0.4 : Math.sin(t * 0.6) * 0.55, 0);
    renderer.render(scene, camera);
  };
  const liga = () => renderer.setAnimationLoop(visivel && !parado ? desenha : null);
  // conta o último aviso: com a página ocupada chegam vários juntos, e o primeiro já não é verdade
  new IntersectionObserver((es) => { visivel = es.at(-1).isIntersecting; liga(); }).observe(canvas);
  liga();
  return {
    forma(i) {
      if (i !== actual) {
        // parte de onde cada grão está neste momento: trocar a meio não salta nem espera pela troca anterior
        const { position: P, destino: D, dado: L, dadoB: M } = geo.attributes, uM = material.uniforms.uM.value;
        for (let k = 0; k < N; k += 1) {
          const c = Math.min(1, Math.max(0, uM * 1.5 - sorte[k] * 0.5)), m = c * c * (3 - 2 * c);
          for (let j = 0; j < 3; j += 1) P.array[k * 3 + j] += (D.array[k * 3 + j] - P.array[k * 3 + j]) * m;
          L.array[k * 2] += (M.array[k * 2] - L.array[k * 2]) * m;
          if (m >= 0.5) L.array[k * 2 + 1] = M.array[k * 2 + 1];
        }
        D.array.set(formas[i].pos.array); M.array.set(formas[i].dado.array);
        [P, D, L, M].forEach((x) => { x.needsUpdate = true; });
        material.uniforms.uM.value = 0;
        actual = i;
      }
      if (parado) requestAnimationFrame(desenha);
    },
  };
}
