import { GoogleGenerativeAI } from "@google/generative-ai";
import "dotenv/config";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const embeddingModel = genAI.getGenerativeModel({ model: "gemini-embedding-001" });

/**
 * Transforma um texto em um vetor numérico (embedding) que representa
 * o "significado" desse texto — é isso que permite comparar textos
 * por similaridade em vez de por palavras exatas.
 */
export async function generateEmbedding(text) {
  const result = await embeddingModel.embedContent({
    content: { parts: [{ text }], role: "user" },
    outputDimensionality: 768,
  });

  return result.embedding.values;
}

/**
 * Formata um array de números para o formato que o pgvector espera
 * ao ser inserido em uma query SQL: "[0.12,-0.34,...]"
 */
export function toVectorLiteral(embedding) {
  return `[${embedding.join(",")}]`;
}
