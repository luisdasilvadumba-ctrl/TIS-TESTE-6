"""Ícones das etiquetas: grelha de 5 x 5 pontos, um por tema. O mesmo assunto tem sempre o mesmo ícone.
Para mudar um ícone basta mudar o desenho aqui e correr python3 _gerar/paginas.py."""
import re

# Ícone usado em todas as etiquetas. Com UNICO = "" cada etiqueta volta a ter o ícone do seu tema (TEMAS).
UNICO = "escala"

DESENHOS = {
    "tis": "##### #.#.# .###. #.#.# #####",
    "pessoas": ".#.#. .#.#. ..... ##### #####",
    "pessoa": ".###. .###. ..... ##### #####",
    "programas": "##.## ##.## ..... ##.## ##.##",
    "oportunidades": "#.#.# .###. ##### .###. #.#.#",
    "chamada": "..#.. .###. .###. ##### ..#..",
    "parceiros": "###.. #.#.. ##### ..#.# ..###",
    "casa": "..#.. .###. ##### ##.## ##.##",
    "local": ".###. ##.## .###. ..#.. ..#..",
    "seguir": "..#.. ...#. ##### ...#. ..#..",
    "etapas": "....# ...## ..### .#### #####",
    "arvore": ".###. ##### .###. ..#.. ..#..",
    "impacto": "....# ..#.# ..#.# #.#.# #.#.#",
    "olho": "..... .###. ##.## .###. .....",
    "contactos": "##### ##.## #.#.# #...# #####",
    "erro": "#...# .#.#. ..#.. .#.#. #...#",
    "ficha": "####. #..## #...# #...# #####",
    "problema": "..#.. ..#.. ..#.. ..... ..#..",
    "oferta": ".#.#. ##### #.#.# #.#.# #####",
    "objectivos": ".###. #...# #.#.# #...# .###.",
    "valores": ".###. #...# #...# .#.#. ..#..",
    "duvidas": ".###. ...#. ..#.. ..... ..#..",
    "candidatura": "...#. ..#.# .#.#. #.#.. ##...",
    "privacidade": ".###. .#.#. ##### ##.## #####",
    "condicoes": "#.### ..... #.### ..... #.###",
    "comparar": ".#... ##### ..... ##### ...#.",
    "visto": "....# ...#. #.#.. .#... .....",
    "descoberta": ".##.. #..#. #..#. .###. ....#",
    "incubacao": "#...# ##.## ..#.. ..#.. .###.",
    "aceleracao": "#.#.. .#.#. ..#.# .#.#. #.#..",
    "escala": "##.## #...# ..... #...# ##.##",
}
TEMAS = {  # texto da etiqueta (ou o seu começo) -> desenho
    "Incubadora TIS": "tis", "A Incubadora": "tis", "Quem somos": "pessoas", "Para quem é": "pessoa",
    "Programa": "programas", "Oportunidades": "oportunidades", "Chamada": "chamada",
    "Empresas e parceiros": "parceiros", "Propor colaboração": "parceiros", "Incubação nas suas instalações": "casa",
    "Comece por aqui": "local", "Por onde começar": "local", "O próximo passo": "seguir", "Continuar": "seguir",
    "O processo": "etapas", "Etapas": "etapas", "Em três passos": "etapas", "Da ideia ao cliente": "arvore",
    "Projectos e impacto": "impacto", "Resultados a acompanhar": "olho", "Contactos": "contactos", "Erro 404": "erro",
    "Ficha de projecto": "ficha", "Problema": "problema", "O que oferecemos": "oferta", "Objectivos": "objectivos",
    "Os nossos valores": "valores", "Dúvidas": "duvidas", "Candidatura": "candidatura", "Privacidade": "privacidade",
    "Condições": "condicoes", "Comparar": "comparar", "Por convite": "visto",
    "Fase 01": "descoberta", "Fase 02": "incubacao", "Fase 03": "visto", "Fase 04": "aceleracao", "Fase 05": "escala",
}


def aplicar(html):
    """Junta a cada etiqueta a classe do seu ícone. Uma etiqueta nova sem tema pára a geração, para não ficar esquecida."""
    def troca(m):
        texto = m[3].strip()
        tema = next((v for k, v in sorted(TEMAS.items(), key=lambda p: -len(p[0])) if texto.startswith(k)), None)
        if not tema:
            raise SystemExit(f"Etiqueta sem ícone: «{texto}». Junte-a a TEMAS em _gerar/etiquetas.py")
        return f'{m[1]}{re.sub(r" i-[a-z]+", "", m[2])} i-{tema}">{m[3]}<'
    return re.sub(r'(class=")((?:fase__passo )?(?:eyebrow|card__n)[^"]*)">([^<]+)<', troca, html)


def css():
    linhas = []
    for nome, g in DESENHOS.items():
        if UNICO and nome != UNICO:
            continue
        d = "".join(f"M{x*4} {y*4}h3v3h-3z" for y, l in enumerate(g.split()) for x, c in enumerate(l) if c == "#")
        linhas.append(f"{':root' if UNICO else '.i-' + nome} {{ --ico: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 19 19'%3E%3Cpath d='{d}'/%3E%3C/svg%3E\"); }}")
    return "\n".join(linhas)


def gravar_css(ficheiro):
    s = ficheiro.read_text(encoding="utf-8")
    a, b = "/* ÍCONES DAS ETIQUETAS (escrito por _gerar/etiquetas.py) */\n", "\n/* fim dos ícones das etiquetas */"
    i, k = s.index(a) + len(a), s.index(b)
    ficheiro.write_text(s[:i] + css() + s[k:], encoding="utf-8")
