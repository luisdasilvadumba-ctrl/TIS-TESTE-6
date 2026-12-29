#!/usr/bin/env python3
"""Gera as páginas interiores do site a partir do sitemap (01.12.2026).

Correr na raiz do projecto:  python3 _gerar/paginas.py
As páginas geradas são reescritas: alterar os textos aqui, não no HTML.
A página inicial (index.html) NÃO é gerada.
"""
import re
import sys
from html import escape
from pathlib import Path

sys.dont_write_bytecode = True
import etiquetas

RAIZ = Path(__file__).resolve().parent.parent
INICIO = (RAIZ / "index.html").read_text(encoding="utf-8")
LOGO = re.search(r'<svg class="brand__logo".*?</svg>', INICIO, re.S).group(0)
SETA = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

MENU = [("incubadora/", "A Incubadora"), ("programas/", "Programas"), ("oportunidades/", "Oportunidades"),
        ("parcerias/", "Empresas e parceiros"), ("impacto/", "Projectos e impacto")]

# ---------- Chamadas (conteúdo fictício). Datas em hora de Angola (+01:00). ----------
# Ao mudar datas ou juntar chamadas, actualizar também index.html (data-abre, data-fecha e data-via-chamadas) e meta_cand.
CHAMADAS = [
    dict(slug="desafio-piloto-pme", meta_cand="Para equipas com produto demonstrável: candidate-se em três passos ao Desafio Piloto de soluções digitais para PME, até 28 Fev 2027.",
         nome="Desafio Piloto: Soluções digitais para PME", via="Fast Track",
         abre="2026-12-01T09:00:00+01:00", fecha="2027-02-28T17:00:00+01:00",
         abre_txt="1 Dez 2026 · 09:00 WAT", fecha_txt="28 Fev 2027 · 17:00 WAT",
         publico="Startups e equipas em Angola com produto demonstrável",
         objectivo="Testar com PME angolanas soluções digitais que simplifiquem vendas, stock ou cobranças.",
         criterios=["Equipa com pelo menos uma pessoa responsável pelo produto.", "Produto demonstrável (ligação, vídeo ou demonstração presencial).",
                    "Problema de PME identificado e público-alvo claro.", "Disponibilidade para um piloto acordado com o cliente."],
         apoio=["Mentoria e engenharia da TIS durante o piloto.", "Ligação ao cliente que acolhe o piloto."],
         compromissos=["Participar nas sessões de acompanhamento.", "Partilhar resultados do teste, com data e fonte."],
         etapas=[("1 Dez 2026", "Abertura das candidaturas"), ("28 Fev 2027", "Fecho das candidaturas"), ("Março 2027", "Análise pela equipa"), ("Abril 2027", "Início dos pilotos")]),
    dict(slug="incubacao-turma-2027", meta_cand="Para equipas e estudantes com uma ideia ou protótipo inicial: candidate-se em três passos à turma de Incubação, de 15 Mar a 30 Abr 2027.",
         nome="Incubação: primeira turma de 2027", via="Incubação",
         abre="2027-03-15T09:00:00+01:00", fecha="2027-04-30T17:00:00+01:00",
         abre_txt="15 Mar 2027 · 09:00 WAT", fecha_txt="30 Abr 2027 · 17:00 WAT",
         publico="Equipas e estudantes com uma ideia ou protótipo inicial",
         objectivo="Apoiar equipas a validar o problema e o produto antes de investir em escala.",
         criterios=["Problema concreto identificado.", "Equipa disponível para falar com potenciais utilizadores."],
         apoio=["Mentoria e engenharia da TIS.", "Entrada gratuita, sem cedência de capital."],
         compromissos=["Participar no programa de acompanhamento."],
         etapas=[("15 Mar 2027", "Abertura das candidaturas"), ("30 Abr 2027", "Fecho das candidaturas"), ("Maio 2027", "Análise pela equipa")]),
    dict(slug="exemplo-encerrada", meta_cand="Para equipas de estudantes: formulário de uma chamada de demonstração encerrada a 31 Out 2026. Consulte as outras chamadas em Oportunidades.",
         nome="Chamada de demonstração: ferramentas para escolas", via="Incubação",
         abre="2026-09-01T09:00:00+01:00", fecha="2026-10-31T17:00:00+01:00",
         abre_txt="1 Set 2026 · 09:00 WAT", fecha_txt="31 Out 2026 · 17:00 WAT",
         publico="Equipas de estudantes",
         objectivo="Exemplo de uma chamada já terminada, para mostrar como fica a ficha depois do prazo.",
         criterios=["Equipa ligada a uma instituição de ensino."],
         apoio=["Mentoria."], compromissos=["Participar nas sessões."],
         etapas=[("1 Set 2026", "Abertura"), ("31 Out 2026", "Fecho")]),
]


COM_BANDA = ("incubadora/", "programas/", "oportunidades/", "parcerias/", "impacto/")


def cabecalho(r, activo):
    itens = [f'<a class="nav__ligacao" data-texto="Início" href="{r}./">Início</a>']
    for url, nome in MENU:
        cur = ' aria-current="page"' if url == activo else ""
        itens.append(f'<a class="nav__ligacao" data-texto="{nome}" href="{r}{url}"{cur}>{nome}</a>')
    return f'''  <header class="site-header barra">
    <div class="site-header__bar">
      <a class="brand" href="{r}./" aria-label="Incubadora TIS — início">
        {LOGO}
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <nav class="nav" id="menu" aria-label="Principal">
        {"".join(itens)}
        <a class="btn btn--blue" href="{r}parcerias/propor/?tipo=desafio">Propor um desafio</a>
      </nav>
    </div>
  </header>'''


def rodape(r, faixa="", nota=True):
    return f'''  <footer class="site-footer">{faixa}
    <div class="site-footer__inner">
      <div class="site-footer__top">
        <div class="site-footer__lead">
          <p class="eyebrow eyebrow--light">Contactos</p>
          <h2>Vamos <br>conversar?</h2>
          <p>Escreva à equipa. Para candidaturas e propostas de colaboração há formulários próprios. Não envie dados sensíveis.</p>
          <a class="btn btn--blue" href="{r}contactos/">Falar com a equipa</a>
        </div>
        <nav class="site-footer__nav" aria-label="Rodapé">
          <div><h3>Explorar</h3>{"".join(f'<a href="{r}{u}">{n}</a>' for u, n in MENU)}</div>
          <div><h3>Contacto e dados</h3><a href="{r}contactos/">Contactos</a><a href="{r}privacidade/">Privacidade</a></div>
        </nav>
      </div>
      <div class="site-footer__bottom">
        <p>© 2026 TIS Digital Ventures · Incubadora TIS</p>
        {"<p>Site em demonstração, com conteúdo de exemplo. O nome da Incubadora é provisório.</p>" if nota else ""}
      </div>
    </div>
  </footer>'''


FECHO_LISTA = ("Não sabe qual é <br>a chamada certa?", ("programas/", "Comparar os programas"), ("incubadora/#percurso", "Ver o percurso inteiro"))


def faixa(r, titulo, um, dois, atributos=""):
    return f'''
    <section class="banda"{atributos}><div class="banda__in">
      <p class="eyebrow">O próximo passo</p>
      <h2{' class="longo"' if max(map(len, titulo.split("<br>"))) > 19 else ""}>{titulo}</h2>
      <div class="acoes"><a class="btn btn--blue" href="{r}{um[0]}">{um[1]}</a><a class="btn btn--outline" href="{r}{dois[0]}">{dois[1]}</a></div>
    </div></section>'''


def banda(r, caminho):
    """Faixa de fecho das páginas de conteúdo: um convite próprio de cada página; nas fichas, segue o estado da chamada."""
    desafio = ("parcerias/propor/?tipo=desafio", "Propor um desafio")
    comparar, perguntas = ("programas/", "Comparar os programas"), ("incubadora/#perguntas", "Ler as perguntas frequentes")
    chamada = next((c for c in CHAMADAS if caminho == f'oportunidades/{c["slug"]}/'), None)
    if chamada:
        ficha, outras = caminho, ("oportunidades/", "Ver outras chamadas")
        via = ("programas/fast-track/", "Conhecer o Fast Track") if chamada["via"] == "Fast Track" else ("programas/incubacao/", "Conhecer a incubação")
        # data-quando="" não corresponde a nenhum estado: é o fecho de quem não tem JavaScript, que o esconde
        return (f'<div class="bandas" {datas(chamada)}>' + faixa(r, *FECHO_LISTA, ' data-quando=""')
                + faixa(r, "A sua equipa <br>está pronta?", (ficha + "candidatar/", "Candidatar a minha equipa"), (ficha + "#preparar", "Ver a informação a preparar"), ' data-quando="aberta" hidden')
                + faixa(r, "Enquanto a chamada não abre, <br>conheça o programa.", via, outras, ' data-quando="anunciada" hidden')
                + faixa(r, "Esta chamada terminou. <br>Veja o que há mais.", outras, comparar, ' data-quando="encerrada" hidden') + "</div>")
    if caminho in ("programas/incubacao/", "programas/fast-track/"):
        return faixa(r, "Ainda <br>a comparar?", comparar, perguntas)
    return faixa(r, *{
        "incubadora/": ("Veja em que programa <br>pode entrar.", ("programas/", "Comparar os programas"), desafio),
        "programas/": ("Ficou com dúvidas <br>antes de escolher?", perguntas, ("impacto/#avaliacao", "Ver como avaliamos um piloto")),
        "oportunidades/": FECHO_LISTA,
        "parcerias/": ("Um bom piloto começa <br>com um problema bem contado.", ("impacto/#avaliacao", "Ver como avaliamos um piloto"), desafio),
        "impacto/": ("O primeiro caso a publicar <br>pode ser o seu.", comparar, ("oportunidades/", "Ver as chamadas")),
    }[caminho.split("/")[0] + "/"])


