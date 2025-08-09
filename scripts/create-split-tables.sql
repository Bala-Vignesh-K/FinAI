-- Create tables for group-based expense splits without altering existing tables

-- 1) Groups a user can belong to
create table if not exists public.split_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamp with time zone default now()
);

-- 2) Group membership
create table if not exists public.split_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.split_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text default 'member', -- member | admin
  created_at timestamp with time zone default now(),
  unique (group_id, user_id)
);

-- 3) A split event (optionally linked to an expense)
create table if not exists public.splits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.split_groups(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  expense_id uuid, -- optional link to expenses.id
  description text not null,
  amount numeric(12,2) not null check (amount >= 0),
  date date not null,
  paid_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamp with time zone default now()
);

-- 4) Per-user share lines for a split
-- share_type indicates how share_value was interpreted at creation time.
-- amount stores the resolved final amount owed by that user for this split.
create table if not exists public.split_shares (
  id uuid primary key default gen_random_uuid(),
  split_id uuid not null references public.splits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  share_type text not null check (share_type in ('equal','percentage','amount','shares')),
  share_value numeric(12,4) not null,
  amount numeric(12,2) not null,
  created_at timestamp with time zone default now()
);

-- Helpful indexes
create index if not exists idx_split_group_members_group_id on public.split_group_members(group_id);
create index if not exists idx_splits_group_id on public.splits(group_id);
create index if not exists idx_split_shares_split_id on public.split_shares(split_id);

-- Basic RLS setup (you can refine these as needed in your Supabase dashboard)
alter table public.split_groups enable row level security;
alter table public.split_group_members enable row level security;
alter table public.splits enable row level security;
alter table public.split_shares enable row level security;

-- Policies: group visibility for members; creation by authenticated users
do $$
begin
  -- split_groups
  if not exists (select 1 from pg_policies where tablename = 'split_groups' and policyname = 'Members can view groups') then
    create policy "Members can view groups" on public.split_groups
      for select
      using (exists (select 1 from public.split_group_members m where m.group_id = split_groups.id and m.user_id = auth.uid()));
  end if;

  if not exists (select 1 from pg_policies where tablename = 'split_groups' and policyname = 'Users can create groups') then
    create policy "Users can create groups" on public.split_groups
      for insert
      with check (created_by = auth.uid());
  end if;

  -- split_group_members
  if not exists (select 1 from pg_policies where tablename = 'split_group_members' and policyname = 'Members can view group members') then
    create policy "Members can view group members" on public.split_group_members
      for select
      using (exists (select 1 from public.split_group_members m where m.group_id = split_group_members.group_id and m.user_id = auth.uid()));
  end if;

  if not exists (select 1 from pg_policies where tablename = 'split_group_members' and policyname = 'Group admins can add members') then
    create policy "Group admins can add members" on public.split_group_members
      for insert
      with check (
        exists (
          select 1 from public.split_group_members m
          where m.group_id = split_group_members.group_id and m.user_id = auth.uid() and m.role in ('admin')
        )
      );
  end if;

  -- splits
  if not exists (select 1 from pg_policies where tablename = 'splits' and policyname = 'Members can view splits') then
    create policy "Members can view splits" on public.splits
      for select
      using (exists (select 1 from public.split_group_members m where m.group_id = splits.group_id and m.user_id = auth.uid()));
  end if;

  if not exists (select 1 from pg_policies where tablename = 'splits' and policyname = 'Members can create splits') then
    create policy "Members can create splits" on public.splits
      for insert
      with check (exists (select 1 from public.split_group_members m where m.group_id = splits.group_id and m.user_id = auth.uid()));
  end if;

  -- split_shares
  if not exists (select 1 from pg_policies where tablename = 'split_shares' and policyname = 'Members can view split shares') then
    create policy "Members can view split shares" on public.split_shares
      for select
      using (exists (
        select 1 from public.splits s
        join public.split_group_members m on m.group_id = s.group_id and m.user_id = auth.uid()
        where s.id = split_shares.split_id
      ));
  end if;

  if not exists (select 1 from pg_policies where tablename = 'split_shares' and policyname = 'Members can create split shares') then
    create policy "Members can create split shares" on public.split_shares
      for insert
      with check (exists (
        select 1 from public.splits s
        join public.split_group_members m on m.group_id = s.group_id and m.user_id = auth.uid()
        where s.id = split_shares.split_id
      ));
  end if;
end $$;
