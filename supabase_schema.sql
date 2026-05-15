-- Run this in your Supabase SQL Editor

-- 1. Create Admins table
CREATE TABLE admins (
  id uuid default uuid_generate_v4() primary key,
  email text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Insert authorized emails
INSERT INTO admins (email) VALUES 
('jgvillalbagomez@gmail.com'),
('elenaperezlinares@gmail.com'),
('villalbacaceresjuan@gmail.com'),
('angeladomezd54@gmail.com');

-- 2. Create Players table
CREATE TABLE players (
  id integer primary key,
  name text not null,
  color text not null,
  coins integer default 0,
  correct_answers integer default 0,
  wrong_answers integer default 0,
  difficulty text default 'adult',
  avatar_url text
);

-- Enable Row Level Security (optional but recommended)
-- For simplicity in a family app, we can just allow all authenticated operations if we want,
-- but we will enforce auth in the frontend.
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable read access for all authenticated users" ON players FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable insert access for all authenticated users" ON players FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Enable update access for all authenticated users" ON players FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Enable delete access for all authenticated users" ON players FOR DELETE TO authenticated USING (true);

-- 3. Create Options table
CREATE TABLE options (
  id integer primary key default 1,
  options_data jsonb default '{"fail_on_timeout": false, "dev_mode": false, "question_timeout": 60, "wrong_answer_penalty": 0}'::jsonb
);

INSERT INTO options (id, options_data) VALUES (1, '{"fail_on_timeout": false, "dev_mode": false, "question_timeout": 60, "wrong_answer_penalty": 0}'::jsonb);

ALTER TABLE options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable read access for all authenticated users" ON options FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable update access for all authenticated users" ON options FOR UPDATE TO authenticated USING (true);

-- Allow authenticated users to read admins to verify themselves
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Enable read access for all authenticated users" ON admins FOR SELECT TO authenticated USING (true);