def pagina(caminho, titulo, descricao, corpo, activo="", scripts=(), base=None, classe=""):
    """caminho: 'programas/' -> programas/index.html; base: prefixo fixo (só na 404)."""
    r = "../" * caminho.count("/") if base is None else base
    interior = classe != "ip"  # todas menos a Incubadora: interiores.css leva-lhes o mesmo desenho
    # scroll suave como na Incubadora, menos onde há formulários (prenderia o scroll das caixas de texto)
    suave = ("assets/vendor/lenis.min.js",) if interior and not scripts else ()
    extra = "".join(f'\n  <script src="{r}{s}" defer></script>' for s in (*suave, "site.js?v=58", "botoes.js?v=9", *scripts, *(("interiores.js?v=1",) if interior else ())))
    estilo = (f'''
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{r}interiores.css?v=81">''' if interior else "")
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
  <link rel="stylesheet" href="{r}style.css?v=321">
  <link rel="stylesheet" href="{r}paginas.css?v=184">{estilo}
  <link rel="stylesheet" href="{r}barra.css?v=25">
  <link rel="stylesheet" href="{r}botoes.css?v=26">
</head>
<body class="figma{' int' if interior else ''}">
  <a class="skip" href="#conteudo">Saltar para o conteúdo</a>
{cabecalho(r, activo)}
  <main id="conteudo" class="pg-main{" " + classe if classe else ""}">
{corpo(r)}
  </main>
{rodape(r, banda(r, caminho) if caminho.startswith(COM_BANDA) and "candidatar/" not in caminho and "propor/" not in caminho else "", nota=classe != "ip")}{extra}
</body>
</html>
'''
    destino = RAIZ / (caminho if caminho.endswith(".html") else caminho + "index.html")
    destino.parent.mkdir(parents=True, exist_ok=True)
    html = re.sub(r"(?<!\.)\.(\s*</h[1-3]>)", r"\1", html)  # títulos sem ponto final
    destino.write_text(etiquetas.aplicar(html), encoding="utf-8")


def caminho_nav(r, aqui, migalhas=()):
    """Orientador «Início / Oportunidades / página actual»: diz a quem navega onde está. Existe em todas as páginas menos na inicial."""
    lis = "".join(f'<li><a href="{r}{u}">{n}</a></li>' for u, n in (("./", "Início"), *migalhas))
    return f'<nav class="migalhas" aria-label="Onde está"><ol>{lis}<li><span aria-current="page">{aqui}</span></li></ol></nav>'


def topo(r, etiqueta, titulo, lead="", migalhas=(), extra="", foto="", aqui=""):
    nav = caminho_nav(r, aqui or etiqueta, migalhas)
    cls = f" pg-topo--foto pg-topo--{foto}" if foto else ""
    return f'''    <section class="pg-topo{cls}"><div class="pg-topo__in">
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


def cab(titulo, intro="", etiqueta=""):
    """Cabeçalho de secção: título à esquerda, texto à direita e um fio por baixo (como em «Onde está a sua solução»)."""
    e = f'<p class="eyebrow">{etiqueta}</p>' if etiqueta else ""
    return f'<div class="i-cab"><div>{e}<h2>{titulo}</h2></div>{f"<div class=i-cab__texto>{intro}</div>" if intro else ""}</div>'


def duas(esquerda, direita):
    """Duas colunas: título e texto à esquerda, linhas à direita (como em «Primeiro a prova»)."""
    return f'<div class="i-duas"><div class="i-duas__texto">{esquerda}</div><div class="i-duas__lista">{direita}</div></div>'


def numeradas(itens):
    """Passos por ordem: número, título e texto em linhas (como em «O que a TIS põe na mesa»)."""
    return '<ol class="i-num">' + "".join(f'<li><span class="i-num__n" aria-hidden="true">{n:02d}</span><h3>{a}</h3><p>{b}</p></li>' for n, (a, b) in enumerate(itens, 1)) + "</ol>"


OF_ESTILOS = ('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700&display=swap" rel="stylesheet">'
              '<link rel="stylesheet" href="{r}oferta/oferta.css?v=32">')


def atalhos(r, titulo, etiqueta, itens):
    """Secção de ligações com a organização de «A missão e o papel da TIS» (números, tamanhos e espaços), sem o objecto 3D. Cada linha é uma ligação."""
    lis = "".join(f'<li><a class="of__linha" href="{u}"><span class="of__n" aria-hidden="true">{n:02d}</span><h3>{a}</h3><p>{b}</p>{SETA}</a></li>' for n, (a, b, u) in enumerate(itens, 1))
    return (OF_ESTILOS.format(r=r) + f'\n    <section class="of of--papel of--ir"><div class="of__in"><div class="of__cab"><div class="com-tag"><p class="eyebrow">{etiqueta}</p><h2>{titulo}</h2></div></div>'
            f'<ol class="of__lista" role="list">{lis}</ol></div></section>')


def painel(r, titulo, texto, itens, frase, sobre, botao, etiqueta="", tom="", classe="", foto=""):
    """Título (e texto à direita, se houver); em baixo, um painel e a lista numerada.
    No painel: frase grande em dois tons (separados por |) em cima, descrição e botão sem contorno em baixo.
    Com foto, o painel é só a imagem e o botão principal passa para a direita, por baixo da lista."""
    e = f'<p class="eyebrow">{etiqueta}</p>' if etiqueta else ""
    lis = "".join(f'<li><span class="pr__n" aria-hidden="true">{n:02d}</span><div><h3>{a}</h3><p>{b}</p></div></li>' for n, (a, b) in enumerate(itens, 1))
    u, l = botao
    ol = f'<ol class="pr__lista" role="list">{lis}</ol>'
    if foto:
        bloco = f'<img class="pr__foto" src="{r}assets/fotos/{foto}.jpg" alt="" width="2400" height="1340" loading="lazy">'
        ol = f'<div class="pr__lado">{ol}<a class="btn btn--blue" href="{u}">{l}</a></div>'
    else:
        # só uma frase (sem | nem descrição): fica mais pequena, em baixo, junto ao botão
        forte, _, leve = frase.partition("|")
        letras = f'<p class="pr__frase">{forte} <span>{leve}</span></p><p class="pr__sobre">{sobre}</p>' if leve else f'<p class="pr__frase pr__frase--baixo">{frase}</p>'
        bloco = f'<div class="pr__painel"><img class="pr__pontos" src="{r}assets/card-figma/pontos-esq.png" alt="" loading="lazy">{letras}<a class="seta pr__btn" href="{u}">{l} →</a></div>'
    return sec(f'<div class="pr__cab"><div>{e}<h2>{titulo}</h2></div>{f"<p>{texto}</p>" if texto else ""}</div>'
               f'<div class="pr__corpo">{bloco}{ol}</div>', tom).replace('class="pg-sec__in"', f'class="pg-sec__in pr{" " + classe if classe else ""}"', 1)


def zona_form(lado, form, fases=()):
    """Formulários: avisos à esquerda e formulário à direita. Com fases: avisos, barra das fases e formulário, uns por baixo dos outros."""
    if fases:
        lis = "".join(f'<li><span class="passos__n">{i}</span><span>{x}</span></li>' for i, x in enumerate(fases, 1))
        return (f'<div class="i-form i-form--fases"><div class="i-form__avisos">{lado}</div>'
                f'<ol class="passos" aria-label="Fases do formulário">{lis}</ol><div class="i-form__corpo">{form}</div></div>')
    return f'<div class="i-form"><div class="i-form__lado">{lado}</div><div class="i-form__corpo">{form}</div></div>'


def seta(url, texto):
    return f'<a class="seta" href="{url}">{texto} →</a>'


