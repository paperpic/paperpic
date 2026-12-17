---
title: Métodos
description: Todos los métodos de la clase PaperPic, para controlar el visor desde tu código, como hacer zoom, encajar, girar, editar, aplicar, descargar y recargar.
---

# Métodos

Los métodos controlan el visor desde tu código, por ejemplo desde tus propios botones con [`toolbar: false`](./options#toolbar). Con el core, llámalos sobre el `PaperPic` que creas. En Vue, el componente expone el visor como `instance`, y en React lo recibe `ref`. Los dos son `null` hasta que el componente se monta:

:::tabs key:framework
== JavaScript

```ts
import { PaperPic } from '@paperpic/core'

const pic = new PaperPic(container, { src: '/receipt.jpg' })

pic.zoomIn()
```

== Vue

```vue
<script setup lang="ts">
import { PaperPic } from '@paperpic/vue'
import { useTemplateRef } from 'vue'

const pic = useTemplateRef('pic')
</script>

<template>
  <button type="button" @click="pic?.instance?.zoomIn()">
    Acercar
  </button>
  <div style="height: 480px">
    <PaperPic ref="pic" src="/receipt.jpg" />
  </div>
</template>
```

== React

```tsx
import type { PaperPicInstance } from '@paperpic/react'
import { PaperPic } from '@paperpic/react'
import { useRef } from 'react'

export function Receipt() {
  const picRef = useRef<PaperPicInstance>(null)

  return (
    <>
      <button type="button" onClick={() => picRef.current?.zoomIn()}>Acercar</button>
      <div style={{ height: 480 }}>
        <PaperPic ref={picRef} src="/receipt.jpg" />
      </div>
    </>
  )
}
```

:::

En Vue y React, el componente crea y destruye el visor, y recibe las opciones como props y los eventos como eventos propios. Así que ahí no llames a [`new PaperPic()`](#new-paperpic), [`destroy()`](#destroy), [`setOptions()`](#setoptions) ni [`on()`](#on).

## Crear y destruir

### `new PaperPic()`

```ts
class PaperPic {
  constructor(container: HTMLElement, options?: PaperPicOptions)
}
```

Crea el visor dentro de `container`, que llena por completo. Dale una altura al contenedor, o el visor se queda en su altura mínima. [Opciones](./options) explica lo que acepta `options`.

Lanza un `TypeError` si `container` no es un elemento. Crea el visor cuando el elemento ya exista, por ejemplo al montarlo. Lanza un `RangeError` si una opción está fuera de su rango.

Solo con el core: los componentes de Vue y React crean el visor al montarse.

### `destroy()`

```ts
function destroy(): void
```

Quita el visor y libera todo lo que ocupa, como su worker y la memoria de sus imágenes. Llamarlo dos veces no da problemas.

Solo con el core: los componentes de Vue y React lo llaman al desmontarse. Si lo llamas sobre su visor, el componente se queda vacío.

## Opciones y estado

### `setOptions()`

```ts
function setOptions(options: PaperPicOptions): void
```

Cambia las opciones que pasas y mantiene las demás. `undefined` devuelve una opción a su valor por defecto. Nunca emite `change`, así que los enlaces bidireccionales no entran en bucle. Lanza un `RangeError` si una opción está fuera de su rango, y entonces no cambia ninguna.

En Vue y React, cambia las props en su lugar. El siguiente cambio de cualquier prop vuelve a enviar todas las opciones, y desharía un cambio hecho con `setOptions()`.

### `getState()`

```ts
function getState(): PaperPicState
```

Devuelve el estado actual del visor, como el zoom, el modo y si hay cambios para aplicar. Para enterarte de cada cambio sin preguntar, escucha [`change`](./events#change). [Estado](./state) describe cada campo, y cómo se combinan los dos.

### `on()`

```ts
function on<Name extends keyof PaperPicEvents>(name: Name, listener: (payload: PaperPicEvents[Name]) => void): () => void
```

Escucha un evento y devuelve una función que deja de escucharlo. [Eventos](./events) describe cada evento.

```ts
const off = pic.on('apply', ({ blob }) => upload(blob))

off()
```

En Vue y React, escucha en su lugar los eventos del componente, como `@apply` u `onApply`.

## Vista

### `zoomIn()`

```ts
function zoomIn(): void
```

Acerca un paso, alrededor del centro del visor.

### `zoomOut()`

```ts
function zoomOut(): void
```

Aleja un paso, alrededor del centro del visor.

### `zoomTo()`

```ts
function zoomTo(zoom: number, point?: ViewPoint): void
```

Fija el zoom, donde `1` muestra un píxel de la imagen por cada píxel de pantalla. [`point`](./types#viewpoint) se queda en su sitio: va en píxeles CSS desde la esquina superior izquierda del visor, y por defecto es su centro.

El zoom va desde el nivel que encaja la imagen entera, o `1` si es menor, hasta `8`. Un valor fuera de ese rango se limita.

Lanza un `RangeError` si `zoom` es `NaN` o una coordenada de `point` no es un número finito, y entonces el zoom no cambia.

### `fit()`

```ts
function fit(fit: Fit): void
```

Encaja en el visor la imagen entera, su ancho o su alto. `fit` es un [`Fit`](./types#fit): `'image'`, `'width'` o `'height'`.

## Edición

### `edit()`

```ts
function edit(): void
```

Empieza a editar. Después de aplicar, sigue con los mismos cambios, salvo que [`keepHistory`](./options#keephistory) sea `false`. No hace nada si la imagen no está lista o si [`editable`](./options#editable) es `false`.

### `rotate()`

```ts
function rotate(direction?: 1 | -1): void
```

Gira la imagen un cuarto de vuelta: en el sentido de las agujas del reloj con `1`, el valor por defecto, y en el contrario con `-1`. Durante la edición añade un cambio que [`apply()`](#apply) hace permanente, y no hace nada con una herramienta abierta o mientras se aplica. En un visor de solo lectura, solo cambia lo que se ve. En otro caso, no hace nada.

### `flip()`

```ts
function flip(): void
```

Voltea la imagen de izquierda a derecha tal como se ve, así que después de un cuarto de vuelta sigue volteando de izquierda a derecha. Para reflejarla de arriba abajo, voltéala y gírala dos veces. Es un cambio, y no hace nada fuera del modo de edición ni con una herramienta abierta.

### `openTool()`

```ts
function openTool(id: ToolId): void
```

Abre una herramienta con panel: Recortar (`'crop'`), Enderezar (`'perspective'`), Ajustar (`'adjust'`), Limpiar (`'finish'`), que al abrirse elige blanco y negro cuando el acabado es el original, o Marca de agua (`'watermark'`), que propone la opción [`watermark`](./options#watermark) mientras la imagen no tiene marca de agua. La herramienta sigue abierta hasta [`confirmTool()`](#confirmtool) o [`cancelTool()`](#canceltool). Mientras tanto, no se puede empezar otro cambio, y Deshacer, Rehacer y Aplicar no hacen nada. No hace nada fuera del modo de edición, con otra herramienta abierta, para Ajustar en blanco y negro, ni para Recortar y Enderezar mientras llega una vista previa. Enderezar busca el documento al abrirse, y coloca sobre él sus esquinas [si lo encuentra](../guide/tools/straighten#finding-the-document).

Tapar (`'redact'`) también se abre con esquinas, como Recortar.

### `confirmTool()`

```ts
function confirmTool(): void
```

Cierra la herramienta abierta y añade lo que eligió a los cambios, como hace `Enter`: la selección de Recortar o Enderezar, o los valores de Ajustar, Limpiar o Marca de agua, como un solo cambio. En Enderezar no hace nada hasta que el visor encuentra el documento o se mueve una esquina, y el `canConfirm` del [estado](./state) dice cuándo puede.

### `cancelTool()`

```ts
function cancelTool(): void
```

Cierra la herramienta abierta y descarta sus cambios, como hace `Esc`.

### `setFinish()`

```ts
function setFinish(setting: { mode?: FinishMode, sensitivity?: number }): void
```

Elige el acabado de [Limpiar](../guide/tools/clean-up): `'original'`, `'gray'` o `'mono'` para blanco y negro. También cambia la sensibilidad del blanco y negro, de 0 a 1. El acabado siempre se aplica después de los demás cambios. Con Limpiar abierta, cambia lo que muestra Limpiar, y [`confirmTool()`](#confirmtool) lo conserva como un solo cambio. No hace nada fuera del modo de edición ni con otra herramienta abierta.

Lanza un `RangeError` si `mode` no es un [`FinishMode`](./types#finishmode), o si `sensitivity` no está entre 0 y 1.

### `setAdjustments()`

```ts
function setAdjustments(setting: { brightness?: number, contrast?: number }): void
```

Cambia el brillo o el contraste, cada uno de -1 a 1, donde 0 deja la imagen como está. Se aplican después de los demás cambios, y antes del gris. Con Ajustar abierta, cambia lo que muestra Ajustar, y [`confirmTool()`](#confirmtool) lo conserva como un solo cambio. No hace nada fuera del modo de edición, con otra herramienta abierta ni en blanco y negro: el blanco y negro compara cada píxel con lo que lo rodea, así que el brillo y el contraste apenas cambiarían su resultado.

Lanza un `RangeError` si un valor no está entre -1 y 1.

### `setPaper()`

```ts
function setPaper(setting: { size?: PaperSize }): void
```

Elige el papel que da sus proporciones al resultado de [Enderezar](../guide/tools/straighten#paper-size): `'a4'`, `'letter'`, `'card'` para un carné o una tarjeta bancaria, o `'auto'`, el valor por defecto, que usa [`aspectRatio`](./options#aspectratio) o, si no, una estimación. El papel queda en vertical o en horizontal según las esquinas. No hace nada si Enderezar no está abierta, y cada vez que se abre empieza en `'auto'`.

Lanza un `RangeError` si `size` no es un [`PaperSize`](./types#papersize).

### `setRedaction()`

```ts
function setRedaction(setting: { color?: RedactColor }): void
```

Elige el color con el que cubre [Tapar](../guide/tools/redact): `'black'`, el valor por defecto, o `'white'`. Con Tapar abierta, cambia la zona en pantalla, y [`confirmTool()`](#confirmtool) la conserva. Si no, es el color de la próxima zona. Funciona en cualquier modo.

Lanza un `RangeError` si `color` no es un [`RedactColor`](./types#redactcolor).

### `setWatermark()`

```ts
function setWatermark(setting: { text?: string }): void
```

Fija el texto que [Marca de agua](../guide/tools/watermark) repite sobre toda la imagen, o quita la marca de agua con un texto vacío. Los espacios de los extremos del texto no cuentan, y un salto de línea pasa a ser un espacio. La marca de agua siempre cubre el resultado de los demás cambios. Con Marca de agua abierta, cambia el texto de su campo, y [`confirmTool()`](#confirmtool) lo conserva como un solo cambio. Si no, añade un cambio, salvo que ese texto ya esté en uso. No hace nada fuera del modo de edición, con otra herramienta abierta o mientras se aplica. Después de aplicar con [`keepHistory: false`](./options#keephistory), la marca de agua forma parte de la imagen, así que un texto vacío ya no la quita.

Lanza un `RangeError` si `text` no es un string o si tiene más de 100 caracteres.

### `undo()`

```ts
function undo(): void
```

Deshace el último cambio, que puede ser anterior a la última vez que se aplicó. No hace nada fuera del modo de edición, con una herramienta abierta o mientras se aplica.

### `redo()`

```ts
function redo(): void
```

Recupera el último cambio deshecho. No hace nada fuera del modo de edición, con una herramienta abierta o mientras se aplica.

### `apply()`

```ts
function apply(): Promise<void>
```

Aplica los cambios a resolución completa, o a [`maxOutputSize`](./options#maxoutputsize). El resultado pasa a ser la imagen en pantalla, el visor vuelve al modo de visualización y el evento [`apply`](./events#apply) entrega el resultado. El historial se conserva para el siguiente [`edit()`](#edit), salvo que [`keepHistory`](./options#keephistory) sea `false`. Si después de aplicar se deshacen todos los cambios, el resultado es la imagen original. Una vez empezado, no se puede interrumpir, y bloquea los controles mientras dura. No hace nada fuera del modo de edición, con una herramienta abierta o cuando no hay nada que aplicar.

Si falla, el evento [`error`](./events#error) lo notifica y la edición sigue abierta. La promesa se resuelve cuando termina, también si falla, así que escucha `error`: un `try/catch` no lo detecta.

### `cancel()`

```ts
function cancel(): void
```

Descarta los cambios hechos desde la última vez que se aplicó y vuelve al modo de visualización, con el resultado de esa vez en pantalla. No pregunta antes: eso lo hacen el botón Cancelar integrado y `Esc`. No hace nada mientras se aplica.

## Imagen

### `download()`

```ts
function download(): void
```

Guarda como archivo la imagen en pantalla: el último resultado editado, o si no, la imagen original. Funciona sin la opción [`download`](./options#download), que solo muestra un botón. El evento [`download`](./events#download) llega antes y puede impedirlo. No hace nada durante la edición, porque los cambios aún no se han aplicado. Si aún no se ha aplicado ningún cambio, un `src` de otro origen se abre en el navegador: consulta [Guardar el resultado](../guide/saving#download).

### `reload()`

```ts
function reload(): void
```

Vuelve a cargar el [`src`](./options#src) actual, lo que recupera la imagen original después de aplicar los cambios y borra el historial. Durante la edición, descarta los cambios. Sin `src`, no hace nada.
