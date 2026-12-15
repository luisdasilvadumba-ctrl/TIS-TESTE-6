/**
 * A ideia como organismo, em holograma: semente → raízes → tronco → frutos → floresta.
 * Um só valor contínuo (`growth`, 0 a 4) descreve o crescimento, por isso passar de fase
 * é ver a mesma planta a crescer (ou a recolher, quando se volta atrás).
 */
const W = 1080;
const H = 540;
const CX = W / 2;
const GROUND = 396;

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => v * v * (3 - 2 * v);

/** Aleatório repetível: a árvore é sempre a mesma. */
function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Árvore binária (com um terceiro ramo ocasional) descrita por ângulos relativos. */
function branch(rand, depth, max, length, spread) {
  const node = { depth, length, children: [], phase: rand() * 6.28 };
  if (depth < max) {
    const turns = [-spread * (0.7 + rand() * 0.6), spread * (0.7 + rand() * 0.6)];
    if (depth > 0 && depth < 3 && rand() > 0.5) turns.push((rand() - 0.5) * 0.3);
    for (const turn of turns) {
      const child = branch(rand, depth + 1, max, length * (0.72 + rand() * 0.1), spread);
      child.turn = turn;
      node.children.push(child);
    }
  }
  return node;
}

const TRUNK = branch(random(11), 0, 6, 82, 0.46);
const ROOTS = [-1.05, -0.35, 0.3, 1.0].map((angle, i) => ({ angle, tree: branch(random(31 + i * 7), 0, 3, 36, 0.5) }));
const FOREST = [[-215, 0.5, 3], [225, 0.54, 5], [-345, 0.38, 8], [352, 0.4, 13], [-450, 0.28, 17], [462, 0.27, 19]]
  .map(([dx, scale, seed]) => ({ x: CX + dx, scale, tree: branch(random(seed * 97), 0, 5, 80, 0.48) }));
const MOTES = Array.from({ length: 70 }, (_, i) => {
  const r = random(i * 53 + 7);
  r();
  return { x: (r() - 0.5) * 360, speed: 0.03 + r() * 0.07, offset: r(), size: 0.7 + r() * 1.6 };
});

