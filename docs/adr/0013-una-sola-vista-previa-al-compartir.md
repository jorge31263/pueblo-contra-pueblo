# Una sola vista previa al compartir, no una por racha

Al terminar una partida, el juego ofrece compartirla y escribe un mensaje así:

```
Pueblo contra pueblo · 3 de diciembre de 2026
Racha 3 🟩×3 🟥
¿Me ganas? https://jorge31263.github.io/pueblo-contra-pueblo/
```

Debajo de ese enlace, WhatsApp, Telegram, Twitter o Slack dibujan una vista
previa con imagen, título y descripción. La pregunta era si esa imagen podía
llevar la racha de la partida, como el texto.

La respuesta es que sí, pero no como parece, y que no compensa.

## Por qué no sale sola

La vista previa no la dibuja el juego: la dibuja el chat, que va al servidor y
lee el HTML. Aquí no hay servidor —el juego es una web estática en GitHub
Pages (ADR 0003)—, así que no hay nadie que pueda fabricar una imagen distinta
para cada jugador.

Y aunque lo hubiera, **el `#libre=abc123` del enlace nunca llega al
servidor**: el navegador no envía el fragmento. Ni sabiendo hacerlo se sabría
qué racha pintar.

## La alternativa que sí funcionaba

Dejar hechas de antemano veintiuna páginas, `/r/0/` hasta `/r/20/`, cada una
con su imagen y sus etiquetas, y que el enlace compartido apunte ahí y rebote
al juego. Es viable sin servidor y las imágenes se generan una vez.

Se descartó por tres cosas, en este orden:

1. **Duplica el dato.** «Racha 3» ya está escrito en el mensaje, dos
   centímetros más arriba en la misma burbuja, y ahí lo dice mejor, porque
   lleva los cuadraditos 🟩×3 🟥 que se entienden sin leer. La imagen pone la
   cara; el texto, el resultado. Cada uno hace un trabajo.
2. **El enlace deja de abrir el juego.** Pasa a abrir una página puente que
   rebota, con su parpadeo en una conexión mala.
3. **El techo.** El modo libre no tiene límite de racha, así que a partir de
   veinte habría que volver igualmente a la imagen fija. Un caso especial que
   solo ven los que mejor juegan.

## Lo que queda

Una sola imagen, `public/vistaprevia-1.png`, igual para todo el mundo, con la
marca y el nombre. El `-1` del nombre es deliberado: los chats guardan la
imagen por su dirección y no la vuelven a pedir, así que un rediseño futuro
necesita un nombre nuevo o no llegará a nadie. Ver `marca/GENERAR.md`.
