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


COM_BANDA = ("incubadora/", "programas/", "oportunidades/", "parcerias/", "impacto/")


def cabecalho(r, activo):
    itens = [f'<a href="{r}./">Home</a>']
    for url, nome in MENU:
        cur = ' aria-current="page"' if url == activo else ""
        rotulo = "Incubadora" if url == "incubadora/" else nome
        itens.append(f'<a href="{r}{url}"{cur}>{rotulo}</a>')
    return f'''  <header class="site-header">
    <div class="site-header__bar">
      <a class="brand" href="{r}./" aria-label="Incubadora TIS — início">
        {LOGO}
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <nav class="nav" id="menu" aria-label="Principal">
        {"".join(itens)}
        <a class="btn btn--blue" href="{r}parcerias/propor/?tipo=desafio">Propor um desafio {SETA}</a>
      </nav>
    </div>
  </header>'''


def rodape(r, faixa=""):
    return f'''  <footer class="site-footer">{faixa}
    <div class="site-footer__inner">
      <div class="site-footer__top">
        <div class="site-footer__lead">
          <p class="eyebrow eyebrow--light">Contactos</p>
          <h2>Vamos conversar?</h2>
          <p>Diga-nos o motivo. Para candidaturas e parcerias há formulários próprios. Não envie dados sensíveis.</p>
          <a class="btn btn--blue" href="{r}contactos/">Falar com a equipa {SETA}</a>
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


def banda(r, caminho):
    """Faixa de fecho das páginas de conteúdo: um convite próprio de cada secção."""
    desafio = ("parcerias/propor/?tipo=desafio", "Propor um desafio")
    titulo, (url, texto), (url2, texto2) = {
        "incubadora/": ("A próxima árvore pode ser a sua.", ("programas/", "Escolher o meu programa"), desafio),
        "programas/": ("Escolheu a via? Veja quando pode entrar.", ("oportunidades/", "Ver as chamadas"), desafio),
        "oportunidades/": ("Ainda a preparar a candidatura?", ("programas/", "Rever qual é a minha via"), ("contactos/", "Tirar uma dúvida")),
        "parcerias/": ("Um bom piloto começa com um problema bem contado.", ("impacto/", "Ver como avaliamos um piloto"), desafio),
        "impacto/": ("O primeiro caso a publicar pode ser o seu.", ("programas/", "Entrar num programa"), desafio),
    }[caminho.split("/")[0] + "/"]
    return f'''
    <section class="banda"><div class="banda__in">
      <p class="eyebrow">O próximo passo</p>
      <h2>{titulo}</h2>
      <div class="acoes"><a class="btn btn--branco" href="{r}{url}">{texto}</a><a class="btn btn--outline" href="{r}{url2}">{texto2} {SETA}</a></div>
    </div></section>'''


def pagina(caminho, titulo, descricao, corpo, activo="", scripts=(), base=None, classe=""):
    """caminho: 'programas/' -> programas/index.html; base: prefixo fixo (só na 404)."""
    r = "../" * caminho.count("/") if base is None else base
    extra = "".join(f'\n  <script src="{r}{s}" defer></script>' for s in ("site.js?v=9", *scripts))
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
  <link rel="stylesheet" href="{r}style.css?v=227">
  <link rel="stylesheet" href="{r}paginas.css?v=43">
</head>
<body>
  <a class="skip" href="#conteudo">Saltar para o conteúdo</a>
{cabecalho(r, activo)}
  <main id="conteudo" class="pg-main{" " + classe if classe else ""}">
{corpo(r)}
  </main>
{rodape(r, banda(r, caminho) if caminho.startswith(COM_BANDA) and "candidatar/" not in caminho and "propor/" not in caminho else "")}{extra}
</body>
</html>
'''
    destino = RAIZ / (caminho if caminho.endswith(".html") else caminho + "index.html")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(html, encoding="utf-8")


def topo(r, etiqueta, titulo, lead="", migalhas=(), extra="", foto=""):
    nav = ""
    if migalhas:
        lis = "".join(f'<li><a href="{r}{u}">{n}</a></li>' for u, n in migalhas)
        nav = f'<nav class="migalhas" aria-label="Caminho"><ol>{lis}</ol></nav>'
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


def seta(url, texto):
    return f'<a class="seta" href="{url}">{texto} →</a>'


def lista(itens):
    return '<ul class="lista">' + "".join(f"<li><strong>{a}</strong><span>{b}</span></li>" for a, b in itens) + "</ul>"


def ul(xs, tag="ul"):
    return f"<{tag}>" + "".join(f"<li>{x}</li>" for x in xs) + f"</{tag}>"


def faq(itens):
    return '<div class="faq">' + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in itens) + "</div>"


def datas(c):
    return f'data-chamada="{c["slug"]}" data-abre="{c["abre"]}" data-fecha="{c["fecha"]}"'


def cartao_chamada(r, c):
    return f'''<article class="cartao chamada" {datas(c)}>
      <div class="chamada__topo"><span class="estado" data-estado-texto></span><span class="nota">Conteúdo fictício</span></div>
      <h3>{c["nome"]}</h3>
      <dl class="chamada__meta"><div><dt>Destinatários</dt><dd>{c["publico"]}</dd></div>
      <div><dt>Prazo</dt><dd>{c["fecha_txt"]}</dd></div><div><dt>Via</dt><dd>{c["via"]}</dd></div></dl>
      {seta(f'{r}oportunidades/{c["slug"]}/', "Ver critérios e prazo")}
    </article>'''


