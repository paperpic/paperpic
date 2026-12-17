---
title: Filigrane
description: Comment Filigrane de PaperPic répète une ligne de texte sur toute l’image, comme l’usage d’une copie de pièce d’identité, et ce qu’il n’empêche pas.
---

# Filigrane

La copie d’une pièce d’identité ou d’un ticket de caisse peut finir n’importe où, et rien sur elle ne dit à quoi elle servait. Filigrane répète une ligne de texte sur toute l’image, comme « Uniquement pour la location du 5 rue Principale », pour que la copie soit plus difficile à utiliser à d’autres fins.

<Demo src="/samples/receipt.jpg" alt="Un ticket de caisse" :tools="['watermark']" watermark="Uniquement pour la note de frais de mars" />

## Utilisation

1. Appuyez sur Modifier, puis sur Filigrane. Un champ prend la place des outils, avec son texte sélectionné, donc ce que vous tapez le remplace. Dans cette démo, l’application propose un texte.
2. Écrivez à quoi sert la copie, en 100 caractères au plus. L’image montre le filigrane pendant que vous tapez.
3. Appuyez sur Terminé, ou `Entrée`, pour le garder comme un seul changement. Annuler cet outil, ou `Échap`, ferme Filigrane sans rien changer.

Pendant la saisie, les autres touches écrivent dans le champ, donc les raccourcis de la visionneuse attendent que Filigrane se ferme.

Si l’image a déjà un filigrane, Filigrane se rouvre avec son texte, pour que vous puissiez le changer. Pour le retirer, videz le champ et appuyez sur Terminé : les changements faits après restent. Avec Annuler la dernière action, en revanche, vous retireriez aussi ces changements.

Les lignes de texte traversent l’image en diagonale, dans un gris à moitié transparent, visible aussi bien sur les parties claires que sur les parties sombres. La taille du texte suit celle de l’image, donc il a le même aspect quelle que soit la résolution, et il rapetisse quand il est trop long pour une ligne. Il reste droit quels que soient les rotations et les retournements, et son aspect est fixe. Recadrer et Redresser montrent l’image sans lui, car il est disposé de nouveau sur l’image qu’ils laissent.

## Ce qu’il fait et ce qu’il ne fait pas {#limits}

- Le filigrane passe après tous les autres changements, donc Ajuster et Nettoyer ne l’estompent jamais, et il recouvre aussi les zones de [Masquer](./redact).
- L’application des modifications l’écrit dans les pixels du résultat, donc chaque copie du fichier le porte.
- Il ne protège pas une copie. Il décourage sa réutilisation et montre à quoi elle servait, mais n’importe qui peut le retirer avec un éditeur d’images ou un outil d’IA. Pour cacher quelque chose pour de bon, recouvrez-le avec [Masquer](./redact).

La visionneuse garde l’image source jusqu’à la fin de l’historique, même après l’application des modifications, donc un appui sur Annuler la dernière action fait revenir l’image sans filigrane. Partagez toujours le résultat appliqué, jamais l’image source. Pour que l’utilisateur ne puisse plus défaire le filigrane une fois les modifications appliquées, utilisez [`keepHistory: false`](../../reference/options#keephistory) : chaque modification part alors du résultat.

## Proposer un texte {#propose}

Quand votre application sait à quoi sert la copie, l’option [`watermark`](../../reference/options#watermark) propose le texte. Filigrane s’ouvre avec lui tant que l’image n’a pas de filigrane, et l’utilisateur peut le garder, le changer ou le retirer. L’option n’ajoute aucun filigrane à elle seule : l’utilisateur appuie toujours sur Filigrane, puis sur Terminé.

:::tabs key:framework
== JavaScript

```ts
const pic = new PaperPic(container, {
  src: '/id-card.jpg',
  alt: 'Une pièce d’identité',
  watermark: 'Uniquement pour la location du 5 rue Principale',
})
```

== Vue

```vue
<PaperPic src="/id-card.jpg" alt="Une pièce d’identité" watermark="Uniquement pour la location du 5 rue Principale" />
```

== React

```tsx
<PaperPic src="/id-card.jpg" alt="Une pièce d’identité" watermark="Uniquement pour la location du 5 rue Principale" />
```

:::

## Depuis le code

Filigrane est dans la barre de modification par défaut, avec l’id `'watermark'` dans [`tools`](../../reference/options#tools). [`setWatermark()`](../../reference/methods#setwatermark) définit le texte depuis le code, et un texte vide retire le filigrane. Quand aucun outil n’est ouvert, elle ajoute tout de suite un changement. Le mode d’édition ne commence qu’une fois l’image chargée : faites donc les deux appels sur [`load`](../../reference/events#load) :

```ts
pic.on('load', () => {
  pic.edit()
  pic.setWatermark({ text: 'Uniquement pour la location du 5 rue Principale' })
})
```

Tant que Filigrane est ouvert, `setWatermark()` change le texte de son champ, et [`confirmTool()`](../../reference/methods#confirmtool) le garde comme un seul changement. Avec `toolbar: false`, le champ n’est pas à l’écran : recueillez le texte dans un champ à vous. Le `watermark` de l’[état](../../reference/state) contient le texte en vigueur, ou celui du champ tant que Filigrane est ouvert.
