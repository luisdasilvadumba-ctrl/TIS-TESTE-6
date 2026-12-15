#!/usr/bin/env python3
"""Gera as páginas interiores do site a partir do sitemap (01.12.2026).

Correr na raiz do projecto:  python3 _gerar/paginas.py
As páginas geradas são reescritas: alterar os textos aqui, não no HTML.
A página inicial (index.html) NÃO é gerada.
"""
import re
from html import escape
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
INICIO = (RAIZ / "index.html").read_text(encoding="utf-8")
LOGO = re.search(r'<svg class="brand__logo".*?</svg>', INICIO, re.S).group(0)
SETA = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

MENU = [("incubadora/", "A Incubadora"), ("programas/", "Programas"), ("oportunidades/", "Oportunidades"),
        ("parcerias/", "Empresas e parceiros"), ("impacto/", "Projectos e impacto")]

# ---------- Chamadas (conteúdo fictício). Datas em hora de Angola (+01:00). ----------
CHAMADAS = [
    dict(slug="desafio-piloto-pme", nome="Desafio Piloto: Soluções digitais para PME", via="Fast Track",
         abre="2026-12-01T09:00:00+01:00", fecha="2027-02-28T17:00:00+01:00",
         abre_txt="1 Dez 2026 · 09:00 WAT", fecha_txt="28 Fev 2027 · 17:00 WAT",
         publico="Startups e equipas em Angola com produto demonstrável",
         objectivo="Testar com PME angolanas soluções digitais que simplifiquem vendas, stock ou cobranças.",
         criterios=["Equipa com pelo menos uma pessoa responsável pelo produto.", "Produto demonstrável (ligação, vídeo ou demonstração presencial).",
                    "Problema de PME identificado e público-alvo claro.", "Disponibilidade para um piloto acordado com o cliente."],
         apoio=["Mentoria e engenharia da TIS durante o piloto.", "Ligação ao cliente que acolhe a prova de conceito."],
         compromissos=["Participar nas sessões de acompanhamento.", "Partilhar resultados do teste, com data e fonte."],
         etapas=[("1 Dez 2026", "Abertura das candidaturas"), ("28 Fev 2027", "Fecho das candidaturas"), ("Março 2027", "Análise pela equipa"), ("Abril 2027", "Início dos pilotos")]),
    dict(slug="incubacao-turma-2027", nome="Incubação: primeira turma de 2027", via="Incubação",
         abre="2027-03-15T09:00:00+01:00", fecha="2027-04-30T17:00:00+01:00",
         abre_txt="15 Mar 2027 · 09:00 WAT", fecha_txt="30 Abr 2027 · 17:00 WAT",
         publico="Equipas e estudantes com uma ideia ou protótipo inicial",
         objectivo="Apoiar equipas a validar o problema e o produto antes de investir em escala.",
         criterios=["Problema concreto identificado.", "Equipa disponível para falar com potenciais utilizadores."],
         apoio=["Mentoria e engenharia da TIS.", "Entrada gratuita, sem cedência de capital (redacção por confirmar)."],
         compromissos=["Participar no programa de acompanhamento."],
         etapas=[("15 Mar 2027", "Abertura das candidaturas"), ("30 Abr 2027", "Fecho das candidaturas"), ("Maio 2027", "Análise pela equipa")]),
    dict(slug="exemplo-encerrada", nome="Chamada de demonstração: ferramentas para escolas", via="Incubação",
         abre="2026-09-01T09:00:00+01:00", fecha="2026-10-31T17:00:00+01:00",
         abre_txt="1 Set 2026 · 09:00 WAT", fecha_txt="31 Out 2026 · 17:00 WAT",
         publico="Equipas de estudantes",
         objectivo="Exemplo de uma chamada já terminada, para mostrar como a ficha se comporta.",
         criterios=["Equipa ligada a uma instituição de ensino."],
         apoio=["Mentoria."], compromissos=["Participar nas sessões."],
         etapas=[("1 Set 2026", "Abertura"), ("31 Out 2026", "Fecho")]),
]


def cabecalho(r, activo):
    itens = [f'<a href="{r}./">Início</a>']
    for url, nome in MENU:
        cur = ' aria-current="page"' if url == activo else ""
        itens.append(f'<a href="{r}{url}"{cur}>{nome}</a>')
    return f'''  <header class="site-header">
    <div class="site-header__bar">
      <a class="brand" href="{r}./" aria-label="Incubadora TIS — início">
        {LOGO}
        <span class="brand__text">Incubadora</span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <nav class="nav" id="menu" aria-label="Principal">
        {"".join(itens)}
        <a class="btn btn--blue" href="{r}parcerias/propor/?tipo=desafio">Propor um desafio {SETA}</a>
      </nav>
    </div>
  </header>'''