def lista_chamadas(r, via=None):
    cs = [c for c in CHAMADAS if via is None or c["via"] == via]
    return '<div class="grelha" data-ordenar>' + "".join(cartao_chamada(r, c) for c in cs) + "</div>"


# ---------- As cinco fases do percurso (os "Saber mais" da página inicial chegam aqui) ----------
# id, nome, frase, entra, sai, o que acontece, próximos passos (endereço, texto)
FASES = [
    ("descoberta", "Descoberta", "A semente é um bom problema.", "Ideia em bruto", "Problema definido",
     "Define-se que problema se vai resolver e quem o sente. A ideia ganha contornos e fica claro o que vale a pena testar primeiro.",
     [("programas/incubacao/", "Ver a incubação"), ("oportunidades/", "Ver oportunidades")]),
    ("incubacao", "Incubação", "Criar raízes, com a TIS ao lado.", "Problema definido", "Protótipo",
     "Mentoria e engenharia ajudam a validar o problema e o produto até existir um protótipo. A entrada prevista é gratuita e sem cedência de capital (redacção por confirmar).",
     [("programas/incubacao/", "Ver a incubação"), ("oportunidades/", "Ver oportunidades")]),
    ("validacao", "Validação com cliente", "O primeiro rebento: um cliente.", "Protótipo", "Solução validada",
     "A solução enfrenta um problema concreto numa prova de conceito (PoC): um teste acordado com um cliente, com objectivo e medida de resultado.",
     [("programas/fast-track/", "Ver o Fast Track"), ("parcerias/propor/?tipo=desafio", "Propor um desafio")]),
    ("aceleracao", "Aceleração", "Ganhar tronco para aguentar o uso.", "Solução validada", "Produto pronto a operar",
     "Com o que a prova ensinou, afina-se o produto e prepara-se a entrada em operação. Quem chega com um produto demonstrável e um desafio de cliente pode entrar pelo Fast Track.",
     [("programas/fast-track/", "Ver o Fast Track"), ("programas/#comparar", "Comparar os programas")]),
    ("escala", "Escala", "De uma árvore, uma floresta.", "Produto pronto a operar", "Negócio a crescer",
     "Depois de um primeiro cliente, leva-se a solução a mais organizações. Cada avanço conta-se em resultados medidos, com data e fonte.",
     [("impacto/", "Como medimos o impacto"), ("parcerias/", "Trabalhar com a TIS")]),
]


