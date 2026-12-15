/**
 * Secção "Cada fase, uma evolução": o scroll leva a câmara de base em base; o pop-up só
 * abre quando se clica numa fase. O 3D só é carregado quando a secção se aproxima.
 */
import { STAGES, STAGE_GUIDE, FORMS } from '../esteira/src/incubator/data/incubation-stages.js?v=30';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

// a mesma secção existe em escuro e em fundo branco (.evo--clara)
document.querySelectorAll('.evo').forEach((section) => {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    mount(section).catch((error) => {
      console.error('[evolucao] sem 3D:', error);
      fallback(section);
    });
  }, { rootMargin: '100% 0px' });
  io.observe(section);
});

/** Sem WebGL: as cinco fases em texto corrido. */
function fallback(section) {
  section.classList.add('is-plain');
  const list = el('ol', 'evo__lista');
  for (const stage of STAGES) {
    const item = el('li');
    item.append(el('h3', null, stage.name), el('p', null, stage.description));
    list.append(item);
  }
  section.querySelector('.evo__stage').append(list);
}

async function mount(section) {
  const { createScene } = await import('./cena.js?v=4');
  const stageBox = section.querySelector('.evo__stage');
  const view = createScene(section.querySelector('canvas'), {
    reducedMotion,
    light: section.classList.contains('evo--clara'),
  });
  const panel = section.querySelector('.evo__popup');
  const dots = section.querySelector('.evo__pontos');
  const labels = section.querySelector('.evo__nomes');
  const header = () => document.querySelector('.site-header')?.offsetHeight ?? 0;

  let shown = -1;
  let opened = -1; // fase com o pop-up aberto
  let arrived = false; // o scroll já chegou à fase aberta
  const bases = STAGES.map((stage, i) => {
    const base = el('button', 'evo__base');
    base.type = 'button';
    base.setAttribute('aria-label', `${stage.name}: ver o que é esta fase`);
    const mark = el('span', 'evo__mais', '+');
    const name = el('span', 'evo__nome', stage.shortName);
    mark.setAttribute('aria-hidden', 'true');
    base.append(mark, name);
    base.addEventListener('click', () => openStage(i));
    labels.append(base);
    return { base, name };
  });
  function openStage(i) {
    opened = i;
    arrived = false;
    fill(i);
    goTo(i + 1);
  }
  const cancel = () => { if (opened >= 0 && !arrived) opened = -1; };
  addEventListener('wheel', cancel, { passive: true });
  addEventListener('touchmove', cancel, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') opened = -1; });

  /** Passo 0 é a vista geral; os passos 1 a 5 são as fases. */
  const steps = STAGES.length;
  const goTo = (step) => {
    const range = section.offsetHeight - stageBox.offsetHeight;
    const y = section.getBoundingClientRect().top + scrollY - header() + (range * step) / steps;
    if (window.__lenis) window.__lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  const buttons = STAGES.map((stage, i) => {
    const b = el('button', null, stage.shortName);
    b.type = 'button';
    b.addEventListener('click', () => { opened = -1; goTo(i + 1); });
    dots.append(b);
    return b;
  });

  const list = (title, items) => {
    const box = el('div');
    const ul = el('ul');
    items.forEach((text) => ul.append(el('li', null, text)));
    box.append(el('h4', null, title), ul);
    return box;
  };
  function fill(i) {
    if (i === shown) return;
    shown = i;
    const stage = STAGES[i];
    const guide = STAGE_GUIDE[stage.id];
    const change = el('p', 'evo__muda');
    change.append(el('span', null, FORMS[i].name), el('b', null, '→'), el('strong', null, FORMS[i + 1].name));
    const outcome = el('p', 'evo__sai');
    outcome.append(el('b', null, 'Sais com: '), guide.outcome);
    const content = el('div', 'evo__conteudo');
    const close = el('button', 'evo__fechar', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'Fechar painel');
    close.addEventListener('click', () => { opened = -1; });
    content.append(
      close,
      el('p', 'evo__fase', `Fase ${i + 1} de ${steps} · ${stage.weeks}`),
      el('h3', null, stage.name),
      el('p', 'evo__texto', stage.description),
      change,
      list('O que precisas', guide.needs),
      list('O que vais fazer', guide.tasks),
      outcome,
    );
    panel.replaceChildren(content);
    panel.scrollTop = 0;
  }

  const resize = new ResizeObserver(() => view.resize(stageBox.clientWidth, stageBox.clientHeight));
  resize.observe(stageBox);
  view.resize(stageBox.clientWidth, stageBox.clientHeight);

  const { Vector3 } = await import('three');
  const point = new Vector3();
  const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  let focus = 1;
  let open = 0;
  let last = 0;
  let frame = 0;

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;

    const range = section.offsetHeight - stageBox.offsetHeight;
    const progress = Math.min(1, Math.max(0, (header() - section.getBoundingClientRect().top) / range));
    const step = progress * steps;
    const n = Math.min(steps - 1, Math.floor(step));
    const travel = ease(Math.min(1, Math.max(0, (step - n - 0.18) / 0.64)));
    // vista geral (centrada na segunda base) → fase 1 → … → fase 5
    const goal = n === 0 ? 1 - travel : n - 1 + travel;
    const current = Math.round(step) - 1;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 6);
    focus += ((reducedMotion ? Math.round(goal) : goal) - focus) * k;
    // o scroll só move a câmara; sair da fase aberta fecha o pop-up
    if (opened >= 0 && current === opened) arrived = true;
    else if (opened >= 0 && arrived) opened = -1;
    const showPanel = opened >= 0;
    buttons.forEach((b, k) => b.setAttribute('aria-current', k === current ? 'step' : 'false'));
    open += ((showPanel ? 1 : 0) - open) * k;
    section.classList.toggle('has-popup', showPanel);
    view.update(focus, dt, open);

    bases.forEach(({ base, name }, i) => {
      const at = view.label(i, point);
      base.hidden = !at.visible;
      if (!at.visible) return;
      const box = view.box(i, point);
      base.style.transform = `translate(${box.left}px, ${box.top}px)`;
      base.style.width = `${box.width}px`;
      base.style.height = `${box.height}px`;
      base.classList.toggle('is-open', i === opened);
      name.style.left = `${at.x - box.left}px`;
      name.style.top = `${at.y - box.top}px`;
      name.classList.toggle('is-on', i === current);
    });
  }

  // só se desenha enquanto a secção está no ecrã
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (entries.at(-1).isIntersecting) frame = requestAnimationFrame(draw);
  }).observe(section);
}
