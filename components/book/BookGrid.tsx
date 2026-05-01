import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, Loader2 } from 'lucide-react'
import { YoutubeIcon } from '@/components/icons/YoutubeIcon'
import { DeleteBookButton } from './DeleteBookButton'
import type { Book } from '@/types'

const statusBadge = {
  pending:    { label: 'Chờ xử lý', cls: 'bg-gray-100 text-gray-500' },
  processing: { label: 'Đang xử lý', cls: 'bg-blue-100 text-blue-600' },
  done:       { label: null, cls: '' },
  error:      { label: 'Lỗi', cls: 'bg-red-100 text-red-600' },
}

const coverGradients = [
  'from-indigo-400 to-purple-600',
  'from-rose-400 to-orange-500',
  'from-cyan-400 to-blue-600',
  'from-green-400 to-emerald-600',
  'from-amber-400 to-orange-500',
  'from-pink-400 to-rose-600',
]

export function BookGrid({ books }: { books: Book[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
      {books.map((book, idx) => {
        const badge = statusBadge[book.status]
        const gradient = coverGradients[idx % coverGradients.length]
        return (
          <div key={book.id} className="relative group/card">

            {/* Delete button — appears on hover, top-right of cover */}
            <div className="absolute top-2 right-2 z-10 opacity-0 group-hover/card:opacity-100 transition-opacity duration-200">
              <DeleteBookButton bookId={book.id} bookTitle={book.title} />
            </div>

            <Link href={`/book/${book.id}`} className="group block">
              {/* Cover */}
              <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-md group-hover:shadow-xl group-hover:-translate-y-1.5 transition-all duration-300">
                {book.cover_url ? (
                  <Image src={book.cover_url} alt={book.title} fill className="object-cover" />
                ) : (
                  <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center p-3 text-center`}>
                    <BookOpen className="w-6 h-6 text-white/80 mb-2" />
                    <p className="text-white text-xs font-semibold leading-tight line-clamp-3">
                      {book.title}
                    </p>
                  </div>
                )}

                {/* Processing overlay */}
                {book.status === 'processing' && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                  </div>
                )}

                {/* Status badge */}
                {badge.label && (
                  <div className="absolute top-2 left-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                )}

                {/* YouTube source badge */}
                {book.source === 'youtube' && book.status === 'done' && (
                  <div className="absolute bottom-2 right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center shadow">
                    <YoutubeIcon className="w-2.5 h-2.5 text-white" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="mt-2.5 space-y-0.5">
                <p className="text-sm font-semibold text-stone-900 truncate leading-snug">
                  {book.title}
                </p>
                {book.author && (
                  <p className="text-xs text-stone-400 truncate">{book.author}</p>
                )}
              </div>
            </Link>

          </div>
        )
      })}
    </div>
  )
}
