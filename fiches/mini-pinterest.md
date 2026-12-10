# Mini-Pinterest : architecture d'un moteur de recherche visuelle

**Question de la fiche : comment retrouver une photo par son contenu ou sa ressemblance sans mot-clé saisi à la main ni modèle de langage ?**

Les photos transférées depuis un téléphone portent rarement des noms explicites : `IMG_4021.jpg` ne dit rien de ce que montre l'image. Avec SQL ou un moteur plein texte classique, retrouver "une rue sous la pluie, la nuit" oblige à saisir des étiquettes à la main pour chaque fichier. Mini-Pinterest contourne cette limite en transformant chaque photo et chaque description en un tableau de 768 nombres, puis en confiant la recherche de proximité à la base vectorielle Qdrant.

## Une base vectorielle sans modèle de langage

On associe souvent les bases vectorielles aux chatbots *RAG* (où la base fournit des extraits de texte à un modèle génératif), alors que leur rôle premier reste indépendant de la génération de texte. Mini-Pinterest n'appelle aucun modèle de langage (LLM) et ne génère aucune réponse textuelle. L'application projette des images et des phrases dans un même espace géométrique, puis classe les photos selon leur proximité avec la requête.

Dans cette architecture, la donnée source reste séparée de la donnée dérivée. Les photographies originales demeurent de simples fichiers sur le disque, rangés dans le dossier `photos/`, tandis que les vecteurs enregistrés dans Qdrant et les vignettes du dossier `.cache/thumbs/` forment des données calculées à partir de ces fichiers. Si un meilleur modèle d'encodage sort demain, on peut effacer la collection Qdrant et le cache puis tout recalculer depuis `photos/` sans toucher aux originaux.

![Frontière entre données sources durables sur disque et données dérivées reconstructibles dans Qdrant et le cache de vignettes](assets/mini-pinterest-source-derivee.svg)

*Les photos originales restent la source de vérité dans `photos/`. Les vecteurs stockés dans Qdrant et les vignettes WebP restent jetables et reconstructibles à tout moment par `npm run index`.*

## Quatre composants et deux flux

Mini-Pinterest assemble quatre briques aux rôles séparés. Le système de fichiers conserve les photos originales et un cache de vignettes. Un modèle d'intelligence artificielle local, SigLIP 2, convertit les images et les textes en vecteurs sur la machine, sans clé d'API ni envoi sur Internet. La base vectorielle Qdrant, exécutée dans un conteneur Docker, stocke ces vecteurs avec leurs métadonnées et répond aux requêtes de proximité. Enfin, un serveur Node.js écrit sans framework relie le navigateur, le modèle local et Qdrant.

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

L'indexation par lot (`npm run index`) prépare la base une fois au départ. En utilisation courante, le serveur lancé par `npm run dev` reste actif : il distribue l'interface HTML, CSS et JavaScript placée dans `public/` et expose des routes JSON sous `/api/`.

## L'encodeur multimodal local (`src/embed.ts`)

Le module `src/embed.ts` charge en mémoire le modèle SigLIP 2 (`onnx-community/siglip2-base-patch16-224-ONNX`) à l'aide de la bibliothèque `@huggingface/transformers`. Un modèle *multimodal* traite plusieurs formats de données, ici le texte et l'image, et les projette dans un espace vectoriel partagé. SigLIP 2 regroupe deux réseaux entraînés conjointement : un encodeur de texte (`SiglipTextModel`) et un encodeur d'image (`SiglipVisionModel`). Comme les deux réseaux produisent chacun un vecteur de 768 flottants alignés sur les mêmes axes, une photo de plage au crépuscule et la phrase "coucher de soleil sur la mer" obtiennent des coordonnées proches, même en français.

![Espace multimodal partagé de SigLIP 2 : encodeur image et encodeur texte projetés sur la sphère unité](assets/mini-pinterest-siglip-espace.svg)

*Les deux encodeurs de SigLIP 2 sortent chacun un vecteur de 768 flottants ramené à une longueur de 1. Sur cette sphère unité, la proximité entre une photo et sa description se mesure directement par l'angle entre leurs vecteurs.*

