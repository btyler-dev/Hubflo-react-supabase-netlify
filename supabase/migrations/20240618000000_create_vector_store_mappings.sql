-- Create vector_store_mappings table
CREATE TABLE IF NOT EXISTS vector_store_mappings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  vector_store_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(organization_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_vector_store_mappings_organization_id ON vector_store_mappings(organization_id);

-- Add RLS policies
ALTER TABLE vector_store_mappings ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own organization's vector store mappings
CREATE POLICY "Users can view their org's vector store mappings" ON vector_store_mappings
  FOR SELECT USING (
    auth.uid() IN (
      SELECT user_id FROM user_organizations
      WHERE organization_id = vector_store_mappings.organization_id
    )
  );

-- Policy: Service role can manage all vector store mappings
CREATE POLICY "Service role can manage all vector store mappings" ON vector_store_mappings
  USING (auth.jwt()->>'role' = 'service_role');

-- Create function to handle vector store mapping updates
CREATE OR REPLACE FUNCTION handle_vector_store_mapping_updated()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER vector_store_mapping_updated
  BEFORE UPDATE ON vector_store_mappings
  FOR EACH ROW
  EXECUTE FUNCTION handle_vector_store_mapping_updated();

-- Comments
COMMENT ON TABLE vector_store_mappings IS 'Maps organizations to their OpenAI vector store IDs for RAG';
COMMENT ON COLUMN vector_store_mappings.organization_id IS 'The organization this vector store belongs to';
COMMENT ON COLUMN vector_store_mappings.vector_store_id IS 'The OpenAI vector store ID'; 