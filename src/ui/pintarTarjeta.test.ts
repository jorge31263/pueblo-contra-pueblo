import { describe, it, expect, vi, afterEach } from "vitest";
import { hayCanvas, tarjetaPng } from "./pintarTarjeta.js";
import { ENLACES } from "../enlaces.js";
import type { Resultado } from "../dominio/compartir.js";

const diario: Resultado = {
  racha: 7,
  semilla: "2026-12-03",
  modo: "diario",
  url: ENLACES.sitio,
};

afterEach(() => vi.restoreAllMocks());

describe("el pintor de la tarjeta", () => {
  /**
   * jsdom no implementa `getContext` ni `toBlob`. Que el pintor lo sepa es lo
   * que permite que el botón no aparezca ahí, en vez de aparecer muerto.
   */
  it("sabe que en jsdom no hay canvas", () => {
    expect(hayCanvas()).toBe(false);
  });

  /**
   * Si se dibuja antes de que Fraunces esté cargada, el canvas pinta en
   * Georgia y nadie se entera, porque lo que se publica es el PNG y el PNG ya
   * está hecho. Ya pasó en este repositorio con la vista previa.
   *
   * Se mira `createObjectURL`, que es lo primero que hace el pintor, y no el
   * canvas: en jsdom la imagen de la marca no llega a cargar nunca, así que
   * mirar el canvas daba verde aunque la espera estuviera en el sitio
   * equivocado. Esta prueba falla en las dos direcciones.
   */
  it("no empieza a dibujar hasta que las fuentes están listas", async () => {
    let listas!: () => void;
    Object.defineProperty(document, "fonts", {
      value: { ready: new Promise<void>((resolver) => (listas = resolver)) },
      configurable: true,
    });
    const crearUrl = vi.fn(() => "blob:la-marca");
    Object.defineProperty(URL, "createObjectURL", { value: crearUrl, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: vi.fn(), configurable: true });

    void tarjetaPng(diario).catch(() => {});
    await Promise.resolve();
    await Promise.resolve();
    expect(crearUrl).not.toHaveBeenCalled();

    listas();
    await Promise.resolve();
    await Promise.resolve();
    expect(crearUrl).toHaveBeenCalled();
  });
});
