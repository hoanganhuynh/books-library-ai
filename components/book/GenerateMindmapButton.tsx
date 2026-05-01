'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Network, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function GenerateMindmapButton({ bookId, hasMindmap }: { bookId: string; hasMindmap: boolean }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleGenerate() {
    setLoading(true)
    try {
      const res = await fetch('/api/mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success('Mindmap đã được tạo!')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi tạo mindmap')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      onClick={handleGenerate}
      disabled={loading}
      variant={hasMindmap ? 'outline' : 'default'}
      className={hasMindmap ? '' : 'bg-indigo-600 hover:bg-indigo-700'}
    >
      {loading ? (
        <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Đang tạo...</>
      ) : hasMindmap ? (
        <><RefreshCw className="w-4 h-4 mr-2" />Tạo lại</>
      ) : (
        <><Network className="w-4 h-4 mr-2" />Tạo Mindmap</>
      )}
    </Button>
  )
}
