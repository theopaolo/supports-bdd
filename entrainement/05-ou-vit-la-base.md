# Entraînement : Où vit la base

Chapitre du cours : [Où vit la base](https://carnet.ludique.dev/bdd/05-ou-vit-la-base/)

## Questions

1. Une page fait 8 requêtes successives vers une base située à 10 millisecondes d'aller-retour. Combien de temps attend-elle à cause de la distance ?
2. Cite deux limites d'une base embarquée comme SQLite.
3. Pourquoi une base dans le navigateur ne doit-elle pas être la seule copie de données importantes ?
4. Quels trois points vérifier avant de choisir une base gérée par un fournisseur ?
5. Qu'est-ce qu'une base *serverless*, et quel est son inconvénient ?

## Réponses

1. 8 fois 10 millisecondes, soit 80 millisecondes.
2. Elle vit sur une seule machine, donc plusieurs serveurs d'application ne peuvent pas la partager simplement. Elle ne traite qu'une seule écriture à la fois, et sa sauvegarde demande un peu de soin.
3. Le navigateur peut effacer ces données quand l'espace manque, et Safari peut les effacer après sept jours sans visite. Les données ne se retrouvent pas non plus sur un autre appareil.
4. L'endroit où les données sont hébergées, la possibilité d'exporter toutes les données dans un format standard, et le prix au volume prévu dans un an.
5. C'est une base gérée qui s'arrête quand personne ne l'utilise et redémarre à la première requête. Elle coûte moins cher pour un projet peu utilisé, mais la première requête après une période de calme peut attendre plusieurs centaines de millisecondes.
