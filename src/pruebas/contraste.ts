/**
 * Contraste de texto medido sobre el DOM pintado, para lo que el detector de
 * impeccable no alcanza: escanea URLs, y la pantalla de resumen solo se llega
 * jugando.
 *
 * jsdom no carga la hoja de Tailwind, así que `getComputedStyle` no sabe de
 * qué color es nada. En vez de eso se leen las clases y se resuelven contra la
 * paleta de Tailwind, que es de donde salen los colores de verdad.
 */
import paleta from "tailwindcss/colors";
import { PALETA } from "../ui/paleta.js";

const BLANCO = "#ffffff";
const NEGRO = "#000000";

/** Mínimo de la WCAG 2.1 nivel AA para texto. */
export const MINIMO_AA = 4.5;

/**
 * Mínimo de la WCAG 2.1 (1.4.11) para lo que no son letras: el borde de un
 * control, que es lo único que dice que se puede pulsar. Esto no lo mide
 * `informeDeContraste`, que solo recorre texto; se comprueba a mano donde un
 * botón se queda sin fondo.
 */
export const MINIMO_NO_TEXTO = 3;

type Familia = Record<string, string>;

/** Las tres cosas que un color puede pintar aquí. */
export type Prefijo = "text" | "bg" | "border";

/**
 * `text-slate-500` → `#64748b`. Devuelve null para todo lo que no sea un
 * color: `text-sm`, `text-center` y `text-6xl` también empiezan por `text-`.
 */
export function colorDeClase(clase: string, prefijo: Prefijo): string | null {
  // Un `hover:` o un `focus:` no pintan la pantalla en reposo, que es lo que
  // se mide aquí.
  if (clase.includes(":")) return null;
  if (!clase.startsWith(`${prefijo}-`)) return null;

  const resto = clase.slice(prefijo.length + 1);
  if (resto === "white") return BLANCO;
  if (resto === "black") return NEGRO;

  // La paleta propia va primero y no lleva número, así que no puede chocar con
  // un `slate-500`. Lo que no esté aquí tal cual escrito sigue su camino y
  // acaba devolviendo null, que es lo que hace que un nombre mal escrito se
  // mida contra el negro por defecto en vez de colarse sin medir.
  // `hasOwn` y no un acceso a secas: `constructor` o `toString` están en todo
  // objeto sin que nadie los ponga, y devolverían una función donde se espera
  // un color.
  if (Object.hasOwn(PALETA, resto)) return (PALETA as Record<string, string>)[resto]!;

  const partes = /^([a-z]+)-(\d{2,3})$/.exec(resto);
  if (partes === null) return null;

  const [, nombre, tono] = partes;
  if (nombre === undefined || tono === undefined) return null;
  const familia = (paleta as unknown as Record<string, Familia>)[nombre];
  const color = familia?.[tono];
  return typeof color === "string" && color.startsWith("#") ? color : null;
}

function aCanal(valor: number): number {
  const v = valor / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function luminancia(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = aCanal((n >> 16) & 255);
  const g = aCanal((n >> 8) & 255);
  const b = aCanal(n & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** La razón de contraste de la WCAG, entre 1 (invisible) y 21 (negro y blanco). */
export function contraste(uno: string, otro: string): number {
  const a = luminancia(uno);
  const b = luminancia(otro);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function heredado(elemento: Element, prefijo: Prefijo): string | null {
  for (let nodo: Element | null = elemento; nodo !== null; nodo = nodo.parentElement) {
    for (const clase of Array.from(nodo.classList)) {
      const color = colorDeClase(clase, prefijo);
      if (color !== null) return color;
    }
  }
  return null;
}

/** Elementos con texto propio: los contenedores no pintan letras. */
function conTextoPropio(raiz: Element): Element[] {
  return Array.from(raiz.querySelectorAll("*")).filter((elemento) =>
    Array.from(elemento.childNodes).some(
      (hijo) => hijo.nodeType === 3 && (hijo.textContent ?? "").trim() !== "",
    ),
  );
}

/**
 * Un texto que no llega al mínimo. No se llama fallo a propósito: en este
 * juego un fallo es lo que hace el jugador al equivocarse de pueblo, y la
 * palabra ya está cogida (ver el glosario, *Partida*).
 */
export type Hallazgo = { texto: string; color: string; fondo: string; razon: number };

/**
 * Todo texto que no llegue al mínimo. Lo que no declara color propio hereda lo
 * que el `body` pinta —hueso de fondo, tinta de letra—, así que esos son los
 * valores por defecto. Suponer blanco aprobaría textos que sobre el fondo de
 * verdad no llegan, y el fondo de verdad es el que ve quien juega.
 */
export function hallazgosDeContraste(raiz: Element, minimo = MINIMO_AA): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  for (const elemento of conTextoPropio(raiz)) {
    // Un icono marcado como decorativo no se lee: no tiene que contrastar.
    if (elemento.closest('[aria-hidden="true"]') !== null) continue;

    const color = heredado(elemento, "text") ?? PALETA.tinta;
    const fondo = heredado(elemento, "bg") ?? PALETA.hueso;
    const razon = contraste(color, fondo);
    if (razon < minimo) {
      const texto = (elemento.textContent ?? "").trim().slice(0, 40);
      hallazgos.push({ texto, color, fondo, razon: Math.round(razon * 100) / 100 });
    }
  }
  return hallazgos;
}

/**
 * Los hallazgos en una línea cada uno, o cadena vacía si no hay ninguno. Las
 * pruebas lo comparan con "" para que el error diga qué texto falla y con qué
 * razón, en vez de un `0 !== 1` que no orienta a nadie.
 */
export function informeDeContraste(raiz: Element, minimo = MINIMO_AA): string {
  return hallazgosDeContraste(raiz, minimo)
    .map((h) => `"${h.texto}" ${h.color} sobre ${h.fondo} da ${h.razon}:1`)
    .join("\n");
}
