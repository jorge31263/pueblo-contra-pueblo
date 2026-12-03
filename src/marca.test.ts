import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { join } from "node:path";
import { PALETA } from "./ui/paleta.js";
import { DESCRIPCION } from "./enlaces.js";
import { contraste, MINIMO_AA } from "./pruebas/contraste.js";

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
 * El píxel de arriba a la izquierda: su color en hex y su opacidad. Hay que
 * descomprimir los datos del PNG, pero solo hasta el primer píxel: la primera
 * línea empieza con un byte de filtro y, sea cual sea el filtro, el primer
 * píxel de la primera línea no tiene vecinos de los que restar, así que va en
 * crudo.
 *
 * La opacidad importa tanto como el color: un icono con la esquina a cero se
 * ve bien en el navegador, que respeta el alfa, y mal en los sitios que no lo
 * respetan. En un PNG sin canal alfa todo es opaco, y se dice 255.
 */
function esquinaPng(ruta: string): { color: string; alfa: number } {
  const bytes = readFileSync(join(process.cwd(), ruta));
  // En la cabecera IHDR, el byte 25 dice el tipo de color: 6 es RGBA.
  const conAlfa = bytes[25] === 6 || bytes[25] === 4;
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
  return { color: `#${hex(1)}${hex(2)}${hex(3)}`, alfa: conAlfa ? pixeles[4]! : 255 };
}

/**
 * Cada forma del dibujo con lo que ocupa. Un `<rect>` lleva sus medidas puestas;
 * de un `<polygon>` se saca la caja que lo encierra, que es lo que de verdad se
 * ve cuando el icono encoge.
 */
function piezas(svg: string) {
  return [...svg.matchAll(/<(rect|polygon)\b([^>]*)\/>/g)].map(([, etiqueta, atributos]) => {
    const atributo = (nombre: string) =>
      atributos!.match(new RegExp(`\\s${nombre}="([^"]+)"`))?.[1];
    const puedeDesaparecer = atributos!.includes("data-puede-desaparecer");

    if (etiqueta === "rect") {
      return { ancho: Number(atributo("width")), alto: Number(atributo("height")), puedeDesaparecer };
    }
    const { x, y } = vertices(atributo("points")!);
    return {
      ancho: Math.max(...x) - Math.min(...x),
      alto: Math.max(...y) - Math.min(...y),
      puedeDesaparecer,
    };
  });
}

/**
 * Cada punto del borde del dibujo: las cuatro esquinas de un `<rect>` y los
 * vértices de un `<polygon>`. El fondo se queda fuera, porque llena el cuadro
 * a propósito y las esquinas de un cuadrado nunca caben en su círculo.
 */
function contorno(svg: string): [number, number][] {
  const puntos: [number, number][] = [];
  for (const [, etiqueta, atributos] of svg.matchAll(/<(rect|polygon)\b([^>]*)\/>/g)) {
    const atributo = (nombre: string) =>
      atributos!.match(new RegExp(`\\s${nombre}="([^"]+)"`))?.[1];

    if (etiqueta === "rect") {
      const ancho = Number(atributo("width"));
      const alto = Number(atributo("height"));
      if (ancho === 512 && alto === 512) continue;
      const x = Number(atributo("x"));
      const y = Number(atributo("y"));
      puntos.push([x, y], [x + ancho, y], [x, y + alto], [x + ancho, y + alto]);
    } else {
      const { x, y } = vertices(atributo("points")!);
      x.forEach((valor, indice) => puntos.push([valor, y[indice]!]));
    }
  }
  return puntos;
}

