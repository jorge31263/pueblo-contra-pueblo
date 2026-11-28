import type { Config } from "tailwindcss";
import { PALETA } from "./src/ui/paleta.js";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  // `extend` y no `colors` a secas: la paleta de Tailwind sigue disponible
  // mientras quede una pantalla por vestir, y la prueba de contraste tiene
  // pruebas propias que siguen midiendo sus grises.
  theme: { extend: { colors: PALETA } },
} satisfies Config;
