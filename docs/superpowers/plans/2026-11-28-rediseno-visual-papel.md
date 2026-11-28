# Rediseño visual «Papel» — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vestir las tres pantallas, los paneles y el pie con la dirección «Papel»: fondo hueso, titulares en serif y la cifra revelada como lo más grande y lo más verde de la pantalla.

**Architecture:** Los colores salen a `src/ui/paleta.ts`, un único objeto que importan tanto `tailwind.config.ts` (para generar las clases) como `src/pruebas/contraste.ts` (para medirlas). La fuente viaja en el repositorio vía `@fontsource`, así que no hay ninguna petición a un tercero. Después, pantalla por pantalla, es cambiar clases: no se toca ni la lógica ni el marcado accesible.

**Tech Stack:** React 18, Tailwind 3.4, Vite 5, Vitest 2 + Testing Library, `@fontsource/fraunces`.

**Spec:** [docs/superpowers/specs/2026-11-28-rediseno-visual-design.md](../specs/2026-11-28-rediseno-visual-design.md)

## Global Constraints

- Mínimo de contraste 4,5:1 (WCAG AA) para todo texto, medido con `informeDeContraste`, que debe devolver `""`.
- Los hex son exactamente los de la tabla del spec. No se inventa ni se ajusta ningún tono sin volver al spec.
- Ninguna petición a un dominio ajeno: nada de `fonts.googleapis.com` ni de ningún CDN.
- No se toca el marcado accesible: regiones `aria-live`, textos `sr-only`, `aria-disabled` de las tarjetas, `role="dialog"`, la trampa de tabulador del panel, el orden de los elementos y el foco visible se quedan como están.
- No se toca la lógica del juego, el generador, el catálogo ni el pipeline.
- Los nombres de la paleta van en castellano, como el resto del código (ver GLOSSARY.md).
- Cada tarea termina con `npm test` en verde antes del commit.

## Review Focus

Lo que el spec exige pero ninguna prueba de hoy vigila:

1. ~~**Los paneles de texto abiertos** no los mide ninguna prueba de contraste.~~ **Falso, comprobado en la revisión final:** `PantallaInicio.test.tsx` y `PantallaResumen.test.tsx` ya abrían los tres paneles y medían su contraste antes de esta rama. El comentario que se citaba dice justo lo contrario: que el detector del despliegue no ve los paneles abiertos y que *por eso* se miden ahí. Las pruebas que añadió la Tarea 7 miden un poco más (incluyen el botón que abre el panel), pero no cerraban ningún hueco.
2. **El pie** (`Pie.tsx`) tampoco, y va en el tono más apagado de la paleta, que es el que menos margen tiene. → prueba en la Tarea 7.
3. **La pantalla de error de `main.tsx`** (no he podido cargar los pueblos) no la mide nada y también cambia de color. → prueba en la Tarea 7.
4. **Un nombre de color mal escrito** (`text-bosqu`) debe devolver `null` y, por tanto, medirse contra el negro por defecto en vez de colarse sin medir. Es el modo de fallo que vuelve la prueba decorativa. → prueba en la Tarea 1.
5. **El fondo de la página vive en `body`**, fuera del árbol que renderiza Testing Library, así que `informeDeContraste` mediría el texto contra blanco y no contra hueso. Si el hueso quedara más oscuro que el blanco, la prueba estaría midiendo un fondo que no existe. → prueba en la Tarea 3.

---

### Task 1: La paleta propia, y que la prueba la mida

**Files:**
- Create: `src/ui/paleta.ts`
- Create: `src/ui/paleta.test.ts`
- Modify: `tailwind.config.ts`
- Modify: `src/pruebas/contraste.ts` (`colorDeClase`)
- Modify: `src/pruebas/contraste.test.ts`

**Interfaces:**
- Produces: `export const PALETA: Record<string, string>` en `src/ui/paleta.ts`, con las claves `hueso`, `papel`, `tinta`, `suave`, `apagado`, `bosque`, `brote`, `teja`, `aviso` y los hex en minúscula. Las tareas siguientes usan las clases `bg-hueso`, `text-tinta`, `border-linea`, etc. **Ojo:** la tabla del spec incluye también `linea` (`#DFD5C4`); va en `PALETA` como los demás.

- [ ] **Step 1: Escribe la prueba de la paleta que falla**

