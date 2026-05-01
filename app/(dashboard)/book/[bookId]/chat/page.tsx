import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ChatWithBook } from '@/components/book/ChatWithBook'

export default async function ChatPage({ params }: { params: { bookId: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: book } = await supabase
    .from('books')
    .select('title')
    .eq('id', params.bookId)
    .eq('user_id', user!.id)
    .single()

  if (!book) notFound()

  const { data: history } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('book_id', params.bookId)
    .eq('user_id', user!.id)
    .order('created_at')
    .limit(50)

  return (
    <div className="max-w-3xl mx-auto space-y-4 h-[calc(100vh-10rem)] flex flex-col">
      <Link href={`/book/${params.bookId}`} className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900 flex-shrink-0">
        <ArrowLeft className="w-4 h-4" />
        Về trang sách
      </Link>

      <h1 className="text-xl font-bold text-stone-900 flex-shrink-0 font-[family-name:var(--font-lora)]">
        Chat với &quot;{book.title}&quot;
      </h1>

      <ChatWithBook
        bookId={params.bookId}
        initialMessages={history || []}
      />
    </div>
  )
}
