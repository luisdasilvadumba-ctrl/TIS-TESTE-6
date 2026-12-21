/**
 * 3D leve para computadores fracos: as seis formas como nuvens de 40 mil pontos já calculadas,
 * (assets/percurso-pontos). Não há simulação nem partículas a fervilhar: a placa gráfica só roda
 * pontos parados, numa única passagem. Sem bibliotecas.
 */
const N = 40000;
const COPIAS = 6; // cada ponto é desenhado seis vezes, um nada ao lado: grão fino e forma cheia, sem descarregar mais
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const VERTICE = `
attribute vec3 aDe, aPara;
attribute vec2 iDe, iPara; // luz e tom (madeira ou destaque)
attribute float sorte;
uniform float uM, uTam, uAspecto, uEscala, uCopia;
uniform vec3 uPos, uRot;
varying float vLuz, vTom, vSorte;
void main() {
  vec3 p = mix(aDe, aPara, uM) * 4.096; // os inteiros vêm divididos por 32767
  if (uCopia > 0.) p += (fract(sin(sorte * vec3(127.1, 311.7, 74.7) + uCopia * vec3(1.7, 3.1, 5.3)) * 437.585) - .5) * .045;
  p *= uEscala;
  vec3 c = cos(uRot), s = sin(uRot);
  p.xy = vec2(c.z * p.x - s.z * p.y, s.z * p.x + c.z * p.y);
  p.xz = vec2(c.y * p.x + s.y * p.z, -s.y * p.x + c.y * p.z);
  p.yz = vec2(c.x * p.y - s.x * p.z, s.x * p.y + c.x * p.z);
  p += uPos;
  float z = p.z - 12., f = 3.732; // câmara: 30 graus, a 12 de distância
  gl_Position = vec4(p.x * f / uAspecto, p.y * f, -1.0033 * z - .2003, -z);
  gl_PointSize = uTam * (.7 + .65 * sorte) * (12. / -z);
  vLuz = max(mix(iDe.x, iPara.x, uM), .32); // os grãos de dentro não fazem manchas escuras
  vTom = uM < .5 ? iDe.y : iPara.y;
  vSorte = sorte;
}`;

const GRAO = `
precision mediump float;
uniform vec3 uEscuro, uClaro, uEscuro1, uClaro1;
varying float vLuz, vTom, vSorte;
void main() {
  vec2 c = gl_PointCoord * 2. - 1.;
  float r = dot(c, c);
  if (r > 1.) discard;
  vec3 n = vec3(c.x, -c.y, sqrt(1. - r));
  float bola = max(0., dot(n, normalize(vec3(.5, .65, .57))));
  float t = clamp(vLuz * (.45 + .75 * bola) + (vSorte - .5) * .12, 0., 1.);
  vec3 cor = mix(mix(uEscuro, uEscuro1, step(.5, vTom)), mix(uClaro, uClaro1, step(.5, vTom)), t);
  gl_FragColor = vec4(pow(cor, vec3(1. / 2.2)), 1.);
}`;

const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

export function criarPontos(canvas, fases) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  const programa = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, GRAO]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  gl.useProgram(programa);
  gl.enable(gl.DEPTH_TEST);
  const u = Object.fromEntries(['uM', 'uCopia', 'uTam', 'uAspecto', 'uEscala', 'uPos', 'uRot', 'uEscuro', 'uClaro', 'uEscuro1', 'uClaro1'].map((n) => [n, gl.getUniformLocation(programa, n)]));
  const a = Object.fromEntries(['aDe', 'aPara', 'iDe', 'iPara', 'sorte'].map((n) => [n, gl.getAttribLocation(programa, n)]));
  Object.values(a).forEach((l) => gl.enableVertexAttribArray(l));

  const sorte = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sorte);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(N).map((_, i) => (i * 0.6180339) % 1), gl.STATIC_DRAW);
  gl.vertexAttribPointer(a.sorte, 1, gl.FLOAT, false, 0, 0);

  const formas = [];
  fases.forEach(async (_, i) => {
    const r = await fetch(`assets/percurso-pontos/fase-${i}.bin`);
    if (!r.ok) return console.error('[percurso] forma em falta:', r.url);
    const dados = await r.arrayBuffer();
    formas[i] = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, formas[i]);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
  });
  const ligar = (buffer, pos, info) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(pos, 3, gl.SHORT, true, 8, 0);
    gl.vertexAttribPointer(info, 2, gl.UNSIGNED_BYTE, true, 8, 6);
  };

  // as mesmas cores do 3D completo
  const tons = fases.map((f) => (f.tinta === '#ffffff'
    ? ['#2b4a94', '#f4f8ff', '#2f8fe8', '#a6ecff']
    : ['#262d3a', '#c9ced8', '#0a3f9e', '#4ea3ff']).map(linear));
  const NOMES = ['uEscuro', 'uClaro', 'uEscuro1', 'uClaro1'];

  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rato = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { rato.x = e.clientX / innerWidth - 0.5; rato.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  const meiaAltura = 12 * Math.tan(Math.PI / 12);

  return (tempo, k, m, u_) => {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H || !formas[k] || !formas[k + 1]) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const t = parado ? 0 : tempo;
    const meiaLargura = meiaAltura * (W / H);
    const estreito = W <= 900;
    const onda = Math.cos(Math.PI * u_), vai = Math.sin(Math.PI * u_);
    const x = onda * meiaLargura * (estreito ? 0.12 : 0.46);
    const desce = -Math.abs(vai) * (estreito ? 0.55 : 0.15);
    const escala = estreito ? Math.min(0.62, meiaLargura / 2.7) : Math.min(1, meiaLargura / 5.2);
    const y = (estreito ? meiaAltura * 0.4 + desce * 0.5 : 1.0 - 0.65 * clamp((u_ - 2.5) / 2.5) + desce) + Math.sin(t * 0.9) * 0.07;
    rato.sx += (rato.x - rato.sx) * 0.05;
    rato.sy += (rato.y - rato.sy) * 0.05;
    gl.uniform1f(u.uM, m * m * (3 - 2 * m));
    gl.uniform1f(u.uAspecto, W / H);
    gl.uniform1f(u.uEscala, escala);
    gl.uniform3f(u.uPos, x, y, Math.abs(vai) * 0.7);
    gl.uniform3f(u.uRot, 0.14 + rato.sy * 0.2, -onda * 0.28 + Math.sin(t * 0.4) * 0.45 + rato.sx * 0.5, vai * 0.06);
    gl.uniform1f(u.uTam, dpr * 1.55 * 1.55 * escala * Math.min(1.15, H / 750));
    NOMES.forEach((nome, i) => {
      const s = clamp((m - 0.2) / 0.6);
      gl.uniform3fv(u[nome], tons[k][i].map((v, c) => v + (tons[k + 1][i][c] - v) * s));
    });
    ligar(formas[k], a.aDe, a.iDe);
    ligar(formas[k + 1], a.aPara, a.iPara);
    for (let c = 0; c < COPIAS; c += 1) {
      gl.uniform1f(u.uCopia, c);
      gl.drawArrays(gl.POINTS, 0, N);
    }
  };
}
