import { describe, it, expect } from "vitest";
import { PALETA } from "./paleta.js";
import { contraste, luminancia, MINIMO_AA } from "../pruebas/contraste.js";

type Color = keyof typeof PALETA;

/**
 * Cada texto con los fondos sobre los que el diseño lo pone. Escritos como
 * claves de la paleta y no como cadenas sueltas: así un nombre mal puesto aquí
 * lo caza el compilador y no se queda una combinación sin medir.
 */
const COMBINACIONES: [texto: Color, fondo: Color][] = [
  ["tinta", "hueso"],
  ["tinta", "papel"],
  ["tinta", "brote"],
  ["tinta", "aviso"],
  ["suave", "hueso"],
  ["suave", "papel"],
  ["suave", "brote"],
  ["apagado", "hueso"],
  ["apagado", "papel"],
  ["apagado", "brote"],
  ["bosque", "hueso"],
  ["bosque", "papel"],
  ["bosque", "brote"],
  ["teja", "hueso"],
  ["teja", "papel"],
  ["hueso", "bosque"],
];

describe("la paleta", () => {
  it.each(COMBINACIONES)("%s sobre %s llega al mínimo AA", (texto, fondo) => {
    expect(contraste(PALETA[texto], PALETA[fondo])).toBeGreaterThanOrEqual(MINIMO_AA);
  });

  it("escribe los hex en minúscula, que es como los devuelve colorDeClase", () => {
    for (const hex of Object.values(PALETA)) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  /**
   * `informeDeContraste` toma el blanco como fondo por defecto porque el hueso
   * vive en `body`, fuera del árbol que pintan las pruebas. Eso solo es honesto
   * mientras el hueso sea casi tan claro como el blanco: si se oscureciera, la
   * prueba estaría aprobando textos contra un fondo que nadie ve.
   */
  it("el hueso es casi tan claro como el blanco, que es el fondo que la prueba supone", () => {
    expect(luminancia(PALETA.hueso)).toBeGreaterThan(0.9 * luminancia("#ffffff"));
  });
});
