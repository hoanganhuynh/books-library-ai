import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Lora } from 'next/font/google'
import {
  FileText, Network, MessageSquare, ArrowLeft,
  Layers, ArrowRight, Bookmark, ExternalLink,
} from 'lucide-react'
import { BookStatusBanner } from '@/components/book/BookStatusBanner'
import { CoverUpload } from '@/components/book/CoverUpload'
import { YoutubeIcon } from '@/components/icons/YoutubeIcon'
import { DeleteBookButton } from '@/components/book/DeleteBookButton'

const playfair = Lora({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '600', '700'],
  variable: '--font-lora',
})

const tabs = [
  { href: 'summary',  label: 'Tóm tắt',     icon: FileText,       desc: 'AI tóm tắt toàn bộ' },
  { href: 'chapters', label: 'Các chương',   icon: Layers,         desc: 'Phân tích từng chương' },
  { href: 'mindmap',  label: 'Mindmap',      icon: Network,        desc: 'Sơ đồ tư duy' },
  { href: 'chat',     label: 'Chat với sách',icon: MessageSquare,  desc: 'Hỏi đáp AI' },
]

const coverGradients = [
  'from-indigo-500 via-purple-500 to-pink-500',
  'from-orange-400 via-rose-500 to-red-500',
  'from-cyan-500 via-blue-500 to-indigo-500',
  'from-green-500 via-emerald-500 to-teal-500',
]