def blocos(itens):
    """Blocos lado a lado, separados por um fio tracejado: número, título e texto (como em «Os três programas, lado a lado»)."""
    return '<div class="vias vias--duas">' + "".join(f'<article class="via"><span class="via__n" aria-hidden="true">{n:02d}</span><header><h3>{a}</h3><p>{b}</p></header></article>' for n, (a, b) in enumerate(itens, 1)) + "</div>"


def abre_foto(etiqueta, titulo, itens, nota, botao, foto, alt, foco="", tom=""):
    """A organização de «Condições» dos programas: tudo à esquerda, fotografia à direita e o botão principal.
    Os pontos são linhas que abrem e fecham (uma de cada vez, a primeira já aberta), como nas perguntas frequentes.
    Usada em «As nossas prioridades» (Incubadora) e «O que vamos medir» (Projectos e impacto)."""
    linhas = "".join(f'<details name="abre"{" open" if n == 1 else ""}><summary><span class="prio__n" aria-hidden="true">{n:02d}</span><h3>{a}</h3></summary><div class="prio__c"><p>{b}</p></div></details>' for n, (a, b) in enumerate(itens, 1))
    estilo = f' style="object-position:{foco}"' if foco else ""
    return sec(f'<div class="cond cond--prio"><div class="cond__texto"><p class="eyebrow">{etiqueta}</p><h2>{titulo}</h2>'
               f'<div class="prio" style="--n:{len(itens)}">{linhas}</div><p class="cond__nota">{nota}</p>'
               f'<a class="btn btn--blue" href="{botao[0]}">{botao[1]}</a></div>'
               f'<div class="cond__foto"><img src="{foto}" alt="{alt}"{estilo} loading="lazy"></div></div>', tom)


def lista(itens):
    return '<ul class="lista">' + "".join(f"<li><strong>{a}</strong><span>{b}</span></li>" for a, b in itens) + "</ul>"


def ul(xs, tag="ul"):
    return f"<{tag}>" + "".join(f"<li>{x}</li>" for x in xs) + f"</{tag}>"


def faq(itens):
    return '<div class="faq">' + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in itens) + "</div>"


def datas(c):
    return f'data-chamada="{c["slug"]}" data-abre="{c["abre"]}" data-fecha="{c["fecha"]}"'


def hora(txt):
    """Nas fichas e formulários, a sigla WAT vai por extenso."""
    return txt.replace(" WAT", " (hora de Angola)")


def cartao_chamada(r, c):
    return f'''<article class="cartao chamada" {datas(c)}>
      <div class="chamada__topo"><span class="estado" data-estado-texto></span><span class="nota">Conteúdo fictício</span></div>
      <h3>{c["nome"]}</h3>
      <dl class="chamada__meta"><div><dt>Destinatários</dt><dd>{c["publico"]}</dd></div><div><dt>Programa</dt><dd>{c["via"]}</dd></div>
      <div data-quando="anunciada" hidden><dt>Abertura</dt><dd>{c["abre_txt"]}</dd></div><div><dt>Prazo</dt><dd>{c["fecha_txt"]}</dd></div></dl>
      {seta(f'{r}oportunidades/{c["slug"]}/', "Ver critérios e prazo")}
    </article>'''


def lista_chamadas(r, via=None):
    cs = [c for c in CHAMADAS if via is None or c["via"] == via]
    return '<div class="grelha" data-ordenar>' + "".join(cartao_chamada(r, c) for c in cs) + "</div>"


# ---------- As cinco fases do percurso (os "Saber mais" da página inicial chegam aqui) ----------
# id, nome (o que entra e o que sai de cada fase está na árvore: percurso/percurso.js)
FASES = [
    ("descoberta", "Descoberta"),
    ("incubacao", "Incubação"),
    ("validacao", "Validação com cliente"),
    ("aceleracao", "Aceleração"),
    ("escala", "Escala"),
]


# ================= Guias das cinco fases (secções da Incubadora, destino dos botões da página inicial) =================
# Orientações de trabalho, sem prazos nem números: a redacção final aguarda validação pela área.
GUIAS = {
    "descoberta": dict(
        titulo="Comece pela semente: o problema certo",
        lead="Antes de construir, confirme que o problema existe e que alguém o sente. É mais fácil corrigir uma frase do que um produto.",
        passos=("Falar com quem vive o problema", "Perceber quanto lhe custa hoje", "Escrever o problema numa frase clara"),
        cta=("programas/incubacao/", "Conhecer a incubação")),
    "incubacao": dict(
        titulo="Dê raízes à ideia: um protótipo que se possa testar",
        lead="Com o problema definido, construa a versão mais simples que já ensine alguma coisa a quem a experimentar.",
        passos=("Escolher o que testar primeiro", "Construir a versão mais simples", "Pô-la nas mãos de alguém"),
        cta=("oportunidades/", "Ver as chamadas")),
    "validacao": dict(
        titulo="O teste que conta: um cliente real",
        lead="Um piloto, ou prova de conceito, é um teste acordado com um cliente, com regras combinadas antes de começar. Com produto demonstrável e desafio de cliente, pode entrar nesta fase pelo Fast Track.",
        passos=("Combinar o objectivo com o cliente", "Definir como se mede o resultado", "Testar e decidir com o que se mediu"),
        cta=("programas/fast-track/", "Conhecer o Fast Track")),
    "aceleracao": dict(
        titulo="Ganhe tronco: um produto que aguenta o dia-a-dia",
        lead="O que o piloto ensinou passa a plano, para a solução aguentar quem a usa todos os dias.",
        passos=("Corrigir o que o teste mostrou", "Tornar a solução fiável", "Preparar o apoio a quem a usa"),
        cta=("contactos/", "Falar com a equipa")),
    "escala": dict(
        titulo="De uma árvore à floresta: chegar a mais clientes",
        lead="Depois do primeiro cliente, o desafio é repetir o resultado sem voltar à semente de cada vez.",
        passos=("Perceber o que se repete", "Adaptar a solução a novos clientes", "Crescer sem recomeçar do zero"),
        cta=("impacto/", "Ver o que vamos medir")),
}


# fotografia de cada fase (assets/fotos), o que mostra e o enquadramento
FOTOS_FASE = {
    "descoberta": ("inc-descoberta", "Duas pessoas a organizar notas numa parede de vidro", "72% 50%"),
    "incubacao": ("inc-incubacao", "Pessoa a programar diante de dois ecrãs", "100% 50%"),
    "validacao": ("inc-validacao", "Mãos de duas pessoas a testar um produto sobre uma mesa", "50% 50%"),
    "aceleracao": ("inc-aceleracao", "Duas pessoas a preparar encomendas", "100% 50%"),
    "escala": ("inc-escala", "Duas pessoas a olhar para a cidade através de uma janela", "85% 50%"),
}


def percurso_fases(r):
    """Percurso na própria página: um cartão por fase (#descoberta … #escala)."""
    saida = ('\n    <section id="percurso" class="fg"><div class="fg-pilha">'
             '\n    <div class="fg-cab"><div class="fg-cab__in"><div class="fg-cab__linha"><div class="com-tag"><p class="eyebrow">Da ideia ao cliente</p><h2>Da semente à <br>floresta, passo a passo.</h2></div>'
             '<p class="pg-sec__intro">Cinco fases, cada uma com o que vai fazer e o próximo passo. Entre onde a sua solução já está.</p></div></div></div>')
    for n, (i, nome) in enumerate(FASES, 1):
        g = GUIAS[i]
        u, t = g["cta"]
        foto, alt, foco = FOTOS_FASE[i]
        saida += (f'\n    <span id="{i}" class="fase__ancora"></span><section class="fase"><div class="fase__cartao">'
                  f'<div class="fase__foto fase__foto--{foto}"><img src="{r}assets/fotos/{foto}.jpg?v=2" alt="{alt}" style="object-position:{foco}" loading="lazy"></div>'
                  f'<div class="fase__texto"><p class="fase__passo eyebrow">Fase {n:02d} de 05 · {nome}</p><h3>{g["titulo"]}</h3><p class="fase__lead">{g["lead"]}</p>'
                  f'<div class="fase__passos"><h4>O que vai fazer:</h4><ol role="list">{"".join(f"<li>{x}</li>" for x in g["passos"])}</ol></div>'
                  f'<a class="fase__cta" href="{r}{u}">{t}</a></div></div></section>')
    return saida + '</div></section>'


# ================= A Incubadora =================
def of_linhas(itens):
    return "".join(f'<li class="of__linha{" activa" if n == 1 else ""}" tabindex="0"><span class="of__n">{n:02d}</span><h3>{t}</h3><p>{p}</p></li>'
                   for n, (t, p) in enumerate(itens, 1))


