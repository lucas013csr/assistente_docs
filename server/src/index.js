import express from "express";
import cors from "cors";
import "dotenv/config";
import { documentsRouter } from "./routes/documents.js";
import { askRouter } from "./routes/ask.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.use("/documents", documentsRouter);
app.use("/ask", askRouter);

app.get("/", (_req, res) => {
  res.json({ status: "Sabiá API no ar" });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
