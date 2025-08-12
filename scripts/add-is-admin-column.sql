-- Add is_admin column to split_group_members table
ALTER TABLE split_group_members 
ADD COLUMN is_admin BOOLEAN DEFAULT FALSE;

-- Update existing records to set the creator as admin
UPDATE split_group_members 
SET is_admin = TRUE 
WHERE user_id IN (
  SELECT created_by 
  FROM split_groups 
  WHERE split_groups.id = split_group_members.group_id
);
