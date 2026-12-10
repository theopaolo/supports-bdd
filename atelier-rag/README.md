# Atelier pratique : construire un chatbot RAG de zéro

Dans cet atelier, tu construis un système RAG (*Retrieval-Augmented Generation*, génération augmentée par la recherche) en Node.js, sans dépendance externe, sur la base documentaire de La Rustine, une coopérative de réparation et de location de vélos.

Le modèle de langage ne connaît pas La Rustine. Ton programme cherche d'abord les passages utiles dans la documentation, puis les envoie au modèle avec la question. Tu écris chaque maillon de cette chaîne : calcul des embeddings, similarité cosinus, assemblage du prompt et recherche hybride (BM25 + vectoriel, fusion RRF).

```mermaid
flowchart LR
    accTitle: Architecture de l'atelier RAG La Rustine
    accDescr: Les cinq fichiers Markdown du corpus sont découpés en chunks, vectorisés via OpenRouter et enregistrés dans index.json. Lors d'une question, le programme calcule la similarité cosinus, ou la fusion RRF avec le classement BM25, puis transmet les meilleurs extraits au modèle de langage.
    corpus["corpus/*.md<br/>5 fichiers sources"] --> ingest["Palier 1<br/>src/ingest.js"]
    ingest --> idx[("data/index.json<br/>texte + métadonnées + vecteur")]
    idx --> search["Palier 2 et 4<br/>search.js / hybrid.js"]
    search --> chat["Palier 3<br/>src/chat.js"]
    chat --> llm["Modèle de langage<br/>(OpenRouter)"]
```

## Démarrer

Vérifie que tu as Node.js 18 ou plus récent :

```sh
node -v
```

Dans ce dossier `atelier-rag/` :

1. Copie `.env.example` en `.env`.
2. Colle la clé OpenRouter dans `OPENROUTER_API_KEY`.
3. Ne lance pas `npm install` : le projet n'utilise que la bibliothèque standard de Node.js (`fetch`, `node:fs`, `node:readline`).

> Ne commite pas ton fichier `.env` (il est déjà listé dans `.gitignore`).

Rendu : un fichier `observations.md` dans `atelier-rag/`. Pour chaque commande de test, note ce que tu obtiens (scores, classement, réponse du chatbot) et explique-le en une phrase. Quand l'atelier demande une prédiction, écris-la avant de lancer la commande.

## Palier 1 : découper le corpus et calculer les vecteurs (`src/ingest.js`)

Un *embedding* est une liste de nombres qu'un modèle calcule à partir d'un texte. Deux textes de sens proche donnent des listes proches, même s'ils n'ont aucun mot en commun.

Ouvre `corpus/` pour lire les cinq documents de La Rustine : horaires et tarifs, mécanique, vélos électriques et codes de panne, location et règlement, auto-réparation.

Dans `src/ingest.js`, la fonction `decouperEnChunks` est fournie : elle coupe chaque fichier sur ses titres `## ` et garde la catégorie du fichier. Complète le bloc `TODO` de `main()` : appelle `embedTexts(...)` (fourni dans `lib/openrouter.js`) pour calculer tous les vecteurs en un seul appel, puis enregistre le résultat dans `data/index.json`.

```sh
npm run ingest
```

Le script doit afficher 17 chunks. Ouvre `data/index.json` : chaque vecteur contient 1536 nombres, et chaque chunk garde son texte et ses métadonnées à côté. Le vecteur est une donnée dérivée : `npm run ingest` le recalcule à partir du texte.

## Palier 2 : recherche vectorielle par similarité cosinus (`src/search.js`)

La similarité cosinus mesure l'angle entre deux vecteurs. Elle vaut 1 quand les vecteurs pointent dans la même direction et se rapproche de 0 quand les textes n'ont rien à voir.

Complète `similariteCosinus(a, b)` et `rechercheVectorielle(question, topK, categorie)` dans `src/search.js`.

Prédiction : pour chacune des quatre questions ci-dessous, écris dans `observations.md` la section du corpus qui devrait arriver en tête. Lance ensuite les commandes :

```sh
node src/search.js "Que faire si on me pique mon vélo loué ?"
node src/search.js "Mon vélo ne s'arrête plus quand je serre la poignée"
node src/search.js "Code E-407"
node src/search.js "Quelle est la recette de la tarte aux pommes ?"
```

Points à observer :