Dans `src/embed.ts`, le chargement des deux modèles utilise l'option `dtype: "q8"`. Cette *quantification* stocke chaque poids sur 8 bits au lieu des 32 bits habituels, ce qui divise par quatre l'empreinte mémoire et accélère le calcul sur processeur sans dégrader visiblement le classement. Du côté des requêtes texte, `embedText()` convertit chaque phrase en minuscules et la limite à 64 *tokens* (environ 45 mots), car SigLIP 2 a été entraîné sur du texte en minuscules et perdrait en qualité sur des majuscules sans lever d'erreur. Pour la comparaison, `toVector()` appelle `.normalize()` afin de ramener la longueur de chaque vecteur à 1 : la *similarité cosinus*, qui mesure l'angle entre deux vecteurs plutôt que leur taille, se réduit alors à un produit scalaire, plus rapide à évaluer.

Charger deux réseaux de neurones depuis le disque prend plusieurs secondes. Pour éviter que la première recherche ne fasse attendre l'utilisateur, `src/server.ts` appelle `loadModels()` dès le démarrage et conserve la promesse de chargement dans une variable unique. Les requêtes suivantes réutilisent directement les modèles déjà chargés.

<details>
<summary>Aller plus loin : ordres de grandeur mémoire pour SigLIP 2 et les vecteurs</summary>

La quantification `q8` s'applique ici aux poids du modèle d'encodage chargé en RAM par Node.js, pas aux vecteurs envoyés dans Qdrant. Chaque poids passe de 4 octets (`float32`) à 1 octet (`int8`), ce qui allège la mémoire vive et réduit les transferts entre RAM et processeur pendant l'inférence locale.

Côté base vectorielle, chaque photo indexée dans Qdrant produit un vecteur de 768 flottants 32 bits (`768 × 4 octets = 3 072 octets`, soit 3 ko par image). Sur 1 000 photos, l'ensemble des vecteurs pèse environ 3 Mo en mémoire vive, un volume négligeable sur un ordinateur portable. À 1 million de photos, les vecteurs seuls atteignent déjà 3 Go bruts, puis 4 à 5 Go une fois les arêtes du graphe HNSW ajoutées : c'est à cette échelle que la quantification des vecteurs côté Qdrant devient utile.

</details>

## Le stockage vectoriel et le filtrage intégré dans Qdrant (`src/qdrant.ts`)

Qdrant tourne dans Docker à partir de `docker-compose.yml` et écoute sur le port `6333`, qui expose à la fois l'API HTTP et le tableau de bord web (`/dashboard`). Un volume Docker nommé `qdrant_storage` conserve les données sur le disque pour qu'elles survivent au redémarrage du conteneur.

Dans Qdrant, chaque enregistrement s'appelle un *point* et appartient à une *collection*, nommée `photos`. Un point associe un identifiant numérique unique (`id`), un tableau de 768 nombres (`vector`) comparé selon la distance `Cosine`, et un objet JSON de métadonnées appelé *payload*. Le payload stocke les informations utiles à l'affichage et au filtrage sans dupliquer le fichier binaire de l'image :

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

Lors de la création de la collection, `ensureCollection()` ajoute un index secondaire de type `keyword` sur le champ `album` avec `createPayloadIndex()`. Ce choix change la manière dont Qdrant exécute une recherche filtrée. Sans index de métadonnée, un moteur procède par *post-filtrage* : il récupère les 24 voisins les plus proches dans toute la collection, puis élimine ceux qui n'appartiennent pas à l'album demandé, au risque de renvoyer une page presque vide sur un petit dossier. Avec l'index `keyword`, Qdrant écarte les points hors album pendant la traversée de son graphe *HNSW* (un index en graphe qui navigue de voisin en voisin pour éviter de parcourir tous les vecteurs), et non après coup, ce qui renvoie un classement complet à l'intérieur du dossier choisi.

![Comparaison entre post-filtrage sans index et filtrage intégré avec index keyword sur album dans Qdrant](assets/mini-pinterest-filtrage-hnsw.svg)

*Sans index de payload, un filtre appliqué après la recherche tronque un petit album à quelques images. Avec un index `keyword` sur `album`, Qdrant vérifie le filtre pendant le parcours HNSW et rassemble 24 résultats complets.*

<details>
<summary>Aller plus loin : structure d'une recherche filtrée dans Qdrant</summary>

Une fois la collection `photos` et son index `keyword` créés au démarrage, une recherche filtrée sur l'album `"nature"` passe un bloc `filter.must` à `qdrant.query()` :

```ts
const resultat = await qdrant.query("photos", {
  query: vecteurRequete,
  limit: 24,
  with_payload: true,
  filter: {
    must: [{ key: "album", match: { value: "nature" } }],
  },
});
```

