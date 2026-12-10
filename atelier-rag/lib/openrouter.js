import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Charge les variables d'un fichier .env local sans dependance externe.
 * Fonctionne sur Node 18, 20 et 22, sous Windows, macOS et Linux.
 */
export function loadEnv(envPath = resolve(process.cwd(), ".env")) {
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnv();

const API_BASE = "https://openrouter.ai/api/v1";

function getApiKey() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key || key.includes("a-remplacer")) {
    throw new Error(
      "Cle OPENROUTER_API_KEY manquante. Copie .env.example en .env et colle ta cle."
    );
  }
  return key;
}

export function getEmbeddingModel() {
  return process.env.EMBEDDING_MODEL || "openai/text-embedding-3-small";
}

export function getChatModel() {
  return process.env.CHAT_MODEL || "google/gemini-2.5-flash";
}

/**
 * Calcule les vecteurs d'embedding pour un tableau de textes via OpenRouter.
 * Retourne un tableau de vecteurs (chacun etant un tableau de nombres).
 */
export async function embedTexts(texts) {
  const input = Array.isArray(texts) ? texts : [texts];
  const response = await fetch(`${API_BASE}/embeddings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://carnet.ludique.dev",
      "X-Title": "Atelier RAG Carnet BDD",
    },
    body: JSON.stringify({
      model: getEmbeddingModel(),
      input,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Erreur embeddings OpenRouter (${response.status}) : ${body}`);
  }

  const json = await response.json();
  // L'API garantit l'ordre via le champ index
  const sorted = [...json.data].sort((a, b) => a.index - b.index);
  return sorted.map((item) => item.embedding);
}

/**
 * Appelle un modele de langage (LLM) sur OpenRouter avec un tableau de messages.
 */
export async function chatCompletion(messages, options = {}) {
  const response = await fetch(`${API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://carnet.ludique.dev",
      "X-Title": "Atelier RAG Carnet BDD",
    },
    body: JSON.stringify({
      model: options.model || getChatModel(),
      temperature: options.temperature ?? 0.2,
      messages,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Erreur chat OpenRouter (${response.status}) : ${body}`);
  }

  const json = await response.json();
  return json.choices?.[0]?.message?.content?.trim() || "";
}
