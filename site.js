// Comum a todas as páginas: menu móvel e estado das chamadas.
(() => {
  const header = document.querySelector('.site-header');
  // Links da barra: a palavra rola para cima ao passar o rato (a cópia é a sombra do texto)
  header?.querySelectorAll('.nav a:not(.btn)').forEach((a) => {
    const fora = document.createElement('span');
    const dentro = document.createElement('span');
    fora.className = 'roll';
    dentro.textContent = a.textContent.trim();
    fora.append(dentro);
    a.replaceChildren(fora);
  });
  const botao = header?.querySelector('.nav-toggle');
  if (botao) {
    const fechar = () => {
      header.classList.remove('menu-aberto');
      botao.setAttribute('aria-expanded', 'false');
      botao.setAttribute('aria-label', 'Abrir menu');
    };
    botao.addEventListener('click', () => {
      const abrir = !header.classList.contains('menu-aberto');
      if (!abrir) return fechar();
      header.classList.add('menu-aberto');
      botao.setAttribute('aria-expanded', 'true');
      botao.setAttribute('aria-label', 'Fechar menu');
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('menu-aberto')) { fechar(); botao.focus(); }
    });
    header.querySelector('.nav').addEventListener('click', (e) => { if (e.target.closest('a')) fechar(); });
  }

  // Ligações que funcionam como botões: caixa aberta (a do percurso), letras que rolam e seta fina
  const SETA = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  document.querySelectorAll('a.link, a.seta').forEach((a) => {
    const comSeta = a.querySelector('svg') || a.textContent.trim().endsWith('→');
    if (!comSeta) return; // ligações dentro de uma frase ficam como texto
    const texto = a.textContent.replace('→', '').trim();
    const caixa = document.createElement('span');
    const fora = document.createElement('span');
    const dentro = document.createElement('span');
    caixa.className = 'caixa';
    fora.className = 'roll';
    dentro.textContent = texto;
    fora.append(dentro);
    caixa.append(fora);
    caixa.insertAdjacentHTML('beforeend', SETA);
    a.replaceChildren(caixa);
  });

  // O estado sai sempre das datas: lista, ficha, formulário e página inicial não divergem.
  const NOMES = { aberta: 'Aberta', anunciada: 'Anunciada', encerrada: 'Encerrada' };
  const estadoDe = (el) => {
    const agora = Date.now();
    if (agora < Date.parse(el.dataset.abre)) return 'anunciada';
    return agora <= Date.parse(el.dataset.fecha) ? 'aberta' : 'encerrada';
  };
  const actualizar = () => {
    document.querySelectorAll('[data-chamada]').forEach((el) => {
      const estado = estadoDe(el);
      el.dataset.estadoActual = estado;
      el.querySelectorAll('[data-estado-texto]').forEach((alvo) => {
        alvo.dataset.estado = estado;
        alvo.textContent = NOMES[estado];
      });
      el.querySelectorAll('[data-quando]').forEach((alvo) => {
        alvo.hidden = !alvo.dataset.quando.split(' ').includes(estado);
      });
    });
    document.querySelectorAll('[data-ordenar]').forEach((lista) => {
      const ordem = { aberta: 0, anunciada: 1, encerrada: 2 };
      [...lista.children]
        .sort((a, b) => ordem[a.dataset.estadoActual] - ordem[b.dataset.estadoActual])
        .forEach((el) => lista.appendChild(el));
      const semAbertas = document.querySelector('[data-sem-abertas]');
      if (semAbertas) semAbertas.hidden = !!lista.querySelector('[data-estado-actual="aberta"]');
    });
  };
  // Oportunidades: filtro por estado
  const filtros = [...document.querySelectorAll('[data-filtro]')];
  filtros.forEach((b) => b.addEventListener('click', () => {
    let visiveis = 0;
    document.querySelectorAll('[data-ordenar] > [data-chamada]').forEach((el) => {
      el.hidden = !!b.dataset.filtro && el.dataset.estadoActual !== b.dataset.filtro;
      if (!el.hidden) visiveis += 1;
    });
    filtros.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    document.querySelector('[data-filtro-vazio]').hidden = visiveis > 0;
  }));
  window.chamadas = { estadoDe, actualizar };
  actualizar();
})();
