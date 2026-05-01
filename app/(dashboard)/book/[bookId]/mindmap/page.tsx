import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { MindmapView } from '@/components/book/MindmapView'
import { GenerateMindmapButton } from '@/components/book/GenerateMindmapButton'

export default async function MindmapPage({ params }: { params: { bookId: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: book } = await supabase
    .from('books')
    .select('title')
    .eq('id', params.bookId)
    .eq('user_id', user!.id)
    .single()

  if (!book) notFound()

  const { data: mindmap } = await supabase
    .from('mindmaps')
    .select('*')
    .eq('book_id', params.bookId)
    .single()

  return (
    <div className="space-y-4">
      <Link href={`/book/${params.bookId}`} className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft className="w-4 h-4" />
        Về trang sách
      </Link>

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-stone-900 font-[family-name:var(--font-lora)]">{book.title} — Mindmap</h1>
        <GenerateMindmapButton bookId={params.bookId} hasMindmap={!!mindmap} />
      </div>

      {mindmap ? (
        <MindmapView nodes={mindmap.nodes} edges={mindmap.edges} />
      ) : (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-dashed border-stone-300">
          <p className="text-stone-500 mb-2">Chưa có mindmap cho sách này.</p>
          <p className="text-sm text-stone-400">Nhấn &quot;Tạo Mindmap&quot; để AI phân tích và tạo sơ đồ tư duy.</p>
        </div>
      )}
    </div>
  )
}