def rodape(r):
    return f'''  <footer class="site-footer">
    <div class="site-footer__inner">
      <div class="site-footer__top">
        <div class="site-footer__lead">
          <p class="eyebrow eyebrow--light">Contactos</p>
          <h2>Fale com a equipa da Incubadora.</h2>
          <p>Indique o motivo e use o formulário certo para uma candidatura ou parceria. Não envie dados sensíveis na mensagem.</p>
          <a class="btn btn--blue" href="{r}contactos/">Contactar a equipa {SETA}</a>
        </div>
        <nav class="site-footer__nav" aria-label="Rodapé">
          <div><h3>Explorar</h3>{"".join(f'<a href="{r}{u}">{n}</a>' for u, n in MENU)}</div>
          <div><h3>Utilitários</h3><a href="{r}contactos/">Contactos</a><a href="{r}privacidade/">Privacidade</a></div>
        </nav>
      </div>
      <div class="site-footer__bottom">
        <p>© 2026 TIS Digital Ventures · Incubadora TIS</p>
        <p>O nome da unidade é provisório. Conteúdo de exemplo.</p>
      </div>
    </div>
  </footer>'''


def pagina(caminho, titulo, descricao, corpo, activo="", scripts=(), base=None):
    """caminho: 'programas/' -> programas/index.html; base: prefixo fixo (só na 404)."""
    r = "../" * caminho.count("/") if base is None else base
    extra = "".join(f'\n  <script src="{r}{s}" defer></script>' for s in ("site.js", *scripts))
    html = f'''<!doctype html>
<html lang="pt-AO">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(titulo)} — Incubadora TIS</title>
  <meta name="description" content="{escape(descricao)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&family=Manrope:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{r}style.css?v=136">
  <link rel="stylesheet" href="{r}paginas.css?v=2">
</head>
<body>
  <a class="skip" href="#conteudo">Saltar para o conteúdo</a>
{cabecalho(r, activo)}
  <main id="conteudo" class="pg-main">
{corpo(r)}
  </main>
{rodape(r)}{extra}
</body>
</html>
'''
    destino = RAIZ / (caminho if caminho.endswith(".html") else caminho + "index.html")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(html, encoding="utf-8")


def topo(r, etiqueta, titulo, lead="", migalhas=(), extra=""):
    nav = ""
    if migalhas:
        lis = "".join(f'<li><a href="{r}{u}">{n}</a></li>' for u, n in migalhas)
        nav = f'<nav class="migalhas" aria-label="Caminho"><ol>{lis}</ol></nav>'
    return f'''    <section class="pg-topo"><div class="pg-topo__in">
      {nav}<p class="eyebrow">{etiqueta}</p>
      <h1>{titulo}</h1>
      {f'<p class="lead">{lead}</p>' if lead else ''}{extra}
    </div></section>'''


def sec(conteudo, tom=""):
    return f'\n    <section class="pg-sec{" pg-sec--" + tom if tom else ""}"><div class="pg-sec__in">{conteudo}</div></section>'


def cartoes(itens):
    return '<div class="grelha">' + "".join(
        f'<article class="cartao">{f"<span class=cartao__n>{n}</span>" if n else ""}<h3>{t}</h3><p>{p}</p>{link}</article>'
        for n, t, p, link in itens) + "</div>"


def seta(url, texto):
    return f'<a class="seta" href="{url}">{texto} →</a>'


def lista(itens):
    return '<ul class="lista">' + "".join(f"<li><strong>{a}</strong><span>{b}</span></li>" for a, b in itens) + "</ul>"


def faq(itens):
    return '<div class="faq">' + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in itens) + "</div>"


def datas(c):
    return f'data-chamada="{c["slug"]}" data-abre="{c["abre"]}" data-fecha="{c["fecha"]}"'


def cartao_chamada(r, c):
    return f'''<article class="cartao" {datas(c)}>
      <span class="estado" data-estado-texto></span>
      <h3>{c["nome"]}</h3>
      <dl class="factos"><div><dt>Destinatários</dt><dd>{c["publico"]}</dd></div>
      <div><dt>Prazo</dt><dd>{c["fecha_txt"]}</dd></div><div><dt>Via</dt><dd>{c["via"]}</dd></div></dl>
      {seta(f'{r}oportunidades/{c["slug"]}/', "Ver a chamada")}
      <p class="nota">Conteúdo fictício</p>
    </article>'''


def lista_chamadas(r, via=None):
    cs = [c for c in CHAMADAS if via is None or c["via"] == via]
    return '<div class="grelha" data-ordenar>' + "".join(cartao_chamada(r, c) for c in cs) + "</div>"


