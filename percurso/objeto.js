/**
 * O objeto 3D como volume de partículas: cada forma é um campo de distância (calculado na placa
 * gráfica) e dezenas de milhares de grãos são puxados para a sua superfície, com um leve
 * fervilhar. A sombra de cada grão vem da inclinação da superfície onde assenta.
 */
import * as THREE from 'three';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';

// as seis etapas da mesma árvore: devolvem (distância à superfície, tom 0 madeira e chão / 1 destaque)
const FORMAS = `
uniform int uK;
uniform float uM;
float dono; // cada grão tem um número: decide se é chão, madeira ou folhagem
vec2 junta(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
float bola(vec3 p, vec3 c, float r) { return length(p - c) - r; }
// ramo ou raiz: grosso numa ponta e fino na outra
float ramo(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(ra, rb, h); }
float oval(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, 1e-4); }
mat2 roda(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
float folha(vec3 p, vec3 c, float ang, float comp) { vec3 q = p - c; q.xy = roda(-ang) * q.xy; q.yz = roda(.45) * q.yz; return oval(q, vec3(comp, comp * .5, .09)); }
float copa(vec3 p, vec3 c, vec3 r) { vec3 q = p - c; return oval(q, r) - .07 * sin(q.x * 11.) * sin(q.y * 12.) * sin(q.z * 11.); }
float aroChao(vec3 p, float R) { return length(vec2(length(p.xz) - R, p.y + 1.85)) - .025; }
float chao(vec3 p) { return min(aroChao(p, 1.35), aroChao(p, 1.95)); }

vec2 semente(vec3 p) {
  vec3 q = p - vec3(0., -.55, 0.);
  q.xy = roda(.5) * q.xy;
  vec3 r = vec3(.72, 1.05, .66) * (1. - .12 * clamp(q.y, 0., 1.));
  if (dono < .3) return vec2(max(oval(q, r) - .03, abs(q.x - .12 * sin(q.y * 2.6)) - .07), 1.); // o veio azul
  return vec2(oval(q, r), 0.);
}
vec2 germinar(vec3 p) {
  vec3 q = p - vec3(0., -.7, 0.);
  if (dono < .24) { // o rebento que sai
    float d = ramo(p, vec3(0., -.35, 0.), vec3(.12, .45, 0.), .13, .09);
    d = min(d, ramo(p, vec3(.12, .45, 0.), vec3(-.12, .85, .05), .09, .07));
    return vec2(min(d, bola(p, vec3(-.16, .9, .06), .17)), 1.);
  }
  if (dono < .5) { // raízes
    float d = ramo(p, vec3(0., -1., 0.), vec3(.1, -2.25, 0.), .14, .03);
    d = min(d, ramo(p, vec3(-.1, -1., 0.), vec3(-1.05, -1.85, .25), .11, .03));
    d = min(d, ramo(p, vec3(.1, -1., 0.), vec3(1.1, -1.75, -.2), .11, .03));
    d = min(d, ramo(p, vec3(-.5, -1.4, .1), vec3(-.6, -2.1, .2), .07, .02));
    return vec2(min(d, ramo(p, vec3(.55, -1.38, -.1), vec3(.75, -2.05, -.1), .07, .02)), 0.);
  }
  // as duas metades da semente
  vec3 a = q - vec3(-.28, 0., 0.), b = q - vec3(.28, 0., 0.);
  a.xy = roda(-.42) * a.xy; b.xy = roda(.42) * b.xy;
  return vec2(min(max(oval(a, vec3(.46, .68, .52)), a.x), max(oval(b, vec3(.46, .68, .52)), -b.x)), 0.);
}
vec2 broto(vec3 p) {
  if (dono < .1) return vec2(chao(p), 0.);
  if (dono < .68) return vec2(min(folha(p, vec3(-.72, .72, 0.), -.45, .82), folha(p, vec3(.8, .98, 0.), .5, .9)), 1.);
  if (dono < .86) return vec2(oval(p - vec3(0., -1.82, 0.), vec3(.75, .18, .6)), 0.); // o montículo, cheio por dentro
  float d = ramo(p, vec3(0., -1.85, 0.), vec3(-.06, -.6, 0.), .17, .13);
  d = min(d, ramo(p, vec3(-.06, -.6, 0.), vec3(.05, .55, 0.), .13, .09));
  return vec2(d, 0.);
}
vec2 muda(vec3 p) {
  if (dono < .1) return vec2(chao(p), 0.);
  if (dono < .6) {
    float d = min(folha(p, vec3(-1.15, .15, .05), -.3, .45), folha(p, vec3(1.2, .5, 0.), .35, .48));
    d = min(d, min(folha(p, vec3(-.85, 1.1, -.1), -.75, .46), folha(p, vec3(.75, 1.38, .1), .8, .46)));
    d = min(d, min(folha(p, vec3(-.2, 1.75, 0.), 1.9, .5), folha(p, vec3(.28, 1.8, .1), 1.05, .46)));
    return vec2(min(d, min(folha(p, vec3(-.65, .38, .3), .35, .36), folha(p, vec3(.62, .82, -.3), -.35, .36))), 1.);
  }
  float d = ramo(p, vec3(0., -1.85, 0.), vec3(0., .2, 0.), .22, .14);
  d = min(d, ramo(p, vec3(0., .2, 0.), vec3(0., 1.45, 0.), .14, .06));
  d = min(d, ramo(p, vec3(0., -.55, 0.), vec3(-.9, .1, 0.), .1, .045));
  d = min(d, ramo(p, vec3(0., -.15, 0.), vec3(.95, .45, 0.), .1, .045));
  d = min(d, ramo(p, vec3(0., .45, 0.), vec3(-.65, 1.02, -.1), .085, .04));
  return vec2(min(d, ramo(p, vec3(0., .75, 0.), vec3(.55, 1.28, .1), .085, .04)), 0.);
}
vec2 arvore(vec3 p) {
  if (dono < .09) return vec2(chao(p), 0.);
  if (dono < .66) {
    float d = min(copa(p, vec3(-1.1, .55, 0.), vec3(.68, .52, .6)), copa(p, vec3(1.15, .75, 0.), vec3(.7, .55, .6)));
    d = min(d, min(copa(p, vec3(-.55, 1.4, .1), vec3(.7, .55, .62)), copa(p, vec3(.55, 1.55, -.1), vec3(.68, .52, .6))));
    return vec2(min(d, copa(p, vec3(0., .95, .35), vec3(.62, .5, .55))), 1.);
  }
  float d = ramo(p, vec3(0., -1.85, 0.), vec3(0., -.1, 0.), .38, .25);
  d = min(d, ramo(p, vec3(0., -.3, 0.), vec3(-1., .5, 0.), .18, .08));
  d = min(d, ramo(p, vec3(0., -.15, 0.), vec3(1.05, .65, 0.), .18, .08));
  d = min(d, ramo(p, vec3(0., -.1, 0.), vec3(-.4, 1.2, .1), .16, .07));
  d = min(d, ramo(p, vec3(0., -.1, 0.), vec3(.45, 1.35, -.1), .16, .07));
  d = min(d, ramo(p, vec3(0., -1.65, 0.), vec3(-.8, -1.88, .2), .2, .05));
  return vec2(min(d, ramo(p, vec3(0., -1.65, 0.), vec3(.82, -1.88, -.15), .2, .05)), 0.);
}
const vec3 MUCUAS[8] = vec3[8](vec3(-2.05, .35, .15), vec3(-1.55, .12, .4), vec3(-1.02, -.1, .5), vec3(-.52, .88, .65), vec3(.55, .95, .65), vec3(1.08, -.05, .5), vec3(1.6, .18, .4), vec3(2.12, .45, .15));
vec2 imbondeiro(vec3 p) {
  if (dono < .08) return vec2(chao(p), 0.);
  if (dono < .42) { // copa no alto dos ramos
    float d = min(copa(p, vec3(-1.75, 1.05, 0.), vec3(.6, .38, .5)), copa(p, vec3(1.8, 1.15, 0.), vec3(.6, .38, .5)));
    d = min(d, min(copa(p, vec3(-.9, 1.8, .1), vec3(.6, .4, .5)), copa(p, vec3(.95, 1.9, -.1), vec3(.6, .4, .5))));
    return vec2(min(d, copa(p, vec3(.05, 2.1, .1), vec3(.58, .4, .5))), 1.);
  }
  if (dono < .54) { // múcuas penduradas, cada uma com o seu pé
    float d = 9.;
    for (int j = 0; j < 8; j++) {
      d = min(d, oval(p - MUCUAS[j], vec3(.14, .27, .14)));
      d = min(d, ramo(p, MUCUAS[j] + vec3(0., .25, 0.), MUCUAS[j] + vec3(0., .65, 0.), .03, .03));
    }
    return vec2(d, 1.);
  }
  // tronco largo, com a barriga e os vincos do imbondeiro
  float t = clamp((p.y + 1.85) / 2.35, 0., 1.);
  float largo = mix(.82, .46, t) + .13 * sin(t * 3.14159) + .035 * sin(atan(p.z, p.x) * 11.);
  float d = max(max((length(p.xz) - largo) * .85, -1.85 - p.y), p.y - .5);
  d = min(d, ramo(p, vec3(-.2, .3, 0.), vec3(-1.65, .98, 0.), .26, .09));
  d = min(d, ramo(p, vec3(.2, .3, 0.), vec3(1.7, 1.08, 0.), .26, .09));
  d = min(d, ramo(p, vec3(-.15, .4, 0.), vec3(-.85, 1.7, .1), .24, .08));
  d = min(d, ramo(p, vec3(.15, .4, 0.), vec3(.9, 1.78, -.1), .24, .08));
  d = min(d, ramo(p, vec3(0., .4, 0.), vec3(.05, 1.98, .1), .24, .08));
  d = min(d, ramo(p, vec3(-.4, -1.55, .2), vec3(-1.2, -1.9, .45), .27, .06));
  return vec2(min(d, ramo(p, vec3(.4, -1.55, .1), vec3(1.25, -1.9, .2), .27, .06)), 0.);
}
// copas e frutos: grãos com lugar próprio dentro da peça
bool fruto(int i) { return i == 5 && dono >= .42 && dono < .54; }
bool folhagem(int i) { return (i == 2 && dono >= .68 && dono < .86) || (i == 4 && dono >= .09 && dono < .66) || (i == 5 && dono >= .08 && dono < .54); }
vec3 lar(int i, vec4 casa) {
  if (!folhagem(i)) return casa.xyz;
  vec3 u = casa.xyz / vec3(2.5, 2.5, 1.75); // ponto ao acaso numa bola de raio 1
  if (i == 2) return vec3(0., -1.82, 0.) + u * vec3(.75, .18, .6);
  if (i == 5 && dono >= .42) {
    int f = int(mod(floor(casa.w * 7919.), 9.));
    vec3 m = MUCUAS[int(mod(floor(casa.w * 3571.), 8.))];
    return f > 0 ? m + normalize(u) * vec3(.14, .27, .14) : m + vec3(0., .45, 0.) + u * vec3(.02, .2, .02); // quase todos na casca do fruto, alguns no pé
  }
  int n = int(mod(floor(casa.w * 997.), 5.));
  vec3 c, r;
  if (i == 4) {
    c = n == 0 ? vec3(-1.1, .55, 0.) : n == 1 ? vec3(1.15, .75, 0.) : n == 2 ? vec3(-.55, 1.4, .1) : n == 3 ? vec3(.55, 1.55, -.1) : vec3(0., .95, .35);
    r = vec3(.68, .54, .6);
  } else {
    c = n == 0 ? vec3(-1.75, 1.05, 0.) : n == 1 ? vec3(1.8, 1.15, 0.) : n == 2 ? vec3(-.9, 1.8, .1) : n == 3 ? vec3(.95, 1.9, -.1) : vec3(.05, 2.1, .1);
    r = vec3(.6, .39, .5);
  }
  return c + u * r;
}
vec2 forma(int i, vec3 p) {
  if (i == 0) return semente(p);
  if (i == 1) return germinar(p);
  if (i == 2) return broto(p);
  if (i == 3) return muda(p);
  if (i == 4) return arvore(p);
  return imbondeiro(p);
}
// entre duas fases o próprio volume transforma-se, e os grãos seguem-no
vec2 campo(vec3 p) {
  if (uM <= 0.) return forma(uK, p);
  if (uM >= 1.) return forma(uK + 1, p);
  vec2 a = forma(uK, p), b = forma(uK + 1, p);
  return vec2(mix(a.x, b.x, uM), uM < .5 ? a.y : b.y);
}`;

