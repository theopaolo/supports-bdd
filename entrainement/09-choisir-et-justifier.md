# Entraînement : Choisir et justifier

Chapitre du cours : [Choisir et justifier](https://carnet.ludique.dev/bdd/09-choisir-et-justifier/)

## Questions

1. Classe en contraintes ou en critères :
   - hébergement obligatoire en Europe
   - simplicité d'exploitation
   - fonctionnement hors connexion exigé par le client
   - coût
2. Une option obtient 4 sur un critère de poids 3, 2 sur un critère de poids 2 et 5 sur un critère de poids 1. Calcule son total.
3. À quoi sert le test de solidité d'une grille de décision ?
4. Un ADR liste cinq avantages de la base choisie et aucun inconvénient. Que lui manque-t-il ?
5. Laquelle de ces réponses justifie le mieux le rejet de Firestore ?
   - "Firestore, c'est moins bien"
   - "Firestore oblige à copier le pseudo d'un membre dans chaque projet"
   - "Je préfère SQL"

## Réponses

1. Contraintes : l'hébergement en Europe et le fonctionnement hors connexion exigé. Critères : la simplicité d'exploitation et le coût.
2. 3 fois 4 font 12, 2 fois 2 font 4, 1 fois 5 fait 5. Le total vaut 12 plus 4 plus 5, soit 21.
3. Il vérifie qu'un seul jugement ne suffit pas à changer le résultat. On modifie un poids à la fois et on refait le calcul. Si l'ordre change, la décision repose sur un jugement fragile qu'il faut discuter.
4. Des conséquences négatives. Tout choix en a. Un ADR qui n'en montre aucune fait douter de son analyse, et prive les lecteurs des limites à surveiller.
5. "Firestore oblige à copier le pseudo d'un membre dans chaque projet". Elle cite un fait lié à une question posée aux données. Les deux autres expriment une préférence.
