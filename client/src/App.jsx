import { useState, useEffect } from "react";

const API_URL = "http://localhost:3001";

export default function App() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  async function fetchDocuments() {
    const res = await fetch(`${API_URL}/documents`);
    const data = await res.json();
    setDocuments(data);
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setUploading(true);
    try {
      await fetch(`${API_URL}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      setTitle("");
      setContent("");
      fetchDocuments();
    } catch (err) {
      console.error(err);
      alert("Erro ao enviar o documento. Confira se o servidor está rodando.");
    } finally {
      setUploading(false);
    }
  }

  async function handleAsk(e) {
    e.preventDefault();
    if (!question.trim()) return;

    const userMessage = { role: "user", text: question };
    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setAsking(true);

    try {
      const res = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: userMessage.text }),
      });
      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.answer, sources: data.sources },
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Deu erro ao consultar. Tenta de novo." },
      ]);
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Sabiá</h1>
        <p>Suba um texto e pergunte sobre ele.</p>
      </header>

      <section className="upload-section">
        <h2>Documentos</h2>
        <form onSubmit={handleUpload}>
          <input
            type="text"
            placeholder="Título do documento"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            placeholder="Cole o texto aqui..."
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <button type="submit" disabled={uploading}>
            {uploading ? "Processando..." : "Enviar documento"}
          </button>
        </form>

        {documents.length > 0 && (
          <ul className="doc-list">
            {documents.map((doc) => (
              <li key={doc.id}>{doc.title}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="chat-section">
        <h2>Perguntas</h2>
        <div className="messages">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}`}>
              <p>{msg.text}</p>
              {msg.sources && msg.sources.length > 0 && (
                <div className="sources">
                  {msg.sources.map((s, j) => (
                    <div key={j} className="source">
                      <strong>{s.title}</strong>
                      <span>{s.excerpt}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAsk}>
          <input
            type="text"
            placeholder="Faça uma pergunta sobre os documentos..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" disabled={asking}>
            {asking ? "Pensando..." : "Perguntar"}
          </button>
        </form>
      </section>
    </div>
  );
}
