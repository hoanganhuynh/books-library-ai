import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateJSON, truncateToTokenLimit } from '@/lib/ai/claude'
import { fillPrompt, MINDMAP_PROMPT } from '@/lib/ai/prompts'
import type { MindmapNode, MindmapEdge } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { bookId } = await request.json()

    const { data: book } = await supabase
      .from('books')
      .select('title')
      .eq('id', bookId)
      .eq('user_id', user.id)
      .single()

    if (!book) return NextResponse.json({ error: 'Sách không tồn tại' }, { status: 404 })

    const { data: chapters } = await supabase
      .from('chapters')
      .select('title, content, summary')
      .eq('book_id', bookId)
      .order('chapter_number')

    const context = chapters
      ?.map(ch => `${ch.title}: ${ch.summary || ch.content || ''}`)
      .join('\n')
      .slice(0, 8000) || ''

    const mindmapRaw = await generateJSON<{ nodes: MindmapNode[]; edges: MindmapEdge[] }>(
      fillPrompt(MINDMAP_PROMPT, { bookTitle: book.title }) + `\n\nNội dung tóm tắt:\n${context}`
    )

    await supabase.from('mindmaps').upsert({
      book_id: bookId,
      nodes: mindmapRaw.nodes,
      edges: mindmapRaw.edges,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: 'Lỗi tạo mindmap: ' + (error instanceof Error ? error.message : 'Unknown') },
      { status: 500 }
    )
  }
}
