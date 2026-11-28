import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const estilos = readFileSync(join(process.cwd(), "src", "estilos.css"), "utf8");

describe("la tipografía", () => {
  /** Una fuente de un tercero rompería el jugar sin conexión. */
  it("no trae la fuente de fuera", () => {
    expect(estilos).not.toMatch(/https?:\/\//);
    expect(estilos).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });

  it("importa la fuente desde el paquete que viaja en el repositorio", () => {
    expect(estilos).toContain("@fontsource/fraunces");
  });

  /**
   * El CSS que trae el paquete declara woff2 y woff, y Vite saca los dos al
   * despliegue aunque ningún navegador actual pida el segundo: 22 kB que
   * nadie descarga pero que hay que publicar y cachear.
   */
  it("solo despliega el woff2, que es el único que se pide", () => {
    const fuentes = [...estilos.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]!);
    expect(fuentes).not.toEqual([]);
    for (const fichero of fuentes) expect(fichero).toMatch(/\.woff2$/);
  });

  /** SIL OFL: la licencia viaja con la fuente. */
  it("la fuente llega con su licencia", () => {
    const licencia = join(process.cwd(), "node_modules", "@fontsource", "fraunces", "LICENSE");
    expect(() => readFileSync(licencia, "utf8")).not.toThrow();
  });
});
