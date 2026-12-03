# Una tarjeta del resultado para publicar en redes

## Qué es

Al terminar una partida, el juego podrá generar **una imagen cuadrada de
1080×1080 con el resultado** y pasarla al menú de compartir del sistema, que
es por donde se llega a Instagram, a X, a las Stories o al carrete.

La imagen se dibuja en el propio navegador. No hay servidor, no hay
dependencias nuevas y funciona sin conexión.

## Por qué

Hoy compartir produce solo texto:

```
Pueblo contra pueblo · 3 de diciembre de 2026
Racha 3 🟩×3 🟥
¿Me ganas? https://pueblocontrapueblo.es/
```

En un chat eso funciona: el enlace se pulsa y, desde la rama de la identidad,
además se presenta con su vista previa. **En una red social no funciona.** En
Instagram un enlace en el pie de foto ni siquiera se puede pulsar, así que la
racha de un jugador allí sencillamente no existe. Lo que esos sitios publican
son imágenes.

Hay además un defecto que el texto no puede arreglar. La cuadrícula es
`🟩×3 🟥`: una cuenta, no una forma. Lo que hizo fuerte al Wordle fue la
silueta, que se reconoce sin leer. Se eligió el `×3` porque en modo libre la
racha no tiene techo y una línea de cuarenta cuadrados se parte sola en
cualquier chat. **En una imagen ese problema desaparece**, porque el reparto en
filas lo decidimos nosotros: una racha de 23 se convierte en tres filas y
vuelve a ser una forma.

## Objetivos

- Que un jugador pueda publicar su racha en una red social con dos gestos.
- Que la imagen se reconozca como de este juego sin leer nada.
- Que la cuadrícula sea una forma, también con rachas largas.
- Que la imagen funcione sin conexión y sin pedirle nada a nadie de fuera.

## No objetivos

- **No se toca lo que ya funciona en WhatsApp.** El botón de texto se queda
  exactamente como está, con su enlace y su vista previa.
- **No se vuelve sobre el ADR 0013.** Una vista previa por racha mejoraría el
  chat, que ya está bien, y no haría nada por Instagram, que es el problema.
- No hay formato vertical (1080×1920) en esta entrega. Una cuadrada publicada
  en una Story se ve perfectamente; una vertical publicada en un feed se
  recorta. Si más adelante se echa de menos el formato de Stories, se añade
  como segundo tamaño sobre lo mismo.
- No se publica nada automáticamente ni se habla con ninguna API de ninguna
  red. El juego entrega un fichero; publicarlo lo hace la persona.

## Anti-objetivos

Cosas que harían fracasar esto aunque funcionara:

- **Que la tarjeta destripe el reto.** El reto diario es el mismo para todo el
  mundo ese día. Si la imagen lleva los nombres de los pueblos o sus cifras, el
  que la recibe ya no tiene partida. Esto ya está escrito en
  `src/dominio/compartir.ts` y vale igual aquí.
- **Que el botón de texto deje de funcionar.** Es lo que el dueño del proyecto
  dio por bueno explícitamente.
- Que la imagen salga con otra letra en unos dispositivos y no en otros.
- Que la tarjeta sea un bloque de color donde no se distinga el fallo del
  acierto.

## Restricciones

Heredadas del proyecto, no negociables aquí:

- Sitio estático en GitHub Pages, sin servidor (ADR 0003).
- **Ninguna petición a terceros.** Lo vigila la prueba «la promesa de no
  llamar a terceros», en `src/ui/AvisoLegal.test.tsx`. La tarjeta no llama a
  nadie, pero conviene saber que la guarda existe.
- Nada de dependencias nuevas en `package.json`. Cada una se paga en cada
  `npm ci`.
- Todo el código, los comentarios y los commits, en castellano.
- Todo texto a **4,5:1** como mínimo (ADR 0012, más estricto que la norma); las
  formas, a 3:1 (WCAG 1.4.11).
- Los colores salen de `src/ui/paleta.ts`. Un hex suelto no pasa por la medida
  de contraste.