def missao(r, titulo, texto, itens):
    """«A missão e o papel da TIS»: a mesma organização de «O que a TIS põe na mesa», com outros objectos 3D. Traz a folha de estilos das duas."""
    return ("\n    " + OF_ESTILOS.format(r=r) +
            f'\n    <section id="missao" class="of of--papel"><div class="of__in"><div class="of__cab"><div class="com-tag"><p class="eyebrow">Quem somos</p><h2>{titulo}</h2></div><p>{texto}</p></div>'
            f'<ol class="of__lista">{of_linhas(itens)}<li class="of__objecto" data-formas="missao" aria-hidden="true"><canvas></canvas></li></ol></div></section>')


def para_quem(r, titulo, texto, itens, formas, outro):
    """«Para quem é» de um programa, com a organização de «A missão e o papel da TIS»."""
    lado = formas == "incubacao"  # título à esquerda e descrição à direita; no Fast Track, a descrição fica por baixo do título
    botao = f'<a class="btn btn--blue" href="{r}programas/{outro[1]}/">{outro[2]}</a>'
    depois = f'<p class="etapas-percurso"><span>{outro[0]}</span>{botao}</p>'
    return (missao(r, titulo, "", itens).replace('id="missao" class="of of--papel"', 'id="para-quem" class="of of--papel of--programa' + (' of--lado"' if lado else '"')).replace('Quem somos', 'Para quem é').replace('data-formas="missao"', f'data-formas="{formas}"')
            .replace('</h2></div><p></p></div>', f'</h2></div><div class="of__texto">{texto}</div></div>')
            .replace('</ol>', f'</ol>{depois}')
            + f'<script type="module" src="{r}oferta/oferta.js?v=16"></script>')


def como_decorre(r, passos, formas, depois):
    """«Como decorre» de um programa, com a organização da página Incubadora. Vem depois de para_quem(), que já traz a folha e o programa do 3D."""
    return ('\n    <section id="como-decorre" class="of of--papel of--programa"><div class="of__in"><div class="of__cab"><div class="com-tag"><p class="eyebrow">Etapas</p><h2>Como decorre</h2></div></div>'
            f'<ol class="of__lista">{of_linhas(passos)}<li class="of__objecto" data-formas="{formas}" aria-hidden="true"><canvas></canvas></li></ol>{depois}</div></section>')


def oferta(r, itens):
    """«O que a TIS põe na mesa»: três linhas e um objecto 3D que muda com a linha escolhida."""
    return ('\n    <section id="oferta" class="of"><div class="of__in"><div class="of__cab"><div class="com-tag"><p class="eyebrow">O que oferecemos</p><h2>O que a TIS põe na mesa.</h2></div>'
            '<p>Três apoios para levar a sua ideia até um cliente: quem a questiona, quem constrói consigo e quem a põe à prova.</p></div>'
            f'<ol class="of__lista">{of_linhas(itens)}<li class="of__objecto" aria-hidden="true"><canvas></canvas></li></ol></div></section>'
            f'<script type="module" src="{r}oferta/oferta.js?v=16"></script>')


def onde(r, situacoes):
    """«Onde está a sua solução hoje?»: quatro colunas de margem a margem, cada uma com a sua fotografia. A escolhida alarga e mostra o texto (site.js).
    Abaixo de 1136px passam a linhas, que abrem com um toque. Em cada foto, o primeiro número é onde está o rosto principal (fechada); o segundo, o centro do grupo (aberta).
    A do produto tem quatro pessoas: fica mais afastada (--zoom) e, em linhas, centra-se nas duas da direita (--par-t). A da organização, em linhas, centra-se em quem está à mesa."""
    fotos = [("onde-ideia", .55, .66), ("onde-prototipo", .74, .75), ("onde-produto", .78, ".54;--par-t:.78;--zoom:1.8"), ("onde-organizacao", .57, ".7;--par-t:.58")]
    itens = "".join(f'<li class="cl__item{" activa" if n == 1 else ""}" style="--rosto:{a};--par:{b}"><span class="cl__foto"><img src="{r}assets/fotos/{f}.jpg?v=6" alt="" loading="lazy"></span><span class="cl__veu"></span>'
                    f'<span class="cl__n" aria-hidden="true">0{n}</span><div class="cl__txt"><h3>{t}</h3>'
                    f'<div class="cl__mais"><div><p>{p}</p><a class="btn btn--blue" href="{u}">{l}</a></div></div></div></li>'
                    for n, ((t, p, u, l), (f, a, b)) in enumerate(zip(situacoes, fotos), 1))
    return ('\n    <section id="onde" class="on on--colunas"><div class="on__in"><div class="on__cab"><div class="com-tag"><p class="eyebrow">Por onde começar</p><h2>Onde está a <br>sua solução hoje?</h2></div>'
            '<p>Escolha a frase que podia <br>ser sua. Levamo-lo directamente ao passo certo.</p></div></div>'
            f'<ol class="cl" role="list" data-activa="1">{itens}</ol></section>')


def incubadora(r):
    situacoes = [("Tenho uma ideia", "Ainda sem código? Óptimo. Comece por saber <br>quem sofre com o problema.", "#descoberta", "Plantar a ideia"),
                 ("Tenho um protótipo", "Confirme que o problema existe e que o seu produto o resolve, <br>com o apoio da incubação.", f"{r}programas/incubacao/", "Conhecer a incubação"),
                 ("Tenho um produto demonstrável", "O Fast Track pressupõe produto demonstrável e desafio <br>de cliente. Veja as condições.", f"{r}programas/fast-track/", "Conhecer o Fast Track"),
                 ("Sou uma organização com um problema", "Não precisa de startup. Traga o problema <br>e procuramos quem o resolva.", f"{r}parcerias/propor/?tipo=desafio", "Propor um desafio")]
    fases_html = percurso_fases(r)
    def trio(itens, cls):
        return f'<div class="{cls}">' + "".join(f"<article><h3>{t}</h3><p>{p}</p></article>" for t, p in itens) + "</div>"
    traz = [("Mentoria", "Alguém que faz as perguntas difíceis <br>antes de o mercado as fazer."), ("Engenharia", "Mãos técnicas ao seu lado para <br>construir e preparar o produto."), ("Acesso a clientes", "Ligação a quem tem o problema <br>e pode pôr a solução à prova.")]
    valores = [("Rigor", "Só falamos de resultados depois de os medir."), ("Proximidade", "Construímos e testamos junto de quem vive o problema."), ("Independência", "Usamos linguagem apartidária e publicamos os critérios de cada chamada, iguais para todas as equipas.")]
    perguntas = faq([("Preciso de ter uma empresa constituída?", "Depende da chamada. Consulte os critérios na ficha antes de se candidatar."),
                     ("A entrada é paga?", "Na incubação, não: a entrada é gratuita, sem cedência de capital. Para o Fast Track, consulte as condições na ficha da chamada."),
                     ("Posso candidatar-me fora de uma chamada?", "Não. As candidaturas são recebidas apenas dentro do período publicado."),
                     ("Uma empresa pode propor um problema sem ter startup?", "Sim. Use «Propor um desafio». Receber o pedido não significa aceitar um piloto.")])
    papel = [("Seleccionar", "Publica as chamadas e analisa as candidaturas segundo os critérios de cada ficha."),
             ("Preparar", "Ajuda a equipa e o cliente a combinar o que vão testar e como se mede."),
             ("Registar", "Regista o que aconteceu, com data e fonte. Só publica casos autorizados.")]
    prioridades = [("Institucional", "Dar a universidades, empresas e organismos públicos um caminho claro para trabalhar com startups."),
                   ("Social", "Contribuir para que estudantes e equipas ganhem competências a resolver problemas reais."),
                   ("Financeira", "Contribuir para que as soluções testadas se tornem negócios capazes de crescer.")]
    def pv(titulo, texto, itens, tom=""):
        return sec(f'<div class="pv__texto"><div class="com-tag"><p class="eyebrow">Os nossos valores</p><h2>{titulo}</h2></div>{texto}</div>{trio(itens, "pv__lista")}', tom).replace('class="pg-sec__in"', 'class="pg-sec__in pv"', 1)
    # ordem da página: o que é, o que oferece, para quem é, como funciona, em que acredita, dúvidas
    return (topo(r, "A Incubadora", "Quem cria, ao lado de quem tem o problema.",
                 "Juntamos equipas e organizações para resolver desafios reais, com mentoria, engenharia da TIS e acesso a clientes.", foto="incubadora")
            + f'\n    <script src="{r}assets/vendor/lenis.min.js"></script>' # scroll suave, como na página inicial
            + missao(r, "A missão e o papel da TIS.", "A Incubadora TIS é uma iniciativa da TIS Digital Ventures. A nossa missão é ajudar equipas angolanas a provar, com um cliente real, que a sua solução resolve um problema. Neste caminho, a TIS tem três tarefas.", papel)
            + oferta(r, traz)
            + onde(r, situacoes)
            + fases_html
            + abre_foto("Objectivos", "As nossas prioridades, por&nbsp;ordem.", prioridades,
                        "São objectivos por medir. Quando houver medições, serão publicadas com período, medida e fonte.",
                        (f"{r}impacto/", "Ver projectos e impacto"), f"{r}assets/fotos/inc-prioridades.jpg", "Duas pessoas a conversar diante de um ecrã com um gráfico de barras")
            + pv("Primeiro a prova, <br>depois o crescimento.", "<p>Três valores orientam as nossas decisões, da selecção ao resultado.</p>", valores)
            + f'\n    <section id="perguntas" class="pg-sec pg-sec--claro"><div class="pg-sec__in"><div class="com-tag"><p class="eyebrow">Dúvidas</p><h2>Perguntas frequentes.</h2></div>{perguntas}</div></section>')


