---
title: ¿Qué es PaperPic?
description: "PaperPic es un escáner de documentos y visor de imágenes open source para apps web: endereza, recorta y limpia fotos de documentos y haz zoom para leerlas."
---

# ¿Qué es PaperPic?

Las fotos de documentos llegan torcidas, con sombras y con mucho fondo. PaperPic las muestra en un visor en el que se puede hacer zoom, y deja enderezar y limpiar cada foto antes de que tu app la guarde, como haría una app de escáner.

## Qué hace

- **Ver.** Hacer zoom con los botones, la rueda, el gesto de pellizcar, un doble clic o el teclado, desplazar la imagen y encajar en el visor la imagen entera, su ancho o su alto. Un visor de solo lectura también puede girar la imagen.
- **Editar.** En el modo de edición, el usuario puede recortar, enderezar una foto hecha en ángulo, girar, voltear, ajustar el brillo y el contraste, y limpiar el documento en gris o en blanco y negro. Cada cambio se puede deshacer hasta que el usuario aplica los cambios.
- **Entregar.** Al aplicar los cambios, PaperPic calcula el resultado a resolución completa y se lo pasa a tu código como un `Blob`. Un botón de descarga también puede guardarlo.

Nada cambia la foto sin que el usuario lo pida.

## Qué no hace

- No sube nada. Tu app decide qué hacer con el resultado.
- No abre archivos PDF, solo imágenes.
- No siempre encuentra el documento por sí solo: cuando no está seguro, el usuario arrastra las esquinas.
- No abre la cámara por sí solo. En el móvil la ofrece el campo de archivo, como muestra [Adjuntar y escanear](../examples/attach-and-scan).

## Paquetes

| Paquete           | Úsalo con                                       |
| ----------------- | ----------------------------------------------- |
| `@paperpic/core`  | JavaScript sin framework, o cualquier framework |
| `@paperpic/vue`   | Vue 3.5 o posterior                             |
| `@paperpic/react` | React 19 o posterior                            |
| `@paperpic/nuxt`  | Nuxt 4                                          |

El core y los dos componentes tienen las mismas opciones, eventos y métodos, y el core no tiene dependencias en tiempo de ejecución. En una app de Nuxt, `@paperpic/nuxt` prepara el componente de Vue por ti. La edición se hace en un Web Worker, así que la página no se bloquea con fotos grandes.

## Pruébalo

En el [playground](../playground) puedes editar un tique de ejemplo, o una foto tuya que nunca sale de tu navegador. Para añadir PaperPic a tu app, ve a [Primeros pasos](./getting-started).
