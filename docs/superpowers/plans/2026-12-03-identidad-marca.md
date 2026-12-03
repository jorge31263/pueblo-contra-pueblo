# Plan: una cara propia para el juego

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el juego tenga marca propia —dos campanarios— en la pestaña, en el móvil y en la vista previa que dibujan los chats al pegar el enlace.

**Architecture:** Las fuentes SVG viven en `marca/`; los PNG se generan a mano con `rsvg-convert` y se comprometen en `public/`, como ya se hizo con los iconos. El nombre de la vista previa va a trazos leyendo la propia Fraunces del repositorio, así que ningún SVG depende de una fuente instalada. Ninguna dependencia nueva entra en `package.json`.

**Tech Stack:** React 18, TypeScript 5.7, Vite 5, Tailwind 3.4, Vitest 2. Para generar: `rsvg-convert` (ya instalado) y `fontTools` en un entorno desechable.

**Spec:** [docs/superpowers/specs/2026-12-03-identidad-design.md](../specs/2026-12-03-identidad-design.md)

## Global Constraints

- Todo el código, los comentarios, los nombres y los commits, **en castellano**.
- **Nada entra en `package.json`**: ni dependencias ni devDependencies.
- La terminología sigue `GLOSSARY.md`, listas `_Avoid_` incluidas. **«Tarjeta» está cogida** por la de un pueblo: esto es una **vista previa**.
- Los colores salen de `src/ui/paleta.ts`. Un hex suelto no pasa.
- Hex en minúscula: `/^#[0-9a-f]{6}$/`.
- Ningún texto por debajo de **4,5:1** (ADR 0012). Las formas, **3:1** (`MINIMO_NO_TEXTO`).
- URL publicada: `https://jorge31263.github.io/pueblo-contra-pueblo/`.
- Descripción única, literal: `Dos pueblos, una pregunta. Acierta cuál gana y encadena la racha más larga que puedas.`
- `musgo` es color de marca, **nunca de texto**.
- El juego funciona sin conexión: **ninguna petición a terceros**.
- Co-autoría en cada commit: `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`

## Review Focus

Cinco cosas que el diseño da por supuestas y que ninguna tarea probaría sola. Cada una lleva su prueba en la tarea que le toca.

1. **El icono a 16 px.** Medir el color no dice nada de la forma: una torre de 20 unidades sobre 512 desaparece al encoger. → Task 1.
2. **La máscara recortada.** Android recorta el icono enmascarable con la forma que quiera; lo que caiga fuera del 80 % central se pierde, y puede ser una torre entera. → Task 2.
3. **La vista previa que no carga.** Una `og:image` relativa, o apuntando a un fichero que no está, deja el enlace sin vista previa y nadie se entera, porque el juego se ve igual de bien. → Task 4.
4. **Un `<text>` en los SVG de `marca/`.** `rsvg-convert` lo pintaría con otra fuente sin avisar, y el PNG comprometido saldría con una letra que no es la del juego. → Task 3.
5. **`musgo` escrito como color de texto.** Llega a 3:1, no a 4,5:1. Si alguien escribe `text-musgo` en un componente que ninguna pantalla probada pinta, la prueba de contraste no lo ve. → Task 1.

---

## Task 1: El dibujo y el color que le falta a la paleta

**Files:**
- Create: `marca/icono.svg`
- Modify: `src/ui/paleta.ts`
- Test: `src/ui/paleta.test.ts`, `src/marca.test.ts`

**Interfaces:**
- Produces: `PALETA.musgo` (`"#7fa89a"`), y el fichero `marca/icono.svg` con `viewBox="0 0 512 512"`.

- [ ] **Step 1: Escribir las pruebas que fallan**

En `src/ui/paleta.test.ts`, dentro de `describe("la paleta")`:

