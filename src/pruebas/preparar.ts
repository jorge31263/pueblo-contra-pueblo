import "@testing-library/jest-dom/vitest";

/**
 * Dos cosas que el navegador hace y jsdom no: dar un contexto de canvas y
 * navegar. El juego pregunta por el canvas a propósito —`hayCanvas()`, para
 * que el botón de la imagen no aparezca donde no puede funcionar— y guarda el
 * fichero pulsando un `<a download>`, que es como se guarda algo sin servidor.
 * Los dos avisos salen en cada ejecución y son exactamente lo que se espera.
 *
 * Se silencian **solo** esos dos mensajes. Lo demás que vaya a `console.error`
 * sigue saliendo: una salida sucia esconde los fallos de verdad, pero una
 * salida con ruido conocido enseña a no mirarla, que es peor.
 */
const CONOCIDOS = ["Not implemented: HTMLCanvasElement", "Not implemented: navigation"];

const original = console.error;
console.error = (...argumentos: unknown[]) => {
  const primero = argumentos[0];
  const mensaje = primero instanceof Error ? primero.message : String(primero ?? "");
  if (CONOCIDOS.some((conocido) => mensaje.includes(conocido))) return;
  original(...argumentos);
};
