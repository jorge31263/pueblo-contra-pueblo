import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PALETA } from "./paleta.js";
import { contraste, luminancia, MINIMO_AA, MINIMO_NO_TEXTO } from "../pruebas/contraste.js";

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
   * `musgo` es la torre baja del icono. A 16 px es lo único que impide que el
   * icono sea un cuadrado verde, así que tiene que separarse del fondo por el
   * mínimo que la WCAG pide para formas (1.4.11).
   */
  it("musgo se separa del fondo de la marca lo que pide una forma", () => {
    expect(contraste(PALETA.musgo, PALETA.bosque)).toBeGreaterThanOrEqual(MINIMO_NO_TEXTO);
  });

  /**
   * No llega a 4,5:1, así que como color de letra está prohibido. La prueba de
   * contraste no lo cazaría sola: solo mide las pantallas que alguna prueba
   * pinta, y un componente nuevo con `text-musgo` pasaría sin medirse.
   */
  it("y nadie lo usa de color de texto, porque no llega al mínimo de lectura", () => {
    expect(contraste(PALETA.musgo, PALETA.bosque)).toBeLessThan(MINIMO_AA);
    const carpeta = join(process.cwd(), "src", "ui");
    const componentes = readdirSync(carpeta).filter(
      (nombre) => nombre.endsWith(".tsx") && !nombre.endsWith(".test.tsx"),
    );
    expect(componentes).not.toEqual([]);
    for (const nombre of componentes) {
      expect(readFileSync(join(carpeta, nombre), "utf8")).not.toContain("text-musgo");
    }
  });
});