pagina("incubadora/", "A Incubadora", "Conheça a missão, as prioridades e o papel da Incubadora TIS em Angola, os apoios, o percurso em cinco fases e as perguntas frequentes.", incubadora, activo="incubadora/", classe="ip")

# ================= Programas =================
def programas_pagina(r):
    vias = [("incubacao", "Incubação", "Da ideia ao protótipo.", "Ideia ou protótipo inicial",
             "Mentoria e engenharia TIS", "Entrada gratuita, sem cedência de capital", "programas/incubacao/", "Conhecer a incubação", "Só com uma chamada aberta"),
            ("fast-track", "Fast Track", "Do produto ao cliente.", "Produto demonstrável e desafio de cliente",
             "Ligação directa ao cliente e piloto", "Evidência de produto, segundo a ficha", "programas/fast-track/", "Conhecer o Fast Track", "Só com uma chamada aberta"),
            ("studio", "Studio", "Um produto novo, em conjunto.", "Por convite ou selecção",
             "Equipa e engenharia partilhadas", "A definir caso a caso", "contactos/?assunto=studio", "Perguntar pelo Studio", "Sem candidaturas abertas")]
    # cada via é uma coluna, com os mesmos elementos da secção «Programas» da página inicial
    def coluna(n, v):
        slug, nome, frase, entra, apoio, condicoes, url, accao, cand = v
        linhas = "".join(f"<div><dt>{t}</dt><dd>{d}</dd></div>" for t, d in
                         (("Entra com", entra), ("Apoio", apoio), ("Condições", condicoes), ("Candidatura", cand)))
        return (f'<article class="via"><span class="via__n">{n:02d}</span><header><h3>{nome}</h3><p>{frase}</p></header>'
                f'<dl>{linhas}</dl><a class="btn btn--blue via__ir" href="{r}{url}">{accao}</a></article>')
    comp = ('<section id="comparar" class="pg-sec pg-sec--claro"><div class="pg-sec__in">' + cab("Os três programas, lado a lado.", etiqueta="Comparar") +
            '<div class="vias">' + "".join(coluna(n, v) for n, v in enumerate(vias, 1)) + '</div></div></section>')
    studio = (f'<section id="studio" class="pg-sec"><div class="pg-sec__in"><div class="fase__cartao"><div class="fase__foto"><img src="{r}assets/fotos/prog-studio.jpg?v=3" alt="Pessoa a medir uma peça impressa em 3D, ao lado da impressora e de cadernos com esboços" style="object-position:50% 15%" loading="lazy"></div>'
              '<div class="fase__texto"><p class="fase__passo eyebrow">Por convite ou selecção</p><h2>Studio: produtos novos, criados em conjunto.</h2>'
              '<p class="fase__lead">A TIS e uma equipa escolhida criam um produto novo. Não há candidaturas abertas: a participação é por convite ou selecção.</p>'
              f'<a class="fase__cta" href="{r}contactos/?assunto=studio">Perguntar pelo Studio</a></div></div></div></section>')
    pontes = atalhos(r, "Para onde quer ir agora?", "Continuar",
                     [("Ver o percurso inteiro", "Da semente à floresta, fase a fase.", f"{r}incubadora/#percurso"),
                         ("Ver as chamadas", "Só se recebem candidaturas com uma chamada aberta.", f"{r}oportunidades/"),
                         ("Propor um desafio", "Tem uma organização, não uma startup? Traga o problema e procuramos quem o resolva.", f"{r}parcerias/propor/?tipo=desafio")])
    return (topo(r, "Programas", "Que programa serve a sua fase?", "Compare a entrada, o apoio e as condições, e escolha pela fase em que a sua solução está.", foto="programas")
            + "\n    " + comp + "\n    " + studio + "\n    " + pontes)


pagina("programas/", "Programas", "Compare a Incubação, o Fast Track e o Studio: com que pode entrar, que apoio recebe e quais são as condições de cada programa.", programas_pagina, activo="programas/", classe="pp")


def candidatar_topo(r, via):
    """Acção no topo do programa, conforme o estado da chamada. site.js mostra uma só (data-bilhetes): a aberta que fecha
    primeiro; sem abertas, a próxima a abrir; sem nenhuma (ou sem JavaScript), a ligação para Oportunidades.
    Leva à ficha e não ao formulário: os critérios vêm antes da candidatura."""
    def uma(c):
        ficha = f'{r}oportunidades/{c["slug"]}/'
        nota = lambda rotulo, quando: f'<p class="topo-accao__nota"><strong>{rotulo} {hora(quando)}</strong><span>Chamada fictícia, para demonstração</span></p>'
        return (f'<div class="topo-accao" {datas(c)} hidden>'
                f'<div data-quando="aberta" hidden><a class="btn btn--blue" href="{ficha}">Candidatar a minha equipa</a>{nota("Prazo:", c["fecha_txt"])}</div>'
                f'<div data-quando="anunciada" hidden><a class="btn btn--blue" href="{ficha}">Ver a próxima chamada</a>{nota("Abre a", c["abre_txt"])}</div></div>')
    return ('<div class="topo-accoes" data-bilhetes>' + "".join(uma(c) for c in CHAMADAS if c["via"] == via)
            + f'<div class="topo-accao" data-sem-chamada><div><a class="btn btn--blue" href="{r}oportunidades/">Ver oportunidades</a></div></div></div>')


def inteiro(r):
    return f'<p class="etapas-percurso"><a class="btn btn--blue" href="{r}incubadora/#percurso">Ver o percurso inteiro</a></p>'


def condicoes_foto(r, slug, condicoes):
    """«Condições» de um programa: título e blocos à esquerda, fotografia à direita."""
    alt = {"incubacao": "Duas pessoas a conversar num corredor de escritório, uma delas com um caderno na mão",
           "fast-track": "Duas pessoas a testar um protótipo ligado a um computador portátil, numa oficina"}[slug]
    return ('<div class="cond"><div class="cond__texto"><p class="eyebrow">Condições</p><h2>O que precisa de saber para entrar.</h2>'
            f'{blocos(condicoes)}</div><div class="cond__foto"><img src="{r}assets/fotos/cond-{slug}.jpg" alt="{alt}" loading="lazy"></div></div>')


def programa(slug, nome, lead, para, apoio, condicoes, passos, via, formas, outro, fase="", meta=""):
    pagina(f"programas/{slug}/", nome, meta or lead, lambda r:
        topo(r, "Programa", nome, lead, migalhas=[("programas/", "Programas")], foto=slug, aqui=nome, extra=candidatar_topo(r, via))
        + para_quem(r, para, f'<p>{fase}</p>', apoio, formas, outro)
        + sec(condicoes_foto(r, slug, condicoes))
        + como_decorre(r, passos, formas + "-etapas", inteiro(r))
        + sec(cab("Veja o estado e o prazo de cada uma.", etiqueta="Chamadas deste programa") + lista_chamadas(r, via)
              + '<p class="aviso" data-sem-abertas="anunciada" hidden>As candidaturas a este programa ainda não abriram. Consulte a chamada anunciada: a ficha indica a data de abertura e a informação a preparar.</p>'
              f'<p class="aviso" data-sem-abertas="encerrada" hidden>De momento, não há candidaturas abertas nem anunciadas para este programa. As novas chamadas são publicadas em <a class="seta" href="{r}oportunidades/">Oportunidades</a>.</p>'),
        activo="programas/")

