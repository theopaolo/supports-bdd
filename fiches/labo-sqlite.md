# Labo pratique : observer un moteur SQLite

Durée : 15 à 20 minutes. Ouvre `sqlite3 :memory:` dans ton terminal (ou [sqliteonline.com](https://sqliteonline.com) dans le navigateur).

- **`PRAGMA page_count;`** affiche la taille de la base en nombre de pages.
- **`EXPLAIN QUERY PLAN SELECT ...;`** montre la stratégie choisie par SQLite (`SCAN` = lit toute la table, `SEARCH` = utilise un index).
- **`SELECT ...;`** exécute vraiment la requête pour mesurer son temps (`real`).

## Étape 0 : générer 200 000 lignes

*(Dans le terminal `sqlite3`, commence par `.timer on`. Sur `sqliteonline.com`, n'écris pas `.timer on` : le temps s'affiche automatiquement.)*

```sql
CREATE TABLE contributions(
  id INTEGER PRIMARY KEY,
  member_id INT,
  project_id INT,
  role TEXT,
  created_at TEXT
);

WITH RECURSIVE cnt(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM cnt WHERE x < 200000)
INSERT INTO contributions(member_id, project_id, role, created_at)
SELECT
  (x % 5000) + 1,
  (x % 20000) + 1,
  CASE WHEN x % 20 = 0 THEN 'auteur' WHEN x % 3 = 0 THEN 'design' ELSE 'dev' END,
  '2026-01-01'
FROM cnt;
```

## Défi 1 : `SCAN` vs `SEARCH` et poids d'un index

Exécute ces trois commandes **l'une après l'autre** et note les résultats :

```sql
PRAGMA page_count;
EXPLAIN QUERY PLAN SELECT count(*) FROM contributions WHERE project_id = 420;
SELECT count(*) FROM contributions WHERE project_id = 420;
```

Crée ensuite un index sur `project_id`, puis relance les trois mêmes commandes :

```sql
CREATE INDEX idx_project ON contributions(project_id);

PRAGMA page_count;
EXPLAIN QUERY PLAN SELECT count(*) FROM contributions WHERE project_id = 420;
SELECT count(*) FROM contributions WHERE project_id = 420;
```

**Questions :**
1. De combien de pages la base a-t-elle grandi ?
2. Comment la stratégie (`SCAN` / `SEARCH`) et le temps d'exécution ont-ils changé ?

## Défi 2 : le piège de l'index composite

Remplace l'index par un index sur deux colonnes `(project_id, role)` :

```sql
DROP INDEX idx_project;
CREATE INDEX idx_proj_role ON contributions(project_id, role);

EXPLAIN QUERY PLAN SELECT * FROM contributions WHERE project_id = 420 AND role = 'auteur';
EXPLAIN QUERY PLAN SELECT * FROM contributions WHERE role = 'auteur';
```

**Question :** pourquoi SQLite fait-il `SEARCH` sur la première requête et `SCAN` sur la seconde ?

## Défi 3 : le coût des index à l'écriture

Compare le temps d'insertion de 100 000 lignes dans une table sans index et dans une table qui en porte quatre :

```sql
CREATE TABLE sans_index(id INTEGER PRIMARY KEY, member_id INT, project_id INT, role TEXT, created_at TEXT);
WITH RECURSIVE cnt(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM cnt WHERE x < 100000)
INSERT INTO sans_index(member_id, project_id, role, created_at)
SELECT (x % 5000) + 1, (x % 20000) + 1, CASE WHEN x % 3 = 0 THEN 'design' ELSE 'dev' END, '2026-01-01' FROM cnt;

CREATE TABLE avec_index(id INTEGER PRIMARY KEY, member_id INT, project_id INT, role TEXT, created_at TEXT);
CREATE INDEX i1 ON avec_index(member_id);
CREATE INDEX i2 ON avec_index(project_id);
CREATE INDEX i3 ON avec_index(role);
CREATE INDEX i4 ON avec_index(created_at);
WITH RECURSIVE cnt(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM cnt WHERE x < 100000)
INSERT INTO avec_index(member_id, project_id, role, created_at)
SELECT (x % 5000) + 1, (x % 20000) + 1, CASE WHEN x % 3 = 0 THEN 'design' ELSE 'dev' END, '2026-01-01' FROM cnt;
```

**Question :** quel est le facteur de ralentissement entre les deux insertions ?
