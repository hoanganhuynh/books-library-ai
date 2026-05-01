import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { streamText } from '@/lib/ai/claude'
import { fillPrompt, CHAT_PROMPT } from '@/lib/ai/prompts'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { bookId, message } = await request.json()

  const { data: book } = await supabase
    .from('books')
    .select('title')
    .eq('id', bookId)
    .eq('user_id', user.id)
    .single()

  if (!book) {
    return NextResponse.json({ error: 'Sách không tồn tại' }, { status: 404 })
  }

  // Get relevant context from chapters
  const { data: chapters } = await supabase
    .from('chapters')
    .select('title, summary')
    .eq('book_id', bookId)
    .not('summary', 'is', null)
    .limit(5)

  const context = chapters?.map(c => `${c.title}: ${c.summary}`).join('\n\n') || ''

  // Get chat history
  const { data: history } = await supabase
    .from('chat_messages')
    .select('role, content')
    .eq('book_id', bookId)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  const chatHistory = (history || [])
    .reverse()
    .map(m => `${m.role === 'user' ? 'Người dùng' : 'AI'}: ${m.content}`)
    .join('\n')

  // Save user message
  await supabase.from('chat_messages').insert({
    book_id: bookId,
    user_id: user.id,
    role: 'user',
    content: message,
  })

  const prompt = fillPrompt(CHAT_PROMPT, {
    bookTitle: book.title,
    relevantContext: context,
    chatHistory,
    userMessage: message,
  })

  // Stream response
  const encoder = new TextEncoder()
  let fullResponse = ''

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of streamText(prompt)) {
          fullResponse += chunk
          controller.enqueue(encoder.encode(chunk))
        }
        // Save assistant message after stream completes
        await supabase.from('chat_messages').insert({
          book_id: bookId,
          user_id: user.id,
          role: 'assistant',
          content: fullResponse,
        })
        controller.close()
      } catch (err) {
        controller.error(err)
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked',
    },
  })
}
