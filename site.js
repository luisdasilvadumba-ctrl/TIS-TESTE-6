// Comum a todas as páginas: menu móvel e estado das chamadas.
(() => {
  const header = document.querySelector('.site-header');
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
  window.chamadas = { estadoDe, actualizar };
  actualizar();
})();
