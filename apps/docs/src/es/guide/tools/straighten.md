---
title: Enderezar
description: Cómo Enderezar de PaperPic convierte la foto de un documento hecha en ángulo en una página plana, cómo estima las proporciones y cuándo usar aspectRatio.
---

# Enderezar

Un documento fotografiado en ángulo parece un trapecio: el borde lejano es más corto y el texto se inclina. Enderezar lo devuelve a una página plana y rectangular, como si se hubiera escaneado. Su id en la API es `perspective`.

<Demo src="/samples/receipt.jpg" alt="Un tique" :tools="['perspective']" />

## Cómo se usa

1. Pulsa Editar y luego Enderezar. Aparece un tirador para cada esquina, sobre el documento si el visor [lo encuentra](#finding-the-document).
2. Arrastra a su esquina del documento cada tirador que no esté en su sitio. Acércate con los botones de zoom de su panel para colocarlos con precisión.
3. Si conoces el papel, elige su [tamaño](#paper-size): A4, Carta o Tarjeta. Auto lo estima.
4. Pulsa Aceptar, o `Enter`. El visor muestra la página plana, recortada a las cuatro esquinas. Aceptar se activa cuando el visor encuentra el documento o cuando mueves una esquina.

Los tiradores funcionan como en [Recortar](./crop): una lupa en pantallas táctiles, pulsar y tocar en lugar de arrastrar, y Tab y las flechas con el teclado. Aquí la lupa también aparece al arrastrar una esquina con ratón, porque cada esquina tiene que caer justo sobre una del papel. Las cuatro esquinas siempre forman una figura convexa, así que la página siempre se puede aplanar.

Enderezar muestra la foto sin el blanco y negro de [Limpiar](./clean-up), porque en una página limpiada cuesta encontrar los bordes del papel. Al pulsar Aceptar vuelve el blanco y negro, y el gris se mantiene.

## Encontrar el documento {#finding-the-document}

Al abrirse Enderezar, el visor busca el documento en la foto y coloca sobre él las cuatro esquinas, así que puedes pulsar Aceptar enseguida. La búsqueda se hace en el navegador en una fracción de segundo, y no cambia nada hasta que pulsas Aceptar.

El visor solo propone aquello de lo que está bastante seguro. Si el papel se confunde con la mesa, o la foto no tiene ningún documento, las esquinas empiezan dentro de la imagen y esperan al usuario. Una esquina que el usuario ya ha tocado nunca se mueve sola.

## Tamaño de papel {#paper-size}

El panel de Enderezar ofrece tamaños de papel, que dan al resultado las proporciones exactas de ese papel:

| Opción  | Proporciones                                                                                  |
| ------- | --------------------------------------------------------------------------------------------- |
| Auto    | [`aspectRatio`](../../reference/options#aspectratio) o, si no, una [estimación](#proportions) |
| A4      | 210 × 297 mm, las mismas que A3 y A5                                                          |
| Carta   | 8,5 × 11 pulgadas, Carta de EE. UU.                                                           |
| Tarjeta | 85,6 × 53,98 mm, un carné o una tarjeta bancaria                                              |

Un tamaño solo fija las proporciones: no mueve las esquinas. El papel queda en vertical o en horizontal según las esquinas, así que no hay que elegir la orientación. Un tamaño que no es el del documento lo deforma, así que Enderezar empieza en Auto cada vez que se abre.

Con las cuatro esquinas en las esquinas de la imagen, Auto no cambia nada, y un tamaño da a la imagen entera las proporciones de ese papel.

## Proporciones {#proportions}

Una foto no dice la forma real de la página, así que Enderezar estima sus proporciones a partir de dónde quedan las esquinas en la foto. La estimación va bien con fotos hechas desde una distancia normal, pero no puede ser exacta.

La estimación usa la foto original, incluso después de un recorte, de un giro o de aplicar los cambios. Si ya se enderezó antes, usa el resultado de ese enderezado. Cuando se borra el historial, por ejemplo al aplicar con [`keepHistory: false`](../../reference/options#keephistory), el resultado pasa a contar como la foto nueva, así que en ese caso endereza primero.

Si conoces el documento, pon en [`aspectRatio`](../../reference/options#aspectratio) su ancho dividido por su alto, y el resultado toma esas proporciones:

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/invoice.jpg',
  aspectRatio: 210 / 297,
})
```

== Vue

```vue
<PaperPic src="/invoice.jpg" :aspect-ratio="210 / 297" />
```

== React

```tsx
<PaperPic src="/invoice.jpg" aspectRatio={210 / 297} />
```

:::

| Documento                           | `aspectRatio`  |
| ----------------------------------- | -------------- |
| Hoja A4, en vertical                | `210 / 297`    |
| Hoja US Letter, en vertical         | `8.5 / 11`     |
| Tarjeta de identidad, en horizontal | `85.6 / 53.98` |

Para una hoja en horizontal, invierte los números, como en `297 / 210`. Las proporciones se aplican a la página tal como se ve en pantalla, así que, si la foto está de lado, gírala con [Girar a la izquierda](./rotate-and-flip) antes de enderezarla.

## Esquinas que se salen de la foto

A veces una esquina del documento queda fuera de la foto. Los tiradores se quedan dentro de la imagen, así que coloca ese tirador en el borde de la foto, a lo largo del lado del documento que conserva el contenido. Las últimas filas se inclinan un poco y la estimación de las proporciones empeora, algo que [`aspectRatio`](../../reference/options#aspectratio) puede corregir.

En el [playground](../../playground) hay un tique de ejemplo con una esquina cortada para probarlo.

## Desde el código

Enderezar se abre con [`openTool('perspective')`](../../reference/methods#opentool) y se cierra con [`confirmTool()`](../../reference/methods#confirmtool) o [`cancelTool()`](../../reference/methods#canceltool):

```ts
pic.edit()
pic.openTool('perspective')
pic.setPaper({ size: 'a4' })

// Más tarde, desde un botón tuyo
pic.confirmTool()
```

Elige el tamaño de papel con [`setPaper()`](../../reference/methods#setpaper) mientras la herramienta está abierta. `confirmTool()` espera a que el visor encuentre el documento o se mueva una esquina, y el `canConfirm` del [estado](../../reference/state) dice cuándo puede.
