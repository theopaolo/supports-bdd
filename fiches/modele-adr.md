# Modèle d'ADR

Un **ADR** (*architecture decision record*) tient sur une page et garde la trace d'un choix technique, de son contexte et de ses limites (voir [Choisir et justifier](https://carnet.ludique.dev/bdd/09-choisir-et-justifier/) et le chapitre [ADR](https://carnet.ludique.dev/architecture-logicielle/06-adr/)).

```markdown
# ADR-001 : [base choisie] comme base principale de [nom du cas]

## Contexte
[Utilisateurs, requêtes principales, ordres de grandeur avec leur calcul,
données personnelles et compétences de l'équipe.]

## Contraintes et critères
Contraintes : [conditions non négociables].
Critères : [critères et poids fixés avant la notation].

## Hypothèses et preuves
[Ce qui a été mesuré, ce qui vient d'une documentation, ce qui reste une hypothèse.]

## Décision
[La base retenue, son emplacement et son mode de fonctionnement, en deux ou trois phrases.]

## Alternatives considérées
[Chaque option écartée avec son score et la raison concrète de son rejet,
plus les options éliminées par une contrainte.]

## Conséquences
[Au moins deux points positifs et au moins une limite assumée.
Politique de sauvegarde (RPO/RTO, règle 3-2-1) et effacement des données personnelles.]

## Réexamen
[Seuils ou évènements mesurables qui amèneraient à rouvrir la décision.]
```

## Liste de contrôle avant rendu

- Le contexte donne des ordres de grandeur accompagnés de leur calcul.
- Les critères et leurs poids sont cohérents avec le besoin, sans biaiser le résultat après coup.
- Chaque alternative écartée l'est pour une raison liée aux données ou aux contraintes du cas.
- Les conséquences assument au moins une limite ou un coût d'exploitation.
- Chaque condition de réexamen repose sur une mesure ou un évènement vérifiable.
