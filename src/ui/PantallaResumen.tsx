import type { Ronda } from "../dominio/tipos.js";
import type { Modo } from "../almacenamiento.js";
import { formatearValor } from "./etiquetas.js";
import { BotonCompartir } from "./BotonCompartir.js";
import { BotonImagen } from "./BotonImagen.js";
import { ComoSeJuega } from "./ComoSeJuega.js";
import { DeDondeSalenLosDatos } from "./DeDondeSalenLosDatos.js";
import { AvisoLegal } from "./AvisoLegal.js";
import type { Fuentes } from "../catalogo.js";

type Props = {
  fuentes: Fuentes;
  racha: number;
  /**
   * La mejor racha ANTES de esta partida, no después. Leída después, la
   * primera partida siempre es su propio récord y el juego te felicita por
   * haber hecho 2 cuando no hay nada con qué comparar.
   */
  mejorAnterior: number;
  modo: Modo;
  semilla: string;
  url: string;
  ronda: Ronda;
  porTiempo: boolean;
  onOtraVez: () => void;
  onInicio: () => void;
};

/** El final de la partida, con la ronda que la cerró a la vista. */
export function PantallaResumen({
  fuentes,
  racha, mejorAnterior, modo, semilla, url, ronda, porTiempo, onOtraVez, onInicio,
}: Props) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 px-4 py-12 text-center">
      {/*
        Las cosas que se leen juntas van juntas: el titular con el aviso de
        tiempo, y la cifra con lo que dice de qué es. Con un solo `gap` para
        todo, la cifra y su pie quedaban tan separados como dos bloques
        distintos, y había que mirar dos veces para ver que hablaban de lo
        mismo.
      */}
      <div className="flex flex-col items-center gap-2">
        <h1 className="font-titular text-4xl font-semibold text-tinta">Se acabó</h1>
        {porTiempo && <p className="text-teja">Se te acabó el tiempo</p>}
      </div>

      <div className="flex flex-col items-center gap-1">
        {/* `leading-none`: el interlineado de una cifra de 72 px suelta deja
            casi un dedo de aire que no pinta nada. */}
        <p className="text-7xl font-bold leading-none tabular-nums tracking-tight text-bosque">{racha}</p>
        <p className="text-suave">
          {racha === 1 ? "acierto seguido" : "aciertos seguidos"}
          {mejorAnterior > racha && ` · tu mejor racha es ${mejorAnterior}`}
          {mejorAnterior > 0 && racha >= mejorAnterior && " · es tu mejor racha"}
        </p>
      </div>

      <div className="w-full rounded-xl border border-linea bg-papel p-4 text-sm text-suave">
        <p className="mb-2 font-medium text-tinta">La que te pilló:</p>
        {ronda.par.map((pueblo) => (
          <p key={pueblo.id}>
            {pueblo.nombre} ({pueblo.provincia}): {formatearValor(pueblo[ronda.metrica], ronda.metrica)}
          </p>
        ))}
      </div>

      {/*
        Los botones son una sola cosa —lo que puedes hacer ahora— y van
        más apretados entre sí que con lo que tienen encima y debajo. Así el
        aire separa los grupos en vez de repartirse por igual.
      */}
      <div className="flex w-full flex-col items-center gap-3">
        <BotonCompartir resultado={{ racha, semilla, modo, url }} />
        {/*
          El de texto va primero porque es el que usa casi todo el mundo: se
          pega en un chat. El de la imagen es para las redes donde un enlace
          no se puede pulsar, y donde lo único que se publica son fotos.
        */}
        <BotonImagen resultado={{ racha, semilla, modo, url }} />

        {modo === "libre" && (
          <button
            type="button"
            onClick={onOtraVez}
            className="w-full rounded-xl border-2 border-bosque bg-papel px-6 py-3 font-semibold text-bosque"
          >
            Otra vez
          </button>
        )}
        <button type="button" onClick={onInicio} className="mt-1 text-sm text-apagado underline hover:text-bosque">
          Volver al inicio
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        <ComoSeJuega />
        <DeDondeSalenLosDatos fuentes={fuentes} />
        <AvisoLegal />
      </div>
    </main>
  );
}
