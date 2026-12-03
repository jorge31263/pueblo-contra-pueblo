import "@testing-library/jest-dom/vitest";

/**
 * jsdom no implementa el canvas y avisa por consola cada vez que alguien le
 * pide un contexto. Preguntárselo es justo lo que hace `hayCanvas()`, para que
 * el botón de la imagen no aparezca donde no puede funcionar, así que el aviso
 * sale en cada ejecución y es exactamente lo que se espera que pase.
 *
 * Se silencia **solo** ese mensaje. Lo demás que vaya a `console.error` sigue
 * saliendo: una salida sucia esconde los fallos de verdad, pero una salida con
 * ruido conocido enseña a no mirarla, que es peor.
 */
const original = console.error;
console.error = (...argumentos: unknown[]) => {
  const primero = argumentos[0];
  const mensaje = primero instanceof Error ? primero.message : String(primero ?? "");
  if (mensaje.includes("Not implemented: HTMLCanvasElement")) return;
  original(...argumentos);
};
