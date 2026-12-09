---
title: Recadrer
description: Comment Recadrer de PaperPic garde la partie de la photo qui contient le document, avec des poignées aux angles et aux bords, une loupe et le clavier.
---

# Recadrer

La photo d’un document montre souvent la table, une main ou d’autres papiers autour. Recadrer garde le rectangle qui contient le document et écarte le reste.

<Demo src="/samples/receipt.jpg" alt="Un ticket de caisse" :tools="['crop']" />

## Utilisation

1. Appuyez sur Modifier, puis sur Recadrer. Un rectangle apparaît dans l’image, avec une poignée à chaque coin et une au milieu de chaque bord.
2. Faites glisser les coins ou les bords jusqu’à ce que le rectangle encadre le document. Le panneau de Recadrer a des boutons de zoom pour les placer avec précision.
3. Appuyez sur Terminé, ou `Entrée`, pour ajouter le recadrage aux changements. Annuler cet outil, ou `Échap`, ferme Recadrer sans rien changer.

Tant que Recadrer est ouvert, l’image apparaît telle que sera le résultat, Ajuster et Nettoyer compris. Le recadrage est un changement comme un autre : il se retire avec Annuler la dernière action et devient définitif quand vous appuyez sur Appliquer.

## Poignées

- Un coin déplace les deux bords qui s’y rejoignent. La poignée au milieu d’un bord ne déplace que ce bord, même si le doigt dévie le long de celui-ci.
- Les poignées restent dans l’image, et le rectangle ne se retourne jamais.
- Avec le doigt ou un stylet, une loupe montre la zone dessous pendant le glissement d’une poignée, pour ne pas cacher où elle se pose.
- Sans faire glisser, appuyez sur une poignée, puis touchez l’endroit où elle va. La poignée reste mise en évidence jusque-là, les boutons de zoom zooment vers elle, et `Échap` la relâche.
- Au clavier, Tab passe par les coins puis par les bords, et les flèches déplacent la poignée qui a le focus de 1 pixel d’écran, ou de 10 avec Maj. Un bord ne fait que s’approcher du bord opposé ou s’en éloigner. `+` et `-` zooment vers la poignée qui a le focus. Les lecteurs d’écran annoncent chaque déplacement.

## Recadrer ou Redresser ?

Recadrer garde un rectangle tel quel. Sur une photo prise de biais, le document ressemble à un trapèze, et aucun rectangle ne lui correspond. Utilisez alors [Redresser](./straighten) : il déplace chaque coin séparément et met la page à plat.

## Depuis le code

Recadrer est dans la barre de modification par défaut, avec l’id `'crop'` dans [`tools`](../../reference/options#tools). Avec `toolbar: false`, ouvrez-le avec [`openTool()`](../../reference/methods#opentool) et fermez-le avec [`confirmTool()`](../../reference/methods#confirmtool) ou [`cancelTool()`](../../reference/methods#canceltool) :

```ts
pic.edit()
pic.openTool('crop')

// Plus tard, depuis un de vos boutons
pic.confirmTool()
```
