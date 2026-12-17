---
title: Marca de agua
description: Cómo Marca de agua de PaperPic repite un texto sobre toda la imagen, como el fin de la copia de un documento de identidad, y qué no puede impedir.
---

# Marca de agua

La copia de un documento de identidad o de un tique puede acabar en cualquier parte, y nada en ella dice para qué era. Marca de agua repite una línea de texto sobre toda la imagen, como «Solo para el alquiler de la calle Mayor 5», para que cueste más usar la copia para otra cosa.

<Demo src="/samples/receipt.jpg" alt="Un tique" :tools="['watermark']" watermark="Solo para la nota de gastos de marzo" />

## Cómo se usa

1. Pulsa Editar y luego Marca de agua. Un campo ocupa el lugar de las herramientas, con su texto seleccionado, así que lo que escribas lo sustituye. En esta demo, la app propone un texto.
2. Escribe para qué es la copia, hasta 100 caracteres. La imagen muestra la marca de agua mientras escribes.
3. Pulsa Aceptar, o `Enter`, para conservarla como un solo cambio. Cancelar esta herramienta, o `Esc`, cierra Marca de agua sin cambiar nada.

Mientras escribes, las demás teclas escriben en el campo, así que los atajos del visor esperan a que se cierre Marca de agua.

Si la imagen ya tiene marca de agua, Marca de agua se abre con su texto, para que puedas cambiarlo. Para quitarla, vacía el campo y pulsa Aceptar: los cambios posteriores se mantienen. Deshacer, en cambio, también quitaría esos cambios.

Las filas de texto cruzan la imagen en diagonal, en un gris con la mitad de opacidad, que se ve igual sobre las partes claras que sobre las oscuras. El tamaño del texto sigue al de la imagen, así que se ve igual con cualquier resolución, y se reduce cuando el texto no cabe en una fila. Queda recto sean cuales sean los giros y los volteos, y su aspecto es fijo. Recortar y Enderezar muestran la imagen sin ella, porque se vuelve a colocar sobre la imagen que dejan.

## Qué hace y qué no {#limits}

- La marca de agua se aplica después de todos los demás cambios, así que Ajustar y Limpiar nunca la desvanecen, y también queda por encima de las zonas de [Tapar](./redact).
- Al aplicar los cambios, se escribe en los píxeles del resultado, así que cada copia del archivo la lleva.
- No hace segura una copia. Disuade de reutilizarla y muestra para qué era, pero cualquiera con un editor de imágenes, o con una herramienta de IA, puede quitarla. Para ocultar algo de verdad, cúbrelo con [Tapar](./redact).

El visor conserva la imagen original hasta que se borra el historial, también después de aplicar, así que con Deshacer se recupera la imagen sin la marca de agua. Comparte siempre el resultado editado, nunca la imagen original. Para que el usuario no pueda deshacer la marca de agua una vez aplicados los cambios, usa [`keepHistory: false`](../../reference/options#keephistory): así cada edición empieza desde el resultado.

## Proponer un texto {#propose}

Cuando tu app sabe para qué es la copia, la opción [`watermark`](../../reference/options#watermark) propone el texto. Marca de agua se abre con él mientras la imagen no tiene marca de agua, y el usuario puede conservarlo, cambiarlo o quitarlo. La opción no añade ninguna marca de agua por sí sola: el usuario sigue teniendo que pulsar Marca de agua y luego Aceptar.

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/id-card.jpg',
  alt: 'Un documento de identidad',
  watermark: 'Solo para el alquiler de la calle Mayor 5',
})
```

== Vue

```vue
<PaperPic src="/id-card.jpg" alt="Un documento de identidad" watermark="Solo para el alquiler de la calle Mayor 5" />
```

== React

```tsx
<PaperPic src="/id-card.jpg" alt="Un documento de identidad" watermark="Solo para el alquiler de la calle Mayor 5" />
```

:::

## Desde el código

Marca de agua está en la barra de edición por defecto, con el id `'watermark'` en [`tools`](../../reference/options#tools). [`setWatermark()`](../../reference/methods#setwatermark) fija el texto desde el código, y un texto vacío quita la marca de agua. Sin ninguna herramienta abierta, añade un cambio al momento. El modo de edición solo empieza cuando la imagen ha cargado, así que haz las dos llamadas en [`load`](../../reference/events#load):

```ts
pic.on('load', () => {
  pic.edit()
  pic.setWatermark({ text: 'Solo para el alquiler de la calle Mayor 5' })
})
```

Con Marca de agua abierta, `setWatermark()` cambia el texto de su campo, y [`confirmTool()`](../../reference/methods#confirmtool) lo conserva como un solo cambio. Con `toolbar: false`, el campo no está en pantalla, así que recoge el texto en un campo propio. El `watermark` del [estado](../../reference/state) guarda el texto en uso, o el del campo mientras Marca de agua está abierta.
