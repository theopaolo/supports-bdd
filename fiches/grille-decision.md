# Grille de décision

Appuie-toi sur le chapitre [Choisir et justifier](https://carnet.ludique.dev/bdd/09-choisir-et-justifier/). Suis les étapes dans l'ordre : les contraintes, les critères et leurs poids se fixent **avant** de noter les options, pour éviter d'ajuster la grille au choix que tu préfères déjà.

**Cas :**

**Nom :**

## 1. Contraintes non négociables

Une contrainte élimine d'emblée toute option qui ne la respecte pas, quelles que soient ses autres qualités.

1.
2.

## 2. Critères et poids

Retiens quatre à six critères pertinents pour ton cas, avec un poids de 1 (secondaire) à 3 (décisif).

| Critère | Poids | Pourquoi ce poids |
| --- | --- | --- |
| | | |
| | | |
| | | |
| | | |

## 3. Options éliminées

| Option écartée | Contrainte non respectée |
| --- | --- |
| | |

## 4. Notation des options restantes

Note chaque option de 1 (défavorable) à 5 (favorable). Ajoute à côté de chaque note son niveau de preuve : mesure réelle (**M**), documentation (**D**) ou simple hypothèse (**H**).

| Critère | Poids | Option A : | Option B : | Option C : |
| --- | --- | --- | --- | --- |
| | | | | |
| | | | | |
| | | | | |
| | | | | |

## 5. Totaux pondérés

Calcule le score de chaque option (somme des `note × poids`) en gardant le détail du calcul visible :

- **Option A** :
- **Option B** :
- **Option C** :

## 6. Test de solidité

1. Modifie un seul poids et refais le calcul : l'ordre des options bascule-t-il ?
2. Ajoute une contrainte plausible pour l'évolution de ton cas (par exemple plusieurs serveurs ou un volume multiplié par dix) : quelle option serait alors écartée ?
