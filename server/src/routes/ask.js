import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import "dotenv/config";
import { pool } from "../db.js";
import { generateEmbedding, toVectorLiteral } from "../embeddings.js";

export const askRouter = Router();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const chatModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

askRouter.post("/", async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: "question é obrigatório" });
  }

  try {
    // 1. Transforma a pergunta em vetor
    const questionEmbedding = await generateEmbedding(question);
    const vectorLiteral = toVectorLiteral(questionEmbedding);

    // 2. Busca os chunks mais parecidos com a pergunta no banco
    //    O operador <=> calcula a distância de cosseno entre vetores:
    //    quanto menor a distância, mais parecido é o conteúdo.
    const searchResult = await pool.query(
      `SELECT c.content, c.chunk_index, d.title,
              c.embedding <=> $1 AS distance
         FROM chunks c
         JOIN documents d ON d.id = c.document_id
        ORDER BY distance ASC
        LIMIT 5`,
      [vectorLiteral]
    );

    const matches = searchResult.rows;

    if (matches.length === 0) {
      return res.json({
        answer: "Ainda não há nenhum documento enviado para eu consultar.",
        sources: [],
      });
    }

    // 3. Monta o contexto a partir dos trechos encontrados
    const context = matches
      .map((m, i) => `[Trecho ${i + 1} - "${m.title}"]\n${m.content}`)
      .join("\n\n");

    // 4. Pede pro Gemini responder usando só esse contexto
    const prompt = `Responda a pergunta abaixo usando apenas as informações do contexto fornecido. Se a resposta não estiver no contexto, diga que não encontrou essa informação nos documentos.

Contexto:
${context}

Pergunta: ${question}`;

    const result = await chatModel.generateContent(prompt);
    const answer = result.response.text();

    res.json({
      answer,
      sources: matches.map((m) => ({
        title: m.title,
        excerpt: m.content.slice(0, 150) + "...",
      })),
    });
  } catch (err) {
    console.error("Erro ao responder pergunta:", err);
    res.status(500).json({ error: "Falha ao gerar resposta" });
  }
});
