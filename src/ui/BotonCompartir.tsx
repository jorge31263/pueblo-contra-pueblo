import { useState } from "react";
import { textoCompartir, type Resultado } from "../dominio/compartir.js";

/**
 * Comparte por el menú del sistema donde lo haya y copia al portapapeles donde
 * no, diciendo en pantalla lo que ha hecho: un botón que no da señal deja al
 * jugador sin saber si ha pasado algo.
 */
export function BotonCompartir({ resultado }: { resultado: Resultado }) {
  const [aviso, setAviso] = useState<string | null>(null);

  const compartir = async () => {
    const texto = textoCompartir(resultado);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ text: texto });
        return;
      }
      await navigator.clipboard.writeText(texto);
      setAviso("Copiado: ya puedes pegarlo");
    } catch {
      setAviso("No he podido copiarlo; selecciona el texto a mano");
    }
  };

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={() => void compartir()}
        className="rounded-xl bg-bosque px-6 py-3 font-semibold text-hueso"
      >
        Compartir la racha
      </button>
      {/*
        La línea del aviso se reserva siempre, aunque esté vacía: si apareciera
        de la nada empujaría hacia abajo el botón de debajo justo después de
        pulsar, y lo que se mueve bajo el dedo se pulsa sin querer.

        Va pegada al botón, sin separación propia: su hueco ya es toda la
        distancia con lo que viene después, y añadirle un `gap` dejaba un
        agujero que casi siempre estaba vacío.
      */}
      <p aria-live="polite" className="min-h-5 text-sm leading-5 text-apagado">
        {aviso}
      </p>
    </div>
  );
}