Qdrant combine alors deux structures internes dans la même requête : l'index inversé `keyword` sur `album` lui indique instantanément quels identifiants appartiennent au dossier demandé, tandis que le graphe HNSW classe uniquement ces candidats par proximité cosinus.

</details>

## L'indexation par lot et le cache de vignettes (`src/index-photos.ts` et `src/thumbs.ts`)

Le script `src/index-photos.ts` synchronise Qdrant avec le dossier `photos/`. Il supprime puis recrée la collection `photos` avant de parcourir récursivement tous les sous-dossiers, en ignorant les fichiers cachés. Le nom du premier sous-dossier devient la valeur du champ `album` dans le payload, de sorte que `photos/nature/lac.jpg` est rattachée à l'album `"nature"`.

Pour chaque image trouvée, le script enchaîne trois étapes : il calcule le vecteur de 768 nombres et lit les dimensions réelles avec `embedImage()`, extrait la couleur dominante et prépare une vignette avec `src/thumbs.ts`, puis insère ou met à jour le point dans Qdrant par un appel `qdrant.upsert()` (*update or insert*).

Afficher 500 photographies originales de 4 Mo dans une même page web représenterait environ 2 Go à transférer et décoder, de quoi saturer la mémoire du navigateur. Le module `src/thumbs.ts` règle ce problème avec la bibliothèque `sharp`. Il réoriente chaque image selon ses métadonnées EXIF (l'orientation enregistrée par l'appareil), la redimensionne à 480 pixels de hauteur (de quoi afficher nettement une rangée de 224 pixels sur un écran haute densité) et l'enregistre au format WebP dans `.cache/thumbs/`. Chaque vignette pèse alors autour de 20 à 40 ko (environ 15 Mo pour 500 photos), et la couleur dominante stockée dans le payload sert de fond coloré à la case de la galerie pendant que l'image se charge.

Pour éviter qu'un second appel parallèle ne lise un fichier en cours d'écriture, `ensureThumb()` protège la génération à deux niveaux : elle regroupe les générations actives dans une `Map` (`inFlight`), écrit dans un fichier temporaire `.tmp`, puis renomme le fichier en une seule opération avec `rename()`.

<details>
<summary>Aller plus loin : éviter les vignettes tronquées avec inFlight et rename()</summary>

Si deux onglets demandent au même instant une vignette absente du cache, deux défauts classiques peuvent survenir : lancer deux compressions `sharp` identiques en parallèle, ou renvoyer au second client un fichier `.webp` à moitié écrit sur le disque.

Mini-Pinterest neutralise les deux cas :

1. **Déduplication en mémoire (`inFlight`)** : la première requête enregistre sa promesse dans une `Map` indexée par le chemin du fichier. Toute requête concurrente qui arrive avant la fin attend la même promesse au lieu de relancer `sharp`.
2. **Remplacement atomique (`.tmp` puis `rename()`)** : `sharp` écrit d'abord dans `<nom>.webp.tmp`. Tant que l'écriture n'est pas terminée, le chemin final `.webp` n'existe pas. L'appel système `rename()` bascule ensuite l'entrée de répertoire en une seule opération, ce qui empêche tout lecteur d'observer un fichier incomplet.

</details>

## Le serveur HTTP et les parcours de requête (`src/server.ts`)

Le serveur `src/server.ts` s'appuie uniquement sur le module standard `node:http` de Node.js. Il écoute sur `127.0.0.1:3009`, distribue les fichiers statiques (`public/`, `photos/` et `.cache/thumbs/`) et expose une API JSON dédiée à la recherche, à la gestion des photos et à l'inspection de la base.

```mermaid
sequenceDiagram
    accTitle: Comparaison des temps et des étapes entre recherche texte et recherche par photo similaire
    accDescr: Pour GET /api/search, server.ts appelle d'abord embed.ts pour encoder la phrase en vecteur pendant quelques dizaines de millisecondes, puis interroge Qdrant pendant une à deux millisecondes. Pour GET /api/similar/:id, server.ts envoie directement pointId à Qdrant sans passer par embed.ts.

    participant UI as Galerie web
    participant SRV as src/server.ts
    participant EMB as src/embed.ts (SigLIP 2)
    participant QD as Qdrant (:6333)

    Note over UI,QD: Parcours 1 : recherche texte ou image externe
    UI->>SRV: GET /api/search?q=pluie&album=ville
    SRV->>EMB: embedText("pluie")
    EMB-->>SRV: vecteur[768] (embedMs : ~30 à 80 ms)
    SRV->>QD: query(vecteur, filter album="ville", limit 24)
    QD-->>SRV: top 24 + scores (searchMs : ~1 à 2 ms)
    SRV-->>UI: JSON (résultats, embedMs, searchMs)

    Note over UI,QD: Parcours 2 : photos similaires à une photo déjà indexée
    UI->>SRV: GET /api/similar/42
    SRV->>QD: query(pointId = 42, limit 25)
    QD-->>SRV: voisins proches (sans appel SigLIP 2)
    SRV-->>UI: JSON (top 24, photo 42 retirée)
```