```ts
// src/ui/paleta.test.ts
import { describe, it, expect } from "vitest";
import { PALETA } from "./paleta.js";
import { contraste, MINIMO_AA } from "../pruebas/contraste.js";

/** Cada texto con los fondos sobre los que el diseño lo pone. */
const COMBINACIONES: [texto: string, fondo: string][] = [
  ["tinta", "hueso"], ["tinta", "papel"], ["tinta", "brote"], ["tinta", "aviso"],
  ["suave", "hueso"], ["suave", "papel"], ["suave", "brote"],
  ["apagado", "hueso"], ["apagado", "papel"], ["apagado", "brote"],
  ["bosque", "hueso"], ["bosque", "papel"], ["bosque", "brote"],
  ["teja", "hueso"], ["teja", "papel"],
  ["hueso", "bosque"],
];

describe("la paleta", () => {
  it.each(COMBINACIONES)("%s sobre %s llega al mínimo AA", (texto, fondo) => {
    expect(contraste(PALETA[texto]!, PALETA[fondo]!)).toBeGreaterThanOrEqual(MINIMO_AA);
  });

  it("escribe los hex en minúscula, que es como los devuelve colorDeClase", () => {
    for (const hex of Object.values(PALETA)) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });
});
```

- [ ] **Step 2: Ejecútala y comprueba que falla**

Run: `npx vitest run src/ui/paleta.test.ts`
Expected: FAIL, no existe `./paleta.js`.

- [ ] **Step 3: Escribe `src/ui/paleta.ts`**

Un objeto `PALETA` con los nueve colores de la tabla del spec más `linea`, en minúscula, y un comentario de una línea por color diciendo para qué es. Es el único sitio donde vive un hex.

- [ ] **Step 4: Ejecútala y comprueba que pasa**

Run: `npx vitest run src/ui/paleta.test.ts`
Expected: PASS

- [ ] **Step 5: Escribe las pruebas de `colorDeClase` que fallan**

En `src/pruebas/contraste.test.ts`, dentro del `describe("colorDeClase")` que ya existe:

```ts
it("resuelve un color de la paleta propia", () => {
  expect(colorDeClase("text-bosque", "text")).toBe("#1f4d3f");
  expect(colorDeClase("bg-hueso", "bg")).toBe("#fbf7f0");
});

it("sigue resolviendo la paleta de Tailwind, que no se va de golpe", () => {
  expect(colorDeClase("text-slate-500", "text")).toBe("#64748b");
});

/**
 * El modo de fallo que vuelve decorativa toda esta prueba: un nombre mal
 * escrito que se diera por bueno pasaría sin medirse.
 */
it("devuelve null ante un nombre de la paleta mal escrito", () => {
  expect(colorDeClase("text-bosqu", "text")).toBeNull();
  expect(colorDeClase("bg-hues", "bg")).toBeNull();
});
```

- [ ] **Step 6: Ejecútalas y comprueba que fallan**

Run: `npx vitest run src/pruebas/contraste.test.ts`
Expected: FAIL, `colorDeClase("text-bosque", "text")` devuelve `null`.

- [ ] **Step 7: Enseña la paleta propia a `colorDeClase`**

En `src/pruebas/contraste.ts`, importa `PALETA` y, después de los casos de `white`/`black` y **antes** de la expresión regular de `familia-tono`, busca `resto` en `PALETA`. Si está, devuelve ese hex; si no, sigue como hasta ahora. Los nombres propios no llevan número, así que no chocan con `slate-500`.

- [ ] **Step 8: Ejecuta toda la prueba de contraste**

Run: `npx vitest run src/pruebas/contraste.test.ts src/ui/paleta.test.ts`
Expected: PASS, incluidas las pruebas viejas de la paleta de Tailwind.

- [ ] **Step 9: Mete la paleta en Tailwind**

En `tailwind.config.ts`, `theme.extend.colors = PALETA`. Con `extend` la paleta de Tailwind sigue disponible, que es lo que las pantallas aún usan mientras se migran una a una.

- [ ] **Step 10: Comprueba que las clases nuevas se generan**

Run: `npm run build`
Expected: compila sin error. Después, `grep -r "fbf7f0" dist/assets/*.css` no encuentra nada todavía: ninguna pantalla usa aún la clase, y Tailwind solo genera las que se usan. Es lo esperado, no un fallo.

- [ ] **Step 11: Commit**

