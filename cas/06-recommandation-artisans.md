# Cas 06 : Recommandation d'artisans

## Contexte

Une plateforme met en relation des particuliers et des artisans du bâtiment (plombiers, électriciens, menuisiers) par recommandation. L'idée n'est pas de chercher un artisan au hasard, mais de trouver quelqu'un recommandé par un proche ou par un contact de son réseau.

## Qui l'utilise

- **Particuliers** : cherchent un artisan par métier et par ville, en priorité parmi ceux recommandés par leurs contacts.
- **Artisans** : tiennent leur fiche à jour et recommandent parfois des confrères d'autres métiers.
- **Modération** : vérifie les signalements et supprime les faux avis.

## Ordres de grandeur

- 3 000 personnes inscrites (particuliers et artisans).
- Environ 12 000 liens de connaissance et de recommandation.
- Recherche jusqu'à trois niveaux de relations.

*Ces chiffres sont un point de départ : complète-les avec tes propres estimations en notant ton calcul.*

## Contrainte

Chacun peut supprimer son compte à tout moment : son profil et tous ses liens doivent alors disparaître des recherches.

## Question pour aller plus loin

Une base en graphe est-elle nécessaire, ou une requête récursive dans une base relationnelle suffit-elle ?
