import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import { embedTexts, getEmbeddingModel } from "../lib/openrouter.js";

const CORPUS_DIR = resolve(process.cwd(), "corpus");
const DATA_DIR = resolve(process.cwd(), "data");
const INDEX_PATH = resolve(DATA_DIR, "index.json");

/**
 * Decoupe un fichier Markdown du corpus en chunks logiques (un chunk par section "##").
 * Chaque chunk doit conserver son texte brut et ses metadonnees :
 *   { id, source, categorie, titre, texte }
 */
function decouperEnChunks(nomFichier, contenu) {
  const matchCategorie = contenu.match(/^Catégorie\s*:\s*(.+)$/m);
  const categorie = matchCategorie ? matchCategorie[1].trim() : "general";

  // TODO (Palier 1) :
  // 1. Separe le contenu sur les titres de niveau 2 ("\n## ").
  // 2. Ignore l'en-tete avant le premier "## ".
  // 3. Pour chaque section, extrais la premiere ligne comme "titre"
  //    et le reste comme "texte" (en retirant les espaces inutiles).
  // 4. Retourne un tableau d'objets :
  //    { id: `${nomFichier}#${index}`, source: nomFichier, categorie, titre, texte: `${titre}\n\n${corps}` }
  //
  // Indice : garde le titre dans "texte" pour que le modele d'embedding connaisse le sujet du passage !

  throw new Error("A completer : implemente decouperEnChunks() dans src/ingest.js");
}

async function main() {
  const fichiers = readdirSync(CORPUS_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();

  const chunks = [];
  for (const fichier of fichiers) {
    const contenu = readFileSync(resolve(CORPUS_DIR, fichier), "utf8");
    const morceaux = decouperEnChunks(basename(fichier), contenu);
    chunks.push(...morceaux);
  }

  console.log(`${fichiers.length} fichiers lus -> ${chunks.length} chunks prets a indexer.`);

  // TODO (Palier 1) :
  // 1. Appelle await embedTexts(chunks.map((c) => c.texte)) pour obtenir tous les vecteurs.
  // 2. Associe chaque vecteur a son chunk ({ ...chunk, vecteur: vecteurs[i] }).
  // 3. Enregistre le resultat dans INDEX_PATH au format JSON :
  //    {
  //      model: getEmbeddingModel(),
  //      createdAt: new Date().toISOString(),
  //      dimensions: vecteurs[0].length,
  //      chunks: chunksAvecVecteurs
  //    }
  //    (pense a appeler mkdirSync(DATA_DIR, { recursive: true }) avant writeFileSync).

  throw new Error("A completer : calcule les embeddings et sauvegarde data/index.json");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
