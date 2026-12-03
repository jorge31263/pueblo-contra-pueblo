import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AvisoLegal } from "./AvisoLegal.js";
import { ENLACES } from "../enlaces.js";

afterEach(cleanup);

const abrir = async () => {
  const usuario = userEvent.setup();
  render(<AvisoLegal />);
  await usuario.click(screen.getByRole("button", { name: /aviso legal/i }));
  return screen.getByRole("dialog").textContent ?? "";
};

describe("AvisoLegal", () => {
  it("dice que no hay publicidad, venta ni ánimo de lucro", async () => {
    const texto = await abrir();
    expect(texto).toMatch(/publicidad/i);
    expect(texto).toMatch(/no vende|no se vende/i);
    expect(texto).toMatch(/ánimo de lucro/i);
  });

  it("enumera lo que se guarda y dice que no sale del navegador", async () => {
    const texto = await abrir();
    expect(texto).toMatch(/mejor racha/i);
    expect(texto).toMatch(/reto de hoy/i);
    expect(texto).toMatch(/no salen? de tu|no se env/i);
  });

  it("dice que no usa cookies", async () => {
    const texto = await abrir();
    expect(texto).toMatch(/cookies/i);
  });

  /**
   * Lo que no controlamos hay que decirlo igual: el servidor que sirve la web
   * registra las peticiones aunque el juego no mande nada.
   */
  it("avisa de que el alojamiento registra las peticiones", async () => {
    const texto = await abrir();
    expect(texto).toMatch(/GitHub Pages/i);
    expect(texto).toMatch(/IP/);
    const politica = screen.getByRole("link", { name: /política|privacidad/i });
    expect(politica).toHaveAttribute("href", expect.stringContaining("github.com"));
  });

  it("no deja huecos sin rellenar a la vista", async () => {
    const texto = await abrir();
    expect(texto).not.toMatch(/undefined|\[|TODO|XXX/);
  });

  /**
   * El titular se publica a petición de quien mantiene el juego. Si alguien
   * lo vacía, el aviso vuelve a hablar de "una persona" sin que se note.
   */
  it("dice quién lo mantiene, con nombre", async () => {
    const texto = await abrir();
    expect(texto).toMatch(/Jorge Landa Basterra/);
  });

  /**
   * Un aviso legal dice de qué web habla. Sale del mismo sitio que las
   * etiquetas, así que una mudanza de dominio no lo deja mintiendo.
   */
  it("dice en qué dirección vive el juego", async () => {
    const texto = await abrir();
    expect(texto).toContain(new URL(ENLACES.sitio).hostname);
  });

  it("dice con qué licencia está el código", async () => {
    const texto = await abrir();
    expect(texto).toMatch(/licencia MIT/i);
  });

  /**
   * Nombrar la licencia no basta: quien quiera reutilizar el código necesita
   * leer las condiciones, y el fichero está a un clic.
   */
  it("enlaza el fichero de la licencia", async () => {
    await abrir();
    expect(screen.getByRole("link", { name: /MIT/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/LICENSE"),
    );
  });

  /**
   * El aviso nombra la licencia del código. Si el LICENSE del repositorio
   * cambiara de licencia, el aviso estaría diciendo otra cosa.
   */
  it("la licencia que nombra es la que hay en el repositorio", () => {
    const licencia = readFileSync(resolve(process.cwd(), "LICENSE"), "utf8");
    expect(licencia).toMatch(/^MIT License/);
  });

  it("dice dónde escribir", async () => {
    await abrir();
    expect(screen.getByRole("link", { name: /issues|escrib|cuéntam/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/issues"),
    );
  });
});

/**
 * El aviso afirma que la web no pide nada a terceros. Si alguien mete una
 * fuente de Google o una analítica, el aviso pasa a ser mentira sin que nadie
 * lo note: esto lo convierte en un test rojo.
 */
describe("la promesa de no llamar a terceros", () => {
  it("ni el HTML ni los estilos cargan nada de fuera", () => {
    const leer = (ruta: string) => readFileSync(resolve(process.cwd(), ruta), "utf8");
    // La dirección del propio sitio no es un tercero, y además la canónica no
    // carga nada: solo dice dónde vive esta página. Se quita antes de mirar
    // para que el resto de la comprobación siga siendo igual de estricta.
    const html = leer("index.html").replaceAll(ENLACES.sitio, "");
    const css = leer("src/estilos.css");
    const externos = /(?:src|href)\s*=\s*["']https?:\/\/|@import\s+(?:url\()?["']?https?:\/\//gi;
    expect(html.match(externos)).toBeNull();
    expect(css.match(externos)).toBeNull();
  });
});
