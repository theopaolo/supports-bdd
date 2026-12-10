import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const API_BASE = "https://openrouter.ai/api/v1";

/**
 * Charge les variables du fichier .env de l'atelier sans dépendance externe.
 * Une variable déjà définie dans le terminal garde la priorité.
 */
function loadEnv() {
  const envPath = fileURLToPath(new URL("../.env", import.meta.url));
  if (!existsSync(envPath)) return;
  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    // Retire les guillemets éventuels autour de la valeur
    const value = line.slice(eqIndex + 1).trim().replace(/^(["'])(.*)\1$/, "$2");
    process.env[key] ||= value;
  }
}

loadEnv();

function getApiKey() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key || key.includes("a-remplacer")) {
    throw new Error(
      "Clé OPENROUTER_API_KEY manquante. Copie .env.example en .env et colle ta clé."
    );
  }
  return key;
}

export function getEmbeddingModel() {
  return process.env.EMBEDDING_MODEL || "openai/text-embedding-3-small";
}

export function getChatModel() {
  return process.env.CHAT_MODEL || "mistralai/mistral-small-2603";
}

/**
 * Envoie une requête POST à OpenRouter et retourne la réponse JSON.
 * OpenRouter peut répondre 200 avec un champ "error" : on le traite comme une erreur.
 */
async function post(chemin, body) {
  const response = await fetch(`${API_BASE}${chemin}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://carnet.ludique.dev",
      "X-Title": "Atelier RAG Carnet BDD",
    },
    body: JSON.stringify(body),
  });

  const texte = await response.text();
  if (!response.ok) {
    throw new Error(`Erreur OpenRouter ${chemin} (${response.status}) : ${texte}`);
  }
  const json = JSON.parse(texte);
  if (json.error) {
    throw new Error(`Erreur OpenRouter ${chemin} : ${json.error.message}`);
  }
  return json;
}

/**
 * Calcule les vecteurs d'embedding d'un texte ou d'un tableau de textes.
 * Retourne un tableau de vecteurs (chacun est un tableau de nombres), dans l'ordre des textes.
 */
export async function embedTexts(texts) {
  const json = await post("/embeddings", {
    model: getEmbeddingModel(),
    input: Array.isArray(texts) ? texts : [texts],
  });
  // Le champ "index" donne la position du texte d'origine
  return json.data.sort((a, b) => a.index - b.index).map((item) => item.embedding);
}

/**
 * Appelle le modèle de langage (LLM) avec un tableau de messages et retourne sa réponse.
 */
export async function chatCompletion(messages) {
  const json = await post("/chat/completions", {
    model: getChatModel(),
    temperature: 0.2,
    messages,
  });
  return json.choices[0].message.content?.trim() || "";
}
