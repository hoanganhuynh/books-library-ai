'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Upload, FileText, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'

const ACCEPTED = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/epub+zip': ['.epub'],
  'text/plain': ['.txt'],
}

export function FileUploader() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) setFile(accepted[0])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: 50 * 1024 * 1024,
    multiple: false,
    onDropRejected: (files) => {
      const err = files[0]?.errors[0]
      if (err?.code === 'file-too-large') toast.error('File quá lớn (tối đa 50MB)')
      else toast.error('Định dạng không được hỗ trợ')
    },
  })

  async function handleUpload() {
    if (!file) return
    setUploading(true)
    setProgress(10)

    try {
      const formData = new FormData()
      formData.append('file', file)

      setProgress(30)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      setProgress(70)

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setProgress(90)
      toast.success('Upload thành công! Đang kích hoạt AI phân tích...')

      // Trigger AI analysis in background
      fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId: data.bookId }),
      })

      setProgress(100)
      router.push(`/book/${data.bookId}`)
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi upload')
      setProgress(0)
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-indigo-500 bg-indigo-50'
            : 'border-stone-200 hover:border-indigo-300 hover:bg-stone-50'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="w-10 h-10 text-stone-400 mx-auto mb-3" />
        <p className="text-sm font-medium text-stone-700">
          {isDragActive ? 'Thả file vào đây...' : 'Kéo thả file hoặc click để chọn'}
        </p>
        <p className="text-xs text-stone-400 mt-1">PDF, DOCX, EPUB, TXT — tối đa 50MB</p>
      </div>

      {/* Selected file */}
      {file && (
        <div className="flex items-center gap-3 bg-stone-50 rounded-xl p-3">
          <FileText className="w-8 h-8 text-indigo-600 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-stone-900 truncate">{file.name}</p>
            <p className="text-xs text-stone-500">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
          </div>
          {!uploading && (
            <button onClick={() => setFile(null)} className="text-stone-400 hover:text-red-500">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Progress */}
      {uploading && progress > 0 && (
        <div className="space-y-1">
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-stone-500 text-center">
            {progress < 70 ? 'Đang upload...' : progress < 100 ? 'Đang xử lý...' : 'Hoàn thành!'}
          </p>
        </div>
      )}

      {/* Upload button */}
      <Button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
      >
        {uploading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Đang xử lý...
          </>
        ) : (
          <>
            <Upload className="w-4 h-4 mr-2" />
            Upload & Phân tích
          </>
        )}
      </Button>
    </div>
  )
}
