import { useEffect, useState } from "react";
import type { Catalogo } from "./dominio/tipos.js";
import type { Fuentes } from "./catalogo.js";
import { nuevaPartida, responder, agotarTiempo, type Partida } from "./dominio/partida.js";
import { SEGUNDOS_POR_RONDA } from "./dominio/parametros.js";
import { semillaDelDia } from "./dominio/semilla.js";
import { modoDesdeUrl, semillaAleatoria } from "./modos.js";
import {
  leerMejorRacha,
  guardarMejorRacha,
  marcarRetoDiarioJugado,
  retoDiarioJugado,
  type Modo,
} from "./almacenamiento.js";
import { PantallaInicio } from "./ui/PantallaInicio.js";
import { PantallaRonda } from "./ui/PantallaRonda.js";
import { PantallaResumen } from "./ui/PantallaResumen.js";

/**
 * `mejorAnterior` se guarda al empezar y no se vuelve a mirar: la pantalla de
 * resumen compara con lo que había antes de esta partida, y en cuanto la
 * partida termina lo guardado ya incluye su propia racha.
 */
type EnJuego = { modo: Modo; partida: Partida; mejorAnterior: number };

// `fuentes` es informativa: un snapshot sin procedencia se juega igual, así
// que su ausencia no puede impedir que el juego arranque.
export function App({ catalogo, fuentes = {} }: { catalogo: Catalogo; fuentes?: Fuentes }) {
  const [juego, setJuego] = useState<EnJuego | null>(() => {
    // Solo al arrancar: el juego no reacciona a cambios del hash en caliente.
    const elegido = modoDesdeUrl(window.location.hash);
    if (elegido.modo !== "libre") return null;
    return {
      modo: "libre",
      partida: nuevaPartida(catalogo, elegido.semilla ?? semillaAleatoria()),
      mejorAnterior: leerMejorRacha("libre"),
    };
  });

  /**
   * Instalada en el móvil, la app se queda abierta días. Sin volver a mirar la
   * hora seguiría ofreciendo el reto de ayer, y la racha compartida llevaría
   * la fecha equivocada: dos personas comparando secuencias distintas.
   */
  const [semillaDeHoy, setSemillaDeHoy] = useState(() => semillaDelDia(new Date()));

  useEffect(() => {
    const mirarLaHora = () => setSemillaDeHoy(semillaDelDia(new Date()));
    const reloj = setInterval(mirarLaHora, 60_000);
    window.addEventListener("focus", mirarLaHora);
    document.addEventListener("visibilitychange", mirarLaHora);
    return () => {
      clearInterval(reloj);
      window.removeEventListener("focus", mirarLaHora);
      document.removeEventListener("visibilitychange", mirarLaHora);
    };
  }, []);

  const empezar = (modo: Modo, semilla: string) =>
    setJuego({ modo, partida: nuevaPartida(catalogo, semilla), mejorAnterior: leerMejorRacha(modo) });

  const terminar = (siguiente: Partida) => {
    if (juego === null) return;
    if (siguiente.estado === "terminada") {
      if (juego.modo === "diario") marcarRetoDiarioJugado(siguiente.semilla, siguiente.racha);
      else guardarMejorRacha("libre", siguiente.racha);
    }
    // Guardar y luego volver a pintar basta: la pantalla de inicio lee lo
    // guardado en cada render, no hace falta un contador que la fuerce.
    setJuego({ ...juego, partida: siguiente });
  };

  const alElegir = (eleccion: 0 | 1) => {
    if (juego !== null) terminar(responder(juego.partida, eleccion));
  };

  const volverAlInicio = () => {
    // Sin esto, recargar vuelve a meterte en la misma semilla.
    history.replaceState(null, "", window.location.pathname + window.location.search);
    setJuego(null);
  };

  /**
   * Dejarlo no es fallar: los aciertos que llevabas se guardan. En el modo
   * libre no hay nada que falsear, la racha es la que has hecho.
   */
  const dejarlo = () => {
    if (juego === null) return;
    guardarMejorRacha("libre", juego.partida.racha);
    volverAlInicio();
  };

  const alAgotarse = () => {
    if (juego !== null) terminar(agotarTiempo(juego.partida));
  };

  if (juego === null) {
    return (
      <PantallaInicio
        fuentes={fuentes}
        diarioJugado={retoDiarioJugado(semillaDeHoy)}
        mejorDiario={leerMejorRacha("diario")}
        mejorLibre={leerMejorRacha("libre")}
        onJugarDiario={() => empezar("diario", semillaDeHoy)}
        onJugarLibre={() => empezar("libre", semillaAleatoria())}
      />
    );
  }

  if (juego.partida.estado === "jugando") {
    return (
      <PantallaRonda
        ronda={juego.partida.ronda}
        racha={juego.partida.racha}
        onElegir={alElegir}
        // El reloj solo aprieta en el reto diario (ADR 0009).
        segundos={juego.modo === "diario" ? SEGUNDOS_POR_RONDA : undefined}
        onAgotado={alAgotarse}
        onDejarlo={juego.modo === "libre" ? dejarlo : undefined}
      />
    );
  }

  return (
    <PantallaResumen
      fuentes={fuentes}
      racha={juego.partida.racha}
      mejorAnterior={juego.mejorAnterior}
      modo={juego.modo}
      semilla={juego.partida.semilla}
      url={window.location.origin + window.location.pathname}
      ronda={juego.partida.ronda}
      porTiempo={juego.partida.ultimaRespuesta?.porTiempo === true}
      onOtraVez={() => empezar("libre", semillaAleatoria())}
      onInicio={volverAlInicio}
    />
  );
}