programa("incubacao", "Incubação", "Prove que o problema existe e que o seu produto o resolve, antes de investir a sério.",
         "Equipas com uma ideia ou um protótipo inicial.",
         [("Mentoria", "Conversas que afinam o problema, o público e o que vale a pena testar."),
          ("Engenharia TIS", "Apoio técnico para construir um protótipo que se possa testar.")],
         [("Custo e capital", "Entrada gratuita, sem cedência de capital: a equipa não entrega parte da empresa."),
          ("Equipa", "Disponibilidade para falar com utilizadores e participar no acompanhamento.")],
         [("Candidatura", "Em três passos, sem criar conta, durante uma chamada aberta."),
          ("Análise", "A equipa da Incubadora analisa as candidaturas segundo os critérios da ficha."),
          ("Incubação", "Trabalho com mentoria e engenharia para validar o problema e o produto.")], "Incubação",
         fase="No percurso, a incubação acompanha as fases 01 e 02: confirmar o problema e chegar a um protótipo que se possa testar.",
         meta="Para equipas com uma ideia ou protótipo inicial: mentoria e engenharia da TIS, entrada gratuita, sem cedência de capital. Veja as chamadas.",
         formas="incubacao", outro=("Já tem produto demonstrável?", "fast-track", "Conhecer o Fast Track"))

programa("fast-track", "Fast Track", "Já tem produto demonstrável? Leve-o directamente a um cliente com um desafio.",
         "Equipas com produto demonstrável, para responder a um desafio de cliente.",
         [("Ligação ao cliente", "Contacto directo com a organização que tem o desafio a que o seu produto responde."),
          ("Piloto", "Também chamado prova de conceito: um teste com objectivo e medida combinados com o cliente.")],
         [("Produto", "Demonstrável, com a evidência pedida na ficha."),
          ("Desafio", "Um problema de cliente a que o produto responda.")],
         [("Candidatura", "Em três passos, com evidência do produto."),
          ("Enquadramento", "A equipa avalia se o produto responde ao desafio."),
          ("Piloto", "Teste da solução com o cliente.")], "Fast Track",
         fase="No percurso, o Fast Track entra na fase 03, Validação com cliente.", formas="fasttrack", outro=("Só tem uma ideia ou um protótipo?", "incubacao", "Conhecer a incubação"),
         meta="Para equipas com produto demonstrável e desafio de cliente: veja o apoio, as condições e as chamadas do Fast Track da Incubadora TIS.")

# ================= Oportunidades =================
pagina("oportunidades/", "Oportunidades", "Para startups e equipas em Angola: veja as chamadas abertas, anunciadas e encerradas, com destinatários, critérios e prazos.", lambda r:
    topo(r, "Oportunidades", "Chamadas para candidatar a sua equipa.", "Encontre a chamada que encaixa na sua equipa, veja os critérios e o prazo e candidate-se sem criar conta.", foto="oportunidades")
    + sec('<p class="aviso">Chamadas fictícias, para demonstração. Os prazos estão em hora de Angola (WAT).</p>'
          f'<p class="aviso" data-sem-abertas hidden>Neste momento não há chamadas abertas. <a class="seta" href="{r}programas/">Comparar os programas →</a></p>'
          '<div class="filtro"><div class="com-tag"><p class="eyebrow">Chamadas</p><h2 class="filtro__titulo">Filtrar por estado</h2></div><div class="filtro__opcoes" role="group" aria-label="Filtrar por estado">'
          + "".join(f'<button type="button" class="pilula" data-filtro="{v}" aria-pressed="{"true" if not v else "false"}">{t}</button>'
                    for v, t in [("", "Todas"), ("aberta", "Abertas"), ("anunciada", "Anunciadas"), ("encerrada", "Encerradas")])
          + '</div></div>' + lista_chamadas(r) + '<p class="nota" data-filtro-vazio hidden role="status">Não há chamadas neste estado.</p>'),
    activo="oportunidades/")


def por_extenso(t):
    return t.replace(" · ", ", às ").replace(" WAT", " (hora de Angola)")


def accao(r, c):
    base = f'{r}oportunidades/'
    return (f'<div data-quando="aberta" hidden><a class="btn btn--blue" href="{base}{c["slug"]}/candidatar/">Candidatar a minha equipa</a></div>'
            f'<div data-quando="anunciada" hidden><p class="nota">As candidaturas abrem a {por_extenso(c["abre_txt"])}. Até lá, prepare a informação pedida no formulário.</p>'
            f'<a class="btn btn--blue" href="#preparar">Ver a informação a preparar</a><a class="btn btn--linha" href="{r}contactos/">Falar com a equipa</a></div>'
            f'<div data-quando="encerrada" hidden><p class="nota">Esta chamada encerrou a {por_extenso(c["fecha_txt"])}.</p><a class="btn btn--linha" href="{base}">Ver outras chamadas</a></div>')


