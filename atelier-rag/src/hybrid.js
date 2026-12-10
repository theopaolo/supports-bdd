import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chargerIndex, rechercheVectorielle } from "./search.js";

/**
 * Normalise une chaine pour la recherche plein texte :
 * minuscules, sans accents, uniquement lettres et chiffres (dont codes comme "e-407").
 */
function normaliserMots(texte) {
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
}

/**
 * Recherche plein texte simple (score par rarete IDF + presence des mots).
 * Retourne les "topK" meilleurs chunks tries par score decroissant.
 */
export function recherchePleinTexte(question, topK = 10) {
  const index = chargerIndex();
  const motsRequete = [...new Set(normaliserMots(question))];
  const nbDocs = index.chunks.length;

  const docsMots = index.chunks.map((chunk) => ({
    chunk,
    mots: normaliserMots(chunk.texte),
  }));

  // Rarete de chaque mot de la requete (plus un mot est rare, plus il pese)
  const idf = new Map();
  for (const mot of motsRequete) {
    const nbContenant = docsMots.filter((d) => d.mots.includes(mot)).length;
    idf.set(mot, Math.log((nbDocs + 1) / (nbContenant + 1)) + 1);
  }

  return docsMots
    .map(({ chunk, mots }) => {
      let score = 0;
      for (const mot of motsRequete) {
        const occurrences = mots.filter((m) => m === mot).length;
        if (occurrences > 0) {
          score += idf.get(mot) * (1 + Math.log(occurrences));
        }
      }
      return { ...chunk, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/**
 * Fusionne deux classements (plein texte et vectoriel) par Reciprocal Rank Fusion (RRF).
 * Formule : score(doc) += 1 / (k + rang), avec rang commencant a 1 et k = 60.
 */
export function fusionRRF(listePleinTexte, listeVectorielle, k = 60, topK = 5) {
  // TODO (Palier 4) :
  // 1. Cree une Map par chunk.id pour accumuler les scores RRF.
  // 2. Parcours listePleinTexte : pour chaque element a l'index i, ajoute 1 / (k + i + 1).
  // 3. Parcours listeVectorielle : pour chaque element a l'index i, ajoute 1 / (k + i + 1).
  // 4. Trie par score RRF decroissant et retourne les "topK" meilleurs chunks.

  throw new Error("A completer : implemente fusionRRF() dans src/hybrid.js");
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const question = process.argv.slice(2).join(" ") || "Code E-407 batterie";
  const topPleinTexte = recherchePleinTexte(question, 10);
  const topVectoriel = await rechercheVectorielle(question, 10);
  const topHybride = fusionRRF(topPleinTexte, topVectoriel, 60, 5);

  console.log(`Question : "${question}"\n`);
  console.log("Top 3 Plein texte :");
  topPleinTexte.slice(0, 3).forEach((c, i) =>
    console.log(`  ${i + 1}. [${c.score.toFixed(2)}] ${c.titre}`)
  );

  console.log("\nTop 3 Vectoriel :");
  topVectoriel.slice(0, 3).forEach((c, i) =>
    console.log(`  ${i + 1}. [${c.score.toFixed(4)}] ${c.titre}`)
  );

  console.log("\nTop 3 Hybride (RRF) :");
  topHybride.slice(0, 3).forEach((c, i) =>
    console.log(`  ${i + 1}. [${c.score.toFixed(5)}] ${c.titre}`)
  );
}
