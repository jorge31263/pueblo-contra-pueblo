# Tarjeta del resultado para redes — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que al terminar una partida el juego pueda generar un PNG de 1080×1080 con el resultado y pasarlo al menú de compartir del sistema, sin tocar el botón de texto que ya existe.

**Architecture:** El dibujo se parte en dos. Una función pura en `src/dominio/tarjeta.ts` convierte un `Resultado` en una lista de órdenes de dibujo con sus posiciones, tamaños y colores; un pintor en `src/ui/pintarTarjeta.ts` recorre esa lista y la aplica a un `<canvas>`. jsdom no tiene canvas, así que toda la maqueta se prueba sin él, incluido su contraste.

**Tech Stack:** React 18, TypeScript 5.7, Vite 5, Vitest 2, Testing Library. Canvas 2D y `navigator.share`/`canShare` del navegador. Cero dependencias nuevas.

**Spec:** [docs/superpowers/specs/2026-12-03-tarjeta-resultado-design.md](../specs/2026-12-03-tarjeta-resultado-design.md)

## Global Constraints

- Código, comentarios, nombres y mensajes de commit **en castellano**.
- **Cero dependencias nuevas** en `package.json`. Nada de `canvas`, ni rasterizadores, ni librerías de métricas de fuentes.
- **Ninguna petición a terceros.** Lo vigila `src/ui/AvisoLegal.test.tsx`.
- Todo texto a **4,5:1** como mínimo (`MINIMO_AA`), las formas a **3:1** (`MINIMO_NO_TEXTO`).
- Los colores salen de `src/ui/paleta.ts`. Ningún hex suelto.
- La tarjeta **no lleva nombres de pueblos ni cifras de población**.
- La letra es **Fraunces peso 600**, la única cara que el juego lleva. Todos los textos de la tarjeta, sin excepción.
- El botón «Compartir la racha» de `BotonCompartir.tsx` **no se toca**.
- Lado de la tarjeta: **1080**. Marco de `bosque` de **24**.

## Review Focus

Las cinco entradas que la spec implica y que conviene cazar con una prueba, de más a menos probable:

1. **Racha 0.** La tarjeta enseña un solo cuadrado de fallo y la cifra `0`. Un bucle escrito del modo obvio pinta cero cuadrados y deja el hueco vacío. → Task 1.
2. **Racha de cuatro dígitos (999).** Cien cuadrados y una cifra mucho más ancha que `7`. Los dos pueden salirse. → Task 1.
3. **Fraunces que no carga.** Si se dibuja antes de `document.fonts.ready`, el canvas pinta en Georgia y nadie se entera, porque lo que se publica es el PNG. Ya pasó con la vista previa. → Task 2.
4. **Pulsar antes de que la imagen esté lista**, o dos veces seguidas. No puede mandar dos veces ni quedarse colgado. → Task 3.
5. **`navigator.share` existe pero `canShare({files})` da falso**, que es el escritorio. Tiene que descargar, no fallar en silencio. → Task 3.

---

## Task 1: La maqueta pura

**Files:**
- Create: `src/dominio/tarjeta.ts`
- Test: `src/dominio/tarjeta.test.ts`

**Interfaces:**
- Consumes: `Resultado` de `src/dominio/compartir.js`; `fechaLegible` de `src/dominio/semilla.js`; `PALETA` de `src/ui/paleta.js`.
- Produces:
  ```ts
  export const LADO = 1080;
  export const MARCO = 24;
  export type ClaveColor = keyof typeof PALETA;
  export type Orden =
    | { tipo: "fondo"; color: ClaveColor }
    | { tipo: "marco"; color: ClaveColor; grosor: number }
    | { tipo: "cuadro"; x: number; y: number; lado: number; radio: number; color: ClaveColor }
    | { tipo: "texto"; texto: string; centroX: number; yBase: number; tamano: number; color: ClaveColor }
    | { tipo: "marca"; x: number; y: number; lado: number };
  export function maquetaTarjeta(resultado: Resultado): Orden[];
  ```

`maquetaTarjeta` importa `PALETA` de `src/ui/paleta.js`. Es la primera vez que `dominio` mira hacia `ui`, y es deliberado: `paleta.ts` es un objeto de datos sin React, `src/pruebas/contraste.ts` ya lo importa desde fuera de `ui`, y hacer gimnasia de tipos para conservar una separación que nada comprueba sería peor que cruzarla a propósito.

