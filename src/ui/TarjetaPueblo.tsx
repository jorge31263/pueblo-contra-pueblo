import type { Metrica, Pueblo } from "../dominio/tipos.js";
import { Contador } from "./Contador.js";

type Props = {
  pueblo: Pueblo;
  metrica: Metrica;
  revelado: boolean;
  elegido: boolean;
  gana: boolean;
  onElegir: () => void;
};

/**
 * De cada pueblo solo el nombre y la provincia (ADR 0006): un mapa o una foto
 * regalarían la altitud y la extensión.
 *
 * El botón no se desactiva al revelar, se ignora: `disabled` devuelve el foco
 * al cuerpo del documento y quien juega con el tabulador pierde el sitio en
 * cada ronda. Y no lleva `aria-label`, que sustituiría al contenido y dejaría
 * la cifra revelada fuera del alcance de un lector de pantalla.
 */
export function TarjetaPueblo({ pueblo, metrica, revelado, elegido, gana, onElegir }: Props) {
  const borde = !revelado
    ? "border-linea bg-papel hover:border-bosque"
    : gana
      ? "border-bosque bg-brote"
      : "border-linea bg-papel";

  return (
    <button
      type="button"
      onClick={() => !revelado && onElegir()}
      aria-disabled={revelado}
      className={`flex min-h-44 flex-1 flex-col items-center justify-center gap-1 rounded-2xl border p-6 text-center transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-bosque ${borde}`}
    >
      <span className="font-titular text-2xl font-semibold text-tinta">{pueblo.nombre}</span>
      <span className="text-sm text-apagado">{pueblo.provincia}</span>
      {revelado && (
        <span
          // La cifra manda en la pantalla: es el momento del juego.
          className={`mt-3 text-4xl font-bold tabular-nums tracking-tight sm:text-5xl ${
            gana ? "text-bosque" : "text-suave"
          }`}
        >
          <Contador valor={pueblo[metrica]} metrica={metrica} />
        </span>
      )}
      {revelado && elegido && (
        <span className="mt-1 text-xs uppercase tracking-wide text-apagado">tu elección</span>
      )}
    </button>
  );
}
