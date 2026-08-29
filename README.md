# Sabiá

Assistente que responde perguntas com base em textos que você mesmo envia. Em vez de dar uma resposta genérica, ele busca os trechos mais relevantes do que foi enviado e responde citando de onde tirou a informação.

O nome veio de "saber" mesmo - (e Sabiá foi o trocadilho com o passaro que meu amigo sugeriu)

## Por que fiz

Queria entender RAG (Retrieval-Augmented Generation) na prática, não só ler artigo sobre o assunto. É basicamente a técnica por trás da maioria dos produtos que hoje "conversam com seus documentos" — então em vez de ficar só na teoria, implementei o pipeline inteiro: da ingestão do texto até a resposta final saindo pro usuário.

## Como funciona

Você manda um texto com um título. Esse texto é dividido em pedaços menores (chunks) — modelos de embedding não lidam bem com blocos gigantes de uma vez, então melhor quebrar. Cada chunk vira um vetor numérico via API do Gemini, que representa o "significado" daquele trecho.

Esses vetores vão pro PostgreSQL, usando a extensão `pgvector`, que compara vetores por similaridade direto em SQL — sem precisar de um banco vetorial separado tipo Pinecone.

Quando alguém pergunta algo, a pergunta também vira vetor, o banco acha os chunks mais parecidos, e esses chunks viram o contexto que vai junto com a pergunta pro Gemini gerar a resposta final.

Resumindo: a busca por similaridade é o banco fazendo, e escrever a resposta em linguagem natural é o LLM fazendo. Duas peças separadas, cada uma no que faz melhor.

## Stack

Node.js + Express no backend, PostgreSQL com pgvector rodando em Docker, React + Vite no front. Pra IA, usei só Gemini (embeddings com `gemini-embedding-001`, resposta com `gemini-2.5-flash`) — o tier gratuito do Google AI Studio não pede cartão, então dava pra testar bastante sem gastar nada.

## Rodando localmente

Sobe o banco primeiro:

```bash
docker compose up -d
```

Isso já cria o banco, ativa o pgvector e roda o schema sozinho (dá uma olhada no `schema.sql` se quiser ver a estrutura).

Depois o backend:

```bash
cd server
npm install
cp .env.example .env
```

Cola sua chave do Gemini no `.env` (pega uma de graça em aistudio.google.com/apikey). Aí:

```bash
npm run dev
```

Sobe em `localhost:3001`.

E o front, em outro terminal:

```bash
cd client
npm install
npm run dev
```

Abre em `localhost:5173`.

## Algumas decisões (e o porquê)

O chunking é por tamanho fixo de caractere, com uma pequena sobreposição entre os pedaços. Dava pra fazer algo mais esperto, dividindo por parágrafo ou por sentença semântica, mas pra um MVP isso resolve bem e evita cortar uma ideia no meio sem precisar de biblioteca extra.

Não tem autenticação de usuário — o foco aqui era o pipeline de RAG em si, não construir um sistema multiusuário completo. Ficou como próximo passo.

Também optei por usar só o Gemini nas duas pontas (embedding e geração), em vez de misturar provedores diferentes como é comum ver em produção. Simplifica o setup e evita gerenciar chave de mais de um serviço.

## O que falta / ideias pra continuar

- Upload de PDF direto (hoje só aceita colar texto)
- Guardar o histórico de conversa (atualmente é só na memória do navegador, some se recarregar a página)
- Chunking mais esperto, respeitando a estrutura do texto em vez de cortar por tamanho fixo