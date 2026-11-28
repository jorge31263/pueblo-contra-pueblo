# Rediseño visual: dirección «Papel»

Fecha: 2026-11-28

## Qué se quiere y por qué

El juego funciona y se lee, pero tiene el aspecto que sale de fábrica: la
paleta `slate` de Tailwind sobre blanco, la tipografía del sistema y ninguna
decisión visual propia. Se pide que «se vea más bonita», con una forma
concreta: **sobria y cuidada, pero con descaro en los números**.

El número es el momento del juego. Toda la ronda existe para llegar a la
cifra que se revela. Que esa cifra sea lo más grande y lo más teñido de la
pantalla no es adorno: es decir en voz alta dónde está la gracia.

## Objetivos

- Una identidad visual propia y coherente en las tres pantallas (inicio,
  ronda, resumen), los paneles de texto y el pie.
- La cifra revelada como el elemento dominante de la pantalla de ronda.
- Un sitio único donde cambiar un color o un tipo de letra.

## No objetivos

- Modo oscuro. La dirección elegida es clara. Si más adelante se quiere
  respetar la preferencia del sistema, es otro trabajo.
- Tocar la lógica del juego, el generador, el catálogo o el pipeline de datos.
- Ilustración, fotografía o mapas. El ADR 0006 ya decidió que de cada pueblo
  solo se ve el nombre y la provincia, y una imagen regalaría la respuesta.

## Anti-objetivos

Cosas que harían fracasar esto aunque técnicamente funcione:

- Que la prueba de contraste pase en verde sin estar midiendo los colores
  nuevos. Una prueba que no comprueba nada es peor que no tenerla.
- Que el juego deje de funcionar sin conexión, o que cargue algo de un
  tercero. Hoy no hace ninguna petición fuera y debe seguir así.
- Decorar a costa de leer. Las cifras y los nombres de pueblo son el
  contenido; nada puede competir con ellos.

## Restricciones

- **La prueba de contraste** (`src/pruebas/contraste.ts`) lee las clases de
  Tailwind y las resuelve importando `tailwindcss/colors`. Colores propios
  devolverían `null` y pasarían sin medirse.
- **Sin conexión.** Hay un service worker con caché propia. Cualquier fuente
  tiene que viajar en el despliegue, con nombre con hash, no venir de un CDN.
- **El icono ya existe** y fija una memoria de marca: fondo oscuro y una barra
  verde. El verde bosque de la paleta nueva es pariente de ese verde.
- La web vive en GitHub Pages: ficheros estáticos, sin servidor.

## Enfoques considerados

**La dirección visual.** Se prepararon tres simulaciones completas (inicio y
ronda revelada) y se eligió viéndolas:

- **A · Papel** — fondo hueso, titulares en serif, verde bosque de acento.
  *Elegida.* Es la que cumple «sobria y cuidada» sin apagar el número: el
  verde del acento solo aparece en la cifra ganadora y en el botón principal.
- **B · Nocturno** — todo sobre el azul oscuro del icono, cifras en esmeralda.
  Descartada: resuelve el descaro por contraste, pero impone fondo oscuro
  siempre, que es una decisión más grande que la que se estaba tomando.
- **C · Cal** — blanco, tinta negra y tipografía condensada en mayúsculas.
  Descartada: el número grita más, pero el conjunto resulta seco y la
  condensada en mayúsculas cansa en los nombres de pueblo largos.

**De dónde salen los colores.**

- *Reutilizar la paleta de Tailwind* (`stone-50`, `emerald-900`…). La prueba
  de contraste seguiría funcionando sin tocarla, pero los colores serían
  aproximaciones prestadas.
- *Paleta propia, y enseñársela a la prueba.* **Elegida.** Los colores salen a
  `src/ui/paleta.ts`, que importan tanto `tailwind.config.ts` como
  `colorDeClase`. Cuesta unas veinte líneas y a cambio los colores son los que
  se eligieron y la prueba los mide de verdad.

**La tipografía serif.**

- *Google Fonts.* Dos líneas, pero rompe el sin conexión y mete una petición a
  un tercero.
- *Georgia.* Cero peso, pero pierde buena parte de lo que gustó de la A.
- *La fuente en el repositorio.* **Elegida.** Solo los titulares, un peso, el
  subconjunto latino. Unos 30 kB que el service worker cachea como todo lo
  demás.

## Lo decidido

### Paleta

A `src/ui/paleta.ts`, importada por la config de Tailwind y por la prueba de
contraste. Todas las razones están medidas contra los fondos donde el color se
usa de verdad; el mínimo es 4,5:1 (WCAG AA).

