import type { Metadata } from 'next'
import { Inter, Lora } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const inter = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-inter' })
const lora = Lora({ subsets: ['latin', 'vietnamese'], weight: ['400', '600', '700'], variable: '--font-lora' })

export const metadata: Metadata = {
  title: 'BookAI — Đọc sách thông minh hơn với AI',
  description: 'Nền tảng đọc sách thông minh sử dụng AI để phân tích, tóm tắt, và tạo nội dung từ sách.',
  openGraph: {
    title: 'BookAI',
    description: 'Đọc sách thông minh hơn với AI',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${inter.variable} ${lora.variable}`}>
      <body className="bg-[#F0EAE0] text-stone-900 antialiased">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