// velocidade: xyz, w = tom
const MOVER = `
uniform sampler2D tCasa;
uniform float uT, uDt, uAgita;
${FORMAS}
void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec3 p = texture2D(tPos, uv).xyz, v = texture2D(tVel, uv).xyz;
  vec4 casa = texture2D(tCasa, uv);
  dono = casa.w;
  vec2 d = campo(p);
  const vec2 e = vec2(1., -1.);
  vec3 g = normalize(e.xyy * campo(p + e.xyy * .02).x + e.yyx * campo(p + e.yyx * .02).x + e.yxy * campo(p + e.yxy * .02).x + e.xxx * campo(p + e.xxx * .02).x + 1e-6);
  // de fora são puxados para a superfície; todos têm um lugar de origem e fervilham um pouco
  float fora = clamp(d.x, 0., .6);
  float preso = mix(fruto(uK) ? 1. : 0., fruto(min(uK + 1, 5)) ? 1. : 0., uM); // os frutos vão direitos ao seu lugar
  v -= g * (fora * .05 + step(.01, d.x) * .0012) * (1. - preso) * uDt;
  vec3 meu = mix(lar(uK, casa), lar(min(uK + 1, 5), casa), uM);
  float firme = mix(folhagem(uK) ? 1. : 0., folhagem(min(uK + 1, 5)) ? 1. : 0., uM);
  v += (meu - p) * mix(mix(.0011 * (.6 + casa.w), .006, firme), .02, preso) * uDt;
  vec3 q = p * 5.3 + uT * (.8 + casa.w);
  v += vec3(sin(q.y) * cos(q.z * 1.3), sin(q.z) * cos(q.x * 1.3), sin(q.x) * cos(q.y * 1.3)) * (.00065 * (1. - .75 * preso) + .0028 * uAgita) * uDt;
  v *= pow(.88, uDt);
  gl_FragColor = vec4(v, d.y);
}`;

