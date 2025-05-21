-- Step 1: Add agent_id column to rules table (as NOT NULL since no existing data needs migration)
ALTER TABLE public.rules
ADD COLUMN agent_id UUID NOT NULL,
ADD CONSTRAINT rules_agent_id_fkey 
FOREIGN KEY (agent_id) REFERENCES public.agents(id) ON DELETE CASCADE;

-- Step 2: Create index for faster lookups 
CREATE INDEX idx_rules_agent_id ON public.rules(agent_id); 