```ts
/**
 * `musgo` es la torre baja del icono. A 16 px es lo único que impide que el
 * icono sea un cuadrado verde, así que tiene que separarse del fondo por el
 * mínimo que la WCAG pide para formas (1.4.11).
 */
it("musgo se separa del fondo de la marca lo que pide una forma", () => {
  expect(contraste(PALETA.musgo, PALETA.bosque)).toBeGreaterThanOrEqual(MINIMO_NO_TEXTO);
});

/** No llega a 4,5:1, así que como color de letra está prohibido. */
it("y nadie lo usa de color de texto, porque no llega al mínimo de lectura", () => {
  expect(contraste(PALETA.musgo, PALETA.bosque)).toBeLessThan(MINIMO_AA);
  const componentes = readdirSync(join(process.cwd(), "src", "ui"))
    .filter((n) => n.endsWith(".tsx") && !n.endsWith(".test.tsx"));
  for (const nombre of componentes) {
    expect(readFileSync(join(process.cwd(), "src", "ui", nombre), "utf8")).not.toContain("text-musgo");
  }
});
```

Crear `src/marca.test.ts`. **Va en `src/` aunque pruebe ficheros de `marca/`**,
porque `vite.config.ts` solo recoge pruebas de `pipeline/` y de `src/`, y
`tsconfig.json` solo compila esas dos: una prueba en `marca/` no se ejecutaría
nunca y nadie se daría cuenta. Es lo mismo que hace `src/instalable.test.ts`,
que lee `public/` y el `index.html` desde dentro de `src/`.

```ts
const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), "utf8");
const icono = leer("marca/icono.svg");

/** Un hex suelto se escaparía de la prueba de contraste: no está en la paleta. */
it("solo usa colores de la paleta", () => {
  const hex = [...icono.matchAll(/#[0-9a-fA-F]{6}/g)].map((m) => m[0]);
  expect(hex).not.toEqual([]);
  for (const color of hex) expect(Object.values(PALETA)).toContain(color);
});

/**
 * A 16 px cada píxel son 32 unidades del viewBox. Lo que mida menos de eso
 * desaparece, y si lo que desaparece es una torre el icono se queda en un
 * cuadrado verde.
 */
it("no tiene ninguna pieza que se pierda a 16 px", () => {
  const anchos = [...icono.matchAll(/<rect[^>]*\swidth="(\d+)"/g)].map((m) => Number(m[1]));
  const dibujo = anchos.filter((a) => a < 512);
  expect(dibujo).not.toEqual([]);
  for (const ancho of dibujo) expect(ancho).toBeGreaterThanOrEqual(32);
});
```

- [ ] **Step 2: Ejecutarlas y ver que fallan**

Run: `npm test -- src/ui/paleta.test.ts src/marca.test.ts`
Expected: FAIL — `PALETA.musgo` no existe y `marca/icono.svg` tampoco.

- [ ] **Step 3: Añadir `musgo` a `PALETA` en `src/ui/paleta.ts`**

`musgo: "#7fa89a"`, con su comentario de bloque, al lado de `linea`: es color de marca, no de interfaz, y da 3,64:1 sobre `bosque`. Decir en el comentario que como letra no vale.

- [ ] **Step 4: Dibujar `marca/icono.svg`**

`viewBox="0 0 512 512"`. Cuadrado de fondo `bosque` con `rx="112"`, el mismo radio que el icono de hoy. Dos torres de base 96 y tejado a dos aguas: la izquierda en `musgo`, más baja; la derecha en `hueso`, más alta. Cada una con su ventana en `bosque`, de 32 de ancho. Un suelo en `musgo` que las une. Comentario arriba diciendo qué es y que los PNG salen de aquí.

- [ ] **Step 5: Ejecutarlas y ver que pasan**

Run: `npm test -- src/ui/paleta.test.ts src/marca.test.ts`
Expected: PASS

- [ ] **Step 6: Mirar el icono a 16 px de verdad**

Abrir `marca/icono.svg` en el navegador a 512, 32 y 16 px. Las dos torres tienen que distinguirse a 16. Si no, cambiar las proporciones y volver al paso 5.

- [ ] **Step 7: Commit**

```bash
git add marca/icono.svg src/marca.test.ts src/ui/paleta.ts src/ui/paleta.test.ts
git commit -m "feat(marca): dos campanarios, y el verde que les falta a la paleta"
```

