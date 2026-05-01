import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { parsePDF } from '@/lib/parsers/pdf'
import { parseDOCX } from '@/lib/parsers/docx'
import { parseEPUB } from '@/lib/parsers/epub'
import { extractEPUBCover, uploadCoverBuffer } from '@/lib/cover'
import type { FileType, ParsedBook } from '@/types'

const MAX_SIZE = 50 * 1024 * 1024 // 50MB
const ALLOWED_TYPES: Record<string, FileType> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/epub+zip': 'epub',
  'text/plain': 'txt',
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File quá lớn (tối đa 50MB)' }, { status: 400 })
    }

    const fileType = ALLOWED_TYPES[file.type]
    if (!fileType) {
      return NextResponse.json({ error: 'Định dạng file không được hỗ trợ (PDF, DOCX, EPUB, TXT)' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // Parse file content
    let parsed: ParsedBook
    if (fileType === 'pdf') {
      parsed = await parsePDF(buffer)
    } else if (fileType === 'docx') {
      parsed = await parseDOCX(buffer)
    } else if (fileType === 'epub') {
      parsed = await parseEPUB(buffer)
    } else {
      const text = buffer.toString('utf-8')
      parsed = {
        title: file.name.replace(/\.[^.]+$/, ''),
        chapters: [{ number: 1, title: 'Nội dung', content: text }],
      }
    }

    // Upload to Supabase Storage — sanitize filename (no spaces, no non-ASCII)
    const ext = file.name.split('.').pop() || fileType
    const safeFilename = `${Date.now()}.${ext}`
    const storagePath = `${user.id}/${safeFilename}`
    const { error: uploadError } = await supabase.storage
      .from('books')
      .upload(storagePath, buffer, { contentType: file.type })

    if (uploadError) {
      return NextResponse.json({ error: 'Không thể lưu file: ' + uploadError.message }, { status: 500 })
    }

    const { data: { publicUrl } } = supabase.storage.from('books').getPublicUrl(storagePath)

    // Extract cover from EPUB if available
    let epubCoverBuffer: { data: Buffer; mimeType: string } | null = null
    if (fileType === 'epub') {
      epubCoverBuffer = await extractEPUBCover(buffer)
    }

    // Create book record
    const { data: book, error: dbError } = await supabase
      .from('books')
      .insert({
        user_id: user.id,
        title: parsed.title || file.name.replace(/\.[^.]+$/, ''),
        source: 'upload',
        file_url: publicUrl,
        file_type: fileType,
        total_chapters: parsed.chapters.length,
        status: 'pending',
        language: 'vi',
        tags: [],
      })
      .select()
      .single()

    if (dbError) {
      return NextResponse.json({ error: 'Không thể tạo sách: ' + dbError.message }, { status: 500 })
    }

    // Upload EPUB cover if found
    if (epubCoverBuffer) {
      try {
        const coverUrl = await uploadCoverBuffer(
          epubCoverBuffer.data,
          epubCoverBuffer.mimeType,
          book.id,
          user.id,
          supabase
        )
        await supabase.from('books').update({ cover_url: coverUrl }).eq('id', book.id)
      } catch (e) {
        console.error('[epub cover]', e instanceof Error ? e.message : e)
      }
    }

    // Store chapters in DB
    if (parsed.chapters.length > 0) {
      const chaptersToInsert = parsed.chapters.map(ch => ({
        book_id: book.id,
        chapter_number: ch.number,
        title: ch.title,
        content: ch.content,
        summary: null,
        lessons: null,
        review: null,
        examples: null,
      }))

      await supabase.from('chapters').insert(chaptersToInsert)
    }

    return NextResponse.json({
      bookId: book.id,
      title: book.title,
      totalChapters: parsed.chapters.length,
      message: 'Upload thành công! AI đang xử lý...',
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Lỗi server: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    )
  }
}
