# Una cara propia: marca, iconos y vista previa al compartir

Fecha: 2026-12-03

## Para qué

Cuando alguien pega su racha en un chat, lo que llega tiene que reconocerse
como un juego con nombre propio. Hoy no pasa, por dos motivos distintos:

1. **El enlace sale pelado.** `index.html` no tiene ninguna etiqueta
   OpenGraph, así que WhatsApp, Telegram, Twitter o Slack no dibujan nada
   debajo del mensaje.
2. **El icono no se parece a la web.** `public/iconos/icono.svg` son dos
   barras en `#0f172a` y `#10b981`, la paleta anterior al rediseño de
   noviembre. El rediseño nunca llegó hasta ahí.

El mensaje que se comparte ya está bien y no se toca:

```
Pueblo contra pueblo · 3 de diciembre de 2026
Racha 3 🟩×3 🟥
¿Me ganas? https://jorge31263.github.io/pueblo-contra-pueblo/
```

## Objetivos

- Una marca propia, coherente con la paleta Papel y con Fraunces.
- Que el enlace compartido dibuje una vista previa con cara y nombre.
- Que el icono funcione a 16 px en la pestaña y a 512 px en la pantalla de
  inicio de un móvil, siendo el mismo dibujo.
- Que el pie de página se componga mejor.

## No objetivos

- **Cabecera fija.** En un móvil de 390 px todo lo que ocupe arriba se lo
  quita a los dos pueblos, que son el juego. Cada pantalla sigue con su
  propio titular.
- **Una vista previa por racha.** Se valoró y se descartó (ver Caminos).
- **Tocar el texto del pie.** La fórmula del Nomenclátor es la condición de
  la licencia CC-BY con la que se usan los datos. Se recompone, no se
  reescribe.
- **Tocar `textoCompartir`.** El mensaje ya dice lo que tiene que decir.

## Anti objetivos

Esto fracasa, aunque técnicamente funcione, si:

- El icono a 16 px es una mancha verde sin forma.
- Entra una dependencia nueva en `package.json` para generar seis imágenes
  que se generan una vez.
- El juego deja de poder jugarse sin conexión, o pide algo a un tercero.
- Hay que silenciar la prueba de contraste o el detector de `impeccable`.

## Lo que condiciona

- **GitHub Pages, sitio estático.** No hay servidor que fabrique nada en
  caliente. Las imágenes son artefactos que viajan en el repositorio, igual
  que los iconos de hoy.
- **El `#libre=abc123` del enlace no llega al servidor.** El navegador no
  manda el fragmento. Ni habiendo servidor se sabría qué racha pintar.
- **La URL publicada es** `https://jorge31263.github.io/pueblo-contra-pueblo/`
  (sin dominio propio). `og:image` y `og:url` tienen que ser absolutas,
  mientras que `vite.config.ts` usa `base: "./"` y todo lo demás va en
  relativo.
- **La paleta vive en `src/ui/paleta.ts`** y la leen Tailwind y la prueba de
  contraste.
- **El service worker cachea por `VERSION` a mano** (`public/sw.js`).
- **`src/pruebas/documentacion.test.ts`** obliga a que todo ADR nuevo salga
  en el índice de `docs/DESIGN.md` con su título exacto.

## Caminos

### La marca

Se dibujaron tres y se vieron a 512, 32 y 16 px, con su vista previa de chat.

| | Qué es | Por qué no |
|---|---|---|
| A | Las dos barras de hoy, en la paleta nueva | No dice de qué va el juego |
| **B** | **Dos campanarios de distinta altura** | **Elegida** |
| C | La P del nombre en Fraunces | A 16 px es una P, y eso lo tiene cualquiera |

**B** gana porque es la única que aguanta las dos distancias siendo el mismo
dibujo: de cerca son dos pueblos, y al encoger a la pestaña se reduce sola a
la silueta de dos barras, que es justo lo que ya funcionaba.

### La vista previa del chat

| | Qué es | Coste |
|---|---|---|
| **Fija** | La misma imagen para todos | **Elegida.** Una imagen y cuatro etiquetas |
| Por racha | `/r/0/`…`/r/20/`, cada una con su imagen, y el enlace rebota al juego | 21 imágenes, 21 páginas, un salto antes de abrir, y un techo de 20 que el modo libre no tiene |

Se descartó la segunda sobre todo porque **duplica el dato**: «Racha 3» ya
está en el texto, dos centímetros más arriba en la misma burbuja, y ahí lo
dice mejor, con los cuadraditos. La imagen pone la cara; el texto, el
resultado.

### Cómo se generan las imágenes

