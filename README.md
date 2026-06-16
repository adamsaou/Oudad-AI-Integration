# OUDAD AI — Backend (Streaming Chat MVP)

The conversational AI backend for **OUDAD AI**, an intelligent tourism platform for Morocco.
It exposes a single streaming REST endpoint that a Flutter mobile app consumes in real time.

- **Runtime:** Node.js (ES Modules) + Express
- **AI:** [Vercel AI SDK](https://sdk.vercel.ai/) `streamText` → **Anthropic Claude** (`@ai-sdk/anthropic`)
  - Claude is used for its best-in-class **Arabic & Moroccan Darija** handling — the core requirement of the product.
- **History:** Supabase (PostgreSQL)
- **Transport:** Server-Sent Events (SSE) for token-by-token streaming

---

## Project structure

```
.
├── schema.sql              # PostgreSQL/Supabase chat_messages table
├── .env.example            # Required environment variables
├── test-stream.js          # SSE smoke test (+ curl docs)
└── src/
    ├── index.js            # Server bootstrap (listen + graceful shutdown)
    ├── app.js              # Express app (middleware, routes, error handler)
    ├── config/
    │   ├── env.js          # Loads & validates env vars (fail-fast)
    │   └── supabase.js     # Service-role Supabase client
    ├── routes/
    │   └── chat.routes.js  # POST /api/chat
    ├── controllers/
    │   └── chat.controller.js  # SSE streaming + history persistence
    ├── services/
    │   ├── ai.service.js   # Claude model via Vercel AI SDK
    │   └── chat.service.js # saveMessage() / getHistory()
    └── prompts/
        └── systemPrompt.js # The "OUDAD AI" Morocco-expert persona
```

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env      # then edit .env with real values
```

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port (default `3000`) |
| `AI_PROVIDER_API_KEY` | Anthropic API key (`sk-ant-...`) |
| `AI_MODEL` | *(optional)* Claude model, default `claude-sonnet-4-6` |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key (server-only) |

### 3. Provision the database
Run [`schema.sql`](./schema.sql) in the Supabase SQL editor (or via `psql`).

### 4. Run the server
```bash
npm run dev      # auto-reload (node --watch)
# or
npm start
```

You should see: `🌍  OUDAD AI backend listening on http://localhost:3000`

---

## API

### `POST /api/chat`

**Request body**
```json
{
  "sessionId": "abc-123",
  "messages": [
    { "role": "user", "content": "fayn nakol hsen tajin f Rabat?" }
  ]
}
```

**Response** — `Content-Type: text/event-stream`
```
data: {"type":"chunk","content":"Wa"}

data: {"type":"chunk","content":"khha"}

data: {"type":"done"}

data: [DONE]
```

Each `chunk` carries an incremental piece of the assistant's reply. The stream
ends with a `done` event followed by the `[DONE]` sentinel. On failure mid-stream
you may receive `{"type":"error","message":"..."}`.

**Persistence:** the latest user message is saved immediately; the full assistant
reply is saved in `streamText`'s `onFinish` hook — both under the given `sessionId`.

### `GET /health`
Returns `{ "status": "ok", ... }` for uptime probes.

---

## Testing the stream

With the server running:

```bash
npm run test:stream
```

Or with curl (note `-N` to disable buffering so chunks print live):

```bash
curl -N -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-1","messages":[{"role":"user","content":"fayn nakol hsen tajin f Rabat?"}]}'
```

---

## Flutter client notes

- Use a streaming HTTP client (e.g. `http.Client().send(request)`) and read
  `response.stream` line by line — **do not** await the full body.
- Split on `\n\n`, take the `data:` line, `json.decode` it, and append
  `content` to the message bubble as each `chunk` arrives.
- Stop when you see `{"type":"done"}` or the `[DONE]` sentinel.
