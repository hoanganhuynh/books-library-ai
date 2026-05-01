import { BookOpen, CheckCircle, BookMarked } from 'lucide-react'
import { Card } from '@/components/ui/card'

interface Props {
  totalBooks: number
  finishedBooks: number
  readingBooks: number
}

export function StatsOverview({ totalBooks, finishedBooks, readingBooks }: Props) {
  const items = [
    { label: 'Tổng sách', value: totalBooks, icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Đã hoàn thành', value: finishedBooks, icon: CheckCircle, color: 'text-green-600 bg-green-50' },
    { label: 'Đang đọc', value: readingBooks, icon: BookMarked, color: 'text-amber-600 bg-amber-50' },
  ]

  return (
    <div className="grid grid-cols-3 gap-4">
      {items.map(({ label, value, icon: Icon, color }) => (
        <Card key={label} className="p-4 flex items-center gap-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-stone-900">{value}</p>
            <p className="text-sm text-stone-500">{label}</p>
          </div>
        </Card>
      ))}
    </div>
  )
}
