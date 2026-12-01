# GENIAL

La web lista para publicar está en `3dinvitacion/`. Su `README.md` detalla los ajustes de Vercel. El `vercel.json` de esta raíz también permite publicar desde aquí: sirve únicamente `3dinvitacion/`.

- `3dinvitacion/`: sitio estático autónomo, con caja 3D y pergamino.
- `tools/verify-project.cjs`: comprobación de rutas, recursos y configuración.
- `tools/export-invitation.cjs`: genera el HTML independiente `caja-mi-promo-3d-final.html`.
- `respaldos/`: copia local de los archivos retirados durante la limpieza; excluida de Git y fuera de la carpeta publicada.

No se necesitan instalación, compilación ni variables de entorno. La preparación local no publica ni actualiza automáticamente ningún proyecto de Vercel.
