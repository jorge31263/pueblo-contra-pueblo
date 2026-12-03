import { ENLACES } from "../enlaces.js";

/**
 * El Nomenclátor del IGN es CC-BY 4.0 y obliga a reconocer la fuente donde se
 * publiquen los datos derivados, con esa fórmula exacta. No es decoración: es
 * la condición de la licencia con la que se usan los datos.
 */
export function Pie() {
  return (
    /*
     * La línea y no un hueco: sin ella el pie flotaba a la misma distancia a
     * la que se separan dos párrafos del juego, y se leía como un bloque más
     * en vez de como la letra pequeña del final.
     */
    <footer className="mx-auto max-w-3xl border-t border-linea px-4 pb-10 pt-8 text-center text-xs leading-relaxed text-apagado">
      <p>
        Habitantes del padrón del{" "}
        <a href="https://www.ine.es" className="underline hover:text-bosque">
          INE
        </a>
        . Altitud y extensión del Nomenclátor Geográfico del{" "}
        <a href="https://www.ign.es" className="underline hover:text-bosque">
          ign.es
        </a>
        .
      </p>
      <p className="mt-1">Obra derivada de NGMEP CC-BY 4.0 ign.es</p>
      <p className="mt-1">
        Código con{" "}
        <a
          href={ENLACES.licencia}
          className="underline hover:text-bosque"
        >
          licencia MIT
        </a>
        .
      </p>
    </footer>
  );
}
