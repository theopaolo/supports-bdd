# Atelier : concevoir la cartographie de stockage de votre cas

Vous allez essayer de ne pas tout stocker dans des tables par habitude, mais d'associer chaque type ou catégorie de donnée au modèle le plus adapté.

### Votre carte d'architecture (Mermaid ou un dessin)

Montrez les briques de stockage de votre cas et indiquez quelles requêtes vont vers chaque brique.

Exemples de combos possibles selon les cas :
- Billetterie / RDV médical : PostgreSQL (réservations, contrainte UNIQUE) + Redis (panier temporaire 10 min avec TTL ou cache)
- Rivière / Bus : SQLite ou PostgreSQL (stations, lignes, seuils d'alerte) + TimescaleDB (séries temporelles + rétention) ou Redis (dernière position GPS)
- Artisans / Journal : PostgreSQL (comptes, fiches) + Plein texte (FTS5 / tsvector / Meilisearch) ou Graphe (réseau de recommandations) ou Document JSON

> Note : c'est aussi un très bon choix quand une seule base avec extension fait le travail (ex. PostgreSQL + TimescaleDB ou SQLite + FTS5). L'important est de montrer les deux rôles sur le schéma.

### Modélisez concrètement les DEUX côtés (MPD/ERD)

**Côté base principale**
2 ou 3 vraies tables SQL (CREATE TABLE avec clés, au moins une contrainte métier UNIQUE ou CHECK et uniquement les index utiles), ou un document JSON complet si votre base principale est document.

**Côté 2e famille (ou extension)**
Un exemple de donnée + une requête concrète :
- Clé-valeur (Redis) : 2-3 commandes exactes (SET ... EX, GET, INCR)
- Séries temporelles : structure d'un point + 1 agrégation par fenêtre de temps + durée de rétention
- Plein texte : champs indexés + exemple de recherche
- Graphe : nœuds, arêtes et 1 requête MATCH
- Document : exemple JSON réaliste en précisant ce qui est dupliqué

### Les questions d'architecture

- Quelle brique est la source de vérité ?
- Que se passe-t-il si la 2e brique tombe en panne ou a 5 secondes de retard ?
- Quelle famille ou outil avez-vous écarté pour votre cas, et pour quelle raison ?

## Exemple attendu
---

### Pour une librairie en ligne

**Carte de stockage**

```mermaid
flowchart LR
    accTitle: Cartographie de stockage pour la librairie en ligne
    accDescr: L'application librairie envoie les achats, mises à jour de stock et historiques vers PostgreSQL, et les lectures de fiches livres et paniers temporaires avec TTL vers Redis.
    app["Application Librairie"]
    pg[("PostgreSQL<br/>Catalogue, stock, commandes")]
    redis[("Redis<br/>Panier temporaire + cache fiches")]
    app -->|"Achat, mise à jour stock, historique"| pg
    app -->|"Lecture fiche livre, panier (TTL 30 min)"| redis
```

**Les deux côtés**

*Base principale (PostgreSQL)* :
```sql
CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  stock INTEGER NOT NULL CHECK (stock >= 0)
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  created_at TIMESTAMP NOT NULL
);

CREATE INDEX orders_customer_id_idx ON orders(customer_id);
```

*2e famille (Redis, clé-valeur en mémoire)* :
```text
SET cart:user:42 "{\"book_ids\": [12, 87]}" EX 1800
GET cart:user:42
SET book:12 "{\"title\": \"Dune\", \"price_cents\": 1290}" EX 300
```

**Les questions d'architecture**
- **Source de vérité** : PostgreSQL (le stock et les commandes payées ne peuvent jamais être perdus ni incohérents).
- **Si Redis tombe en panne ou accumule 5 s de retard** : les utilisateurs perdent leur panier non validé (gênant mais non critique) et les fiches livres se lisent un peu plus lentement directement depuis PostgreSQL, ou affichent un ancien prix 5 s avant que la validation finale ne relise PostgreSQL.
- **Alternative écartée** : tout mettre dans MongoDB, car la gestion du stock et des lignes de commande gagne avec des contraintes (`CHECK`) et les transactions strictes qu'apporte le relationnel.
