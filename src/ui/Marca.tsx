import { PALETA } from "./paleta.js";

/**
 * La marca del juego: los dos campanarios, en línea y no como `<img>`, para
 * que esté pintada en el primer render y no pida un fichero aparte.
 *
 * El dibujo es el mismo que el de `marca/icono.svg`, del que salen el favicon
 * y los iconos de instalar. Están escritos dos veces porque son dos formatos
 * distintos —uno es un fichero que se rasteriza, el otro un componente—, pero
 * no se confía en que nadie se acuerde: hay una prueba en `src/marca.test.ts`
 * que compara la geometría de los dos y da rojo si se separan.
 *
 * Los colores sí se leen de la paleta, que es de donde tienen que salir.
 *
 * `aria-hidden` porque el título de al lado ya dice el nombre del juego, y
 * oírlo dos veces seguidas no ayuda a nadie.
 */
export function Marca({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true" focusable="false">
      <rect width="512" height="512" rx="112" fill={PALETA.bosque} />

      <polygon points="116,284 184,220 252,284" fill={PALETA.musgo} />
      <rect x="136" y="284" width="96" height="122" fill={PALETA.musgo} />
      <rect x="168" y="318" width="32" height="46" rx="16" fill={PALETA.bosque} />

      <polygon points="260,212 328,140 396,212" fill={PALETA.hueso} />
      <rect x="280" y="212" width="96" height="194" fill={PALETA.hueso} />
      <rect x="312" y="248" width="32" height="46" rx="16" fill={PALETA.bosque} />

      <rect x="96" y="398" width="320" height="18" rx="9" fill={PALETA.musgo} />
    </svg>
  );
}