- La question sur le vol ne contient ni "vol" ni "REG-VOL-12". Note la section qui arrive en tête et son score.
- Compare le classement de la question sur les freins à ta prédiction. Relis la section "Régler la tension d'un câble de frein" dans `corpus/02-freins-et-transmission.md` et cherche les mots qu'elle partage avec la question.
- Sur "Code E-407", note l'écart de score entre le premier et le deuxième résultat.
- Sur la tarte aux pommes, note le meilleur score. Il te servira pour le défi bonus 2.

## Palier 3 : assembler le chatbot RAG (`src/chat.js`)

Complète `construirePrompt(question, extraits)` dans `src/chat.js`. Le message `system` doit interdire d'inventer, demander de citer la source et demander de dire clairement quand la documentation ne contient pas la réponse. Lance ensuite le chatbot :

```sh
npm run chat
```

Soumets-le à ces quatre tests. Pour chacun, note si la réponse est juste, si elle cite sa source et si elle invente quelque chose :

1. Question sémantique : `Ma chaîne fait un bruit métallique horrible quand je pédale, je fais quoi ?`
2. Question chiffrée combinée : `Je suis étudiant et je veux juste venir réparer mon vélo moi-même toute l'année, ça me coûte combien et quels jours je peux passer ?`
3. Question hors corpus : `Est-ce que La Rustine répare les trottinettes électriques ?`
4. Piège d'horaire : `Je peux passer dimanche matin à 10 h pour déposer mon vélo ?`

Regarde maintenant ce que répond le modèle seul, sans la documentation. Dans `construirePrompt`, remplace temporairement ton `return` par :

```js
return [{ role: "user", content: question }];
```

Relance `npm run chat` et pose le test 3, puis `Combien coûte un pneu neuf chez La Rustine ?`. Note ce que le modèle affirme sur La Rustine (adresse, site web, prix) et vérifie dans `corpus/` si c'est vrai. Remets ensuite ton `return` d'origine.

## Palier 4 : recherche hybride avec fusion RRF (`src/hybrid.js`)

Dans `src/hybrid.js`, la fonction `recherchePleinTexte()` est fournie. Elle classe les chunks par score BM25 : un chunk gagne des points pour chaque mot de la question qu'il contient, et un mot rare dans le corpus rapporte plus qu'un mot fréquent.

Complète `fusionRRF(listePleinTexte, listeVectorielle, k, topK)`. La fusion RRF (*Reciprocal Rank Fusion*) ne regarde que le rang de chaque chunk dans chaque liste :

`score(doc) += 1 / (k + rang)`, avec `k = 60` et `rang` qui commence à 1.

Prédiction : pour chacune des trois requêtes ci-dessous, écris quel moteur trouvera la bonne section en tête, BM25 ou vectoriel. Lance ensuite les commandes :

```sh
node src/hybrid.js "Code E-407"
node src/hybrid.js "clause REG-VOL-12"
node src/hybrid.js "Mon vélo ne s'arrête plus quand je serre la poignée"
```

Points à observer :

- Sur "Code E-407", compare l'écart entre le premier et le deuxième résultat en BM25 et en vectoriel.
- Sur la question des freins, regarde si la section "Régler la tension d'un câble de frein" reste dans le top 3 hybride. Cherche quels mots de la question BM25 a trouvés dans les sections qu'il remonte.

Branche ensuite la recherche hybride dans le chatbot. Dans `src/chat.js`, ajoute l'import :

```js
import { recherchePleinTexte, fusionRRF } from "./hybrid.js";
```

Puis, dans `repondre()`, remplace la ligne `const extraits = await rechercheVectorielle(question, 4);` par :

```js
const extraits = fusionRRF(
  recherchePleinTexte(question, 10),
  await rechercheVectorielle(question, 10),
  60,
  4
);
```

Pose la question des freins au chatbot. Note si la section des freins fait partie des quatre extraits et si la réponse est juste.

## Défis bonus

1. Pré-filtrage par métadonnées : ajoute une option dans `chat.js` (par exemple `/cat electrique ta question`) qui filtre les chunks par catégorie avant la recherche vectorielle.
2. Seuil de confiance : si le meilleur score cosinus est inférieur à un seuil, réponds directement sans appeler le modèle. Choisis le seuil à partir du score de la tarte aux pommes noté au palier 2, puis vérifie qu'il ne bloque pas la question sur les trottinettes.
3. Reranker en seconde passe : récupère les 8 meilleurs candidats par la recherche hybride, puis demande au modèle, dans un court appel qui renvoie du JSON, de garder les 3 passages vraiment utiles avant de rédiger la réponse.
4. Effet du découpage : ajoute un long document de ton choix dans `corpus/`, relance `npm run ingest` et compare les réponses avec un découpage trop gros (tout le fichier en un seul chunk) et trop fin (une phrase par chunk).