```bash
git add src/ui/paleta.ts src/ui/paleta.test.ts tailwind.config.ts src/pruebas/contraste.ts src/pruebas/contraste.test.ts
git commit -m "feat(diseño): la paleta propia, y la prueba de contraste que la mide"
```

---

### Task 2: La fuente de los titulares, dentro del repositorio

**Files:**
- Modify: `package.json` (dependencia)
- Modify: `src/estilos.css`
- Modify: `tailwind.config.ts`
- Create: `src/ui/tipografia.test.ts`

**Interfaces:**
- Consumes: la `theme.extend` de la Tarea 1.
- Produces: la clase `font-titular`, que usan las Tareas 4 a 7.

- [ ] **Step 1: Escribe la prueba que falla**

```ts
// src/ui/tipografia.test.ts
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const estilos = readFileSync(join(process.cwd(), "src", "estilos.css"), "utf8");

describe("la tipografía", () => {
  /** Una fuente de un tercero rompería el jugar sin conexión. */
  it("no trae la fuente de fuera", () => {
    expect(estilos).not.toMatch(/https?:\/\//);
    expect(estilos).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });

  it("importa la fuente desde el paquete que viaja en el repositorio", () => {
    expect(estilos).toContain("@fontsource/fraunces");
  });

  /** SIL OFL: la licencia viaja con la fuente. */
  it("la fuente llega con su licencia", () => {
    const licencia = join(process.cwd(), "node_modules", "@fontsource", "fraunces", "LICENSE");
    expect(() => readFileSync(licencia, "utf8")).not.toThrow();
  });
});
```

- [ ] **Step 2: Ejecútala y comprueba que falla**

Run: `npx vitest run src/ui/tipografia.test.ts`
Expected: FAIL, `estilos.css` no menciona `@fontsource/fraunces`.

- [ ] **Step 3: Instala la fuente**

`npm install @fontsource/fraunces`. Va en `dependencies`, no en `devDependencies`: entra en el paquete que se despliega.

- [ ] **Step 4: Impórtala en `src/estilos.css`**

Importa solo el subconjunto latino y el peso 600, arriba del todo, antes de las directivas de Tailwind. Vite resuelve el `.woff2` y lo saca a `dist/assets` con hash.

- [ ] **Step 5: Declara la familia en Tailwind**

En `theme.extend.fontFamily`, `titular: ["Fraunces", "Georgia", "serif"]`. Georgia detrás no es decorativa: es lo que se ve mientras el `.woff2` carga.

- [ ] **Step 6: Ejecuta la prueba y la compilación**

Run: `npx vitest run src/ui/tipografia.test.ts && npm run build`
Expected: PASS y compilación correcta. Comprueba que hay un `.woff2` en `dist/assets/` y que `dist/` no contiene la cadena `fonts.gstatic`.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/estilos.css tailwind.config.ts src/ui/tipografia.test.ts
git commit -m "feat(diseño): Fraunces para los titulares, servida desde el propio dominio"
```

---

### Task 3: El fondo de la página y el arranque

**Files:**
- Modify: `src/estilos.css`
- Modify: `index.html`
- Modify: `src/ui/paleta.test.ts`

**Interfaces:**
- Consumes: `PALETA` de la Tarea 1.

- [ ] **Step 1: Escribe la prueba que falla**

El fondo vive en `body`, fuera de lo que renderiza Testing Library, así que ninguna prueba de pantalla lo mide. Esto fija lo único que importa de él: que es más claro que el papel de las tarjetas no, pero sí lo bastante claro para que medir contra blanco siga siendo una aproximación segura. En `src/ui/paleta.test.ts`:

```ts
import { luminancia } from "../pruebas/contraste.js";

/**
 * `informeDeContraste` toma el blanco como fondo por defecto porque el hueso
 * de `body` le queda fuera del alcance. Eso solo es honesto mientras el hueso
 * sea casi tan claro como el blanco: si se oscureciera, la prueba estaría
 * aprobando textos contra un fondo que nadie ve.
 */