# ================= Guias das cinco fases (secções da Incubadora, destino dos botões da página inicial) =================
# Orientações de trabalho, sem prazos nem números: a redacção final aguarda validação pela área.
GUIAS = {
    "descoberta": dict(
        titulo="Comece pela semente: o problema certo",
        lead="Antes de construir, confirme que o problema existe, que alguém o sente e que vale a pena resolvê-lo. É aqui que se poupam meses.",
        passos=[('Contar o que corre mal', 'Em duas frases e sem falar da solução: o que falha hoje e a quem.'), ('Ouvir quem o vive', 'Conversas curtas com quem sente o problema na pele. Pergunte, não venda.'), ('Espreitar os remendos', 'Se já contornam o problema, veja como e quanto isso lhes custa.'), ('Apostar numa pergunta', 'Aquela que, se a resposta for não, faz cair a ideia. Comece por aí.')],
        papeis=[("A sua equipa", "Ouve, regista o que ouviu e separa factos de opiniões."),
                ("A TIS", "Ajuda a formular perguntas e a escolher a hipótese mais arriscada, dentro de um programa."),
                ("Quem tem o problema", "Conta como trabalha hoje. Não precisa de comprar nada.")],
        preparar=['Uma frase que diga quem sofre e com o quê.', 'O que ouviu nas conversas, mesmo que sejam poucas.', 'As soluções de hoje e onde deixam a desejar.'],
        pronto=['Explica o problema sem mencionar o seu produto.', 'Sabe quem o sente e de quanto em quanto tempo.', 'Tem uma hipótese clara para pôr à prova.'],
        duvidas=[("Preciso de ter código?", "Não. Nesta fase o trabalho é perceber o problema."),
                 ("E se a ideia mudar?", "É normal e é um bom sinal: significa que aprendeu algo antes de investir.")],
        cta=("programas/incubacao/", "Quero entrar na incubação")),
    "incubacao": dict(
        titulo="Dê raízes à ideia: um protótipo que se possa testar",
        lead="Com o problema definido, construa a versão mais simples que já ensine alguma coisa a quem a experimentar.",
        passos=[('Cortar até ao essencial', 'Uma única tarefa, bem feita, vale mais do que dez a meio.'), ('Seguir os passos do utilizador', 'Do primeiro clique até ao momento em que consegue o que queria.'), ('Construir acompanhado', 'A mentoria e a engenharia TIS ajudam a decidir o que fazer e o que deixar.'), ('Pôr nas mãos de alguém', 'Mostre, observe em silêncio e corrija o que atrapalha.')],
        papeis=[("A sua equipa", "Constrói, fala com utilizadores e participa no acompanhamento."),
                ("A TIS", "Dá mentoria e engenharia e ajuda a manter o protótipo pequeno."),
                ("Os utilizadores", "Experimentam e dizem onde ficam presos.")],
        preparar=['O problema e o público já bem definidos.', 'Uma pessoa da equipa que responda pelo produto.', 'Vontade de ouvir e de mudar de ideias.'],
        pronto=['Tem algo que se pode mostrar e usar.', 'Quem experimenta consegue fazer a tarefa principal.', 'Sabe o que falta antes de o levar a um cliente.'],
        duvidas=[("É pago?", "A entrada prevista na incubação é gratuita e sem cedência de capital (redacção por confirmar)."),
                 ("Quando me posso candidatar?", "Apenas dentro de uma chamada publicada em Oportunidades.")],
        cta=("oportunidades/", "Ver quando me posso candidatar")),
    "validacao": dict(
        titulo="O teste que conta: um cliente real",
        lead="Uma prova de conceito (PoC) é um teste acordado com um cliente, com um objectivo e uma medida de resultado combinados antes de começar.",
        passos=[('Escolher o desafio certo', 'Um problema de uma organização que o seu produto consegue atacar.'), ('Combinar as regras', 'O que se testa, com quem, por quanto tempo e como se sabe se correu bem.'), ('Ir para o terreno', 'O cliente usa a solução no seu dia-a-dia e a equipa acompanha de perto.'), ('Olhar para os factos', 'O que aconteceu, lado a lado com o que se tinha prometido.')],
        papeis=[("A sua equipa", "Adapta o que for necessário, acompanha o uso e regista resultados."),
                ("A TIS", "Aproxima as partes e apoia com mentoria e engenharia durante o piloto."),
                ("O cliente", "Indica o problema, dá acesso a quem o vive e avalia o resultado.")],
        preparar=['Um protótipo que funcione sem a equipa a segurar-lhe a mão.', 'O resultado que o cliente deve sentir.', 'Cuidado com os dados que o cliente lhe confia.'],
        pronto=['O objectivo combinado foi avaliado, com data e fonte.', 'O cliente consegue dizer se resolve ou não.', 'A equipa sabe o que corrigir a seguir.'],
        duvidas=[("Propor um desafio garante uma PoC?", "Não. A equipa da Incubadora avalia primeiro o enquadramento."),
                 ("E se o teste falhar?", "O resultado continua a ser útil: mostra o que mudar antes de crescer.")],
        cta=("parcerias/propor/?tipo=desafio", "Sou cliente: propor um desafio")),
    "aceleracao": dict(
        titulo="Ganhe tronco: um produto que aguenta o dia-a-dia",
        lead="O que a prova ensinou passa a plano: corrigir, tornar fiável e preparar o apoio a quem vai usar a solução todos os dias.",
        passos=[('Arrumar as prioridades', 'Corrigir primeiro o que mais pesa no cliente.'), ('Ganhar solidez', 'Estável, seguro com os dados e capaz de recuperar de uma falha.'), ('Ensinar quem vai usar', 'Instruções simples, formação e alguém a quem ligar.'), ('Pôr tudo no papel', 'Quem faz o quê, quanto custa manter e como se dá apoio.')],
        papeis=[("A sua equipa", "Afina o produto e assume o apoio ao cliente."),
                ("A TIS", "Acompanha as decisões técnicas e de entrada em operação."),
                ("O cliente", "Confirma as condições de uso e quem o representa.")],
        preparar=['Os resultados da prova de conceito.', 'Para o Fast Track: um produto demonstrável e um desafio de cliente.', 'Uma lista honesta do que pode correr mal.'],
        pronto=['O produto aguenta o uso de todos os dias.', 'Quando algo falha, há quem responda.', 'As condições estão escritas e aceites.'],
        duvidas=[("Posso entrar directamente aqui?", "Sim, pelo Fast Track, se já tiver um produto demonstrável e um desafio de cliente."),
                 ("O Fast Track é o mesmo que a aceleração?", "O Fast Track é a via de entrada; a aceleração é a fase do percurso.")],
        cta=("programas/fast-track/", "Entrar pelo Fast Track")),
    "escala": dict(
        titulo="De uma árvore à floresta: chegar a mais clientes",
        lead="Depois do primeiro cliente, o desafio é repetir o resultado sem voltar à semente de cada vez.",
        passos=[('Separar o que se repete', 'O que serve a muitos fica; o que era só de um cliente sai do caminho.'), ('Facilitar a entrada', 'Um novo cliente deve começar sem precisar dos fundadores.'), ('Medir sem enganos', 'Poucos indicadores, cada um com período e fonte.'), ('Crescer acompanhado', 'Parceiros que abrem portas a clientes e acolhem equipas.')],
        papeis=[("A sua equipa", "Organiza o produto e o apoio para servir vários clientes."),
                ("A TIS", "Ajuda a ler os resultados e a identificar ligações no ecossistema."),
                ("Clientes e parceiros", "Usam, avaliam e, quando autorizam, permitem publicar o caso.")],
        preparar=['Resultados do primeiro cliente, com autorização para os partilhar.', 'Quanto custa servir mais um.', 'Os números que vai seguir de perto.'],
        pronto=['Um novo cliente arranca sem um projecto feito de raiz.', 'Mede da mesma forma em cada cliente.', 'Sabe que apoio precisa para o passo seguinte.'],
        duvidas=[("A TIS garante novos clientes?", "Não há garantia. O apoio e as ligações dependem de cada caso."),
                 ("Onde vejo resultados de projectos?", "Em Projectos e impacto, apenas com casos autorizados.")],
        cta=("impacto/", "Ver o que vamos medir")),
}