- La letra es Fraunces, que ya viaja en el paquete. Es **una sola cara**:
  subconjunto latino, peso 600, declarada a mano en `src/estilos.css`. No hay
  negrita ni ningún otro peso sin añadir un `.woff2` más a cada despliegue.

## Enfoques considerados

**1. Dibujar en el navegador con canvas.** El juego pinta la tarjeta en un
`<canvas>`, la exporta a PNG y se la pasa a `navigator.share`. Sin servidor,
sin dependencias, sin conexión. La maquetación se escribe como órdenes de
dibujo, que es más pesado de afinar que CSS. **Elegido.**

**2. Componer un SVG y rasterizarlo.** Maquetar es más cómodo y se
reaprovecharía el dibujo de la marca. El problema es la letra: una fuente
dentro de un SVG que luego se convierte a imagen no se carga desde la página.
O se mete el `.woff2` entero en base64 en cada imagen, o se pre-cocinan los
glifos a curvas como se hizo con la vista previa. Más maquinaria para el mismo
resultado. Descartado.

**3. Una pantalla hecha para capturar.** Una vista limpia, sin botones, y que
el jugador haga captura. Cuesta casi cero, pero la captura se lleva la barra
del navegador y la proporción que toque, y le pasa el trabajo al jugador.
Descartado.

Lo eligió el dueño del proyecto tras verlas planteadas.

## Lo decidido

### El formato y el tono

**1080×1080, fondo claro.** Elegido por el dueño del proyecto sobre una
maqueta a tamaño real, frente a una versión de fondo verde.

Al medir las dos salió algo que decidió el asunto: sobre el verde `bosque`, el
rojo `teja` de los fallos queda a **1,16:1**, es decir, invisible. Y no se
arregla cambiando el rojo: cualquier rojo lo bastante claro para despegarse del
verde acaba con la misma luminosidad que el verde medio de los aciertos, y
entonces los dos cuadrados se vuelven el mismo tono. Sobre `hueso`, en cambio,
la paleta ya sirve tal cual:

| | sobre `hueso` |
|---|---|
| acierto, en `bosque` | 8,69:1 |
| fallo, en `teja` | 7,46:1 |

La versión clara **no necesita ningún color nuevo**. La verde habría exigido
añadir uno a la paleta y justificarlo, como costó `musgo`.

### El marco

`hueso` es casi blanco y el feed de Instagram también, así que la tarjeta se
quedaría sin bordes, flotando. Lleva **un marco de `bosque` de unos 24 px**
alrededor: la tarjeta sigue siendo clara, queda recortada contra cualquier
fondo y el verde de la marca aparece igualmente.

Esto es una propuesta de quien escribe el diseño, no una decisión del dueño;
se mencionó y no se objetó.

### Lo que lleva la tarjeta

De arriba abajo, centrado:

1. La marca, la baldosa entera con su fondo verde y sus esquinas redondeadas,
   como en la pantalla de inicio (sobre fondo claro, los campanarios sueltos no
   se verían: la torre alta es `hueso`).
2. **Pueblo contra pueblo**, en Fraunces.
3. La fecha legible en el reto diario; «Modo libre» en el otro.
4. La racha, en una cifra muy grande, y debajo «de racha».
5. La cuadrícula.
6. La dirección del juego, pequeña, abajo.

**No lleva** nombres de pueblos ni cifras de población, por el anti-objetivo de
arriba.

**Todo va en Fraunces**, la única cara que el juego lleva, peso 600. Elegido
por el dueño del proyecto.

La alternativa era añadir una sans para los textos pequeños, que se leen mejor
en una letra sin remates. Se descartó por lo que cuesta: un `.woff2` más en
cada despliegue, en un proyecto que ni siquiera importa el CSS del paquete de
la fuente para no publicar un `.woff` de respaldo que nadie pide.

Esto no es un detalle de acabado. La maqueta que se enseñó llevaba el nombre y
la cifra en Fraunces, pero la fecha, el «de racha» y la dirección en la letra
del sistema. En una página eso no se nota; **horneado en un PNG sí**, porque
esa letra es distinta en iPhone, en Android y en escritorio, y la misma tarjeta
saldría con tres caras según quién la genere. Es el anti-objetivo de arriba,
ocurriendo por omisión.

