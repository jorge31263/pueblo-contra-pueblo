import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { join } from "node:path";
import { PALETA } from "./ui/paleta.js";
import { DESCRIPCION } from "./enlaces.js";

/**
 * Las fuentes de la marca viven en `marca/`, pero esta prueba vive aquí: el
 * `include` de `vite.config.ts` solo recoge `pipeline/` y `src/`, y el de
 * `tsconfig.json` solo compila esas dos. Un fichero de pruebas en `marca/` no
 * se ejecutaría nunca y nadie se enteraría, que es la peor clase de prueba.
 * `src/instalable.test.ts` está aquí por lo mismo y lee `public/`.
 */
const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), "utf8");

/** Los 8 bytes de firma, 4 de longitud y 4 de tipo; luego el ancho y el alto. */
function tamanoPng(ruta: string): { ancho: number; alto: number } {
  const bytes = readFileSync(join(process.cwd(), ruta));
  return { ancho: bytes.readUInt32BE(16), alto: bytes.readUInt32BE(20) };
}

/**
 * El color del píxel de arriba a la izquierda, en hex. Hay que descomprimir
 * los datos del PNG, pero solo hasta el primer píxel: la primera línea empieza
 * con un byte de filtro y, sea cual sea el filtro, el primer píxel de la
 * primera línea no tiene vecinos de los que restar, así que va en crudo.
 */
function esquinaPng(ruta: string): string {
  const bytes = readFileSync(join(process.cwd(), ruta));
  const trozos: Buffer[] = [];
  // Tras la firma, los bloques van: longitud (4), tipo (4), datos, CRC (4).
  for (let i = 8; i < bytes.length; ) {
    const largo = bytes.readUInt32BE(i);
    const tipo = bytes.toString("ascii", i + 4, i + 8);
    if (tipo === "IDAT") trozos.push(bytes.subarray(i + 8, i + 8 + largo));
    if (tipo === "IEND") break;
    i += largo + 12;
  }
  const pixeles = inflateSync(Buffer.concat(trozos));
  const hex = (posicion: number) => pixeles[posicion]!.toString(16).padStart(2, "0");
  return `#${hex(1)}${hex(2)}${hex(3)}`;
}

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

describe("los iconos que se publican", () => {
  it("el SVG que se sirve es el mismo que el de marca/", () => {
    expect(leer("public/iconos/icono.svg")).toBe(leer("marca/icono.svg"));
  });

  it.each([[180], [192], [512]])("el PNG de %i px mide lo que dice", (lado) => {
    expect(tamanoPng(`public/iconos/icono-${lado}.png`)).toEqual({ ancho: lado, alto: lado });
  });

  /**
   * Android recorta el icono enmascarable con la forma que le dé la gana: un
   * círculo, un cuadrado redondeado, una gota. Solo el 80 % central está a
   * salvo, y aquí lo que puede quedarse fuera es una torre entera.
   *
   * Se miran también los `points` de los tejados y no solo las `x` y las `y`
   * de los rectángulos: el punto más alto de cada torre es el vértice del
   * tejado, que es justo lo primero que un recorte se lleva.
   */
  it("la máscara deja el dibujo dentro de la zona segura", () => {
    const mascara = leer("marca/mascara.svg");
    const rectangulos = [...mascara.matchAll(/\s(?:x|y)="(\d+)"/g)].map((c) => Number(c[1]));
    const tejados = [...mascara.matchAll(/\spoints="([^"]+)"/g)].flatMap((c) =>
      c[1]!.split(/[\s,]+/).map(Number),
    );
    const coordenadas = [...rectangulos, ...tejados];
    expect(coordenadas).not.toEqual([]);
    for (const valor of coordenadas) {
      expect(valor).toBeGreaterThanOrEqual(52);
      expect(valor).toBeLessThanOrEqual(460);
    }
  });

  /** Redondearle las esquinas sería redondear dos veces: el icono se vería con el borde comido. */
  it("y la máscara llena el cuadro, porque el recorte lo pone Android", () => {
    expect(leer("marca/mascara.svg")).toMatch(/<rect width="512" height="512"(?![^>]*\srx=)/);
  });

  it("el PNG de la máscara mide 512", () => {
    expect(tamanoPng("public/iconos/mascara-512.png")).toEqual({ ancho: 512, alto: 512 });
  });

  /**
   * Lo único que ata los PNG comprometidos a los SVG de los que salen. Sin
   * esto, cambiar el dibujo y olvidarse de volver a generarlos deja unos
   * iconos de un diseño anterior que ninguna prueba mira: pasó exactamente eso
   * con el rediseño de noviembre, que no llegó hasta aquí.
   *
   * La máscara y no el icono porque la máscara llena el cuadro: la esquina del
   * icono es transparente y no dice de qué color está pintado.
   */
  it("la máscara está pintada con el fondo de la marca, no con el de antes", () => {
    expect(esquinaPng("public/iconos/mascara-512.png")).toBe(PALETA.bosque);
  });
});

describe("la vista previa que ven los chats", () => {
  it("mide lo que esperan los chats", () => {
    expect(tamanoPng("public/vistaprevia-1.png")).toEqual({ ancho: 1200, alto: 630 });
  });

  it("está pintada con el fondo de la marca", () => {
    expect(esquinaPng("public/vistaprevia-1.png")).toBe(PALETA.bosque);
  });

  /**
   * `rsvg-convert` usa las fuentes instaladas en el sistema, y Fraunces no lo
   * está. Un `<text>` saldría pintado con otra letra sin que nadie se entere,
   * porque lo que se publica es el PNG y el PNG ya está hecho.
   */
  it.each(["icono", "mascara", "vistaprevia"])(
    "%s.svg no depende de ninguna fuente instalada",
    (nombre) => {
      // Sin los comentarios: uno de ellos explica justamente por qué no hay
      // ningún <text>, y nombrarlo no es usarlo.
      const svg = leer(`marca/${nombre}.svg`).replace(/<!--[\s\S]*?-->/g, "");
      expect(svg).not.toMatch(/<text[\s>]/);
    },
  );

  /**
   * El nombre y la frase van en curvas, que no se pueden leer. El texto en
   * claro va en un comentario al lado: sin él nadie sabría qué dice el dibujo
   * ni con qué volver a generarlo.
   */
  it("dice el nombre y la frase del juego, aunque sea en un comentario", () => {
    const svg = leer("marca/vistaprevia.svg");
    expect(svg).toContain("Pueblo contra pueblo");
    expect(svg).toContain(DESCRIPCION);
  });
});

/**
 * El dibujo está escrito dos veces: una como fichero que se rasteriza y otra
 * como componente que se pinta en la página. No se confía en que nadie se
 * acuerde de cambiar los dos.
 */
describe("el componente y el fichero dibujan lo mismo", () => {
  /** Las medidas, sin la etiqueta `<svg>` de fuera, que en cada formato se escribe distinto. */
  const geometria = (texto: string) => {
    const dentro = texto.slice(texto.indexOf(">", texto.indexOf("<svg")) + 1);
    return [...dentro.matchAll(/\s(?:x|y|width|height|rx|points)="([^"]+)"/g)].map((c) => c[1]);
  };

  it("mismas piezas y mismas medidas", () => {
    expect(geometria(leer("src/ui/Marca.tsx"))).toEqual(geometria(leer("marca/icono.svg")));
  });
});
