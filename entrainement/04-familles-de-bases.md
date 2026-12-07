# Entraînement : Les familles de bases

Chapitre du cours : [Les familles de bases](https://carnet.ludique.dev/bdd/04-familles-de-bases/)

## Questions

1. Associe chaque question à la famille qui y répond le plus facilement :
   - retrouver une session à partir d'un jeton
   - trouver les amis des amis de quelqu'un
   - calculer la moyenne mensuelle d'un million de ventes sur trois ans
   - afficher la fiche complète d'un produit en une lecture
2. Dans une base document, le pseudo d'un membre est copié dans chaque projet auquel il contribue. Quel problème cela pose-t-il ?
3. Pourquoi Redis sert-il rarement de base principale ?
4. Vrai ou faux : Cassandra appartient à la même famille que DuckDB et ClickHouse.
5. Pourquoi faut-il justifier chaque base supplémentaire dans un projet ?

## Réponses

1. Session à partir d'un jeton : clé-valeur. Amis des amis : graphe. Moyenne mensuelle sur trois ans : analytique en colonnes. Fiche complète en une lecture : document.
2. Si le membre change de pseudo, il faut modifier tous les documents qui contiennent une copie. Si le programme en oublie un, les données se contredisent. Le modèle document simplifie la lecture et complique l'écriture.
3. Redis garde ses données en mémoire. Selon sa configuration, un redémarrage peut faire perdre les dernières écritures. Il ne permet pas non plus de chercher par le contenu des valeurs.
4. Faux. Cassandra est souvent dite "orientée colonnes", mais elle range des lignes regroupées par clé et sert surtout à écrire beaucoup de données sur de nombreuses machines. DuckDB et ClickHouse sont des bases analytiques qui rangent les données colonne par colonne.
5. Chaque base supplémentaire est un système de plus à installer, sauvegarder, sécuriser, surveiller et garder cohérent avec les autres. Elle doit répondre à une question précise que la base principale traite mal.
