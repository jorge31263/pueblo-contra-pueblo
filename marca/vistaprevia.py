"""Compone `marca/vistaprevia.svg`, la imagen que los chats enseñan al pegar
el enlace del juego.

Se genera con un script en vez de escribirse a mano por una razón práctica: el
nombre y la frase van en curvas, y eso son setenta mil caracteres de datos de
trazo que nadie puede revisar ni centrar a ojo. El script los pide a
`trazos.py`, mide lo que ocupan y los centra solo.

El resultado sí se compromete en el repositorio: el SVG y el PNG que sale de
él son los artefactos, y este fichero es la receta.

Uso (ver marca/GENERAR.md):

    /tmp/fuentes/bin/python marca/vistaprevia.py
"""

import re
from pathlib import Path

from trazos import trazos

ANCHO, ALTO = 1200, 630

# Los mismos de src/ui/paleta.ts. Hay una prueba que compara el fondo del PNG
# generado con el de la paleta, así que separarse de ella se nota.
BOSQUE, HUESO, MUSGO = "#1f4d3f", "#f2f4f6", "#7fa89a"

NOMBRE = "Pueblo contra pueblo"
# La frase entera está en src/enlaces.ts y una prueba comprueba que coinciden.
FRASE = "Dos pueblos, una pregunta. Acierta cuál gana y encadena la racha más larga que puedas."
# Partida donde la dividiría quien la lee en voz alta, no donde cabe.
LINEAS = [
    "Dos pueblos, una pregunta.",
    "Acierta cuál gana y encadena la racha más larga que puedas.",
]

AQUI = Path(__file__).parent


def campanarios() -> str:
    """El dibujo del icono sin su cuadrado de fondo.

    Aquí el fondo de la imagen ya es `bosque`, así que el cuadrado sobra y las
    ventanas, que están pintadas de ese mismo color, siguen leyéndose como
    huecos.
    """
    svg = (AQUI / "icono.svg").read_text(encoding="utf8")
    svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
    cuerpo = svg[svg.index("/>", svg.index("<rect width=\"512\"")) + 2 : svg.rindex("</svg>")]
    return cuerpo.strip()


def centrado(texto: str, tamano: float, y: float, color: str) -> str:
    partes, ancho = trazos(texto, tamano, AQUI.parent / "node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff2")
    x = (ANCHO - ancho) / 2
    return f'  <g transform="translate({x:.1f} {y})" fill="{color}">\n    ' + "\n    ".join(partes) + "\n  </g>"


def componer() -> str:
    # El icono mide 512; aquí se pinta a 240 y centrado.
    escala = 240 / 512
    marca = f'  <g transform="translate({(ANCHO - 240) / 2:.1f} 76) scale({escala:.5f})">\n    {campanarios()}\n  </g>'
    return "\n".join(
        [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ANCHO} {ALTO}" width="{ANCHO}" height="{ALTO}">',
            "  <!--",
            "    La imagen que los chats enseñan al pegar el enlace. NO SE EDITA A MANO:",
            "    la escribe marca/vistaprevia.py. Ver marca/GENERAR.md.",
            "",
            f"    Dice: «{NOMBRE}»",
            f"    y «{FRASE}»",
            "",
            "    El nombre y la frase van en curvas y no en <text> porque rsvg-convert",
            "    pinta el texto con las fuentes del sistema, y Fraunces no está instalada",
            "    en ninguno. En curvas, el fichero se basta a sí mismo.",
            "  -->",
            f'  <rect width="{ANCHO}" height="{ALTO}" fill="{BOSQUE}"/>',
            marca,
            centrado(NOMBRE, 84, 396, HUESO),
            centrado(LINEAS[0], 30, 472, MUSGO),
            centrado(LINEAS[1], 30, 518, MUSGO),
            "</svg>",
            "",
        ]
    )


if __name__ == "__main__":
    destino = AQUI / "vistaprevia.svg"
    destino.write_text(componer(), encoding="utf8")
    print(f"escrito {destino} ({destino.stat().st_size // 1024} kB)")
