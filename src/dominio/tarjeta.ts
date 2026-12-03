import { fechaLarga } from "./semilla.js";
import { ENLACES } from "../enlaces.js";
import { PALETA } from "../ui/paleta.js";
import type { Resultado } from "./compartir.js";

/**
 * La maqueta de la imagen que se publica en redes, como una lista de órdenes
 * de dibujo. Aquí no hay canvas: esto son números y colores, y por eso se
 * puede probar entero, incluido su contraste.
 *
 * El pintor de `src/ui/pintarTarjeta.ts` es quien las vuelca. El reparto
 * existe porque jsdom no tiene canvas de verdad y la alternativa era meter el
 * paquete `canvas`, una dependencia nativa pesada.
 *
 * Importa `PALETA`, que vive en `src/ui/`. Es la primera vez que `dominio`
 * mira hacia la interfaz y es a propósito: `paleta.ts` es un objeto de datos
 * sin React, `src/pruebas/contraste.ts` ya lo importa desde fuera, y hacer
 * gimnasia de tipos para salvar una separación que nada comprueba habría sido
 * peor que cruzarla con los ojos abiertos.
 */

/** El lado de la imagen. Cuadrada, que es lo que el feed de una red no recorta. */
export const LADO = 1080;

/**
 * El marco verde. `hueso` es casi blanco y el fondo de un feed también, así
 * que sin él la tarjeta flotaría sin bordes.
 */
export const MARCO = 24;

/**
 * Pasados estos cuadrados se deja de dibujarlos. Más abajo dejan de ser una
 * forma y son polvo, y la forma era la única razón de pintarlos: la cifra ya
 * dice el número.
 */
export const TOPE_CUADRADOS = 150;

/** Como mucho diez por fila, que es lo que hace que una racha larga tenga silueta. */
const COLUMNAS = 10;

/** El hueco donde cabe la cuadrícula, centrado. Fijo: así la tarjeta no baila con la racha. */
const REJILLA = { ancho: 760, alto: 260, y: 703 } as const;

/** De la maqueta a tamaño real. Los cuadrados encogen desde aquí si hace falta. */
const CUADRO = { lado: 58, hueco: 14 } as const;

const CENTRO = LADO / 2;

/**
 * El cuerpo más grande de la tarjeta. El pintor lo usa para pedirle a
 * Fraunces esa cara antes de dibujar: pedir un tamaño concreto es la única
 * forma de saber que la letra está, y no solo que no queda nada pendiente.
 */
export const TAMANO_MAYOR = 300;

export type ClaveColor = keyof typeof PALETA;

export type Orden =
  | { tipo: "fondo"; color: ClaveColor }
  | { tipo: "marco"; color: ClaveColor; grosor: number }
  | { tipo: "cuadro"; x: number; y: number; lado: number; radio: number; color: ClaveColor }
  | { tipo: "texto"; texto: string; centroX: number; yBase: number; tamano: number; color: ClaveColor }
  | { tipo: "marca"; x: number; y: number; lado: number };

/**
 * La dirección sin protocolo ni barra final. Sale de `ENLACES` y no escrita a
 * mano: el juego ya se mudó de dominio una vez, y una copia más es una que se
 * queda vieja el día siguiente.
 */
const DIRECCION = ENLACES.sitio.replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * Los cuadrados de una partida: uno por acierto y **siempre uno de fallo al
 * final**, porque así acaban todas. Eso tiene una consecuencia que vale más
 * que el color: el fallo se reconoce por ser el último, no por ser rojo, que
 * es lo que pide la WCAG 1.4.1.
 */
function rejilla(racha: number): Orden[] {
  const total = racha + 1;
  if (total > TOPE_CUADRADOS) return [];

  const columnas = Math.min(total, COLUMNAS);
  const filas = Math.ceil(total / COLUMNAS);

  // Encogen el lado y el hueco a la vez, para que la proporción no cambie.
  const anchoNecesario = columnas * CUADRO.lado + (columnas - 1) * CUADRO.hueco;
  const altoNecesario = filas * CUADRO.lado + (filas - 1) * CUADRO.hueco;
  const escala = Math.min(1, REJILLA.ancho / anchoNecesario, REJILLA.alto / altoNecesario);
  const lado = CUADRO.lado * escala;
  const hueco = CUADRO.hueco * escala;

  /*
   * El hueco es fijo para que la tarjeta no baile con la racha, pero la
   * cuadrícula se centra dentro de él: colgada de arriba dejaba 230 px de
   * nada debajo en la racha corta, que es la normal.
   */
  const arriba = REJILLA.y + (REJILLA.alto - (filas * lado + (filas - 1) * hueco)) / 2;

  return Array.from({ length: total }, (_, indice) => {
    const fila = Math.floor(indice / COLUMNAS);
    const columna = indice % COLUMNAS;
    // Cada fila se centra sola: la última suele ir incompleta.
    const enLaFila = Math.min(COLUMNAS, total - fila * COLUMNAS);
    const anchoFila = enLaFila * lado + (enLaFila - 1) * hueco;
    return {
      tipo: "cuadro",
      x: CENTRO - anchoFila / 2 + columna * (lado + hueco),
      y: arriba + fila * (lado + hueco),
      lado,
      radio: lado * 0.24,
      color: indice === total - 1 ? "teja" : "bosque",
    };
  });
}

/**
 * Las medidas salen de una maqueta hecha a tamaño real. Las `yBase` son líneas
 * de base, que es lo que un canvas espera.
 */
export function maquetaTarjeta({ racha, semilla, modo }: Resultado): Orden[] {
  return [
    { tipo: "fondo", color: "hueso" },
    { tipo: "marco", color: "bosque", grosor: MARCO },
    { tipo: "marca", x: CENTRO - 75, y: 116, lado: 150 },
    { tipo: "texto", texto: "Pueblo contra pueblo", centroX: CENTRO, yBase: 332, tamano: 54, color: "tinta" },
    {
      tipo: "texto",
      texto: modo === "diario" ? fechaLarga(semilla) : "Modo libre",
      centroX: CENTRO,
      yBase: 378,
      tamano: 34,
      color: "apagado",
    },
    { tipo: "texto", texto: String(racha), centroX: CENTRO, yBase: 619, tamano: TAMANO_MAYOR, color: "bosque" },
    { tipo: "texto", texto: "de racha", centroX: CENTRO, yBase: 668, tamano: 44, color: "suave" },
    ...rejilla(racha),
    { tipo: "texto", texto: DIRECCION, centroX: CENTRO, yBase: 1014, tamano: 34, color: "apagado" },
  ];
}