| | Qué es | Por qué no |
|---|---|---|
| `sharp` o `resvg` como devDependency | Generar en el build | Una dependencia nueva para algo que se hace una vez cada dos años |
| **`rsvg-convert` sobre fuentes SVG** | **Generar a mano, comprometer el resultado** | **Elegido.** Es lo que ya se hizo con los iconos de hoy |

El problema del método elegido es el texto: `rsvg-convert` usa las fuentes
instaladas en el sistema, y Fraunces no lo está. **Se resuelve pasando el
nombre a trazos** con `fontTools`, leyendo el mismo
`fraunces-latin-600-normal.woff2` que ya viaja en `node_modules` y que carga
`estilos.css`. Así el SVG se basta a sí mismo y no depende de ninguna fuente
instalada.

Comprobado antes de escribir esto: 18 glifos con trazo para «Pueblo contra
pueblo», 1031,5 px de ancho a cuerpo 100. `fontTools` va en un entorno
desechable (`venv` o `uv`), nunca en `package.json`.

## El dibujo

Dos torres sobre un suelo, dentro de un cuadrado redondeado de `bosque`.

```
┌──────────────────────┐
│                  ╱╲  │   torre derecha: más alta, en hueso
│            ╱╲   ╱  ╲ │   torre izquierda: más baja, en musgo
│           ╱  ╲ │ ▯  ││   el hueco de la ventana es el propio fondo
│          │ ▯  ││    ││
│          └────┘└────┘│
│         ━━━━━━━━━━━━ │   el suelo, en musgo
└──────────────────────┘
```

- Fondo: `bosque` `#1f4d3f`, el verde que ya usan los botones.
- Torre alta: `hueso` `#f2f4f6`.
- Torre baja y suelo: un verde medio nuevo, **`musgo`**, que entra en
  `PALETA` documentado como color de marca y no de interfaz, igual que
  `linea` está documentado como color de bordes y no de texto.
- La ventana de cada torre es un hueco: se pinta del color del fondo.

**Que la torre baja se separe del fondo no es cuestión de gusto**: a 16 px es
lo único que distingue este icono de un cuadrado verde. El mínimo de la WCAG
1.4.11 para formas es 3:1, y el proyecto ya tiene con qué medirlo
(`contraste()` en `src/pruebas/contraste.ts`). El valor exacto de `musgo` lo
fija quien lo construya, con esa medida como condición.

**El dibujo lleva siempre su cuadrado de `bosque` detrás**, también en la
pantalla de inicio: ningún `musgo` llega a 3:1 contra `bosque` y contra
`hueso` a la vez (haría falta luminancia ≥ 0,289 y ≤ 0,265 al mismo tiempo),
así que las torres sueltas sobre el fondo de la página no se verían.

## Lo que hay que hacer

### Las fuentes y los artefactos

Las fuentes SVG van en un directorio nuevo `marca/`, al lado de `pipeline/`,
con un `GENERAR.md` que explique los comandos. Los artefactos generados se
comprometen en `public/`, como hoy.

| Fuente en `marca/` | Artefacto | Dónde |
|---|---|---|
| `icono.svg` | el mismo SVG | `public/iconos/icono.svg` |
| `icono.svg` | 180, 192 y 512 px | `public/iconos/icono-{180,192,512}.png` |
| `mascara.svg` | 512 px | `public/iconos/mascara-512.png` |
| `vistaprevia.svg` | 1200×630 px | `public/vistaprevia-1.png` |

La máscara necesita su zona segura: el dibujo dentro del 80 % central, porque
Android recorta el icono con la forma que quiera.

**Por qué «vista previa» y no «tarjeta»:** en este proyecto una tarjeta es la
de un pueblo (`TarjetaPueblo.tsx`, «el fondo de la tarjeta que gana»). La
palabra está cogida, y el proyecto ya tiene el precedente de no reutilizar
una ocupada (ver el comentario de `contraste.ts` sobre «fallo»).

**Por qué el `-1` en el nombre:** los chats cachean la imagen por su URL y no
la vuelven a pedir. Con el nombre fijo, un rediseño futuro no llegaría ni a
los enlaces nuevos. Es la única decisión del lote que no se puede deshacer
después, y un sufijo cuesta nada.

### `index.html`

Las etiquetas que faltan, con URL absolutas:

```html
<link rel="canonical" href="https://jorge31263.github.io/pueblo-contra-pueblo/" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://jorge31263.github.io/pueblo-contra-pueblo/" />
<meta property="og:title" content="Pueblo contra pueblo" />
<meta property="og:description" content="Dos pueblos, una pregunta. Acierta cuál gana y encadena la racha más larga que puedas." />
<meta property="og:image" content="https://jorge31263.github.io/pueblo-contra-pueblo/vistaprevia-1.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="es_ES" />
<meta name="twitter:card" content="summary_large_image" />
```

