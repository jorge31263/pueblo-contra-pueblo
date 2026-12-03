import iconoSvg from "../../marca/icono.svg?raw";
import { maquetaTarjeta, LADO, TAMANO_MAYOR, type Orden } from "../dominio/tarjeta.js";
import { PALETA } from "./paleta.js";
import type { Resultado } from "../dominio/compartir.js";

/**
 * Vuelca la maqueta de `src/dominio/tarjeta.ts` en un canvas y devuelve el
 * PNG. Aquí no se decide nada: las posiciones, los tamaños y los colores
 * vienen dados, y este fichero solo sabe de `CanvasRenderingContext2D`.
 *
 * El dibujo de la marca sale de `marca/icono.svg` importado como texto, que
 * Vite empaqueta en el build. No hay petición de red —el juego no llama a
 * nadie— y sobre todo no hay una tercera copia del dibujo: `src/marca.test.ts`
 * ya compara ese fichero con `Marca.tsx` y da rojo si se separan.
 */

/**
 * jsdom no implementa `getContext` ni `toBlob`, y navegadores muy viejos
 * tampoco. Quien pregunte puede decidir no enseñar el botón, que es mejor que
 * enseñar uno que no hace nada.
 */
export function hayCanvas(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return canvas.getContext("2d") !== null && typeof canvas.toBlob === "function";
  } catch {
    return false;
  }
}

/**
 * Fraunces, cargada de verdad.
 *
 * `fonts.ready` sola no basta: se cumple cuando no queda ninguna carga
 * pendiente, y si el `.woff2` no llega no queda ninguna. El PNG saldría en
 * Georgia, cuyas cifras bajan de la línea de base y a 300 px se meten dentro
 * de «de racha». Así que se pide la cara por su nombre, que además dispara su
 * carga si nadie la había pedido todavía.
 *
 * Se espera también a `ready`, por si la cara estaba ya a medio cargar.
 */
async function fuentesListas(): Promise<void> {
  const fuentes = document.fonts;
  if (fuentes === undefined) return;
  // `load` rechaza si la cara no existe; eso no es motivo para no dar tarjeta.
  await fuentes.load?.(`600 ${TAMANO_MAYOR}px Fraunces`).catch(() => []);
  await fuentes.ready;
}

/** El icono como imagen, a partir del SVG empaquetado. */
async function imagenDeLaMarca(): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(new Blob([iconoSvg], { type: "image/svg+xml" }));
  try {
    const imagen = new Image();
    await new Promise<void>((listo, falla) => {
      imagen.onload = () => listo();
      imagen.onerror = () => falla(new Error("no se pudo leer el icono de la marca"));
      imagen.src = url;
    });
    return imagen;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function pintar(ctx: CanvasRenderingContext2D, orden: Orden, marca: HTMLImageElement): void {
  if (orden.tipo === "marca") {
    ctx.drawImage(marca, orden.x, orden.y, orden.lado, orden.lado);
    return;
  }

  const color = orden.tipo === "fondo" || orden.tipo === "marco" || orden.tipo === "cuadro" || orden.tipo === "texto"
    ? PALETA[orden.color]
    : "";

  if (orden.tipo === "fondo") {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, LADO, LADO);
  } else if (orden.tipo === "marco") {
    // Trazado por el centro de la línea, que es donde `strokeRect` la pinta.
    ctx.strokeStyle = color;
    ctx.lineWidth = orden.grosor;
    ctx.strokeRect(orden.grosor / 2, orden.grosor / 2, LADO - orden.grosor, LADO - orden.grosor);
  } else if (orden.tipo === "cuadro") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(orden.x, orden.y, orden.lado, orden.lado, orden.radio);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    // Fraunces 600, la única cara que el juego lleva. Georgia es el respaldo
    // que ya usa la página mientras carga.
    ctx.font = `600 ${orden.tamano}px Fraunces, Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(orden.texto, orden.centroX, orden.yBase);
  }
}

/**
 * El PNG de la tarjeta.
 *
 * Espera a las fuentes ANTES de tocar el canvas: dibujar antes deja el nombre
 * pintado en Georgia dentro de un PNG que ya nadie vuelve a mirar.
 */
export async function tarjetaPng(resultado: Resultado): Promise<Blob> {
  await fuentesListas();
  const marca = await imagenDeLaMarca();

  const canvas = document.createElement("canvas");
  canvas.width = LADO;
  canvas.height = LADO;
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("este navegador no sabe dibujar la tarjeta");

  for (const orden of maquetaTarjeta(resultado)) pintar(ctx, orden, marca);

  return new Promise((listo, falla) => {
    canvas.toBlob(
      (blob) => (blob === null ? falla(new Error("el canvas no devolvió la imagen")) : listo(blob)),
      "image/png",
    );
  });
}