# ================= A Incubadora =================
pagina("incubadora/", "A Incubadora", "Missão, prioridades, actuação da TIS, percurso e perguntas frequentes.", lambda r:
    topo(r, "A Incubadora", "Ligar quem cria soluções a quem tem o problema.",
         "A Incubadora junta startups e equipas angolanas a organizações com desafios reais, com mentoria e engenharia da TIS.")
    + sec('<p class="aviso">Texto de trabalho. A missão, os valores e o nome da unidade aguardam validação institucional.</p>'
          '<p class="eyebrow">Missão</p><h2>Ajudar equipas angolanas a validar soluções digitais com clientes, antes de crescer.</h2>'
          + cartoes([("", "Rigor", "Distinguimos um objectivo de impacto de um resultado medido.", ""),
                     ("", "Proximidade", "Engenharia e validação perto do cliente e do seu problema.", ""),
                     ("", "Independência", "Linguagem apartidária e critérios publicados em cada chamada.", "")]))
    + sec('<p class="eyebrow">Prioridades</p><h2>Pela ordem institucional, social e financeira.</h2>'
          + lista([("1. Institucional", "Contribuir para a capacidade digital das organizações e do ecossistema."),
                   ("2. Social", "Desenvolver talento e soluções úteis a estudantes, equipas e comunidades."),
                   ("3. Financeira", "Criar condições para que as soluções validadas se sustentem.")]), "claro")
    + sec('<p class="eyebrow">Actuação da TIS</p><h2>O que a TIS traz.</h2>'
          + cartoes([("01", "Mentoria", "Acompanhamento para definir o problema e testar hipóteses.", ""),
                     ("02", "Engenharia", "Apoio técnico para construir e preparar o produto.", ""),
                     ("03", "Acesso a clientes", "Ligação a organizações dispostas a testar uma solução.", "")]))
    + sec('<p class="eyebrow">Percurso</p><h2>Da primeira ideia ao primeiro cliente.</h2>'
          + lista([("Descoberta", "Definir o problema e quem o sente."), ("Incubação", "Construir um protótipo e validá-lo."),
                   ("Validação com cliente", "Prova de conceito (PoC): um teste acordado com um cliente, com objectivo e prazo."),
                   ("Aceleração", "Preparar o produto para operar."), ("Escala", "Levar a solução a mais organizações.")])
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}programas/">Comparar os programas {SETA}</a></div>', "claro")
    + sec('<p class="eyebrow">Perguntas frequentes</p><h2>Sobre a Incubadora.</h2>'
          + faq([("Preciso de ter uma empresa constituída?", "As condições são publicadas em cada chamada. Consulte os critérios na ficha antes de se candidatar."),
                 ("A entrada é paga?", "A incubação prevê entrada gratuita e sem cedência de capital. A redacção final aguarda confirmação da área."),
                 ("Posso candidatar-me fora de uma chamada?", "Não. As candidaturas são recebidas apenas dentro do período publicado."),
                 ("Uma empresa pode propor um problema sem ter startup?", "Sim. Use “Propor um desafio”. A recepção do pedido não constitui aceitação de uma PoC.")])),
    activo="incubadora/")

# ================= Programas =================
def comparacao(r):
    return f'''<div class="tabela" tabindex="0" role="region" aria-label="Comparação dos programas"><table>
    <thead><tr><td></td><th scope="col">Incubação</th><th scope="col">Fast Track</th><th scope="col">Studio</th></tr></thead>
    <tbody>
      <tr><th scope="row">Entrada</th><td>Ideia ou protótipo inicial</td><td>Produto demonstrável e desafio de cliente</td><td>Por convite ou selecção</td></tr>
      <tr><th scope="row">Apoio</th><td>Mentoria e engenharia TIS para validar problema e produto</td><td>Ligação directa ao cliente e prova de conceito</td><td>Co-criação com equipa e engenharia partilhadas</td></tr>
      <tr><th scope="row">Condições</th><td>Entrada gratuita, sem cedência de capital</td><td>Evidência de produto, segundo a ficha</td><td>A definir caso a caso</td></tr>
      <tr><th scope="row">Próximo passo</th><td>{seta(r + "programas/incubacao/", "Ver a incubação")}</td><td>{seta(r + "programas/fast-track/", "Ver o Fast Track")}</td><td>{seta(r + "contactos/", "Contactar a equipa")}</td></tr>
    </tbody></table></div>'''

pagina("programas/", "Programas", "Compare as vias de entrada: incubação, Fast Track e Studio.", lambda r:
    topo(r, "Programas", "Três vias, conforme a maturidade da solução.", "Compare a fase de entrada, o apoio e as condições de cada via.")
    + sec('<p class="aviso">Redacção pública sujeita a validação pela área.</p>' + comparacao(r))
    + sec('<p class="eyebrow">Studio</p><h2>Co-criação selectiva de novos produtos com a TIS.</h2>'
          '<p class="pg-sec__intro">O Studio não tem candidaturas abertas ao público. A participação é por convite ou selecção, e o estado desta via segue o que for aprovado pela Incubadora.</p>', "claro"),
    activo="programas/")


