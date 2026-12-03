import { describe, it, expect } from "vitest";
import {
  maquetaTarjeta,
  LADO,
  MARCO,
  TOPE_CUADRADOS,
  type Orden,
} from "./tarjeta.js";
import { PALETA } from "../ui/paleta.js";
import { contraste, MINIMO_AA, MINIMO_NO_TEXTO } from "../pruebas/contraste.js";
import { ENLACES } from "../enlaces.js";
import type { Resultado } from "./compartir.js";

const diario: Resultado = {
  racha: 7,
  semilla: "2026-12-03",
  modo: "diario",
  url: ENLACES.sitio,
};

type Cuadro = Extract<Orden, { tipo: "cuadro" }>;
const cuadros = (ordenes: Orden[]): Cuadro[] =>
  ordenes.filter((o): o is Cuadro => o.tipo === "cuadro");
const textos = (ordenes: Orden[]): string[] =>
  ordenes.flatMap((o) => (o.tipo === "texto" ? [o.texto] : []));

describe("la maqueta de la tarjeta", () => {
  it("pone un cuadrado por acierto y uno de fallo al final", () => {
    const dibujados = cuadros(maquetaTarjeta(diario));
    expect(dibujados).toHaveLength(8);
    expect(dibujados.slice(0, 7).every((c) => c.color === "bosque")).toBe(true);
    expect(dibujados.at(-1)!.color).toBe("teja");
  });

  /**
   * Se puede fallar la primera. Un bucle escrito del modo obvio pinta cero
   * cuadrados y deja el hueco vacío, cuando lo que hay que contar es siempre
   * la partida entera: los aciertos y el fallo que la cerró.
   */
  it("con racha 0 dibuja solo el fallo", () => {
    const dibujados = cuadros(maquetaTarjeta({ ...diario, racha: 0 }));
    expect(dibujados).toHaveLength(1);
    expect(dibujados[0]!.color).toBe("teja");
  });

  it.each([0, 1, 9, 10, 11, 29, 30, 100, 149])(
    "con racha %i nada se sale de la tarjeta",
    (racha) => {
      const dibujados = cuadros(maquetaTarjeta({ ...diario, racha }));
      expect(dibujados).not.toEqual([]);
      for (const c of dibujados) {
        expect(c.x).toBeGreaterThanOrEqual(MARCO);
        expect(c.y).toBeGreaterThanOrEqual(MARCO);
        expect(c.x + c.lado).toBeLessThanOrEqual(LADO - MARCO);
        expect(c.y + c.lado).toBeLessThanOrEqual(LADO - MARCO);
      }
    },
  );

  it("reparte en filas de diez como mucho", () => {
    const filas = new Set(cuadros(maquetaTarjeta({ ...diario, racha: 23 })).map((c) => c.y));
    expect(filas.size).toBe(3);
  });

  /**
   * Pasado el tope, los cuadrados serían polvo y no una forma, que es lo único
   * que justifica dibujarlos. La cifra se queda sola y sigue diciéndolo todo.
   */
  it("pasado el tope deja de dibujarlos y se queda la cifra", () => {
    expect(cuadros(maquetaTarjeta({ ...diario, racha: TOPE_CUADRADOS - 1 }))).not.toEqual([]);
    expect(cuadros(maquetaTarjeta({ ...diario, racha: 999 }))).toEqual([]);
    expect(textos(maquetaTarjeta({ ...diario, racha: 999 }))).toContain("999");
  });

  it("dice la fecha en el reto diario y «Modo libre» en el otro", () => {
    expect(textos(maquetaTarjeta(diario))).toContain("3 de diciembre de 2026");
    expect(textos(maquetaTarjeta({ ...diario, modo: "libre" }))).toContain("Modo libre");
  });

  /**
   * El anti-objetivo de la spec: el reto diario es el mismo para todos, así que
   * una tarjeta con nombres de pueblo o cifras de población se lo destripa a
   * quien la reciba. Se enumera lo que puede decir, no lo que no.
   */
  it("no escribe nada que no sea la marca, la fecha, la racha y la dirección", () => {
    expect(textos(maquetaTarjeta(diario)).sort()).toEqual(
      ["3 de diciembre de 2026", "7", "Pueblo contra pueblo", "de racha", "pueblocontrapueblo.es"].sort(),
    );
  });

  /** La dirección cambió una vez ya. Copiarla a mano es dejarla vieja. */
  it("la dirección sale de ENLACES y no de una copia", () => {
    const esperada = ENLACES.sitio.replace(/^https?:\/\//, "").replace(/\/$/, "");
    expect(textos(maquetaTarjeta(diario))).toContain(esperada);
  });

  /**
   * Lo que la vista previa no tuvo: una medida del contraste de lo que se pinta
   * dentro de una imagen. Dentro del marco la tarjeta tiene un solo fondo, así
   * que todo se mide contra `hueso`.
   */
  it.each([7, 23, 999])("con racha %i todo llega al mínimo de contraste", (racha) => {
    const ordenes = maquetaTarjeta({ ...diario, racha });
    const medibles = ordenes.filter((o) => o.tipo === "texto" || o.tipo === "cuadro");
    expect(medibles).not.toEqual([]);
    for (const orden of medibles) {
      const minimo = orden.tipo === "texto" ? MINIMO_AA : MINIMO_NO_TEXTO;
      expect(contraste(PALETA[orden.color], PALETA.hueso)).toBeGreaterThanOrEqual(minimo);
    }
  });
});