La recherche depuis une entrée externe traite aussi bien une phrase saisie dans la barre (`GET /api/search?q=...`) qu'une image glissée depuis le bureau (`POST /api/search-image`). Dans les deux cas, le serveur passe l'entrée dans `src/embed.ts` pour obtenir un vecteur de 768 nombres, puis transmet ce vecteur à `qdrant.query()` avec un éventuel filtre d'album (`filter.must`). La réponse renvoie les 24 meilleurs résultats accompagnés de deux durées : le temps d'encodage SigLIP 2 (`embedMs`) et le temps de recherche Qdrant (`searchMs`). Séparer ces deux mesures montre où passe le temps : l'encodage sur processeur prend quelques dizaines de millisecondes, alors que la recherche dans Qdrant se mesure souvent en une ou deux millisecondes.

```json
{
  "embedMs": 48,
  "searchMs": 2,
  "results": [
    {
      "id": 17,
      "score": 0.241,
      "payload": {
        "filename": "pluie.jpg",
        "relPath": "ville/pluie.jpg",
        "album": "ville",
        "color": "#2f3b4c"
      }
    }
  ]
}
```

La recherche à partir d'une photo déjà présente dans la galerie (`GET /api/similar/:id`) suit un chemin plus court. Comme le vecteur de la photo existe déjà en base, le serveur passe directement son identifiant numérique à `qdrant.query()` (`query: pointId`) sans appeler `embedImage()`. Qdrant lit le vecteur interne du point, trouve les voisins les plus proches, et le serveur retire la photo d'origine des résultats.

Deux routes modifient la collection en direct. `POST /api/upload` encode l'image reçue avant d'écrire le fichier dans `photos/` puis d'appeler `qdrant.upsert()`, ce qui empêche un fichier corrompu de laisser une trace sur le disque. De son côté, `DELETE /api/photo/:id` retire le point de Qdrant, supprime la vignette et déplace le fichier original dans `.corbeille/` pour qu'une suppression accidentelle reste réversible.

Les routes d'inspection permettent d'observer le contenu interne de Qdrant sans outil externe. `GET /api/vector/:id` interroge `qdrant.retrieve()` avec `with_vector: true` pour afficher les 768 nombres bruts et le payload JSON. Quant à `GET /api/status`, elle combine `qdrant.count()` et un comptage par *facettes* (`qdrant.facet()`) sur l'index `album` pour dénombrer les photos par dossier sans rapatrier tous les points en mémoire.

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

Mini-Pinterest reste volontairement compact pour qu'un développeur puisse lire l'ensemble de son code source en moins d'une demi-heure. Cette simplicité impose plusieurs compromis à prendre en compte avant de transposer l'architecture en production.

Sur une bibliothèque de quelques centaines de photos, un balayage exact (*k-NN*, qui compare la requête à chaque vecteur un par un en mémoire) répondrait déjà en moins d'une milliseconde. Déployer Qdrant dans Docker sur un petit volume ne se justifie donc pas par la performance brute : sur l'escalier de sobriété d'un projet réel, un stockage local léger suffirait à cette taille. Le moteur sert ici à manipuler un index HNSW, des facettes sur métadonnées et la projection 2D *Visualize* du tableau de bord, des mécanismes qui évitent de parcourir toute la base dès que la collection atteint plusieurs centaines de milliers d'images.

La pagination et l'invalidation du cache restent elles aussi minimales. La route `GET /api/photos` récupère une seule page de 1 000 points avec `qdrant.scroll()` : au-delà de ce seuil, il faudrait paginer avec le curseur `next_page_offset`. Du côté des vignettes, `ensureThumb()` vérifie seulement la présence du fichier `.webp` dans `.cache/thumbs/` : si on remplace une image sur le disque sous le même nom, son ancienne vignette continue d'être renvoyée tant que le cache n'est pas vidé.

