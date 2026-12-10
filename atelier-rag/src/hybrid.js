import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chargerIndex, rechercheVectorielle } from "./search.js";

/**
 * Normalise une chaîne pour la recherche plein texte :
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
 * Recherche plein texte par BM25 (rareté IDF, saturation k1 et normalisation par longueur b).
 * Retourne les "topK" meilleurs chunks triés par score décroissant.
 */
export function recherchePleinTexte(question, topK = 10) {
  const index = chargerIndex();
  const motsRequete = [...new Set(normaliserMots(question))];
  const nbDocs = index.chunks.length;

  const docsMots = index.chunks.map((chunk) => ({
    chunk,
    mots: normaliserMots(chunk.texte),
  }));

  const k1 = 1.5; // saturation : la 10e occurrence d'un mot pèse moins que la 1re
  const b = 0.75; // poids de la longueur : un chunk long est pénalisé
  const longueurMoyenne =
    docsMots.reduce((total, d) => total + d.mots.length, 0) / nbDocs;

  // Rareté IDF (variante Lucene BM25, toujours positive même sur petit corpus)
  const idf = new Map();
  for (const mot of motsRequete) {
    const nbContenant = docsMots.filter((d) => d.mots.includes(mot)).length;
    idf.set(mot, Math.log(1 + (nbDocs - nbContenant + 0.5) / (nbContenant + 0.5)));
  }

  return docsMots
    .map(({ chunk, mots }) => {
      const facteurLongueur = 1 - b + b * (mots.length / longueurMoyenne);
      let score = 0;
      for (const mot of motsRequete) {
        const tf = mots.filter((m) => m === mot).length;
        if (tf > 0) {
          score += (idf.get(mot) * (tf * (k1 + 1))) / (tf + k1 * facteurLongueur);
        }
      }
      return { ...chunk, score };
    })
    .filter((item) => item.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, topK);
}

/**
 * Fusionne deux classements (plein texte et vectoriel) par Reciprocal Rank Fusion (RRF).
 * Formule : score(doc) += 1 / (k + rang), avec rang commençant à 1 et k = 60.
 */
export function fusionRRF(listePleinTexte, listeVectorielle, k = 60, topK = 5) {
  // TODO (Palier 4) :
  // 1. Crée une Map par chunk.id pour accumuler les scores RRF.
  // 2. Parcours listePleinTexte : pour chaque élément à l'index i, ajoute 1 / (k + i + 1).
  // 3. Parcours listeVectorielle : pour chaque élément à l'index i, ajoute 1 / (k + i + 1).
  // 4. Trie par score RRF décroissant et retourne les "topK" meilleurs chunks.

  throw new Error("À compléter : implémente fusionRRF() dans src/hybrid.js");
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const question = process.argv.slice(2).join(" ") || "Code E-407 batterie";
  const topPleinTexte = recherchePleinTexte(question, 10);
  const topVectoriel = await rechercheVectorielle(question, 10);
  const topHybride = fusionRRF(topPleinTexte, topVectoriel, 60, 5);

  console.log(`Question : "${question}"\n`);
  console.log("Top 3 BM25 (plein texte) :");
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
