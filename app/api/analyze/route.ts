import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateText, generateJSON, truncateToTokenLimit } from '@/lib/ai/claude'
import { fillPrompt, FULL_SUMMARY_PROMPT, BOOK_INFO_PROMPT, CHAPTER_SUMMARY_PROMPT } from '@/lib/ai/prompts'
import { searchBookCoverUrl, fetchAndStoreCover } from '@/lib/cover'
import type { BookInfo, SimilarBook } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { bookId } = await request.json()
    if (!bookId) {
      return NextResponse.json({ error: 'bookId required' }, { status: 400 })
    }

    // Fetch book + chapters
    const { data: book } = await supabase
      .from('books')
      .select('*')
      .eq('id', bookId)
      .eq('user_id', user.id)
      .single()

    if (!book) {
      return NextResponse.json({ error: 'Sách không tồn tại' }, { status: 404 })
    }

    const { data: chapters } = await supabase
      .from('chapters')
      .select('*')
      .eq('book_id', bookId)
      .order('chapter_number')

    if (!chapters || chapters.length === 0) {
      return NextResponse.json({ error: 'Không có nội dung chương' }, { status: 400 })
    }

    // Mark as processing
    await supabase.from('books').update({ status: 'processing' }).eq('id', bookId)

    // Build full content for summary
    const fullContent = chapters.map(ch => `${ch.title}\n${ch.content || ''}`).join('\n\n')
    const truncated = truncateToTokenLimit(fullContent)

    // Run analyses in parallel (mindmap excluded — generated on-demand)
    const [fullSummary, bookInfoRaw] = await Promise.all([
      generateText(fillPrompt(FULL_SUMMARY_PROMPT, { bookContent: truncated })),
      generateJSON<{ author_bio: string; publish_info: string; genre: string; target_audience: string; key_themes: string[]; similar_books: SimilarBook[] }>(
        fillPrompt(BOOK_INFO_PROMPT, { bookTitle: book.title, author: book.author || 'Unknown' })
      ),
    ])

    // Save summary + book info
    await supabase.from('book_summaries').upsert({
      book_id: bookId,
      full_summary: fullSummary,
      book_info: {
        author_bio: bookInfoRaw.author_bio,
        publish_info: bookInfoRaw.publish_info,
        genre: bookInfoRaw.genre,
        target_audience: bookInfoRaw.target_audience,
        key_themes: bookInfoRaw.key_themes,
      } satisfies BookInfo,
      similar_books: bookInfoRaw.similar_books,
    })

    // Analyze chapters (sequential to avoid rate limits)
    for (const chapter of chapters) {
      const chapterAnalysis = await generateJSON<{
        summary: string
        lessons: string
        review: string
        examples: string
      }>(
        fillPrompt(CHAPTER_SUMMARY_PROMPT, {
          chapterTitle: chapter.title,
          bookTitle: book.title,
          chapterContent: truncateToTokenLimit(chapter.content || '', 10000),
        })
      )

      await supabase
        .from('chapters')
        .update({
          summary: chapterAnalysis.summary,
          lessons: chapterAnalysis.lessons,
          review: chapterAnalysis.review,
          examples: chapterAnalysis.examples,
        })
        .eq('id', chapter.id)
    }

    // Fetch cover from internet if not already set
    if (!book.cover_url) {
      const author = book.author || bookInfoRaw.author_bio?.split('.')[0] || undefined
      const coverUrl = await searchBookCoverUrl(book.title, author)
      if (coverUrl) {
        const storedUrl = await fetchAndStoreCover(coverUrl, bookId, user.id, supabase)
        if (storedUrl) {
          await supabase.from('books').update({ cover_url: storedUrl }).eq('id', bookId)
        }
      }
    }

    // Mark as done
    await supabase.from('books').update({ status: 'done' }).eq('id', bookId)

    return NextResponse.json({ success: true, bookId })
  } catch (error) {
    console.error('Analyze error:', error)
    return NextResponse.json(
      { error: 'Lỗi phân tích: ' + (error instanceof Error ? error.message : 'Unknown') },
      { status: 500 }
    )
  }
}
