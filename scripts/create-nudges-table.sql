CREATE TABLE IF NOT EXISTS public.nudges (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    headline text NOT NULL,
    sub_copy text NOT NULL,
    cta_text character varying(255) NOT NULL,
    cta_link character varying(255) NOT NULL,
    emoji character varying(10),
    type character varying(50) NOT NULL,
    is_read boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT nudges_pkey PRIMARY KEY (id),
    CONSTRAINT nudges_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users (id) ON DELETE CASCADE
);

COMMENT ON TABLE public.nudges IS 'Stores personalized nudges and notifications for users.';
COMMENT ON COLUMN public.nudges.type IS 'Category of the nudge, e.g., overspending, goal_progress.';

ALTER TABLE public.nudges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for own nudges" ON public.nudges
AS PERMISSIVE FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Enable update access for own nudges" ON public.nudges
AS PERMISSIVE FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
