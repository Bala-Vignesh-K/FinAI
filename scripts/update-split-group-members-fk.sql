-- Drop the existing foreign key constraint that references auth.users
ALTER TABLE split_group_members 
DROP CONSTRAINT IF EXISTS split_group_members_user_id_fkey;

ALTER TABLE split_group_members 
DROP CONSTRAINT IF EXISTS split_group_members_user_id_fkey1;

-- Add new foreign key constraint that references user_profiles(user_id)
ALTER TABLE split_group_members 
ADD CONSTRAINT split_group_members_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES user_profiles(user_id) ON DELETE CASCADE;

-- Also update the added_by foreign key to reference user_profiles(user_id)
ALTER TABLE split_group_members 
DROP CONSTRAINT IF EXISTS split_group_members_added_by_fkey;

ALTER TABLE split_group_members 
ADD CONSTRAINT split_group_members_added_by_fkey 
FOREIGN KEY (added_by) REFERENCES user_profiles(user_id) ON DELETE CASCADE;
