/**
 * A esteira em holograma, com as bases no formato do pórtico: tampa com nome e número, arco por onde
 * a ideia passa, túnel de vidro entre bases e funil à entrada. A câmara acompanha a ideia.
 *
 * Mundo: x ao longo da esteira, y para cima, z para o fundo.
 */
const BASE_W = 1080;
const H = 540;
const FLOOR = 450;
const K = 1.15;
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';

const clamp = (v) => Math.max(0, Math.min(1, v));

/** Ponto do mundo (já relativo à câmara) no ecrã. */
const project = (focus, x, y, z) => [focus + (x + z * 0.26) * K, FLOOR - (y + z * 0.5) * K];

/** Onde fica o botão "+" da base atual, em coordenadas do desenho. */
export const plusPoint = (focus) => project(focus, 0, 160, -70);

export function createBelt(canvas, { names, reducedMotion = false, light = true, onMove = () => {} }) {
  /** Cada cor tem uma versão para o fundo escuro e outra para o claro. */
  const t = (dark, bright) => (light ? bright : dark);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  let W = BASE_W; // cresce para a esteira chegar às duas pontas do ecrã
  let SPACING = 640;
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  const ctx = canvas.getContext('2d');
  let focus = W / 2;
  let pos = 0;
  let target = 0;
  let time = 0;
  let last = null;
  let frame = 0;
  let visible = false;
  let moving = false;

  const P = (x, y, z) => project(focus, x, y, z);

  function path(points, close = true) {
    points.forEach(([x, y, z], i) => {
      const [sx, sy] = P(x, y, z);
      if (i) ctx.lineTo(sx, sy);
      else ctx.moveTo(sx, sy);
    });
    if (close) ctx.closePath();
  }

  function shape(points, fill, stroke, width = 1.4, close = true) {
    ctx.beginPath();
    path(points, close);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  const orb = (x, y, radius, color, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(${t('255,255,255', color)},${alpha})`);
    g.addColorStop(0.3, `rgba(${color},${alpha * 0.9})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 6.29);
    ctx.fill();
  };

  const neon = (alpha = 1) => {
    ctx.shadowColor = t(`rgba(90,200,255,${alpha})`, `rgba(47,139,255,${alpha * 0.55})`);
    ctx.shadowBlur = 14 * ratio;
  };
  const calm = () => { ctx.shadowBlur = 0; };

  /* ---------- anel de partículas atrás da base ---------- */
  function halo() {
    const [cx] = P(0, 0, 0);
    const cy = 280;
    ctx.fillStyle = '#2f8bff';
    for (let layer = 0; layer < 7; layer += 1) {
      const radius = 212 + layer * 9;
      const count = 230;
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * 6.2832 + layer * 0.013 + time * 0.03;
        const wave = Math.sin(a * 7 + time * 0.9 + layer * 0.55) * 9 + Math.sin(a * 3 - time * 0.6 + layer) * 12;
        const r = radius + wave;
        ctx.globalAlpha = 0.34 + 0.55 * Math.max(0, Math.sin(a * 5 - time + layer * 0.9));
        ctx.fillRect(cx + Math.cos(a) * r * 1.12, cy + Math.sin(a) * r * 0.92, 2.3, 2.3);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- esteira ---------- */
  // as pontas da esteira ficam sempre para lá dos lados do desenho
  const ends = () => [-focus / K - 80, (W - focus) / K + 80];

  function belt() {
    const [left, right] = ends();
    shape([[left, 40, -55], [right, 40, -55], [right, 40, 55], [left, 40, 55]], t('rgba(40,100,190,0.34)', 'rgba(190,214,250,0.55)'));
    shape([[left, 24, -55], [right, 24, -55], [right, 40, -55], [left, 40, -55]], t('rgba(12,30,70,0.85)', 'rgba(176,196,230,0.95)'));
    neon();
    shape([[left, 40, -55], [right, 40, -55]], null, t('rgba(160,230,255,0.95)', 'rgba(47,139,255,0.9)'), 2.2, false);
    shape([[left, 24, -55], [right, 24, -55]], null, t('rgba(100,190,255,0.7)', 'rgba(47,139,255,0.5)'), 1.4, false);
    calm();
    shape([[left, 40, 55], [right, 40, 55]], null, t('rgba(120,200,255,0.5)', 'rgba(47,139,255,0.35)'), 1.2, false);
    const step = 60;
    const shift = (((time * 30 - pos * SPACING) % step) + step) % step;
    for (let x = left + shift; x < right; x += step) {
      shape([[x, 41, -42], [x + 22, 41, 0], [x, 41, 42]], null, t('rgba(120,215,255,0.35)', 'rgba(47,139,255,0.35)'), 1.6, false);
    }
  }

  /** Túnel de vidro entre duas bases (x0 e x1 já relativos à câmara). */
  function tunnel(x0, x1, front) {
    const z = front ? -62 : 62;
    shape([[x0, 40, z], [x1, 40, z], [x1, 132, z], [x0, 132, z]],
      front ? t('rgba(110,190,255,0.07)', 'rgba(140,190,255,0.07)') : t('rgba(70,140,230,0.09)', 'rgba(140,190,255,0.12)'), t(`rgba(150,220,255,${front ? 0.6 : 0.3})`, `rgba(47,139,255,${front ? 0.55 : 0.28})`));
    if (!front) {
      // colunas de partículas que avançam dentro do vidro
      const drift = (((time * 26 - pos * SPACING) % 44) + 44) % 44;
      let column = 0;
      for (let x = x0 + drift; x < x1 - 4; x += 44, column += 1) {
        for (let row = 0; row < 4; row += 1) {
          const [sx, sy] = P(x, 56 + row * 20 + Math.sin(time * 2 + column + row) * 5, (row % 2) * 30 - 15);
          orb(sx, sy, 6, t('90,190,255', '47,139,255'), 0.55);
        }
      }
    } else {
      shape([[x0, 132, -62], [x1, 132, -62], [x1, 132, 62], [x0, 132, 62]], t('rgba(160,220,255,0.07)', 'rgba(150,195,255,0.08)'), t('rgba(150,220,255,0.35)', 'rgba(47,139,255,0.3)'), 1);
      shape([[x0 + 40, 132, -62], [x0 + 90, 132, -62], [x0 + 150, 132, 62], [x0 + 100, 132, 62]], t('rgba(220,245,255,0.09)', 'rgba(255,255,255,0.6)'));
    }
  }

  /* ---------- base ---------- */
  function station(x, i, on) {
    const edge = t(`rgba(165,230,255,${0.55 + on * 0.4})`, `rgba(47,139,255,${0.35 + on * 0.45})`);
    const side = ctx.createLinearGradient(0, FLOOR - 220 * K, 0, FLOOR);
    side.addColorStop(0, t('rgba(70,130,215,0.92)', 'rgba(214,230,253,0.96)'));
    side.addColorStop(1, t('rgba(24,60,125,0.9)', 'rgba(166,196,244,0.96)'));
    const face = ctx.createLinearGradient(0, FLOOR - 200 * K, 0, FLOOR);
    face.addColorStop(0, t(`rgba(${on > 0.5 ? '120,185,250' : '90,150,225'},0.9)`, 'rgba(255,255,255,0.94)'));
    face.addColorStop(0.6, t('rgba(40,90,170,0.86)', 'rgba(244,249,255,0.92)'));
    face.addColorStop(1, t('rgba(60,130,225,0.55)', 'rgba(196,219,252,0.88)'));

    // luz no chão
    ctx.save();
    const [cx] = P(x, 0, 0);
    ctx.translate(cx, FLOOR + 14);
    ctx.scale(1, 0.18);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 240);
    pool.addColorStop(0, t(`rgba(90,200,255,${0.2 + on * 0.3})`, `rgba(47,139,255,${0.14 + on * 0.14})`));
    pool.addColorStop(1, t('rgba(90,200,255,0)', 'rgba(47,139,255,0)'));
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, 240, 0, 6.29);
    ctx.fill();
    ctx.restore();

    // face lateral e face da frente, com o arco aberto
    shape([[x + 130, 0, -70], [x + 130, 0, 70], [x + 130, 188, 70], [x + 130, 188, -70]], side, edge, 1);
    ctx.beginPath();
    path([[x - 130, 0, -70], [x - 130, 188, -70], [x + 130, 188, -70], [x + 130, 0, -70],
      [x + 80, 0, -70], [x + 80, 118, -70], [x + 68, 130, -70], [x - 68, 130, -70], [x - 80, 118, -70], [x - 80, 0, -70]]);
    ctx.fillStyle = face;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    neon();
    shape([[x - 80, 0, -70], [x - 80, 118, -70], [x - 68, 130, -70], [x + 68, 130, -70], [x + 80, 118, -70], [x + 80, 0, -70]],
      null, t(`rgba(190,240,255,${0.7 + on * 0.3})`, `rgba(22,112,238,${0.75 + on * 0.25})`), 4, false);

    // faixa luminosa e tampa
    shape([[x - 118, 188, -62], [x + 118, 188, -62], [x + 118, 204, -62], [x - 118, 204, -62]], t(`rgba(70,170,255,${0.65 + on * 0.35})`, `rgba(47,139,255,${0.75 + on * 0.25})`));
    calm();
    shape([[x + 134, 204, -76], [x + 134, 204, 76], [x + 134, 224, 76], [x + 134, 224, -76]], side, edge, 1);
    shape([[x - 134, 204, -76], [x + 134, 204, -76], [x + 134, 224, -76], [x - 134, 224, -76]], t('rgba(80,145,230,0.95)', 'rgba(220,234,254,0.98)'), edge, 1.2);
    neon(on);
    shape([[x - 134, 224, -76], [x + 134, 224, -76], [x + 134, 224, 76], [x - 134, 224, 76]],
      on > 0.5 ? t('rgba(205,240,255,0.95)', '#ffffff') : t('rgba(150,200,245,0.85)', 'rgba(244,249,255,0.97)'), t('rgba(230,250,255,0.95)', 'rgba(47,139,255,0.75)'), 1.6);
    calm();

    // o que está escrito na tampa, desenhado no próprio plano dela
    ctx.save();
    const [ox, oy] = P(x, 224, 0);
    ctx.transform(K, 0, -0.26 * K, 0.5 * K, ox, oy);
    ctx.strokeStyle = '#0d5fd6';
    ctx.lineWidth = 3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * 118, sy * 38);
      ctx.lineTo(sx * 118, sy * 62);
      ctx.lineTo(sx * 90, sy * 62);
      ctx.stroke();
    }
    ctx.fillStyle = '#06204a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${names[i].length > 11 ? 24 : 30}px "Manrope", system-ui, sans-serif`;
    ctx.fillText(names[i], 0, -44);
    ctx.fillStyle = '#04122f';
    ctx.fillRect(-21, -6, 42, 26);
    ctx.fillStyle = '#0d5fd6';
    ctx.font = `700 26px ${MONO}`;
    ctx.fillText(`0${i + 1}`, 0, 46);
    ctx.restore();

    // botão físico no centro da tampa (baixo, para não tapar o nome)
    const lift = 224 + on * (2 + Math.sin(time * 2.4) * 1.5);
    shape([[x - 16, lift, -10], [x + 16, lift, -10], [x + 16, lift + 8, -10], [x - 16, lift + 8, -10]], '#1d78ee', t('#cfeeff', '#0d5fd6'), 1);
    shape([[x - 16, lift + 8, -10], [x + 16, lift + 8, -10], [x + 16, lift + 8, 12], [x - 16, lift + 8, 12]], '#6fc0ff', t('#e6f8ff', '#0d5fd6'), 1);
  }

  /* ---------- a ideia, uma forma por base ---------- */
  function solid(cx, cy, cz, vertices, edges, scale, spin, color, width) {
    const points = vertices.map(([x, y, z]) => {
      const rx = x * Math.cos(spin) - z * Math.sin(spin);
      const rz = x * Math.sin(spin) + z * Math.cos(spin);
      return P(cx + rx * scale, cy + y * scale, cz + rz * scale);
    });
    ctx.beginPath();
    for (const [a, b] of edges) {
      ctx.moveTo(...points[a]);
      ctx.lineTo(...points[b]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    return points;
  }

  const PHI = 1.618;
  const ICO = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]];
  const ICO_EDGES = ICO.flatMap((a, i) => ICO.map((b, j) => [i, j, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])]))
    .filter(([i, j, d]) => i < j && d < 2.1);
  const CUBE = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
  const CUBE_EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

  function idea() {
    const y = 84 + Math.sin(time * 2) * 5;
    const [hx, hy] = P(0, y, 0);
    orb(hx, hy, 62, t('80,190,255', '90,170,255'), 0.4);
    const weight = (i) => clamp(1 - Math.abs(pos - i) * 1.5);
    const draw = (i, render) => {
      const w = weight(i);
      if (w <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = w;
      neon();
      render();
      ctx.restore();
    };
    // 01 cristal em bruto
    draw(0, () => solid(0, y, 0, ICO, ICO_EDGES, 20, time * 0.8, t('#e6faff', '#0b66e4'), 2));
    // 02 folha: o problema escrito e o protótipo esboçado
    draw(1, () => {
      shape([[-34, y - 30, 0], [30, y - 30, 0], [34, y + 34, 0], [-30, y + 34, 0]], t('rgba(200,238,255,0.8)', 'rgba(255,255,255,0.96)'), t('#ffffff', '#1670ee'), 1.5);
      for (let line = 0; line < 4; line += 1) {
        shape([[-20, y + 20 - line * 13, -1], [line === 3 ? 4 : 20, y + 20 - line * 13, -1]], null, '#1268d8', 3, false);
      }
    });
    // 03 protótipo dentro da caixa de teste
    draw(2, () => {
      solid(0, y, 0, CUBE, CUBE_EDGES, 38, time * 0.5, t('rgba(170,230,255,0.9)', 'rgba(47,139,255,0.85)'), 1.4);
      solid(0, y, 0, CUBE, CUBE_EDGES, 17, -time, t('#ffffff', '#0a3f9c'), 2.4);
      shape([[-40, y - 38 + ((time * 46) % 76), -40], [40, y - 38 + ((time * 46) % 76), -40]], null, t('#9fffd0', '#12b886'), 2, false);
    });
    // 04 produto sólido
    draw(3, () => {
      shape([[-32, y - 32, -30], [32, y - 32, -30], [32, y + 30, -30], [-32, y + 30, -30]], 'rgba(60,160,250,0.95)', t('#e6faff', '#0b4fb8'), 1.6);
      shape([[32, y - 32, -30], [32, y - 32, 30], [32, y + 30, 30], [32, y + 30, -30]], 'rgba(30,95,190,0.95)', t('#e6faff', '#0b4fb8'), 1.6);
      shape([[-32, y + 30, -30], [32, y + 30, -30], [32, y + 30, 30], [-32, y + 30, 30]], 'rgba(190,235,255,0.95)', t('#ffffff', '#0b4fb8'), 1.6);
      shape([[-14, y, -31], [-3, y - 12, -31], [17, y + 12, -31]], null, '#ffffff', 4, false);
    });
    // 05 o negócio multiplica-se
    draw(4, () => {
      solid(0, y, 0, CUBE, CUBE_EDGES, 24, time * 0.7, t('#ffffff', '#0b66e4'), 2.4);
      for (let n = 0; n < 6; n += 1) {
        const a = time * 0.7 + (n * Math.PI) / 3;
        const px = Math.cos(a) * 68;
        const py = y + Math.sin(a) * 30;
        shape([[0, y, 0], [px, py, 0]], null, t('rgba(160,230,255,0.5)', 'rgba(47,139,255,0.45)'), 1.2, false);
        solid(px, py, 0, CUBE, CUBE_EDGES, 8, -time, n % 2 ? t('#ffc08a', '#f08a3c') : t('#bfeaff', '#2f8bff'), 1.8);
      }
    });
  }

  /* ---------- entrada e saída ---------- */
  function tag(x, y, title, text, alpha) {
    if (alpha <= 0.02) return;
    const [sx, sy] = P(x, y, 0);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '500 13px "Manrope", system-ui, sans-serif';
    const width = ctx.measureText(text).width + 26;
    ctx.beginPath();
    ctx.roundRect(sx - width / 2, sy - 24, width, 48, 10);
    ctx.fillStyle = t('rgba(8,18,46,0.86)', 'rgba(255,255,255,0.95)');
    ctx.fill();
    ctx.strokeStyle = t('rgba(150,225,255,0.8)', 'rgba(47,139,255,0.45)');
    ctx.lineWidth = 1.2;
    neon();
    ctx.stroke();
    calm();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t('#e6f8ff', '#33415c');
    ctx.fillText(text, sx, sy + 10);
    ctx.fillStyle = t('#7fd6ff', '#0d5fd6');
    ctx.font = `700 12px ${MONO}`;
    ctx.fillText(title, sx, sy - 9);
    ctx.restore();
  }

  function funnel(x) {
    const ring = (y, r) => {
      const [sx, sy] = P(x, y, 0);
      ctx.beginPath();
      ctx.ellipse(sx, sy, r * K, r * K * 0.3, 0, 0, 6.29);
      return [sx, sy];
    };
    // pedestal
    shape([[x - 52, 0, -50], [x + 52, 0, -50], [x + 52, 76, -50], [x - 52, 76, -50]], t('rgba(40,90,170,0.85)', 'rgba(222,235,254,0.96)'), t('rgba(165,230,255,0.7)', 'rgba(47,139,255,0.4)'));
    shape([[x - 52, 76, -50], [x + 52, 76, -50], [x + 52, 76, 50], [x - 52, 76, 50]], t('rgba(120,185,250,0.75)', '#ffffff'), t('rgba(200,240,255,0.9)', 'rgba(47,139,255,0.45)'));
    const [bx, by] = P(x, 92, 0);
    const [tx, ty] = P(x, 150, 0);
    ctx.beginPath();
    ctx.moveTo(bx - 26, by);
    ctx.lineTo(tx - 66 * K, ty);
    ctx.lineTo(tx + 66 * K, ty);
    ctx.lineTo(bx + 26, by);
    ctx.closePath();
    ctx.fillStyle = t('rgba(170,220,255,0.4)', 'rgba(170,200,245,0.55)');
    ctx.fill();
    neon();
    ring(150, 66);
    ctx.fillStyle = t('rgba(10,30,70,0.7)', '#ffffff');
    ctx.fill();
    ctx.strokeStyle = t('#8fe6ff', '#1670ee');
    ctx.lineWidth = 4;
    ctx.stroke();
    calm();
    // pedaços de ideias a cair para o funil
    for (let n = 0; n < 16; n += 1) {
      const phase = (time * 0.35 + n / 16) % 1;
      const [sx, sy] = P(x - 90 * (1 - phase) + Math.sin(n * 7) * 14, 150 + (1 - phase) * 90 + Math.sin(n * 3) * 26, 0);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * 2 + n);
      ctx.fillStyle = `rgba(${n % 3 ? t('140,215,255', '47,139,255') : t('255,255,255', '10,45,110')},${Math.sin(phase * Math.PI)})`;
      ctx.fillRect(-4, -3, 4 + (n % 4) * 2, 6);
      ctx.restore();
    }
  }

  function draw() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const at = (i) => (i - pos) * SPACING;
    const last = names.length - 1;
    const near = (i) => Math.abs(i - pos) < 1.7;

    if (light) halo();
    belt();
    // o vidro é contínuo, só interrompido por onde estão as bases
    const [left, right] = ends();
    const spans = [];
    for (let i = -1; i <= last; i += 1) {
      const a = Math.max(left, i < 0 ? left : at(i) + 134);
      const b = Math.min(right, i === last ? right : at(i + 1) - 134);
      if (b > a) spans.push([a, b]);
    }
    for (const [a, b] of spans) tunnel(a, b, false);
    idea();
    for (const [a, b] of spans) tunnel(a, b, true);
    for (let i = 0; i <= last; i += 1) if (near(i)) station(at(i), i, clamp(1 - Math.abs(pos - i) * 1.6));

    const start = clamp(1 - pos * 1.6);
    if (near(0)) funnel(at(0) - 215);
    tag(at(0) - 205, 238, 'INÍCIO', 'As ideias entram aqui', start);
    tag(at(last) + 220, 120, 'SAÍDA', 'Negócio a crescer', clamp(1 - (last - pos) * 1.6));
  }

  function notify() {
    const next = Math.abs(target - pos) > 0.06;
    if (next !== moving) {
      moving = next;
      onMove(moving);
    }
  }

  function loop(now) {
    const dt = last === null ? 0.016 : Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    pos += (target - pos) * Math.min(1, dt * 2.6);
    notify();
    draw();
    frame = requestAnimationFrame(loop);
  }

  const sync = () => {
    cancelAnimationFrame(frame);
    last = null;
    if (reducedMotion) {
      pos = target;
      notify();
      draw();
    } else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  document.fonts?.ready.then(() => draw());

  return {
    set(index) {
      target = index;
      if (reducedMotion) sync();
      else notify();
    },
    /** Onde, na largura do desenho, fica a base atual. */
    frame(x, width = BASE_W) {
      W = width;
      focus = x + (width - BASE_W) / 2;
      // as outras bases ficam sempre fora do ecrã: vê-se uma de cada vez
      SPACING = Math.max(640, (Math.max(focus, W - focus) + 230) / K);
      canvas.width = W * ratio;
      canvas.height = H * ratio;
      draw();
    },
  };
}
