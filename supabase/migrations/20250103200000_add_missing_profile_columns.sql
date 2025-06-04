-- Add missing columns to profiles table for welcome form functionality
-- This fixes the 406 errors caused by missing columns in the welcome form service

-- Add first_name column
ALTER TABLE "public"."profiles" 
ADD COLUMN IF NOT EXISTS "first_name" text;

-- Add last_name column  
ALTER TABLE "public"."profiles"
ADD COLUMN IF NOT EXISTS "last_name" text;

-- Add avatar_image column
ALTER TABLE "public"."profiles"
ADD COLUMN IF NOT EXISTS "avatar_image" text;

-- Add helpful comments
COMMENT ON COLUMN "public"."profiles"."first_name" IS 'User''s first name for welcome form';
COMMENT ON COLUMN "public"."profiles"."last_name" IS 'User''s last name for welcome form';
COMMENT ON COLUMN "public"."profiles"."avatar_image" IS 'URL for user''s avatar image'; 