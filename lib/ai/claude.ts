import Anthropic from '@anthropic-ai/sdk'

const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS = 4096

let client: Anthropic | null = null

function getClient() {
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  }
  return client
}

export async function generateText(prompt: string, maxTokens = MAX_TOKENS): Promise<string> {
  const response = await getClient().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
    system: 'Bạn là AI chuyên phân tích và tóm tắt sách. Trả lời chính xác, súc tích bằng tiếng Việt.',
  })

  const block = response.content[0]
  if (block.type !== 'text') throw new Error('Unexpected response type from Claude')
  return block.text
}

export async function generateJSON<T>(prompt: string): Promise<T> {
  const text = await generateText(prompt)
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(cleaned) as T
}

export async function* streamText(prompt: string, systemPrompt?: string) {
  const stream = getClient().messages.stream({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    messages: [{ role: 'user', content: prompt }],
    ...(systemPrompt && { system: systemPrompt }),
  })

  for await (const chunk of stream) {
    if (
      chunk.type === 'content_block_delta' &&
      chunk.delta.type === 'text_delta'
    ) {
      yield chunk.delta.text
    }
  }
}

export function truncateToTokenLimit(text: string, maxChars = 80000): string {
  if (text.length <= maxChars) return text
  return text.slice(0, maxChars) + '\n\n[Nội dung đã được rút gọn do quá dài...]'
}
