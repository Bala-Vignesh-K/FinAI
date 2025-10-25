-- Create login_history table for tracking user login activity
CREATE TABLE IF NOT EXISTS public.login_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(user_id) ON DELETE CASCADE,
  login_timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  page_visited TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on user_id for faster queries
CREATE INDEX IF NOT EXISTS idx_login_history_user_id ON public.login_history(user_id);

-- Create index on login_timestamp for time-based queries
CREATE INDEX IF NOT EXISTS idx_login_history_timestamp ON public.login_history(login_timestamp DESC);

-- Enable Row Level Security
ALTER TABLE public.login_history ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to insert their own login records
CREATE POLICY "Users can insert their own login history"
  ON public.login_history
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to view their own login history
CREATE POLICY "Users can view their own login history"
  ON public.login_history
  FOR SELECT
  USING (auth.uid() = user_id);
