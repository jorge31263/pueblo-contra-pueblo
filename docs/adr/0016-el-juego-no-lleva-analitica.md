# El juego no lleva analítica

No hay contador de visitas, ni panel de administración, ni forma de saber
cuánta gente juega. Es una decisión, no un olvido, y este ADR existe para que
nadie la deshaga creyendo lo segundo.

## De dónde viene la pregunta

La pregunta natural, una vez publicado el juego, es cuánta gente entra. Lo que
se pensó primero fue una sección de administrador dentro del propio juego.

No se sostiene. El juego es una web estática en GitHub Pages (ADR 0003): no hay
servidor que registre nada, y GitHub no da esos registros. Una pantalla de
administrador no tendría qué enseñar. Y tampoco podría ser privada: cualquier
clave escrita en el código la lee quien abra el inspector del navegador.

Así que la decisión real no era dónde mirar los números, sino si recogerlos.

## Lo que se descartó

- **Un contador sin cookies** (GoatCounter, Umami, Cloudflare Web Analytics).
  Un script pequeño, datos agregados, panel aparte. Es la opción más limpia de
  las que recogen algo.
- **Cloudflare por delante del dominio.** Cuenta las peticiones sin añadir
  ningún script, a cambio de que todo el tráfico pase por ellos.

Las dos funcionan. Las dos cuestan lo mismo, que no es dinero.

## Lo que cuesta, y por qué pesa más

El aviso legal dice hoy: «No hay cuentas, no hay servidor y no hay analítica:
nadie sabe cuánta gente juega ni quién, y eso incluye a quien lo ha hecho». Y
una prueba falla si el HTML o los estilos cargan cualquier cosa de fuera, puesta
justo para que esa frase no se vuelva mentira sin que nadie se entere.

Poner analítica obliga a cambiar las tres cosas: la frase, la prueba y la
realidad. A cambio de un número que no cambiaría ninguna decisión, porque el
juego se comparte por chat y quien entra por un enlace pegado en WhatsApp no
aparece en ninguna estadística de búsqueda.

## Lo que sí hay

Search Console, dado de alta y verificado (ADR 0014). Enseña lo que Google ve:
qué se busca, cuántas veces aparece el juego y cuántas se pincha. Es una parte
pequeña de la verdad y no requiere tocar el juego ni la promesa.

Si algún día esto cambia, el orden es: primero el aviso legal, después la
prueba, y solo entonces el script. Al revés, el juego estaría mintiendo durante
el rato que tarde el commit siguiente.
