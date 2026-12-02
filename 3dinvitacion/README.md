# GENIAL · Invitación 3D de promoción

Sitio estático con HTML, CSS y JavaScript. Esta carpeta contiene todo lo necesario para publicar: no necesita dependencias, compilación, variables de entorno ni carpetas externas.

## Vercel

Al importar el repositorio `3dinvitacion`, usa su raíz como Root Directory. Si importas el directorio superior `GENIAL`, puedes seleccionar `3dinvitacion` como Root Directory o conservar la raíz: el `vercel.json` del directorio superior ya señala la salida correcta.

| Ajuste | Valor dentro de esta carpeta |
| --- | --- |
| Framework Preset | Other |
| Build Command | Vacío |
| Install Command | Vacío |
| Output Directory | `.` |

`vercel.json` configura esos valores. La página inicial es `index.html`; el pergamino se sirve desde `pergamino.html`. No hay rutas que dependan de archivos fuera de esta carpeta.

## Experiencia

- Caja con interior azul iluminado, muñecos recortados y pedestal dorado.
- El frente está colocado en su posición final desde el primer fotograma; las transiciones de las piezas se activan al abrir.
- Una vuelta de presentación de 8 segundos. Puedes tocar la caja durante el giro o usar el botón y el teclado.
- La apertura eleva el frente, baja los muñecos y presenta la imagen completa de GENIAL.
- A los 2,4 segundos del clic aparece el pergamino. La música continúa y comienza desde el segundo 3 del audio.
- Cinco segundos después de mostrar el pergamino aparece la foto completa de la promoción; después se muestran las ocho imágenes de `assets/estudiantes/` en orden numérico, durante cinco segundos cada una. La secuencia se detiene en la última imagen.
- Las fotos conservan sus proporciones y su tamaño original, reduciéndose solo cuando no caben en pantalla. El fondo utiliza la misma foto desenfocada. Arriba se mantienen tres iconos semitransparentes: anterior, siguiente y descargar la imagen visible. Las flechas del teclado también permiten navegar; cada cambio reinicia los cinco segundos. La navegación manual permite volver del final al inicio.
- Con movimiento reducido se omiten el giro y las transiciones largas.

## Archivos activos

`index.html`, `pergamino.html`, dos hojas CSS, dos archivos JavaScript, las imágenes de caja, pergamino, grupo y estudiantes, y una pista de audio. Las versiones anteriores, los recursos de Valeria y las imágenes de caja que ya no se usan se retiraron del sitio.

Para cambiar la imagen que sale de la caja, sustituye `assets/imagenes/caja/invitacion-genial-9x16.png`. Para cambiar el contenido final, sustituye `assets/imagenes/pergamino/volante-promocion.png` y actualiza su texto alternativo en `pergamino.html`.

## Herramientas locales

Desde el directorio superior `GENIAL`:

```text
node tools/verify-project.cjs
node tools/export-invitation.cjs
```

El primer comando comprueba recursos, rutas, limpieza y configuración. El segundo genera `caja-mi-promo-3d-final.html`, la copia independiente con estilos, imágenes y audio incrustados. Esa copia es para abrir sin servidor; Vercel sirve los archivos de esta carpeta para aprovechar la carga separada de recursos.
