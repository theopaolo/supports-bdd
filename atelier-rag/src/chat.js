import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { chatCompletion } from "../lib/openrouter.js";
import { rechercheVectorielle } from "./search.js";

/**
 * Construit les messages (system + user) envoyés au modèle de langage.
 * Le prompt doit :
 * - interdire au modèle d'inventer des informations absentes des extraits
 * - demander de citer les sources utilisées (ex. [02-freins-et-transmission.md])
 * - demander de répondre clairement qu'il ne dispose pas de l'information si aucun extrait ne convient
 */
function construirePrompt(question, extraits) {
  const contexte = extraits
    .map(
      (chunk, i) =>
        `--- Extrait ${i + 1} [source : ${chunk.source} | section : ${chunk.titre}] ---\n${chunk.texte}`
    )
    .join("\n\n");

  // TODO (Palier 3) :
  // Retourne un tableau de deux messages au format OpenRouter :
  // [
  //   { role: "system", content: "..." },
  //   { role: "user", content: `Extraits :\n${contexte}\n\nQuestion : ${question}` }
  // ]

  throw new Error("À compléter : implémente construirePrompt() dans src/chat.js");
}

async function repondre(question) {
  const extraits = await rechercheVectorielle(question, 4);

  console.log("\nExtraits récupérés :");
  for (const e of extraits) {
    console.log(`  - [${e.score.toFixed(3)}] ${e.titre} (${e.source})`);
  }

  const messages = construirePrompt(question, extraits);
  const reponse = await chatCompletion(messages);
  console.log(`\nAssistant La Rustine :\n${reponse}\n`);
}

async function main() {
  const rl = createInterface({ input, output });
  console.log('Chatbot RAG "La Rustine" prêt. Tape "quit" pour quitter.\n');

  try {
    while (true) {
      const question = (await rl.question("Ta question > ")).trim();
      if (!question) continue;
      if (question.toLowerCase() === "quit") break;
      await repondre(question);
    }
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