---

## Task 2: Los iconos generados, y cómo volver a generarlos

**Files:**
- Create: `marca/mascara.svg`, `marca/GENERAR.md`
- Modify: `public/iconos/icono.svg`, `public/iconos/icono-{180,192,512}.png`, `public/iconos/mascara-512.png`
- Test: `src/marca.test.ts`

**Interfaces:**
- Consumes: `marca/icono.svg` de la Task 1.
- Produces: `tamanoPng(ruta: string): { ancho: number; alto: number }` en `src/marca.test.ts`, que lee la cabecera IHDR.

- [ ] **Step 1: Escribir las pruebas que fallan**

En `src/marca.test.ts`:

```ts
/** Los 8 bytes de firma, 4 de longitud y 4 de tipo; luego ancho y alto. */
function tamanoPng(ruta: string): { ancho: number; alto: number } {
  const bytes = readFileSync(ruta);
  return { ancho: bytes.readUInt32BE(16), alto: bytes.readUInt32BE(20) };
}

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
 */
it("la máscara deja el dibujo dentro de la zona segura", () => {
  const mascara = leer("marca/mascara.svg");
  const coordenadas = [...mascara.matchAll(/\s(?:x|y)="(\d+)"/g)].map((m) => Number(m[1]));
  expect(coordenadas).not.toEqual([]);
  for (const valor of coordenadas) {
    expect(valor).toBeGreaterThanOrEqual(52);
    expect(valor).toBeLessThanOrEqual(460);
  }
});
```

- [ ] **Step 2: Ejecutarlas y ver que fallan**

Run: `npm test -- src/marca.test.ts`
Expected: FAIL — el SVG servido es el viejo y `marca/mascara.svg` no existe.

- [ ] **Step 3: Dibujar `marca/mascara.svg`**

El mismo dibujo que `icono.svg` pero sin esquinas redondeadas —el fondo `bosque` llena los 512— y con las torres encogidas al 80 % central: nada por debajo de 52 ni por encima de 460.

- [ ] **Step 4: Generar los artefactos**

```bash
cp marca/icono.svg public/iconos/icono.svg
for lado in 180 192 512; do rsvg-convert -w $lado -h $lado marca/icono.svg -o public/iconos/icono-$lado.png; done
rsvg-convert -w 512 -h 512 marca/mascara.svg -o public/iconos/mascara-512.png
```

- [ ] **Step 5: Escribir `marca/GENERAR.md`**

Qué hay en `marca/`, los comandos de arriba tal cual, y por qué los PNG se comprometen en vez de generarse en el build: se hacen una vez y una dependencia nueva para eso no sale a cuenta.

- [ ] **Step 6: Ejecutar las pruebas y ver que pasan**

Run: `npm test -- src/marca.test.ts src/instalable.test.ts`
Expected: PASS — también las de `instalable`, que comprueban que los iconos del manifiesto existen.

- [ ] **Step 7: Commit**

```bash
git add marca/ public/iconos/
git commit -m "feat(marca): los iconos salen del dibujo nuevo"
```

---

## Task 3: La vista previa que ven los chats

**Files:**
- Create: `marca/trazos.py`, `marca/vistaprevia.svg`, `public/vistaprevia-1.png`
- Modify: `marca/GENERAR.md`, `src/enlaces.ts`
- Test: `src/marca.test.ts`

**Interfaces:**
- Consumes: `marca/icono.svg` de la Task 1, `tamanoPng` de la Task 2.
- Produces: `public/vistaprevia-1.png` (1200×630) y `DESCRIPCION`, exportada desde `src/enlaces.ts`:
  `"Dos pueblos, una pregunta. Acierta cuál gana y encadena la racha más larga que puedas."`

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
it("la vista previa mide lo que esperan los chats", () => {
  expect(tamanoPng("public/vistaprevia-1.png")).toEqual({ ancho: 1200, alto: 630 });
});

