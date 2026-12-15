/**
 * Secção "A esteira, fase a fase": o scroll leva a câmara de base em base; o pop-up com a
 * explicação só abre quando se clica numa base. O 3D só é carregado quando a secção se aproxima.
 */
import { STAGES, getStage } from '../esteira/src/incubator/data/incubation-stages.js?v=30';
import { createProjectRepository } from '../esteira/src/incubator/data/repository.js?v=30';
import { renderStationPanel } from '../esteira/src/incubator/ui/StationPanel.js?v=30';
import { renderProjectDetails } from '../esteira/src/incubator/ui/ProjectDetailsPanel.js?v=30';
import { sound } from '../esteira/src/incubator/ui/sound.js?v=30';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

// a mesma secção existe em escuro e em fundo branco (.fio--clara)
document.querySelectorAll('.fio').forEach((section) => {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    mount(section).catch((error) => {
      console.error('[esteira-fases] sem 3D:', error);
      fallback(section);
    });
  }, { rootMargin: '100% 0px' });
  io.observe(section);
});

/** Sem WebGL: as cinco fases em texto corrido. */
function fallback(section) {
  section.classList.add('is-plain');
  const list = el('ol', 'fio__lista');
  for (const stage of STAGES) {
    const item = el('li');
    item.append(el('h3', null, stage.name), el('p', null, stage.description));
    list.append(item);
  }
  section.querySelector('.fio__stage').append(list);
}

async function mount(section) {
  const { createScene } = await import('./cena.js?v=7');
  const stageBox = section.querySelector('.fio__stage');
  const view = createScene(section.querySelector('canvas'), {
    reducedMotion,
    light: section.classList.contains('fio--clara'),
  });
  const panel = section.querySelector('.fio__popup');
  const dots = section.querySelector('.fio__pontos');
  const labels = section.querySelector('.fio__nomes');
  const header = () => document.querySelector('.site-header')?.offsetHeight ?? 0;

  const bases = STAGES.map((stage, i) => {
    const base = el('button', 'fio__base');
    base.type = 'button';
    base.setAttribute('aria-label', `${stage.name}: ver o que é esta fase`);
    const mark = el('span', 'fio__mais', '+');
    const name = el('span', 'fio__nome', stage.shortName);
    mark.setAttribute('aria-hidden', 'true');
    base.append(mark, name);
    base.addEventListener('click', () => openStage(i));
    labels.append(base);
    return { base, name };
  });
  const ends = ['Início', 'Fim'].map((text) => {
    const label = el('span', 'fio__nome fio__nome--ponta', text);
    labels.append(label);
    return label;
  });

  const repository = createProjectRepository();
  await repository.load().catch((error) => console.error('[esteira-fases] sem projetos:', error));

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

  const TAB_NAMES = { 'O que precisas': 'Precisas', 'O que vais fazer': 'Vais fazer', 'Projetos nesta fase': 'Projetos' };
  const button = (className, text, onClick) => {
    const b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  };
  let shown = -1;
  let tab = 0;
  let project = null;
  /** Fase cujo pop-up está aberto (-1: nenhum) e se a câmara já lá chegou. */
  let opened = -1;
  let arrived = false;

  function openStage(i) {
    sound.tap();
    opened = i;
    arrived = false;
    fill(i);
    goTo(i + 1);
  }
  // se a pessoa continuar a deslizar antes de a câmara chegar, o pop-up não a persegue
  const giveUp = (event) => { if (!arrived && !panel.contains(event.target)) opened = -1; };
  addEventListener('wheel', giveUp, { passive: true });
  addEventListener('touchmove', giveUp, { passive: true });
  addEventListener('keydown', (event) => { if (event.key === 'Escape') opened = -1; });

  function render() {
    const stage = STAGES[shown];
    const open = project && repository.getById(project);
    const content = open ? renderProjectDetails(open) : renderStationPanel(stage, {
      projects: repository.getByStage(stage.id),
      state: repository.getByStage(stage.id).length ? 'active' : 'idle',
      onSelectProject: (id) => { project = id; render(); },
      onStage: (id) => openStage(getStage(id).order - 1),
      onLaunch: () => { opened = -1; view.launch(); goTo(0); },
      onPulse: () => view.pulse(shown),
      refresh: () => render(),
    });
    const sections = content.body.filter((node) => node.tagName === 'SECTION');
    const nav = content.body.find((node) => node.tagName === 'NAV');
    const title = el('div');
    title.append(el('p', 'inc-panel__eyebrow', content.eyebrow), el('h3', 'fio__nome-fase', content.title));
    const close = button('inc-icon', '✕', () => { opened = -1; });
    close.setAttribute('aria-label', 'Fechar painel');
    const head = el('header', 'inc-kiosk__head');
    head.append(title, close);

    const body = el('div', 'inc-kiosk__body');
    let tabs = null;
    if (open) {
      body.append(button('inc-button', '‹ Voltar à fase', () => { project = null; render(); }), ...content.body);
    } else {
      tab = Math.min(tab, sections.length - 1);
      tabs = el('div', 'inc-kiosk__tabs');
      tabs.setAttribute('role', 'tablist');
      sections.forEach((section, k) => {
        const text = section.querySelector('h3')?.firstChild?.textContent.trim() ?? '';
        const b = button('inc-kiosk__tab', TAB_NAMES[text] ?? text, () => { sound.tap(); tab = k; render(); });
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(k === tab));
        if (section.classList.contains('inc-try')) b.dataset.kind = 'try';
        tabs.append(b);
      });
      body.setAttribute('role', 'tabpanel');
      body.append(sections[tab]);
    }
    const box = el('section', 'inc-kiosk');
    box.setAttribute('aria-label', `Painel da fase ${stage.name}`);
    box.append(head, ...[tabs, body, !open && nav].filter(Boolean));
    const hadFocus = panel.contains(document.activeElement);
    panel.replaceChildren(box);
    // só prende a roda do rato quando há mesmo texto para deslizar
    body.toggleAttribute('data-lenis-prevent', body.scrollHeight > body.clientHeight + 2);
    if (hadFocus) panel.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  }

  function fill(i) {
    if (i === shown) return;
    shown = i;
    tab = 0;
    project = null;
    render();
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
      base.style.zIndex = i === current ? 1 : 0;
      base.classList.toggle('is-open', i === opened);
      name.style.top = `${at.y - box.top}px`;
      name.classList.toggle('is-on', i === current);
    });
    ends.forEach((label, i) => {
      const at = view.endLabel(i, point);
      label.hidden = !at.visible;
      label.style.transform = `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`;
    });
  }

  // só se desenha enquanto a secção está no ecrã
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (entries.at(-1).isIntersecting) frame = requestAnimationFrame(draw);
  }).observe(section);
}
