'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { BookOpen, Upload, Search, Loader2, Camera } from 'lucide-react'
import { toast } from 'sonner'

interface Props {
  bookId: string
  currentCoverUrl: string | null
  title: string
  gradient: string
  /** Width × Height in px. Default 144×208 (w-36 h-52) */
  size?: { w: number; h: number }
}

export function CoverUpload({ bookId, currentCoverUrl, title, gradient, size = { w: 144, h: 208 } }: Props) {
  const [coverUrl, setCoverUrl] = useState(currentCoverUrl)
  const [loading, setLoading] = useState<'upload' | 'search' | null>(null)
  const [hovering, setHovering] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading('upload')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(`/api/books/${bookId}/cover`, { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload thất bại')
      setCoverUrl(data.cover_url)
      toast.success('Đã cập nhật ảnh bìa')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi upload')
    } finally {
      setLoading(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function handleAutoSearch() {
    setLoading('search')
    try {
      const res = await fetch(`/api/books/${bookId}/cover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'search' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Không tìm thấy')
      setCoverUrl(data.cover_url)
      toast.success('Đã tìm thấy và lưu ảnh bìa')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tìm thấy ảnh bìa')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex-shrink-0">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />

      <div
        className="relative rounded-2xl overflow-hidden cursor-pointer group"
        style={{ width: size.w, height: size.h }}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        {coverUrl ? (
          <Image src={coverUrl} alt={title} fill className="object-cover" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-4 text-center`}>
            <BookOpen className="w-10 h-10 text-white/70 mb-3" />
            <p className="text-white text-sm font-semibold leading-tight">{title}</p>
          </div>
        )}

        {(hovering || loading) && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 p-4">
            {loading ? (
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            ) : (
              <>
                <button
                  onClick={() => inputRef.current?.click()}
                  className="flex items-center gap-1.5 bg-white/20 hover:bg-white/35 text-white text-xs font-medium px-4 py-2 rounded-lg w-full justify-center transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Tải lên
                </button>
                <button
                  onClick={handleAutoSearch}
                  className="flex items-center gap-1.5 bg-white/20 hover:bg-white/35 text-white text-xs font-medium px-4 py-2 rounded-lg w-full justify-center transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  Tìm online
                </button>
              </>
            )}
          </div>
        )}

        {!coverUrl && !hovering && !loading && (
          <div className="absolute bottom-2 right-2 w-7 h-7 bg-white/30 rounded-full flex items-center justify-center">
            <Camera className="w-3.5 h-3.5 text-white" />
          </div>
        )}
      </div>

      <p className="text-center text-[10px] text-gray-400 mt-2">Hover để đổi bìa</p>
    </div>
  )
}