/**
 * `rsvg-convert` usa las fuentes del sistema, y Fraunces no está instalada.
 * Un `<text>` saldría pintado con otra letra sin que nadie se entere, porque
 * lo que se publica es el PNG y el PNG ya está hecho.
 */
it.each(["icono", "mascara", "vistaprevia"])("%s.svg no depende de ninguna fuente instalada", (nombre) => {
  expect(leer(`marca/${nombre}.svg`)).not.toMatch(/<text[\s>]/);
});

it("la vista previa dice el nombre y la frase del juego", () => {
  const svg = leer("marca/vistaprevia.svg");
  expect(svg).toContain("Pueblo contra pueblo");
  expect(svg).toContain(DESCRIPCION);
});
```

`DESCRIPCION` se importa de `src/enlaces.ts`, donde la crea el paso 3. El texto
va además en el SVG como comentario al lado de los trazos: una curva no se lee,
y sin el comentario nadie sabría qué dice el dibujo ni cómo regenerarlo.

- [ ] **Step 2: Ejecutarlas y ver que fallan**

Run: `npm test -- src/marca.test.ts`
Expected: FAIL — no existen ni `DESCRIPCION`, ni `vistaprevia.svg`, ni el PNG.

- [ ] **Step 3: Crear `DESCRIPCION` en `src/enlaces.ts`**

Constante exportada aparte de `ENLACES`, con la frase literal del encabezado.
Comentario: es lo que lee quien recibe una racha sin saber qué es esto, y va
escrita en cuatro sitios que no pueden importarla —el SVG, el `index.html`, el
manifiesto y el `package.json`—, así que lo que los mantiene juntos son las
pruebas.

- [ ] **Step 4: Escribir `marca/trazos.py`**

Convierte una cadena en `<path>` leyendo el `.woff2` del repositorio. Es el único trozo que el plan fija entero, porque la API no lo deja adivinar:

```python
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

def trazos(ruta_woff2: str, texto: str, tamano: float) -> tuple[list[str], float]:
    fuente = TTFont(ruta_woff2)
    glifos, cmap = fuente.getGlyphSet(), fuente.getBestCmap()
    escala = tamano / fuente["head"].unitsPerEm
    partes, x = [], 0.0
    for caracter in texto:
        nombre = cmap[ord(caracter)]
        pluma = SVGPathPen(glifos)
        glifos[nombre].draw(pluma)
        if (d := pluma.getCommands()):
            partes.append(f'<path transform="translate({x:.2f} 0) scale({escala:.5f} {-escala:.5f})" d="{d}"/>')
        x += glifos[nombre].width * escala
    return partes, x
