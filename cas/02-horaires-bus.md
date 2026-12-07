# Cas 02 : Horaires en temps réel d'un réseau de bus

## Contexte

Un réseau de bus urbain affiche les prochains passages en temps réel sur les écrans des arrêts et sur une application mobile. Chaque véhicule envoie sa position, tandis que le centre de régulation signale les retards et les déviations.

## Qui l'utilise

- **Bus** : leurs boîtiers GPS envoient leur position toutes les 15 secondes.
- **Régulateurs** : déclarent les incidents, les déviations et les trajets supprimés.
- **Voyageurs** : consultent les prochains passages à leur arrêt et les perturbations en cours.

## Ordres de grandeur

- 80 bus en circulation simultanément aux heures de pointe.
- 400 arrêts répartis sur 15 lignes.
- Jusqu'à 5 000 voyageurs connectés en même temps entre 8 h et 9 h, avec un rafraîchissement toutes les 30 secondes.

*Ces chiffres sont un point de départ : complète-les avec tes propres estimations en notant ton calcul.*

## Contrainte

Les temps d'attente affichés doivent rester fiables aux heures de pointe malgré l'afflux de lectures, et l'historique des retards doit rester consultable pour analyser la ponctualité des lignes.

## Question pour aller plus loin

Le temps d'attente affiché à un arrêt est-il une donnée source ou une donnée dérivée, et où faut-il le calculer ?
