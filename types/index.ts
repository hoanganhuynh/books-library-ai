export type BookStatus = 'pending' | 'processing' | 'done' | 'error'
export type BookSource = 'upload' | 'search' | 'youtube'
export type FileType = 'pdf' | 'epub' | 'docx' | 'txt' | 'youtube'
export type ReadingStatus = 'reading' | 'finished' | 'paused'
export type MessageRole = 'user' | 'assistant'

export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface Book {
  id: string
  user_id: string
  title: string
  author: string | null
  cover_url: string | null
  description: string | null
  source: BookSource
  file_url: string | null
  file_type: FileType | null
  total_pages: number | null
  total_chapters: number | null
  language: string
  tags: string[]
  status: BookStatus
  created_at: string
  updated_at: string
}

export interface BookSummary {
  id: string
  book_id: string
  full_summary: string | null
  audio_url: string | null
  book_info: BookInfo | null
  similar_books: SimilarBook[] | null
  created_at: string
}

export interface BookInfo {
  author_bio: string
  publish_info: string
  genre: string
  target_audience: string
  key_themes: string[]
}

export interface SimilarBook {
  title: string
  author: string
  reason: string
}

export interface Chapter {
  id: string
  book_id: string
  chapter_number: number
  title: string
  summary: string | null
  lessons: string | null
  review: string | null
  examples: string | null
  audio_url: string | null
  created_at: string
}

export interface Mindmap {
  id: string
  book_id: string
  nodes: MindmapNode[]
  edges: MindmapEdge[]
  created_at: string
}

export interface MindmapNode {
  id: string
  data: { label: string }
  position: { x: number; y: number }
  type?: string
}

export interface MindmapEdge {
  id: string
  source: string
  target: string
}

export interface ChatMessage {
  id: string
  book_id: string
  user_id: string
  role: MessageRole
  content: string
  created_at: string
}

export interface Highlight {
  id: string
  book_id: string
  user_id: string
  chapter_id: string | null
  text: string
  note: string | null
  color: string
  created_at: string
}

export interface ReadingProgress {
  id: string
  user_id: string
  book_id: string
  current_chapter: number
  progress_percent: number
  status: ReadingStatus
  started_at: string
  finished_at: string | null
  updated_at: string
}

export interface ParsedBook {
  title: string
  chapters: ParsedChapter[]
}

export interface ParsedChapter {
  number: number
  title: string
  content: string
}
