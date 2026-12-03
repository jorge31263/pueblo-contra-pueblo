import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PALETA } from "./ui/paleta.js";

/**
 * Las fuentes de la marca viven en `marca/`, pero esta prueba vive aquí: el
 * `include` de `vite.config.ts` solo recoge `pipeline/` y `src/`, y el de
 * `tsconfig.json` solo compila esas dos. Un fichero de pruebas en `marca/` no
 * se ejecutaría nunca y nadie se enteraría, que es la peor clase de prueba.
 * `src/instalable.test.ts` está aquí por lo mismo y lee `public/`.
 */
const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), "utf8");

describe("el dibujo de la marca", () => {
  const icono = leer("marca/icono.svg");

  /** Un hex suelto se escaparía de la prueba de contraste: no está en la paleta. */
  it("solo usa colores de la paleta", () => {
    const hex = [...icono.matchAll(/#[0-9a-fA-F]{6}/g)].map((coincidencia) => coincidencia[0]);
    expect(hex).not.toEqual([]);
    for (const color of hex) expect(Object.values(PALETA)).toContain(color);
  });

  /**
   * A 16 px cada píxel son 32 unidades del viewBox. Lo que mida menos de eso
   * desaparece, y si lo que desaparece es una torre el icono se queda en un
   * cuadrado verde que no dice nada.
   */
  it("no tiene ninguna pieza que se pierda a 16 px", () => {
    const anchos = [...icono.matchAll(/<rect[^>]*\swidth="(\d+)"/g)].map((c) => Number(c[1]));
    const dibujo = anchos.filter((ancho) => ancho < 512);
    expect(dibujo).not.toEqual([]);
    for (const ancho of dibujo) expect(ancho).toBeGreaterThanOrEqual(32);
  });
});
