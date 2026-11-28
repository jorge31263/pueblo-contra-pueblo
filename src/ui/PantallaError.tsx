/**
 * Lo que se ve si el catálogo no llega. Vive aquí y no dentro del `catch` de
 * `main.tsx` porque ahí no había forma de pintarlo en una prueba: era la única
 * pantalla del juego cuyo contraste no medía nadie.
 *
 * Enseña el error de verdad, no solo la disculpa: quien recarga sin éxito
 * agradece saber si es la red o es el fichero.
 */
export function PantallaError({ error }: { error: unknown }) {
  return (
    <p className="mx-auto max-w-md px-4 py-16 text-center text-suave">
      No he podido cargar los pueblos. Prueba a recargar la página.
      <br />
      <span className="text-sm text-apagado">
        {error instanceof Error ? error.message : String(error)}
      </span>
    </p>
  );
}
