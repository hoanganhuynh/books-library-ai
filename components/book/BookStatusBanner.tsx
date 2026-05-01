'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Loader2, CheckCircle } from 'lucide-react'
import type { BookStatus } from '@/types'

export function BookStatusBanner({ bookId, status: initialStatus }: { bookId: string; status: BookStatus }) {
  const router = useRouter()
  const [status, setStatus] = useState(initialStatus)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`book-${bookId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'books', filter: `id=eq.${bookId}` },
        (payload) => {
          const newStatus = payload.new.status as BookStatus
          setStatus(newStatus)
          if (newStatus === 'done') {
            router.refresh()
          }
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [bookId, router])

  if (status === 'done') {
    return (
      <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl p-4">
        <CheckCircle className="w-5 h-5 text-green-600" />
        <p className="text-sm text-green-700 font-medium">
          Phân tích hoàn thành! Trang đang cập nhật...
        </p>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-xl p-4">
      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
      <div>
        <p className="text-sm font-medium text-blue-700">
          {status === 'pending' ? 'Đang chờ xử lý...' : 'AI đang phân tích sách...'}
        </p>
        <p className="text-xs text-blue-500 mt-0.5">
          Thường mất 1-3 phút tùy độ dài sách. Bạn có thể quay lại sau.
        </p>
      </div>
    </div>
  )
}
