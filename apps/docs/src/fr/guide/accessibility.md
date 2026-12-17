---
title: Accessibilité
description: Comment PaperPic marche au clavier, avec les lecteurs d’écran et sur écran tactile, quelles préférences il respecte et ce que votre application fournit.
---

# Accessibilité

On lit et on corrige des documents à la souris, au doigt, au clavier ou avec un lecteur d’écran. PaperPic vise le niveau AA des WCAG 2.2, et l’essentiel du travail est intégré. Cette page indique ce qu’il fait et ce que votre application doit ajouter.

## Ce que doit faire votre application

- **Une description.** Passez [`alt`](../reference/options#alt), comme « Ticket de caisse du 5 novembre ». Les lecteurs d’écran le lisent comme nom de l’image.
- **Des textes dans la langue de l’utilisateur.** Les lecteurs d’écran annoncent les boutons et les changements, donc traduisez-les avec [`labels`](./labels).
- **Vos propres commandes, le cas échéant.** Avec `toolbar: false`, les boutons que vous créez remplacent ceux intégrés, et ils ont besoin de leurs propres noms et de la prise en charge du clavier.
- **Un focus visible.** Évitez que votre CSS masque le contour de focus de la visionneuse.

## Clavier {#keyboard}

Quand le focus est dans la visionneuse :

| Touche                   | Action                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `+` et `-`               | Zoom avant et arrière                                                              |
| Flèches                  | Déplacer                                                                           |
| `0`                      | Adapter l’image entière                                                            |
| `Ctrl+Z`                 | Annuler la dernière action                                                         |
| `Ctrl+Maj+Z` ou `Ctrl+Y` | Rétablir                                                                           |
| `Entrée`                 | Valider l’outil ouvert, sinon appliquer les changements                            |
| `Échap`                  | Relâcher un coin sélectionné, fermer l’outil ouvert, sinon annuler les changements |

Sur macOS, `Cmd` fonctionne comme `Ctrl`. Quand un bouton a le focus, `Entrée` appuie plutôt sur ce bouton. Avant d’annuler les changements, `Échap` demande confirmation. Avec `toolbar: false`, `Échap` ferme toujours un outil, mais n’annule pas la modification : c’est votre interface qui décide.

- **Barre d’outils et barre de modification.** Tab atteint chaque barre, et dans la barre les flèches passent d’un bouton à l’autre, avec `Début` et `Fin` pour le premier et le dernier.
- **Poignées.** Avec Recadrer ou Redresser ouvert, Tab passe d’une poignée à l’autre : d’abord les angles, puis les bords de Recadrer. Les flèches déplacent celle qui a le focus de 1 pixel d’écran, ou de 10 avec Maj. Les lecteurs d’écran entendent ces touches, et qu’Entrée termine, dans la description de chaque poignée.
- **Règles.** Les règles d’Ajuster et de Nettoyer sont des curseurs natifs : les flèches, `Pg préc`, `Pg suiv`, `Début` et `Fin` les déplacent. `Entrée` garde la valeur, comme le bouton Terminé, et `Échap` ferme l’outil sans elle.
- **Champ.** Le champ de Filigrane garde les autres touches pour son texte, donc les raccourcis de la visionneuse attendent tant qu’il a le focus. `Entrée` garde le texte, comme le bouton Terminé, et `Échap` ferme l’outil sans lui.

## Lecteurs d’écran

- L’image a le rôle d’une image, nommée par `alt`. Sans `alt`, les lecteurs d’écran l’ignorent.
- La barre d’outils et la barre de modification ont leur propre nom, comme « Commandes de l’image » et « Commandes de modification ».
- Une annonce signale ce que l’utilisateur ne peut pas voir avec le seul focus : le chargement de l’image, le niveau de zoom, le début du mode d’édition, un document que Redresser trouve, un coin sélectionné et la position d’un coin déplacé, la valeur d’une règle, le résultat de l’application des modifications et tout échec.
- Les finitions de Nettoyer sont des boutons qui disent s’ils sont enfoncés. Un outil en usage, qu’un point marque à l’écran, est décrit comme « Actif ». En noir et blanc, Ajuster est décrit avec la raison pour laquelle il est désactivé.

## Écrans tactiles

- Avec `any-pointer: coarse`, les boutons et les poignées mesurent au moins 44 pixels. Tout écran tactile y répond, même sur un ordinateur portable avec pavé tactile.
- Sur un écran étroit, les outils de la barre de modification rétrécissent jusqu’à 36 pixels de large avant que leur ligne défile horizontalement. Un fondu au bord de la ligne montre qu’il y a d’autres outils.
- Pendant qu’un doigt fait glisser un coin, une loupe montre la zone sous le doigt.
- Un coin se déplace aussi sans faire glisser : appuyez sur sa poignée, puis touchez l’endroit où il va. Cela fonctionne aussi à la souris.
- Tant que l’image est adaptée, un doigt fait défiler la page, donc la visionneuse ne retient personne prisonnier. Une fois zoomée, il déplace l’image.

## Préférences

- **Mouvement réduit.** Avec `prefers-reduced-motion: reduce`, les boutons changent d’état sans transitions, et les coins vont aussitôt sur le document que Redresser trouve, sans glisser.
- **Couleurs forcées.** Dans le contraste élevé de Windows et les autres modes de couleurs forcées, les boutons enfoncés et les actions principales gardent un contour visible.
- **Mode sombre.** Les couleurs suivent le `color-scheme` de votre page, qui peut suivre le système. Voir [Styles](./styling#dark-mode).