def percurso_fases(r):
    """Percurso na própria página: menu das fases e uma secção por fase (#descoberta … #escala)."""
    nav = '<nav class="fg-nav" aria-label="Fases do percurso"><ol>' + "".join(
        f'<li><a href="#{x[0]}"><small>0{k}</small>{x[1]}</a></li>' for k, x in enumerate(FASES, 1)) + "</ol></nav>"
    saida = ('\n    <section id="percurso" class="pg-sec fg-abre"><div class="pg-sec__in"><h2>Da semente à floresta, passo a passo.</h2>'
             '<p class="pg-sec__intro">Cinco fases, cada uma com o que fazer, quem ajuda e quando avançar. Entre onde a sua solução já está.</p></div></section>'
             '\n    <div class="fg">' + nav)
    for n, fase in enumerate(FASES, 1):
        i, nome, frase, entra, sai = fase[:5]
        g = GUIAS[i]
        passos = '<ol class="fg-passos">' + "".join(f"<li><h4>{t}</h4><p>{d}</p></li>" for t, d in g["passos"]) + "</ol>"
        papeis = "".join(f"<dt>{t}</dt><dd>{d}</dd>" for t, d in g["papeis"])
        u, t = g["cta"]
        seguinte = (f'<a class="btn btn--linha" href="#{FASES[n][0]}">A seguir: {FASES[n][1]}</a>' if n < len(FASES)
                    else '<a class="btn btn--linha" href="#percurso">Voltar à semente</a>')
        saida += sec(f'<header class="fg-cab"><p class="eyebrow">Fase {n:02d} de 05 · {nome}</p><h2>{g["titulo"]}</h2><p class="pg-sec__intro">{g["lead"]}</p>'
                     f'<p class="fg-fluxo"><span>Entra: <b>{entra}</b></span><span>Sai: <b>{sai}</b></span></p></header>'
                     f'<details class="fg-mais"><summary>Ver passos, preparação e dúvidas</summary><h3 class="fg-sub">O que acontece</h3>{passos}'
                     f'<div class="fg-tres"><div><h3 class="fg-sub">O que preparar</h3>{ul(g["preparar"])}</div>'
                     f'<div><h3 class="fg-sub">Quem faz o quê</h3><dl>{papeis}</dl></div>'
                     f'<div><h3 class="fg-sub">Pode avançar quando</h3>{ul(g["pronto"])}</div></div>'
                     + faq(g["duvidas"]) + '</details>'
                     + f'<div class="acoes"><a class="btn btn--blue" href="{r}{u}">{t} {SETA}</a>{seguinte}</div>',
                     "claro" if n % 2 else "").replace('<section ', f'<section id="{i}" ', 1)
    return saida + '\n    <p class="pg-sec__in aviso fg-aviso">Orientações de trabalho. Critérios, condições e prazos são os publicados em cada chamada.</p></div>'


# ================= A Incubadora =================
def incubadora(r):
    situacoes = [("Tenho uma ideia", "Ainda sem código? Óptimo. Comece por saber quem sofre com o problema.", "#descoberta", "Plantar a ideia"),
                 ("Tenho um protótipo", "Falta a prova que conta: um cliente a usá-lo, com um resultado combinado.", "#validacao", "Preparar o teste real"),
                 ("Tenho um produto e um desafio de cliente", "Não precisa de recomeçar: há um atalho para si.", f"{r}programas/fast-track/", "Entrar pelo Fast Track"),
                 ("Sou uma organização com um problema", "Não precisa de startup. Traga o problema e procuramos quem o resolva.", f"{r}parcerias/propor/?tipo=desafio", "Contar o meu desafio")]
    cartas = "".join(f'<a class="ip-situ" href="{u}"><h3>{t}</h3><p>{p}</p><span>{l} {SETA}</span></a>' for t, p, u, l in situacoes)
    fases_html = percurso_fases(r)
    def trio(itens, cls):
        return f'<div class="{cls}">' + "".join(f"<article><h3>{t}</h3><p>{p}</p></article>" for t, p in itens) + "</div>"
    traz = [("Mentoria", "Alguém que faz as perguntas difíceis antes de o mercado as fazer."), ("Engenharia", "Mãos técnicas ao seu lado para construir e preparar o produto."), ("Acesso a clientes", "Organizações dispostas a pôr a sua solução à prova.")]
    valores = [("Rigor", "Uma intenção não é um resultado. Só lhe chamamos resultado depois de medido."), ("Proximidade", "Construímos e testamos junto de quem vive o problema."), ("Independência", "Linguagem apartidária e critérios publicados, iguais para todos.")]
    perguntas = faq([("Preciso de ter uma empresa constituída?", "As condições são publicadas em cada chamada. Consulte os critérios na ficha antes de se candidatar."),
                     ("A entrada é paga?", "A incubação prevê entrada gratuita e sem cedência de capital. A redacção final aguarda confirmação da área."),
                     ("Posso candidatar-me fora de uma chamada?", "Não. As candidaturas são recebidas apenas dentro do período publicado."),
                     ("Uma empresa pode propor um problema sem ter startup?", "Sim. Use “Propor um desafio”. A recepção do pedido não constitui aceitação de uma PoC.")])
    # ordem da página: o que é, o que oferece, para quem é, como funciona, em que acredita, dúvidas
    botoes = (f'<div class="acoes"><a class="btn btn--blue" href="{r}programas/">Escolher o meu programa {SETA}</a>'
              f'<a class="btn btn--outline" href="{r}parcerias/propor/?tipo=desafio">Propor um desafio</a></div>')
    return (topo(r, "A Incubadora", "Quem cria a solução, ao lado de quem tem o problema.",
                 "A Incubadora TIS apoia startups e equipas angolanas com mentoria, engenharia e ligação a organizações com desafios reais.", extra=botoes, foto="incubadora")
            + f'\n    <section id="oferta" class="pg-sec pg-sec--claro"><div class="pg-sec__in ip-duas"><div><h2>O que a TIS põe na mesa.</h2></div>{trio(traz, "ip-lista")}</div></section>'
            + '\n    <section id="onde" class="pg-sec"><div class="pg-sec__in"><h2>Onde está a sua solução hoje?</h2><p class="pg-sec__intro">Escolha a frase que podia ser sua. Levamo-lo directamente ao passo certo.</p>'
              f'<div class="ip-situs">{cartas}</div></div></section>'
            + fases_html
            + '\n    <section class="pg-sec"><div class="pg-sec__in ip-duas"><div><h2>Primeiro a prova, depois o crescimento.</h2><p class="pg-sec__intro">Queremos que as equipas angolanas saibam que a sua solução funciona, com um cliente real, antes de apostarem tudo.</p>'
              '<p class="aviso">Texto de trabalho. A missão, os valores e o nome da unidade aguardam validação institucional.</p></div>'
              f'<div>{trio(valores, "ip-lista")}<p class="ip-prior">As nossas prioridades, por esta ordem: <b>institucional</b>, <b>social</b> e <b>financeira</b>.</p></div></div></section>'
            + f'\n    <section class="pg-sec pg-sec--claro"><div class="pg-sec__in"><h2>Antes de avançar, pergunte.</h2>{perguntas}</div></section>')


