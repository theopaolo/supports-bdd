# Mini-Pinterest : architecture d'un moteur de recherche visuelle

**Question de la fiche : comment retrouver une photo par son contenu ou sa ressemblance sans aucun mot-clé saisi à la main ni modèle de langage ?**

Une galerie de plusieurs centaines de photos issues d'un téléphone porte rarement des noms explicites : `IMG_4021.jpg` ne dit rien de ce que montre l'image. Avec SQL ou un moteur plein texte classique, retrouver "une rue sous la pluie, la nuit" oblige à saisir des étiquettes à la main pour chaque fichier. Mini-Pinterest contourne cette limite en transformant chaque photo et chaque description en un tableau de 768 nombres, puis en confiant la recherche de proximité à la base vectorielle Qdrant.

## Une base vectorielle sans modèle de langage

On associe souvent les bases vectorielles aux chatbots RAG, alors que leur rôle premier reste indépendant de la génération de texte. Mini-Pinterest n'appelle aucun modèle de langage (LLM) et ne rédige aucune réponse. L'application se limite à projeter des images et des phrases dans un même espace géométrique, puis à classer les photos par proximité avec la requête.

Cette architecture repose sur une frontière nette entre la donnée source et la donnée dérivée. Les photographies originales restent de simples fichiers sur le disque, rangés dans le dossier `photos/`. Les vecteurs enregistrés dans Qdrant ne constituent qu'un index calculé à partir de ces fichiers. Si un meilleur modèle d'encodage sort demain, on peut effacer la collection Qdrant et tout recalculer depuis `photos/` sans perdre aucune image.

## Vue d'ensemble des quatre composants

Mini-Pinterest assemble quatre briques aux rôles séparés. Le système de fichiers conserve les photos originales et un cache de vignettes. Un modèle d'intelligence artificielle local, *SigLIP 2*, convertit les images et les textes en vecteurs sur la machine, sans clé d'API ni envoi sur Internet. La base vectorielle **Qdrant**, exécutée dans un conteneur Docker, stocke ces vecteurs avec leurs métadonnées et répond aux requêtes de proximité. Enfin, un serveur Node.js écrit sans framework relie le navigateur, le modèle local et Qdrant.

```mermaid
flowchart LR
    accTitle: Flux d'indexation et de recherche dans Mini-Pinterest
    accDescr: À l'indexation, index-photos.ts lit les fichiers de photos/, génère les vignettes WebP avec thumbs.ts, calcule les vecteurs de 768 dimensions avec SigLIP 2 dans embed.ts puis les enregistre dans Qdrant. À la requête, server.ts reçoit les demandes de la galerie web, encode éventuellement le texte ou une image externe avec embed.ts, interroge Qdrant avec un filtre d'album optionnel et renvoie les 24 photos les plus proches.

    subgraph Ingestion ["Indexation par lot (npm run index)"]
        disk["Dossier photos/<br/>(données sources)"] --> idx["src/index-photos.ts"]
        idx --> sharp["src/thumbs.ts<br/>vignette WebP et couleur"]
        idx --> emb1["src/embed.ts<br/>SigLIP 2 vision"]
        emb1 -->|"vecteur 768 dim et payload"| qdrant[("Qdrant (Docker :6333)<br/>collection photos et HNSW")]
    end

    subgraph Requete ["Recherche en direct (npm run dev)"]
        ui["Galerie web<br/>localhost:3009"] --> srv["src/server.ts<br/>API HTTP et statiques"]
        srv -->|"texte ou image externe"| emb2["src/embed.ts<br/>SigLIP 2 texte ou vision"]
        emb2 -->|"vecteur requête"| qdrant
        srv -->|"ID existant ou filtre album"| qdrant
        qdrant -->|"top 24 et scores cosinus"| srv
        srv --> ui
    end
```

Le premier flux prépare la base une fois au départ grâce à `npm run index`. Le second flux reste actif pendant l'utilisation avec `npm run dev` : le serveur distribue l'interface HTML, CSS et JavaScript située dans `public/` et expose des routes JSON sous `/api/`.

## L'encodeur multimodal local (`src/embed.ts`)

Le module `src/embed.ts` charge en mémoire le modèle *SigLIP 2* (`onnx-community/siglip2-base-patch16-224-ONNX`) à l'aide de la bibliothèque `@huggingface/transformers`. Un modèle *multimodal* traite plusieurs formats de données, ici le texte et l'image, et les projette dans un espace vectoriel partagé. SigLIP 2 regroupe deux réseaux entraînés conjointement : un encodeur de texte (`SiglipTextModel`) et un encodeur d'image (`SiglipVisionModel`). Comme les deux réseaux produisent chacun un vecteur de **768 flottants** alignés sur les mêmes axes, une photo de plage au crépuscule et la phrase "coucher de soleil sur la mer" obtiennent des coordonnées très voisines, même en français.