Las medidas de partida, tomadas de la maqueta, que está hecha a tamaño real:
marca 150, nombre 54, fecha 30, cifra 300, «de racha» 40, cuadrados de 58 con
14 de separación, dirección 30. **Los cuerpos pequeños habrá que subirlos**: se
eligieron con una sans y Fraunces se lee peor a ese tamaño. Afinarlas midiendo
el PNG es trabajo de quien lo construya; si aun así la fecha y la dirección no
se leen, se suben de cuerpo antes que meter una fuente.

### La cuadrícula

Tantos cuadrados de acierto como diga la racha, y **siempre uno de fallo al
final**, que es la forma que tiene siempre una partida de este juego: se acierta
hasta que se falla.

Eso tiene una consecuencia que conviene aprovechar: **el fallo no se distingue
por el color, se distingue por ser el último.** El color ayuda, pero no es lo
único que lo dice, que es justo lo que pide la WCAG 1.4.1.

Se reparten en filas de diez como mucho, y el bloque entero tiene que caber en
un hueco fijo del centro de la tarjeta. Si no cabe, el lado del cuadrado y la
separación encogen a la vez hasta que quepa. **Cualquier racha de 0 a 999 tiene
que caber y no salirse**, y eso tiene que estar probado; con una racha de 0 la
tarjeta enseña un solo cuadrado rojo.

### Los dos botones

Elegido por el dueño del proyecto:

- **«Compartir la racha»** se queda exactamente como está hoy: texto y enlace.
- Debajo, **un segundo botón** que pasa el PNG al menú del sistema.

Son dos intenciones distintas, pegar en un chat y publicar en un perfil. Un
solo botón que mandara las dos cosas juntas es más limpio en pantalla, pero hay
destinos que, al recibir un fichero, se comen el texto y con él el enlace; no
se puede comprobar desde aquí y arriesga lo que ya funciona.

Si el navegador no sabe compartir ficheros, el botón **descarga la imagen** y
lo dice, con el mismo aviso `aria-live` que ya usa el botón de texto.

### Cómo se reparte el código

El dibujo se parte en dos, y esta es la decisión técnica que más consecuencias
tiene:

- **Una función pura que calcula la maqueta**, en `src/dominio/`, al lado de
  `compartir.ts`. Recibe el resultado y devuelve una lista de órdenes
  —rectángulos, textos e imágenes, cada uno con su posición, su tamaño y su
  color de la paleta—. No toca el DOM.
- **Un pintor delgado**, en `src/ui/`, que recorre esa lista y la aplica a un
  `<canvas>`.

Se hace así porque **jsdom no tiene canvas de verdad**, y la alternativa sería
meter el paquete `canvas`, que es una dependencia nativa pesada: exactamente lo
que este proyecto no hace. Con el reparto, toda la maqueta se prueba sin
canvas: que el fallo va el último, que la cuadrícula encaja con cualquier
racha, que nada se sale de los 1080, que no aparece ningún nombre de pueblo.

Y hay una ventaja que no es menor: **la lista de órdenes lleva los colores**,
así que el contraste de la tarjeta se puede medir, en vez de quedarse sin medir
por estar dentro de una imagen. Eso es justamente lo que falló en la vista
previa, donde el texto se publicó un tiempo a 3,64:1 porque ninguna prueba
miraba dentro de un PNG.

Conviene no exagerar lo que se reaprovecha: de `src/pruebas/contraste.ts` sirven
`contraste()` y `MINIMO_AA`, nada más. `informeDeContraste` y `colorDeClase`
recorren un árbol del DOM leyendo clases de Tailwind, y aquí no hay ni una cosa
ni la otra. **La comprobación de la tarjeta hay que escribirla.** Es corta,
porque dentro del marco la tarjeta tiene un solo fondo: todo lo que se pinta se
mide contra `hueso`.

### El gesto en iOS

Safari exige que `navigator.share` se llame dentro del gesto que lo provocó. Si
el manejador del clic espera a `canvas.toBlob`, se sale del gesto y la llamada
falla. **La imagen se prepara antes**, al mostrarse la pantalla de resumen, de
modo que al pulsar el fichero ya esté hecho.

