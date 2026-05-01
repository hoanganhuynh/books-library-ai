'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, ArrowRight, X, Clock, FileText } from 'lucide-react'
import { YoutubeIcon } from '@/components/icons/YoutubeIcon'
import { toast } from 'sonner'

function extractVideoId(url: string): string | null {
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

interface VideoPreview {
  videoId: string
  title: string
  channelName: string
  thumbnail: string
}

export function YouTubeInput() {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [preview, setPreview] = useState<VideoPreview | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Live preview as user types
  useEffect(() => {
    const videoId = extractVideoId(url)
    if (!videoId) { setPreview(null); return }

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setPreviewLoading(true)
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
        )
        if (!res.ok) { setPreview(null); return }
        const data = await res.json()
        setPreview({
          videoId,
          title: data.title,
          channelName: data.author_name,
          thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        })
      } catch {
        setPreview(null)
      } finally {
        setPreviewLoading(false)
      }
    }, 600)

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [url])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim() || !preview) return

    setProcessing(true)
    try {
      const res = await fetch('/api/youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Lỗi xử lý video')

      toast.success(`Đã trích xuất ${data.totalChapters} phần — AI đang phân tích!`)

      // Trigger AI analysis
      await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId: data.bookId }),
      })

      router.push(`/book/${data.bookId}`)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi không xác định')
      setProcessing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* URL input */}
      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-red-500">
          <YoutubeIcon className="w-4.5 h-4.5" />
        </div>
        <input
          type="url"
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder="Dán link YouTube vào đây... (youtube.com/watch?v=...)"
          className="w-full pl-10 pr-10 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
          disabled={processing}
        />
        {url && (
          <button
            type="button"
            onClick={() => { setUrl(''); setPreview(null) }}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Video preview card */}
      {previewLoading && (
        <div className="flex items-center gap-2 text-sm text-stone-400 px-1">
          <Loader2 className="w-4 h-4 animate-spin" />
          Đang tải thông tin video...
        </div>
      )}

      {preview && !previewLoading && (
        <div className="flex gap-3 p-3 bg-stone-50 border border-stone-200 rounded-xl">
          {/* Thumbnail */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview.thumbnail}
            alt={preview.title}
            className="w-28 h-16 object-cover rounded-lg flex-shrink-0 bg-gray-200"
          />
          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-stone-900 line-clamp-2 leading-snug">
              {preview.title}
            </p>
            <p className="text-xs text-stone-500 mt-0.5">{preview.channelName}</p>
            <div className="flex items-center gap-3 mt-2 text-[11px] text-stone-400">
              <span className="flex items-center gap-1">
                <FileText className="w-3 h-3" />
                Trích xuất transcript
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Tự động chia chương
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Info note */}
      {!preview && !previewLoading && !url && (
        <p className="text-xs text-stone-400 px-1">
          Hỗ trợ video có phụ đề/captions. Transcript sẽ được trích xuất và phân tích bằng AI giống như sách thường.
        </p>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={!preview || processing}
        className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:bg-stone-200 disabled:text-stone-400 text-white font-medium text-sm py-3 rounded-xl transition-colors"
      >
        {processing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Đang trích xuất transcript...
          </>
        ) : (
          <>
            <YoutubeIcon className="w-4 h-4" />
            Xử lý video
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  )
}