Trois réglages de `src/embed.ts` évitent des ralentissements ou des biais silencieux. D'abord, les deux modèles sont chargés avec l'option `dtype: "q8"`, une *quantification* sur 8 bits qui réduit chaque poids d'un facteur quatre en mémoire par rapport aux flottants 32 bits classiques, ce qui accélère fortement le calcul sur processeur sans perte visible sur le classement. Ensuite, `embedText()` passe systématiquement la requête en minuscules et la limite à 64 *tokens* (environ 45 mots), car SigLIP 2 a été entraîné sur du texte en minuscules. Enfin, `toVector()` appelle `.normalize()` afin que chaque vecteur sorte avec une longueur égale à 1. Sur des vecteurs normalisés, le calcul de la similarité cosinus se ramène à un simple produit scalaire, plus rapide à évaluer.

Charger deux réseaux de neurones depuis le disque prend plusieurs secondes. Pour éviter que la première requête ne bloque l'utilisateur, `src/server.ts` appelle `loadModels()` dès le démarrage et conserve la promesse en mémoire dans une variable unique. Les requêtes suivantes réutilisent directement les modèles déjà chargés.

## Le stockage vectoriel et le filtrage dans Qdrant (`src/qdrant.ts`)

Qdrant tourne dans Docker à partir de `docker-compose.yml` et écoute sur le port `6333`, qui sert à la fois l'API HTTP et le tableau de bord web (`/dashboard`). Un volume Docker nommé `qdrant_storage` persiste les données sur le disque afin qu'elles survivent au redémarrage du conteneur.

Dans Qdrant, chaque enregistrement s'appelle un *point* et vit dans une *collection*, nommée `photos`. Un point associe un identifiant numérique unique (`id`), un tableau de 768 nombres (`vector`) comparé selon la distance `Cosine`, et un objet JSON de métadonnées appelé *payload*. Le payload stocke les informations utiles à l'affichage et au filtrage sans jamais dupliquer le fichier binaire de l'image :

```json
{
  "filename": "photo-01.jpg",
  "relPath": "nature/photo-01.jpg",
  "album": "nature",
  "sizeKb": 412,
  "width": 1600,
  "height": 1200,
  "color": "#4f6d4a"
}
```

Lors de la création de la collection, `ensureCollection()` ajoute immédiatement un index secondaire de type `keyword` sur le champ `album` avec `createPayloadIndex()`. Ce détail change la manière dont Qdrant exécute une recherche filtrée. Sans index de métadonnée, un moteur peut être tenté d'appliquer un *post-filtrage* : il récupère les 24 voisins les plus proches dans toute la collection, puis élimine ceux qui n'appartiennent pas à l'album demandé, au risque de renvoyer une page presque vide sur un petit dossier. Avec l'index `keyword`, Qdrant filtre les points **pendant** la traversée de son graphe HNSW et renvoie un classement complet à l'intérieur de l'album choisi.

## L'indexation par lot et la fabrication des vignettes (`src/index-photos.ts` et `src/thumbs.ts`)

Le script `src/index-photos.ts` synchronise Qdrant avec le dossier `photos/`. Il supprime puis recrée la collection `photos` avant de parcourir récursivement tous les sous-dossiers, en ignorant les fichiers cachés. Le nom du premier sous-dossier devient automatiquement la valeur du champ `album` dans le payload, de sorte que `photos/nature/lac.jpg` est rattachée à l'album `"nature"`.

Pour chaque image trouvée, le script enchaîne trois étapes : il calcule le vecteur de 768 nombres et lit les dimensions réelles avec `embedImage()`, extrait la couleur dominante et prépare une vignette légère avec `src/thumbs.ts`, puis insère ou met à jour le point dans Qdrant par un appel `qdrant.upsert()` (*update or insert*).

Afficher 500 photographies originales de plusieurs mégaoctets dans une même page web saturerait la mémoire du navigateur. Le module `src/thumbs.ts` règle ce problème avec la bibliothèque `sharp` : chaque image est orientée selon ses métadonnées EXIF, redimensionnée à 480 pixels de hauteur (de quoi alimenter proprement une rangée de 224 pixels sur un écran haute densité) et enregistrée en WebP dans `.cache/thumbs/`. La couleur dominante stockée dans le payload peint la case de la galerie pendant que la vignette se charge. Pour éviter qu'un second appel parallèle ne lise un fichier en cours d'écriture, `ensureThumb()` regroupe les générations actives dans une `Map` (`inFlight`), écrit dans un fichier temporaire `.tmp`, puis renomme le fichier d'un seul coup avec `rename()`.

## Le serveur HTTP et les parcours de requête (`src/server.ts`)

Le serveur `src/server.ts` s'appuie uniquement sur le module standard `node:http` de Node.js. Il écoute sur `127.0.0.1:3009`, distribue les fichiers statiques (`public/`, `photos/` et `.cache/thumbs/`) et expose une API JSON qui recouvre quatre familles d'opérations.

La recherche depuis une entrée externe traite aussi bien une phrase saisie dans la barre (`GET /api/search?q=...`) qu'une image glissée depuis le bureau (`POST /api/search-image`). Dans les deux cas, le serveur passe l'entrée dans `src/embed.ts` pour obtenir un vecteur de 768 nombres, transmet ce vecteur à `qdrant.query()` avec un éventuel filtre d'album (`filter.must`), puis renvoie les 24 meilleurs résultats accompagnés de deux mesures distinctes : le temps d'encodage SigLIP 2 (`embedMs`) et le temps de recherche Qdrant (`searchMs`). Séparer ces deux durées montre concrètement où passe le temps : l'encodage sur processeur prend quelques dizaines de millisecondes, alors que la recherche dans Qdrant se mesure souvent en une ou deux millisecondes.

