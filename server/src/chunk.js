/**
 * Divide um texto longo em pedaços menores (chunks), com uma sobreposição
 * entre eles para não perder contexto nas bordas de cada corte.
 *
 * Ex: um texto de 2000 caracteres com chunkSize=500 e overlap=50
 * vira ~4-5 pedaços, cada um começando 50 caracteres "dentro" do anterior.
 */
export function splitIntoChunks(text, chunkSize = 500, overlap = 50) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const chunks = [];

  let start = 0;
  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    chunks.push(cleaned.slice(start, end));
    start += chunkSize - overlap;
  }

  return chunks;
}
