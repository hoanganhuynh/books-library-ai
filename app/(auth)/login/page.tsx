'use client'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { BookOpen, Sparkles, Library, MessageSquare } from 'lucide-react'

export default function LoginPage() {
  const supabase = createClient()

  async function handleGoogleLogin() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  return (
    <div className="min-h-screen bg-[#F0EAE0]">
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-screen">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-12">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <span className="text-3xl font-bold text-stone-900 font-[family-name:var(--font-lora)]">BookAI</span>
        </div>

        {/* Hero */}
        <div className="text-center max-w-2xl mb-12">
          <h1 className="text-5xl font-bold text-stone-900 mb-6 leading-tight font-[family-name:var(--font-lora)]">
            Đọc sách thông minh hơn{' '}
            <span className="text-indigo-600">với AI</span>
          </h1>
          <p className="text-xl text-stone-500 mb-8">
            Upload sách của bạn hoặc tìm kiếm online — AI tự động tóm tắt, phân tích, tạo mindmap và trả lời mọi câu hỏi về cuốn sách.
          </p>

          <Button
            onClick={handleGoogleLogin}
            size="lg"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-indigo-200"
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Đăng nhập với Google
          </Button>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
          {[
            {
              icon: Sparkles,
              title: 'Tóm tắt AI',
              desc: 'Tóm tắt toàn bộ sách và từng chương với AI trong vài giây',
            },
            {
              icon: Library,
              title: 'Mindmap & Flipbook',
              desc: 'Hiển thị kiến thức dạng sơ đồ tư duy và flipbook đẹp mắt',
            },
            {
              icon: MessageSquare,
              title: 'Chat với sách',
              desc: 'Đặt câu hỏi và nhận câu trả lời trực tiếp từ nội dung sách',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100"
            >
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="font-semibold text-stone-900 mb-2">{title}</h3>
              <p className="text-sm text-stone-500">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
