import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Ronda, Pueblo } from "../dominio/tipos.js";
import { PantallaResumen } from "./PantallaResumen.js";
import { informeDeContraste, MINIMO_AA } from "../pruebas/contraste.js";

/**
 * El canvas no existe en las pruebas, así que el botón de la imagen no se
 * pinta solo. Se finge aquí, y apagado por defecto: el resto de las pruebas
 * de esta pantalla miden lo que ve quien no tiene canvas, y no deben cambiar
 * de significado porque haya llegado un botón nuevo.
 */
let conCanvas = false;
vi.mock("./pintarTarjeta.js", () => ({
  hayCanvas: () => conCanvas,
  tarjetaPng: () => new Promise<Blob>(() => {}),
}));

afterEach(() => {
  cleanup();
  conCanvas = false;
});

const tabuenca: Pueblo = { id: "50249", nombre: "Tabuenca", provincia: "Zaragoza", habitantes: 305, altitud: 770, extension: 85.72 };
const pedraza: Pueblo = { id: "40156", nombre: "Pedraza", provincia: "Segovia", habitantes: 335, altitud: 1066, extension: 31.58 };
const ronda: Ronda = { par: [tabuenca, pedraza], metrica: "altitud", ganador: 1 };

const pintar = (props: Partial<Parameters<typeof PantallaResumen>[0]> = {}) =>
  render(
    <PantallaResumen
      fuentes={{ generadoEl: "2026-11-21", padron: "2025-01", ngmep: "2026-10" }}
      racha={7}
      mejorAnterior={9}
      modo="diario"
      semilla="20261126"
      url="https://ejemplo.es/"
      ronda={ronda}
      porTiempo={false}
      onOtraVez={vi.fn()}
      onInicio={vi.fn()}
      {...props}
    />,
  );

/**
 * El detector de impeccable, que es quien vigila esto en la publicación,
 * carga URLs y al resumen solo se llega jugando. Así que esta pantalla se
 * mide aquí o no se mide en ninguna parte.
 */
describe("PantallaResumen: contraste", () => {
  it(`todo su texto llega al mínimo AA de ${MINIMO_AA}:1`, () => {
    const { container } = pintar();
    expect(informeDeContraste(container)).toBe("");
  });

  it("también cuando la partida se acabó por tiempo", () => {
    const { container } = pintar({ porTiempo: true });
    expect(informeDeContraste(container)).toBe("");
  });

  it("también en modo libre, que añade el botón de otra vez", () => {
    const { container } = pintar({ modo: "libre" });
    expect(informeDeContraste(container)).toBe("");
  });

  it.each(["Cómo se juega", "De dónde salen los datos", "Aviso legal"])(
    "y con el panel de %s abierto, que es donde está la letra pequeña",
    async (nombre) => {
      const usuario = userEvent.setup();
      pintar();
      await usuario.click(screen.getByRole("button", { name: nombre }));

      const panel = screen.getByRole("dialog");
      expect(panel).toHaveAccessibleName(nombre);
      expect(informeDeContraste(panel)).toBe("");
    },
  );
});

/**
 * La frase de la mejor racha compara con lo que había antes de esta partida.
 * En la primera no hay nada con qué comparar: felicitar por un récord de 2
 * cuando es el único que existe suena a broma.
 */
describe("PantallaResumen: la mejor racha", () => {
  it("no dice nada de récords en la primera partida", () => {
    pintar({ racha: 2, mejorAnterior: 0 });
    expect(screen.getByText(/aciertos seguidos/)).toBeInTheDocument();
    expect(screen.queryByText(/mejor racha/i)).not.toBeInTheDocument();
  });

  it("canta el récord cuando hay uno anterior al que ganarle", () => {
    pintar({ racha: 8, mejorAnterior: 5 });
    expect(screen.getByText(/es tu mejor racha/)).toBeInTheDocument();
  });

  it("también cuando lo iguala", () => {
    pintar({ racha: 5, mejorAnterior: 5 });
    expect(screen.getByText(/es tu mejor racha/)).toBeInTheDocument();
  });

  it("y si no llega, recuerda cuál es", () => {
    pintar({ racha: 3, mejorAnterior: 9 });
    expect(screen.getByText(/tu mejor racha es 9/)).toBeInTheDocument();
  });
});

