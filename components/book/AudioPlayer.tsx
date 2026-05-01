'use client'

import { useState, useEffect, useRef } from 'react'
import { Play, Pause, Square, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  text: string
  label?: string
}

const SPEEDS = [0.75, 1, 1.25, 1.5]

export function AudioPlayer({ text, label = 'Nghe tóm tắt' }: Props) {
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [supported, setSupported] = useState(true)
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setSupported(false)
    }
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  function handlePlay() {
    if (!supported) return

    if (playing) {
      window.speechSynthesis.pause()
      setPlaying(false)
      return
    }

    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
      setPlaying(true)
      return
    }

    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'vi-VN'
    utter.rate = speed

    // Chọn giọng tiếng Việt nếu có
    const voices = window.speechSynthesis.getVoices()
    const viVoice = voices.find(v => v.lang.startsWith('vi'))
    if (viVoice) utter.voice = viVoice

    utter.onend = () => setPlaying(false)
    utter.onerror = () => setPlaying(false)

    utterRef.current = utter
    window.speechSynthesis.speak(utter)
    setPlaying(true)
  }

  function handleStop() {
    window.speechSynthesis.cancel()
    setPlaying(false)
  }

  function handleSpeedChange(newSpeed: number) {
    setSpeed(newSpeed)
    if (playing) {
      handleStop()
    }
  }

  if (!supported) return null

  return (
    <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3">
      <Volume2 className="w-4 h-4 text-indigo-600 flex-shrink-0" />

      <Button
        size="sm"
        onClick={handlePlay}
        className="bg-indigo-600 hover:bg-indigo-700 h-8 px-3"
      >
        {playing ? <Pause className="w-3.5 h-3.5 mr-1.5" /> : <Play className="w-3.5 h-3.5 mr-1.5" />}
        {playing ? 'Tạm dừng' : label}
      </Button>

      {playing && (
        <Button size="sm" variant="outline" onClick={handleStop} className="h-8 px-3">
          <Square className="w-3.5 h-3.5" />
        </Button>
      )}

      <div className="flex items-center gap-1 ml-auto">
        {SPEEDS.map(s => (
          <button
            key={s}
            onClick={() => handleSpeedChange(s)}
            className={`text-xs px-2 py-1 rounded-lg transition-colors ${
              speed === s
                ? 'bg-indigo-600 text-white'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  )
}