def programa(slug, nome, lead, para, apoio, condicoes, passos, via):
    pagina(f"programas/{slug}/", nome, lead, lambda r:
        topo(r, "Programa", nome, lead, migalhas=[("programas/", "← Programas")])
        + sec('<p class="eyebrow">Para quem é</p><h2>' + para + '</h2>' + lista(apoio))
        + sec('<p class="eyebrow">Condições</p><h2>Antes de se candidatar.</h2>' + lista(condicoes)
              + '<p class="eyebrow">Como decorre</p>' + lista(passos), "claro")
        + sec('<p class="eyebrow">Oportunidades compatíveis</p><h2>Chamadas desta via.</h2>' + lista_chamadas(r, via)
              + f'<p class="aviso" data-sem-abertas hidden>Não há chamadas abertas nesta via. Acompanhe a próxima abertura em <a class="seta" href="{r}oportunidades/">Oportunidades</a>.</p>'),
        activo="programas/")

programa("incubacao", "Incubação", "Para validar o problema e o produto antes de investir em escala.",
         "Equipas com uma ideia ou um protótipo inicial.",
         [("Mentoria", "Sessões para definir o problema, o público e as hipóteses a testar."),
          ("Engenharia TIS", "Apoio técnico para construir o protótipo.")],
         [("Custo", "Entrada gratuita, sem cedência de capital (redacção por confirmar)."),
          ("Equipa", "Disponibilidade para falar com utilizadores e participar no acompanhamento.")],
         [("Candidatura", "Em três passos, sem criar conta, durante uma chamada aberta."),
          ("Análise", "A equipa da Incubadora analisa as candidaturas."),
          ("Incubação", "Validação do problema e do produto.")], "Incubação")

programa("fast-track", "Fast Track", "Para equipas com um produto demonstrável e um desafio de cliente.",
         "Equipas que já têm algo para mostrar e querem testá-lo com um cliente.",
         [("Ligação ao cliente", "Aproximação a uma organização com o problema que o produto resolve."),
          ("Prova de conceito", "Teste acordado com o cliente, com objectivo e medida de resultado.")],
         [("Produto", "Demonstrável, com a evidência pedida na ficha."),
          ("Desafio", "Um problema de cliente a que o produto responda.")],
         [("Candidatura", "Em três passos, com evidência do produto."),
          ("Enquadramento", "A equipa avalia o ajuste entre produto e desafio."),
          ("Piloto", "Prova de conceito com o cliente.")], "Fast Track")

# ================= Oportunidades =================
pagina("oportunidades/", "Oportunidades", "Chamadas abertas, anunciadas e encerradas, com público, critérios e prazos.", lambda r:
    topo(r, "Oportunidades", "Chamadas de candidatura.", "Abra uma ficha para ver para quem é, os critérios e o prazo. Candidata-se sem criar conta.")
    + sec('<p class="aviso">Chamadas fictícias, para demonstrar o protótipo. Os prazos estão em hora de Angola (WAT).</p>'
          f'<p class="aviso" data-sem-abertas hidden>Neste momento não há chamadas abertas. <a class="seta" href="{r}programas/">Conheça os programas →</a></p>'
          '<h2>Abertas, anunciadas e encerradas</h2>' + lista_chamadas(r)),
    activo="oportunidades/")


def accao(r, c):
    base = f'{r}oportunidades/'
    return (f'<div data-quando="aberta" hidden><a class="btn btn--blue" href="{base}{c["slug"]}/candidatar/">Candidatar-me {SETA}</a></div>'
            f'<div data-quando="anunciada" hidden><p class="nota">As candidaturas abrem a {c["abre_txt"]}.</p><a class="btn btn--linha" href="{base}">Ver outras oportunidades</a></div>'
            f'<div data-quando="encerrada" hidden><p class="nota">Encerrada a {c["fecha_txt"]}.</p><a class="btn btn--linha" href="{base}">Ver outras oportunidades</a></div>')


def ul(xs, tag="ul"):
    return f"<{tag}>" + "".join(f"<li>{x}</li>" for x in xs) + f"</{tag}>"


