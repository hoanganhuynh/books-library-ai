import type { ParsedBook, ParsedChapter } from '@/types'

export async function parsePDF(buffer: Buffer): Promise<ParsedBook> {
  // Import trực tiếp từ lib để tránh lỗi test-fixture của pdf-parse trong Next.js
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfParse = (await import('pdf-parse/lib/pdf-parse.js' as any)).default
  const data = await pdfParse(buffer)

  const text = data.text
  const title = extractTitle(text)
  const chapters = splitIntoChapters(text)

  return { title, chapters }
}

function extractTitle(text: string): string {
  const firstLines = text.split('\n').filter(l => l.trim()).slice(0, 5)
  return firstLines[0]?.trim() || 'Untitled'
}

function splitIntoChapters(text: string): ParsedChapter[] {
  const chapterRegex = /(?:^|\n)((?:chương|chapter|phần|part|section)\s+\d+[:\.\s][^\n]*)/gi
  const matches = Array.from(text.matchAll(chapterRegex))

  if (matches.length === 0) {
    return splitByLength(text)
  }

  const chapters: ParsedChapter[] = []
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i]
    const nextMatch = matches[i + 1]
    const start = (match.index ?? 0) + match[0].length
    const end = nextMatch?.index ?? text.length
    const content = text.slice(start, end).trim()

    if (content.length > 100) {
      chapters.push({
        number: i + 1,
        title: match[1].trim(),
        content,
      })
    }
  }

  return chapters.length > 0 ? chapters : splitByLength(text)
}

function splitByLength(text: string, chunkSize = 3000): ParsedChapter[] {
  const words = text.split(/\s+/)
  const chapters: ParsedChapter[] = []
  let current = 0

  while (current < words.length) {
    const chunk = words.slice(current, current + chunkSize).join(' ')
    chapters.push({
      number: chapters.length + 1,
      title: `Phần ${chapters.length + 1}`,
      content: chunk,
    })
    current += chunkSize
  }

  return chapters
}
