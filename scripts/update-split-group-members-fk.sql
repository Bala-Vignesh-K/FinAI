-- Drop the existing foreign key constraint (try both possible names)
ALTER TABLE split_group_members DROP CONSTRAINT IF EXISTS split_group_members_user_id_fkey;
ALTER TABLE split_group_members DROP CONSTRAINT IF EXISTS split_group_members_user_id_fkey1;

-- Add the new foreign key constraint referencing user_profiles
ALTER TABLE split_group_members 
ADD CONSTRAINT split_group_members_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE;