for c in CHAMADAS:
    via_slug = "fast-track" if c["via"] == "Fast Track" else "incubacao"
    pagina(f'oportunidades/{c["slug"]}/', c["nome"], c["objectivo"], lambda r, c=c, v=via_slug:
        f'<div {datas(c)}>'
        + topo(r, f'Chamada {"da" if c["via"] == "Incubação" else "do"} {c["via"]}', c["nome"], migalhas=[("oportunidades/", "Oportunidades")], aqui=c["nome"],
               extra=f'<span class="estado" data-estado-texto></span><dl class="factos"><div><dt>Abertura</dt><dd>{hora(c["abre_txt"])}</dd></div><div><dt>Prazo</dt><dd>{hora(c["fecha_txt"])}</dd></div></dl>')
        + sec(f'''<p class="aviso">Chamada fictícia, para demonstração.</p>
      <div class="ficha"><div class="ficha__corpo">
        <section><h2>Para quem é</h2><p>{c["publico"]}. {seta(f"{r}programas/{v}/", "Conhecer o Fast Track" if v == "fast-track" else "Conhecer a incubação")}</p>{f'<p>Só tem uma ideia ou um protótipo? <a class="seta" href="{r}programas/incubacao/">Conhecer a incubação →</a></p>' if v == "fast-track" else ""}</section>
        <section><h2>Desafio e objectivo</h2><p>{c["objectivo"]}</p></section>
        <section><h2>Critérios</h2>{ul(c["criterios"])}<div class="so-movel">{accao(r, c)}</div></section>
        <section><h2>Apoio e compromissos</h2><h3>O que recebe</h3>{ul(c["apoio"])}<h3>O que se compromete a fazer</h3>{ul(c["compromissos"])}</section>
        <section><h2>Etapas e datas</h2>{lista(c["etapas"])}</section>
        <section id="preparar"><h2>Informação a preparar</h2>{ul(["Nome do projecto, nome e e-mail do contacto, e província.", "Instituição de ensino, se aplicável.", "Problema, público-alvo, solução, fase do produto e sector.", "Evidência do produto: o que já funciona e onde pode ser visto." if c["via"] == "Fast Track" else "Ligação de demonstração, se existir."])}</section>
        <section><h2>Perguntas frequentes</h2>{faq([("Preciso de criar conta?", "Não. Basta preencher o formulário da chamada."), ("Posso rever antes de enviar?", "Sim. O último passo mostra um resumo que pode editar."), ("E se o prazo terminar enquanto preencho?", "A candidatura deixa de ser aceite, mas pode copiar o texto que escreveu.")])}</section>
      </div>
      <aside class="ficha__lado" aria-label="Candidatura"><span class="estado" data-estado-texto></span><p><strong>Prazo</strong><br>{hora(c["fecha_txt"])}</p>{accao(r, c)}</aside></div>''')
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
DEMO = '<p class="aviso"><strong>Demonstração:</strong> este formulário não envia dados. Use apenas informação de exemplo.</p>'
SEM_JS = '<noscript><p class="aviso aviso--erro">Active o JavaScript para preencher o formulário.</p></noscript>'


def lido(r):
    return (f'<div class="campo"><label class="marcar" for="dados"><input type="checkbox" id="dados" name="dados" required aria-describedby="dados-erro">'
            f'<span>Li a <a class="seta" href="{r}privacidade/" target="_blank" rel="noopener">informação sobre o tratamento de dados</a>.</span></label><span class="erro" id="dados-erro"></span></div>')


def confirmacao(r, mensagem, depois, rotulo_depois):
    return (f'<div class="form confirmacao" data-confirmacao tabindex="-1" hidden><h2>{mensagem}</h2><p>Referência: <span class="referencia" data-referencia></span></p>'
            f'<p>{depois}</p><p class="aviso">Demonstração: nada foi enviado nem registado. Não vai receber e-mail de confirmação.</p>'
            f'<a class="btn btn--linha" href="{r}{rotulo_depois[0]}">{rotulo_depois[1]}</a></div>')


# ================= Candidatura =================
for c in CHAMADAS:
    extra = ""
    if c["via"] == "Fast Track":
        extra = campo("evidencia", "Evidência de produto demonstrável", "textarea", ajuda="Descreva o que já funciona e onde pode ser visto.")
    pagina(f'oportunidades/{c["slug"]}/candidatar/', f'Candidatura — {c["nome"]}', c["meta_cand"], lambda r, c=c, extra=extra:
        f'<div {datas(c)}>'
        + topo(r, "Candidatura", c["nome"], f'Prazo: {hora(c["fecha_txt"])}.', migalhas=[("oportunidades/", "Oportunidades"), (f'oportunidades/{c["slug"]}/', c["nome"])], aqui="Candidatura",
               extra='<span class="estado" data-estado-texto></span>')
        + sec(zona_form(fases=("Equipa", "Solução", "Revisão"), lado=DEMO + SEM_JS, form=
          f'<form class="form" data-form="candidatura-{c["slug"]}" data-prefixo="CAND" method="post" novalidate>'
          + '<fieldset data-passo><legend>1 · Equipa</legend>'
          + campo("projecto", "Nome do projecto") + campo("contacto_nome", "Nome do contacto", extra='autocomplete="name"')
          + campo("contacto_email", "E-mail do contacto", "email", extra='autocomplete="email"')
          + campo("provincia", "Província ou localização", "select", opcoes=iguais(PROVINCIAS))
          + campo("instituicao", "Instituição de ensino", obrig=False)
          + f'<div class="acoes"><button type="button" class="btn btn--blue" data-avancar disabled>Seguir para a solução</button></div></fieldset>'
          + '<fieldset data-passo hidden><legend>2 · Solução</legend>'
          + campo("problema", "Que problema resolve?", "textarea") + campo("publico", "Quem vai usar?") + campo("solucao", "Como o resolve?", "textarea")
          + campo("fase", "Fase do produto", "select", opcoes=iguais(["Ideia", "Protótipo", "Produto demonstrável", "Com utilizadores"]))
          + (f'<div role="status"><p class="aviso" data-nota-fase="Ideia Protótipo" hidden>Esta chamada pede um produto demonstrável. Para uma ideia ou um protótipo, conheça a <a class="seta" href="{r}programas/incubacao/">incubação</a>.</p></div>' if c["via"] == "Fast Track" else "")
          + campo("sector", "Sector", "select", opcoes=iguais(["Agricultura", "Comércio", "Educação", "Energia", "Finanças", "Saúde", "Serviços públicos", "Transportes", "Outro"]))
          + extra + campo("demo", "Ligação de demonstração", "url", obrig=False)
          + f'<div class="acoes"><button type="button" class="btn btn--linha" data-voltar disabled>Voltar</button><button type="button" class="btn btn--blue" data-avancar disabled>Rever antes de enviar</button></div></fieldset>'
          + f'<fieldset data-passo hidden><legend>3 · Revisão</legend><p><strong>{c["nome"]}</strong><br>Prazo: {hora(c["fecha_txt"])}.</p><div class="resumo"></div>'
          + lido(r)
          + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
          + '<div class="acoes"><button type="button" class="btn btn--linha" data-voltar disabled>Voltar</button><button type="submit" class="btn btn--blue" disabled>Enviar candidatura</button></div></fieldset></form>'
          + f'<div class="form" data-fechou tabindex="-1" hidden><h2>As candidaturas não estão abertas.</h2>'
            f'<p>Período de candidaturas: {c["abre_txt"].replace(" WAT", "")} a {hora(c["fecha_txt"])}. Fora desse período, não é possível enviar.</p>'
            f'<div class="acoes"><button type="button" class="btn btn--linha" data-copiar hidden>Copiar o texto que escrevi</button><a class="btn btn--blue" href="{r}oportunidades/">Ver outras chamadas</a></div>'
            '<div class="campo" ><textarea hidden aria-label="Texto introduzido" readonly></textarea></div></div>'
          + confirmacao(r, "Recebemos a sua candidatura.", "A equipa irá analisar as candidaturas desta chamada.", ("oportunidades/", "Ver outras chamadas"))))
        + '</div>', activo="oportunidades/", scripts=["formularios.js?v=6"])

# ================= Empresas e parceiros =================
DISTINGUE = "Quer testar uma solução num piloto? Escolha «Propor um desafio». É uma PME à procura de quem lhe faça uma? Escolha «Solução digital para PME»."


def portas(r):
    """As quatro formas de colaborar: título parado à esquerda e, à direita, a linha vertical que o scroll pinta (como em onde())."""
    itens = [("Propor um desafio", "Diga o que trava a sua organização e que resultado espera de um piloto. A TIS avalia o pedido e procura quem o possa resolver.", f"{r}parcerias/propor/?tipo=desafio", "Preencher a proposta", "fotos/parc-desafio.jpg?v=3", "50% 50%"),
             ("Parceria institucional", "Contribua com talento, mentoria, conhecimento ou espaço, num formato acordado consigo.", f"{r}parcerias/propor/?tipo=institucional", "Propor uma parceria", "fotos/parc-institucional.jpg?v=2", "85% 50%"),
             ("Incubação nas suas instalações", "Acolha equipas no seu espaço, com o acompanhamento da Incubadora TIS.", "#onpremises", "Saber como funciona", "fotos/parc-espaco.jpg?v=2", "50% 50%"),
             ("Solução digital para PME", "Tem uma PME? Descreva a solução digital que procura. A equipa entra em contacto consigo para procurar quem a possa desenvolver.", f"{r}parcerias/propor/?tipo=pme", "Pedir contacto", "fotos/parc-pme.jpg?v=2", "85% 50%")]
    lis = "".join(f'<li class="ln__item"><span class="ln__n" aria-hidden="true">0{n}</span>'
                  f'<a href="{u}"><span class="ln__foto"><img src="{r}assets/{f}" alt="" style="object-position:{foco}" loading="lazy"></span>'
                  f'<h3>{t}</h3><p>{p}</p><span class="btn btn--blue ln__btn">{l}</span></a></li>'
                  for n, (t, p, u, l, f, foco) in enumerate(itens, 1))
    return (f'\n    <section id="formas" class="on on--linha"><div class="on__in"><div class="on__cab"><div class="com-tag"><p class="eyebrow">Comece por aqui</p><h2>Formas de <br>colaborar.</h2></div><p>{DISTINGUE}</p>'
            f'<p class="on__extra">O patrocínio tem um pedido próprio. {seta(f"{r}parcerias/propor/?tipo=patrocinio", "Propor um patrocínio")}</p></div>'
            f'<ol class="ln" role="list">{lis}</ol></div></section>')


pagina("parcerias/", "Empresas e parceiros", "Para empresas, PME e instituições: proponha um desafio, uma parceria ou incubação nas suas instalações, ou descreva uma necessidade de PME.", lambda r:
    topo(r, "Empresas e parceiros", "Traga um problema ou apoie quem o resolve.", "Escolha a forma de colaborar que corresponde ao seu caso. Enviar um pedido não garante um piloto.", foto="parcerias")
    + portas(r)
    + painel(r, "Como acolher equipas no&nbsp;seu&nbsp;espaço.", "Para universidades, incubadoras e organizações que têm espaço e querem acolher equipas.",
          [("Quem acolhe as equipas", "A instituição parceira, com o local e os recursos que disponibiliza."),
                   ("Quem acompanha o programa", "A equipa da Incubadora TIS, com uma pessoa de contacto indicada pelo parceiro."),
                   ("Como começar", "Peça uma conversa e indique o local e os recursos de que dispõe.")],
          "Tem espaço e quer acolher equipas?", "", (f"{r}parcerias/propor/?tipo=onpremises", "Pedir uma conversa"), "Incubação nas suas instalações", classe="pr--alinha").replace('<section ', '<section id="onpremises" ', 1),
    activo="parcerias/")

TIPOS = [("desafio", "Propor um desafio"), ("institucional", "Parceria institucional"), ("onpremises", "Incubação nas suas instalações"),
         ("patrocinio", "Patrocínio"), ("pme", "Solução digital para PME")]

def quando(t, html):
    return f'<div data-tipo="{t}" hidden>{html}</div>'

pagina("parcerias/propor/", "Propor colaboração", "Para empresas, PME e instituições: um só formulário para propor um desafio, uma parceria ou um patrocínio, ou descrever uma necessidade de PME.", lambda r:
    topo(r, "Propor colaboração", "Conte-nos o que tem em mente.", "Escolha ou confirme o tipo de pedido: o formulário mostra só os campos necessários.", migalhas=[("parcerias/", "Empresas e parceiros")])
    + sec(zona_form(fases=("Pedido", "Revisão"), lado=DEMO + SEM_JS, form=
      '<form class="form" data-form="proposta" data-prefixo="PROP" method="post" novalidate><fieldset data-passo><legend>1 · Pedido</legend>'
      + campo("tipo", "Tipo de pedido", "select", opcoes=TIPOS, ajuda=DISTINGUE)
      + campo("organizacao", "Organização", extra='autocomplete="organization"') + campo("nome", "Nome do contacto", extra='autocomplete="name"')
      + campo("email", "E-mail", "email", extra='autocomplete="email"') + campo("telefone", "Telefone", "tel", obrig=False, extra='autocomplete="tel"')
      + quando("desafio", campo("problema", "Que problema quer resolver?", "textarea") + campo("resultado", "Que resultado espera do piloto?", "textarea"))
      + quando("onpremises", campo("local", "Local das instalações") + campo("recursos", "Recursos disponíveis", "textarea"))
      + quando("patrocinio", campo("contribuicao", "Tipo de contribuição"))
      + quando("pme", campo("procura", "Solução procurada", "textarea"))
      + campo("descricao", "Contexto do pedido", "textarea", ajuda="O que mais devemos saber? Não inclua dados pessoais sensíveis nem informação confidencial.")
      + f'<div class="acoes"><button type="button" class="btn btn--blue" data-avancar disabled>Rever antes de enviar</button></div></fieldset>'
      + '<fieldset data-passo hidden><legend>2 · Revisão</legend><div class="resumo"></div>'
      + lido(r) + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
      + '<div class="acoes"><button type="button" class="btn btn--linha" data-voltar disabled>Voltar</button><button type="submit" class="btn btn--blue" disabled>Enviar proposta</button></div></fieldset></form>'
      + confirmacao(r, "Recebemos a sua proposta.", "A equipa irá avaliar o seu pedido. Recebê-lo não significa que esteja aceite.", ("parcerias/", "Voltar a Empresas e parceiros")))),
    activo="parcerias/", scripts=["formularios.js?v=6"])

# ================= Impacto =================
pagina("impacto/", "Projectos e impacto", "Saiba como a Incubadora TIS vai avaliar os pilotos e que resultados vai medir, e veja um exemplo fictício de projecto.", lambda r:
    topo(r, "Projectos e impacto", "Resultados com data e&nbsp;fonte", "Ainda não há casos autorizados para publicar. Até lá, explicamos como um piloto é medido e registado.", foto="impacto")
    + abre_foto("Resultados a acompanhar", "O que vamos medir, <br>e&nbsp;como.",
          [("Problemas validados", "Quantos problemas foram confirmados por quem os vive, em cada período."),
                   ("Soluções testadas", "Que pilotos se realizaram e o que se testou em cada um."),
                   ("Capacidade desenvolvida", "Quantas pessoas participaram na mentoria e no trabalho de engenharia."),
                   ("Ligações activadas", "Quantas apresentações entre equipas e organizações deram origem a trabalho conjunto.")],
          "Cada indicador publicado terá período de referência, descrição da medida e fonte.", ("#avaliacao", "Ver como avaliamos um piloto"),
          f"{r}assets/fotos/pi-problema.jpg", "Duas pessoas diante de uma máquina industrial, uma delas com um tablet na mão", tom="claro")
    + sec(cab("Como avaliamos um piloto.", etiqueta="Em três passos")
          + numeradas([("Acordar", "Antes de começar: o problema, o que se espera, o prazo e como medir."),
                       ("Testar", "O cliente usa a solução no seu trabalho do dia-a-dia."),
                       ("Registar", "O que aconteceu, com data e fonte. Publica-se apenas com autorização.")])
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}parcerias/propor/?tipo=desafio">Propor um desafio</a>'
          f'<a class="btn btn--linha" href="{r}impacto/projecto-exemplo/">Ver um exemplo fictício de projecto</a></div>').replace('<section ', '<section id="avaliacao" ', 1),
    activo="impacto/")

