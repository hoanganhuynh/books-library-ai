import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ArrowLeft, BookOpen, Users, Tag, BookMarked } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { AudioPlayer } from '@/components/book/AudioPlayer'

export default async function SummaryPage({ params }: { params: { bookId: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: book } = await supabase
    .from('books')
    .select('title, author')
    .eq('id', params.bookId)
    .eq('user_id', user!.id)
    .single()

  if (!book) notFound()

  const { data: summary } = await supabase
    .from('book_summaries')
    .select('*')
    .eq('book_id', params.bookId)
    .single()

  if (!summary) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">Tóm tắt chưa sẵn sàng. Vui lòng đợi AI xử lý xong.</p>
      </div>
    )
  }

  const bookInfo = summary.book_info
  const similarBooks = summary.similar_books || []

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <Link href={`/book/${params.bookId}`} className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="w-4 h-4" />
        Về trang sách
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-stone-900 mb-1 font-[family-name:var(--font-lora)]">{book.title}</h1>
        {book.author && <p className="text-stone-500">{book.author}</p>}
      </div>

      {/* Full summary */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          Tóm tắt toàn bộ
        </h2>
        {summary.full_summary && (
          <div className="mb-4">
            <AudioPlayer text={summary.full_summary} label="Nghe tóm tắt" />
          </div>
        )}
        <div className="prose prose-gray max-w-none">
          {summary.full_summary?.split('\n').map((para: string, i: number) => (
            para.trim() ? <p key={i} className="text-stone-700 leading-relaxed mb-3">{para}</p> : null
          ))}
        </div>
      </Card>

      {/* Book info */}
      {bookInfo && (
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-semibold text-stone-900 flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-indigo-600" />
            Thông tin sách
          </h2>

          {bookInfo.author_bio && (
            <div>
              <p className="text-sm font-medium text-stone-700 mb-1">Về tác giả</p>
              <p className="text-sm text-stone-600">{bookInfo.author_bio}</p>
            </div>
          )}

          <Separator />

          <div className="grid grid-cols-2 gap-4 text-sm">
            {bookInfo.genre && (
              <div>
                <p className="text-gray-500 text-xs mb-1">Thể loại</p>
                <Badge variant="secondary">{bookInfo.genre}</Badge>
              </div>
            )}
            {bookInfo.target_audience && (
              <div>
                <p className="text-gray-500 text-xs mb-1">Độc giả phù hợp</p>
                <p className="text-stone-700">{bookInfo.target_audience}</p>
              </div>
            )}
          </div>

          {bookInfo.key_themes?.length > 0 && (
            <div>
              <p className="text-sm font-medium text-stone-700 mb-2 flex items-center gap-1">
                <Tag className="w-4 h-4" />
                Chủ đề chính
              </p>
              <div className="flex flex-wrap gap-2">
                {bookInfo.key_themes.map((theme: string) => (
                  <Badge key={theme} variant="outline">{theme}</Badge>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Similar books */}
      {similarBooks.length > 0 && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-stone-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            Sách tương tự
          </h2>
          <div className="space-y-3">
            {similarBooks.map((sb: { title: string; author: string; reason: string }, i: number) => (
              <div key={i} className="flex gap-3 p-3 bg-stone-50 rounded-xl">
                <div className="w-8 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold text-indigo-600">
                  {i + 1}
                </div>
                <div>
                  <p className="text-sm font-medium text-stone-900">{sb.title}</p>
                  <p className="text-xs text-stone-500">{sb.author}</p>
                  <p className="text-xs text-stone-400 mt-1">{sb.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