// posição: xyz, w = luz
const ANDAR = `
uniform float uDt;
uniform sampler2D tCasa;
${FORMAS}
void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 p = texture2D(tPos, uv);
  dono = texture2D(tCasa, uv).w;
  p.xyz += texture2D(tVel, uv).xyz * uDt;
  const vec2 e = vec2(1., -1.);
  float d = campo(p.xyz).x;
  vec3 g = normalize(e.xyy * campo(p.xyz + e.xyy * .03).x + e.yyx * campo(p.xyz + e.yyx * .03).x + e.yxy * campo(p.xyz + e.yxy * .03).x + e.xxx * campo(p.xyz + e.xxx * .03).x + 1e-6);
  float difusa = max(0., (dot(normalize(vec3(.55, .7, .45)), g) + .35) / 1.35) + max(0., -dot(normalize(vec3(.55, .7, .45)), g)) * .08;
  float dentro = folhagem(uM < .5 ? uK : uK + 1) ? .65 : .2; // as copas não escurecem tanto por dentro
  float luz = mix(difusa * dentro, difusa, smoothstep(-.12, -.01, d)); // os grãos de dentro ficam na sombra
  gl_FragColor = vec4(p.xyz, mix(p.w, luz, .25));
}`;

const VERTICE = `
uniform sampler2D tPos, tVel;
uniform float uTam;
attribute vec2 lugar;
varying float vLuz, vTom, vSorte;
void main() {
  vec4 p = texture2D(tPos, lugar);
  vTom = texture2D(tVel, lugar).w;
  vLuz = p.w;
  vSorte = fract(lugar.x * 91.7 + lugar.y * 47.3);
  vec4 mv = modelViewMatrix * vec4(p.xyz, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uTam * (.7 + .65 * vSorte) * (12. / -mv.z);
}`;

