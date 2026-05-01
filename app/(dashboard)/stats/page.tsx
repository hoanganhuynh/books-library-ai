import { createClient } from '@/lib/supabase/server'
import { BookOpen, CheckCircle, BookMarked, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'

export default async function StatsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: books } = await supabase
    .from('books')
    .select('status, created_at')
    .eq('user_id', user!.id)

  const { data: progress } = await supabase
    .from('reading_progress')
    .select('status, progress_percent')
    .eq('user_id', user!.id)

  const total = books?.length || 0
  const done = books?.filter(b => b.status === 'done').length || 0
  const reading = progress?.filter(p => p.status === 'reading').length || 0
  const finished = progress?.filter(p => p.status === 'finished').length || 0
  const avgProgress = progress?.length
    ? Math.round(progress.reduce((sum, p) => sum + (p.progress_percent || 0), 0) / progress.length)
    : 0

  const stats = [
    { label: 'Tổng sách', value: total, icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Đã phân tích', value: done, icon: TrendingUp, color: 'text-purple-600 bg-purple-50' },
    { label: 'Đang đọc', value: reading, icon: BookMarked, color: 'text-amber-600 bg-amber-50' },
    { label: 'Đã hoàn thành', value: finished, icon: CheckCircle, color: 'text-green-600 bg-green-50' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">Thống kê đọc sách</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="p-5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color} mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-3xl font-bold text-stone-900">{value}</p>
            <p className="text-sm text-gray-500 mt-1">{label}</p>
          </Card>
        ))}
      </div>

      {avgProgress > 0 && (
        <Card className="p-5">
          <p className="text-sm font-medium text-stone-700 mb-3">Tiến độ trung bình</p>
          <div className="flex items-center gap-4">
            <div className="flex-1 bg-stone-200 rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${avgProgress}%` }}
              />
            </div>
            <span className="text-lg font-bold text-indigo-600">{avgProgress}%</span>
          </div>
        </Card>
      )}
    </div>
  )
}
