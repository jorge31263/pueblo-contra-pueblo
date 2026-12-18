import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { PALETA } from "./ui/paleta.js";
import { ENLACES, DESCRIPCION } from "./enlaces.js";

const raiz = process.cwd();
const leer = (ruta: string) => readFileSync(resolve(raiz, ruta), "utf8");

describe("manifiesto", () => {
  const manifiesto = JSON.parse(leer("public/manifest.webmanifest"));

  it("se llama como el juego y cabe bajo un icono", () => {
    expect(manifiesto.name).toBe("Pueblo contra pueblo");
    expect(manifiesto.short_name.length).toBeLessThanOrEqual(12);
  });

  it("abre como aplicación y en castellano", () => {
    expect(manifiesto.display).toBe("standalone");
    expect(manifiesto.lang).toBe("es-ES");
  });

  it("usa rutas relativas, porque no vive en la raíz del dominio", () => {
    // Relativas aunque ahora viva en la raíz: así funcionan en los dos sitios.
    expect(manifiesto.start_url).toMatch(/^\.?\//);
    expect(manifiesto.scope).toMatch(/^\.?\//);
  });

  it("declara iconos de 192 y 512 que existen de verdad", () => {
    const tamanos = manifiesto.icons.map((i: { sizes: string }) => i.sizes);
    expect(tamanos).toContain("192x192");
    expect(tamanos).toContain("512x512");
    for (const icono of manifiesto.icons) {
      expect(existsSync(resolve(raiz, "public", icono.src.replace(/^\.?\//, "")))).toBe(true);
    }
  });

  it("trae un icono enmascarable, o Android lo recorta a lo bruto", () => {
    expect(manifiesto.icons.some((i: { purpose?: string }) => i.purpose?.includes("maskable"))).toBe(true);
  });
});

describe("index.html", () => {
  const html = leer("index.html");

  it("enlaza el manifiesto", () => {
    expect(html).toMatch(/<link[^>]+rel="manifest"[^>]+href="[^"]*manifest\.webmanifest"/);
  });

  it("trae el icono que usa iOS, que ignora el manifiesto", () => {
    expect(html).toMatch(/rel="apple-touch-icon"/);
  });

  it("tiñe la barra del sistema del color del juego", () => {
    expect(html).toMatch(new RegExp(`<meta[^>]+name="theme-color"[^>]+content="${PALETA.hueso}"`));
  });

  /**
   * El `index.html` se pinta antes de que exista la hoja de estilos, así que
   * sus colores van escritos a mano y no pueden salir de una clase. Lo que sí
   * puede es comprobarse: si no, el día que cambie la paleta el arranque se
   * queda con los colores de un diseño que ya no existe, y nadie se entera
   * porque ninguna prueba mira aquí.
   */
  it("arranca sobre el hueso de la paleta, no sobre blanco", () => {
    expect(html).toContain(`background: ${PALETA.hueso}`);
  });

  it("escribe el «cargando» en el gris de la paleta", () => {
    expect(html).toContain(`color: ${PALETA.apagado}`);
  });

  it("y el aviso de que hace falta JavaScript, en la tinta de la paleta", () => {
    expect(html).toContain(`color: ${PALETA.tinta}`);
  });

  /**
   * `black-translucent` pinta los glifos del sistema en blanco y deja que la
   * página se meta por debajo. Sobre un fondo hueso eso es la hora y la
   * batería en blanco sobre casi blanco: ilegibles en la app instalada.
   */
  it("no pide la barra de estado clara sobre un fondo que no lo es", () => {
    expect(html).toMatch(/apple-mobile-web-app-status-bar-style"\s+content="default"/);
  });
});

/**
 * Instalado en el móvil, el color de la barra y el de la pantalla de arranque
 * los pone el manifiesto, no el `index.html`. Si los dos se separan, la app
 * abre con una franja de un diseño anterior y un destello blanco antes de
 * pintar nada, que es justo lo que no se ve probando en el navegador.
 */
describe("el color del juego, en todos los sitios donde está escrito", () => {
  const manifiesto = JSON.parse(leer("public/manifest.webmanifest"));

  it("el manifiesto tiñe la barra del mismo hueso", () => {
    expect(manifiesto.theme_color).toBe(PALETA.hueso);
  });

  it("y arranca sobre ese hueso, no sobre blanco", () => {
    expect(manifiesto.background_color).toBe(PALETA.hueso);
  });
});

describe("service worker", () => {
  const sw = leer("public/sw.js");

  it("lleva una versión de caché que se pueda subir a mano", () => {
    expect(sw).toMatch(/const VERSION = "[^"]+"/);
  });

  it("guarda el catálogo para poder jugar sin conexión", () => {
    expect(sw).toContain("snapshot.json");
  });

  it("borra las cachés viejas al activarse", () => {
    expect(sw).toContain("caches.delete");
  });
});

describe("lo que el service worker guarda al instalarse", () => {
  const sw = leer("public/sw.js");
  const basicos: string[] = JSON.parse(
    /const BASICOS = (\[[^\]]*\])/.exec(sw)![1]!.replace(/'/g, '"').replace(/,\s*\]/, "]"),
  );

  it("guarda los iconos, para que la primera visita sin conexión no se quede sin ellos", () => {
    expect(basicos.some((r) => r.includes("icono-192"))).toBe(true);
    expect(basicos.some((r) => r.includes("icono-180"))).toBe(true);
    expect(basicos.some((r) => r.endsWith("icono.svg"))).toBe(true);
  });

  it("no guarda nada que no exista: un fichero que falta aborta la instalación entera", () => {
    // cache.addAll falla si una sola petición falla, y entonces el juego se
    // queda sin caché sin decir nada.
    //
    // La página y su raíz no están en public/: las genera Vite a partir del
    // index.html del repositorio.
    const generados: Record<string, string> = { "./": "index.html", "./index.html": "index.html" };
    for (const ruta of basicos) {
      const enDisco = generados[ruta] ?? `public/${ruta.replace(/^\.\//, "")}`;
      expect(existsSync(resolve(raiz, enDisco))).toBe(true);
    }
  });

  /**
   * La vista previa solo la piden los rastreadores de los chats, que llegan
   * una vez y desde fuera. Guardarla en la caché del juego sería regalarle a
   * cada jugador cincuenta kB que no va a mirar nunca.
   */
  it("no guarda la vista previa, que no la pide nadie que juegue", () => {
    expect(basicos.some((r) => r.includes("vistaprevia"))).toBe(false);
  });

  it("todos los iconos del manifiesto están guardados", () => {
    const manifiesto = JSON.parse(leer("public/manifest.webmanifest"));
    for (const icono of manifiesto.icons) {
      expect(basicos).toContain(icono.src);
    }
  });
});

/**
 * Un enlace pegado en un chat no lo abre nadie hasta que ve qué es. Lo que
 * WhatsApp, Telegram o Slack dibujan debajo del mensaje sale de estas
 * etiquetas, y sin ellas el enlace aparece pelado.
 */
describe("cómo se presenta el enlace en un chat", () => {
  const html = leer("index.html");

  it.each(["og:type", "og:url", "og:title", "og:description", "og:image", "og:locale"])(
    "trae %s",
    (propiedad) => {
      expect(html).toMatch(new RegExp(`<meta[^>]+property="${propiedad}"[^>]+content="[^"]+"`));
    },
  );

  it("pide la vista previa grande, no el recuadro pequeño", () => {
    expect(html).toMatch(/name="twitter:card"[^>]+content="summary_large_image"/);
  });

  /**
   * Un rastreador no tiene desde dónde resolver una ruta relativa: lo que no
   * sea absoluto se queda sin vista previa. Y el juego se ve igual de bien,
   * así que nadie se entera de que no hay imagen.
   */
  it.each(["og:url", "og:image"])("%s es absoluta", (propiedad) => {
    const valor = new RegExp(`property="${propiedad}"[^>]+content="([^"]+)"`).exec(html)?.[1];
    expect(valor?.startsWith(ENLACES.sitio)).toBe(true);
  });

  it("y la canónica también apunta al sitio publicado", () => {
    expect(html).toMatch(new RegExp(`<link[^>]+rel="canonical"[^>]+href="${ENLACES.sitio}"`));
  });

  it("la imagen que anuncia existe de verdad", () => {
    const imagen = /property="og:image"[^>]+content="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(existsSync(resolve(raiz, "public", imagen.slice(ENLACES.sitio.length)))).toBe(true);
  });

  /**
   * La URL publicada está escrita a mano en cuatro sitios y ninguno puede
   * importarla. Una etiqueta nueva con la dirección copiada se queda vieja
   * sola el día que el sitio cambie de casa.
   */
  it("ninguna dirección del index apunta a otro sitio publicado", () => {
    for (const url of html.match(/https:\/\/[^"\s]+/g) ?? []) {
      if (url.includes("github.io")) expect(url.startsWith(ENLACES.sitio)).toBe(true);
    }
  });

  /**
   * El fichero CNAME es lo que hace que GitHub sirva el juego en el dominio.
   * Si alguien cambia el dominio en un sitio y no en el otro, las etiquetas
   * que leen los chats apuntarían a una casa donde ya no vive nadie.
   */
  it("el CNAME publica el mismo dominio que dicen las etiquetas", () => {
    expect(leer("public/CNAME").trim()).toBe(new URL(ENLACES.sitio).hostname);
  });

  it("y el README enlaza al mismo sitio", () => {
    expect(leer("README.md")).toContain(ENLACES.sitio);
  });
});

/**
 * La frase que describe el juego estaba escrita de tres maneras distintas.
 * La que importa es la del chat: es lo que lee quien recibe una racha sin
 * saber de qué le hablan.
 */
describe("la descripción del juego, en los sitios que la comparten", () => {
  it.each([
    [
      "og:description",
      () => /property="og:description"[^>]+content="([^"]+)"/.exec(leer("index.html"))?.[1],
    ],
    ["el manifiesto", () => JSON.parse(leer("public/manifest.webmanifest")).description],
    ["package.json", () => JSON.parse(leer("package.json")).description],
  ])("%s dice la misma frase", (_, leerla) => {
    expect(leerla()).toBe(DESCRIPCION);
  });
});

/**
 * Un buscador llega sin esperar a que arranque nada. Si lo único que
 * encuentra es "Cargando pueblos…", eso es todo lo que sabe del juego.
 */
describe("lo que lee un buscador sin ejecutar el juego", () => {
  const html = leer("index.html");
  const cuerpo = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? "";
  const texto = cuerpo
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  it("el cuerpo cuenta de qué va el juego, no solo que está cargando", () => {
    expect(texto).toMatch(/municipios|pueblos/i);
    expect(texto.length).toBeGreaterThan(200);
  });

  /**
   * El título y la descripción que enseña Google no son la frase del chat
   * (DESCRIPCION): quien llega desde un buscador no conoce el juego y busca
   * "qué pueblo tiene más habitantes". Lo que se comprueba es que digan eso y
   * que quepan, porque Google recorta lo que se pasa de largo.
   */
  it("el título y la descripción para el buscador dicen qué se compara y caben", () => {
    const titulo = /<title>([^<]+)<\/title>/.exec(html)?.[1] ?? "";
    const descripcion = /name="description"[^>]+content="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(titulo).toMatch(/habitantes/i);
    expect(titulo.length).toBeLessThanOrEqual(60);
    expect(descripcion).toMatch(/habitantes/i);
    expect(descripcion.length).toBeLessThanOrEqual(160);
  });

  it("se presenta como un juego, con la misma dirección y la misma frase", () => {
    const crudo = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
    expect(crudo).toBeDefined();
    const datos = JSON.parse(crudo ?? "{}");
    expect(datos["@type"]).toBe("VideoGame");
    expect(datos.url).toBe(ENLACES.sitio);
    expect(datos.description).toBe(DESCRIPCION);
  });
});

describe("robots y sitemap", () => {
  it("el robots no cierra la puerta y dice dónde está el sitemap", () => {
    const robots = leer("public/robots.txt");
    expect(robots).toMatch(/User-agent: \*/);
    expect(robots).not.toMatch(/^Disallow: \/$/m);
    expect(robots).toContain(`${ENLACES.sitio}sitemap.xml`);
  });

  it("el sitemap lista la portada, con el dominio de verdad", () => {
    expect(leer("public/sitemap.xml")).toContain(`<loc>${ENLACES.sitio}</loc>`);
  });
});
