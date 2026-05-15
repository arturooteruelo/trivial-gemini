-- 1. Create Games table to store session progress
CREATE TABLE games (
  id uuid default uuid_generate_v4() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  players_state jsonb not null,
  turn_index integer default 0,
  options_state jsonb,
  is_finished boolean default false
);

-- 2. Add avatar_url and ensure coins exists in players table
-- (Running these as ALTER just in case they aren't in the original schema file)
ALTER TABLE players ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE players ADD COLUMN IF NOT EXISTS coins integer default 0;

-- 3. Enable RLS for games
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable all access for authenticated users" ON games FOR ALL TO authenticated USING (true);

-- 4. Create storage bucket for avatars if it doesn't exist
-- (This usually needs to be done via dashboard or a specific vault command)

-- 5. Cleanup: Remove redundant session-specific data from master players table
-- Now that these are stored in games.players_state
ALTER TABLE players DROP COLUMN IF EXISTS wedges;
ALTER TABLE players DROP COLUMN IF EXISTS position;