```

La `y` va invertida porque en una fuente crece hacia arriba y en un SVG hacia abajo. Comprobado: «Pueblo contra pueblo» da 18 glifos con trazo y 1031,5 px de ancho a cuerpo 100.

- [ ] **Step 5: Componer `marca/vistaprevia.svg`**

1200×630, fondo `bosque`. El dibujo de los campanarios a la izquierda y, a la derecha, el nombre en `hueso` y la frase en `musgo`, los dos a trazos. Un comentario arriba con el texto en claro y con el comando que lo regenera.

- [ ] **Step 6: Generar el PNG y apuntar el comando**

```bash
rsvg-convert -w 1200 -h 630 marca/vistaprevia.svg -o public/vistaprevia-1.png
```

Añadirlo a `marca/GENERAR.md`, junto con cómo montar el entorno desechable de `fontTools` y por qué el fichero lleva el `-1`: los chats cachean la imagen por su dirección, así que un rediseño futuro necesita un nombre nuevo.

- [ ] **Step 7: Ejecutar las pruebas y ver que pasan**

Run: `npm test -- src/marca.test.ts`
Expected: PASS

- [ ] **Step 8: Mirar el PNG**

Abrirlo. Que se lea la frase entera y que no se salga nada por los bordes.

- [ ] **Step 9: Commit**

```bash
git add marca/ public/vistaprevia-1.png
git commit -m "feat(marca): la vista previa que ven los chats"
```

---

## Task 4: Que el enlace se presente solo

**Files:**
- Modify: `index.html`, `src/enlaces.ts`, `public/manifest.webmanifest`, `package.json`
- Test: `src/instalable.test.ts`

**Interfaces:**
- Consumes: `public/vistaprevia-1.png` y `DESCRIPCION` de la Task 3.
- Produces: `ENLACES.sitio` (`"https://jorge31263.github.io/pueblo-contra-pueblo/"`, con barra final).

- [ ] **Step 1: Escribir las pruebas que fallan**

En `src/instalable.test.ts`, un `describe` nuevo:

```ts
describe("cómo se presenta el enlace en un chat", () => {
  const html = leer("index.html");

  it.each(["og:type", "og:url", "og:title", "og:description", "og:image", "og:locale"])(
    "trae %s", (propiedad) => {
      expect(html).toMatch(new RegExp(`<meta[^>]+property="${propiedad}"[^>]+content="[^"]+"`));
    },
  );

  it("pide la vista previa grande, no el recuadro pequeño", () => {
    expect(html).toMatch(/name="twitter:card"[^>]+content="summary_large_image"/);
  });

  /**
   * Un rastreador no tiene desde dónde resolver una ruta relativa: lo que no
   * sea absoluto se queda sin vista previa, y el juego se ve igual de bien,
   * así que nadie se entera.
   */
  it.each(["og:url", "og:image"])("%s es absoluta", (propiedad) => {
    const valor = new RegExp(`property="${propiedad}"[^>]+content="([^"]+)"`).exec(html)![1]!;
    expect(valor.startsWith(ENLACES.sitio)).toBe(true);
  });

  it("y la imagen que anuncia existe de verdad", () => {
    const imagen = /property="og:image"[^>]+content="([^"]+)"/.exec(html)![1]!;
    expect(existsSync(resolve(raiz, "public", imagen.slice(ENLACES.sitio.length)))).toBe(true);
  });

  /** Una URL copiada a mano en una etiqueta nueva se queda vieja sola. */
  it("ninguna URL del index apunta a otro sitio publicado", () => {
    for (const url of html.match(/https:\/\/[^"\s]+/g) ?? []) {
      if (url.includes("github.io")) expect(url.startsWith(ENLACES.sitio)).toBe(true);
    }
  });

  it("el README enlaza al mismo sitio", () => {
    expect(leer("README.md")).toContain(ENLACES.sitio);
  });
});

describe("la descripción del juego, en los tres sitios donde está escrita", () => {
  it.each([
    ["index.html", () => /name="description"[^>]+content="([^"]+)"/.exec(leer("index.html"))![1]],
    ["og:description", () => /property="og:description"[^>]+content="([^"]+)"/.exec(leer("index.html"))![1]],
    ["el manifiesto", () => JSON.parse(leer("public/manifest.webmanifest")).description],
    ["package.json", () => JSON.parse(leer("package.json")).description],
  ])("%s dice la misma frase", (_, leerla) => {
    expect(leerla()).toBe(DESCRIPCION);
  });
});
```

- [ ] **Step 2: Ejecutarlas y ver que fallan**

Run: `npm test -- src/instalable.test.ts`
Expected: FAIL — no hay ninguna etiqueta OpenGraph y las tres descripciones no coinciden.

- [ ] **Step 3: Añadir `sitio` a `ENLACES` en `src/enlaces.ts`**

La URL publicada, con barra final, junto a las del repositorio que ya están ahí. `DESCRIPCION` ya existe desde la Task 3.

- [ ] **Step 4: Escribir las etiquetas en `index.html`**

El bloque del diseño, con `canonical`, las seis `og:`, el ancho y el alto de la imagen y `twitter:card`. Cambiar también la `meta name="description"` por la frase elegida.

- [ ] **Step 5: Igualar la descripción en el manifiesto y en `package.json`**

- [ ] **Step 6: Ejecutar las pruebas y ver que pasan**

Run: `npm test -- src/instalable.test.ts && npx tsc --noEmit`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add index.html src/enlaces.ts src/instalable.test.ts public/manifest.webmanifest package.json
git commit -m "feat(compartir): el enlace se presenta con cara, nombre y una sola frase"
```

