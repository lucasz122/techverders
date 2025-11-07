/*
  # TechVerdeRS Database Schema

  ## Overview
  Este schema cria todas as tabelas necessárias para o aplicativo TechVerdeRS,
  incluindo usuários, pontos de coleta, descartes, conquistas e campanhas educativas.

  ## Novas Tabelas

  ### 1. `profiles`
  Perfis de usuários com informações de gamificação
  - `id` (uuid, FK para auth.users)
  - `email` (text)
  - `full_name` (text)
  - `avatar_url` (text)
  - `points` (integer) - pontos acumulados
  - `total_discards` (integer) - total de descartes realizados
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `collection_points`
  Pontos de coleta de lixo eletrônico no RS
  - `id` (uuid, PK)
  - `name` (text) - nome do local
  - `address` (text)
  - `city` (text)
  - `state` (text) - sempre "RS"
  - `latitude` (numeric)
  - `longitude` (numeric)
  - `accepted_types` (text[]) - tipos de e-lixo aceitos
  - `hours` (text) - horário de funcionamento
  - `phone` (text)
  - `is_active` (boolean)
  - `created_at` (timestamptz)

  ### 3. `discards`
  Registro de descartes realizados pelos usuários
  - `id` (uuid, PK)
  - `user_id` (uuid, FK para profiles)
  - `collection_point_id` (uuid, FK para collection_points)
  - `waste_type` (text) - tipo de resíduo descartado
  - `estimated_weight` (numeric) - peso estimado em kg
  - `points_earned` (integer)
  - `created_at` (timestamptz)

  ### 4. `achievements`
  Conquistas/selos disponíveis no sistema
  - `id` (uuid, PK)
  - `name` (text)
  - `description` (text)
  - `icon` (text)
  - `points_required` (integer)
  - `discards_required` (integer)
  - `created_at` (timestamptz)

  ### 5. `user_achievements`
  Conquistas desbloqueadas pelos usuários
  - `id` (uuid, PK)
  - `user_id` (uuid, FK para profiles)
  - `achievement_id` (uuid, FK para achievements)
  - `unlocked_at` (timestamptz)

  ### 6. `campaigns`
  Campanhas educativas e dicas
  - `id` (uuid, PK)
  - `title` (text)
  - `content` (text)
  - `image_url` (text)
  - `category` (text) - "tip", "campaign", "video", "quiz"
  - `is_active` (boolean)
  - `created_at` (timestamptz)

  ### 7. `environmental_stats`
  Estatísticas agregadas de impacto ambiental
  - `id` (uuid, PK)
  - `date` (date)
  - `total_weight` (numeric) - peso total reciclado em kg
  - `co2_avoided` (numeric) - CO2 evitado em kg
  - `total_discards` (integer)
  - `active_users` (integer)
  - `updated_at` (timestamptz)

  ## Segurança (RLS)
  - Todas as tabelas têm RLS habilitado
  - Usuários autenticados podem ler seus próprios dados
  - Apenas usuários autenticados podem criar descartes
  - Pontos de coleta e campanhas são públicos para leitura
  - Estatísticas são públicas para leitura
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  points integer DEFAULT 0,
  total_discards integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create collection_points table
CREATE TABLE IF NOT EXISTS collection_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  state text DEFAULT 'RS',
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  accepted_types text[] DEFAULT ARRAY[]::text[],
  hours text DEFAULT '08:00 - 18:00',
  phone text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE collection_points ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active collection points"
  ON collection_points FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Create discards table
CREATE TABLE IF NOT EXISTS discards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  collection_point_id uuid REFERENCES collection_points(id) ON DELETE SET NULL,
  waste_type text NOT NULL,
  estimated_weight numeric DEFAULT 0,
  points_earned integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE discards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own discards"
  ON discards FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own discards"
  ON discards FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create achievements table
CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL,
  icon text DEFAULT '🏆',
  points_required integer DEFAULT 0,
  discards_required integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view achievements"
  ON achievements FOR SELECT
  TO authenticated
  USING (true);

-- Create user_achievements table
CREATE TABLE IF NOT EXISTS user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  achievement_id uuid REFERENCES achievements(id) ON DELETE CASCADE NOT NULL,
  unlocked_at timestamptz DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own achievements"
  ON user_achievements FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own achievements"
  ON user_achievements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  image_url text,
  category text DEFAULT 'tip',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active campaigns"
  ON campaigns FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Create environmental_stats table
CREATE TABLE IF NOT EXISTS environmental_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date UNIQUE NOT NULL DEFAULT CURRENT_DATE,
  total_weight numeric DEFAULT 0,
  co2_avoided numeric DEFAULT 0,
  total_discards integer DEFAULT 0,
  active_users integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE environmental_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view environmental stats"
  ON environmental_stats FOR SELECT
  TO authenticated
  USING (true);

-- Insert sample collection points in RS
INSERT INTO collection_points (name, address, city, latitude, longitude, accepted_types, hours, phone) VALUES
  ('EcoTech Porto Alegre Centro', 'Av. Borges de Medeiros, 261 - Centro Histórico', 'Porto Alegre', -30.0346, -51.2177, ARRAY['celulares', 'computadores', 'tablets', 'baterias', 'cabos'], '08:00 - 18:00', '(51) 3333-1111'),
  ('Recicla Tech Caxias', 'Rua Sinimbu, 1567 - Centro', 'Caxias do Sul', -29.1634, -51.1797, ARRAY['celulares', 'notebooks', 'impressoras', 'monitores'], '09:00 - 17:00', '(54) 3333-2222'),
  ('GreenPoint Santa Maria', 'Av. Rio Branco, 1234 - Centro', 'Santa Maria', -29.6868, -53.8149, ARRAY['celulares', 'computadores', 'tablets', 'pilhas'], '08:00 - 18:00', '(55) 3333-3333'),
  ('TechVerde Pelotas', 'Rua Andrade Neves, 890 - Centro', 'Pelotas', -31.7654, -52.3376, ARRAY['celulares', 'eletrodomésticos', 'cabos', 'baterias'], '08:30 - 17:30', '(53) 3333-4444'),
  ('EcoPoint Passo Fundo', 'Av. Brasil, 456 - Centro', 'Passo Fundo', -28.2620, -52.4083, ARRAY['celulares', 'computadores', 'tablets', 'impressoras'], '09:00 - 18:00', '(54) 3333-5555')
ON CONFLICT DO NOTHING;

-- Insert sample achievements
INSERT INTO achievements (name, description, icon, points_required, discards_required) VALUES
  ('Primeiro Passo', 'Realizou seu primeiro descarte consciente', '🌱', 0, 1),
  ('Reciclador Gaúcho', 'Acumulou 100 pontos reciclando', '🏅', 100, 0),
  ('TechVerde Master', 'Realizou 10 descartes de e-lixo', '🏆', 0, 10),
  ('Guardião Ambiental', 'Acumulou 500 pontos', '🛡️', 500, 0),
  ('Eco Campeão RS', 'Realizou 50 descartes', '👑', 0, 50)
ON CONFLICT DO NOTHING;

-- Insert sample campaigns
INSERT INTO campaigns (title, content, image_url, category, is_active) VALUES
  ('O que é lixo eletrônico?', 'Lixo eletrônico (e-waste) inclui celulares, computadores, tablets e outros dispositivos que contêm metais pesados como chumbo e mercúrio. O descarte incorreto contamina o solo e a água.', 'https://images.pexels.com/photos/4483610/pexels-photo-4483610.jpeg', 'tip', true),
  ('Por que reciclar e-lixo?', 'Cada tonelada de e-lixo reciclado evita a emissão de até 2 toneladas de CO₂ e recupera metais preciosos como ouro, prata e cobre que podem ser reutilizados.', 'https://images.pexels.com/photos/9324344/pexels-photo-9324344.jpeg', 'tip', true),
  ('Campanha: Junho Verde RS', 'Durante todo o mês de junho, dobre seus pontos em cada descarte! Participe e ajude o Rio Grande do Sul a ser mais sustentável. #DescarteCertoRS', 'https://images.pexels.com/photos/2990644/pexels-photo-2990644.jpeg', 'campaign', true),
  ('Dica: Prepare seu aparelho', 'Antes de descartar, remova dados pessoais, retire cartões SIM e memorias, e embale bem pilhas e baterias separadamente.', 'https://images.pexels.com/photos/147408/pexels-photo-147408.jpeg', 'tip', true)
ON CONFLICT DO NOTHING;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_discards_user_id ON discards(user_id);
CREATE INDEX IF NOT EXISTS idx_discards_created_at ON discards(created_at);
CREATE INDEX IF NOT EXISTS idx_collection_points_city ON collection_points(city);
CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON user_achievements(user_id);