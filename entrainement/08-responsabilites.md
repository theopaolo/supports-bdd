# Entraînement : Les responsabilités

Chapitre du cours : [Les responsabilités](https://carnet.ludique.dev/bdd/08-responsabilites/)

## Questions

1. La sauvegarde a lieu chaque nuit à 3 heures. Un incident survient à 15 heures. Combien d'heures de modifications sont perdues ?
2. Que dit la règle 3-2-1 ?
3. Cite les trois comptes séparés d'une base sur un serveur, et les droits de chacun.
4. Une personne supprime son compte. Cite quatre endroits, en plus de la base principale, où ses données peuvent encore se trouver.
5. Une base de 5 gigaoctets a 1 réplique et 14 sauvegardes complètes quotidiennes. Quel volume total occupe-t-elle ?

## Réponses

1. De 3 heures à 15 heures, il s'écoule 15 moins 3, soit 12 heures de modifications.
2. Garder 3 copies des données, sur 2 supports différents, dont 1 hors du site principal.
3. Le compte de l'application lit et modifie les données sans changer la structure. Le compte des migrations modifie la structure au moment des déploiements. Les comptes des personnes sont nominatifs et le plus souvent limités à la lecture.
4. Parmi : les répliques, le cache, l'index de recherche, les journaux de l'application, les copies locales des navigateurs et les sauvegardes.
5. La base et sa réplique occupent 2 fois 5, soit 10 gigaoctets. Les sauvegardes occupent 14 fois 5, soit 70 gigaoctets. Le total vaut 10 plus 70, soit 80 gigaoctets, 16 fois le volume de départ.