---

## Task 5: La marca en la pantalla de inicio

**Files:**
- Create: `src/ui/Marca.tsx`
- Modify: `src/ui/PantallaInicio.tsx`
- Test: `src/ui/PantallaInicio.test.tsx`

**Interfaces:**
- Consumes: `PALETA.musgo` de la Task 1.
- Produces: `Marca({ className }: { className?: string })`, un `<svg>` en línea.

- [ ] **Step 1: Escribir las pruebas que fallan**

En `src/ui/PantallaInicio.test.tsx`:

```ts
/**
 * El h1 de debajo ya dice el nombre. Un lector de pantalla que leyera las dos
 * cosas lo diría dos veces seguidas.
 */
it("enseña la marca encima del título, y callada", () => {
  pintar();
  const svg = document.querySelector("svg");
  expect(svg).not.toBeNull();
  expect(svg!.getAttribute("aria-hidden")).toBe("true");
  expect(svg!.compareDocumentPosition(screen.getByRole("heading", { level: 1 })))
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

/**
 * Ningún verde puede verse a la vez sobre el fondo oscuro y sobre el claro de
 * la página. Sin su cuadrado detrás, la torre baja desaparece.
 */
it("la marca lleva su propio fondo, no el de la página", () => {
  pintar();
  const fondos = [...document.querySelectorAll("svg rect")].map((r) => r.getAttribute("fill"));
  expect(fondos[0]).toBe(PALETA.bosque);
});
```

Y la prueba de contraste de esa pantalla, que ya existe, tiene que seguir en verde.

- [ ] **Step 2: Ejecutarlas y ver que fallan**

Run: `npm test -- src/ui/PantallaInicio.test.tsx`
Expected: FAIL — no hay ningún `svg` en la pantalla.

- [ ] **Step 3: Escribir `src/ui/Marca.tsx`**

El mismo dibujo de `marca/icono.svg`, en línea y con los colores leídos de `PALETA` en vez de escritos. `aria-hidden="true"` y sin `role`. Comentario explicando que se copia a mano del SVG y que lo que los mantiene iguales es el ojo, no una prueba: son dos formatos distintos y no vale la pena generar uno del otro.

- [ ] **Step 4: Colocarla en `PantallaInicio`**

Encima del `h1`, dentro del bloque del titular, a un tamaño que no compita con él.

- [ ] **Step 5: Ejecutar las pruebas y ver que pasan**

Run: `npm test -- src/ui/PantallaInicio.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/ui/Marca.tsx src/ui/PantallaInicio.tsx src/ui/PantallaInicio.test.tsx
git commit -m "feat(inicio): el juego tiene cara también mientras se juega"
```

---

## Task 6: El pie, recompuesto

**Files:**
- Modify: `src/ui/Pie.tsx`
- Test: `src/ui/Pie.test.tsx`

- [ ] **Step 1: Escribir la prueba que falla**

La prueba de la fórmula de atribución **ya existe** en `src/ui/Pie.test.tsx` y
es la red que protege esta tarea: tiene que seguir en verde sin tocarla. La
nueva es solo esta:

```ts
it("se separa del juego con una línea, no con un hueco", () => {
  const { container } = render(<Pie />);
  expect(container.querySelector("footer")!.className).toMatch(/\bborder-t\b/);
});
```

- [ ] **Step 2: Ejecutarla y ver que falla**

Run: `npm test -- src/ui/Pie.test.tsx`
Expected: FAIL en la nueva — hoy el pie no tiene línea. Las demás, en verde.

- [ ] **Step 3: Recomponer `Pie.tsx`**

Línea `border-t border-linea` arriba, con su aire por encima, y las tres frases con el mismo ritmo que el resto de la página. El texto no se toca.

- [ ] **Step 4: Ejecutar las pruebas y ver que pasan**

Run: `npm test -- src/ui/Pie.test.tsx`
Expected: PASS, y la prueba de contraste del pie también.

