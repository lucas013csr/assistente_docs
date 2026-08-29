import { Router } from "express";
import { pool } from "../db.js";
import { splitIntoChunks } from "../chunk.js";
import { generateEmbedding, toVectorLiteral } from "../embeddings.js";

export const documentsRouter = Router();

// Cria um documento, divide o texto em chunks e gera os embeddings de cada um
documentsRouter.post("/", async (req, res) => {
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ error: "title e content são obrigatórios" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const docResult = await client.query(
      "INSERT INTO documents (title) VALUES ($1) RETURNING id",
      [title]
    );
    const documentId = docResult.rows[0].id;

    const chunks = splitIntoChunks(content);

    for (let i = 0; i < chunks.length; i++) {
      const embedding = await generateEmbedding(chunks[i]);

      await client.query(
        `INSERT INTO chunks (document_id, content, embedding, chunk_index)
         VALUES ($1, $2, $3, $4)`,
        [documentId, chunks[i], toVectorLiteral(embedding), i]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      id: documentId,
      title,
      chunksCreated: chunks.length,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Erro ao criar documento:", err);
    res.status(500).json({ error: "Falha ao processar o documento" });
  } finally {
    client.release();
  }
});

// Lista os documentos já enviados (útil para o front mostrar o histórico)
documentsRouter.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, title, created_at FROM documents ORDER BY created_at DESC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Erro ao listar documentos:", err);
    res.status(500).json({ error: "Falha ao buscar documentos" });
  }
});
