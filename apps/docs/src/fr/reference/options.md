---
title: Options
description: Toutes les options de PaperPic, avec leur type, leur valeur par défaut et leur effet, pour le constructeur, setOptions() et les props Vue et React.
---

# Options

Les options définissent ce que la visionneuse affiche et ce que l’utilisateur peut en faire. Passez-les à la création de la visionneuse, ou changez-les plus tard avec [`setOptions()`](./methods#setoptions). Les composants Vue et React les reçoivent comme props, avec les mêmes noms.

```ts
const pic = new PaperPic(container, { src: '/receipt.jpg', alt: 'Un ticket de caisse' })

pic.setOptions({ editable: false })
```

`setOptions()` ne change que les options que vous passez, et `undefined` remet une option à sa valeur par défaut. Elle n’émet jamais `change`. Une option hors de sa plage lève une `RangeError` qui la nomme, comme un `softness` de 2.

## Image

### `src`

- **Type :** [`PaperPicSource`](./types#paperpicsource)
- **Valeur par défaut :** aucune

L’image à afficher : une URL, ou un `File` ou un `Blob`. Une image d’une autre origine s’affiche, mais ne peut pas être modifiée : [Charger des images](../guide/loading#fetch) explique pourquoi, et quoi faire.

Passer la même valeur une nouvelle fois ne recharge pas l’image, donc le résultat d’une modification reste affiché. Appelez [`reload()`](./methods#reload) pour retrouver l’original. Une nouvelle valeur pendant la modification abandonne les changements.

### `alt`

- **Type :** `string`
- **Valeur par défaut :** `''`

Décrit l’image pour les lecteurs d’écran. Sans `alt`, les lecteurs d’écran ignorent l’image, comme une `<img>` dont l’`alt` est vide.

## Interface

### `editable`

- **Type :** `boolean`
- **Valeur par défaut :** `true`

Indique si l’utilisateur peut modifier l’image. Avec `false`, c’est une visionneuse en lecture seule, et sa barre d’outils ajoute des boutons pour faire pivoter l’image. Cette rotation ne change que l’affichage. Changer cette option pendant la modification abandonne les changements.

### `keepHistory`

- **Type :** `boolean`
- **Valeur par défaut :** `true`

Indique si l’application des modifications conserve l’historique. Par défaut, un utilisateur qui appuie sur Modifier après avoir appliqué les modifications reprend les mêmes changements, et le bouton Annuler la dernière action remonte au-delà de l’application, jusqu’à l’original. Un appui sur Annuler ramène au dernier résultat appliqué. Avec `false`, l’application des modifications vide l’historique, et la modification suivante part du résultat.

Tant que l’historique dure, la visionneuse garde l’image source, donc le bouton Annuler la dernière action peut montrer de nouveau ce que [Masquer](../guide/tools/redact) a recouvert. Le résultat ne le contient pas tant que la zone reste dans les changements : si l’utilisateur l’annule et applique de nouveau, le nouveau résultat le montre. Désactivez cette option quand l’écran ne doit plus le montrer, et n’appelez pas [`reload()`](./methods#reload), qui charge le `src` d’origine. Un nouveau `src`, `reload()` et un changement d’`editable` mettent fin à l’historique, tout comme la désactivation de cette option après une application des modifications. [Modification](../guide/editing#apply) explique le déroulement.

### `toolbar`

- **Type :** `boolean`
- **Valeur par défaut :** `true`

Indique s’il faut afficher la barre d’outils et la barre de modification intégrées. Sans elles, créez vos propres commandes avec les [méthodes](./methods).

### `tools`

- **Type :** [`readonly ToolId[]`](./types#toolid)
- **Valeur par défaut :** tous les outils

Les outils que propose la barre de modification. Ils gardent l’ordre de ce tableau, quel que soit l’ordre du tableau passé. Elle ne choisit que les boutons : les [méthodes](./methods) fonctionnent avec tous les outils.

| Id              | Bouton                                      |
| --------------- | ------------------------------------------- |
| `'crop'`        | Recadrer                                    |
| `'perspective'` | Redresser                                   |
| `'rotate'`      | Pivoter à gauche                            |
| `'flip'`        | Retourner                                   |
| `'adjust'`      | Ajuster, pour la luminosité et le contraste |
| `'finish'`      | Nettoyer                                    |
| `'redact'`      | Masquer                                     |
| `'watermark'`   | Filigrane                                   |

### `wheelZoom`

- **Type :** `boolean`
- **Valeur par défaut :** `true`

Indique si la molette zoome sur l’image. Désactivez-la quand la visionneuse se trouve dans une longue page, pour que la molette fasse défiler la page. Un pincement sur un trackpad ne zoome plus sur l’image non plus, car le navigateur le traite comme la molette.

### `download`

- **Type :** `boolean`
- **Valeur par défaut :** `false`

Indique si la barre d’outils a un bouton qui enregistre l’image affichée : le dernier résultat appliqué, ou sinon l’image source. Le bouton est masqué pendant la modification. L’événement [`download`](./events#download) vous permet d’enregistrer le fichier autrement. Tant qu’aucune modification n’a été appliquée, un `src` d’une autre origine s’ouvre dans le navigateur au lieu d’être enregistré : [Enregistrer le résultat](../guide/saving#download) explique quoi faire.

### `labels`

- **Type :** [`Partial<PaperPicLabels>`](./types#paperpiclabels)
- **Valeur par défaut :** les textes en anglais

Remplace n’importe quel texte que le composant affiche ou annonce. [Libellés](./labels) liste toutes les clés.

### `icons`

- **Type :** [`Partial<PaperPicIcons>`](./types#paperpicicons)
- **Valeur par défaut :** les icônes intégrées

Remplace n’importe quelle icône par votre propre balisage d’un seul élément, comme un `<svg>`. Le balisage entre dans la page en HTML, donc ne passez que du balisage de confiance. Une chaîne vide laisse sans icône les boutons de cette icône. [Styles](../guide/styling#icons) montre un exemple.

Chaque clé nomme une icône, et certaines icônes apparaissent sur deux boutons :

| Clé              | Bouton                                                                      |
| ---------------- | --------------------------------------------------------------------------- |
| `adjust`         | Ajuster                                                                     |
| `apply`          | Appliquer, et Terminé dans chaque outil                                     |
| `brightness`     | Luminosité, dans le panneau d’Ajuster                                       |
| `cancel`         | Annuler, et Annuler cet outil                                               |
| `contrast`       | Contraste, dans le panneau d’Ajuster                                        |
| `crop`           | Recadrer                                                                    |
| `download`       | Télécharger                                                                 |
| `edit`           | Modifier                                                                    |
| `finish`         | Nettoyer                                                                    |
| `fitHeight`      | Ajuster à la hauteur                                                        |
| `fitWidth`       | Ajuster à la largeur                                                        |
| `flip`           | Retourner                                                                   |
| `perspective`    | Redresser                                                                   |
| `redact`         | Masquer                                                                     |
| `redo`           | Rétablir                                                                    |
| `rotateDocument` | Pivoter à gauche, dans la barre de modification                             |
| `rotateLeft`     | Pivoter à gauche, dans la barre d’outils d’une visionneuse en lecture seule |
| `rotateRight`    | Pivoter à droite, dans la barre d’outils d’une visionneuse en lecture seule |
| `undo`           | Annuler la dernière action                                                  |
| `watermark`      | Filigrane                                                                   |
| `zoomIn`         | Zoom avant                                                                  |
| `zoomOut`        | Zoom arrière                                                                |

## Résultat

### `output`

- **Type :** [`PaperPicOutput`](./types#paperpicoutput)
- **Valeur par défaut :** le format de l’image source, ou PNG

Le format de l’image modifiée. `type` vaut `'image/jpeg'`, `'image/png'` ou `'image/webp'`, et `quality` va de 0 à 1 pour JPEG et WebP, avec `0.92` par défaut.

Sans `type`, une image en noir et blanc est en PNG, car le JPEG abîmerait ses bords nets. Toute autre image garde le format de la source quand c’est du JPEG, du PNG ou du WebP, que PaperPic lit dans l’extension de l’URL ou le type du `File` ou du `Blob`. Sinon, le résultat est en PNG, comme quand le navigateur ne sait pas encoder le format.

### `maxOutputSize`

- **Type :** `number`
- **Valeur par défaut :** la pleine résolution

Le plus grand côté de l’image modifiée, en pixels. Un résultat plus grand est réduit.

### `filename`

- **Type :** `string`
- **Valeur par défaut :** le nom de l’image source

Le nom du fichier enregistré. Donnez-le sans extension : PaperPic ajoute celle du format, donc un `receipt.jpg` en noir et blanc s’enregistre en `receipt.png`. Quand la source n’a pas de nom, comme un `Blob`, le fichier s’appelle `image`. Tant qu’aucune modification n’a été appliquée, une URL sans extension s’enregistre sans extension, car son format est inconnu.

## Outils

### `aspectRatio`

- **Type :** `number`
- **Valeur par défaut :** estimées

Les proportions réelles du document, en largeur divisée par hauteur, comme `210 / 297` pour une feuille A4. Redresser donne ces proportions à son résultat. Sans elles, il les estime à partir de la photo. Recadrer ne les utilise pas : son rectangle reste libre. L’utilisateur peut aussi choisir un [format de papier](../guide/tools/straighten#paper-size) dans le panneau de Redresser, qui l’emporte sur cette option pour ce redressement.

### `softness`

- **Type :** `number`, de 0 à 1
- **Valeur par défaut :** `0.25`

La quantité de gris que le noir et blanc garde au bord des lettres, ce qui les rend plus faciles à lire. Utilisez `0` pour un noir et blanc strict, qui donne des fichiers plus petits mais casse les traits fins.

### `watermark`

- **Type :** `string`, de 100 caractères au plus
- **Valeur par défaut :** aucune

Le texte que propose [Filigrane](../guide/tools/watermark#propose), comme l’usage prévu pour une copie. Filigrane s’ouvre avec lui tant que l’image n’a pas de filigrane, et l’utilisateur peut le garder, le changer ou le retirer. Elle n’ajoute aucun filigrane à elle seule : [`setWatermark()`](./methods#setwatermark) en ajoute un depuis le code.
