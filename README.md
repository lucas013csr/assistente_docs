# Sabiá

Um assistente que responde perguntas com base em textos que você mesmo envia — em vez de "chutar" uma resposta genérica, ele busca os trechos mais relevantes do que você já subiu e responde citando de onde tirou a informação.

O nome é uma brincadeira com "saber" — sabiá também é um pássaro bem brasileiro, então caiu bem pro projeto.

## Por que fiz esse projeto

Queria entender na prática como funciona RAG (Retrieval-Augmented Generation), que é basicamente a técnica por trás da maioria dos produtos de IA que "conversam com seus documentos" hoje em dia. Em vez de só ler sobre o assunto, decidi implementar um pipeline completo do zero: da ingestão do texto até a resposta final.

## Como funciona, por baixo dos panos

1. Você envia um texto com um título.
2. O texto é dividido em pedaços menores (chunks), porque modelos de embedding trabalham melhor com blocos pequenos do que com um texto gigante de uma vez.
3. Cada pedaço vira um vetor numérico (embedding) via API do Gemini — esse vetor representa o "significado" daquele trecho.
4. Os vetores são salvos no PostgreSQL, usando a extensão `pgvector`, que permite comparar vetores por similaridade direto em SQL.
5. Quando você faz uma pergunta, ela também vira um vetor, e o banco encontra os pedaços de texto mais parecidos com essa pergunta.
6. Esses pedaços viram o "contexto", que é enviado pro Gemini junto com a pergunta — e é o modelo quem escreve a resposta final, baseada só nesse contexto.

Ou seja: a busca por similaridade acontece no banco, e a geração de linguagem natural fica por conta do LLM. São duas peças diferentes trabalhando juntas.

## Stack

- **Backend:** Node.js + Express
- **Banco:** PostgreSQL + pgvector (rodando via Docker)
- **Embeddings:** Google Gemini (`gemini-embedding-001`)
- **Geração de resposta:** Google Gemini (`gemini-2.5-flash`)
- **Frontend:** React + Vite

Optei por usar só a API do Gemini (embeddings + geração) porque o tier gratuito do Google AI Studio não exige cartão de crédito, o que facilita rodar e testar o projeto sem custo.

## Rodando localmente

### 1. Suba o banco de dados

```bash
docker compose up -d
```

Isso já cria o banco, ativa a extensão `pgvector` e roda o schema automaticamente (veja `schema.sql`).

### 2. Configure o backend

```bash
cd server
npm install
cp .env.example .env
```

Edite o `.env` e coloque sua chave do Gemini (gerada em [aistudio.google.com/apikey](https://aistudio.google.com/apikey), sem precisar de cartão de crédito).

```bash
npm run dev
```

O servidor sobe em `http://localhost:3001`.

### 3. Configure o frontend

Em outro terminal:

```bash
cd client
npm install
npm run dev
```

A interface abre em `http://localhost:5173`.

## Decisões que tomei (e por quê)

- **Chunking por tamanho fixo, com overlap:** existem formas mais sofisticadas de dividir texto (por parágrafo, por sentença semântica), mas pra um MVP, dividir por caracteres com uma pequena sobreposição já evita cortar uma ideia no meio, sem precisar de bibliotecas extras.
- **Uma única API de IA (Gemini) para tudo:** dava pra usar provedores diferentes para embeddings e geração de resposta (é bem comum ver isso em produção), mas optei por manter só o Gemini nas duas pontas para simplificar o setup e aproveitar o tier gratuito sem precisar gerenciar chaves de múltiplos serviços.
- **Sem autenticação de usuário:** pra manter o escopo focado no que realmente importa (o pipeline de RAG em si). Numa versão futura, isso entraria junto com separação de documentos por usuário.

## Próximos passos (se eu continuar evoluindo)

- Upload de PDF direto, em vez de só colar texto
- Histórico de conversas persistido (hoje é só na memória do navegador)
- Chunking mais inteligente, respeitando estrutura do texto
