# Entraînement : Les bases vectorielles et le RAG

Chapitres du cours : [Les bases vectorielles](https://carnet.ludique.dev/bdd/04-bases-vectorielles/) et [Index vectoriels et recherche à grande échelle](https://carnet.ludique.dev/bdd/04-index-vectoriels-echelle/)

## Questions

1. Dans un vecteur de 1 536 dimensions produit par un modèle d'embedding, peut-on lire la dimension 42 pour savoir si le texte parle de "vélo" ? Pourquoi deux modèles d'embedding différents ne peuvent-ils pas partager le même index ?
2. Une fiche produit de 20 pages est découpée mécaniquement tous les 400 caractères sans conserver les titres. Donne deux problèmes concrets que cela provoque au moment de la recherche.
3. Pourquoi filtre-t-on les droits d'accès (`WHERE organisation_id = 42`) dans la base de données avant de construire le prompt d'un RAG, plutôt que de demander au modèle de langage de ne pas révéler les passages confidentiels ?
4. Quel est l'intérêt de combiner BM25 et recherche vectorielle par fusion RRF sur une requête comme `"Code E-407 batterie qui coupe"` ?
5. Tu développes un assistant interne sur 300 fiches Markdown avec PostgreSQL déjà en place. À quel étage de l'escalier de sobriété commences-tu, et qu'est-ce qui justifierait plus tard de passer à Qdrant ou Milvus ?
6. Comment vérifier objectivement qu'un nouveau découpage en chunks améliore vraiment la qualité de recherche au lieu de te fier à deux tests dans le terminal ?
7. Pourquoi un index HNSW devient-il vite coûteux en mémoire vive au million de vecteurs, et comment la quantification (`int8`) combinée au rescoring limite-t-elle ce coût ?

## Réponses

1. Non. Aucune dimension isolée ne correspond à un concept humain lisible : c'est la combinaison d'ensemble des coordonnées qui porte le sens, organisée par apprentissage par contraste. Comme chaque modèle construit sa propre géométrie, comparer des vecteurs issus de deux modèles différents ne donne rien d'exploitable : changer de modèle impose de tout réindexer depuis les données sources.
2. D'une part, une coupe fixe tranche des phrases ou des tableaux en deux. D'autre part, un passage séparé de son titre devient un chunk orphelin (par exemple `"Elle coûte 25 euros"` sans savoir de quel objet on parle), ce qui empêche l'encodeur de le rapprocher de la bonne question.
3. Un prompt système n'est pas une barrière de sécurité : une reformulation ou une injection de prompt peut faire répéter un document confidentiel déjà présent dans le contexte. Filtrer les permissions dans la base avant le prompt garantit que les passages interdits ne quittent jamais la base.
4. La recherche vectorielle comprend l'intention `"batterie qui coupe"` mais confond facilement les codes exacts (`E-407` vs `E-408`), tandis que BM25 retrouve `E-407` à la lettre mais rate les reformulations. La fusion RRF combine leurs rangs sans dépendre de l'échelle des scores et fait remonter la fiche bien classée par les deux branches.
5. Avec 300 fiches, on commence en bas de l'escalier (mots-clés `tsvector` ou extension `pgvector` directement dans PostgreSQL), afin de garder textes, permissions et vecteurs dans la même base sans second serveur. Passer à Qdrant ou Milvus ne se justifie que lorsque le volume atteint plusieurs millions de vecteurs et que la charge mémoire/CPU vectorielle doit être isolée du SQL.
6. On prépare un jeu de test de 15 à 20 questions réelles (reformulations, codes exacts et questions hors corpus) avec le chunk attendu pour chacune, puis on lance un script qui compte combien de questions font remonter le bon chunk dans le top 3 ou le top 5 avant puis après la modification.
7. Un million de vecteurs de 1 536 flottants (`float32`, 4 octets) occupent déjà environ 6 Go bruts, et 8 à 10 Go avec les arêtes du graphe HNSW. La quantification scalaire (`int8`) divise la taille mémoire par quatre (1 octet par coordonnée), puis le rescoring recalcule la distance exacte sur les vecteurs complets uniquement pour les 100 ou 200 meilleurs candidats.