const GRAO = `
uniform vec3 uEscuro, uClaro, uEscuro1, uClaro1;
varying float vLuz, vTom, vSorte;
void main() {
  vec2 c = gl_PointCoord * 2. - 1.;
  float r = dot(c, c);
  if (r > 1.) discard;
  // cada grão é uma bolinha iluminada de cima e da direita
  vec3 n = vec3(c.x, -c.y, sqrt(1. - r));
  float bola = max(0., dot(n, normalize(vec3(.5, .65, .57))));
  float t = clamp(vLuz * (.45 + .75 * bola) + (vSorte - .5) * .12, 0., 1.);
  gl_FragColor = vec4(mix(mix(uEscuro, uEscuro1, step(.5, vTom)), mix(uClaro, uClaro1, step(.5, vTom)), t), 1.);
  #include <colorspace_fragment>
}`;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function criarObjeto(canvas, fases, lados) {
  const leve = window.__nivel === 'leve';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !leve, alpha: true });
  let dpr = leve ? 1 : Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 12;

  // 100 mil grãos no telemóvel, 296 mil no computador; no modo leve (placa gráfica modesta), 50 a 65 mil
  const LADO = leve ? (innerWidth <= 900 ? 224 : 256) : innerWidth <= 900 ? 320 : 544;
  const N = LADO * LADO;
  const gpu = new GPUComputationRenderer(LADO, LADO, renderer);
  const pos0 = gpu.createTexture(), vel0 = gpu.createTexture(), casa = gpu.createTexture();
  let semente = 11;
  const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
  for (let i = 0; i < N; i += 1) {
    // lugar de origem ao acaso numa bola à volta da forma
    const y = sorte() * 2 - 1, a = sorte() * Math.PI * 2, s = Math.sqrt(1 - y * y), r = 2.5 * Math.cbrt(sorte());
    casa.image.data.set([Math.cos(a) * s * r, y * r, Math.sin(a) * s * r * 0.7, sorte()], i * 4);
    pos0.image.data.set([Math.cos(a) * s * r, y * r, Math.sin(a) * s * r * 0.7, 0.5], i * 4);
  }
  const varVel = gpu.addVariable('tVel', MOVER, vel0);
  const varPos = gpu.addVariable('tPos', ANDAR, pos0);
  for (const v of [varVel, varPos]) gpu.setVariableDependencies(v, [varVel, varPos]);
  const comum = { uK: { value: 0 }, uM: { value: 0 }, uDt: { value: 1 } };
  Object.assign(varVel.material.uniforms, comum, { tCasa: { value: casa }, uT: { value: 0 }, uAgita: { value: 0 } });
  Object.assign(varPos.material.uniforms, comum, { tCasa: { value: casa } });
  const erro = gpu.init();
  if (erro) throw new Error(erro);

  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const lugar = new Float32Array(N * 2);
  for (let i = 0; i < N; i += 1) lugar.set([((i % LADO) + 0.5) / LADO, (Math.floor(i / LADO) + 0.5) / LADO], i * 2);
  geometria.setAttribute('lugar', new THREE.BufferAttribute(lugar, 2));
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTICE, fragmentShader: GRAO,
    uniforms: { tPos: { value: null }, tVel: { value: null }, uTam: { value: 3 }, uEscuro: { value: new THREE.Color() }, uClaro: { value: new THREE.Color() }, uEscuro1: { value: new THREE.Color() }, uClaro1: { value: new THREE.Color() } },
  });
  const pontos = new THREE.Points(geometria, material);
  pontos.frustumCulled = false;
  const grupo = new THREE.Group();
  grupo.add(pontos);
  scene.add(grupo);

  // sobre fundo claro os grãos são cinzentos com destaques azuis (ar mais sério); sobre o azul forte, do azulado ao branco
  const cor = (c) => new THREE.Color(c);
  const tons = fases.map((f) => (f.tinta === '#ffffff'
    ? [cor('#2b4a94'), cor('#f4f8ff'), cor('#2f8fe8'), cor('#a6ecff')]
    // os destaques são sempre no azul da marca
    : [cor('#262d3a'), cor('#c9ced8'), cor('#0a3f9e'), cor('#4ea3ff')]));
  const NOMES = ['uEscuro', 'uClaro', 'uEscuro1', 'uClaro1'];

  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rato = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { rato.x = e.clientX / innerWidth - 0.5; rato.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  const passo = () => gpu.compute();
  let W = 0, H = 0, antes = null, aquecer = 90;
  // qualidade adaptativa: se o computador não aguenta ~36 imagens por segundo, desenha-se um pouco menos
  // (resolução e quantidade de grãos), sem mudar a forma, as cores nem o movimento. Nunca volta a subir.
  let nivel = 0, soma = 0, amostras = 0, ignorar = 40, compensa = leve ? 1.6 : 1, quadros = 0, desistiu = false;
  const afinar = () => {
    nivel += 1;
    dpr = Math.min(dpr, nivel === 1 ? 1.25 : 1);
    renderer.setPixelRatio(dpr);
    W = 0; // força o redimensionamento
    const parte = nivel === 1 ? 0.72 : 0.48;
    geometria.setDrawRange(0, Math.floor(N * parte));
    compensa = (leve ? 1.6 : 1) / Math.sqrt(parte); // grãos um pouco maiores para a mancha não ficar rala
  };
  return (tempo, k, m, u) => {
    if (desistiu) return;
    if (antes !== null && nivel >= 2 && ignorar <= 0) {
      // nem no mínimo aguenta (menos de ~8 imagens por segundo): tira-se o 3D e ficam os textos
      const d = tempo - antes;
      if (d > 0 && d < 1) { soma += d; amostras += 1; }
      if (amostras >= 20) { if (soma / amostras > 0.12) { desistiu = true; canvas.style.display = 'none'; renderer.dispose(); renderer.forceContextLoss(); return; } soma = 0; amostras = 0; }
    } else if (antes !== null && nivel >= 2) ignorar -= 1;
    if (antes !== null && nivel < 2) {
      const d = tempo - antes;
      if (d > 0 && d < 0.25) {
        if (ignorar > 0) ignorar -= 1;
        else { soma += d; amostras += 1; }
        if (amostras >= 45) { if (soma / amostras > 0.028) { afinar(); ignorar = 20; } soma = 0; amostras = 0; }
      }
    }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== W || h !== H) {
      W = w; H = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const t = parado ? 0 : tempo;
    const dt = antes === null ? 1 : clamp((tempo - antes) * 60, 0.2, 1.6);
    antes = tempo;
    comum.uK.value = k;
    comum.uM.value = m * m * (3 - 2 * m);
    comum.uDt.value = dt;
    varVel.material.uniforms.uT.value = t;
    varVel.material.uniforms.uAgita.value = parado ? 0 : Math.sin(Math.PI * m); // fervilham mais na transformação
    // chegam já montados: os 90 passos de aquecimento repartem-se por vários quadros, para não travar de uma vez
    if (aquecer > 0) { const n = Math.min(aquecer, leve ? 3 : 6); for (let i = 0; i < n; i += 1) passo(); aquecer -= n; if (aquecer > 0) return; }
    // quando o computador não acompanha, o cálculo dos grãos faz-se só a cada 2 ou 3 quadros (o que mais pesa)
    quadros += 1;
    if (quadros % (nivel + 1) === 0) { comum.uDt.value = Math.min(dt * (nivel + 1), 2.5); passo(); }
    material.uniforms.tPos.value = gpu.getCurrentRenderTarget(varPos).texture;
    material.uniforms.tVel.value = gpu.getCurrentRenderTarget(varVel).texture;
    NOMES.forEach((nome, i) => material.uniforms[nome].value.copy(tons[k][i]).lerp(tons[k + 1][i], clamp((m - 0.2) / 0.6)));

    // posição: atravessa de um lado para o outro enquanto muda de forma
    const meiaAltura = Math.tan(THREE.MathUtils.degToRad(15)) * camera.position.z;
    const meiaLargura = meiaAltura * camera.aspect;
    const estreito = W <= 900; // o mesmo limite do CSS, com o texto em baixo
    // um só movimento contínuo: um vaivém em curva, direita nas fases pares e esquerda nas ímpares
    const onda = Math.cos(Math.PI * u), vai = Math.sin(Math.PI * u);
    const x = estreito ? onda * meiaLargura * 0.12 : onda * meiaLargura * 0.46;
    const desce = -Math.abs(vai) * (estreito ? 0.55 : 0.15); // mergulha um pouco a meio da travessia
    const escala = estreito ? Math.min(0.62, meiaLargura / 2.7) : Math.min(1, meiaLargura / 5.2);
    grupo.position.set(x, (estreito ? meiaAltura * 0.4 + desce * 0.5 : 1.0 - 0.65 * clamp((u - 2.5) / 2.5) + desce) + Math.sin(t * 0.9) * 0.07, Math.abs(vai) * 0.7);
    grupo.scale.setScalar(escala);
    material.uniforms.uTam.value = dpr * 1.55 * compensa * escala * Math.min(1.15, H / 750);

    // a árvore só balança de leve, um pouco inclinada para se verem os anéis do chão
    rato.sx += (rato.x - rato.sx) * 0.05;
    rato.sy += (rato.y - rato.sy) * 0.05;
    grupo.rotation.set(
      0.14 + rato.sy * 0.2,
      -onda * 0.28 + Math.sin(t * 0.4) * 0.3 + rato.sx * 0.5, // vira-se para o lado do texto
      vai * 0.06,
    );
    renderer.render(scene, camera);
  };
}
