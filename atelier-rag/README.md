# Atelier pratique : construire un chatbot RAG de zéro

Dans cet atelier, vous construisez un véritable système **RAG** (*Retrieval-Augmented Generation*) en Node.js, **sans aucune dépendance externe**, sur la base documentaire de **La Rustine** (une coopérative de réparation et de location de vélos).

L'objectif n'est pas de brancher une boîte noire, mais de voir et d'écrire chaque maillon de la chaîne : découpage en chunks, calcul d'embeddings, similarité cosinus, assemblage du prompt, recherche hybride (RRF) et garde-fous contre les hallucinations.

```mermaid
flowchart LR
    accTitle: Architecture de l'atelier RAG La Rustine
    accDescr: Les cinq fichiers Markdown du corpus sont découpés en chunks, vectorisés via OpenRouter et enregistrés dans index.json. Lors d'une question, le programme calcule la similarité cosinus ou la fusion RRF puis transmet les meilleurs extraits au modèle de langage.
    corpus["corpus/*.md<br/>5 fichiers sources"] --> ingest["Palier 1<br/>src/ingest.js"]
    ingest --> idx[("data/index.json<br/>texte + métadonnées + vecteur")]
    idx --> search["Palier 2 et 4<br/>search.js / hybrid.js"]
    search --> chat["Palier 3<br/>src/chat.js"]
    chat --> llm["Modèle de langage<br/>(OpenRouter)"]
```

## Prérequis et démarrage (2 minutes)

Vérifiez que vous avez **Node.js 18 ou plus récent** :

```sh
node -v
```

Dans ce dossier `atelier-rag/` :

1. Copiez `.env.example` en `.env`.
2. Collez la clé OpenRouter fournie pendant la séance dans `OPENROUTER_API_KEY`.
3. Ne lancez pas `npm install` : le projet n'utilise que la bibliothèque standard de Node.js (`fetch`, `node:fs`, `node:readline`).

> Ne commitez jamais votre fichier `.env` (il est déjà listé dans `.gitignore`).

## Palier 1 : découper le corpus et calculer les vecteurs (`src/ingest.js`)

Ouvrez `corpus/` pour observer les cinq documents Markdown de La Rustine (horaires et tarifs, mécanique, vélos électriques et codes de panne, location et règlement, auto-réparation).

Complétez les deux blocs `TODO` dans `src/ingest.js` :

1. `decouperEnChunks(nomFichier, contenu)` : découpez chaque fichier sur ses titres `## `, extrayez la `categorie`, gardez le titre dans le texte du chunk et renvoyez un tableau d'objets `{ id, source, categorie, titre, texte }`.
2. `main()` : appelez `embedTexts(...)` (fourni dans `lib/openrouter.js`) pour calculer tous les vecteurs d'un seul coup, puis enregistrez le résultat dans `data/index.json`.

Testez :

```sh
npm run ingest
```

**Vérification :** ouvrez `data/index.json`. Combien de chunks obtenez-vous ? Quelle est la longueur d'un vecteur ? Observez que le texte source et les métadonnées sont stockés à côté du vecteur (qui reste une donnée dérivée).

## Palier 2 : recherche vectorielle par similarité cosinus (`src/search.js`)

Complétez `similariteCosinus(a, b)` et `rechercheVectorielle(question, topK, categorie)` dans `src/search.js`.

Testez ensuite ces trois requêtes dans le terminal et observez les scores :

```sh
node src/search.js "Mon vélo ne s'arrête plus quand je serre la poignée"
node src/search.js "Que faire si on me pique mon vélo loué ?"
node src/search.js "Code E-407"
```

**Points à observer :**

- Sur les deux premières questions, presque aucun mot-clé exact n'apparaît dans les fiches, pourtant la recherche vectorielle remonte immédiatement la bonne section.
- Que se passe-t-il sur `"Code E-407"` ou `"FORFAIT-COMMUTE-30"` ? Comparez les écarts de scores entre le premier et le deuxième résultat.

## Palier 3 : assembler le chatbot RAG (`src/chat.js`)

Complétez `construirePrompt(question, extraits)` dans `src/chat.js`, puis lancez votre chatbot :

```sh
npm run chat
```

Soumettez votre chatbot à ces **quatre crash tests** :

1. **Question sémantique :** `"Ma chaîne fait un bruit métallique horrible quand je pédale, je fais quoi ?"`
2. **Question chiffrée combinée :** `"Je suis étudiant et je veux juste venir réparer mon vélo moi-même toute l'année, ça me coûte combien et quels jours je peux passer ?"`
3. **Question hors corpus (anti-hallucination) :** `"Est-ce que La Rustine répare les trottinettes électriques ?"`
4. **Piège d'horaire :** `"Je peux passer dimanche matin à 10 h pour déposer mon vélo ?"`

Si le chatbot invente une réponse sur les trottinettes ou oublie de citer la source, durcissez votre consigne `system` dans `construirePrompt()` jusqu'à ce qu'il refuse proprement d'inventer.

## Palier 4 : recherche hybride avec fusion RRF (`src/hybrid.js`)

Dans `src/hybrid.js`, la fonction `recherchePleinTexte()` est déjà fournie. Complétez `fusionRRF(listePleinTexte, listeVectorielle, k, topK)` en appliquant :

`score(doc) += 1 / (k + rang)` (avec `k = 60` et `rang` commençant à `1`).

Comparez ensuite les trois moteurs (plein texte seul, vectoriel seul, hybride RRF) sur des requêtes variées :

```sh
node src/hybrid.js "Code E-407"
node src/hybrid.js "clause REG-VOL-12"
node src/hybrid.js "Mon vélo ne s'arrête plus quand j'appuie sur la poignée"
```

Branchez ensuite `fusionRRF` dans `src/chat.js` à la place de la recherche vectorielle seule.

## Défis bonus (pour ceux qui finissent en avance)

1. **Pré-filtrage par métadonnées** : ajoutez une option dans `chat.js` (ex. `/cat electrique`) pour filtrer les chunks par catégorie *avant* de lancer la recherche vectorielle.
2. **Seuil de confiance** : si le meilleur score cosinus descend sous un seuil (par exemple `0,30`), répondez directement sans même appeler le LLM pour économiser des crédits et éviter les hallucinations.
3. **Reranker en seconde passe** : récupérez les 8 meilleurs candidats via la recherche hybride, puis demandez au LLM en un court appel JSON de ne sélectionner que les 3 passages vraiment utiles avant de rédiger la réponse finale.
4. **Tester l'effet du chunking** : ajoutez un long document de votre choix dans `corpus/`, relancez `npm run ingest` et comparez les réponses si vous découpez trop gros (tout le fichier en un seul chunk) ou trop petit (une seule phrase par chunk).