Los textos van siempre centrados: la maqueta no puede medir texto, así que dice el centro y no el borde.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
const diario = { racha: 7, semilla: "2026-12-03", modo: "diario", url: ENLACES.sitio } as const;
const cuadros = (ordenes: Orden[]) => ordenes.filter((o) => o.tipo === "cuadro");

it("pone un cuadrado por acierto y uno de fallo al final", () => {
  const dibujados = cuadros(maquetaTarjeta(diario));
  expect(dibujados).toHaveLength(8);
  expect(dibujados.slice(0, 7).every((c) => c.color === "bosque")).toBe(true);
  expect(dibujados.at(-1)!.color).toBe("teja");
});

it("con racha 0 dibuja solo el fallo", () => {
  const dibujados = cuadros(maquetaTarjeta({ ...diario, racha: 0 }));
  expect(dibujados).toHaveLength(1);
  expect(dibujados[0]!.color).toBe("teja");
});

it.each([0, 1, 9, 10, 11, 29, 30, 100, 999])("con racha %i nada se sale de la tarjeta", (racha) => {
  for (const c of cuadros(maquetaTarjeta({ ...diario, racha }))) {
    expect(c.x).toBeGreaterThanOrEqual(MARCO);
    expect(c.y).toBeGreaterThanOrEqual(MARCO);
    expect(c.x + c.lado).toBeLessThanOrEqual(LADO - MARCO);
    expect(c.y + c.lado).toBeLessThanOrEqual(LADO - MARCO);
  }
});

it("reparte en filas de diez como mucho", () => {
  const filas = new Set(cuadros(maquetaTarjeta({ ...diario, racha: 23 })).map((c) => c.y));
  expect(filas.size).toBe(3);
});

it("dice la fecha en el reto diario y «Modo libre» en el otro", () => {
  expect(textos(maquetaTarjeta(diario))).toContain("3 de diciembre de 2026");
  expect(textos(maquetaTarjeta({ ...diario, modo: "libre" }))).toContain("Modo libre");
});

it("no escribe nada que no sea la marca, la fecha, la racha y la dirección", () => {
  // Protege el anti-objetivo: ni nombres de pueblo ni cifras de población.
  expect(textos(maquetaTarjeta(diario)).sort()).toEqual(
    ["3 de diciembre de 2026", "7", "Pueblo contra pueblo", "de racha", "pueblocontrapueblo.es"].sort(),
  );
});

it("todo lo que pinta llega al mínimo de contraste sobre el fondo", () => {
  for (const orden of maquetaTarjeta({ ...diario, racha: 999 })) {
    if (orden.tipo === "fondo" || orden.tipo === "marca") continue;
    const minimo = orden.tipo === "texto" ? MINIMO_AA : MINIMO_NO_TEXTO;
    expect(contraste(PALETA[orden.color], PALETA.hueso)).toBeGreaterThanOrEqual(minimo);
  }
});
```

- [ ] **Step 2: Correrlas y ver que fallan**

Run: `npx vitest run src/dominio/tarjeta.test.ts`
Expected: FAIL, «Failed to resolve import "./tarjeta.js"».

- [ ] **Step 3: Escribir `src/dominio/tarjeta.ts`**

La dirección que se escribe abajo sale de `ENLACES.sitio` quitándole el
protocolo y la barra final, no copiada a mano: el juego acaba de mudarse de
dominio una vez y una copia más es una que se queda vieja.

Medidas de partida, de la maqueta a tamaño real: marca 150, nombre 54, fecha 30, cifra 300, «de racha» 40, dirección 30, cuadrados de 58 con 14 de separación. Los cuerpos pequeños se afinan en Task 5, no aquí.

La cuadrícula cabe en un hueco fijo centrado de **760×260**. Columnas: `min(racha + 1, 10)`. El lado del cuadrado y la separación salen de ese hueco, encogiendo a la vez desde 58/14 hasta que el bloque entra; el radio es el 24 % del lado. Pasados **150 cuadrados** no se dibuja ninguno y la cifra se queda sola: por debajo de ese tamaño son polvo y no una forma.

- [ ] **Step 4: Correrlas y ver que pasan**

Run: `npx vitest run src/dominio/tarjeta.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/dominio/tarjeta.ts src/dominio/tarjeta.test.ts
git commit -m "feat(tarjeta): la maqueta de la imagen, sin tocar un canvas"
```

---

## Task 2: El pintor

**Files:**
- Create: `src/ui/pintarTarjeta.ts`
- Test: `src/ui/pintarTarjeta.test.ts`

**Interfaces:**
- Consumes: `maquetaTarjeta`, `LADO`, `Orden` de `src/dominio/tarjeta.js`; `PALETA`.
- Produces:
  ```ts
  /** false donde no haya canvas de verdad: jsdom, y navegadores muy viejos. */
  export function hayCanvas(): boolean;
  /** El PNG de la tarjeta. Espera a que Fraunces esté cargada antes de dibujar. */
  export function tarjetaPng(resultado: Resultado): Promise<Blob>;
  ```

El dibujo de la marca sale de `marca/icono.svg` importado con `?raw`, que Vite empaqueta en el build: sin petición de red, una sola fuente del dibujo, y la prueba de `src/marca.test.ts` que compara ese fichero con `Marca.tsx` lo sigue cubriendo. De ese texto se hace un blob URL y se dibuja con `drawImage`.

- [ ] **Step 1: Escribir las pruebas que fallan**

```ts
it("sabe que en jsdom no hay canvas", () => {
  expect(hayCanvas()).toBe(false);
});

