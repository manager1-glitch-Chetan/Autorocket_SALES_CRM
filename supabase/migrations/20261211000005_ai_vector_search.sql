-- =====================================================================
--  AutoRocket CRM — optional: semantic search for the AI knowledge base
--  Needs the pgvector extension (enabled on every Supabase project).
--  Fill kb_chunks.embedding from an Edge Function (e.g. OpenAI
--  text-embedding-3-small = 1536 dimensions) when a document is indexed.
-- =====================================================================

create extension if not exists vector;

alter table public.kb_chunks add column if not exists embedding vector(1536);
create index if not exists kb_chunks_embedding_idx on public.kb_chunks using hnsw (embedding vector_cosine_ops);

create or replace function public.match_knowledge(p_ws uuid, p_embedding vector(1536), p_limit integer default 4, p_min_similarity float default 0.55)
returns table (document text, content text, similarity float)
language sql stable security definer set search_path = public as $$
  select d.name, k.content, 1 - (k.embedding <=> p_embedding) as similarity
  from public.kb_chunks k join public.kb_documents d on d.id = k.document_id
  where k.workspace_id = p_ws and k.embedding is not null
    and (public.is_member(p_ws) or auth.role() = 'service_role')
    and 1 - (k.embedding <=> p_embedding) >= p_min_similarity
  order by k.embedding <=> p_embedding
  limit p_limit
$$;
