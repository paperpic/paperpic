---
title: Opciones
description: Todas las opciones de PaperPic, con su tipo, su valor por defecto y su efecto, para el constructor, setOptions() y las props de Vue y React.
---

# Opciones

Las opciones definen qué muestra el visor y qué puede hacer el usuario con él. Pásalas al crear el visor, o cámbialas después con [`setOptions()`](./methods#setoptions). Los componentes de Vue y React las reciben como props con los mismos nombres.

```ts
const pic = new PaperPic(container, { src: '/receipt.jpg', alt: 'Un tique' })

pic.setOptions({ editable: false })
```

`setOptions()` cambia solo las opciones que pasas, y `undefined` devuelve una opción a su valor por defecto. Nunca emite `change`. Una opción fuera de su rango lanza un `RangeError` que la nombra, como un `softness` de 2.

## Imagen

### `src`

- **Tipo:** [`PaperPicSource`](./types#paperpicsource)
- **Valor por defecto:** ninguno

La imagen que se muestra: una URL, o un `File` o un `Blob`. Una imagen de otro origen se muestra, pero no se puede editar: [Cargar imágenes](../guide/loading#fetch) explica por qué y qué hacer.

Pasar el mismo valor otra vez no recarga la imagen, así que el resultado editado sigue en pantalla. Llama a [`reload()`](./methods#reload) para recuperar la original. Un valor nuevo durante la edición descarta los cambios.

### `alt`

- **Tipo:** `string`
- **Valor por defecto:** `''`

Describe la imagen para los lectores de pantalla. Sin `alt`, los lectores de pantalla omiten la imagen, como hacen con un `<img>` de `alt` vacío.

## Interfaz

### `editable`

- **Tipo:** `boolean`
- **Valor por defecto:** `true`

Si el usuario puede editar la imagen. Con `false` es un visor de solo lectura, y su barra de herramientas añade botones para girar la imagen. Ese giro solo cambia lo que se ve. Cambiar esta opción durante la edición descarta los cambios.

### `keepHistory`

- **Tipo:** `boolean`
- **Valor por defecto:** `true`

Si Aplicar conserva el historial. Por defecto, cuando el usuario pulsa Editar después de aplicar, sigue con los mismos cambios, y con Deshacer puede ir más atrás de lo aplicado, hasta la imagen original. Cancelar vuelve a lo último aplicado. Con `false`, Aplicar vacía el historial y la siguiente edición parte del resultado.

Mientras dura el historial, el visor conserva la imagen original, así que con Deshacer se puede volver a ver lo que cubrió [Tapar](../guide/tools/redact). El resultado lo deja fuera solo mientras la zona siga entre los cambios: si el usuario la deshace y vuelve a aplicar, el nuevo resultado lo muestra. Desactiva esta opción cuando la pantalla no deba volver a mostrarlo, y no llames a [`reload()`](./methods#reload), que carga el `src` original. Un `src` nuevo, `reload()` o un cambio de `editable` borran el historial, y también desactivar esta opción después de aplicar. [Edición](../guide/editing#apply) explica el proceso.

### `toolbar`

- **Tipo:** `boolean`
- **Valor por defecto:** `true`

Si se muestran la barra de herramientas y la barra de edición integradas. Sin ellas, crea tus propios controles con los [métodos](./methods).

### `tools`

- **Tipo:** [`readonly ToolId[]`](./types#toolid)
- **Valor por defecto:** todas las herramientas

Las herramientas que ofrece la barra de edición. Mantienen el orden de esta tabla, sea cual sea el orden del array. Solo elige los botones: los [métodos](./methods) funcionan con todas las herramientas.

| Id              | Botón                                  |
| --------------- | -------------------------------------- |
| `'crop'`        | Recortar                               |
| `'perspective'` | Enderezar                              |
| `'rotate'`      | Girar a la izquierda                   |
| `'flip'`        | Voltear                                |
| `'adjust'`      | Ajustar, para el brillo y el contraste |
| `'finish'`      | Limpiar                                |
| `'redact'`      | Tapar                                  |
| `'watermark'`   | Marca de agua                          |

### `wheelZoom`

- **Tipo:** `boolean`
- **Valor por defecto:** `true`

Si la rueda hace zoom en la imagen. Desactívala cuando el visor esté en una página larga, para que la rueda haga scroll en la página. Pellizcar en un trackpad también deja de hacer zoom en la imagen, porque el navegador lo trata como la rueda.

### `download`

- **Tipo:** `boolean`
- **Valor por defecto:** `false`

Si la barra de herramientas tiene un botón que guarda la imagen en pantalla: el último resultado editado, o si no, la imagen original. El botón se oculta durante la edición. El evento [`download`](./events#download) te permite guardar el archivo de otra forma. Si aún no se ha aplicado ningún cambio, un `src` de otro origen se abre en el navegador en vez de guardarse: [Guardar el resultado](../guide/saving#download) explica qué hacer.

### `labels`

- **Tipo:** [`Partial<PaperPicLabels>`](./types#paperpiclabels)
- **Valor por defecto:** los textos en inglés

Sustituye cualquiera de los textos que el componente muestra o anuncia. [Textos de la interfaz](./labels) recoge todas las claves.

### `icons`

- **Tipo:** [`Partial<PaperPicIcons>`](./types#paperpicicons)
- **Valor por defecto:** los iconos incluidos

Sustituye cualquiera de los iconos por tu propio marcado de un solo elemento, como un `<svg>`. El marcado entra en la página como HTML, así que pasa solo marcado de confianza. Una cadena vacía deja sin icono los botones de ese icono. [Estilos](../guide/styling#icons) muestra un ejemplo.

Cada clave nombra un icono, y algunos iconos aparecen en dos botones:

| Clave            | Botón                                                                         |
| ---------------- | ----------------------------------------------------------------------------- |
| `adjust`         | Ajustar                                                                       |
| `apply`          | Aplicar, y Aceptar en cada herramienta                                        |
| `brightness`     | Brillo, en el panel de Ajustar                                                |
| `cancel`         | Cancelar, y Cancelar esta herramienta                                         |
| `contrast`       | Contraste, en el panel de Ajustar                                             |
| `crop`           | Recortar                                                                      |
| `download`       | Descargar                                                                     |
| `edit`           | Editar                                                                        |
| `finish`         | Limpiar                                                                       |
| `fitHeight`      | Ajustar al alto                                                               |
| `fitWidth`       | Ajustar al ancho                                                              |
| `flip`           | Voltear                                                                       |
| `perspective`    | Enderezar                                                                     |
| `redact`         | Tapar                                                                         |
| `redo`           | Rehacer                                                                       |
| `rotateDocument` | Girar a la izquierda, en la barra de edición                                  |
| `rotateLeft`     | Girar a la izquierda, en la barra de herramientas de un visor de solo lectura |
| `rotateRight`    | Girar a la derecha, en la barra de herramientas de un visor de solo lectura   |
| `undo`           | Deshacer                                                                      |
| `watermark`      | Marca de agua                                                                 |
| `zoomIn`         | Acercar                                                                       |
| `zoomOut`        | Alejar                                                                        |

## Resultado

### `output`

- **Tipo:** [`PaperPicOutput`](./types#paperpicoutput)
- **Valor por defecto:** el formato de la imagen original, o PNG

El formato de la imagen editada. `type` es `'image/jpeg'`, `'image/png'` o `'image/webp'`, y `quality` va de 0 a 1 para JPEG y WebP, con `0.92` por defecto.

Sin `type`, una imagen en blanco y negro sale en PNG, porque JPEG dañaría sus bordes nítidos. Cualquier otra imagen mantiene el formato de la original cuando es JPEG, PNG o WebP, que PaperPic saca de la extensión de la URL o del tipo del `File` o del `Blob`. Si no, el resultado es PNG, igual que cuando el navegador no sabe codificar el formato.

### `maxOutputSize`

- **Tipo:** `number`
- **Valor por defecto:** la resolución completa

El lado más largo de la imagen editada, en píxeles. Un resultado mayor se reduce.

### `filename`

- **Tipo:** `string`
- **Valor por defecto:** el nombre de la imagen original

El nombre del archivo guardado. Escríbelo sin extensión: PaperPic añade la del formato, así que un `receipt.jpg` en blanco y negro se guarda como `receipt.png`. Si la imagen original no tiene nombre, como un `Blob`, el archivo se llama `image`. Si aún no se ha aplicado ningún cambio, una URL sin extensión se guarda sin ella, porque no se sabe su formato.

## Herramientas

### `aspectRatio`

- **Tipo:** `number`
- **Valor por defecto:** se estiman

Las proporciones reales del documento, como ancho dividido por alto, por ejemplo `210 / 297` para una hoja A4. Enderezar da a su resultado estas proporciones. Sin ellas, las estima a partir de la foto. Recortar no las usa: su rectángulo sigue libre. El usuario también puede elegir un [tamaño de papel](../guide/tools/straighten#paper-size) en el panel de Enderezar, que manda sobre esta opción en ese enderezado.

### `softness`

- **Tipo:** `number`, de 0 a 1
- **Valor por defecto:** `0.25`

Cuánto gris conserva el blanco y negro en los bordes de las letras, lo que las hace más fáciles de leer. Usa `0` para un blanco y negro estricto, que da archivos más pequeños pero rompe los trazos finos.

### `watermark`

- **Tipo:** `string`, de hasta 100 caracteres
- **Valor por defecto:** ninguno

El texto que propone [Marca de agua](../guide/tools/watermark#propose), como para qué es una copia. Marca de agua se abre con él mientras la imagen no tiene marca de agua, y el usuario puede conservarlo, cambiarlo o quitarlo. No añade ninguna marca de agua por sí sola: [`setWatermark()`](./methods#setwatermark) añade una desde el código.
