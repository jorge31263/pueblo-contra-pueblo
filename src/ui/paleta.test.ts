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

});
