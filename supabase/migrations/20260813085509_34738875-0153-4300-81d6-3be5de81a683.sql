-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT,
  country TEXT,
  avatar_url TEXT,
  eco_points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.profiles TO anon;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles readable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(COALESCE(NEW.email,'eco user'), '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- KNOWLEDGE BASE
CREATE TABLE public.kb_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  waste_types TEXT[] NOT NULL DEFAULT '{}',
  materials TEXT[] NOT NULL DEFAULT '{}',
  tools TEXT[] NOT NULL DEFAULT '{}',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  safety TEXT[] NOT NULL DEFAULT '{}',
  common_mistakes TEXT[] NOT NULL DEFAULT '{}',
  final_use TEXT,
  difficulty TEXT NOT NULL DEFAULT 'Easy',
  est_minutes INTEGER NOT NULL DEFAULT 30,
  creativity_score INTEGER NOT NULL DEFAULT 7,
  usefulness_score INTEGER NOT NULL DEFAULT 7,
  waste_reuse_score INTEGER NOT NULL DEFAULT 7,
  source_channel TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.kb_projects TO authenticated, anon;
GRANT ALL ON public.kb_projects TO service_role;
ALTER TABLE public.kb_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "kb readable by everyone" ON public.kb_projects FOR SELECT USING (true);

-- USER PROJECTS
CREATE TABLE public.user_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  detected_materials TEXT[] NOT NULL DEFAULT '{}',
  idea_title TEXT NOT NULL,
  idea JSONB NOT NULL DEFAULT '{}'::jsonb,
  modification TEXT,
  tutorial JSONB,
  status TEXT NOT NULL DEFAULT 'in_progress',
  proof_path TEXT,
  verification JSONB,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  rating INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_projects TO authenticated;
GRANT ALL ON public.user_projects TO service_role;
ALTER TABLE public.user_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own projects" ON public.user_projects FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ECO POINT LEDGER
CREATE TABLE public.eco_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.eco_transactions TO authenticated;
GRANT ALL ON public.eco_transactions TO service_role;
ALTER TABLE public.eco_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own transactions" ON public.eco_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- STORE
CREATE TABLE public.store_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  sponsor TEXT,
  points_cost INTEGER NOT NULL,
  image_url TEXT,
  stock INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.store_items TO authenticated, anon;
GRANT ALL ON public.store_items TO service_role;
ALTER TABLE public.store_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "store readable by everyone" ON public.store_items FOR SELECT USING (true);

CREATE TABLE public.redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.store_items(id),
  points_spent INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.redemptions TO authenticated;
GRANT ALL ON public.redemptions TO service_role;
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own redemptions" ON public.redemptions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- LEADERBOARD
CREATE VIEW public.leaderboard
WITH (security_invoker = true) AS
SELECT p.id, COALESCE(p.display_name, 'Eco Creator') AS display_name, p.country, p.eco_points,
  (SELECT count(*) FROM public.user_projects up WHERE up.user_id = p.id AND up.status = 'completed') AS completed_projects
FROM public.profiles p
ORDER BY p.eco_points DESC;
GRANT SELECT ON public.leaderboard TO authenticated, anon;

-- REDEEM FUNCTION (atomic point spend)
CREATE OR REPLACE FUNCTION public.redeem_item(_item_id UUID)
RETURNS TABLE (remaining_points INTEGER)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _cost INTEGER; _stock INTEGER; _uid UUID := auth.uid(); _pts INTEGER;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT points_cost, stock INTO _cost, _stock FROM store_items WHERE id = _item_id FOR UPDATE;
  IF _cost IS NULL THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF _stock <= 0 THEN RAISE EXCEPTION 'Out of stock'; END IF;
  SELECT eco_points INTO _pts FROM profiles WHERE id = _uid FOR UPDATE;
  IF _pts < _cost THEN RAISE EXCEPTION 'Not enough eco points'; END IF;
  UPDATE profiles SET eco_points = eco_points - _cost WHERE id = _uid;
  UPDATE store_items SET stock = stock - 1 WHERE id = _item_id;
  INSERT INTO redemptions (user_id, item_id, points_spent) VALUES (_uid, _item_id, _cost);
  INSERT INTO eco_transactions (user_id, delta, reason) VALUES (_uid, -_cost, 'Redeemed reward');
  RETURN QUERY SELECT eco_points FROM profiles WHERE id = _uid;
END; $$;
GRANT EXECUTE ON FUNCTION public.redeem_item(UUID) TO authenticated;

-- SEED STORE
INSERT INTO public.store_items (name, description, sponsor, points_cost, stock) VALUES
('Bamboo Toothbrush Set (4)', 'Plastic-free daily care set from our green partner.', 'GreenLeaf Living', 200, 25),
('Reusable Steel Water Bottle', '750ml insulated bottle, saves ~200 plastic bottles a year.', 'HydroEarth', 450, 15),
('Organic Cotton Tote Bag', 'Foldable shopping tote, replaces plastic carry bags.', 'EcoCarry', 300, 30),
('Seed Ball Kit (12 seeds)', 'Grow native plants at home with clay seed balls.', 'TerraSeeds', 150, 40),
('Craft Toolkit for Upcyclers', 'Scissors, glue gun refills, cutter and stencils.', 'MakerMitra', 700, 10),
('Solar Desk Lamp', 'Charges by day, lights your desk by night.', 'SunCell', 1200, 6);