`twitter:image` no hace falta: a falta de él se usa `og:image`.

### La URL publicada, en un solo sitio

La URL absoluta pasa a estar en cuatro sitios: las tres etiquetas de arriba
y **`README.md` línea 7**, donde ya estaba antes de esta rama. Va a
`ENLACES.sitio` en `src/enlaces.ts`, que es donde ya viven las URL del
repositorio y cuyo comentario de cabecera dice exactamente esto: «una URL
copiada en cuatro sitios es una que se queda vieja en tres».

Ni `index.html` ni `README.md` pueden importar nada, así que lo que los
mantiene juntos es una prueba que lee los dos ficheros y los compara con la
constante. Es el mismo patrón que `src/instalable.test.ts` usa hoy para los
colores de arranque.

La prueba **barre todas las URL absolutas** de `index.html` en vez de mirar
una lista cerrada de etiquetas: así una etiqueta nueva con la URL copiada a
mano también la caza.

### La marca en la pantalla de inicio

El dibujo aparece pequeño encima del titular de `PantallaInicio`, y solo
ahí. **Decidido por el dueño del proyecto**, después de proponerlo. No es una
cabecera: no se repite en la ronda ni en el resumen, que es donde el alto
importa. Si la marca solo se viera en la pestaña y en los chats, el juego no
tendría cara para quien lo está jugando.

Va marcado `aria-hidden`, porque el `h1` de debajo ya dice el nombre y un
lector de pantalla no tiene por qué oírlo dos veces.

### La descripción

Hoy conviven tres redacciones. **Elegida por el dueño del proyecto la que ya
dice `PantallaInicio`:**

> Dos pueblos, una pregunta. Acierta cuál gana y encadena la racha más larga
> que puedas.

Las otras dos se cambian por esta: la de `index.html` («¿Cuál de estos dos
pueblos tiene más habitantes? Encadena aciertos y reta a quien quieras.») y
la de `manifest.webmanifest` y `package.json` («Dos pueblos, una pregunta:
¿cuál tiene más habitantes, más altitud o más extensión?»). Una prueba las
mantiene iguales, al estilo de `instalable.test.ts`.

Es el único texto libre de la vista previa —el título repite el nombre, que
ya va dibujado en la imagen—, así que es lo que lee quien recibe una racha
sin saber qué es esto. Promete una partida en vez de una lista de datos, y
«la racha más larga que puedas» es justo lo que acaba de hacer quien la
comparte.

### El pie

Solo composición, el texto no se toca: una línea de separación arriba, las
tres frases con el mismo ritmo que el resto de la página y los enlaces
legibles. Sigue midiéndose con la prueba de contraste que ya existe.

### El service worker

- Subir `VERSION`, porque cambian `index.html` y los iconos.
- **`vistaprevia-1.png` no entra en `BASICOS`.** Solo la piden los
  rastreadores de los chats; cachearla sería regalarle a cada jugador unos
  cuantos kB que no va a mirar nunca.

### La documentación

- **Un ADR** para «la vista previa es una sola, no una por racha»: tiene
  alternativa descartada y motivo, que es lo que `DESIGN.md` dice que
  cuentan los ADR. Con su entrada en el índice, que hay una prueba que lo
  comprueba.
- **`docs/DESIGN.md`**, sección de contraste: hoy dice que los colores son
  de interfaz y que el mínimo es 4,5:1 para todo. `musgo` entra como color
  de marca medido a 3:1 y eso hay que contarlo.
- **`GLOSSARY.md`**: «vista previa» como término nuevo, y por qué no se
  llama tarjeta.

## Qué queda a quien lo construya

- Las proporciones finales del dibujo: altura de cada torre, grosor del
  suelo, tamaño de las ventanas. El boceto fija la idea, no las medidas.
- El valor exacto de `musgo`, con el 3:1 sobre `bosque` como condición.
- La composición de los 1200×630: cuánto ocupa la marca, dónde cae el
  nombre, si lleva o no la descripción debajo.
- Cómo se escriben las pruebas. Como mínimo deben cubrir: que `index.html`
  trae las etiquetas OpenGraph y que todas sus URL absolutas coinciden con
  `ENLACES.sitio`, y el enlace del `README.md` también; que
  `marca/icono.svg` y `public/iconos/icono.svg` son el mismo fichero; que
  los dos tonos de la marca se separan del fondo por 3:1; que las tres
  descripciones son la misma; y que `vistaprevia-1.png` no está en
  `BASICOS`.
- El orden de las tareas.
