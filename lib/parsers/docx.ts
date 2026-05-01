import mammoth from 'mammoth'
import type { ParsedBook, ParsedChapter } from '@/types'

export async function parseDOCX(buffer: Buffer): Promise<ParsedBook> {
  const result = await mammoth.extractRawText({ buffer })
  const text = result.value

  const title = text.split('\n').filter(l => l.trim())[0]?.trim() || 'Untitled'
  const chapters = splitIntoChapters(text)

  return { title, chapters }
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
