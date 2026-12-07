# Entraînement : Décider avant de coder

Chapitre associé : [Décider avant de coder](https://carnet.ludique.dev/bdd/01-decider-avant-de-coder/)

## Questions

1. Pourquoi vaut-il mieux choisir sa base de données avant de commencer à coder ?
2. Pour la boutique en ligne d'une librairie, indique pour chaque élément s'il s'agit d'une donnée source ou dérivée : le catalogue des livres, le chiffre d'affaires du mois, la page d'accueil en cache, les commandes passées.
3. Vrai ou faux : un cache en mémoire est un bon endroit pour stocker les paniers d'achat d'une boutique en ligne.
4. Une fois le projet en ligne, lequel de ces trois changements coûte le plus cher : ajouter un index de recherche, passer d'une base document à une base relationnelle, ou ajouter une colonne ?
5. Pourquoi vaut-il mieux éviter de déployer dès le départ une base répartie sur plusieurs serveurs pour une petite librairie en ligne ?

## Réponses

1. Le code se réécrit facilement, alors que les données accumulées doivent être converties, déplacées et vérifiées sans perte. Changer de base en cours de route coûte donc beaucoup plus cher que de refaire du code.
2. Le catalogue des livres et les commandes passées sont des **données sources** : si on les perd, l'information disparaît définitivement. Le chiffre d'affaires du mois et la page en cache sont des **données dérivées** : on peut les recalculer à partir des commandes et du catalogue.
3. **Faux.** Un panier est une donnée source : au moindre redémarrage du serveur, un cache en mémoire se vide et tous les paniers en cours disparaissent.
4. **Passer d'une base document à une base relationnelle**, car il faut convertir toutes les données et réécrire la plupart des requêtes. Un index de recherche est une donnée dérivée qu'on ajoute sans toucher aux sources, et une colonne s'ajoute simplement avec une migration.
5. Cela ajoute dès le premier jour beaucoup de complexité pour une charge qui n'arrivera peut-être jamais. Mieux vaut partir simple et faire évoluer l'architecture quand le besoin devient réel.
