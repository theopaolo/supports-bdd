import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { embedTexts, getEmbeddingModel } from "../lib/openrouter.js";

const INDEX_PATH = resolve(process.cwd(), "data", "index.json");

/**
 * Calcule la similarite cosinus entre deux vecteurs de meme longueur.
 * Formule : (A . B) / (||A|| * ||B||)
 * Resultat attendu : un nombre entre -1 et 1 (proche de 1 = sens tres proche).
 */
export function similariteCosinus(a, b) {
  // TODO (Palier 2) :
  // Calcule :
  // - produitScalaire = somme de a[i] * b[i]
  // - normeA = racine carree de la somme des a[i] * a[i]
  // - normeB = racine carree de la somme des b[i] * b[i]
  // Retourne produitScalaire / (normeA * normeB) (ou 0 si l'une des normes vaut 0).

  throw new Error("A completer : implemente similariteCosinus(a, b) dans src/search.js");
}

export function chargerIndex() {
  if (!existsSync(INDEX_PATH)) {
    throw new Error("Index introuvable. Lance d'abord : npm run ingest");
  }
  const index = JSON.parse(readFileSync(INDEX_PATH, "utf8"));
  if (index.model !== getEmbeddingModel()) {
    console.warn(
      `Attention : l'index a ete calcule avec "${index.model}", mais EMBEDDING_MODEL vaut "${getEmbeddingModel()}". Relance npm run ingest !`
    );
  }
  return index;
}

/**
 * Retourne les "topK" chunks les plus proches de la question.
 * Optionnel : filtrer par categorie avant le calcul (pre-filtrage).
 */
export async function rechercheVectorielle(question, topK = 5, categorie = null) {
  const index = chargerIndex();
  const [vecteurQuestion] = await embedTexts(question);

  // TODO (Palier 2) :
  // 1. Si "categorie" est renseignee, filtre index.chunks sur c.categorie === categorie.
  // 2. Calcule le score similariteCosinus(vecteurQuestion, chunk.vecteur) pour chaque chunk.
  // 3. Trie par score decroissant et retourne les "topK" premiers resultats.

  throw new Error("A completer : implemente rechercheVectorielle() dans src/search.js");
}

// Execution directe depuis le terminal : node src/search.js "ta question"
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const question =
    process.argv.slice(2).join(" ") ||
    "Mon velo ne s'arrete plus quand j'appuie sur la poignee";

  console.log(`Question : "${question}"\n`);

  rechercheVectorielle(question, 5)
    .then((resultats) => {
      for (const [i, item] of resultats.entries()) {
        console.log(
          `${i + 1}. [score ${item.score.toFixed(4)}] (${item.categorie}) ${item.titre} — ${item.source}`
        );
      }
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
