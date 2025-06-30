-- Add new columns to support permanent token storage
ALTER TABLE user_credentials 
ADD COLUMN IF NOT EXISTS last_refreshed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS is_offline_access BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS token_refresh_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_used TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create index for better performance on token refresh operations
CREATE INDEX IF NOT EXISTS idx_user_credentials_expires_at 
ON user_credentials(expires_at) WHERE provider = 'gmail';

-- Create index for offline access tracking
CREATE INDEX IF NOT EXISTS idx_user_credentials_offline_access 
ON user_credentials(is_offline_access, provider) WHERE is_offline_access = TRUE;

-- Update the trigger function to also update last_used when tokens are refreshed
CREATE OR REPLACE FUNCTION update_credential_timestamps()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    -- If access_token changed, update last_refreshed
    IF OLD.access_token IS DISTINCT FROM NEW.access_token THEN
        NEW.last_refreshed = NOW();
        NEW.token_refresh_count = COALESCE(OLD.token_refresh_count, 0) + 1;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop old trigger and create new one
DROP TRIGGER IF EXISTS update_user_credentials_updated_at ON user_credentials;
CREATE TRIGGER update_user_credentials_timestamps 
    BEFORE UPDATE ON user_credentials 
    FOR EACH ROW 
    EXECUTE FUNCTION update_credential_timestamps();