for c in CHAMADAS:
    via_slug = "fast-track" if c["via"] == "Fast Track" else "incubacao"
    pagina(f'oportunidades/{c["slug"]}/', c["nome"], c["objectivo"], lambda r, c=c, v=via_slug:
        f'<div {datas(c)}>'
        + topo(r, f'Chamada · {c["via"]}', c["nome"], migalhas=[("oportunidades/", "← Oportunidades")],
               extra=f'<span class="estado" data-estado-texto></span><dl class="factos"><div><dt>Abertura</dt><dd>{c["abre_txt"]}</dd></div><div><dt>Prazo</dt><dd>{c["fecha_txt"]}</dd></div></dl>')
        + sec(f'''<p class="aviso">Ficha fictícia, preparada para o protótipo.</p>
      <div class="ficha"><div class="ficha__corpo">
        <section><h2>Para quem é</h2><p>{c["publico"]}. {seta(f"{r}programas/{v}/", "Sobre esta via")}</p></section>
        <section><h2>Desafio e objectivo</h2><p>{c["objectivo"]}</p></section>
        <section><h2>Critérios</h2>{ul(c["criterios"])}<div class="so-movel">{accao(r, c)}</div></section>
        <section><h2>Apoio e compromissos</h2><h3>O que recebe</h3>{ul(c["apoio"])}<h3>O que se compromete a fazer</h3>{ul(c["compromissos"])}</section>
        <section><h2>Etapas e datas</h2>{lista(c["etapas"])}</section>
        <section><h2>Informação a preparar</h2>{ul(["Nome do projecto, contacto e província.", "Problema, público-alvo, solução, fase do produto e sector.", "Ligação de demonstração" + (" ou outra evidência do produto." if c["via"] == "Fast Track" else ", se existir.")])}</section>
        <section><h2>Perguntas frequentes</h2>{faq([("Preciso de criar conta?", "Não."), ("Posso rever antes de enviar?", "Sim. O último passo mostra um resumo que pode editar."), ("E se o prazo terminar enquanto preencho?", "A candidatura deixa de ser aceite, mas pode copiar o texto que escreveu.")])}</section>
      </div>
      <aside class="ficha__lado" aria-label="Candidatura"><span class="estado" data-estado-texto></span><p><strong>Prazo</strong><br>{c["fecha_txt"]}</p>{accao(r, c)}</aside></div>''')
        + '</div>', activo="oportunidades/")


# ---------- campos de formulário ----------
def campo(nome, rotulo, tipo="text", obrig=True, ajuda="", opcoes=None, extra=""):
    opc = "" if obrig else " (opcional)"
    desc = " ".join(([f"{nome}-ajuda"] if ajuda else []) + [f"{nome}-erro"])
    at = f'id="{nome}" name="{nome}" aria-describedby="{desc}"{" required" if obrig else ""} {extra}'
    if tipo == "textarea":
        el = f"<textarea {at}></textarea>"
    elif tipo == "select":
        el = f'<select {at}><option value="">Escolha…</option>' + "".join(f'<option value="{v}">{t}</option>' for v, t in opcoes) + "</select>"
    else:
        el = f'<input type="{tipo}" {at}>'
    return (f'<div class="campo"><label for="{nome}">{rotulo}{opc}</label>{f"<small id={nome}-ajuda>{ajuda}</small>" if ajuda else ""}'
            f'{el}<span class="erro" id="{nome}-erro"></span></div>')


def iguais(xs):
    return [(x, x) for x in xs]


PROVINCIAS = ["Bengo", "Benguela", "Bié", "Cabinda", "Cuando", "Cuanza Norte", "Cuanza Sul", "Cubango", "Cunene", "Huambo", "Huíla",
              "Icolo e Bengo", "Luanda", "Lunda Norte", "Lunda Sul", "Malanje", "Moxico", "Moxico Leste", "Namibe", "Uíge", "Zaire", "Fora de Angola"]
DEMO = '<p class="aviso"><strong>Protótipo de demonstração:</strong> este formulário não envia dados a ninguém. Use apenas informação de exemplo.</p>'
SEM_JS = '<noscript><p class="aviso aviso--erro">É necessário activar o JavaScript para preencher o formulário.</p></noscript>'


def lido(r):
    return (f'<div class="campo"><label class="marcar" for="dados"><input type="checkbox" id="dados" name="dados" required aria-describedby="dados-erro">'
            f'<span>Li a <a class="seta" href="{r}privacidade/" target="_blank" rel="noopener">informação sobre o tratamento de dados</a>.</span></label><span class="erro" id="dados-erro"></span></div>')


def confirmacao(r, mensagem, depois, rotulo_depois):
    return (f'<div class="form confirmacao" data-confirmacao tabindex="-1" hidden><h2>{mensagem}</h2><p>Referência: <span class="referencia" data-referencia></span></p>'
            f'<p>{depois}</p><p class="aviso">Demonstração: nenhum dado foi enviado nem registado, e não será enviado e-mail de confirmação.</p>'
            f'<a class="btn btn--linha" href="{r}{rotulo_depois[0]}">{rotulo_depois[1]}</a></div>')