- [ ] **Step 5: Commit**

```bash
git add src/ui/Pie.tsx src/ui/Pie.test.tsx
git commit -m "fix(pie): una línea lo separa del juego, y el texto se queda igual"
```

---

## Task 7: Que el service worker se entere

**Files:**
- Modify: `public/sw.js`
- Test: `src/instalable.test.ts`

**Interfaces:**
- Consumes: los artefactos de las Task 2 y 3.

- [ ] **Step 1: Escribir la prueba que falla**

En el `describe("lo que el service worker guarda al instalarse")` que ya existe:

```ts
/**
 * La vista previa solo la piden los rastreadores de los chats. Guardarla sería
 * regalarle a cada jugador unos cuantos kB que no va a mirar nunca.
 */
it("no guarda la vista previa, que no la pide nadie que juegue", () => {
  expect(basicos.some((r) => r.includes("vistaprevia"))).toBe(false);
});
```

- [ ] **Step 2: Ejecutarla y verla pasar, y comprobar que sirve**

Run: `npm test -- src/instalable.test.ts`
Expected: PASS. Añadir `"./vistaprevia-1.png"` a `BASICOS` a mano, ver que falla, y quitarlo. Una prueba que nace en verde no ha demostrado nada.

- [ ] **Step 3: Subir `VERSION` en `public/sw.js`**

De `pcp-v2` a `pcp-v3`: cambian `index.html` y los iconos, y sin subirla los que ya tengan el juego instalado seguirían con los de antes.

- [ ] **Step 4: Ejecutar la suite entera**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add public/sw.js src/instalable.test.ts
git commit -m "fix(sw): versión nueva de caché, y la vista previa fuera"
```

---

## Task 8: Dejarlo escrito

**Files:**
- Create: `docs/adr/0013-una-sola-vista-previa-al-compartir.md`
- Modify: `docs/DESIGN.md`, `GLOSSARY.md`
- Test: `src/pruebas/documentacion.test.ts` (ya existe; tiene que seguir en verde)

- [ ] **Step 1: Escribir el ADR 0013**

Título exacto: `# Una sola vista previa al compartir, no una por racha`. Mismo formato que los demás, con `status`. Cuenta: que la racha no puede llegar al servidor porque el fragmento del enlace no se envía; la alternativa de las 21 páginas estáticas con su rebote y su techo de 20; y el motivo de fondo, que el dato ya va en el texto del mensaje, dos centímetros más arriba.

- [ ] **Step 2: Añadirlo al índice de `docs/DESIGN.md`**

Una fila más, con el título copiado tal cual: hay una prueba que compara los dos.

- [ ] **Step 3: Actualizar la sección *Contraste* de `docs/DESIGN.md`**

Hoy dice que todos los colores son de interfaz y que el mínimo es 4,5:1 para todo. Añadir que `musgo` es color de marca, que se mide contra 3:1 por ser forma y no letra, y que por eso tiene prohibido ser color de texto.

- [ ] **Step 4: Añadir «vista previa» a `GLOSSARY.md`**

En el apartado que le corresponda, con su `_Avoid_: tarjeta, card, preview, miniatura`, y una línea diciendo que «tarjeta» ya es la de un pueblo.

- [ ] **Step 5: Ejecutar la suite entera**

Run: `npm test && npx tsc --noEmit`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add docs/ GLOSSARY.md
git commit -m "docs: por qué la vista previa es una sola"
```

---

## Al terminar

- [ ] `npm test && npx tsc --noEmit && npm run build`
- [ ] Servir `dist/` y pasar el detector a 1280 y a 390, como hace el CI:
      `npx vite preview --port 4173` y `npx --yes impeccable@4.11.1 detect --no-advisory --viewport 390x844 http://localhost:4173`
- [ ] Pegar la URL publicada en un validador de OpenGraph y ver la vista previa.
      Esto solo se puede comprobar **después** de desplegar: hasta entonces la
      imagen no existe en ninguna dirección pública.
- [ ] Revisión de la rama entera con `superpowers:requesting-code-review`.
