/**
 * Las URL del repositorio en un solo sitio. Estaban repetidas en el pie, en el
 * aviso legal y en el panel de datos, y una URL copiada en cuatro sitios es
 * una que se queda vieja en tres.
 */
const REPOSITORIO = "https://github.com/jorge31263/pueblo-contra-pueblo";

/**
 * Cómo se presenta el juego a quien no lo conoce. Es lo que lee quien recibe
 * una racha por un chat y no sabe de qué le hablan, así que promete una
 * partida y no una lista de datos.
 *
 * Está escrita en cuatro sitios que no pueden importar nada de aquí —el SVG de
 * la vista previa, el `index.html`, el manifiesto y el `package.json`—, así
 * que lo que los mantiene juntos son las pruebas, no el compilador.
 *
 * El quinto es la pantalla de inicio, de donde salió la redacción. Esa sí
 * importa esta constante, que es la única manera de que no se separe sola.
 */
export const DESCRIPCION =
  "Dos pueblos, una pregunta. Acierta cuál gana y encadena la racha más larga que puedas.";

export const ENLACES = {
  /**
   * Dónde vive el juego publicado. Con barra final, que es como responde
   * GitHub Pages a la raíz del proyecto.
   *
   * Todo lo demás en este repositorio va en relativo (`base: "./"` en
   * `vite.config.ts`), pero las etiquetas que leen los chats no pueden: un
   * rastreador no tiene desde dónde resolver una ruta relativa.
   */
  sitio: "https://jorge31263.github.io/pueblo-contra-pueblo/",
  repositorio: REPOSITORIO,
  issues: `${REPOSITORIO}/issues`,
  // HEAD y no main: si algún día la rama se llama de otra forma, GitHub lo
  // resuelve igual y el enlace sigue llevando al fichero.
  licencia: `${REPOSITORIO}/blob/HEAD/LICENSE`,
} as const;
