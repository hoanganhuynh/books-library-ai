import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { BookOpen, Plus } from 'lucide-react'
import { BookGrid } from '@/components/book/BookGrid'
import type { Book } from '@/types'

export default async function LibraryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: books } = await supabase
    .from('books')
    .select('*')
    .eq('user_id', user!.id)
    .order('created_at', { ascending: false })

  const { data: progress } = await supabase
    .from('reading_progress')
    .select('book_id, status')
    .eq('user_id', user!.id)

  const progressMap = new Map(progress?.map(p => [p.book_id, p.status]) || [])

  const doneBooks = books?.filter(b => b.status === 'done') || []
  const processingBooks = books?.filter(b => b.status === 'processing' || b.status === 'pending') || []

  const currentlyReading = doneBooks.filter(b => progressMap.get(b.id) === 'reading')
  const finished = doneBooks.filter(b => progressMap.get(b.id) === 'finished')
  const unstarted = doneBooks.filter(b => !progressMap.has(b.id))

  const sections = [
    { label: 'Đang đọc', books: currentlyReading, emoji: '📖' },
    { label: 'Chưa bắt đầu', books: unstarted, emoji: '📚' },
    { label: 'Đã hoàn thành', books: finished, emoji: '✅' },
    { label: 'Đang xử lý', books: processingBooks, emoji: '⏳' },
  ].filter(s => s.books.length > 0)

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-stone-900 font-[family-name:var(--font-lora)]">Tủ sách</h1>
          <p className="text-stone-500 mt-1">{books?.length || 0} cuốn sách</p>
        </div>
        <Link
          href="/dashboard"
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-indigo-200"
        >
          <Plus className="w-4 h-4" />
          Thêm sách
        </Link>
      </div>

      {/* Empty state */}
      {(!books || books.length === 0) && (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center mb-4">
            <BookOpen className="w-10 h-10 text-indigo-400" />
          </div>
          <h3 className="text-lg font-semibold text-stone-900 mb-2">Tủ sách trống</h3>
          <p className="text-stone-500 text-sm mb-6">Upload sách đầu tiên để bắt đầu hành trình đọc sách</p>
          <Link href="/dashboard" className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors">
            Thêm sách ngay
          </Link>
        </div>
      )}

      {/* Shelf sections */}
      {sections.map(({ label, books: sectionBooks, emoji }) => (
        <section key={label}>
          <div className="flex items-center gap-2 mb-5">
            <span className="text-xl">{emoji}</span>
            <h2 className="text-lg font-semibold text-stone-900">{label}</h2>
            <span className="text-sm text-stone-400 ml-1">({sectionBooks.length})</span>
          </div>
          {/* Shelf line */}
          <div className="relative">
            <BookGrid books={sectionBooks as Book[]} />
            <div className="absolute -bottom-3 left-0 right-0 h-3 bg-gradient-to-b from-stone-200 to-stone-300 rounded-b-lg opacity-30" />
          </div>
        </section>
      ))}
    </div>
  )
}