# ================= Candidatura =================
for c in CHAMADAS:
    extra = ""
    if c["via"] == "Fast Track":
        extra = campo("evidencia", "Evidência de produto demonstrável", "textarea", ajuda="Descreva o que já funciona e onde pode ser visto.")
    pagina(f'oportunidades/{c["slug"]}/candidatar/', f'Candidatura — {c["nome"]}', "Candidatura em três passos, sem conta.", lambda r, c=c, extra=extra:
        f'<div {datas(c)}>'
        + topo(r, "Candidatura", c["nome"], f'Fecha a {c["fecha_txt"]}.', migalhas=[("oportunidades/", "Oportunidades"), (f'oportunidades/{c["slug"]}/', "← Ficha da chamada")],
               extra='<span class="estado" data-estado-texto></span>')
        + sec(DEMO + SEM_JS
          + '<ol class="passos" aria-label="Progresso"><li>1 · Equipa</li><li>2 · Solução</li><li>3 · Revisão</li></ol>'
          + f'<form class="form" data-form="candidatura-{c["slug"]}" data-prefixo="CAND" method="post" novalidate>'
          + '<fieldset data-passo><legend>1 · Equipa</legend>'
          + campo("projecto", "Nome do projecto") + campo("contacto_nome", "Nome do contacto", extra='autocomplete="name"')
          + campo("contacto_email", "E-mail do contacto", "email", extra='autocomplete="email"')
          + campo("provincia", "Província ou localização", "select", opcoes=iguais(PROVINCIAS))
          + campo("instituicao", "Instituição de ensino", obrig=False)
          + f'<div class="acoes"><button type="button" class="btn btn--blue" data-avancar disabled>Continuar {SETA}</button></div></fieldset>'
          + '<fieldset data-passo hidden><legend>2 · Solução</legend>'
          + campo("problema", "Problema", "textarea") + campo("publico", "Público-alvo") + campo("solucao", "Solução proposta", "textarea")
          + campo("fase", "Fase do produto", "select", opcoes=iguais(["Ideia", "Protótipo", "Produto demonstrável", "Com utilizadores"]))
          + campo("sector", "Sector", "select", opcoes=iguais(["Agricultura", "Comércio", "Educação", "Energia", "Finanças", "Saúde", "Serviços públicos", "Transportes", "Outro"]))
          + extra + campo("demo", "Ligação de demonstração", "url", obrig=False)
          + f'<div class="acoes"><button type="button" class="btn btn--linha" data-voltar disabled>Voltar</button><button type="button" class="btn btn--blue" data-avancar disabled>Rever {SETA}</button></div></fieldset>'
          + f'<fieldset data-passo hidden><legend>3 · Revisão</legend><p><strong>{c["nome"]}</strong><br>Fecha a {c["fecha_txt"]}.</p><div class="resumo"></div>'
          + lido(r)
          + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
          + '<div class="acoes"><button type="button" class="btn btn--linha" data-voltar disabled>Voltar</button><button type="submit" class="btn btn--blue" disabled>Enviar candidatura</button></div></fieldset></form>'
          + f'<div class="form" data-fechou tabindex="-1" hidden><h2>As candidaturas não estão abertas.</h2>'
            f'<p>Período desta chamada: {c["abre_txt"]} a {c["fecha_txt"]}. Não é possível enviar fora dele.</p>'
            f'<div class="acoes"><button type="button" class="btn btn--linha" data-copiar hidden>Copiar o texto que escrevi</button><a class="btn btn--blue" href="{r}oportunidades/">Ver outras chamadas {SETA}</a></div>'
            '<div class="campo" ><textarea hidden aria-label="Texto introduzido" readonly></textarea></div></div>'
          + confirmacao(r, "Recebemos a sua candidatura.", "A equipa irá analisar as candidaturas desta chamada.", ("oportunidades/", "Ver outras oportunidades")))
        + '</div>', activo="oportunidades/", scripts=["formularios.js"])

# ================= Empresas e parceiros =================
def propor(r, t):
    return seta(f"{r}parcerias/propor/?tipo={t}", "Pedir conversa" if t == "onpremises" else "Propor")

