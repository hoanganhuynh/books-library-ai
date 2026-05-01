'use client'

import { useState } from 'react'
import { FileUploader } from './FileUploader'
import { BookSearchInput } from './BookSearchInput'
import { YouTubeInput } from './YouTubeInput'
import { Upload, Search } from 'lucide-react'
import { YoutubeIcon } from '@/components/icons/YoutubeIcon'

type Mode = 'upload' | 'search' | 'youtube'

const tabs: { key: Mode; label: string; icon: React.ElementType; activeClass: string }[] = [
  { key: 'upload',  label: 'Upload file', icon: Upload,  activeClass: 'bg-white text-stone-900 shadow-sm' },
  { key: 'search',  label: 'Tìm sách',   icon: Search,  activeClass: 'bg-white text-stone-900 shadow-sm' },
  { key: 'youtube', label: 'YouTube',     icon: YoutubeIcon, activeClass: 'bg-red-50 text-red-600 shadow-sm' },
]

export function BookUploadSection() {
  const [mode, setMode] = useState<Mode>('upload')

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-stone-900 font-[family-name:var(--font-lora)]">Thêm sách mới</h2>

        {/* Toggle pills */}
        <div className="flex bg-stone-100 rounded-xl p-1 gap-1">
          {tabs.map(({ key, label, icon: Icon, activeClass }) => (
            <button
              key={key}
              onClick={() => setMode(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                mode === key ? activeClass : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'upload'  && <FileUploader />}
      {mode === 'search'  && <BookSearchInput />}
      {mode === 'youtube' && <YouTubeInput />}
    </div>
  )
}