it("el hueso es casi tan claro como el blanco, que es el fondo que la prueba supone", () => {
  expect(luminancia(PALETA.hueso!)).toBeGreaterThan(0.9 * luminancia("#ffffff"));
});
```

- [ ] **Step 2: Ejecútala y comprueba qué hace**

Run: `npx vitest run src/ui/paleta.test.ts`
Expected: PASS ya desde el principio (el hueso es claro). Es una prueba de guardia, no de desarrollo: existe para que falle el día que alguien oscurezca el fondo sin darse cuenta de lo que arrastra.

- [ ] **Step 3: Pon el fondo y el color por defecto en `body`**

En el `@layer base` de `src/estilos.css`, que ya tiene la regla de `body`, añade `@apply bg-hueso text-tinta;`. Así el rebote del scroll en el móvil enseña hueso y no blanco.

- [ ] **Step 4: Ajusta el arranque en `index.html`**

- `theme-color` pasa de `#0f172a` al hueso `#FBF7F0`.
- El «Cargando pueblos…» y el `<noscript>` llevan su color en línea (son anteriores a que exista la hoja de estilos): pasan al tono `apagado` `#6E6557`, y el `Cargando` pierde el gris azulado `#64748b`.

- [ ] **Step 5: Míralo en el navegador**

Run: `npm run dev`
Expected: el fondo de toda la página es hueso, incluido el espacio por debajo del contenido.

- [ ] **Step 6: Commit**

```bash
git add src/estilos.css index.html src/ui/paleta.test.ts
git commit -m "feat(diseño): el fondo hueso en la página y en el arranque"
```

---

### Task 4: Pantalla de inicio

**Files:**
- Modify: `src/ui/PantallaInicio.tsx`
- Test: `src/ui/PantallaInicio.test.tsx` (ya mide contraste; no hace falta añadir pruebas)

**Interfaces:**
- Consumes: clases de la Tarea 1 y `font-titular` de la Tarea 2.

- [ ] **Step 1: Comprueba de qué punto se parte**

Run: `npx vitest run src/ui/PantallaInicio.test.tsx`
Expected: PASS. Si no, para: hay algo roto de antes.

- [ ] **Step 2: Viste la pantalla**

Según el spec, sección «Las pantallas → Inicio». Sustituye los `slate-*` por la paleta propia: título con `font-titular text-tinta`, entradilla en `suave`, botón del reto `bg-bosque text-hueso`, modo libre con `border-linea text-bosque`, aviso de reto jugado sobre `bg-aviso text-tinta`, rachas separadas por un `border-linea` con la cifra en `tinta` y la etiqueta en `apagado`, enlaces en `apagado`.

- [ ] **Step 3: Ejecuta la prueba**

Run: `npx vitest run src/ui/PantallaInicio.test.tsx`
Expected: PASS, incluido el `informeDeContraste(...) === ""` de los dos estados (con y sin reto jugado).

- [ ] **Step 4: Míralo**

Run: `npm run dev`
Expected: la pantalla se parece a la simulación A. Compruébalo también a 375 px de ancho.

- [ ] **Step 5: Commit**

```bash
git add src/ui/PantallaInicio.tsx
git commit -m "feat(diseño): la pantalla de inicio en Papel"
```

---

### Task 5: Pantalla de ronda y tarjetas

**Files:**
- Modify: `src/ui/PantallaRonda.tsx`
- Modify: `src/ui/TarjetaPueblo.tsx`
- Test: `src/ui/PantallaRonda.test.tsx` (ya mide contraste)

Es la tarea donde está la gracia del rediseño: la cifra revelada tiene que ser lo más grande de la pantalla, por encima de la pregunta.

- [ ] **Step 1: Escribe la prueba de la jerarquía, que falla**

En `src/ui/PantallaRonda.test.tsx`:

```ts
/** `text-3xl` → 3, `text-xl` → 1. jsdom no calcula tamaños, así que se
 *  compara la clase, que es de donde salen. */
const ESCALA = ["xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl"];
const tamano = (elemento: Element): number => {
  const clase = [...elemento.classList].find((c) => /^text-\d?xl$/.test(c));
  return ESCALA.indexOf(clase?.slice("text-".length) ?? "");
};

/**
 * El motivo del rediseño: la cifra es el momento del juego. Si algún día
 * alguien agranda la pregunta, esto lo delata.
 */
it("la cifra revelada es mayor que la pregunta", async () => {
  const usuario = conRelojesFalsos();
  pintar();
  await usuario.click(screen.getByRole("button", { name: /Pedraza/ }));
  // El Contador pinta un <span> suelto dentro del <span> que lleva el tamaño.
  const cifra = (await screen.findByText(/1066 m/)).parentElement!;
  const pregunta = screen.getByRole("heading", { level: 1 });
  expect(tamano(cifra)).toBeGreaterThan(tamano(pregunta));
});
```