/** Los `points` de un `<polygon>`, separados en las dos coordenadas. */
function vertices(points: string) {
  const numeros = points.split(/[\s,]+/).map(Number);
  return {
    x: numeros.filter((_, indice) => indice % 2 === 0),
    y: numeros.filter((_, indice) => indice % 2 === 1),
  };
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
   *
   * Se miden las dos direcciones, y los tejados además de los cuerpos: el modo
   * de fallo es una torre que se queda corta, y una torre se queda corta de
   * alto. Mirar solo el ancho dejaba pasar `height="20"` sin pestañear.
   *
   * La única pieza a la que se le permite desvanecerse es la que lo dice de sí
   * misma en el SVG. Se cuenta cuántas lo dicen: si mañana alguien marca una
   * torre, la guarda no se vacía en silencio.
   */
  it("no tiene ninguna pieza que se pierda a 16 px", () => {
    const dibujo = piezas(icono).filter((pieza) => pieza.ancho < 512);
    expect(dibujo).not.toEqual([]);
    expect(dibujo.filter((pieza) => pieza.puedeDesaparecer)).toHaveLength(1);

    const finas = dibujo.filter(
      (pieza) => !pieza.puedeDesaparecer && (pieza.ancho < 32 || pieza.alto < 32),
    );
    expect(finas).toEqual([]);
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
   * Se mide contra el círculo y no contra un cuadrado, porque el círculo es el
   * recorte más agresivo y es la invariante que `mascara.svg` declara de sí
   * misma. La esquina de un cuadrado de lado 409,6 está a 290 del centro: muy
   * fuera de la zona a salvo, y una prueba que la diera por buena mentiría.
   *
   * Y se miden las cuatro esquinas de cada rectángulo, no su origen: un
   * `<rect x="144" width="400">` empieza dentro y acaba fuera del lienzo.
   */
  it("la máscara deja el dibujo dentro de la zona segura", () => {
    /** El 80 % central de 512: un círculo de diámetro 409,6. */
    const RADIO = 204.8;
    const puntos = contorno(leer("marca/mascara.svg"));
    expect(puntos).not.toEqual([]);

    const fuera = puntos.filter(([x, y]) => Math.hypot(x - 256, y - 256) > RADIO);
    expect(fuera).toEqual([]);
  });

  /** Redondearle las esquinas sería redondear dos veces: el icono se vería con el borde comido. */
  it("y la máscara llena el cuadro, porque el recorte lo pone Android", () => {
    expect(leer("marca/mascara.svg")).toMatch(/<rect width="512" height="512"(?![^>]*\srx=)/);
  });

  /**
   * iOS no respeta el alfa del `apple-touch-icon`: lo compone sobre negro y
   * luego le aplica su propio recorte, que no es exactamente el redondeo que
   * lleva el dibujo. Con las esquinas transparentes asoman astillas negras por
   * el borde, y es el icono que se queda en la pantalla de inicio de quien
   * añade el juego.
   *
   * Por eso este PNG se rasteriza sin el `rx` del fondo: el cuadro lleno, y el
   * redondeo lo pone iOS. Los de 192 y 512 no van por aquí: esos los usa el
   * manifiesto como iconos normales, y ahí las esquinas redondeadas son el
   * dibujo y no un descuido.
   */
  it("el de iOS llena el cuadro, porque el recorte lo pone iOS", () => {
    expect(esquinaPng("public/iconos/icono-180.png")).toEqual({
      color: PALETA.bosque,
      alfa: 255,
    });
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
    expect(esquinaPng("public/iconos/mascara-512.png")).toEqual({ color: PALETA.bosque, alfa: 255 });
  });
});

describe("la vista previa que ven los chats", () => {
  it("mide lo que esperan los chats", () => {
    expect(tamanoPng("public/vistaprevia-1.png")).toEqual({ ancho: 1200, alto: 630 });
  });

  it("está pintada con el fondo de la marca", () => {
    expect(esquinaPng("public/vistaprevia-1.png")).toEqual({ color: PALETA.bosque, alfa: 255 });
  });

  /**
   * La prueba que prohíbe `text-musgo` barre los componentes buscando una clase
   * de Tailwind. Aquí el texto no es una clase: son curvas dentro de un
   * `<g fill="...">`, y ninguna prueba las miraba. Es además el texto que más
   * lejos llega, porque viaja en el chat de quien comparte el juego.
   *
   * Los grupos que llevan `fill` son los de texto. El de la marca no lo lleva:
   * cada pieza del dibujo trae el suyo.
   */
  it("no escribe nada por debajo del mínimo de lectura", () => {
    const svg = leer("marca/vistaprevia.svg");
    const colores = [...svg.matchAll(/<g[^>]*\sfill="([^"]+)"/g)].map((c) => c[1]!);
    expect(colores).not.toEqual([]);

    const flojos = colores.filter((color) => contraste(color, PALETA.bosque) < MINIMO_AA);
    expect(flojos).toEqual([]);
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
   * El nombre va en curvas, que no se pueden leer. El texto en claro va en un
   * comentario al lado: sin él nadie sabría qué dice el dibujo ni con qué
   * volver a generarlo.
   *
   * La frase del juego ya no está dentro de la imagen, y la prueba lo
   * comprueba: si volviera, volvería el texto a 3,64:1 que esto costó.
   */
  it("dice el nombre del juego, aunque sea en un comentario", () => {
    const svg = leer("marca/vistaprevia.svg");
    expect(svg).toContain("Pueblo contra pueblo");
    expect(svg).not.toContain(DESCRIPCION);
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
