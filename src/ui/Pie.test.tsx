import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { Pie } from "./Pie.js";
import { informeDeContraste, MINIMO_AA } from "../pruebas/contraste.js";

afterEach(cleanup);

describe("Pie", () => {
  it("usa la fórmula de atribución que exige la licencia del IGN", () => {
    render(<Pie />);
    // La licencia CC-BY 4.0 del NGMEP obliga a esta fórmula exacta.
    expect(screen.getByText(/Obra derivada de NGMEP CC-BY 4\.0 ign\.es/)).toBeInTheDocument();
  });

  it("nombra también al INE, que es la otra fuente", () => {
    render(<Pie />);
    expect(screen.getByText(/INE/)).toBeInTheDocument();
  });

  /**
   * El pie sale en todas las pantallas, así que es el sitio donde la licencia
   * del código está siempre a un clic, sin abrir el aviso legal.
   */
  it("enlaza la licencia del código", () => {
    render(<Pie />);
    expect(screen.getByRole("link", { name: /MIT/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/LICENSE"),
    );
  });

  it("enlaza las dos fuentes", () => {
    render(<Pie />);
    expect(screen.getByRole("link", { name: /ign\.es/i })).toHaveAttribute("href", "https://www.ign.es");
    expect(screen.getByRole("link", { name: /INE/ })).toHaveAttribute("href", "https://www.ine.es");
  });
});

/** El pie sale en todas las pantallas y va en el tono más apagado de la paleta. */
describe("Pie: contraste", () => {
  it(`todo su texto llega al mínimo AA de ${MINIMO_AA}:1`, () => {
    const { container } = render(<Pie />);
    expect(informeDeContraste(container)).toBe("");
  });
});

/**
 * El pie cerraba la página flotando: el mismo hueco que separa dos párrafos
 * del juego separaba el juego de la letra pequeña, así que no se leía como un
 * pie sino como un bloque más.
 */
describe("Pie: cómo se separa del juego", () => {
  it("se separa con una línea, no con un hueco", () => {
    const { container } = render(<Pie />);
    expect(container.querySelector("footer")!.className).toMatch(/\bborder-t\b/);
  });
});