`tamano` devuelve `-1` si no encuentra clase, así que una cifra sin tamaño explícito también suspende, que es lo que se quiere. La pregunta lleva `sm:text-3xl` además de `text-2xl`; el `-\d?xl` sin prefijo solo mira la clase base, que es la del móvil.

- [ ] **Step 2: Ejecútala y comprueba que falla**

Run: `npx vitest run src/ui/PantallaRonda.test.tsx`
Expected: FAIL. Hoy la cifra es `text-xl` y la pregunta `text-2xl`: están justo al revés.

- [ ] **Step 3: Viste la ronda**

Según el spec: la línea de racha y reloj en `apagado`, el reloj en `teja` cuando queda poco (ya lo hace, cambia el tono), la pregunta en `font-titular text-tinta`, el veredicto en `bosque` o `teja`, el botón de «Ver resultado» en `bg-bosque text-hueso`, «Dejar la partida» subrayado en `apagado`.

- [ ] **Step 4: Viste la tarjeta**

En `TarjetaPueblo.tsx`: `bg-papel` con `border-linea`; al revelar, la ganadora con `border-bosque bg-brote`. Nombre en `font-titular text-tinta`, provincia en `apagado`, cifra en `bosque` si gana y en `suave` si no, y de un tamaño por encima de la pregunta. El `focus-visible:outline-slate-900` pasa a `outline-bosque`. `aria-disabled` y el `onClick` que ignora en vez de desactivar se quedan como están.

- [ ] **Step 5: Ejecuta las pruebas**

Run: `npx vitest run src/ui/PantallaRonda.test.tsx`
Expected: PASS, las de jerarquía, las de revelado y la de contraste.

- [ ] **Step 6: Míralo**

Run: `npm run dev`
Expected: juega una ronda entera. La cifra domina la pantalla; la ganadora en verde y la otra apagada se distinguen de un vistazo. Compruébalo a 375 px, donde las tarjetas se apilan.

- [ ] **Step 7: Commit**

```bash
git add src/ui/PantallaRonda.tsx src/ui/TarjetaPueblo.tsx src/ui/PantallaRonda.test.tsx
git commit -m "feat(diseño): la ronda en Papel, con la cifra por encima de la pregunta"
```

---

### Task 6: Pantalla de resumen

**Files:**
- Modify: `src/ui/PantallaResumen.tsx`
- Modify: `src/ui/BotonCompartir.tsx`
- Test: `src/ui/PantallaResumen.test.tsx` (ya mide contraste)

- [ ] **Step 1: Comprueba de qué punto se parte**

Run: `npx vitest run src/ui/PantallaResumen.test.tsx`
Expected: PASS.

- [ ] **Step 2: Viste el resumen**

Según el spec: «Se acabó» en `font-titular text-tinta`, la racha final como cifra enorme en `bosque`, el «se te acabó el tiempo» en `teja`, el bloque de la ronda que cerró la partida sobre `bg-papel` con `border-linea` y texto en `suave`, «Otra vez» como botón fantasma con `border-linea text-bosque`, «Volver al inicio» subrayado en `apagado`.

- [ ] **Step 3: El botón de compartir pasa a ser el principal**

En `BotonCompartir.tsx`, `bg-bosque text-hueso` (decisión menor del spec). El aviso de copiado, en `apagado`.

- [ ] **Step 4: Ejecuta la prueba**

Run: `npx vitest run src/ui/PantallaResumen.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/PantallaResumen.tsx src/ui/BotonCompartir.tsx
git commit -m "feat(diseño): la pantalla de resumen en Papel"
```

---

### Task 7: Paneles, pie y pantalla de error

Los tres sitios que cambian de color y que hoy no mide ninguna prueba de contraste. Las pruebas van primero.

**Files:**
- Modify: `src/ui/Panel.tsx`, `src/ui/Pie.tsx`, `src/main.tsx`
- Modify: `src/ui/ComoSeJuega.test.tsx`, `src/ui/DeDondeSalenLosDatos.test.tsx`, `src/ui/AvisoLegal.test.tsx`, `src/ui/Pie.test.tsx`
- Create: `src/ui/PantallaError.tsx` y `src/ui/PantallaError.test.tsx`

- [ ] **Step 1: Escribe las pruebas de contraste de los paneles abiertos**

En cada uno de los tres ficheros de prueba de panel: pinta el componente, abre el panel con `userEvent.click` sobre su botón, y

```ts
expect(informeDeContraste(container)).toBe("");
```

