# La racha se publica como imagen, no solo como enlace

El botón de compartir manda un texto con la racha y la dirección. En un chat
eso funciona: WhatsApp lo pega tal cual, pinta la vista previa del enlace y
quien lo recibe puede pulsarlo. En Instagram o en X no funciona nada de eso.
Allí no se pega un enlace que alguien vaya a pulsar —no es pulsable en un pie
de foto, y en una historia hay que ponerlo aparte—, y lo que circula son
imágenes. Una racha compartida ahí no se veía.

Así que la racha se dibuja: una imagen cuadrada de 1080x1080 con la marca, la
cifra, la cuadrícula de la partida y la dirección escrita dentro.

## Por qué no una vista previa por racha

El [ADR 0013](./0013-una-sola-vista-previa-al-compartir.md) dice que hay una
sola vista previa para todo el juego, y sigue en pie. Trata de otra cosa: de la
imagen que los chats sacan **del enlace**, que se guarda en caché por URL y que
habría obligado a generar una URL distinta por racha en un sitio sin servidor.
Nada de eso aplica aquí. Esta imagen no sale de ninguna URL: la dibuja el
navegador en el momento, con un canvas, y se manda como fichero.

## Por qué en el navegador

El juego no llama a nadie —no hay servidor, no hay peticiones a terceros, y
hay una prueba que lo vigila—, así que generar la imagen fuera estaba
descartado desde el principio. El canvas ya está en todos los navegadores que
el juego soporta, no añade ni una dependencia y no manda la racha a ninguna
parte.

Tiene un reparto dentro: `src/dominio/tarjeta.ts` decide dónde va cada cosa y
devuelve una lista de órdenes de dibujo, y `src/ui/pintarTarjeta.ts` las vuelca
en el canvas sin decidir nada. No es purismo. jsdom no tiene canvas, y meter el
paquete `canvas` para las pruebas habría traído una dependencia nativa pesada;
con el reparto, el contraste de la imagen **se mide en las pruebas**, que es
justo lo que no se estaba haciendo el día que la frase de la vista previa salió
a 3,64:1 sin que nadie se enterara.

## Por qué dos botones y no uno

Pegar en un chat y publicar en un perfil son dos intenciones distintas, y el
botón de texto es el que usa casi todo el mundo. Fundirlos en uno obligaba a
elegir por el jugador.

Mandar las dos cosas juntas tampoco vale: hay destinos que al recibir un
fichero se comen el texto, y con él el enlace. Por eso el botón de la imagen
manda **solo** el fichero, y la dirección va escrita dentro de la tarjeta.

La imagen se prepara al abrirse el resumen, no al pulsar. Safari exige que
`navigator.share` se llame dentro del gesto que lo provocó, y esperar al canvas
dentro del manejador se sale del gesto: la llamada falla sin decir por qué.
Donde no hay canvas, el botón no aparece; donde `canShare` no acepta ficheros,
se descarga y se dice en pantalla.

## Por qué fondo claro

Se probó el verde `bosque` de fondo, que es el color de la marca. No se puede:
sobre él, `teja` —el cuadrado del fallo— da 1,16:1, invisible, y no hay dos
colores de la paleta que estén a la vez por encima de 3:1 del verde y entre
sí. Es el mismo callejón sin salida del icono.

Sobre `hueso`, que es el fondo del juego, la paleta entera sale sin tocar nada:

| | sobre `hueso` |
|---|---|
| `tinta` (el título) | 13,75:1 |
| `bosque` (la cifra y los aciertos) | 8,69:1 |
| `teja` (el fallo) | 7,46:1 |
| `suave` («de racha») | 6,45:1 |
| `apagado` (la fecha y la dirección) | 5,20:1 |

Todos por encima del 4,5:1 que pide el
[ADR 0012](./0012-contraste-minimo-de-45-tambien-en-el-texto-grande.md), y hay
una prueba que los vuelve a medir con cada racha. El marco verde de 24 px está
porque `hueso` es casi blanco y el fondo de un feed también: sin él la tarjeta
flotaría sin bordes.

## Lo que cuesta

El último cuadrado siempre es el fallo, porque así acaban todas las partidas.
Eso es lo que lo hace reconocible sin mirar el color, como pide la WCAG 1.4.1;
el rojo solo lo confirma.

Pasados 150 cuadrados se dejan de dibujar y se queda la cifra sola: más abajo
dejan de ser una forma y son polvo, y la forma era la única razón de pintarlos.
En esas rachas la tarjeta tiene un hueco vacío donde iría la cuadrícula. Se
asume: son rachas que no se dan.

Las medidas de la tarjeta salieron de generarla de verdad y leer los píxeles de
tinta, no de mirarla. Así se vio que el título y la fecha se tocaban, y la
cifra y su pie también. Lo vigila una regla que no necesita canvas: una línea
de base nunca está a menos de tres cuartas partes del cuerpo de su letra de la
anterior.
