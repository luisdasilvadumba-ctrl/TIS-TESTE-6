/**
 * Percurso holográfico: cada fase da incubadora é um "palco" próprio (painel de vidro sobre um
 * projetor), que o utilizador atravessa uma a uma. Substitui a esteira 3D.
 * O conteúdo vem do mesmo ficheiro de dados que a esteira usava.
 */
import { FORMS, STAGES, STAGE_GUIDE } from '../esteira/src/incubator/data/incubation-stages.js?v=31';

const ICONS = {
  descoberta: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',
  incubacao: '<path d="M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5M4 13a8 8 0 0 0 14 5l3-3m0 5v-5h-5"/>',
  validacao: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  aceleracao: '<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  escala: '<circle cx="12" cy="12" r="3"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="5" r="2"/><circle cx="4.5" cy="19" r="2"/><circle cx="19.5" cy="19" r="2"/><path d="m6 6.5 4 3.5m8-3.5-4 3.5m-8 7.5 4-3.5m8 3.5-4-3.5"/>',
};
const icon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;

const label = (x, y, text, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;

/** Um desenho por fase: é a imagem que fica na memória. */
const VISUALS = {
  // radar: procurar o problema
  descoberta: () => `
    <g class="h-faint">${[40, 72, 104].map((r) => `<circle cx="210" cy="118" r="${r}"/>`).join('')}
      <path d="M92 118h236M210 6v224"/></g>
    <g class="h-sweep"><path class="h-wedge" d="M210 118 L210 14 A104 104 0 0 1 300 66 Z"/><path class="h-line" d="M210 118V14"/></g>
    ${[[250, 70], [160, 92], [236, 164]].map(([x, y], i) => `<circle class="h-blip" style="--d:${i * 0.7}s" cx="${x}" cy="${y}" r="5"/>`).join('')}
    ${label(262, 60, 'quem sente?', 'start')}${label(146, 86, 'que problema?', 'end')}${label(248, 180, '1.ª hipótese', 'start')}`,
  // ciclo: construir, mostrar, ajustar
  incubacao: () => `
    <circle class="h-faint" cx="210" cy="122" r="84"/>
    <circle class="h-flow" cx="210" cy="122" r="84"/>
    <g class="h-orbit"><circle class="h-dot" cx="210" cy="38" r="7"/></g>
    ${[[210, 38, 'Construir', 210, 18], [283, 164, 'Mostrar', 304, 170, 'start'], [137, 164, 'Ajustar', 116, 170, 'end']]
    .map(([x, y, t, tx, ty, a]) => `<circle class="h-node" cx="${x}" cy="${y}" r="15"/>${label(tx, ty, t, a)}`).join('')}
    <path class="h-line" d="m196 106 28 0 8 14-22 24-22-24z"/>${label(210, 164, 'protótipo')}`,
  // critérios que se cumprem
  validacao: () => `
    ${['Problema', 'Âmbito', 'Duração', 'Critérios de sucesso'].map((t, i) => `
      <g class="h-crit" style="--d:${0.15 + i * 0.35}s" transform="translate(40 ${22 + i * 52})">
        <rect class="h-card" width="340" height="40" rx="12"/>
        <rect class="h-fill" x="168" y="17" width="130" height="6" rx="3"/>
        <circle class="h-node" cx="318" cy="20" r="11"/><path class="h-tick" d="m313 20 4 4 7-8"/>
        ${label(18, 25, t, 'start')}
      </g>`).join('')}`,
  // arranque: a curva sobe até à operação
  aceleracao: () => `
    <g class="h-bars">${Array.from({ length: 11 }, (_, i) => `<rect style="--d:${i * 0.06}s" x="${44 + i * 31}" y="${196 - 24 - i * 13}" width="17" height="${24 + i * 13}" rx="3"/>`).join('')}</g>
    <path class="h-draw" d="M36 188 118 146l42 14 66-66 38 20 108-92"/>
    <path class="h-head" d="m344 18 38-8-6 38z"/>
    ${[[118, 146], [160, 160], [226, 94], [264, 114]].map(([x, y]) => `<circle class="h-node" cx="${x}" cy="${y}" r="6"/>`).join('')}
    ${label(44, 218, 'PoC', 'start')}${label(210, 218, 'plano')}${label(380, 218, 'em operação', 'end')}`,
  // rede: o negócio liga-se a mais gente
  escala: () => {
    const nodes = [[80, 52, 'clientes'], [340, 52, 'parceiros'], [70, 184, 'investidores'], [350, 184, 'instituições']];
    return `
      <g class="h-faint"><ellipse cx="210" cy="118" rx="170" ry="96"/></g>
      ${nodes.map(([x, y]) => `<path class="h-flow" d="M210 118 L${x} ${y}"/>`).join('')}
      ${nodes.map(([x, y, t], i) => `<g class="h-pop" style="--d:${0.2 + i * 0.2}s"><circle class="h-node" cx="${x}" cy="${y}" r="17"/>${label(x, y + 36, t)}</g>`).join('')}
      <circle class="h-ring" cx="210" cy="118" r="34"/><circle class="h-core" cx="210" cy="118" r="25"/>
      <text class="h-onfill" x="210" y="123" text-anchor="middle">tu</text>`;
  },
};

const TABS = [
  { id: 'tasks', name: 'O que fazes' },
  { id: 'needs', name: 'O que precisas' },
  { id: 'roles', name: 'Quem ajuda' },
];

export async function mountJornada(container) {
  if (!document.querySelector('link[data-jornada]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./jornada.css?v=31', import.meta.url).href;
    link.dataset.jornada = '';
    document.head.append(link);
    await new Promise((resolve) => { link.onload = resolve; link.onerror = resolve; });
  }

  const root = document.createElement('div');
  root.className = 'jor';
  root.innerHTML = `
    <div class="jor__stage">
      <nav class="jor__steps" aria-label="Fases do percurso">
        ${STAGES.map((s, i) => `
          <button type="button" class="jor__step" data-go="${i}">
            <span class="jor__step-ico">${icon(s.id)}</span><span class="jor__step-name">${s.shortName}</span>
          </button>`).join('')}
      </nav>
      <header class="jor__head" aria-live="polite">
        <p class="jor__eyebrow"></p>
        <h3 class="jor__title"></h3>
        <p class="jor__desc"></p>
      </header>
      <div class="jor__holo">
        <div class="jor__panel">
          <p class="jor__goal"><span></span></p>
          <div class="jor__body">
            <svg class="jor__visual" viewBox="0 0 420 232" aria-hidden="true"></svg>
            <div class="jor__info">
              <div class="jor__tabs" role="tablist">
                ${TABS.map((t) => `<button type="button" role="tab" data-tab="${t.id}">${t.name}</button>`).join('')}
              </div>
              <div class="jor__content" role="tabpanel"></div>
            </div>
          </div>
        </div>
        <div class="jor__beam" aria-hidden="true"></div>
        <div class="jor__pedestal">
          <i></i><i></i><i></i>
          <p class="jor__flow"></p>
        </div>
      </div>
      <div class="jor__nav">
        <button type="button" class="jor__btn" data-move="-1">‹ Anterior</button>
        <button type="button" class="jor__btn jor__btn--main" data-move="1"></button>
      </div>
    </div>`;
  container.append(root);

  const $ = (selector) => root.querySelector(selector);
  const stageEl = $('.jor__stage');
  const done = STAGES.map(() => new Set()); // requisitos que o utilizador já marcou
  let index = -1;
  let tab = 'tasks';
  let tourIndex = null;

  const complete = (i) => done[i].size === STAGE_GUIDE[STAGES[i].id].needs.length;

  function renderSteps() {
    root.querySelectorAll('.jor__step').forEach((button, i) => {
      button.classList.toggle('is-active', i === index);
      button.classList.toggle('is-past', i < index);
      button.classList.toggle('is-ready', complete(i));
      button.setAttribute('aria-current', i === index ? 'step' : 'false');
    });
  }

  function renderContent() {
    const stage = STAGES[index];
    const guide = STAGE_GUIDE[stage.id];
    const content = $('.jor__content');
    root.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    if (tab === 'tasks') {
      content.innerHTML = `<ol class="jor__list">${guide.tasks.map((t) => `<li>${t}</li>`).join('')}</ol>`;
    } else if (tab === 'needs') {
      content.innerHTML = `
        <p class="jor__count">${done[index].size} de ${guide.needs.length} já tens</p>
        <ul class="jor__checks">${guide.needs.map((t, i) => `
          <li><label><input type="checkbox" data-need="${i}" ${done[index].has(i) ? 'checked' : ''}><span>${t}</span></label></li>`).join('')}
        </ul>`;
    } else {
      content.innerHTML = `
        <dl class="jor__roles"><dt>TIS</dt><dd>${guide.roles.tis}</dd><dt>Cliente</dt><dd>${guide.roles.cliente}</dd></dl>
        ${guide.note ? `<p class="jor__note">${guide.note}</p>` : ''}`;
    }
  }

  function show(next) {
    const i = Math.max(0, Math.min(STAGES.length - 1, next));
    if (i === index) return;
    index = i;
    tab = 'tasks';
    const stage = STAGES[i];
    const guide = STAGE_GUIDE[stage.id];
    $('.jor__eyebrow').textContent = `Fase ${i + 1} de ${STAGES.length} · ${stage.weeks}`;
    $('.jor__title').textContent = stage.name;
    $('.jor__desc').textContent = stage.description;
    $('.jor__goal span').textContent = `Sais com: ${guide.outcome}`;
    $('.jor__visual').innerHTML = VISUALS[stage.id]();
    $('.jor__flow').innerHTML = `<span><small>Entras com</small>${FORMS[i].name}</span><b>›</b><span><small>Sais com</small>${FORMS[i + 1].name}</span>`;
    $('[data-move="-1"]').disabled = i === 0;
    $('[data-move="1"]').textContent = i === STAGES.length - 1 ? 'Recomeçar ↺' : `Passar a ${STAGES[i + 1].shortName} ›`;
    renderContent();
    renderSteps();
    // o holograma volta a "materializar-se"
    stageEl.classList.remove('is-in');
    void stageEl.offsetWidth;
    stageEl.classList.add('is-in');
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.go !== undefined) show(Number(button.dataset.go));
    else if (button.dataset.move) {
      const next = index + Number(button.dataset.move);
      show(next >= STAGES.length ? 0 : next);
    } else if (button.dataset.tab) {
      tab = button.dataset.tab;
      renderContent();
    }
  });
  root.addEventListener('change', (event) => {
    const box = event.target.closest('[data-need]');
    if (!box) return;
    const set = done[index];
    if (box.checked) set.add(Number(box.dataset.need));
    else set.delete(Number(box.dataset.need));
    $('.jor__count').textContent = `${set.size} de ${STAGE_GUIDE[STAGES[index].id].needs.length} já tens`;
    renderSteps();
  });

  // em ecrãs largos o palco tem tamanho de desenho fixo e é reduzido para caber inteiro
  const fit = () => {
    const wide = container.clientWidth >= 760;
    root.classList.toggle('is-fluid', !wide);
    const scale = wide ? Math.min(1.15, container.clientWidth / 1000, container.clientHeight / 820) : 1;
    root.style.setProperty('--fit', scale);
  };
  new ResizeObserver(fit).observe(container);
  fit();
  show(0);

  return {
    /** Scroll da secção fixa: t de 0 a 1 atravessa as fases. */
    tour(t) {
      const next = Math.min(STAGES.length - 1, Math.floor(t * STAGES.length));
      if (next !== tourIndex) {
        tourIndex = next;
        show(next);
      }
      return STAGES[next].id;
    },
    highlight() {},
  };
}
