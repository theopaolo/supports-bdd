# Modèle d'ADR

Méthode : chapitre [Choisir et justifier](https://carnet.ludique.dev/bdd/09-choisir-et-justifier/) et chapitre [ADR](https://carnet.ludique.dev/architecture-logicielle/06-adr/) du cours d'architecture logicielle. Un ADR de base de données tient en une page. Copie ce modèle, remplace les consignes entre crochets, puis supprime les crochets.

```markdown
# ADR-001 : [base choisie] comme base principale de [nom du cas]

## Contexte
[Qui utilise l'application, ses questions principales, ses volumes avec leurs hypothèses,
ses données personnelles et l'équipe qui la construit.]

## Contraintes et critères
Contraintes : [les conditions non négociables].
Critères : [les critères avec leurs poids].

## Hypothèses et preuves
[Ce qui a été mesuré, ce qui vient d'une documentation, ce qui reste une hypothèse.]

## Décision
[La base choisie, son emplacement et son mode de fonctionnement, en une ou deux phrases.]

## Alternatives considérées
[Chaque option écartée, son total dans la grille et la raison principale de l'écarter.
Les options éliminées par une contrainte, avec cette contrainte.]

## Conséquences
[Au moins deux conséquences positives et au moins une conséquence négative.
La politique de sauvegarde et la façon d'effacer une donnée personnelle.]

## Réexamen
[Les conditions mesurables qui feraient rouvrir la décision.]
```

## Vérifier son ADR avant de le rendre

- Le contexte donne des ordres de grandeur accompagnés de leur calcul.
- Les critères et leurs poids ne favorisent pas après coup l'option choisie.
- Chaque alternative écartée l'est pour une raison liée au cas.
- Les conséquences contiennent au moins un point négatif.
- Chaque condition de réexamen se vérifie par une mesure ou un évènement précis.
