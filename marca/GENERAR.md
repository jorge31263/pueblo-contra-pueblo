# Cómo se generan los iconos y la vista previa

Aquí viven los dibujos de la marca. Lo que se publica en `public/` sale de
estos ficheros, se genera a mano y se compromete en el repositorio.

**Por qué a mano y no en el build.** Esto se hace una vez cada mucho tiempo.
Meter un rasterizador en `package.json` para eso sería una dependencia nueva,
con su mantenimiento y su superficie de ataque, a cambio de ahorrarse dos
comandos que casi nunca se escriben. Los iconos de la primera versión ya se
hicieron así.

## Lo que hay

| Fichero | Para qué |
|---|---|
| `icono.svg` | La marca. De aquí salen el favicon y los iconos de instalar. |
| `mascara.svg` | La versión para Android, que recorta el icono con la forma que quiera. Fondo hasta el borde y dibujo encogido al 80 % central. |
| `vistaprevia.py` | La receta de la imagen que los chats enseñan al pegar el enlace. |
| `vistaprevia.svg` | Lo que escribe esa receta. **No se edita a mano.** |
| `trazos.py` | Pasa un texto de Fraunces a curvas. Lo usa `vistaprevia.py`. |

## Lo que hace falta

- `rsvg-convert`, de librsvg. En macOS: `brew install librsvg`.
- Para la vista previa, `fontTools` en un entorno desechable. **Nunca en
  `package.json`**: esto se ejecuta a mano y cada dependencia del proyecto se
  paga en cada `npm ci`.

  ```bash
  python3 -m venv /tmp/fuentes && /tmp/fuentes/bin/pip install fonttools brotli
  ```

## Los comandos

```bash
cp marca/icono.svg public/iconos/icono.svg
for lado in 192 512; do rsvg-convert -w $lado -h $lado marca/icono.svg -o public/iconos/icono-$lado.png; done
rsvg-convert -w 512 -h 512 marca/mascara.svg -o public/iconos/mascara-512.png
```

El de 180 va aparte, sin el redondeo del fondo:

```bash
sed 's/ rx="112"//' marca/icono.svg | rsvg-convert -w 180 -h 180 -o public/iconos/icono-180.png
```

**Por qué ese sale distinto.** El de 180 es el `apple-touch-icon`, y iOS no
respeta el alfa: lo compone sobre negro y luego le aplica su propio recorte,
que no es exactamente nuestro `rx="112"`. Con las esquinas transparentes
asoman astillas negras por donde las dos curvas no coinciden, y eso se queda
en la pantalla de inicio de quien añade el juego. Lleno hasta el borde, el
recorte lo pone iOS y encaja siempre.

Los de 192 y 512 sí conservan el redondeo: el manifiesto los usa como iconos
normales, donde las esquinas redondeadas son el dibujo. El que Android recorta
es `mascara-512.png`, que tiene su propio fichero. Hay una prueba que mide el
color **y la opacidad** de la esquina de los tres.

### La vista previa

```bash
PYTHONPATH=marca /tmp/fuentes/bin/python marca/vistaprevia.py
rsvg-convert -w 1200 -h 630 marca/vistaprevia.svg -o public/vistaprevia-1.png
```

**El `-1` del nombre no es un descuido.** Los chats guardan la imagen por su
dirección y no la vuelven a pedir: si algún día se rediseña y el fichero se
sigue llamando igual, hay quien seguirá viendo la de antes. Un rediseño futuro
va a `vistaprevia-2.png`, y hay que cambiar también la etiqueta `og:image` del
`index.html`.

El nombre va en curvas y no en `<text>` porque `rsvg-convert` pinta el texto
con las fuentes instaladas en el sistema, y Fraunces no lo está en ninguno. En
curvas, el SVG se basta a sí mismo.

**La imagen dice el nombre y nada más.** Llevó un tiempo también la frase del
juego, en `musgo` y a 30 de cuerpo: en una burbuja de chat eso son ocho píxeles
de alto a 3,64:1, por debajo del mínimo de lectura del proyecto, y además
repetía palabra por palabra el texto que el propio chat pinta justo debajo
leyendo `og:description`. Quitarla dejó sitio para que la marca y el nombre se
lean de verdad. Si alguna vez vuelve a entrar texto aquí, va en `hueso`: hay
una prueba que mide el color de cada grupo de texto del SVG.

Después, `npm test`: hay pruebas que comprueban que el SVG servido es el mismo
que este, que los PNG miden lo que dicen y que la máscara está pintada con el
fondo de la marca y no con el de un diseño anterior. Esa última es la que caza
el olvido de volver a generar.
