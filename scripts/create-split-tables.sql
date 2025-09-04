-- Create split_groups table
CREATE TABLE IF NOT EXISTS split_groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create split_group_members table
CREATE TABLE IF NOT EXISTS split_group_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES split_groups(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    mobile_number VARCHAR(20),
    user_name VARCHAR(255),
    added_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(group_id, user_id)
);

-- Create split_expenses table
CREATE TABLE IF NOT EXISTS split_expenses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID REFERENCES split_groups(id) ON DELETE CASCADE,
    original_expense_id UUID REFERENCES expenses(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    paid_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    paid_by_name VARCHAR(255),
    expense_date DATE NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create split_expense_participants table
CREATE TABLE IF NOT EXISTS split_expense_participants (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    split_expense_id UUID REFERENCES split_expenses(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    user_name VARCHAR(255),
    amount_owed DECIMAL(10,2) NOT NULL,
    is_settled BOOLEAN DEFAULT FALSE,
    settled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE split_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE split_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE split_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE split_expense_participants ENABLE ROW LEVEL SECURITY;

-- RLS Policies for split_groups
CREATE POLICY "Users can view groups they are members of" ON split_groups
    FOR SELECT USING (
        id IN (
            SELECT group_id FROM split_group_members 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create groups" ON split_groups
    FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Group creators can update their groups" ON split_groups
    FOR UPDATE USING (created_by = auth.uid());

-- RLS Policies for split_group_members
CREATE POLICY "Users can view group members of their groups" ON split_group_members
    FOR SELECT USING (
        group_id IN (
            SELECT group_id FROM split_group_members 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can add members to their groups" ON split_group_members
    FOR INSERT WITH CHECK (
        group_id IN (
            SELECT id FROM split_groups 
            WHERE created_by = auth.uid()
        )
    );

-- RLS Policies for split_expenses
CREATE POLICY "Users can view split expenses from their groups" ON split_expenses
    FOR SELECT USING (
        group_id IN (
            SELECT group_id FROM split_group_members 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create split expenses in their groups" ON split_expenses
    FOR INSERT WITH CHECK (
        group_id IN (
            SELECT group_id FROM split_group_members 
            WHERE user_id = auth.uid()
        )
    );

-- RLS Policies for split_expense_participants
CREATE POLICY "Users can view split participants from their groups" ON split_expense_participants
    FOR SELECT USING (
        split_expense_id IN (
            SELECT id FROM split_expenses 
            WHERE group_id IN (
                SELECT group_id FROM split_group_members 
                WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "Users can create split participants" ON split_expense_participants
    FOR INSERT WITH CHECK (
        split_expense_id IN (
            SELECT id FROM split_expenses 
            WHERE group_id IN (
                SELECT group_id FROM split_group_members 
                WHERE user_id = auth.uid()
            )
        )
    );

CREATE POLICY "Users can update their own split participants" ON split_expense_participants
    FOR UPDATE USING (user_id = auth.uid());
