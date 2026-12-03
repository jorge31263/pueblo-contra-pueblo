import { useEffect, useRef, useState } from "react";
import { hayCanvas, tarjetaPng } from "./pintarTarjeta.js";
import type { Resultado } from "../dominio/compartir.js";

const NOMBRE = "pueblo-contra-pueblo.png";

/**
 * Comparte la racha como imagen, para las redes donde un enlace no se puede
 * pulsar y lo único que se publica son fotos.
 *
 * El botón de texto de al lado no hace lo mismo ni sobra: pegar en un chat y
 * publicar en un perfil son dos intenciones distintas, y hay destinos que al
 * recibir un fichero se comen el texto y con él el enlace. Por eso aquí se
 * manda **solo** el fichero: la dirección ya va escrita dentro de la tarjeta.
 */
export function BotonImagen({ resultado }: { resultado: Resultado }) {
  const [imagen, setImagen] = useState<Blob | null>(null);
  const [aviso, setAviso] = useState("");
  // Una vez empezado el envío no se vuelve a entrar: dos toques seguidos en
  // un móvil son la norma, no la excepción.
  const enviando = useRef(false);

  /*
   * La imagen se prepara aquí y no en el manejador del clic. Safari exige que
   * `navigator.share` se llame dentro del gesto que lo provocó, y esperar al
   * canvas dentro del manejador se sale del gesto: la llamada falla sin decir
   * por qué.
   */
  useEffect(() => {
    if (!hayCanvas()) return;
    let vigente = true;
    setAviso("Preparando la imagen…");
    tarjetaPng(resultado)
      .then((blob) => {
        if (!vigente) return;
        setImagen(blob);
        setAviso("");
      })
      .catch(() => {
        if (vigente) setAviso("No he podido preparar la imagen");
      });
    return () => {
      vigente = false;
    };
  }, [resultado]);

  // Donde no hay canvas no hay imagen que compartir. Mejor ningún botón que
  // uno que no hace nada.
  if (!hayCanvas()) return null;

  const compartir = async () => {
    if (imagen === null || enviando.current) return;
    enviando.current = true;

    const fichero = new File([imagen], NOMBRE, { type: "image/png" });
    try {
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [fichero] })) {
        await navigator.share({ files: [fichero] });
        return;
      }
      descargar(fichero);
      setAviso("Imagen descargada");
    } catch {
      setAviso("No he podido compartir la imagen");
    } finally {
      enviando.current = false;
    }
  };

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        disabled={imagen === null}
        onClick={() => void compartir()}
        className="rounded-xl border-2 border-bosque bg-papel px-6 py-3 font-semibold text-bosque disabled:opacity-60"
      >
        Compartir la imagen
      </button>
      {/* Se reserva la línea aunque esté vacía, como en BotonCompartir: lo que
          aparece de la nada empuja el botón de debajo justo después de pulsar. */}
      <p role="status" aria-live="polite" className="min-h-5 text-sm leading-5 text-apagado">
        {aviso}
      </p>
    </div>
  );
}

/** Un enlace de usar y tirar: es como se guarda un fichero sin servidor. */
function descargar(fichero: File): void {
  const url = URL.createObjectURL(fichero);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = fichero.name;
  enlace.click();
  URL.revokeObjectURL(url);
}