pagina("impacto/projecto-exemplo/", "Projecto de exemplo", "Exemplo fictício de uma ficha de projecto da Incubadora TIS: problema, papel de cada parte, fase e resultado.", lambda r:
    topo(r, "Ficha de projecto · Exemplo fictício", "Controlo de stock para pequenas lojas.", "Sector: comércio.", migalhas=[("impacto/", "Projectos e impacto")], aqui="Projecto de exemplo")
    + sec(duas('<p class="eyebrow">Problema</p><h2>Lojas que registam o stock em papel ficam sem produtos sem dar conta.</h2>'
               '<p class="aviso">Este projecto, a startup e o cliente não existem. Serve apenas para mostrar o modelo da ficha.</p>'
               f'<div class="acoes"><a class="btn btn--blue" href="{r}contactos/">Falar com a equipa</a></div>',
          lista([("Startup", "Constrói e adapta a aplicação de registo de stock."),
                   ("Cliente", "Disponibiliza uma loja para o teste e confirma os dados."),
                   ("TIS", "Mentoria, apoio de engenharia e acompanhamento da medição."),
                   ("Fase", "Piloto em curso."),
                   ("O que está a ser testado", "Se o registo no telemóvel reduz as rupturas de stock."),
                   ("Resultado", "Ainda sem resultado publicado. Quando existir, terá data e fonte.")])), "claro"),
    activo="impacto/")

# ================= Contactos, privacidade, 404 =================
pagina("contactos/", "Contactos", "Para startups, empresas, imprensa e comunidade: escreva à equipa da Incubadora TIS e tire dúvidas sobre programas, eventos ou dados pessoais.", lambda r:
    topo(r, "Contactos", "Vamos conversar.", "Dúvidas, imprensa ou comunidade: escreva-nos. Para candidaturas e propostas de colaboração, há formulários próprios.", foto="contactos",
         extra=f'<div class="acoes"><a class="btn btn--outline" href="{r}oportunidades/">Ver as chamadas</a><a class="btn btn--outline" href="{r}parcerias/propor/">Propor colaboração</a></div>')
    + sec(zona_form('<p class="aviso">O e-mail, o telefone e a morada serão publicados aqui quando estiverem confirmados.</p>' + DEMO + SEM_JS,
      '<form class="form" data-form="contacto" data-prefixo="CONT" method="post" novalidate><fieldset>'
      + campo("nome", "Nome", extra='autocomplete="name"') + campo("email", "E-mail", "email", extra='autocomplete="email"')
      + campo("assunto", "Assunto", "select", opcoes=[("Informação sobre programas",) * 2, ("studio", "Informação sobre o Studio")] + iguais(["Imprensa", "Comunidade e eventos", "Dados pessoais", "Outro"]))
      + campo("mensagem", "Mensagem", "textarea", ajuda="Não envie dados sensíveis (documentos de identificação, dados de saúde, palavras-passe ou dados bancários).")
      + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
      + '<div class="acoes"><button type="submit" class="btn btn--blue" disabled>Enviar mensagem</button></div></fieldset></form>'
      + confirmacao(r, "Recebemos a sua mensagem.", "A equipa irá ler a sua mensagem.", ("./", "Voltar ao início")))),
    scripts=["formularios.js?v=6"])

pagina("privacidade/", "Privacidade", "Saiba que dados pedem os formulários da Incubadora TIS, para que servem e o que acontece ao que escreve neste site de demonstração.", lambda r:
    topo(r, "Privacidade", "O que acontece aos seus dados.")
    + sec(duas('<h2>Neste site de demonstração</h2><p class="aviso">A política de privacidade está em preparação. Esta página não a substitui.</p>',
          '<p class="i-corrido">Os formulários não enviam dados. O que escreve fica só neste separador do navegador, para não se perder se recarregar a página. É apagado quando conclui o envio de demonstração ou fecha o separador.</p>'
          '<p class="i-corrido">O site carrega tipos de letra e bibliotecas de serviços externos: Google Fonts e, nas páginas Início e A Incubadora, jsDelivr. Esses serviços recebem o endereço IP de quem visita.</p>'), "claro")
    + sec(duas('<h2>O que a política vai indicar</h2>',
          lista([("Responsável pelo tratamento", "Ainda por indicar."), ("Finalidade", "Analisar candidaturas e propostas, e responder a mensagens."),
                   ("Dados recolhidos", "Os campos de cada formulário."), ("Quem tem acesso", "Equipa autorizada da Incubadora."),
                   ("Prazo de conservação", "Ainda por indicar."), ("Direitos e contacto", "Ainda por indicar.")]))))


def nao_encontrada(r):
    return (topo(r, "Erro 404", "Não encontrámos esta página.", "A página não existe. O endereço pode ter mudado ou ter um erro.", aqui="Página não encontrada",
                 extra=f'<div class="acoes"><a class="btn btn--blue" href="{r}./">Voltar ao início</a><a class="btn btn--outline" href="{r}oportunidades/">Ver as chamadas</a></div>'))

# A 404 é servida em qualquer profundidade, por isso usa caminhos a partir da raiz do GitHub Pages.
pagina("404.html", "Página não encontrada", "Página não encontrada.", nao_encontrada, base="/TIS-TESTE-6/")
etiquetas.gravar_css(RAIZ / "paginas.css")
print("Páginas geradas.")
