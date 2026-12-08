# Choix de la famille, emplacement et cohérence

Cette fiche prolonge ton résumé de besoin pour comparer les modèles de données, puis préciser où vit la base et quel niveau de cohérence chaque donnée exige. Tu peux remplir les tableaux ou reprendre les mêmes points en Markdown libre.

**Cas :**

**Nom :**

## 1. Comparer les familles de bases

Appuie-toi sur le chapitre [Les familles de bases](https://carnet.ludique.dev/bdd/04-familles-de-bases/) et reprends les requêtes principales de ton besoin.

| Requête principale | Famille où c'est naturel, et pourquoi | Famille où c'est complexe, et pourquoi |
| --- | --- | --- |
| | | |
| | | |
| | | |

- **Base principale envisagée** (et justification en une ou deux phrases) :
- **Deuxième base éventuelle** (uniquement si une requête précise met la base principale en difficulté) :

## 2. Où vit la base

À compléter avec le chapitre [Où vit la base](https://carnet.ludique.dev/bdd/05-ou-vit-la-base/).

| Question | Ta réponse |
| --- | --- |
| Où tourne l'application ? | |
| Emplacement de la base principale (embarquée, serveur, gérée…) et pourquoi | |
| Copie locale dans le navigateur ou sur l'appareil (oui/non, pour quelles données) | |
| Latence estimée d'une page type (calcul à l'appui) | |

## 3. Cohérence donnée par donnée

À compléter avec le chapitre [Plusieurs copies des mêmes données](https://carnet.ludique.dev/bdd/06-plusieurs-copies/).

| Donnée | Cohérence forte ou faible (retard acceptable) | Où la lire (base principale, réplique, cache) |
| --- | --- | --- |
| | | |
| | | |
| | | |
