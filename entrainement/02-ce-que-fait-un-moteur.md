# Entraînement : Ce que fait un moteur

Chapitre du cours : [Ce que fait un moteur](https://carnet.ludique.dev/bdd/02-ce-que-fait-un-moteur/)

## Questions

1. Que signifient `SCAN` et `SEARCH` dans le résultat de `EXPLAIN QUERY PLAN` ?
2. Une page d'index contient 200 entrées. Combien de lignes un arbre B de trois niveaux peut-il désigner ? Écris le calcul.
3. Pourquoi ajouter un index ralentit-il les écritures ?
4. À quel moment un moteur qui utilise un journal d'écriture anticipée confirme-t-il un `COMMIT` ?
5. Une application sur SQLite reçoit 3 000 écritures en une minute. Est-ce un problème pour un moteur qui ne traite qu'une seule écriture à la fois ? Fais le calcul en supposant qu'une écriture dure une milliseconde.

## Réponses

1. `SCAN` signifie que le moteur lit toute la table, ligne par ligne. `SEARCH` signifie qu'il va directement aux bonnes lignes grâce à un index.
2. Avec un niveau : 200 lignes. Avec deux niveaux : 200 fois 200, soit 40 000. Avec trois niveaux : 40 000 fois 200, soit 8 000 000 de lignes.
3. Chaque ajout, modification ou suppression d'une ligne doit aussi mettre à jour chaque index de la table. Plus la table a d'index, plus chaque écriture demande de travail.
4. Après avoir ajouté la modification au journal et forcé l'écriture de ce journal sur le disque. La recopie dans les pages de la base se fait plus tard. Après une panne, le moteur relit le journal et rejoue les modifications.
5. 3 000 écritures en 60 secondes font 50 écritures par seconde (3 000 / 60). À une milliseconde chacune, le moteur n'est occupé que 50 millisecondes par seconde. La file d'attente reste donc très courte : il faut mesurer avant de conclure à un problème.
