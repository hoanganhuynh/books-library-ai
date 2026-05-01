import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractVideoId, fetchYouTubeInfo, parseYouTubeVideo } from '@/lib/parsers/youtube'
import { fetchAndStoreCover } from '@/lib/cover'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { url } = await request.json()
    if (!url) return NextResponse.json({ error: 'URL không hợp lệ' }, { status: 400 })

    const videoId = extractVideoId(url)
    if (!videoId) return NextResponse.json({ error: 'Không nhận ra URL YouTube. Hỗ trợ: youtube.com/watch?v=..., youtu.be/...' }, { status: 400 })

    // Fetch video metadata
    const info = await fetchYouTubeInfo(videoId)

    // Fetch transcript + chunk into chapters
    const parsed = await parseYouTubeVideo(videoId)
    parsed.title = info.title

    if (parsed.chapters.length === 0) {
      return NextResponse.json({ error: 'Không tìm được nội dung từ video này' }, { status: 422 })
    }

    // Create book record
    const { data: book, error: dbError } = await supabase
      .from('books')
      .insert({
        user_id: user.id,
        title: info.title,
        author: info.channelName,
        source: 'youtube',
        file_url: `https://www.youtube.com/watch?v=${videoId}`,
        file_type: 'youtube',
        total_chapters: parsed.chapters.length,
        status: 'pending',
        language: 'vi',
        tags: ['youtube'],
        description: `Video YouTube từ kênh ${info.channelName}`,
      })
      .select()
      .single()

    if (dbError) return NextResponse.json({ error: 'Lỗi tạo sách: ' + dbError.message }, { status: 500 })

    // Store YouTube thumbnail as cover
    const coverUrl = await fetchAndStoreCover(info.thumbnailUrl, book.id, user.id, supabase)
    if (coverUrl) {
      await supabase.from('books').update({ cover_url: coverUrl }).eq('id', book.id)
    } else {
      // fallback: hqdefault always exists
      const fallback = await fetchAndStoreCover(
        `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        book.id, user.id, supabase
      )
      if (fallback) await supabase.from('books').update({ cover_url: fallback }).eq('id', book.id)
    }

    // Store chapters
    await supabase.from('chapters').insert(
      parsed.chapters.map(ch => ({
        book_id: book.id,
        chapter_number: ch.number,
        title: ch.title,
        content: ch.content,
        summary: null,
        lessons: null,
        review: null,
        examples: null,
      }))
    )

    return NextResponse.json({
      bookId: book.id,
      title: book.title,
      totalChapters: parsed.chapters.length,
      transcriptLength: parsed.rawTranscriptLength,
      message: 'Đã trích xuất transcript! AI đang phân tích...',
    })
  } catch (error) {
    console.error('YouTube parse error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Lỗi xử lý video' },
      { status: 500 }
    )
  }
}
