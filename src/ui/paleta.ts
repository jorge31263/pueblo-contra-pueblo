/**
 * Los colores del juego, en un solo sitio. De aquí los lee la configuración de
 * Tailwind, que genera las clases, y `colorDeClase`, que las mide contra el
 * mínimo de contraste. Un color que se escribiera suelto en un componente no
 * pasaría por la prueba: se daría por bueno sin medirse.
 *
 * Los hex van en minúscula porque es como los devuelve la paleta de Tailwind,
 * y las dos acaban comparándose en la misma prueba.
 */
export const PALETA = {
  /**
   * El fondo de la página: un gris azulado muy pálido, de papel de impresión.
   * No es un off-white cálido a propósito; ese tono lo rechaza el detector de
   * anti-patrones que corre al publicar, y con razón.
   */
  hueso: "#f2f4f6",
  /** Las tarjetas y las hojas de los paneles, un escalón por encima del fondo. */
  papel: "#ffffff",
  /** Titulares, nombres de pueblo, cifras de racha. */
  tinta: "#2a2521",
  /** Texto corrido, y la cifra del pueblo que pierde la ronda. */
  suave: "#5f574b",
  /** Provincias, metadatos y el pie: lo que se lee después de todo lo demás. */
  apagado: "#6e6557",
  /** El acento: botón principal y cifra ganadora. Pariente del verde del icono. */
  bosque: "#1f4d3f",
  /** El fondo de la tarjeta que gana, apenas teñido. */
  brote: "#dcebe2",
  /** El fallo y el aviso de que queda poco tiempo. */
  teja: "#8c2f28",
  /** El fondo del aviso de reto ya jugado. */
  aviso: "#e7eef6",
  /** Bordes y separadores. No es color de texto: no se mide. */
  linea: "#d9dee4",
} as const;