pagina("incubadora/", "A Incubadora", "Missão, prioridades, actuação da TIS, percurso e perguntas frequentes.", incubadora, activo="incubadora/", classe="ip")

# ================= Programas =================
def programas_pagina(r):
    vias = [("incubacao", "Incubação", "Da ideia ao protótipo.", "Ideia ou protótipo inicial",
             ["Mentoria e engenharia TIS", "Entrada gratuita", "Sem cedência de capital"], "programas/incubacao/", "Começar pela incubação", "Dentro de uma chamada publicada"),
            ("fast-track", "Fast Track", "Do produto ao cliente.", "Produto demonstrável e desafio de cliente",
             ["Ligação directa ao cliente", "Prova de conceito", "Evidência de produto, segundo a ficha"], "programas/fast-track/", "Seguir pelo Fast Track", "Dentro de uma chamada publicada"),
            ("studio", "Studio", "Criado a quatro mãos.", "Por convite ou selecção",
             ["Equipa e engenharia partilhadas", "Condições a definir caso a caso"], "contactos/", "Perguntar pelo Studio", "Sem candidaturas abertas. Por convite ou selecção")]
    def conv(i): return ' class="pp-conv"' if i == "studio" else ""
    def apoio(l): return "<ul>" + "".join(f"<li>{x}</li>" for x in l) + "</ul>"
    cab = "".join(f'<th scope="col"{conv(i)}><span class="pp-n">{n}</span>{nome}<small>{frase}</small></th>' for n, (i, nome, frase, *_ ) in enumerate(vias, 1))
    def linha(rotulo, f):
        return f'<tr><th scope="row">{rotulo}</th>' + "".join(f'<td data-rotulo="{rotulo}" data-via="{v[1]}"{conv(v[0])}>{f(v)}</td>' for v in vias) + "</tr>"
    botao = lambda v: f'<a class="btn btn--{"linha" if v[0] == "studio" else "blue"}" href="{r}{v[5]}">{v[6]}{"" if v[0] == "studio" else " " + SETA}</a>'
    corpo = linha("Entra com", lambda v: v[3]) + linha("Apoio e condições", lambda v: apoio(v[4])) + linha("Candidatura", lambda v: v[7]) + linha("Próximo passo", botao)
    comp = ('<section id="comparar" class="pg-sec pg-sec--claro"><div class="pg-sec__in"><h2>Lado a lado, sem letras pequenas.</h2><p class="aviso">Redacção pública sujeita a validação pela área.</p>'
            f'<div class="pp-tabela"><table><thead><tr><td></td>{cab}</tr></thead><tbody>{corpo}</tbody></table></div></div></section>')
    studio = ('<section id="studio" class="pg-sec"><div class="pg-sec__in pp-studio"><div><h2>Studio: produtos novos, feitos a quatro mãos.</h2></div>'
              '<div><p class="pg-sec__intro">O Studio não tem candidaturas abertas ao público. A participação é por convite ou selecção, e o estado desta via segue o que for aprovado pela Incubadora.</p>'
              f'<div class="acoes"><a class="btn btn--blue" href="{r}contactos/">Perguntar pelo Studio {SETA}</a></div></div></div></section>')
    pontes = ('<section class="pg-sec pg-sec--claro"><div class="pg-sec__in"><h2>E depois de escolher?</h2><div class="pp-pontes">'
              f'<a href="{r}incubadora/#percurso"><b>Ver o que me espera</b><span>Da semente à floresta, fase a fase.</span></a>'
              f'<a href="{r}oportunidades/"><b>Ver quando me candidatar</b><span>As candidaturas só se recebem dentro de uma chamada publicada.</span></a>'
              f'<a href="{r}parcerias/propor/?tipo=desafio"><b>Sou cliente, não startup</b><span>Traga o problema da sua organização e procuramos quem o resolva.</span></a></div></div></section>')
    return (topo(r, "Programas", "Três vias. Uma é a sua.", "Compare a entrada, o apoio e as condições, e escolha pela fase em que a sua solução está.", foto="programas")
            + "\n    " + comp + "\n    " + studio + "\n    " + pontes)


pagina("programas/", "Programas", "Compare as vias de entrada: incubação, Fast Track e Studio.", programas_pagina, activo="programas/", classe="pp")