/**
 * Si se dibuja antes de que Fraunces esté lista, el canvas pinta en Georgia y
 * nadie se entera, porque lo que se publica es el PNG. Ya pasó con la vista
 * previa. Con `ready` sin resolver, no puede haberse tocado el canvas.
 */
it("no toca el canvas hasta que las fuentes están listas", async () => {
  Object.defineProperty(document, "fonts", {
    value: { ready: new Promise(() => {}) },
    configurable: true,
  });
  const espia = vi.spyOn(HTMLCanvasElement.prototype, "getContext");

  void tarjetaPng(diario);
  await Promise.resolve();
  await Promise.resolve();

  expect(espia).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Correrlas y ver que fallan**

Run: `npx vitest run src/ui/pintarTarjeta.test.ts`
Expected: FAIL, el módulo no existe.

- [ ] **Step 3: Implementar el pintor**

`hayCanvas` comprueba que `getContext("2d")` devuelve algo y que `toBlob` es una función. `tarjetaPng` hace `await document.fonts.ready`, crea el canvas de `LADO`, recorre las órdenes resolviendo cada `ClaveColor` contra `PALETA`, y resuelve con `toBlob`. Los textos con `textAlign = "center"` y la fuente `` `600 ${tamano}px Fraunces, Georgia, serif` ``.

- [ ] **Step 4: Correrlas y ver que pasan**

Run: `npx vitest run src/ui/pintarTarjeta.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/ui/pintarTarjeta.ts src/ui/pintarTarjeta.test.ts
git commit -m "feat(tarjeta): el pintor vuelca la maqueta en un canvas"
```

---

## Task 3: El botón

**Files:**
- Create: `src/ui/BotonImagen.tsx`
- Test: `src/ui/BotonImagen.test.tsx`

**Interfaces:**
- Consumes: `tarjetaPng`, `hayCanvas`; `Resultado`.
- Produces: `export function BotonImagen({ resultado }: { resultado: Resultado }): JSX.Element | null`

Prepara el PNG en un `useEffect` al montarse, **no al pulsar**: Safari exige que `navigator.share` se llame dentro del gesto, y esperar a `toBlob` en el manejador se sale del gesto y la llamada falla. Devuelve `null` si `hayCanvas()` es falso, así que en jsdom no pinta nada y las pruebas de la pantalla de resumen no tienen que fingir un canvas.

- [ ] **Step 1: Escribir las pruebas que fallan**

Las pruebas simulan el módulo del pintor, que en jsdom no puede funcionar:
`vi.mock("./pintarTarjeta.js")`, con `hayCanvas` devolviendo `true` y
`tarjetaPng` un `Blob` que se resuelve cuando la prueba quiera.

```ts
it("no aparece donde no hay canvas", () => {
  hayCanvas.mockReturnValue(false);
  render(<BotonImagen resultado={diario} />);
  expect(screen.queryByRole("button")).toBeNull();
});

it("está deshabilitado mientras prepara la imagen, y lo dice", () => {
  render(<BotonImagen resultado={diario} />);   // tarjetaPng aún sin resolver
  expect(screen.getByRole("button")).toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent(/preparando/i);
});

it("dos pulsaciones seguidas comparten una sola vez", async () => {
  const share = vi.fn().mockReturnValue(new Promise(() => {}));
  Object.assign(navigator, { share, canShare: () => true });
  render(<BotonImagen resultado={diario} />);
  await resolverLaImagen();

  const boton = screen.getByRole("button");
  await userEvent.click(boton);
  await userEvent.click(boton);

  expect(share).toHaveBeenCalledTimes(1);
});

it("descarga cuando canShare no acepta ficheros", async () => {
  Object.assign(navigator, { share: vi.fn(), canShare: () => false });
  render(<BotonImagen resultado={diario} />);
  await resolverLaImagen();
  await userEvent.click(screen.getByRole("button"));

  expect(navigator.share).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent(/descargad/i);
});
```

- [ ] **Step 2: Correrlas y ver que fallan** — Expected: FAIL, el módulo no existe.
- [ ] **Step 3: Implementar el botón.** Comparte con `navigator.share({ files: [new File([blob], "pueblo-contra-pueblo.png", { type: "image/png" })] })`, solo el fichero y sin texto. Si `canShare` no acepta ficheros, descarga con un `<a download>` y lo dice en la línea `aria-live`, con el mismo patrón que `BotonCompartir.tsx`.
- [ ] **Step 4: Correrlas y ver que pasan** — Expected: PASS
- [ ] **Step 5: Commit** — `feat(tarjeta): un segundo botón que comparte la imagen`

---

## Task 4: Ponerlo en la pantalla de resumen

**Files:**
- Modify: `src/ui/PantallaResumen.tsx`
- Test: `src/ui/PantallaResumen.test.tsx`

- [ ] **Step 1: Escribir la prueba que falla** — que el grupo de acciones sigue teniendo su `gap-3` y que el botón de texto sigue ahí intacto.
- [ ] **Step 2: Correrla y ver que falla**
- [ ] **Step 3: Meter `<BotonImagen>` bajo `<BotonCompartir>`**, dentro del mismo grupo de acciones.
- [ ] **Step 4: Correr `npm test` entero** — Expected: PASS, ninguna prueba de la pantalla de resumen rota.
- [ ] **Step 5: Commit** — `feat(resumen): la racha también se puede publicar como imagen`

---

## Task 5: Medir el PNG y afinar

**Files:**
- Modify: `src/dominio/tarjeta.ts`

La medición es fuera del repositorio: un script de usar y tirar que lee el PNG, como el que se usó con la vista previa. No queda nada comprometido.

- [ ] **Step 1: Generar la tarjeta de verdad** en el navegador, con racha 7, 0, 23 y 999, y guardarlas.
- [ ] **Step 2: Medir los píxeles de tinta** de cada una: aire arriba y abajo, huecos entre bloques, márgenes de la cuadrícula y del nombre.
- [ ] **Step 3: Subir los cuerpos pequeños.** La fecha, el «de racha» y la dirección se eligieron con una sans; en Fraunces a 30 se leen peor y hay que subirlos.
- [ ] **Step 4: Comprobar que la de 999 cabe** y que la cifra de cuatro dígitos no toca el marco. Es lo único que la prueba automática no puede medir.
- [ ] **Step 5: Commit** — `fix(tarjeta): las medidas, salidas de medir el PNG y no de mirarlo`

---

## Task 6: El ADR y el índice

**Files:**
- Create: `docs/adr/0015-la-racha-se-publica-como-imagen.md`
- Modify: `docs/DESIGN.md`

- [ ] **Step 1: Escribir el ADR.** Por qué una imagen generada en el navegador y no una vista previa por racha (y por qué eso no contradice el ADR 0013, que trata del enlace); por qué dos botones y no uno; por qué fondo claro, con los números de contraste.
- [ ] **Step 2: Añadir la fila al índice de `docs/DESIGN.md`.**
- [ ] **Step 3: Correr `npm test`** — Expected: PASS, incluida `src/pruebas/documentacion.test.ts`.
- [ ] **Step 4: Commit** — `docs(adr): la racha se publica como imagen, no como enlace`

---

## Al terminar

- `npm test`, `npx tsc --noEmit`, `npm run build`.
- El detector de anti-patrones a 1280x800 y 390x844, que es lo que corre al publicar.
- Mirar las cuatro tarjetas generadas, una al lado de otra.