La recherche à partir d'une photo déjà présente dans la galerie (`GET /api/similar/:id`) suit un chemin plus court. Comme le vecteur de la photo existe déjà en base, le serveur passe directement son identifiant numérique à `qdrant.query()` (`query: pointId`) sans appeler `embedImage()`. Qdrant lit le vecteur interne du point, trouve les voisins les plus proches, et le serveur retire simplement la photo d'origine des résultats.

Les routes d'inspection et de cycle de vie permettent enfin d'observer et de modifier la collection en direct. `GET /api/vector/:id` interroge `qdrant.retrieve()` avec `with_vector: true` pour afficher les 768 nombres bruts et le payload JSON. `POST /api/upload` encode d'abord l'image reçue avant d'écrire le fichier dans `photos/` puis d'appeler `qdrant.upsert()`, ce qui empêche un fichier corrompu de laisser une trace sur le disque. `DELETE /api/photo/:id` retire le point de Qdrant, supprime la vignette et déplace le fichier original dans `.corbeille/` afin qu'une suppression accidentelle reste réversible. Enfin, `GET /api/status` combine `qdrant.count()` et `qdrant.facet()` sur l'index `album` pour compter les photos par dossier sans jamais rapatrier tous les points en mémoire.

Comparer les routes principales d'un coup d'œil :

| Route | Appel à SigLIP 2 | Opération Qdrant | Rôle dans l'application |
| --- | --- | --- | --- |
| `GET /api/search?q=...` | `embedText()` | `query()` avec vecteur et filtre | Recherche texte vers image |
| `GET /api/similar/:id` | Aucun | `query()` avec `pointId` | Recherche image vers image sans réencodage |
| `POST /api/search-image` | `embedImage()` | `query()` avec vecteur temporaire | Recherche depuis une image externe non enregistrée |
| `POST /api/upload` | `embedImage()` | `upsert()` | Ajout sur disque et indexation immédiate |
| `GET /api/vector/:id` | Aucun | `retrieve()` avec `with_vector` | Inspection des 768 dimensions et du payload |
| `DELETE /api/photo/:id` | Aucun | `delete()` | Retrait de l'index et déplacement dans `.corbeille/` |
| `GET /api/status` | Aucun | `count()` et `facet()` | Nombre total de points et compteurs par album |

## Limites assumées et compromis techniques

Mini-Pinterest reste volontairement compact afin qu'un développeur puisse lire l'ensemble de son code source en moins d'une demi-heure. Cette simplicité entraîne quatre compromis connus qu'il faut garder à l'esprit si l'on transpose cette architecture vers un produit en production.

Sur une bibliothèque de quelques centaines de photos, un balayage exact (*k-NN*, qui compare la requête à chaque vecteur un par un en mémoire) répondrait déjà en moins d'une milliseconde. Déployer Qdrant dans Docker sur un petit volume ne se justifie donc pas par la performance brute : le moteur sert ici à manipuler un vrai index HNSW, des facettes sur métadonnées et la projection 2D *Visualize* du tableau de bord, c'est-à-dire les mécanismes qui deviennent indispensables quand la collection passe à plusieurs centaines de milliers d'images.

Deux raccourcis techniques limiteraient la montée en charge. La route `GET /api/photos` récupère une seule page de 1 000 points avec `qdrant.scroll()` : au-delà de 1 000 images, il faudrait paginer avec le curseur `next_page_offset`. Du côté des vignettes, `ensureThumb()` vérifie seulement la présence du fichier `.webp` dans `.cache/thumbs/` : si une image est remplacée sur le disque sous exactement le même nom, son ancienne vignette reste servie tant que le cache n'est pas vidé.

Enfin, Mini-Pinterest s'appuie uniquement sur la recherche vectorielle et n'implémente aucune recherche hybride par mots-clés (BM25). Ce choix tient à la nature des données : des photographies brutes sans légendes ni codes texte ne contiennent aucun lexique à indexer. Dès qu'une galerie ajoute des titres, des numéros de commande ou des références produit saisis par des humains, combiner recherche lexicale et vecteurs redevient pertinent.

## À retenir

1. Une base vectorielle sert à mesurer la proximité entre des contenus non structurés (comme des images et des descriptions) et fonctionne très bien sans modèle de langage ni pipeline RAG.
2. Les vecteurs stockés dans Qdrant sont des données dérivées attachées à un modèle précis (ici SigLIP 2 en 768 dimensions) : les fichiers originaux doivent toujours rester conservés à part pour pouvoir réindexer.
3. Indexer les métadonnées (`album` en type `keyword`) permet à Qdrant de filtrer pendant la traversée du graphe HNSW, ce qui évite les résultats incomplets du post-filtrage et autorise le comptage par facettes.