export default async function BookPage({ params }: { params: { bookId: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: book } = await supabase
    .from('books').select('*')
    .eq('id', params.bookId).eq('user_id', user!.id).single()
  if (!book) notFound()

  const { data: summary } = await supabase
    .from('book_summaries').select('book_info, similar_books')
    .eq('book_id', book.id).single()

  const bookInfo = summary?.book_info
  const similarBooks: Array<{ title: string; author: string; reason: string }> = summary?.similar_books || []
  const hashIdx = book.id.charCodeAt(0) % coverGradients.length

  return (
    <div
      className={`${playfair.variable} -mx-8 -my-8 min-h-screen`}
      style={{ background: '#F0EAE0' }}
    >
      {/* ── Back nav ── */}
      <div className="px-10 pt-7 pb-0">
        <Link
          href="/library"
          className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-800 transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Tủ sách
        </Link>
      </div>

      {/* ── HERO ── */}
      <div className="px-10 pt-8 pb-12 flex gap-12 items-start">

        {/* Cover — 3D floating effect */}
        <div className="flex items-start gap-5 flex-shrink-0">
          {/* Up/down nav arrows */}
          <div className="flex flex-col gap-3 mt-4">
            <Link
              href="/library"
              className="w-9 h-9 rounded-full border border-stone-300 bg-white/60 flex items-center justify-center hover:bg-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-stone-500 rotate-90" />
            </Link>
            <div className="w-9 h-9 rounded-full border border-stone-300 bg-white/60 flex items-center justify-center opacity-40">
              <ArrowLeft className="w-4 h-4 text-stone-500 -rotate-90" />
            </div>
          </div>

          {/* Book cover with 3D shadow */}
          <div
            style={{
              filter: 'drop-shadow(16px 24px 32px rgba(80,50,20,0.28))',
              transform: 'perspective(900px) rotateY(-6deg)',
            }}
          >
            <CoverUpload
              bookId={book.id}
              currentCoverUrl={book.cover_url}
              title={book.title}
              gradient={coverGradients[hashIdx]}
              size={{ w: 200, h: 290 }}
            />
          </div>
        </div>

        {/* Book info */}
        <div className="flex-1 pt-2 max-w-2xl">
          {/* Genre chip */}
          {bookInfo?.genre && (
            <span className="inline-block text-xs uppercase tracking-widest text-stone-500 font-semibold mb-3">
              {bookInfo.genre}
            </span>
          )}

          {/* Title — Playfair Display serif */}
          <h1
            className="text-5xl font-bold leading-tight text-stone-900 mb-3"
            style={{ fontFamily: 'var(--font-lora)' }}
          >
            {book.title}
          </h1>

          {/* Author */}
          {book.author && (
            <p className="text-lg text-stone-600 font-medium mb-4">{book.author}</p>
          )}

          {/* Tagline / description italic */}
          {book.description && (
            <p className="text-stone-500 italic text-base leading-relaxed mb-6 max-w-lg">
              {book.description}
            </p>
          )}

          {/* Action buttons */}
          {book.status === 'done' && (
            <div className="flex items-center gap-3 mb-7">
              <Link
                href={`/book/${book.id}/summary`}
                className="inline-flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold px-6 py-3 rounded-xl transition-colors shadow-sm"
              >
                Bắt đầu đọc
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button className="w-11 h-11 border border-stone-300 bg-white/60 hover:bg-white rounded-xl flex items-center justify-center transition-colors" title="Đánh dấu">
                <Bookmark className="w-4 h-4 text-stone-600" />
              </button>

              <DeleteBookButton
                bookId={book.id}
                bookTitle={book.title}
                redirectTo="/library"
                className="w-11 h-11 !rounded-xl border border-stone-300 bg-white/60 hover:bg-red-50 hover:border-red-200"
              />

              {book.source === 'youtube' && book.file_url && (
                <a
                  href={book.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 border border-stone-300 bg-white/60 hover:bg-white rounded-xl flex items-center justify-center transition-colors"
                  title="Xem video gốc"
                >
                  <YoutubeIcon className="w-4 h-4 text-red-500" />
                </a>
              )}

              {book.source !== 'youtube' && book.file_url && (
                <a
                  href={book.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-11 h-11 border border-stone-300 bg-white/60 hover:bg-white rounded-xl flex items-center justify-center transition-colors"
                  title="File gốc"
                >
                  <ExternalLink className="w-4 h-4 text-stone-500" />
                </a>
              )}
            </div>
          )}

          {/* Key themes */}
          {bookInfo?.key_themes?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {bookInfo.key_themes.map((t: string) => (
                <span
                  key={t}
                  className="text-xs bg-white/70 border border-stone-200 text-stone-600 px-3 py-1.5 rounded-full"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── WHITE CARD ── */}
      <div className="mx-6 mb-8 bg-white rounded-3xl shadow-sm overflow-hidden">

        {/* Status banner */}
        {(book.status === 'pending' || book.status === 'processing') && (
          <div className="px-8 pt-6">
            <BookStatusBanner bookId={book.id} status={book.status} />
          </div>
        )}

        {/* Description + Metadata */}
        <div className="grid grid-cols-[1fr_280px] divide-x divide-stone-100">

          {/* Left: Description */}
          <div className="p-8">
            <h3
              className="text-xl font-semibold text-stone-900 mb-4"
              style={{ fontFamily: 'var(--font-lora)' }}
            >
              Mô tả
            </h3>

            {bookInfo?.author_bio && (
              <p className="text-stone-500 text-sm leading-relaxed mb-3">{bookInfo.author_bio}</p>
            )}

            {/* Similar books styled as testimonials */}
            {similarBooks.length > 0 && (
              <div className="mt-6 pt-6 border-t border-stone-100 space-y-4">
                <p className="text-[11px] uppercase tracking-widest text-stone-400 font-semibold">
                  Sách tương tự
                </p>
                {similarBooks.slice(0, 3).map((sb, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-xs font-bold text-stone-500 flex-shrink-0">
                      {i + 1}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-stone-800">{sb.title}</p>
                      <p className="text-xs text-stone-400">{sb.author}</p>
                      <p className="text-xs text-stone-500 italic mt-0.5">"{sb.reason}"</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Metadata */}
          <div className="p-8 space-y-6">
            {bookInfo?.target_audience && (
              <div>
                <p className="text-[11px] uppercase tracking-widest text-stone-400 font-semibold mb-1">Độc giả</p>
                <p className="text-sm text-stone-700">{bookInfo.target_audience}</p>
              </div>
            )}
            {book.total_chapters != null && (
              <div>
                <p className="text-[11px] uppercase tracking-widest text-stone-400 font-semibold mb-1">Số chương</p>
                <p className="text-sm text-stone-700">{book.total_chapters} chương</p>
              </div>
            )}
            {book.language && (
              <div>
                <p className="text-[11px] uppercase tracking-widest text-stone-400 font-semibold mb-1">Ngôn ngữ</p>
                <p className="text-sm text-stone-700">
                  {book.language === 'vi' ? 'Tiếng Việt' : book.language === 'en' ? 'English' : book.language}
                </p>
              </div>
            )}
            <div>
              <p className="text-[11px] uppercase tracking-widest text-stone-400 font-semibold mb-1">Nguồn</p>
              <p className="text-sm text-stone-700">
                {book.source === 'youtube' ? '📺 YouTube' : book.source === 'upload' ? '📄 File upload' : '🔍 Tìm kiếm'}
              </p>
            </div>
            {book.tags?.length > 0 && (
              <div>
                <p className="text-[11px] uppercase tracking-widest text-stone-400 font-semibold mb-2">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {book.tags.map((tag: string) => (
                    <span key={tag} className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Feature tabs */}
        {book.status === 'done' && (
          <div className="grid grid-cols-4 border-t border-stone-100">
            {tabs.map(({ href, label, icon: Icon, desc }, i) => (
              <Link
                key={href}
                href={`/book/${book.id}/${href}`}
                className={`group flex items-center gap-3 p-5 hover:bg-stone-50 transition-colors ${i < tabs.length - 1 ? 'border-r border-stone-100' : ''}`}
              >
                <div className="w-10 h-10 bg-stone-100 group-hover:bg-stone-200 rounded-xl flex items-center justify-center transition-colors flex-shrink-0">
                  <Icon className="w-4.5 h-4.5 text-stone-600" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-stone-900">{label}</p>
                  <p className="text-xs text-stone-400 mt-0.5">{desc}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
