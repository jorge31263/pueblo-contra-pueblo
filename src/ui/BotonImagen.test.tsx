import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BotonImagen } from "./BotonImagen.js";
import { hayCanvas, tarjetaPng } from "./pintarTarjeta.js";
import { ENLACES } from "../enlaces.js";
import type { Resultado } from "../dominio/compartir.js";

/**
 * El pintor se simula entero: en jsdom no hay canvas, así que no puede
 * funcionar de verdad. Lo que se prueba aquí no es el dibujo, es la conducta
 * del botón alrededor de él, que es lo que un jugador toca.
 */
vi.mock("./pintarTarjeta.js", () => ({
  hayCanvas: vi.fn(() => true),
  tarjetaPng: vi.fn(),
}));

const diario: Resultado = {
  racha: 7,
  semilla: "2026-12-03",
  modo: "diario",
  url: ENLACES.sitio,
};

/** Deja la imagen a medio hacer, y devuelve la manera de terminarla. */
function imagenPendiente() {
  let entregar!: (blob: Blob) => void;
  vi.mocked(tarjetaPng).mockReturnValue(new Promise((resolver) => (entregar = resolver)));
  return () => entregar(new Blob(["png"], { type: "image/png" }));
}

const boton = () => screen.getByRole("button", { name: /imagen/i });

beforeEach(() => {
  vi.mocked(hayCanvas).mockReturnValue(true);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("BotonImagen", () => {
  /** Un botón que no hace nada es peor que un botón que no está. */
  it("no aparece donde no hay canvas", () => {
    vi.mocked(hayCanvas).mockReturnValue(false);
    render(<BotonImagen resultado={diario} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(vi.mocked(tarjetaPng)).not.toHaveBeenCalled();
  });

  /**
   * La imagen se prepara al montarse y no al pulsar: Safari exige que
   * `navigator.share` se llame dentro del gesto, y esperar al canvas en el
   * manejador se sale del gesto y la llamada falla.
   */
  it("prepara la imagen al aparecer, sin que nadie pulse", () => {
    imagenPendiente();
    render(<BotonImagen resultado={diario} />);
    expect(vi.mocked(tarjetaPng)).toHaveBeenCalledWith(diario);
  });

  it("está deshabilitado mientras la prepara, y lo dice", async () => {
    const terminar = imagenPendiente();
    render(<BotonImagen resultado={diario} />);

    expect(boton()).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(/preparando/i);

    terminar();
    await waitFor(() => expect(boton()).toBeEnabled());
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("dos pulsaciones seguidas comparten una sola vez", async () => {
    const compartir = vi.fn(() => new Promise<void>(() => {}));
    Object.assign(navigator, { share: compartir, canShare: () => true });
    const terminar = imagenPendiente();
    render(<BotonImagen resultado={diario} />);
    terminar();
    await waitFor(() => expect(boton()).toBeEnabled());

    await userEvent.click(boton());
    await userEvent.click(boton());

    expect(compartir).toHaveBeenCalledTimes(1);
  });

  /** El escritorio: sabe compartir, pero no ficheros. */
  it("descarga cuando canShare no acepta ficheros", async () => {
    const compartir = vi.fn();
    Object.assign(navigator, { share: compartir, canShare: () => false });
    Object.defineProperty(URL, "createObjectURL", { value: vi.fn(() => "blob:x"), configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: vi.fn(), configurable: true });
    const terminar = imagenPendiente();
    render(<BotonImagen resultado={diario} />);
    terminar();
    await waitFor(() => expect(boton()).toBeEnabled());

    await userEvent.click(boton());

    expect(compartir).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent(/descargad/i);
  });

  it("comparte solo el fichero, sin texto que algunos destinos se comen", async () => {
    const compartir = vi.fn((_datos: ShareData) => Promise.resolve());
    Object.assign(navigator, { share: compartir, canShare: () => true });
    const terminar = imagenPendiente();
    render(<BotonImagen resultado={diario} />);
    terminar();
    await waitFor(() => expect(boton()).toBeEnabled());

    await userEvent.click(boton());

    const enviado = compartir.mock.calls[0]![0];
    expect(Object.keys(enviado)).toEqual(["files"]);
    expect(enviado.files![0]!.name).toBe("pueblo-contra-pueblo.png");
  });
});
