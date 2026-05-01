import Link from 'next/link'
import Image from 'next/image'
import { BookOpen } from 'lucide-react'
import type { Book } from '@/types'

const statusConfig = {
  pending: { label: 'Chờ xử lý', color: 'bg-gray-100 text-gray-600' },
  processing: { label: 'Đang xử lý', color: 'bg-blue-100 text-blue-600' },
  done: { label: 'Sẵn sàng', color: 'bg-green-100 text-green-600' },
  error: { label: 'Lỗi', color: 'bg-red-100 text-red-600' },
}

export function RecentBooks({ books }: { books: Book[] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {books.map(book => (
        <Link key={book.id} href={`/book/${book.id}`} className="group">
          <div className="aspect-[2/3] bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl overflow-hidden shadow-sm group-hover:shadow-md transition-shadow relative">
            {book.cover_url ? (
              <Image
                src={book.cover_url}
                alt={book.title}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-indigo-400" />
              </div>
            )}
            {/* Status badge */}
            <div className="absolute top-2 right-2">
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${statusConfig[book.status].color}`}>
                {statusConfig[book.status].label}
              </span>
            </div>
          </div>
          <div className="mt-2">
            <p className="text-sm font-medium text-stone-900 truncate">{book.title}</p>
            {book.author && (
              <p className="text-xs text-gray-500 truncate">{book.author}</p>
            )}
          </div>
        </Link>
      ))}
    </div>
  )
}
