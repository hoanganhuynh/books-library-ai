-- Profiles (auto-created from Supabase Auth)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Books
CREATE TABLE IF NOT EXISTS books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  author TEXT,
  cover_url TEXT,
  description TEXT,
  source TEXT DEFAULT 'upload',
  file_url TEXT,
  file_type TEXT,
  total_pages INTEGER,
  total_chapters INTEGER,
  language TEXT DEFAULT 'vi',
  tags TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Book summaries
CREATE TABLE IF NOT EXISTS book_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID REFERENCES books(id) ON DELETE CASCADE UNIQUE,
  full_summary TEXT,
  audio_url TEXT,
  book_info JSONB,
  similar_books JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chapters
CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID REFERENCES books(id) ON DELETE CASCADE,
  chapter_number INTEGER,
  title TEXT,
  content TEXT,
  summary TEXT,
  lessons TEXT,
  review TEXT,
  examples TEXT,
  audio_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mindmaps
CREATE TABLE IF NOT EXISTS mindmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID REFERENCES books(id) ON DELETE CASCADE UNIQUE,
  nodes JSONB DEFAULT '[]',
  edges JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Highlights
CREATE TABLE IF NOT EXISTS highlights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID REFERENCES books(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  chapter_id UUID REFERENCES chapters(id),
  text TEXT NOT NULL,
  note TEXT,
  color TEXT DEFAULT 'yellow',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reading progress
CREATE TABLE IF NOT EXISTS reading_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  book_id UUID REFERENCES books(id) ON DELETE CASCADE,
  current_chapter INTEGER DEFAULT 0,
  progress_percent FLOAT DEFAULT 0,
  status TEXT DEFAULT 'reading',
  started_at TIMESTAMPTZ DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, book_id)
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update books.updated_at automatically
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS books_updated_at ON books;
CREATE TRIGGER books_updated_at BEFORE UPDATE ON books
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE mindmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_progress ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Books
CREATE POLICY "Users own their books" ON books FOR ALL USING (auth.uid() = user_id);

-- Book summaries
CREATE POLICY "Users see summaries of their books" ON book_summaries FOR ALL USING (
  EXISTS (SELECT 1 FROM books WHERE books.id = book_summaries.book_id AND books.user_id = auth.uid())
);

-- Chapters
CREATE POLICY "Users see chapters of their books" ON chapters FOR ALL USING (
  EXISTS (SELECT 1 FROM books WHERE books.id = chapters.book_id AND books.user_id = auth.uid())
);

-- Mindmaps
CREATE POLICY "Users see mindmaps of their books" ON mindmaps FOR ALL USING (
  EXISTS (SELECT 1 FROM books WHERE books.id = mindmaps.book_id AND books.user_id = auth.uid())
);

-- Chat messages
CREATE POLICY "Users own their chat messages" ON chat_messages FOR ALL USING (auth.uid() = user_id);

-- Highlights
CREATE POLICY "Users own their highlights" ON highlights FOR ALL USING (auth.uid() = user_id);

-- Reading progress
CREATE POLICY "Users own their reading progress" ON reading_progress FOR ALL USING (auth.uid() = user_id);

-- Storage bucket for books (run in Supabase dashboard)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('books', 'books', false);
-- CREATE POLICY "Users can upload their books" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'books' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "Users can read their books" ON storage.objects FOR SELECT USING (bucket_id = 'books' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "Users can delete their books" ON storage.objects FOR DELETE USING (bucket_id = 'books' AND auth.uid()::text = (storage.foldername(name))[1]);