def programa(slug, nome, lead, para, apoio, condicoes, passos, via, fase=""):
    pagina(f"programas/{slug}/", nome, lead, lambda r:
        topo(r, "Programa", nome, lead, migalhas=[("programas/", "← Programas")])
        + sec('<p class="eyebrow">Para quem é</p><h2>' + para + '</h2>' + lista(apoio) + (fase and f'<p class="nota">{fase} <a class="seta" href="{r}incubadora/#percurso">Ver o percurso inteiro →</a></p>'))
        + sec('<p class="eyebrow">Condições</p><h2>O que convém saber antes.</h2>' + lista(condicoes)
              + '<p class="eyebrow">Como decorre</p>' + lista(passos), "claro")
        + sec('<p class="eyebrow">Oportunidades compatíveis</p><h2>Onde se pode candidatar.</h2>' + lista_chamadas(r, via)
              + f'<p class="aviso" data-sem-abertas hidden>Não há chamadas abertas nesta via. Acompanhe a próxima abertura em <a class="seta" href="{r}oportunidades/">Oportunidades</a>.</p>'),
        activo="programas/")

programa("incubacao", "Incubação", "Prove que o problema existe e que o seu produto o resolve, antes de investir a sério.",
         "Equipas com uma ideia ou um protótipo inicial.",
         [("Mentoria", "Conversas que afinam o problema, o público e o que vale a pena testar."),
          ("Engenharia TIS", "Quem já construiu ajuda-o a construir o seu protótipo.")],
         [("Custo", "Entrada gratuita, sem cedência de capital (redacção por confirmar)."),
          ("Equipa", "Disponibilidade para falar com utilizadores e participar no acompanhamento.")],
         [("Candidatura", "Em três passos, sem criar conta, durante uma chamada aberta."),
          ("Análise", "A equipa da Incubadora analisa as candidaturas."),
          ("Incubação", "Validação do problema e do produto.")], "Incubação",
         fase="No percurso, é a fase 02: entra um problema definido e sai um protótipo.")

programa("fast-track", "Fast Track", "Já tem produto? Leve-o directamente a um cliente com o problema certo.",
         "Equipas que já têm algo para mostrar e querem testá-lo com um cliente.",
         [("Ligação ao cliente", "Procuramos aproximá-lo de uma organização que precisa do que o seu produto faz."),
          ("Prova de conceito", "Um teste a sério, com objectivo e medida combinados com o cliente.")],
         [("Produto", "Demonstrável, com a evidência pedida na ficha."),
          ("Desafio", "Um problema de cliente a que o produto responda.")],
         [("Candidatura", "Em três passos, com evidência do produto."),
          ("Enquadramento", "A equipa avalia o ajuste entre produto e desafio."),
          ("Piloto", "Prova de conceito com o cliente.")], "Fast Track")

# ================= Oportunidades =================
pagina("oportunidades/", "Oportunidades", "Chamadas abertas, anunciadas e encerradas, com público, critérios e prazos.", lambda r:
    topo(r, "Oportunidades", "A sua porta de entrada.", "Encontre a chamada que encaixa na sua equipa, veja os critérios e o prazo e candidate-se sem criar conta.", foto="oportunidades")
    + sec('<p class="aviso">Chamadas fictícias, para demonstrar o protótipo. Os prazos estão em hora de Angola (WAT).</p>'
          f'<p class="aviso" data-sem-abertas hidden>Neste momento não há chamadas abertas. <a class="seta" href="{r}programas/">Preparar-me com os programas →</a></p>'
          '<div class="filtro"><h2 class="filtro__titulo">Filtrar por estado</h2><div class="filtro__opcoes" role="group" aria-label="Filtrar por estado">'
          + "".join(f'<button type="button" class="pilula" data-filtro="{v}" aria-pressed="{"true" if not v else "false"}">{t}</button>'
                    for v, t in [("", "Todas"), ("aberta", "Abertas"), ("anunciada", "Anunciadas"), ("encerrada", "Encerradas")])
          + '</div></div>' + lista_chamadas(r) + '<p class="nota" data-filtro-vazio hidden role="status">Não há chamadas neste estado.</p>'),
    activo="oportunidades/")


def accao(r, c):
    base = f'{r}oportunidades/'
    return (f'<div data-quando="aberta" hidden><a class="btn btn--blue" href="{base}{c["slug"]}/candidatar/">Candidatar a minha equipa {SETA}</a></div>'
            f'<div data-quando="anunciada" hidden><p class="nota">As candidaturas abrem a {c["abre_txt"]}.</p><a class="btn btn--linha" href="{base}">Ver outras chamadas</a></div>'
            f'<div data-quando="encerrada" hidden><p class="nota">Encerrada a {c["fecha_txt"]}.</p><a class="btn btn--linha" href="{base}">Ver outras chamadas</a></div>')


