---
title: Recortar
description: Cómo Recortar de PaperPic conserva la parte de la foto con el documento, con tiradores en las esquinas y los lados, una lupa y el teclado.
---

# Recortar

La foto de un documento suele mostrar la mesa, una mano u otros papeles alrededor. Recortar conserva el rectángulo que contiene el documento y descarta el resto.

<Demo src="/samples/receipt.jpg" alt="Un tique" :tools="['crop']" />

## Cómo se usa

1. Pulsa Editar y luego Recortar. Aparece un rectángulo dentro de la imagen, con un tirador en cada esquina y otro en el centro de cada lado.
2. Arrastra las esquinas o los lados hasta que el rectángulo enmarque el documento. El panel de Recortar tiene botones de zoom, así que puedes acercarte para colocarlos con precisión.
3. Pulsa Aceptar, o `Enter`, para añadir el recorte a los cambios. Cancelar esta herramienta, o `Esc`, cierra Recortar sin cambiar nada.

Mientras Recortar está abierta, la imagen se ve como quedará el resultado, con Ajustar y Limpiar incluidas. El recorte es un cambio como cualquier otro: se quita con Deshacer y se hace permanente al pulsar Aplicar.

## Tiradores

- Una esquina mueve los dos lados que se juntan en ella. El tirador del centro de un lado mueve solo ese lado, aunque el dedo se desvíe a lo largo de él.
- Los tiradores se quedan dentro de la imagen, y el rectángulo nunca se da la vuelta.
- Con el dedo o con un lápiz, una lupa muestra la zona que queda debajo mientras arrastras un tirador, para que no tape dónde cae.
- Sin arrastrar, pulsa un tirador y luego toca donde va. Hasta entonces el tirador queda resaltado, los botones de zoom acercan hacia él, y `Esc` lo suelta.
- Con el teclado, Tab pasa por las esquinas y luego por los lados, y las flechas mueven el tirador que tiene el foco 1 píxel de pantalla, o 10 con Mayús. Un lado solo se acerca al lado opuesto o se aleja de él. `+` y `-` acercan y alejan hacia el tirador con el foco. Los lectores de pantalla anuncian cada movimiento.

## ¿Recortar o Enderezar?

Recortar conserva un rectángulo tal cual. En una foto hecha en ángulo, el documento parece un trapecio y ningún rectángulo encaja. Para esos casos usa [Enderezar](./straighten): mueve cada esquina por separado y aplana la página.

## Desde el código

Recortar está en la barra de edición por defecto, con el id `'crop'` en [`tools`](../../reference/options#tools). Con `toolbar: false`, ábrela con [`openTool()`](../../reference/methods#opentool) y ciérrala con [`confirmTool()`](../../reference/methods#confirmtool) o [`cancelTool()`](../../reference/methods#canceltool):

```ts
pic.edit()
pic.openTool('crop')

// Más tarde, desde un botón tuyo
pic.confirmTool()
```
