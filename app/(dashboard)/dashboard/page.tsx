import { createClient } from '@/lib/supabase/server'
import { BookUploadSection } from '@/components/upload/BookUploadSection'
import { BookGrid } from '@/components/book/BookGrid'
import Link from 'next/link'
import Image from 'next/image'
import { BookOpen } from 'lucide-react'

const coverGradients = [
  'from-indigo-500 via-purple-500 to-pink-500',
  'from-orange-400 via-rose-500 to-red-500',
  'from-cyan-500 via-blue-500 to-indigo-500',
  'from-green-500 via-emerald-500 to-teal-500',
]

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user!.id)
    .single()

  const { data: books } = await supabase
    .from('books')
    .select('*')
    .eq('user_id', user!.id)
    .order('updated_at', { ascending: false })

  const { data: progress } = await supabase
    .from('reading_progress')
    .select('status')
    .eq('user_id', user!.id)

  const doneBooks = books?.filter(b => b.status === 'done') || []
  const totalBooks = books?.length || 0
  const finishedBooks = progress?.filter(s => s.status === 'finished').length || 0
  const readingBooks = progress?.filter(s => s.status === 'reading').length || 0

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'
  const firstName = profile?.full_name?.split(' ').pop() || 'bạn'

  const featuredBook = doneBooks[0] || null
  const featuredGradient = featuredBook
    ? coverGradients[featuredBook.id.charCodeAt(0) % coverGradients.length]
    : coverGradients[0]

  const now = new Date()
  const dayNames = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
  const dateLabel = `${dayNames[now.getDay()]}, ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`

  return (
    <div
      className="-mx-8 -mt-8 min-h-screen"
      style={{ background: '#F0EAE0' }}
    >
      {/* ── HERO ── */}
      <div className="px-10 pt-10 pb-14 flex items-start gap-12">

        {/* Left column */}
        <div className="flex-1">
          {/* Date label */}
          <p className="text-sm text-stone-400 mb-3 font-medium">{dateLabel}</p>

          {/* Greeting headline */}
          <h1
            className="text-5xl font-bold leading-tight text-stone-900 mb-3"
            style={{ fontFamily: 'var(--font-lora)' }}
          >
            {greeting},<br />
            {firstName}! 👋
          </h1>

          {/* Subtitle */}
          <p className="text-lg text-stone-500 mb-6">
            Hôm nay bạn muốn khám phá cuốn sách nào?
          </p>

          {/* Stats pills */}
          <div className="flex flex-wrap gap-3 mb-8">
            <span className="bg-white rounded-full px-4 py-2 text-sm flex items-center gap-2 text-stone-700 shadow-sm">
              📚 <span className="font-semibold">{totalBooks}</span> cuốn sách
            </span>
            <span className="bg-white rounded-full px-4 py-2 text-sm flex items-center gap-2 text-stone-700 shadow-sm">
              ✓ <span className="font-semibold">{finishedBooks}</span> đã đọc
            </span>
            <span className="bg-white rounded-full px-4 py-2 text-sm flex items-center gap-2 text-stone-700 shadow-sm">
              📖 <span className="font-semibold">{readingBooks}</span> đang đọc
            </span>
          </div>

          {/* CTA */}
          <a
            href="#add-book"
            className="inline-flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold px-6 py-3 rounded-xl transition-colors shadow-sm"
          >
            Thêm sách mới
          </a>
        </div>

        {/* Right column — featured book */}
        <div className="flex-shrink-0 pt-2">
          {featuredBook ? (
            <Link href={`/book/${featuredBook.id}`} className="block group">
              <div
                style={{
                  filter: 'drop-shadow(16px 24px 32px rgba(80,50,20,0.28))',
                  transform: 'perspective(900px) rotateY(-6deg)',
                }}
                className="group-hover:scale-[1.02] transition-transform duration-300"
              >
                <div className="w-[160px] h-[230px] rounded-xl overflow-hidden">
                  {featuredBook.cover_url ? (
                    <Image
                      src={featuredBook.cover_url}
                      alt={featuredBook.title}
                      width={160}
                      height={230}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${featuredGradient} flex flex-col items-center justify-center p-4 text-center`}>
                      <BookOpen className="w-8 h-8 text-white/80 mb-2" />
                      <p className="text-white text-xs font-semibold leading-tight line-clamp-4">
                        {featuredBook.title}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 max-w-[160px]">
                <p className="text-sm font-semibold text-stone-900 truncate">{featuredBook.title}</p>
                {featuredBook.author && (
                  <p className="text-xs text-stone-500 truncate">{featuredBook.author}</p>
                )}
              </div>
            </Link>
          ) : (
            <div className="w-[160px] h-[230px] rounded-xl border-2 border-dashed border-stone-300 flex flex-col items-center justify-center text-center p-4">
              <BookOpen className="w-10 h-10 text-stone-300 mb-2" />
              <p className="text-xs text-stone-400">Chưa có sách nào</p>
            </div>
          )}
        </div>

      </div>

      {/* ── WHITE CARD ── */}
      <div className="mx-6 mb-8 bg-white rounded-3xl shadow-sm overflow-hidden">

        {/* Upload section */}
        <div id="add-book" className="p-8">
          <BookUploadSection />
        </div>

        {/* Books section */}
        {doneBooks.length > 0 && (
          <>
            <div className="border-t border-stone-100" />
            <div className="p-8">
              <div className="flex items-center justify-between mb-5">
                <h2
                  className="text-lg font-semibold text-stone-900"
                  style={{ fontFamily: 'var(--font-lora)' }}
                >
                  Sách của tôi
                </h2>
                <Link
                  href="/library"
                  className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  Xem tất cả →
                </Link>
              </div>
              <BookGrid books={doneBooks.slice(0, 6)} />
            </div>
          </>
        )}

        {/* Stats bar */}
        <div className="border-t border-stone-100 px-8 py-5 flex items-center gap-8">
          <div className="text-center">
            <p className="text-2xl font-bold text-stone-900">{totalBooks}</p>
            <p className="text-xs text-stone-500 mt-0.5">Tổng sách</p>
          </div>
          <div className="w-px h-8 bg-stone-100" />
          <div className="text-center">
            <p className="text-2xl font-bold text-stone-900">{doneBooks.length}</p>
            <p className="text-xs text-stone-500 mt-0.5">Đã phân tích</p>
          </div>
          <div className="w-px h-8 bg-stone-100" />
          <div className="text-center">
            <p className="text-2xl font-bold text-stone-900">{readingBooks}</p>
            <p className="text-xs text-stone-500 mt-0.5">Đang đọc</p>
          </div>
          <div className="w-px h-8 bg-stone-100" />
          <div className="text-center">
            <p className="text-2xl font-bold text-stone-900">{finishedBooks}</p>
            <p className="text-xs text-stone-500 mt-0.5">Đã hoàn thành</p>
          </div>
        </div>

      </div>
    </div>
  )
}
