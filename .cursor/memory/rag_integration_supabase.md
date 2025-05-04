# RAG Integration with Supabase (pgvector)

**Created:** 2024-06-14
**Last Updated:** 2024-06-14

## Overview

This document records the agreed-upon steps for introducing Retrieval-Augmented Generation (RAG) into the FirmAgent codebase. The solution leverages Supabase Postgres + pgvector for vector storage and integrates retrieval inside the existing `chat-with-agent` Edge Function.

## Key Goals

1. Reduce hallucinations and improve answer quality by grounding the LLM with project-specific knowledge.
2. Keep infrastructure simple (reuse Supabase, avoid new vendors initially).
3. Respect existing Cursor rules: ReusableServices, TypeSafeDatabaseInteractions, MemorySystem, etc.
4. Provide a clear migration path to Pinecone/Qdrant later if scale demands.

---

## Step-by-Step Implementation Plan

### 1. Enable pgvector in Supabase

```sql
-- Edge Function or psql console
create extension if not exists pgvector;
```

### 2. Create `embeddings` table

```sql
create table public.embeddings (
  id           uuid primary key default gen_random_uuid(),
  content      text not null,
  document_type text,          -- e.g. 'faq', 'rule', 'doc'
  source       text,           -- filename or url
  embedding    vector(1536)    -- OpenAI embedding dim
);
create index on public.embeddings using ivfflat (embedding vector_cosine_ops);
```

### 3. Extend TypeScript DB types

- Add `embeddings` definition to `src/types/database.types.ts` so hooks & services stay type-safe (Rule 107).

### 4. Create `embeddingService.ts` (Rule 108)

- Functions:
  - `upsertEmbedding(id: string, text: string, meta: {document_type: string; source: string})`
  - `queryEmbeddings(query: string, k = 5): Promise<Array<{content: string; source: string}>>`
- Implementation details:
  - Node runtime (frontend build) → use `@supabase/supabase-js` RPC for inserts/queries.
  - Deno Edge Functions → use `fetch` to call a RPC or PostgREST endpoint (avoid heavy client).
  - Embedding model: `text-embedding-3-small`.

### 5. Seed the initial corpus

- Script `scripts/seed-embeddings.ts` loops over:
  - Markdown files in `/docs` or `README.md`.
  - Organization FAQs & Rules tables (via Supabase API).
- Calls `embeddingService.upsertEmbedding` for each chunk (≈512 tokens).

### 6. Retrieval inside Edge Function

1. In `supabase/functions/chat-with-agent/index.ts` after obtaining `lastUserMessage`:
   ```ts
   const retrieved = await queryEmbeddings(lastUserMessage.content, 5);
   if (retrieved.length) {
     systemMessage +=
       "\n\n--- RETRIEVED CONTEXT ---\n" +
       retrieved
         .map((c, i) => `[${i + 1}] (${c.source})\n${c.content}`)
         .join("\n\n");
   }
   ```
2. Keep chunk size ≤256-512 tokens to stay within GPT-4o-mini limits.

### 7. Citations (optional)

- Wrap inline references like `[source: README.md]` to match existing `url_citation` pattern for UI highlighting.

### 8. Admin UI additions

- Add "Knowledge" tab where org admins upload or paste docs.
- On save → call `embeddingService.upsertEmbedding`.

### 9. Testing & Monitoring

- Unit test `embeddingService` using a mock Supabase client.
- Log retrieved chunks + OpenAI usage to validate grounding.
- Track citation rates.

### 10. Future Enhancements

- Automatic re-embedding when model changes.
- Migrate to hosted vector DB if query latency or scale becomes an issue.

---

## Key Decision Points

- **pgvector vs Pinecone** – start with pgvector for simplicity; migration path noted.
- **Chunking strategy** – RecursiveCharacterTextSplitter size=512, overlap=64.
- **Retriever placement** – runs inside Edge Function before the OpenAI call.

## Benefits

- Grounded responses – higher accuracy & trust.
- Zero new infra – sticks to Supabase.
- Extensible – service abstraction enables drop-in replacement of vector backend.

## Considerations for Future Development

- Evaluate cost of embedding calls – consider server-side caching.
- Analyze vector index performance; switch to HNSW if ivfflat becomes slow.
- Explore multi-tenant namespace strategy (`organization_id` column).
