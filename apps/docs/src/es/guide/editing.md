---
title: Edición
description: "Cómo funciona el modo de edición de PaperPic, de Editar a Aplicar: las herramientas, Deshacer y Rehacer, la vista previa y los eventos para tu código."
---

# Edición

La foto de un documento suele necesitar unos cuantos arreglos antes de merecer la pena guardarla. El modo de edición los agrupa: el usuario hace los cambios, los revisa y los aplica todos a la vez. En el [playground](../playground) puedes probar el modo de edición completo.

## El flujo de edición

1. El usuario pulsa Editar, el lápiz de la barra de herramientas. La barra de herramientas se oculta, para que nada tape la imagen, y la barra de edición aparece en la parte inferior del visor.
2. Girar a la izquierda y Voltear añaden un cambio en cuanto se pulsan. Las demás herramientas abren un panel en la barra de edición, y al pulsar Aceptar lo que el usuario eligió en él se añade como un solo cambio. Con Deshacer y Rehacer se retrocede y se avanza por los cambios.
3. Al pulsar Aplicar, el visor calcula el resultado y vuelve al modo de visualización. Cancelar descarta los cambios hechos desde la última vez que se aplicaron, y si hay alguno pide confirmación antes de hacerlo.

La imagen no cambia hasta que el usuario pulsa Aplicar. Hasta entonces, los cambios son solo una lista, y el visor muestra una vista previa de ellos.

En un visor estrecho, la barra de edición tiene dos filas: arriba, las herramientas o el panel de la herramienta abierta, y abajo, Cancelar a la izquierda y Aplicar, o Aceptar, a la derecha. Desde 38rem de ancho, todo cabe en una fila. En los dos casos, la barra mantiene su altura al abrir una herramienta, así que la imagen no se mueve. Un punto marca Ajustar, Limpiar y Marca de agua mientras su valor está en uso.

## Herramientas

| Herramienta                                     | Qué hace                                                                  | Id            |
| ----------------------------------------------- | ------------------------------------------------------------------------- | ------------- |
| [Recortar](./tools/crop)                        | Conserva la parte de la imagen dentro de cuatro esquinas                  | `crop`        |
| [Enderezar](./tools/straighten)                 | Convierte una foto hecha en ángulo en una página plana                    | `perspective` |
| [Girar a la izquierda](./tools/rotate-and-flip) | Gira la imagen un cuarto de vuelta a la izquierda                         | `rotate`      |
| [Voltear](./tools/rotate-and-flip)              | Voltea la imagen de izquierda a derecha                                   | `flip`        |
| [Ajustar](./tools/adjust)                       | Cambia el brillo y el contraste                                           | `adjust`      |
| [Limpiar](./tools/clean-up)                     | Convierte el documento en gris, o en un blanco y negro nítido sin sombras | `finish`      |
| [Tapar](./tools/redact)                         | Cubre una zona con negro o blanco sólidos                                 | `redact`      |
| [Marca de agua](./tools/watermark)              | Repite una línea de texto sobre toda la imagen                            | `watermark`   |

La opción [`tools`](../reference/options#tools) elige cuáles ofrece la barra de edición:

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/receipt.jpg',
  tools: ['crop', 'perspective', 'rotate'],
})
```

== Vue

```vue
<script setup lang="ts">
import type { ToolId } from '@paperpic/vue'
import { PaperPic } from '@paperpic/vue'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']
</script>

<template>
  <PaperPic src="/receipt.jpg" :tools />
</template>
```

== React

```tsx
import type { ToolId } from '@paperpic/react'
import { PaperPic } from '@paperpic/react'

const tools: ToolId[] = ['crop', 'perspective', 'rotate']

export function Receipt() {
  return <PaperPic src="/receipt.jpg" tools={tools} />
}
```

:::

Recortar, Enderezar, Tapar, Ajustar, Limpiar y Marca de agua abren un panel en lugar de las herramientas. Mientras una de ellas está abierta, las demás herramientas, Deshacer, Rehacer y Aplicar quedan desactivados. Aceptar, o `Enter`, añade a los cambios lo elegido en la herramienta, y Cancelar esta herramienta, o `Esc`, lo descarta.

Dentro de un panel, la imagen se ve como quedará el resultado, con Limpiar y la marca de agua incluidas. Recortar y Enderezar la muestran sin la marca de agua, que se vuelve a colocar sobre la imagen que dejan, y Enderezar muestra además la foto sin blanco y negro, para que los bordes del papel se sigan viendo.

## Vista previa y resultado {#apply}

Durante la edición, el visor muestra los cambios sobre una copia de la imagen de unos 2 megapíxeles, para que siga siendo rápido con fotos grandes. Con mucho zoom, la vista previa se ve menos nítida que el resultado. Al aplicar, todos los cambios se calculan a resolución completa, o a [`maxOutputSize`](../reference/options#maxoutputsize), en un Web Worker.

Una vez empezado, el proceso no se puede interrumpir: bloquea los controles y muestra un mensaje mientras dura. Después, el resultado sustituye a la imagen en pantalla y el visor vuelve al modo de visualización. Si falla, la edición sigue abierta para que el usuario pueda volver a intentarlo.

El historial se conserva después de aplicar. Cuando el usuario vuelve a pulsar Editar, recupera los mismos cambios, y con Deshacer puede ir más atrás de lo aplicado, hasta la imagen original. Aplicar vuelve a estar disponible en cuanto algo cambia, y Cancelar vuelve a lo último aplicado. Cada resultado se calcula desde la imagen original, así que a tu código solo le hace falta el último. Para que cada edición empiece desde el resultado, usa [`keepHistory: false`](../reference/options#keephistory).

## Qué recibe tu código

| Evento   | Cuándo                                                                         |
| -------- | ------------------------------------------------------------------------------ |
| `apply`  | Cuando el resultado está listo, con `{ blob, width, height, type }`            |
| `change` | Cada vez que el usuario o un método cambian el [estado](../reference/state)    |
| `error`  | Cuando la imagen no se puede cargar, o un cambio no se puede mostrar o aplicar |

:::tabs key:framework
== JavaScript

```ts
pic.on('apply', ({ blob }) => upload(blob))
pic.on('error', ({ error }) => console.error(error))
```

== Vue

```vue
<PaperPic
  src="/receipt.jpg"
  @apply="({ blob }) => upload(blob)"
  @error="({ error }) => console.error(error)"
/>
```

== React

```tsx
<PaperPic
  src="/receipt.jpg"
  onApply={({ blob }) => upload(blob)}
  onError={({ error }) => console.error(error)}
/>
```

:::

## Qué descarta los cambios

- Cancelar, después de que el usuario confirme, o [`cancel()`](../reference/methods#cancel), que no pregunta.
- Un `src` nuevo, o [`reload()`](../reference/methods#reload), durante la edición.
- Un cambio de `editable` durante la edición.
- Desactivar [`keepHistory`](../reference/options#keephistory) durante la edición, después de haber aplicado cambios.

Después de aplicar los cambios, pasar el mismo `src` otra vez no hace nada, así que el resultado sigue en pantalla. [`reload()`](../reference/methods#reload) recupera la imagen original y borra el historial.

## Teclado

Con el foco en el visor, hay teclas para deshacer, rehacer, confirmar y cancelar. [Accesibilidad](./accessibility#keyboard) enumera todas.