- [ ] **Step 2: Escribe la prueba de contraste del pie**

En `src/ui/Pie.test.tsx`, lo mismo sobre el `container` de `render(<Pie />)`.

- [ ] **Step 3: Saca la pantalla de error de `main.tsx` a su propio componente**

Hoy el JSX del error vive dentro del `.catch` de `main.tsx`, que no se puede renderizar en una prueba. Muévelo a `src/ui/PantallaError.tsx`:

```tsx
export function PantallaError({ error }: { error: unknown }): JSX.Element
```

`main.tsx` pasa a renderizar `<PantallaError error={error} />`. El texto visible no cambia ni una palabra.

- [ ] **Step 4: Escribe su prueba**

```ts
// src/ui/PantallaError.test.tsx
it("lo cuenta y llega al mínimo de contraste", () => {
  const { container } = render(<PantallaError error={new Error("sin red")} />);
  expect(screen.getByText(/No he podido cargar los pueblos/)).toBeInTheDocument();
  expect(screen.getByText(/sin red/)).toBeInTheDocument();
  expect(informeDeContraste(container)).toBe("");
});
```

- [ ] **Step 5: Ejecútalas y comprueba que fallan**

Run: `npx vitest run src/ui/ComoSeJuega.test.tsx src/ui/DeDondeSalenLosDatos.test.tsx src/ui/AvisoLegal.test.tsx src/ui/Pie.test.tsx src/ui/PantallaError.test.tsx`
Expected: las de contraste fallan porque los componentes siguen en `slate-*` sobre el fondo blanco por defecto; la de `PantallaError` falla porque el módulo no existe.

- [ ] **Step 6: Viste los tres**

- `Panel.tsx`: la hoja sobre `bg-papel`, el velo en `bg-tinta/50`, el título en `font-titular text-tinta`, el cuerpo en `suave`, el botón que abre y la × en `apagado`.
- `Pie.tsx`: texto en `apagado`, enlaces subrayados que pasan a `bosque` al pasar por encima.
- `PantallaError.tsx`: texto en `suave`, el detalle del error en `apagado`.

- [ ] **Step 7: Ejecuta las pruebas**

Run: `npx vitest run src/ui/`
Expected: PASS, todas.

- [ ] **Step 8: Commit**

```bash
git add src/ui/Panel.tsx src/ui/Pie.tsx src/main.tsx src/ui/PantallaError.tsx src/ui/PantallaError.test.tsx src/ui/ComoSeJuega.test.tsx src/ui/DeDondeSalenLosDatos.test.tsx src/ui/AvisoLegal.test.tsx src/ui/Pie.test.tsx
git commit -m "feat(diseño): paneles, pie y pantalla de error en Papel, y la prueba de contraste que les faltaba"
```

---

### Task 8: Barrido final

**Files:**
- Modify: cualquiera donde quede un `slate-*`
- Modify: `public/sw.js` (solo si hace falta)
- Modify: `docs/DESIGN.md`

- [ ] **Step 1: Busca lo que se haya quedado atrás**

Run: `grep -rn "slate-\|emerald-\|rose-\|amber-" src --include="*.tsx" --include="*.ts" --include="*.css"`
Expected: nada fuera de `src/pruebas/contraste.test.ts`, donde los colores de Tailwind son el caso de prueba y deben seguir ahí.

- [ ] **Step 2: Arregla lo que aparezca**

Cada resto, a su equivalente de la paleta. Si alguno no tiene equivalente claro, vuelve al spec antes de inventarte un tono.

- [ ] **Step 3: Decide sobre la caché**

Los ficheros de la compilación llevan hash, así que el `.woff2` nuevo no choca con nada cacheado y la página se pide siempre a la red primero. Conclusión: **no hace falta subir `VERSION`**. Verifícalo igualmente: compila, sirve `dist/` sobre una instalación anterior y comprueba que se ve el diseño nuevo sin vaciar la caché a mano.

Run: `npm run build && npm run preview`

- [ ] **Step 4: Apunta la decisión**

Una línea en `docs/DESIGN.md` diciendo dónde vive la paleta (`src/ui/paleta.ts`) y que la prueba de contraste la lee de ahí, para que quien cambie un color sepa que hay una prueba que lo mide.

- [ ] **Step 5: Todo verde**

Run: `npm test && npm run build`
Expected: PASS y compilación correcta.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(diseño): el último barrido de la paleta vieja"
```
