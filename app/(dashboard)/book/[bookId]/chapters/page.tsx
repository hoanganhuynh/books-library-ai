import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ChapterFlipbook } from '@/components/book/ChapterFlipbook'

export default async function ChaptersPage({ params }: { params: { bookId: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: book } = await supabase
    .from('books')
    .select('title')
    .eq('id', params.bookId)
    .eq('user_id', user!.id)
    .single()

  if (!book) notFound()

  const { data: chapters } = await supabase
    .from('chapters')
    .select('*')
    .eq('book_id', params.bookId)
    .order('chapter_number')

  return (
    <div className="space-y-6">
      <Link href={`/book/${params.bookId}`} className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="w-4 h-4" />
        Về trang sách
      </Link>

      <h1 className="text-2xl font-bold text-stone-900 font-[family-name:var(--font-lora)]">{book.title}</h1>

      {chapters && chapters.length > 0 ? (
        <ChapterFlipbook chapters={chapters} />
      ) : (
        <div className="text-center py-20">
          <p className="text-gray-500">Chương sách chưa sẵn sàng.</p>
        </div>
      )}
    </div>
  )
}
