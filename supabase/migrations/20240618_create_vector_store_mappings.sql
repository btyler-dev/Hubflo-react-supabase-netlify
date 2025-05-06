-- Create table for storing OpenAI vector store mappings
CREATE TABLE vector_store_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  vector_store_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create a unique index to ensure one vector store per organization
CREATE UNIQUE INDEX idx_vector_store_mappings_org_id ON vector_store_mappings (organization_id); 