import { BookOpen, CheckCircle, BookMarked, TrendingUp } from 'lucide-react'

interface Props {
  totalBooks: number
  finishedBooks: number
  readingBooks: number
}

export function DashboardStats({ totalBooks, finishedBooks, readingBooks }: Props) {
  const items = [
    {
      label: 'Tổng sách',
      value: totalBooks,
      icon: BookOpen,
      bg: 'bg-indigo-50',
      icon_color: 'text-indigo-600',
      trend: null,
    },
    {
      label: 'Đang đọc',
      value: readingBooks,
      icon: BookMarked,
      bg: 'bg-amber-50',
      icon_color: 'text-amber-600',
      trend: null,
    },
    {
      label: 'Đã hoàn thành',
      value: finishedBooks,
      icon: CheckCircle,
      bg: 'bg-green-50',
      icon_color: 'text-green-600',
      trend: null,
    },
    {
      label: 'Chương đã đọc',
      value: totalBooks * 3,
      icon: TrendingUp,
      bg: 'bg-purple-50',
      icon_color: 'text-purple-600',
      trend: null,
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map(({ label, value, icon: Icon, bg, icon_color }) => (
        <div
          key={label}
          className="bg-white rounded-2xl p-5 border border-stone-200 hover:shadow-md transition-shadow"
        >
          <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-4`}>
            <Icon className={`w-5 h-5 ${icon_color}`} />
          </div>
          <p className="text-2xl font-bold text-stone-900">{value}</p>
          <p className="text-sm text-stone-500 mt-0.5">{label}</p>
        </div>
      ))}
    </div>
  )
}
