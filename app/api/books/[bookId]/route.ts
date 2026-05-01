import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// DELETE /api/books/[bookId]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { bookId: string } }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify ownership
  const { data: book } = await supabase
    .from('books')
    .select('id, cover_url, file_url, source')
    .eq('id', params.bookId)
    .eq('user_id', user.id)
    .single()

  if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Delete related records (order matters for FK constraints)
  await supabase.from('chat_messages').delete().eq('book_id', book.id)
  await supabase.from('reading_progress').delete().eq('book_id', book.id)
  await supabase.from('book_chapters').delete().eq('book_id', book.id)
  await supabase.from('book_summaries').delete().eq('book_id', book.id)
  // book_mindmaps may or may not exist — ignore errors
  await supabase.from('book_mindmaps').delete().eq('book_id', book.id)

  // Delete main book record
  const { error } = await supabase.from('books').delete().eq('id', book.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Clean up Supabase Storage cover (if stored there)
  if (book.cover_url) {
    try {
      const url = new URL(book.cover_url)
      if (url.hostname.includes('supabase')) {
        const match = url.pathname.match(/\/storage\/v1\/object\/public\/books\/(.+)/)
        if (match) {
          await supabase.storage.from('books').remove([decodeURIComponent(match[1])])
        }
      }
    } catch { /* ignore storage cleanup errors */ }
  }

  // Clean up uploaded file from storage (for upload source)
  if (book.source === 'upload' && book.file_url) {
    try {
      const url = new URL(book.file_url)
      if (url.hostname.includes('supabase')) {
        const match = url.pathname.match(/\/storage\/v1\/object\/public\/books\/(.+)/)
        if (match) {
          await supabase.storage.from('books').remove([decodeURIComponent(match[1])])
        }
      }
    } catch { /* ignore */ }
  }

  return NextResponse.json({ success: true })
}
