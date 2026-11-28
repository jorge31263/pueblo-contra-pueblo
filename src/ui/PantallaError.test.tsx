import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { PantallaError } from "./PantallaError.js";
import { informeDeContraste, MINIMO_AA } from "../pruebas/contraste.js";

afterEach(cleanup);

describe("PantallaError", () => {
  it("lo cuenta y dice qué ha fallado", () => {
    render(<PantallaError error={new Error("sin red")} />);
    expect(screen.getByText(/No he podido cargar los pueblos/)).toBeInTheDocument();
    expect(screen.getByText(/sin red/)).toBeInTheDocument();
  });

  it("también sabe enseñar lo que no es un Error", () => {
    render(<PantallaError error="404" />);
    expect(screen.getByText("404")).toBeInTheDocument();
  });

  it(`llega al mínimo AA de ${MINIMO_AA}:1`, () => {
    const { container } = render(<PantallaError error={new Error("sin red")} />);
    expect(informeDeContraste(container)).toBe("");
  });
});
