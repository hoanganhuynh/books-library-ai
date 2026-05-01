import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { uploadCoverBuffer, searchBookCoverUrl, fetchAndStoreCover } from '@/lib/cover'

const MAX_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

// POST /api/books/[bookId]/cover
// Body: multipart with "file" field  OR  JSON { action: 'search' }
export async function POST(
  request: NextRequest,
  { params }: { params: { bookId: string } }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: book } = await supabase
    .from('books')
    .select('id, title, author, cover_url')
    .eq('id', params.bookId)
    .eq('user_id', user.id)
    .single()

  if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const contentType = request.headers.get('content-type') || ''

  // --- Manual file upload ---
  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 })
    if (file.size > MAX_SIZE) return NextResponse.json({ error: 'File quá lớn (tối đa 5MB)' }, { status: 400 })
    if (!ALLOWED_MIME.includes(file.type)) return NextResponse.json({ error: 'Chỉ hỗ trợ JPG, PNG, WebP, GIF' }, { status: 400 })

    const buffer = Buffer.from(await file.arrayBuffer())
    try {
      const coverUrl = await uploadCoverBuffer(buffer, file.type, book.id, user.id, supabase)
      await supabase.from('books').update({ cover_url: coverUrl }).eq('id', book.id)
      return NextResponse.json({ cover_url: coverUrl })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload thất bại'
      console.error('[cover/upload]', msg)
      return NextResponse.json({ error: msg }, { status: 500 })
    }
  }

  // --- Auto-search from internet ---
  if (contentType.includes('application/json')) {
    const body = await request.json()
    if (body.action !== 'search') return NextResponse.json({ error: 'Unknown action' }, { status: 400 })

    const url = await searchBookCoverUrl(book.title, book.author || undefined)
    if (!url) return NextResponse.json({ error: 'Không tìm thấy ảnh bìa' }, { status: 404 })

    const storedUrl = await fetchAndStoreCover(url, book.id, user.id, supabase)
    if (!storedUrl) return NextResponse.json({ error: 'Không tải được ảnh' }, { status: 500 })

    await supabase.from('books').update({ cover_url: storedUrl }).eq('id', book.id)
    return NextResponse.json({ cover_url: storedUrl })
  }

  return NextResponse.json({ error: 'Unsupported content-type' }, { status: 415 })
}
