"""Pasa un texto de Fraunces a curvas de SVG.

`rsvg-convert` pinta un `<text>` con las fuentes que tenga instalado el
sistema, y Fraunces no está instalada en ninguno. En vez de pedirle a quien
regenere la imagen que se la instale —y de confiar en que instale la misma
versión—, el nombre y la frase van en curvas, sacadas del mismo `.woff2` que
carga `src/estilos.css`. Así el SVG se basta a sí mismo.

Uso:

    python3 marca/trazos.py "Pueblo contra pueblo" 96

Imprime los `<path>` listos para pegar en `marca/vistaprevia.svg` y, al final,
el ancho total en píxeles, que es lo que hace falta para centrarlos.

Hace falta fontTools, en un entorno desechable y nunca en package.json:

    python3 -m venv /tmp/fuentes && /tmp/fuentes/bin/pip install fonttools brotli
    /tmp/fuentes/bin/python marca/trazos.py "Pueblo contra pueblo" 96
"""

import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

FUENTE = Path("node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2")


def trazos(texto: str, tamano: float, ruta: Path = FUENTE) -> tuple[list[str], float]:
    """Los `<path>` de cada letra y el ancho total, en píxeles."""
    fuente = TTFont(ruta)
    glifos, cmap = fuente.getGlyphSet(), fuente.getBestCmap()
    # Una fuente mide en sus propias unidades; el SVG, en píxeles.
    escala = tamano / fuente["head"].unitsPerEm
    partes: list[str] = []
    x = 0.0
    for caracter in texto:
        nombre = cmap.get(ord(caracter))
        if nombre is None:
            raise SystemExit(f"la fuente no trae {caracter!r}")
        pluma = SVGPathPen(glifos)
        glifos[nombre].draw(pluma)
        d = pluma.getCommands()
        # El espacio no dibuja nada, pero sí ocupa: avanza la x y no da path.
        if d:
            # La y se invierte: en una fuente crece hacia arriba y en un SVG
            # hacia abajo.
            partes.append(
                f'<path transform="translate({x:.2f} 0) scale({escala:.5f} {-escala:.5f})" d="{d}"/>'
            )
        x += glifos[nombre].width * escala
    return partes, x


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    lineas, ancho = trazos(sys.argv[1], float(sys.argv[2]))
    print("\n".join(lineas))
    print(f"<!-- ancho: {ancho:.1f} px -->")