/**
 * El reparto del aire: lo que se lee junto va junto. Son clases y no píxeles
 * porque jsdom no monta la hoja de Tailwind, pero lo que se vigila es lo que
 * se rompería sin darse cuenta al tocar la pantalla.
 */
describe("PantallaResumen: el aire", () => {
  it("la cifra y lo que dice de qué es van en el mismo bloque", () => {
    pintar({ racha: 7 });
    const cifra = screen.getByText("7");
    const pie = screen.getByText(/aciertos seguidos/);
    expect(cifra.parentElement).toBe(pie.parentElement);
    expect(cifra.parentElement?.className).toMatch(/\bgap-1\b/);
  });

  it("los botones de qué hacer ahora van juntos y más apretados que el resto", () => {
    pintar({ modo: "libre" });
    const grupo = screen.getByRole("button", { name: "Otra vez" }).parentElement;
    expect(grupo?.className).toMatch(/\bgap-3\b/);
    expect(grupo).toContainElement(screen.getByRole("button", { name: /Volver al inicio/ }));
  });

  /**
   * Si la línea del aviso no guardara su sitio vacía, al copiar la racha
   * aparecería de golpe y empujaría hacia abajo el botón de debajo, justo
   * después de pulsar y con el dedo todavía encima.
   */
  it("la línea del aviso de compartir guarda su sitio aunque esté vacía", () => {
    pintar();
    const aviso = document.querySelector('[aria-live="polite"]');
    expect(aviso).not.toBeNull();
    expect(aviso?.textContent).toBe("");
    expect(aviso?.className).toMatch(/\bmin-h-5\b/);
  });
});

/**
 * Pegar en un chat y publicar en un perfil son dos intenciones distintas, y
 * la segunda necesita una imagen. Las dos van en el mismo grupo: las dos son
 * "qué puedo hacer ahora con esta racha".
 */
describe("PantallaResumen: compartir como imagen", () => {
  it("el botón de la imagen va en el grupo de acciones, debajo del de texto", () => {
    conCanvas = true;
    pintar();

    const texto = screen.getByRole("button", { name: "Compartir la racha" });
    const imagen = screen.getByRole("button", { name: /imagen/i });
    const grupo = texto.closest("div")?.parentElement;

    expect(grupo?.className).toMatch(/\bgap-3\b/);
    expect(grupo).toContainElement(imagen);
    // El de texto sigue siendo el primero: es el que usa casi todo el mundo.
    expect(texto.closest("div")?.nextElementSibling).toContainElement(imagen);
  });

  /**
   * `informeDeContraste` mide colores, no transparencias: un `opacity` sobre
   * el botón le pasaría por delante sin que se entere. Y el botón pasa un
   * rato deshabilitado —preparando la imagen— que es justo cuando se le
   * está mirando. El ADR 0012 pide 4,5:1 también ahí, aunque la WCAG
   * perdone los controles deshabilitados.
   */
  it("se mide también mientras prepara la imagen, y sin transparencias", () => {
    conCanvas = true;
    const { container } = pintar();

    const imagen = screen.getByRole("button", { name: /imagen/i });
    expect(imagen).toBeDisabled();
    expect(imagen.className).not.toMatch(/opacity/);
    expect(informeDeContraste(container)).toBe("");
  });

  it("sin canvas no aparece, y el botón de texto sigue intacto", () => {
    pintar();
    expect(screen.getByRole("button", { name: "Compartir la racha" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /imagen/i })).toBeNull();
  });
});
