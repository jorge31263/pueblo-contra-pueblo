# El juego vive en pueblocontrapueblo.es

Hasta ahora el juego se servía en `jorge31263.github.io/pueblo-contra-pueblo/`,
que es la dirección que GitHub Pages regala con el repositorio. Ahora se sirve
en un dominio propio, comprado para esto.

El motivo no es técnico. El juego se comparte por chat: lo que se ve debajo de
la racha es la dirección, y `pueblocontrapueblo.es` dice qué hay al otro lado.
La otra no lo dice, y además delata que es el repositorio de alguien.

## Qué cambia por dentro

Casi nada. Todo el sitio va en relativo (`base: "./"` en `vite.config.ts`), así
que servirlo en la raíz de un dominio en vez de en una subcarpeta no obliga a
cambiar ni una ruta. Lo único escrito en absoluto son las tres etiquetas que
leen los chats y el enlace del README, y todas salen de `ENLACES.sitio` o están
atadas a él por pruebas.

El fichero `public/CNAME` es lo que hace que GitHub sirva el juego en el
dominio. Una prueba comprueba que dice el mismo dominio que `ENLACES.sitio`:
cambiar uno sin el otro dejaría las etiquetas apuntando a una casa vacía.

El DNS vive en Hostinger, que es donde se compró el dominio. El dominio pelado
no puede ser un CNAME, así que lleva las cuatro IPv4 y las cuatro IPv6 de
GitHub Pages escritas a mano; `www` sí es un CNAME a `jorge31263.github.io` y
GitHub lo redirige solo al dominio sin www. Si GitHub cambiara esas IPs algún
día, hay que editarlas aquí: es el precio de usar el dominio pelado, y se
asume porque la dirección corta es justo lo que se buscaba.

Los registros de correo que venían de fábrica (`SPF` con `-all`, `DMARC` con
`p=reject` y un `MX` vacío) se quedan como están. Dicen que de este dominio no
sale correo, que es verdad, y evitan que alguien mande spam haciéndose pasar
por él.

## Lo que cuesta

**Las rachas guardadas se pierden.** El almacenamiento local va por dominio, y
`jorge31263.github.io` y `pueblocontrapueblo.es` son dominios distintos: quien
ya había jugado aparece con cero la primera vez que entra por el nombre nuevo.
No hay forma de llevárselas, porque ningún sitio puede leer el almacenamiento
de otro, que es precisamente lo que protege a todo el mundo de todo el mundo.

Se asume porque el coste es de una vez, afecta a un puñado de personas y lo que
se pierde son dos números. Y porque cuanto más tarde se cambiara de casa, más
gente lo pagaría.

La dirección vieja no se rompe: GitHub redirige `jorge31263.github.io/
pueblo-contra-pueblo/` al dominio nuevo, así que los enlaces ya compartidos
siguen abriendo el juego.
