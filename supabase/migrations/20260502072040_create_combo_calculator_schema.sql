/*
  # Combo Calculator Schema

  ## Tables
  - `ingredients`: All supply items (canastillas, vasos, etc.)
  - `combos`: Named combos with a list of ingredient quantities
  - `combo_ingredients`: Junction table linking combos to ingredients with quantities
  - `daily_sessions`: Represents a cashier's day/session
  - `session_combo_sales`: Records how many of each combo were sold in a session
  - `session_individual_sales`: Records individual ingredient sales in a session

  ## Security
  - RLS enabled on all tables
  - Public read/write allowed (no auth required for this single-operator app)
*/

-- Ingredients table
CREATE TABLE IF NOT EXISTS ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  unit text NOT NULL DEFAULT 'unidad',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ingredients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read ingredients"
  ON ingredients FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can insert ingredients"
  ON ingredients FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public can update ingredients"
  ON ingredients FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete ingredients"
  ON ingredients FOR DELETE
  TO anon, authenticated
  USING (true);

-- Combos table
CREATE TABLE IF NOT EXISTS combos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE combos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read combos"
  ON combos FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can insert combos"
  ON combos FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public can update combos"
  ON combos FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete combos"
  ON combos FOR DELETE
  TO anon, authenticated
  USING (true);

-- Combo ingredients junction table
CREATE TABLE IF NOT EXISTS combo_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  combo_id uuid NOT NULL REFERENCES combos(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity numeric NOT NULL DEFAULT 1,
  UNIQUE(combo_id, ingredient_id)
);

ALTER TABLE combo_ingredients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read combo_ingredients"
  ON combo_ingredients FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can insert combo_ingredients"
  ON combo_ingredients FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public can update combo_ingredients"
  ON combo_ingredients FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete combo_ingredients"
  ON combo_ingredients FOR DELETE
  TO anon, authenticated
  USING (true);

-- Daily sessions
CREATE TABLE IF NOT EXISTS daily_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  cashier_name text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE daily_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read daily_sessions"
  ON daily_sessions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can insert daily_sessions"
  ON daily_sessions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public can update daily_sessions"
  ON daily_sessions FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete daily_sessions"
  ON daily_sessions FOR DELETE
  TO anon, authenticated
  USING (true);

-- Combo sales per session
CREATE TABLE IF NOT EXISTS session_combo_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES daily_sessions(id) ON DELETE CASCADE,
  combo_id uuid NOT NULL REFERENCES combos(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0,
  UNIQUE(session_id, combo_id)
);

ALTER TABLE session_combo_sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read session_combo_sales"
  ON session_combo_sales FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can insert session_combo_sales"
  ON session_combo_sales FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public can update session_combo_sales"
  ON session_combo_sales FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete session_combo_sales"
  ON session_combo_sales FOR DELETE
  TO anon, authenticated
  USING (true);

-- Individual ingredient sales per session
CREATE TABLE IF NOT EXISTS session_individual_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES daily_sessions(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  quantity numeric NOT NULL DEFAULT 0,
  UNIQUE(session_id, ingredient_id)
);

ALTER TABLE session_individual_sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read session_individual_sales"
  ON session_individual_sales FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can insert session_individual_sales"
  ON session_individual_sales FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Public can update session_individual_sales"
  ON session_individual_sales FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete session_individual_sales"
  ON session_individual_sales FOR DELETE
  TO anon, authenticated
  USING (true);