Hay que esperar a `document.fonts.ready` antes de dibujar, o el canvas pinta el
nombre con la letra de respaldo y nadie se entera, porque lo que se publica es
el PNG y el PNG ya está hecho. Ese fallo ya ocurrió en este repositorio, con la
vista previa.

### Cómo llega la marca al canvas

El dibujo de los campanarios ya está escrito dos veces a propósito —en
`marca/icono.svg` y en `src/ui/Marca.tsx`— y hay una prueba en
`src/marca.test.ts` que compara su geometría y da rojo si se separan. **No se
escribe una tercera vez.** El canvas no lleva órdenes de polígono.

En su lugar, el pintor importa `marca/icono.svg` como texto con `?raw`, que
Vite empaqueta en el build: no hay petición de red, hay una sola fuente del
dibujo y la guarda que ya existe la sigue cubriendo. De ese texto sale una
imagen que se dibuja con `drawImage`.

La maqueta pura no sabe nada de esto: emite una orden de tipo marca con su
posición y su tamaño, y el pintor se las arregla.

### Cómo viajan los colores

Las órdenes llevan **claves de la paleta** (`"bosque"`, `"teja"`), no hex. El
pintor las resuelve contra `src/ui/paleta.ts` al dibujar.

Así la maqueta no importa nada de `src/ui/`, que sería la primera vez que
`dominio` dependiera de la interfaz, y además un hex suelto deja de ser
posible: una clave que no exista no compila.

### Cuándo el botón no está listo

La imagen se prepara al mostrarse la pantalla de resumen, así que hay un rato
en el que no existe todavía, y hay entornos donde no va a existir nunca:
**jsdom no implementa `getContext` ni `toBlob`**, y la pantalla de resumen se
pinta más de una docena de veces en las pruebas.

- Mientras se prepara, el botón está **deshabilitado**, y la línea `aria-live`
  que ya existe dice que se está preparando.
- Donde el navegador no tenga canvas, **el botón no aparece**. Un botón que no
  hace nada es peor que un botón que no está, y así las pruebas de la pantalla
  de resumen no tienen que fingir un canvas.

### Qué garantiza de verdad la prueba de que nada se sale

Una función pura no puede medir texto: no hay `measureText` en jsdom ni va a
entrar una librería de métricas. Así que la garantía hay que decirla con
precisión, o es mentira:

- **Automático**, para cualquier racha de 0 a 999: la cuadrícula cabe en su
  hueco y no se sale. Es aritmética y se prueba entera.
- **Medido una vez, a mano**: que el nombre, la fecha y la cifra de cuatro
  dígitos caben. Son cadenas fijas o casi, y se comprueban sobre el PNG de
  verdad, no sobre una estimación.

### Lo que se comparte

Solo el fichero. Sin texto y sin enlace: la dirección ya va escrita en la
tarjeta, y es lo que se lee en una red social donde un enlace no se pulsa.

## Lo que queda a quien lo construya

- Las medidas finales, afinadas midiendo los píxeles del PNG y no a ojo, como
  se hizo con la vista previa. Esa medición es **fuera del repositorio**: un
  script de usar y tirar que lee el PNG, como el que se usó entonces. No es
  como `marca/GENERAR.md`, que existe porque allí los artefactos se comprometen;
  aquí la imagen se genera en el navegador de cada jugador y no hay nada que
  comprometer ni receta que dejar escrita.
- La fórmula exacta con la que encogen los cuadrados, y el tope a partir del
  cual deja de tener sentido dibujarlos.
- Cómo se llama el fichero que se comparte.
- El texto exacto de los dos botones y de los avisos.
- Dónde vive el pintor y cómo se le pasa el canvas.
- Si la pantalla de resumen enseña o no una miniatura antes de compartir. Quien
  escribe esto se inclina por que no: el menú del sistema ya enseña la imagen.

## Después

Esta decisión lleva un ADR, como las de su peso en este repositorio: por qué la
tarjeta es una imagen generada en el navegador y no una vista previa por racha,
y por qué son dos botones y no uno.