export function createTree(canvas, { reducedMotion = false } = {}) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  const ctx = canvas.getContext('2d');
  let growth = 0;
  let target = 0;
  let time = 0;
  let last = null;
  let frame = 0;
  let visible = false;
  let tips = [];

  const glowLine = (x1, y1, x2, y2, width, alpha, color = '110,214,255') => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = `rgba(${color},${alpha * 0.2})`;
    ctx.lineWidth = width * 3.4;
    ctx.stroke();
    ctx.strokeStyle = `rgba(${color},${alpha * 0.85})`;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  const orb = (x, y, radius, color, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.28, `rgba(${color},${alpha * 0.9})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 6.29);
    ctx.fill();
  };

  /** Desenha um ramo até onde o crescimento `reach` (em níveis) já chegou. */
  function limb(node, x, y, angle, reach, scale, alpha, collect) {
    const part = clamp(reach - node.depth);
    if (part <= 0) return;
    const sway = Math.sin(time * 0.9 + node.phase) * 0.012 * node.depth;
    const a = angle + sway;
    const length = node.length * scale * ease(part);
    const x2 = x + Math.sin(a) * length;
    const y2 = y - Math.cos(a) * length;
    const width = Math.max(0.7, (6.2 - node.depth * 1.05) * Math.sqrt(scale) * clamp(0.45 + reach / 9));
    glowLine(x, y, x2, y2, width, alpha);
    if (node.depth < 3 && part === 1) orb(x2, y2, 5 * scale, '110,214,255', 0.7 * alpha);
    if (part < 1) orb(x2, y2, 9 * scale, '150,230,255', alpha);
    if (collect && node.depth >= 4) collect.push({ x: x2, y: y2, phase: node.phase });
    for (const child of node.children) limb(child, x2, y2, a + child.turn, reach, scale, alpha, collect);
  }

  function ground() {
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.8);
    const glow = ctx.createRadialGradient(CX, GROUND, 0, CX, GROUND, 230);
    glow.addColorStop(0, 'rgba(90,200,255,0.34)');
    glow.addColorStop(1, 'rgba(90,200,255,0)');
    ctx.save();
    ctx.translate(CX, GROUND);
    ctx.scale(1, 0.22);
    ctx.translate(-CX, -GROUND);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CX, GROUND, 230, 0, 6.29);
    ctx.fill();
    [200, 142, 82].forEach((r, i) => {
      ctx.beginPath();
      ctx.arc(CX, GROUND, r, 0, 6.29);
      ctx.strokeStyle = `rgba(130,220,255,${0.3 + i * 0.16 + pulse * 0.12})`;
      ctx.lineWidth = 3;
      ctx.setLineDash(i === 0 ? [4, 14] : []);
      ctx.lineDashOffset = -time * 18;
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();
  }

  function seed() {
    const beat = 1 + Math.sin(time * 2.4) * 0.07;
    const shrink = 1 - clamp(growth) * 0.5;
    const lift = (1 - clamp(growth)) * (20 + Math.sin(time * 1.3) * 5);
    const y = GROUND - 8 - lift;
    orb(CX, y, 66 * beat * shrink, '80,190,255', 0.5);
    ctx.save();
    ctx.translate(CX, y);
    ctx.scale(beat * shrink, beat * shrink);
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.bezierCurveTo(24, -12, 22, 22, 0, 26);
    ctx.bezierCurveTo(-22, 22, -24, -12, 0, -30);
    ctx.fillStyle = 'rgba(190,240,255,0.35)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(225,250,255,0.95)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
    orb(CX, y + 2, 12 * beat, '150,230,255', 1);
    // anéis em órbita enquanto ainda é só semente
    const free = 1 - clamp(growth);
    if (free > 0) {
      for (let i = 0; i < 2; i += 1) {
        ctx.beginPath();
        ctx.ellipse(CX, y, 52 + i * 16, 14 + i * 4, (i ? -1 : 1) * 0.35 + Math.sin(time * 0.6) * 0.1, 0, 6.29);
        ctx.strokeStyle = `rgba(140,225,255,${0.45 * free})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }
  }

  function callout(x, y, toX, toY, text, alpha) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = '600 14px "JetBrains Mono", ui-monospace, Menlo, monospace';
    const width = ctx.measureText(text).width + 24;
    const right = toX > x;
    const bx = right ? toX : toX - width;
    glowLine(x, y, toX, toY, 1, 0.7 * alpha);
    ctx.fillStyle = `rgba(8,18,46,${0.82 * alpha})`;
    ctx.strokeStyle = `rgba(140,220,255,${0.75 * alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, toY - 15, width, 30, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(225,246,255,${alpha})`;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 12, toY + 1);
    orb(x, y, 7, '110,214,255', alpha);
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const roots = clamp(growth);
    const trunk = clamp(growth - 1);
    const fruit = clamp(growth - 2);
    const forest = clamp(growth - 3);

    ground();

    // floresta: outras árvores nascem à volta e ligam-se à primeira
    if (forest > 0) {
      for (const [i, other] of FOREST.entries()) {
        const mine = clamp(forest * 1.6 - i * 0.1);
        limb(other.tree, other.x, GROUND + 6, 0, mine * 6.5, other.scale, 0.62);
        if (mine < 0.6) continue;
        const top = GROUND - 250 * other.scale;
        const mx = (other.x + CX) / 2;
        const my = Math.min(top, 190) - 90;
        ctx.beginPath();
        ctx.moveTo(CX, 190);
        ctx.quadraticCurveTo(mx, my, other.x, top);
        ctx.strokeStyle = `rgba(150,230,255,${0.28 * mine})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        const t = (time * 0.22 + i * 0.17) % 1;
        const u = 1 - t;
        orb(u * u * CX + 2 * u * t * mx + t * t * other.x, u * u * 190 + 2 * u * t * my + t * t * top, 9, '255,180,110', mine);
      }
    }

    // raízes
    for (const { angle, tree } of ROOTS) limb(tree, CX, GROUND + 4, Math.PI + angle, roots * 4, 0.62, 0.75);

    // rebento: só entre a semente e o tronco
    const sprout = roots * (1 - trunk);
    if (sprout > 0) {
      const tall = 62 * ease(roots);
      glowLine(CX, GROUND - 6, CX, GROUND - tall, 3, sprout);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(CX + side * 17 * roots, GROUND - tall - 3, 19 * roots, 8 * roots, side * -0.45, 0, 6.29);
        ctx.fillStyle = `rgba(120,225,255,${0.4 * sprout})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(210,246,255,${0.9 * sprout})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // tronco e copa
    tips = [];
    if (trunk > 0) limb(TRUNK, CX, GROUND - 4, 0, trunk * 7, 1, 1, tips);

    // folhas e frutos
    if (fruit > 0) {
      for (const [i, tip] of tips.entries()) {
        const show = clamp(fruit * 2 - (i % 11) / 11);
        if (show <= 0) continue;
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.ellipse(tip.x, tip.y, 7 * show, 3.4 * show, tip.phase + Math.sin(time + tip.phase) * 0.3, 0, 6.29);
          ctx.fillStyle = `rgba(95,225,255,${0.34 * show})`;
          ctx.fill();
        }
        if (i % 11 === 3) {
          const beat = 1 + Math.sin(time * 2 + tip.phase) * 0.12;
          orb(tip.x, tip.y + 6, 17 * show * beat, '255,170,90', 0.95 * show);
        }
      }
    }

    seed();

    // partículas que sobem da base
    const height = 90 + trunk * 250;
    for (const mote of MOTES) {
      const t = (time * mote.speed + mote.offset) % 1;
      orb(CX + mote.x * (0.35 + t * 0.65), GROUND - t * height, mote.size * 3, '120,215,255', Math.sin(t * Math.PI) * 0.75);
    }

    // faixa de varrimento do projetor
    ctx.globalCompositeOperation = 'source-atop';
    const band = GROUND + 100 - ((time * 90) % 540);
    const sweep = ctx.createLinearGradient(0, band - 30, 0, band + 30);
    sweep.addColorStop(0, 'rgba(255,255,255,0)');
    sweep.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    sweep.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sweep;
    ctx.fillRect(0, band - 30, W, 60);
    ctx.globalCompositeOperation = 'lighter';

    // legendas de cada fase
    const near = (stage) => clamp(1 - Math.abs(growth - stage) * 2.2);
    callout(CX + 16, GROUND - 40, CX + 96, GROUND - 96, 'a tua ideia', near(0));
    callout(CX - 28, GROUND + 28, CX - 110, GROUND + 44, 'raízes: o problema', near(1));
    callout(CX + 4, GROUND - 52, CX + 100, GROUND - 36, 'tronco: o protótipo', near(2));
    callout(CX - 55, 215, CX - 120, GROUND - 40, 'frutos: clientes', near(3));
    callout(FOREST[1].x, GROUND - 90, CX + 130, GROUND + 40, 'floresta: mercado', near(4));
  }

  function loop(now) {
    const dt = last === null ? 0.016 : Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    growth += (target - growth) * Math.min(1, dt * 2.2);
    draw();
    frame = requestAnimationFrame(loop);
  }

  const sync = () => {
    cancelAnimationFrame(frame);
    last = null;
    if (reducedMotion) {
      growth = target;
        draw();
    } else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
  };
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  draw();

  return {
    set(stage) {
      target = stage;
      if (reducedMotion) sync();
    },
  };
}