for c in CHAMADAS:
    via_slug = "fast-track" if c["via"] == "Fast Track" else "incubacao"
    pagina(f'oportunidades/{c["slug"]}/', c["nome"], c["objectivo"], lambda r, c=c, v=via_slug:
        f'<div {datas(c)}>'
        + topo(r, f'Chamada · {c["via"]}', c["nome"], migalhas=[("oportunidades/", "← Oportunidades")],
               extra=f'<span class="estado" data-estado-texto></span><dl class="factos"><div><dt>Abertura</dt><dd>{c["abre_txt"]}</dd></div><div><dt>Prazo</dt><dd>{c["fecha_txt"]}</dd></div></dl>')
        + sec(f'''<p class="aviso">Ficha fictícia, preparada para o protótipo.</p>
      <div class="ficha"><div class="ficha__corpo">
        <section><h2>Para quem é</h2><p>{c["publico"]}. {seta(f"{r}programas/{v}/", "O que é esta via")}</p></section>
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
          + f'<div class="acoes"><button type="button" class="btn btn--blue" data-avancar disabled>Seguir para a solução {SETA}</button></div></fieldset>'
          + '<fieldset data-passo hidden><legend>2 · Solução</legend>'
          + campo("problema", "Que problema resolve?", "textarea") + campo("publico", "Quem vai usar?") + campo("solucao", "Como o resolve?", "textarea")
          + campo("fase", "Fase do produto", "select", opcoes=iguais(["Ideia", "Protótipo", "Produto demonstrável", "Com utilizadores"]))
          + campo("sector", "Sector", "select", opcoes=iguais(["Agricultura", "Comércio", "Educação", "Energia", "Finanças", "Saúde", "Serviços públicos", "Transportes", "Outro"]))
          + extra + campo("demo", "Ligação de demonstração", "url", obrig=False)
          + f'<div class="acoes"><button type="button" class="btn btn--linha" data-voltar disabled>Voltar</button><button type="button" class="btn btn--blue" data-avancar disabled>Rever antes de enviar {SETA}</button></div></fieldset>'
          + f'<fieldset data-passo hidden><legend>3 · Revisão</legend><p><strong>{c["nome"]}</strong><br>Fecha a {c["fecha_txt"]}.</p><div class="resumo"></div>'
          + lido(r)
          + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
          + '<div class="acoes"><button type="button" class="btn btn--linha" data-voltar disabled>Voltar</button><button type="submit" class="btn btn--blue" disabled>Enviar candidatura</button></div></fieldset></form>'
          + f'<div class="form" data-fechou tabindex="-1" hidden><h2>As candidaturas não estão abertas.</h2>'
            f'<p>Período desta chamada: {c["abre_txt"]} a {c["fecha_txt"]}. Não é possível enviar fora dele.</p>'
            f'<div class="acoes"><button type="button" class="btn btn--linha" data-copiar hidden>Copiar o texto que escrevi</button><a class="btn btn--blue" href="{r}oportunidades/">Ver outras chamadas {SETA}</a></div>'
            '<div class="campo" ><textarea hidden aria-label="Texto introduzido" readonly></textarea></div></div>'
          + confirmacao(r, "Candidatura entregue. Bom trabalho!", "A equipa vai analisar as candidaturas desta chamada.", ("oportunidades/", "Ver outras chamadas")))
        + '</div>', activo="oportunidades/", scripts=["formularios.js"])

# ================= Empresas e parceiros =================
def propor(r, t):
    return seta(f"{r}parcerias/propor/?tipo={t}", {"desafio": "Contar o meu desafio", "institucional": "Propor uma parceria", "onpremises": "Pedir conversa", "pme": "Pedir contacto"}[t])

pagina("parcerias/", "Empresas e parceiros", "Desafios, parcerias institucionais, incubação on-premises e necessidades de PME.", lambda r:
    topo(r, "Empresas e parceiros", "Quatro portas para construir connosco.", "Escolha a sua e o formulário já abre preparado para ela. Enviar um pedido não garante uma prova de conceito.", foto="parcerias")
    + sec(cartoes([("01", "Propor um desafio", "Diga o que trava a sua organização. A TIS avalia o enquadramento e procura quem o possa resolver.", propor(r, "desafio")),
                   ("02", "Parceria institucional", "Ajude a próxima geração de soluções com talento, mentoria, conhecimento, espaço ou patrocínio, num formato acordado consigo.",
                    propor(r, "institucional") + seta(f"{r}parcerias/propor/?tipo=patrocinio", "Patrocinar")),
                   ("03", "Incubação nas suas instalações", "Traga a inovação para dentro de casa: o espaço é seu, o acompanhamento é da Incubadora TIS.", seta("#onpremises", "Ver como seria aqui")),
                   ("04", "Necessidade de PME", "Explique o que o seu negócio precisa. A equipa contacta-o para procurar quem o possa resolver.", propor(r, "pme"))]))
    + sec('<p class="eyebrow">Incubação on-premises</p><h2>O seu espaço, cheio de ideias a crescer.</h2>'
          '<p class="pg-sec__intro">Para universidades, incubadoras e organizações que têm espaço e querem vê-lo dar frutos.</p>'
          + lista([("Quem acolhe as equipas", "A instituição parceira, com o local e os recursos que disponibiliza."),
                   ("Quem acompanha o programa", "A equipa da Incubadora TIS, em articulação com um ponto de contacto do parceiro (distribuição por validar)."),
                   ("Como começar", "Peça uma conversa de enquadramento, indicando o local e os recursos.")])
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}parcerias/propor/?tipo=onpremises">Pedir conversa sobre o meu espaço {SETA}</a></div>', "claro").replace('<section ', '<section id="onpremises" ', 1),
    activo="parcerias/")

TIPOS = [("desafio", "Propor um desafio"), ("institucional", "Parceria institucional"), ("onpremises", "Incubação nas nossas instalações"),
         ("patrocinio", "Patrocínio"), ("pme", "Necessidade de PME")]

def quando(t, html):
    return f'<div data-tipo="{t}" hidden>{html}</div>'

pagina("parcerias/propor/", "Propor colaboração", "Um formulário que adapta os campos à intenção.", lambda r:
    topo(r, "Propor colaboração", "Conte-nos o que tem em mente.", "Escolha o tipo de pedido e pedimos só o que é preciso.", migalhas=[("parcerias/", "← Empresas e parceiros")])
    + sec(DEMO + SEM_JS
      + '<form class="form" data-form="proposta" data-prefixo="PROP" method="post" novalidate><fieldset>'
      + campo("tipo", "Tipo de pedido", "select", opcoes=TIPOS)
      + campo("organizacao", "Organização", extra='autocomplete="organization"') + campo("nome", "Nome", extra='autocomplete="name"')
      + campo("email", "E-mail", "email", extra='autocomplete="email"') + campo("telefone", "Telefone", "tel", obrig=False, extra='autocomplete="tel"')
      + quando("desafio", campo("problema", "O que o está a travar?", "textarea") + campo("resultado", "O que quer ver resolvido no piloto?", "textarea"))
      + quando("onpremises", campo("local", "Local") + campo("recursos", "Recursos disponíveis", "textarea"))
      + quando("patrocinio", campo("contribuicao", "Tipo de contribuição"))
      + quando("pme", campo("procura", "Solução procurada", "textarea"))
      + campo("descricao", "Descrição", "textarea", ajuda="Não inclua dados pessoais sensíveis nem informação confidencial.")
      + lido(r) + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
      + '<div class="acoes"><button type="submit" class="btn btn--blue" disabled>Enviar proposta</button></div></fieldset></form>'
      + confirmacao(r, "A sua proposta chegou.", "Vamos ver como se enquadra. Receber o pedido não significa aceitar uma prova de conceito.", ("parcerias/", "Voltar a Empresas e parceiros"))),
    activo="parcerias/", scripts=["formularios.js"])

# ================= Impacto =================
pagina("impacto/", "Projectos e impacto", "Como os pilotos serão avaliados e, depois, os casos autorizados.", lambda r:
    topo(r, "Projectos e impacto", "Provas, não promessas.", "Ainda não há casos autorizados para publicar. Até lá, mostramos como vamos distinguir uma promessa de um resultado.")
    + sec('<p class="eyebrow">Resultados a acompanhar</p><h2>O que vamos contar, e como.</h2>'
          + lista([("Problemas validados", "Quantos problemas foram confirmados por quem os vive, em cada período."),
                   ("Soluções testadas", "Que pilotos saíram do papel e o que se testou em cada um."),
                   ("Capacidade desenvolvida", "Quantas pessoas aprenderam na mentoria e na engenharia."),
                   ("Ligações activadas", "Apresentações entre equipas e organizações que acabaram em trabalho a sério.")])
          + '<p class="nota">Cada indicador publicado terá período de referência, descrição da medida e fonte.</p>')
    + sec('<p class="eyebrow">Como um piloto é avaliado</p><h2>Três passos entre o problema e a prova.</h2>'
          + cartoes([("01", "Acordar", "Antes de começar: o problema, o que se espera, o prazo e como medir.", ""),
                     ("02", "Testar", "O cliente usa a solução no seu trabalho, não numa demonstração.", ""),
                     ("03", "Registar", "O que aconteceu, com data e fonte. Publica-se apenas com autorização.", "")])
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}parcerias/propor/?tipo=desafio">Propor um desafio {SETA}</a>'
          f'<a class="btn btn--linha" href="{r}impacto/projecto-exemplo/">Ver como será um caso (exemplo fictício)</a></div>', "claro"),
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
          + f'<div class="acoes"><a class="btn btn--blue" href="{r}contactos/">Perguntar sobre este modelo {SETA}</a></div>'),
    activo="impacto/")

# ================= Contactos, privacidade, 404 =================
pagina("contactos/", "Contactos", "Fale com a equipa da Incubadora.", lambda r:
    topo(r, "Contactos", "Vamos conversar.", "Dúvidas, imprensa ou comunidade: escreva-nos. Para candidaturas e parcerias, o atalho está aqui.",
         extra=f'<div class="acoes"><a class="btn btn--outline" href="{r}oportunidades/">Candidatar a minha equipa</a><a class="btn btn--outline" href="{r}parcerias/propor/">Propor uma parceria</a></div>')
    + sec('<p class="aviso">Canal institucional (e-mail, telefone e morada) por confirmar.</p>' + DEMO + SEM_JS
      + '<form class="form" data-form="contacto" data-prefixo="CONT" method="post" novalidate><fieldset>'
      + campo("nome", "Nome", extra='autocomplete="name"') + campo("email", "E-mail", "email", extra='autocomplete="email"')
      + campo("assunto", "Assunto", "select", opcoes=iguais(["Informação sobre programas", "Imprensa", "Comunidade e eventos", "Dados pessoais", "Outro"]))
      + campo("mensagem", "Mensagem", "textarea", ajuda="Não envie dados sensíveis (documentos de identificação, dados de saúde, palavras-passe ou dados bancários).")
      + '<p class="aviso aviso--erro" data-estado-geral role="alert" hidden></p>'
      + '<div class="acoes"><button type="submit" class="btn btn--blue" disabled>Enviar mensagem</button></div></fieldset></form>'
      + confirmacao(r, "Mensagem recebida.", "A equipa vai olhar para o seu pedido.", ("./", "Voltar ao início"))),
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
    return (topo(r, "Erro 404", "Este ramo não dá frutos.", "A página não existe: o endereço pode ter mudado ou ter um erro. Volte ao tronco.",
                 extra=f'<div class="acoes"><a class="btn btn--blue" href="{r}./">Voltar ao início</a><a class="btn btn--outline" href="{r}oportunidades/">Ver oportunidades</a></div>'))

# A 404 é servida em qualquer profundidade, por isso usa caminhos a partir da raiz do GitHub Pages.
pagina("404.html", "Página não encontrada", "Página não encontrada.", nao_encontrada, base="/TIS-TESTE-6/")
print("Páginas geradas.")