Par ailleurs, Mini-Pinterest s'appuie uniquement sur la recherche vectorielle et ne propose aucune recherche hybride par mots-clés (BM25). Ce choix tient à la nature des données : des photographies brutes sans légendes ni codes texte ne contiennent aucun lexique à indexer. Dès qu'une galerie ajoute des titres, des légendes ou des références produit saisis à la main, combiner recherche lexicale et vecteurs redevient pertinent.

Comparer les choix de Mini-Pinterest et les adaptations nécessaires en production :

| Aspect | Choix dans Mini-Pinterest | Ce qui suffit ici | Adaptation en production |
| --- | --- | --- | --- |
| Moteur vectoriel | Qdrant dans Docker | Quelques centaines de photos, terrain d'exercice HNSW | Justifié à partir de centaines de milliers ou millions d'images |
| Liste des photos | `qdrant.scroll()` limité à 1 000 points | Galerie compacte en une page | Pagination par curseur `next_page_offset` |
| Cache de vignettes | Test d'existence du fichier `.webp` | Fichiers immuables en pratique | Clé fondée sur la date de modification (`mtime`) ou un hash du fichier |
| Stratégie de recherche | 100 % vectorielle (dense) | Photos brutes sans métadonnées texte | Recherche hybride (BM25 + vectoriel fusionnés par RRF) dès qu'il existe titres ou codes |

## Observer le moteur en pratique

Une fois Docker et `npm run dev` lancés, quatre vérifications rapides rendent visibles les mécanismes décrits dans cette fiche :

1. **Séparer coût d'encodage et coût de recherche** : lance une recherche texte dans la galerie, puis clique sur une photo pour demander les images similaires (`GET /api/similar/:id`). Compare `embedMs` et `searchMs` dans l'onglet Réseau du navigateur.
2. **Inspecter un vecteur brut** : ouvre `/api/vector/1` dans le navigateur ou avec `curl`, vérifie que le tableau contient bien 768 nombres décimaux et calcule mentalement l'ordre de grandeur de leurs valeurs (toutes comprises entre `-1` et `1` grâce à `.normalize()`).
3. **Explorer la carte 2D dans Qdrant** : ouvre `http://localhost:6333/dashboard`, sélectionne la collection `photos`, puis lance l'onglet *Visualize* en colorant les points par le champ `album` pour voir les photos d'ambiance proche se regrouper.
4. **Tester la suppression réversible** : supprime une photo depuis l'interface, vérifie que le compteur diminue sur `/api/status`, puis contrôle que le fichier original attend bien dans `.corbeille/`.

<details>
<summary>Repères d'observation (auto-vérification)</summary>

1. Sur une recherche texte, `embedMs` se situe généralement entre 20 et 100 ms sur processeur selon la machine, alors que `searchMs` reste autour de 1 à 3 ms. Sur `/api/similar/:id`, l'encodage disparaît complètement (`embedMs` absent ou nul) parce que Qdrant relit le vecteur déjà stocké.
2. Sur `/api/vector/1`, chaque coordonnée reste petite (souvent entre `-0,15` et `+0,15`) : comme la somme des carrés des 768 valeurs vaut `1` après normalisation L2, la valeur moyenne d'une coordonnée tourne autour de `1 / √768 ≈ 0,036`.
3. Dans *Visualize*, les points d'un même thème visuel (forêts, rues nocturnes, portraits) forment des grappes, même si leurs noms de fichiers ne partagent aucun mot.
4. Après suppression, la photo disparaît des recherches et du comptage par facettes `/api/status`, sa vignette est retirée de `.cache/thumbs/`, mais l'original reste intact dans `.corbeille/`.

</details>

## À retenir

1. Une base vectorielle mesure la proximité entre des contenus non structurés (comme des images et des descriptions) et fonctionne sans modèle de langage ni pipeline RAG.
2. Les vecteurs stockés dans Qdrant sont des données dérivées attachées à un modèle précis (ici SigLIP 2 en 768 dimensions) : il faut conserver les fichiers originaux à part pour pouvoir réindexer.
3. Indexer les métadonnées (`album` en type `keyword`) permet à Qdrant de filtrer pendant la traversée du graphe HNSW, ce qui évite les résultats incomplets du post-filtrage et rend possible le comptage par facettes.
