import { YoutubeTranscript } from 'youtube-transcript'
import type { ParsedBook, ParsedChapter } from '@/types'

const CHAPTER_SECONDS = 12 * 60 // 12-minute chunks when no chapters detected

export function extractVideoId(url: string): string | null {
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ]
  for (const p of patterns) {
    const m = url.match(p)
    if (m) return m[1]
  }
  return null
}

export interface YouTubeInfo {
  videoId: string
  title: string
  channelName: string
  thumbnailUrl: string
}

export async function fetchYouTubeInfo(videoId: string): Promise<YouTubeInfo> {
  const res = await fetch(
    `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
    { signal: AbortSignal.timeout(10_000) }
  )
  if (!res.ok) throw new Error('Không lấy được thông tin video — kiểm tra URL hoặc video có thể đã bị xoá/riêng tư')
  const data = await res.json()
  return {
    videoId,
    title: data.title,
    channelName: data.author_name,
    // prefer maxresdefault, fall back to hqdefault
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
  }
}

// Parse timestamps from YouTube description: "12:34 Chapter name" or "1:23:45 Chapter name"
function parseDescriptionChapters(description: string): Array<{ seconds: number; title: string }> | null {
  const lines = description.split('\n')
  const chapters: Array<{ seconds: number; title: string }> = []

  for (const line of lines) {
    const m = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)/)
    if (!m) continue
    const parts = m[1].split(':').map(Number)
    const seconds = parts.length === 3
      ? parts[0] * 3600 + parts[1] * 60 + parts[2]
      : parts[0] * 60 + parts[1]
    chapters.push({ seconds, title: m[2].trim() })
  }

  return chapters.length >= 2 ? chapters : null
}

function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export async function parseYouTubeVideo(
  videoId: string,
  description?: string
): Promise<ParsedBook & { rawTranscriptLength: number }> {
  // Fetch transcript — try Vietnamese first, then English, then auto-detect
  let segments: Array<{ text: string; duration: number; offset: number }> = []
  const langs = ['vi', 'en', 'a.vi', 'a.en']

  for (const lang of langs) {
    try {
      segments = await YoutubeTranscript.fetchTranscript(videoId, { lang })
      if (segments.length > 0) break
    } catch { /* try next */ }
  }

  // Last try: no lang preference
  if (segments.length === 0) {
    try {
      segments = await YoutubeTranscript.fetchTranscript(videoId)
    } catch (e) {
      throw new Error('Video này không có phụ đề/transcript. Vui lòng chọn video có captions.')
    }
  }

  if (segments.length === 0) {
    throw new Error('Không tìm thấy transcript cho video này.')
  }

  const rawTranscriptLength = segments.reduce((sum, s) => sum + s.text.length, 0)

  // Try to use chapters from description
  const descChapters = description ? parseDescriptionChapters(description) : null

  let chapters: ParsedChapter[]

  if (descChapters) {
    // Split transcript by chapter timestamps
    chapters = descChapters.map((ch, i) => {
      const nextChStart = descChapters[i + 1]?.seconds ?? Infinity
      const chSegments = segments.filter(
        s => s.offset >= ch.seconds && s.offset < nextChStart
      )
      return {
        number: i + 1,
        title: ch.title,
        content: chSegments.map(s => s.text).join(' ').replace(/\s+/g, ' ').trim(),
      }
    }).filter(ch => ch.content.length > 50)
  } else {
    // Time-based chunking: group into CHAPTER_SECONDS windows
    const chapterMap = new Map<number, string[]>()
    for (const seg of segments) {
      const bucket = Math.floor(seg.offset / CHAPTER_SECONDS)
      if (!chapterMap.has(bucket)) chapterMap.set(bucket, [])
      chapterMap.get(bucket)!.push(seg.text)
    }
    chapters = Array.from(chapterMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([bucket, texts], i) => ({
        number: i + 1,
        title: `Phần ${i + 1} (${formatTimestamp(bucket * CHAPTER_SECONDS)})`,
        content: texts.join(' ').replace(/\s+/g, ' ').trim(),
      }))
      .filter(ch => ch.content.length > 50)
  }

  if (chapters.length === 0) {
    // Single chapter fallback
    chapters = [{
      number: 1,
      title: 'Toàn bộ nội dung',
      content: segments.map(s => s.text).join(' ').replace(/\s+/g, ' ').trim(),
    }]
  }

  return { title: '', chapters, rawTranscriptLength }
}
