// Formulários do protótipo: validação, revisão e confirmação.
// Não há servidor: nada é enviado. As respostas ficam só nesta sessão do navegador.
(() => {
  const form = document.querySelector('form[data-form]');
  if (!form) return;
  const chave = 'tis-form-' + form.dataset.form;
  const passos = [...form.querySelectorAll('fieldset[data-passo]')];
  const indicador = [...document.querySelectorAll('.passos li')];
  const estadoGeral = form.querySelector('[data-estado-geral]');
  const enviar = form.querySelector('[type="submit"]');
  let passo = 0;
  let aEnviar = false;

  const campos = () => [...form.querySelectorAll('input[name], select[name], textarea[name]')];
  const activo = (el) => !el.closest('[data-tipo][hidden]');
  const guardar = () => {
    const dados = {};
    campos().forEach((c) => { dados[c.name] = c.type === 'checkbox' ? c.checked : c.value; });
    try { sessionStorage.setItem(chave, JSON.stringify(dados)); } catch { /* sem armazenamento: segue sem guardar */ }
  };
  const repor = () => {
    try {
      const dados = JSON.parse(sessionStorage.getItem(chave) || '{}');
      campos().forEach((c) => {
        if (!(c.name in dados)) return;
        if (c.type === 'checkbox') c.checked = dados[c.name]; else c.value = dados[c.name];
      });
    } catch { /* dados ilegíveis: começa vazio */ }
  };

  // campos condicionais segundo o tipo de pedido
  const tipo = form.querySelector('[name="tipo"]');
  const mostrarTipo = () => {
    form.querySelectorAll('[data-tipo]').forEach((el) => { el.hidden = el.dataset.tipo !== tipo.value; });
  };

  // Fast Track: nota que não bloqueia quem escolhe uma fase sem produto demonstrável
  const fase = form.querySelector('[name="fase"]');
  const notaFase = form.querySelector('[data-nota-fase]');
  const mostrarNota = () => { if (notaFase) notaFase.hidden = !notaFase.dataset.notaFase.split(' ').includes(fase.value); };

  const mensagemDe = (c) => {
    const v = c.type === 'checkbox' ? c.checked : c.value.trim();
    if (c.required && !v) return c.type === 'checkbox' ? 'Confirme que leu a informação sobre os dados.' : c.tagName === 'SELECT' ? 'Escolha uma opção.' : 'Preencha este campo.';
    if (v && c.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Introduza um e-mail no formato nome@dominio.ao.';
    if (v && c.type === 'url' && !/^https?:\/\/\S+\.\S+/.test(v)) return 'Introduza uma ligação completa, começada por https://';
    return '';
  };
  const validarCampo = (c) => {
    const msg = activo(c) ? mensagemDe(c) : '';
    const alvo = document.getElementById(c.id + '-erro');
    if (alvo) alvo.textContent = msg;
    if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
    return !msg;
  };
  const validar = (zona) => {
    const maus = [...zona.querySelectorAll('input[name], select[name], textarea[name]')].filter((c) => !validarCampo(c));
    maus[0]?.focus();
    return !maus.length;
  };

  const rotulo = (c) => form.querySelector(`label[for="${c.id}"]`)?.textContent.replace(/\s*\(opcional\)/, '') || c.name;
  const valorDe = (c) => (c.tagName === 'SELECT' ? c.selectedOptions[0]?.textContent : c.value.trim());
  const resumir = () => {
    const resumo = form.querySelector('.resumo');
    resumo.textContent = '';
    passos.slice(0, -1).forEach((fs, i) => {
      const sec = document.createElement('section');
      const topo = document.createElement('header');
      const h = document.createElement('h3');
      h.textContent = fs.querySelector('legend').textContent;
      const editar = document.createElement('button');
      editar.type = 'button'; editar.className = 'editar caixa'; editar.innerHTML = 'Editar<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      editar.setAttribute('aria-label', 'Editar ' + h.textContent);
      editar.addEventListener('click', () => ir(i));
      topo.append(h, editar);
      const dl = document.createElement('dl');
      [...fs.querySelectorAll('input[name], select[name], textarea[name]')].filter(activo).forEach((c) => {
        const dt = document.createElement('dt'); dt.textContent = rotulo(c);
        const dd = document.createElement('dd'); dd.textContent = valorDe(c) || '—';
        dl.append(dt, dd);
      });
      sec.append(topo, dl);
      resumo.append(sec);
    });
  };

  const ir = (n, focar = true) => {
    passo = n;
    passos.forEach((fs, i) => { fs.hidden = i !== n; });
    indicador.forEach((li, i) => {
      li.classList.toggle('feito', i < n);
      if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    if (n === passos.length - 1 && passos.length > 1) resumir();
    if (focar) {
      const legenda = passos[n].querySelector('legend');
      legenda.tabIndex = -1; legenda.focus({ preventScroll: true });
      legenda.scrollIntoView({ block: 'start' });
    }
  };

  // chamada: só aceita dentro do período publicado
  const chamada = form.closest('[data-chamada]');
  const texto = () => campos().filter((c) => c.type !== 'checkbox' && c.value.trim())
    .map((c) => `${rotulo(c)}: ${valorDe(c)}`).join('\n');
  const fechou = () => {
    if (!chamada || window.chamadas.estadoDe(chamada) === 'aberta') return false;
    const painel = document.querySelector('[data-fechou]');
    form.hidden = true;
    document.querySelector('.passos')?.setAttribute('hidden', '');
    window.chamadas.actualizar();
    painel.hidden = false;
    const tinha = texto();
    const copiar = painel.querySelector('[data-copiar]');
    copiar.hidden = !tinha;
    copiar.onclick = async () => {
      const area = painel.querySelector('textarea');
      try { await navigator.clipboard.writeText(tinha); copiar.textContent = 'Texto copiado'; }
      catch { area.hidden = false; area.value = tinha; area.select(); }
    };
    painel.focus();
    return true;
  };

  const referencia = () => {
    const k = chave + '-ref';
    let ref = null;
    try { ref = sessionStorage.getItem(k); } catch { /* segue */ }
    if (!ref) {
      const n = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(6, '0').slice(-6);
      ref = `${form.dataset.prefixo}-${new Date().getFullYear()}-${n}`;
      try { sessionStorage.setItem(k, ref); } catch { /* segue */ }
    }
    return ref;
  };

  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid')) validarCampo(e.target);
    guardar();
  });
  form.addEventListener('change', () => { if (tipo) mostrarTipo(); mostrarNota(); guardar(); });
  form.querySelectorAll('[data-avancar]').forEach((b) => b.addEventListener('click', () => {
    if (!fechou() && validar(passos[passo])) ir(passo + 1);
  }));
  form.querySelectorAll('[data-voltar]').forEach((b) => b.addEventListener('click', () => ir(passo - 1)));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (aEnviar) return;
    // Enter num passo intermédio avança em vez de enviar
    if (passos.length && passo < passos.length - 1) { if (!fechou() && validar(passos[passo])) ir(passo + 1); return; }
    if (fechou()) return;
    for (let i = 0; i < passos.length - 1; i += 1) {
      ir(i, false);
      if (!validar(passos[i])) return;
    }
    if (passos.length) ir(passos.length - 1, false);
    if (!validar(passos.length ? passos[passos.length - 1] : form)) return;
    estadoGeral.textContent = '';
    estadoGeral.hidden = true;
    if (!navigator.onLine) {
      estadoGeral.textContent = 'A ligação foi interrompida. Tente novamente.';
      estadoGeral.hidden = false;
      return;
    }
    aEnviar = true;
    const antes = enviar.textContent;
    enviar.disabled = true;
    enviar.textContent = 'A enviar…';
    setTimeout(() => {
      aEnviar = false;
      enviar.disabled = false;
      enviar.textContent = antes;
      if (fechou()) return;
      const conf = document.querySelector('[data-confirmacao]');
      conf.querySelector('[data-referencia]').textContent = referencia();
      form.hidden = true;
      document.querySelector('.passos')?.setAttribute('hidden', '');
      conf.hidden = false;
      conf.focus();
      try { sessionStorage.removeItem(chave); sessionStorage.removeItem(chave + '-ref'); } catch { /* segue */ }
    }, 900);
  });

  repor();
  // ?tipo= (proposta) e ?assunto= (contactos) trazem a escolha já feita
  ['tipo', 'assunto'].forEach((nome) => {
    const lista = form.querySelector(`select[name="${nome}"]`);
    const pedido = new URLSearchParams(location.search).get(nome);
    if (lista && pedido && [...lista.options].some((o) => o.value === pedido)) lista.value = pedido;
  });
  if (tipo) mostrarTipo();
  mostrarNota();
  form.querySelectorAll('button').forEach((b) => { b.disabled = false; });
  if (passos.length) ir(0, false);
  fechou();
})();
