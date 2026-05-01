'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Search, Loader2, BookOpen, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import Image from 'next/image'

interface SearchResult {
  title: string
  author: string | null
  cover_url: string | null
  description: string | null
  source: string
}

export function BookSearchInput() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState<string | null>(null)

  async function handleSearch() {
    if (!query.trim()) return
    setLoading(true)
    try {
      const res = await fetch(`/api/search-book?q=${encodeURIComponent(query)}`)
      const data = await res.json()
      setResults(data.books || [])
      if (!data.books?.length) toast.info('Không tìm thấy sách nào')
    } catch {
      toast.error('Lỗi tìm kiếm')
    } finally {
      setLoading(false)
    }
  }

  async function handleAddBook(book: SearchResult) {
    setAdding(book.title)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('books')
        .insert({
          user_id: user.id,
          title: book.title,
          author: book.author,
          cover_url: book.cover_url,
          description: book.description,
          source: 'search',
          status: 'pending',
          language: 'vi',
          tags: [],
        })
        .select()
        .single()

      if (error) throw error

      toast.success('Đã thêm sách vào tủ!')
      router.push(`/book/${data.id}`)
      router.refresh()
    } catch {
      toast.error('Không thể thêm sách')
    } finally {
      setAdding(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          placeholder="Nhập tên sách (vd: Đắc Nhân Tâm, Atomic Habits...)"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          className="flex-1"
        />
        <Button
          onClick={handleSearch}
          disabled={loading || !query.trim()}
          className="bg-indigo-600 hover:bg-indigo-700"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </Button>
      </div>

      {results.length > 0 && (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {results.map((book, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl hover:bg-stone-100 transition-colors"
            >
              <div className="w-10 h-14 bg-stone-200 rounded-lg overflow-hidden flex-shrink-0">
                {book.cover_url ? (
                  <Image src={book.cover_url} alt={book.title} width={40} height={56} className="w-full h-full object-cover" />
                ) : (
                  <BookOpen className="w-5 h-5 text-stone-400 m-auto mt-4" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-stone-900 truncate">{book.title}</p>
                {book.author && <p className="text-xs text-stone-500">{book.author}</p>}
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleAddBook(book)}
                disabled={adding === book.title}
                className="flex-shrink-0"
              >
                {adding === book.title ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Plus className="w-3 h-3" />
                )}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