pagina("parcerias/", "Empresas e parceiros", "Desafios, parcerias institucionais, incubação on-premises e necessidades de PME.", lambda r:
    topo(r, "Empresas e parceiros", "Quatro formas de trabalhar com a TIS.", "Escolha a modalidade: a intenção segue pré-seleccionada no formulário. A recepção de um pedido não constitui aceitação de uma PoC.")
    + sec(cartoes([("01", "Propor um desafio", "Traz o problema e o resultado esperado de um piloto. A TIS avalia o enquadramento e procura quem o possa resolver.", propor(r, "desafio")),
                   ("02", "Parceria institucional", "Contribui com talento, mentoria, conhecimento ou espaço. A TIS organiza a participação das equipas.", propor(r, "institucional")),
                   ("03", "Patrocínio", "Apoia uma chamada ou um programa. A forma de reconhecimento é acordada caso a caso.", propor(r, "patrocinio")),
                   ("04", "Necessidade de PME", "Descreve a necessidade digital. A equipa contacta-o para procurar quem a possa resolver.", propor(r, "pme"))]))
    + sec('<p class="eyebrow">Incubação on-premises</p><h2>Acolha equipas nas suas instalações.</h2>'
          '<p class="pg-sec__intro">Para universidades, incubadoras e organizações com espaço disponível.</p>'
          + lista([("Quem acolhe as equipas", "A instituição parceira, com o local e os recursos que disponibiliza."),
                   ("Quem acompanha o programa", "A equipa da Incubadora TIS, em articulação com um ponto de contacto do parceiro (distribuição por validar)."),
                   ("Como começar", "Peça uma conversa de enquadramento, indicando o local e os recursos.")])
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}parcerias/propor/?tipo=onpremises">Incubação nas nossas instalações {SETA}</a></div>', "claro"),
    activo="parcerias/")

TIPOS = [("desafio", "Propor um desafio"), ("institucional", "Parceria institucional"), ("onpremises", "Incubação nas nossas instalações"),
         ("patrocinio", "Patrocínio"), ("pme", "Necessidade de PME")]

def quando(t, html):
    return f'<div data-tipo="{t}" hidden>{html}</div>'

pagina("parcerias/propor/", "Propor colaboração", "Um formulário que adapta os campos à intenção.", lambda r:
    topo(r, "Propor colaboração", "Diga-nos como quer colaborar.", "Os campos adaptam-se ao tipo de pedido.", migalhas=[("parcerias/", "← Empresas e parceiros")])
    + sec(DEMO + SEM_JS
      + '<form class="form" data-form="proposta" data-prefixo="PROP" method="post" novalidate><fieldset>'
      + campo("tipo", "Tipo de pedido", "select", opcoes=TIPOS)
      + campo("organizacao", "Organização", extra='autocomplete="organization"') + campo("nome", "Nome", extra='autocomplete="name"')
      + campo("email", "E-mail", "email", extra='autocomplete="email"') + campo("telefone", "Telefone", "tel", obrig=False, extra='autocomplete="tel"')
      + quando("desafio", campo("problema", "Problema", "textarea") + campo("resultado", "Resultado pretendido para o piloto", "textarea"))
      + quando("onpremises", campo("local", "Local") + campo("recursos", "Recursos disponíveis", "textarea"))
      + quando("patrocinio", campo("contribuicao", "Tipo de contribuição"))
      + quando("pme", campo("procura", "Solução procurada", "textarea"))
      + campo("descricao", "Descrição", "textarea", ajuda="Não inclua dados pessoais sensíveis nem informação confidencial.")
      + lido(r) + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
      + '<div class="acoes"><button type="submit" class="btn btn--blue" disabled>Enviar proposta</button></div></fieldset></form>'
      + confirmacao(r, "Recebemos a sua proposta.", "A equipa irá avaliar o enquadramento. A recepção do pedido não constitui aceitação de uma PoC.", ("parcerias/", "Voltar a Empresas e parceiros"))),
    activo="parcerias/", scripts=["formularios.js"])

# ================= Impacto =================
pagina("impacto/", "Projectos e impacto", "Como os pilotos serão avaliados e, depois, os casos autorizados.", lambda r:
    topo(r, "Projectos e impacto", "Medir antes de afirmar.", "Ainda não há casos autorizados para publicar. Explicamos o que a Incubadora pretende acompanhar.")
    + sec('<p class="eyebrow">Resultados a acompanhar</p><h2>Indicadores propostos, ainda não medidos.</h2>'
          + lista([("Problemas validados", "Número de problemas confirmados com utilizadores, por período."),
                   ("Soluções testadas", "Pilotos realizados em contexto real, com o que foi testado."),
                   ("Capacidade desenvolvida", "Pessoas que participaram em mentoria e engenharia."),
                   ("Ligações activadas", "Contactos entre equipas e organizações que passaram a trabalho conjunto.")])
          + '<p class="nota">Cada indicador publicado terá período de referência, descrição da medida e fonte.</p>')
    + sec('<p class="eyebrow">Como um piloto é avaliado</p><h2>Do problema ao resultado.</h2>'
          + cartoes([("01", "Acordar", "Problema, resultado esperado, prazo e forma de medir.", ""),
                     ("02", "Testar", "A solução é usada pelo cliente em contexto real.", ""),
                     ("03", "Registar", "Resultado com data e fonte. Só se publica com autorização.", "")])
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}parcerias/propor/?tipo=desafio">Propor um desafio {SETA}</a>'
          f'<a class="btn btn--linha" href="{r}impacto/projecto-exemplo/">Ver uma ficha de exemplo (fictícia)</a></div>', "claro"),
    activo="impacto/")

