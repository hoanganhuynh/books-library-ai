'use client'

import { useState } from 'react'
import { Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface Props {
  bookId: string
  bookTitle: string
  /** If provided, router.push here after delete. Otherwise router.refresh(). */
  redirectTo?: string
  /** Extra classes on the outer wrapper */
  className?: string
}

export function DeleteBookButton({ bookId, bookTitle, redirectTo, className = '' }: Props) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    setLoading(true)
    try {
      const res = await fetch(`/api/books/${bookId}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Xóa thất bại')
      }
      toast.success(`Đã xóa "${bookTitle}"`)
      if (redirectTo) {
        router.push(redirectTo)
      } else {
        router.refresh()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại')
      setLoading(false)
      setConfirming(false)
    }
  }

  if (confirming) {
    return (
      <div
        className="flex items-center gap-1"
        onClick={e => { e.preventDefault(); e.stopPropagation() }}
      >
        <button
          onClick={handleDelete}
          disabled={loading}
          className="flex items-center gap-1 text-[10px] bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white px-2 py-1 rounded-lg font-semibold transition-colors shadow-sm"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
          Xóa
        </button>
        <button
          onClick={() => setConfirming(false)}
          className="text-[10px] bg-white/90 hover:bg-stone-100 border border-stone-200 text-stone-600 px-2 py-1 rounded-lg font-medium transition-colors shadow-sm"
        >
          Hủy
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={e => { e.preventDefault(); e.stopPropagation(); setConfirming(true) }}
      className={`w-7 h-7 bg-white/90 hover:bg-red-50 border border-stone-200 hover:border-red-200 rounded-lg flex items-center justify-center transition-colors shadow-sm ${className}`}
      title="Xóa sách"
    >
      <Trash2 className="w-3.5 h-3.5 text-stone-400 group-hover:text-red-500 transition-colors" />
    </button>
  )
}
