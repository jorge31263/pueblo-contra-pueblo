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
  /**
   * El verde medio de la marca: la torre baja del icono y el suelo que une las
   * dos. Es color de marca, no de interfaz.
   *
   * Se mide contra `bosque`, que es el fondo del icono, y da 3,64:1. Ese es el
   * mínimo que la WCAG 2.1 (1.4.11) pide para una forma, y aquí hace falta de
   * verdad: a 16 px la silueta de la torre es lo único que distingue el icono
   * de un cuadrado verde.
   *
   * **No vale como color de letra.** 3,64:1 se queda lejos del 4,5:1 que este
   * proyecto exige a todo texto (ADR 0012), así que `text-musgo` está
   * prohibido y hay una prueba que lo comprueba.
   */
  musgo: "#7fa89a",
} as const;
