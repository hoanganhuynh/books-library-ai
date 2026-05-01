'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AudioPlayer } from './AudioPlayer'
import type { Chapter } from '@/types'

export function ChapterFlipbook({ chapters }: { chapters: Chapter[] }) {
  const [current, setCurrent] = useState(0)
  const chapter = chapters[current]

  return (
    <div className="space-y-4">
      {/* Chapter selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          <span className="text-sm font-medium text-stone-700">
            Chương {current + 1} / {chapters.length}
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrent(p => Math.max(0, p - 1))}
            disabled={current === 0}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrent(p => Math.min(chapters.length - 1, p + 1))}
            disabled={current === chapters.length - 1}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Chapter title + audio */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 className="text-xl font-bold text-stone-900 font-[family-name:var(--font-lora)]">{chapter.title}</h2>
        {chapter.summary && (
          <AudioPlayer text={`${chapter.title}. ${chapter.summary}. Bài học: ${chapter.lessons || ''}`} label="Nghe chương này" />
        )}
      </div>

      {/* Two-column layout like book pages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left page: summary + lessons */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-4">
          <div>
            <Badge className="bg-amber-100 text-amber-700 border-0 mb-3">Tóm tắt</Badge>
            <p className="text-sm text-stone-700 leading-relaxed">
              {chapter.summary || 'Đang xử lý...'}
            </p>
          </div>

          {chapter.lessons && (
            <div>
              <Badge className="bg-green-100 text-green-700 border-0 mb-3">Bài học rút ra</Badge>
              <div className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                {chapter.lessons}
              </div>
            </div>
          )}
        </div>

        {/* Right page: review + examples */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 space-y-4">
          {chapter.review && (
            <div>
              <Badge className="bg-indigo-100 text-indigo-700 border-0 mb-3">Đánh giá</Badge>
              <p className="text-sm text-stone-700 leading-relaxed">
                {chapter.review}
              </p>
            </div>
          )}

          {chapter.examples && (
            <div>
              <Badge className="bg-purple-100 text-purple-700 border-0 mb-3">Ví dụ thực tiễn</Badge>
              <div className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                {chapter.examples}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chapter dots navigation */}
      <div className="flex justify-center gap-1.5 flex-wrap">
        {chapters.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`w-2 h-2 rounded-full transition-all ${
              i === current
                ? 'bg-indigo-600 w-4'
                : 'bg-stone-300 hover:bg-stone-400'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
