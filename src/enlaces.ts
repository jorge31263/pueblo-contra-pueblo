/**
 * Las URL del repositorio en un solo sitio. Estaban repetidas en el pie, en el
 * aviso legal y en el panel de datos, y una URL copiada en cuatro sitios es
 * una que se queda vieja en tres.
 */
const REPOSITORIO = "https://github.com/jorge31263/pueblo-contra-pueblo";

export const ENLACES = {
  repositorio: REPOSITORIO,
  issues: `${REPOSITORIO}/issues`,
  // HEAD y no main: si algún día la rama se llama de otra forma, GitHub lo
  // resuelve igual y el enlace sigue llevando al fichero.
  licencia: `${REPOSITORIO}/blob/HEAD/LICENSE`,
} as const;
