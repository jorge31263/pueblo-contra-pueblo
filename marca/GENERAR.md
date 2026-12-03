# Cómo se generan los iconos y la vista previa

Aquí viven los dibujos de la marca. Lo que se publica en `public/` sale de
estos ficheros, se genera a mano y se compromete en el repositorio.

**Por qué a mano y no en el build.** Esto se hace una vez cada mucho tiempo.
Meter un rasterizador en `package.json` para eso sería una dependencia nueva,
con su mantenimiento y su superficie de ataque, a cambio de ahorrarse dos
comandos que casi nunca se escriben. Los iconos de la primera versión ya se
hicieron así.

## Lo que hay

| Fichero | Para qué |
|---|---|
| `icono.svg` | La marca. De aquí salen el favicon y los iconos de instalar. |
| `mascara.svg` | La versión para Android, que recorta el icono con la forma que quiera. Fondo hasta el borde y dibujo encogido al 80 % central. |

## Lo que hace falta

- `rsvg-convert`, de librsvg. En macOS: `brew install librsvg`.

## Los comandos

```bash
cp marca/icono.svg public/iconos/icono.svg
for lado in 180 192 512; do rsvg-convert -w $lado -h $lado marca/icono.svg -o public/iconos/icono-$lado.png; done
rsvg-convert -w 512 -h 512 marca/mascara.svg -o public/iconos/mascara-512.png
```

Después, `npm test`: hay pruebas que comprueban que el SVG servido es el mismo
que este, que los PNG miden lo que dicen y que la máscara está pintada con el
fondo de la marca y no con el de un diseño anterior. Esa última es la que caza
el olvido de volver a generar.
