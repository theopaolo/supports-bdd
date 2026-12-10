import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import { embedTexts, getEmbeddingModel } from "../lib/openrouter.js";

const CORPUS_DIR = resolve(process.cwd(), "corpus");
const DATA_DIR = resolve(process.cwd(), "data");
const INDEX_PATH = resolve(DATA_DIR, "index.json");

/**
 * Découpe un fichier Markdown du corpus en chunks logiques : un chunk par section "## ".
 * Cette fonction est fournie. Lis-la, puis regarde le résultat dans data/index.json.
 *
 * Chaque chunk garde son texte brut et ses métadonnées :
 *   { id, source, categorie, titre, texte }
 */
function decouperEnChunks(nomFichier, contenu) {
  const matchCategorie = contenu.match(/^Catégorie\s*:\s*(.+)$/m);
  const categorie = matchCategorie ? matchCategorie[1].trim() : "general";

  // Tout ce qui précède le premier "## " est l'en-tête du fichier : on l'ignore.
  const sections = contenu.split(/\r?\n## /).slice(1);

  return sections.map((section, index) => {
    const [premiereLigne, ...autresLignes] = section.split(/\r?\n/);
    const titre = premiereLigne.trim();
    const corps = autresLignes.join("\n").trim();
    return {
      id: `${nomFichier}#${index + 1}`,
      source: nomFichier,
      categorie,
      titre,
      // Le titre reste dans le texte : sans lui, le modèle d'embedding ne sait pas
      // de quoi parle un passage comme "Elle coûte 25 euros par personne".
      texte: `${titre}\n\n${corps}`,
    };
  });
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

  console.log(`${fichiers.length} fichiers lus -> ${chunks.length} chunks prêts à indexer.`);

  // TODO (Palier 1) :
  // 1. Appelle await embedTexts(chunks.map((c) => c.texte)) pour obtenir tous les vecteurs.
  // 2. Associe chaque vecteur à son chunk ({ ...chunk, vecteur: vecteurs[i] }).
  // 3. Enregistre le résultat dans INDEX_PATH au format JSON :
  //    {
  //      model: getEmbeddingModel(),
  //      createdAt: new Date().toISOString(),
  //      dimensions: vecteurs[0].length,
  //      chunks: chunksAvecVecteurs
  //    }
  //    (pense à appeler mkdirSync(DATA_DIR, { recursive: true }) avant writeFileSync).

  throw new Error("À compléter : calcule les embeddings et sauvegarde data/index.json");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
