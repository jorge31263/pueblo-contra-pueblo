import { describe, it, expect } from "vitest";
import { colorDeClase, contraste, hallazgosDeContraste } from "./contraste.js";

describe("colorDeClase", () => {
  it("resuelve un color de la paleta de Tailwind", () => {
    expect(colorDeClase("text-slate-500", "text")).toBe("#64748b");
    expect(colorDeClase("bg-slate-900", "bg")).toBe("#0f172a");
  });

  it("entiende el blanco y el negro, que no llevan número", () => {
    expect(colorDeClase("text-white", "text")).toBe("#ffffff");
    expect(colorDeClase("text-black", "text")).toBe("#000000");
  });

  it("ignora las clases que empiezan por text- y no son colores", () => {
    for (const clase of ["text-sm", "text-6xl", "text-center", "text-balance"]) {
      expect(colorDeClase(clase, "text")).toBeNull();
    }
  });

  it("ignora los estados, que no pintan la pantalla en reposo", () => {
    expect(colorDeClase("hover:text-slate-900", "text")).toBeNull();
  });

  it("resuelve un color de la paleta propia", () => {
    expect(colorDeClase("text-bosque", "text")).toBe("#1f4d3f");
    expect(colorDeClase("bg-hueso", "bg")).toBe("#f2f4f6");
  });

  it("sigue resolviendo la paleta de Tailwind, que no se va de golpe", () => {
    expect(colorDeClase("text-slate-500", "text")).toBe("#64748b");
  });

  /**
   * El borde de un control es lo único que dice que se puede pulsar, y la WCAG
   * le pide 3:1. Para medirlo hay que poder resolverlo igual que un texto.
   */
  it("resuelve también el color de un borde", () => {
    expect(colorDeClase("border-bosque", "border")).toBe("#1f4d3f");
    expect(colorDeClase("border-2", "border")).toBeNull();
  });

  /**
   * El modo de fallo que vuelve decorativa toda esta prueba: un nombre mal
   * escrito que se diera por bueno pasaría sin medirse.
   */
  it("devuelve null ante un nombre de la paleta mal escrito", () => {
    expect(colorDeClase("text-bosqu", "text")).toBeNull();
    expect(colorDeClase("bg-hues", "bg")).toBeNull();
  });

  /**
   * `constructor` y `toString` están en todos los objetos de JavaScript sin
   * que nadie los ponga. Buscados a la ligera devuelven una función, y el
   * medidor revienta al tratarla como un color.
   */
  it("no confunde lo que todo objeto trae de serie con un color", () => {
    // Los nombres se montan en marcha y no se escriben enteros a propósito:
    // Tailwind escanea también este fichero, y al ver la clase literal
    // intentaba generarla, con el mismo tropiezo. El CSS publicado llegó a
    // llevar un `font-size: function Object() { [native code] }`.
    for (const heredado of ["constructor", "toString", "valueOf"]) {
      expect(colorDeClase(`text-${heredado}`, "text")).toBeNull();
      expect(colorDeClase(`bg-${heredado}`, "bg")).toBeNull();
    }
  });
});

describe("contraste", () => {
  it("da 21 entre negro y blanco, el máximo de la escala", () => {
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 2);
  });

  it("da 1 entre un color y sí mismo", () => {
    expect(contraste("#64748b", "#64748b")).toBeCloseTo(1, 5);
  });

  it("mide los dos grises del caso que destapó esto", () => {
    // slate-400 sobre blanco se quedaba en 2,6:1; slate-500 llega a 4,76:1.
    expect(contraste("#94a3b8", "#ffffff")).toBeCloseTo(2.6, 1);
    expect(contraste("#64748b", "#ffffff")).toBeCloseTo(4.76, 1);
  });
});

const pintar = (html: string): Element => {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div;
};

describe("hallazgosDeContraste", () => {
  it("delata un gris que no llega al mínimo", () => {
    const hallazgos = hallazgosDeContraste(pintar('<p class="text-slate-400">Fuentes</p>'));
    expect(hallazgos).toHaveLength(1);
    expect(hallazgos[0]).toMatchObject({ texto: "Fuentes", color: "#94a3b8", razon: 2.33 });
  });

  /**
   * El fondo de la página no es blanco, y suponerlo aprueba textos que sobre
   * el fondo de verdad no llegan: `neutral-500` da 4,74:1 sobre blanco y
   * 4,30:1 sobre el hueso que pinta el `body`.
   */
  it("mide contra el fondo de la página, no contra el blanco", () => {
    expect(hallazgosDeContraste(pintar('<p class="text-neutral-500">Fuentes</p>'))).toHaveLength(1);
  });

  /**
   * El gris secundario del juego es `apagado`, que sobre el fondo de la página
   * da 5,20:1. El `slate-500` que se usaba antes se queda en 4,32:1 contra ese
   * mismo fondo: cumplía sobre blanco, y el blanco no es lo que hay detrás.
   */
  it("acepta el mismo texto en el gris de la paleta", () => {
    expect(hallazgosDeContraste(pintar('<p class="text-apagado">Fuentes</p>'))).toEqual([]);
    expect(hallazgosDeContraste(pintar('<p class="text-slate-500">Fuentes</p>'))).toHaveLength(1);
  });

  it("hereda el fondo del antepasado que lo pone", () => {
    // Blanco sobre blanco sería invisible; sobre el botón oscuro es correcto.
    const html = '<div class="bg-slate-900"><span class="text-white">Compartir</span></div>';
    expect(hallazgosDeContraste(pintar(html))).toEqual([]);
    expect(hallazgosDeContraste(pintar('<span class="text-white">Compartir</span>'))).toHaveLength(1);
  });

  it("no mira los contenedores, solo lo que tiene texto propio", () => {
    expect(hallazgosDeContraste(pintar('<div class="text-slate-900"><p>Hola</p></div>'))).toEqual([]);
  });

  it("deja en paz lo que está marcado como decorativo", () => {
    expect(hallazgosDeContraste(pintar('<span aria-hidden="true" class="text-slate-200">×</span>'))).toEqual([]);
  });
});
