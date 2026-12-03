import { Marca } from "./Marca.js";
import { ComoSeJuega } from "./ComoSeJuega.js";
import { DeDondeSalenLosDatos } from "./DeDondeSalenLosDatos.js";
import { AvisoLegal } from "./AvisoLegal.js";
import { DESCRIPCION } from "../enlaces.js";
import type { Fuentes } from "../catalogo.js";

type Props = {
  fuentes: Fuentes;
  diarioJugado: boolean;
  mejorDiario: number;
  mejorLibre: number;
  onJugarDiario: () => void;
  onJugarLibre: () => void;
};

export function PantallaInicio({
  fuentes,
  diarioJugado,
  mejorDiario,
  mejorLibre,
  onJugarDiario,
  onJugarLibre,
}: Props) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 px-4 py-12 text-center">
      <Marca className="h-16 w-16 sm:h-20 sm:w-20" />
      <h1 className="font-titular text-4xl font-semibold text-tinta sm:text-5xl">
        Pueblo contra pueblo
      </h1>
      {/* De aquí salió DESCRIPCION; se lee de allí para que las cinco copias no se separen. */}
      <p className="text-lg text-suave">{DESCRIPCION}</p>

      {diarioJugado ? (
        <p className="rounded-xl bg-aviso px-4 py-3 text-tinta">
          Ya has jugado el reto de hoy. Vuelve mañana, o sigue en el modo libre.
        </p>
      ) : (
        <button
          type="button"
          onClick={onJugarDiario}
          className="w-full rounded-xl bg-bosque px-6 py-4 text-lg font-semibold text-hueso"
        >
          Jugar el reto de hoy
        </button>
      )}

      <button
        type="button"
        onClick={onJugarLibre}
        className="w-full rounded-xl border-2 border-bosque bg-papel px-6 py-4 text-lg font-semibold text-bosque"
      >
        Modo libre
      </button>

      <dl className="flex w-full justify-center gap-10 border-t border-linea pt-6 text-sm text-apagado">
        <div>
          <dt>Mejor racha en el reto</dt>
          <dd className="mt-1 text-3xl font-bold tabular-nums text-tinta">
            {mejorDiario}
          </dd>
        </div>
        <div>
          <dt>Mejor racha libre</dt>
          <dd className="mt-1 text-3xl font-bold tabular-nums text-tinta">
            {mejorLibre}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        <ComoSeJuega />
        <DeDondeSalenLosDatos fuentes={fuentes} />
        <AvisoLegal />
      </div>
    </main>
  );
}
