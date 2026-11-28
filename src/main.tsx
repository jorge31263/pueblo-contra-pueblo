import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import { cargarSnapshot } from "./catalogo.js";
import { Pie } from "./ui/Pie.js";
import { PantallaError } from "./ui/PantallaError.js";
import "./estilos.css";

/**
 * La caché propia solo en producción: en desarrollo serviría versiones viejas
 * de ficheros que acabas de cambiar y te volvería loco.
 */
function registrarCacheOffline(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("./sw.js").catch(() => {
      // Sin caché offline se juega igual; no es motivo para molestar a nadie.
    });
  });
}

registrarCacheOffline();

const raiz = createRoot(document.getElementById("raiz")!);

cargarSnapshot()
  .then(({ catalogo, fuentes }) =>
    raiz.render(
      <StrictMode>
        <App catalogo={catalogo} fuentes={fuentes} />
        <Pie />
      </StrictMode>,
    ),
  )
  .catch((error: unknown) =>
    // Una pantalla en blanco no le dice nada a nadie.
    raiz.render(
      <>
        <PantallaError error={error} />
        <Pie />
      </>,
    ),
  );