pagina("impacto/projecto-exemplo/", "Projecto de exemplo", "Modelo de ficha de projecto, com dados fictícios.", lambda r:
    topo(r, "Ficha de projecto · Exemplo fictício", "Controlo de stock para pequenas lojas.", "Sector: comércio.", migalhas=[("impacto/", "← Projectos e impacto")])
    + sec('<p class="aviso">Este projecto, a startup e o cliente não existem. Serve apenas para mostrar o modelo da ficha.</p>'
          '<p class="eyebrow">Problema</p><h2>Lojas que registam o stock em papel ficam sem produtos sem dar conta.</h2>'
          + lista([("Startup", "Constrói e adapta a aplicação de registo de stock."),
                   ("Cliente", "Disponibiliza uma loja para o teste e confirma os dados."),
                   ("TIS", "Mentoria, apoio de engenharia e acompanhamento da medição."),
                   ("Fase pública", "Prova de conceito em curso."),
                   ("O que está a ser testado", "Se o registo no telemóvel reduz as rupturas de stock."),
                   ("Resultado", "Ainda sem resultado publicado. Quando existir, terá data e fonte.")])
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}contactos/">Contactar a equipa {SETA}</a></div>'),
    activo="impacto/")

# ================= Contactos, privacidade, 404 =================
pagina("contactos/", "Contactos", "Fale com a equipa da Incubadora.", lambda r:
    topo(r, "Contactos", "Fale com a equipa da Incubadora.", "Se quer candidatar-se ou propor uma parceria, use o formulário específico.",
         extra=f'<div class="acoes"><a class="btn btn--outline" href="{r}oportunidades/">Candidatar-me</a><a class="btn btn--outline" href="{r}parcerias/propor/">Propor colaboração</a></div>')
    + sec('<p class="aviso">Canal institucional (e-mail, telefone e morada) por confirmar.</p>' + DEMO + SEM_JS
      + '<form class="form" data-form="contacto" data-prefixo="CONT" method="post" novalidate><fieldset>'
      + campo("nome", "Nome", extra='autocomplete="name"') + campo("email", "E-mail", "email", extra='autocomplete="email"')
      + campo("assunto", "Assunto", "select", opcoes=iguais(["Informação sobre programas", "Imprensa", "Comunidade e eventos", "Dados pessoais", "Outro"]))
      + campo("mensagem", "Mensagem", "textarea", ajuda="Não envie dados sensíveis (documentos de identificação, dados de saúde, palavras-passe ou dados bancários).")
      + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
      + '<div class="acoes"><button type="submit" class="btn btn--blue" disabled>Enviar mensagem</button></div></fieldset></form>'
      + confirmacao(r, "Recebemos a sua mensagem.", "A equipa irá analisar o seu pedido.", ("./", "Voltar ao início"))),
    scripts=["formularios.js"])

pagina("privacidade/", "Privacidade", "Informação sobre o tratamento de dados.", lambda r:
    topo(r, "Privacidade", "Informação sobre dados.")
    + sec('<p class="aviso">Rascunho por validar pelo Jurídico e pelo Digital Office. Não é ainda um aviso de privacidade aprovado.</p>'
          '<h2>Neste protótipo</h2><p class="pg-sec__intro">Os formulários não enviam dados. O que escreve fica apenas nesta sessão do seu navegador, para não se perder ao recarregar, e é apagado quando conclui o envio de demonstração ou fecha o separador.</p>'
          + '<p class="pg-sec__intro">O site carrega tipos de letra e bibliotecas de serviços externos (Google Fonts e, na página inicial, jsDelivr), que recebem o endereço IP do visitante.</p>'
          + '<h2>A definir antes da publicação</h2>'
          + lista([("Responsável pelo tratamento", "Por confirmar."), ("Finalidade", "Analisar candidaturas, propostas e pedidos de contacto."),
                   ("Dados recolhidos", "Os campos de cada formulário."), ("Quem tem acesso", "Equipa autorizada da Incubadora (perfis por definir)."),
                   ("Prazo de conservação", "Por confirmar."), ("Direitos e contacto", "Canal por confirmar.")])))


def nao_encontrada(r):
    return (topo(r, "Erro 404", "Esta página não existe.", "O endereço pode ter mudado ou ter sido escrito com um erro.",
                 extra=f'<div class="acoes"><a class="btn btn--blue" href="{r}./">Voltar ao início</a><a class="btn btn--outline" href="{r}oportunidades/">Ver oportunidades</a></div>'))

# A 404 é servida em qualquer profundidade, por isso usa caminhos a partir da raiz do GitHub Pages.
pagina("404.html", "Página não encontrada", "Página não encontrada.", nao_encontrada, base="/TIS-TESTE-6/")
print("Páginas geradas.")
