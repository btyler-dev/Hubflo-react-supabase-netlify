-- Add splash page customization fields to agents table
ALTER TABLE agents 
ADD COLUMN IF NOT EXISTS splash_page_title TEXT DEFAULT 'Hi there',
ADD COLUMN IF NOT EXISTS splash_page_subtitle TEXT DEFAULT 'We just need a few details from you before we start our conversation.',
ADD COLUMN IF NOT EXISTS start_button_text TEXT DEFAULT 'Start';

-- Add comment to explain these fields
COMMENT ON COLUMN agents.splash_page_title IS 'Custom title for the agent splash page';
COMMENT ON COLUMN agents.splash_page_subtitle IS 'Custom subtitle for the agent splash page';
COMMENT ON COLUMN agents.start_button_text IS 'Custom text for the start button on the splash page'; 