| Nombre | Hex | Para qué | Razón mínima |
|---|---|---|---|
| `hueso` | `#FBF7F0` | fondo de la página | — (es fondo) |
| `papel` | `#FFFFFF` | tarjetas y paneles | — (es fondo) |
| `tinta` | `#2A2521` | titulares, nombres de pueblo | 14,0:1 |
| `suave` | `#5F574B` | texto corrido, cifra perdedora | 6,6:1 |
| `apagado` | `#6E6557` | provincia, metadatos, pie | 5,3:1 |
| `bosque` | `#1F4D3F` | acento: botón principal, cifra ganadora | 8,8:1 |
| `brote` | `#F2F7F3` | fondo de la tarjeta ganadora | — (es fondo) |
| `teja` | `#8C2F28` | fallo, aviso de tiempo | 7,6:1 |
| `aviso` | `#FDF6E3` | fondo del «ya has jugado el reto de hoy» | — (es fondo) |
| `linea` | `#DFD5C4` | bordes y separadores | — (no es texto) |

La cifra perdedora va en `suave` y no en un gris claro: tiene que verse
claramente por debajo de la ganadora, pero sigue siendo texto que alguien lee.

### Tipografía

- **Titulares** (`font-titular`): Fraunces, peso 600, subconjunto latino, en
  `.woff2` dentro del repositorio. Se usa en el nombre del juego, la pregunta
  de la ronda, los nombres de pueblo y los títulos de panel.
- **Texto y cifras**: la del sistema, como ahora. Las cifras llevan
  `tabular-nums`, que ya se hace.
- Fraunces es SIL OFL: su fichero de licencia viaja con la fuente.

Razón de la mezcla: el serif pone el aire editorial donde se nota (pocas
palabras, tamaño grande) y el peso de la descarga se queda en un solo fichero.
La cifra en la sans del sistema además se lee mejor en números largos.

### Las pantallas

- **Inicio.** Fondo hueso. Título en serif, grande. Botón del reto diario
  macizo en `bosque` con texto hueso; modo libre como botón fantasma con borde
  `linea`. Las dos mejores rachas abajo, separadas por una línea fina, con la
  cifra grande en `tinta`. Los tres enlaces de texto, al pie del bloque.
- **Ronda.** Arriba, una línea discreta con la racha a la izquierda y el reloj
  a la derecha; el reloj pasa a `teja` cuando queda poco, como ahora. La
  pregunta en serif, centrada. Las dos tarjetas en `papel` con borde `linea`;
  al revelar, la ganadora se queda con borde `bosque` y fondo `brote`. La
  cifra, lo más grande de la pantalla, en `bosque` la ganadora y en `suave` la
  otra. El veredicto debajo, en `bosque` o `teja`.
- **Resumen.** La racha final como cifra enorme en `bosque`. La ronda que
  cerró la partida en un bloque sobre `papel` con borde `linea`. Botones con
  la misma jerarquía que en el inicio.
- **Paneles de texto.** Fondo `papel` sobre el velo oscuro que ya hay, título
  en serif, texto en `suave`.
- **Pie.** En `apagado`, como está, con los enlaces subrayados.

### Decisiones menores, tomadas por mí

Un constructor las habría resuelto solo; quedan aquí para que se puedan
discutir:

- El fondo `hueso` se pone en `body` desde `estilos.css`, no pantalla por
  pantalla, para que no quede un borde blanco al rebotar el scroll en el móvil.
- El botón «Compartir la racha» es el principal de su pantalla: macizo en
  `bosque`, igual que «Jugar el reto de hoy».
- Los botones secundarios de texto («Volver al inicio», «Dejar la partida»)
  se quedan subrayados en `apagado`, como ahora.
- El contador que sube al revelar se queda exactamente como está, incluido
  el respeto a `prefers-reduced-motion`. No se añade ninguna animación nueva.

### Lo que no cambia

El marcado accesible se queda tal cual: las regiones `aria-live`, el texto
solo para lectores de pantalla, el `aria-disabled` de las tarjetas en vez de
`disabled`, el foco visible, la trampa de tabulador del panel y el orden de
los elementos. Esto es una capa de pintura, no una reestructuración.

El `theme-color` del `index.html` y el mensaje de «Cargando pueblos…» pasan a
la paleta nueva, para que el arranque no dé un fogonazo del color viejo.

## Lo que queda al constructor

- El tamaño exacto de cada texto en cada punto de ruptura. La guía es:
  la cifra revelada es el elemento más grande de la pantalla de ronda, y la
  pregunta queda por debajo de ella.
- Cómo se trae el `.woff2` (paquete de npm o fichero a mano), siempre que el
  resultado sea un fichero servido desde el propio dominio y con hash.
- Si `colorDeClase` resuelve primero la paleta propia o la de Tailwind, y cómo
  se prueba que ahora sí mide los colores nuevos.
- Si hace falta subir la `VERSION` del service worker. Los ficheros de la
  compilación llevan hash, así que en principio no, pero conviene mirarlo.
