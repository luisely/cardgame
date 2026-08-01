import { useEffect, useState } from 'react'
import Confetti from 'react-confetti'

type WindowSize = {
  width: number
  height: number
}

const CONFETTI_DURATION_MS = 20000

type ConfettiCompProps = {
  /** Result banner text. Empty string hides the whole overlay. */
  message: string
  /**
   * Whether to throw the celebratory particles. Lets the online room announce a
   * loss without celebrating it, while the local hotseat board always celebrates.
   */
  celebrate?: boolean
}

/** Presentational: shared by the local (hotseat) board and the online room. */
export function ConfettiComp({ message, celebrate = true }: ConfettiCompProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [windowSize, setWindowSize] = useState<WindowSize>(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }))

  // Keep the confetti sized to the window, with proper listener cleanup.
  useEffect(() => {
    const handleResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight })
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Show the overlay when a result arrives and auto-hide it after a while.
  useEffect(() => {
    if (!message) {
      setIsVisible(false)
      return
    }

    setIsVisible(true)
    const timeoutId = window.setTimeout(() => setIsVisible(false), CONFETTI_DURATION_MS)

    return () => window.clearTimeout(timeoutId)
  }, [message])

  if (!isVisible || !message) {
    return null
  }

  return (
    <div className="w-screen h-screen fixed inset-0 flex justify-center items-center animate-overlayShow pointer-events-none">
      <div className="bg-zinc-800 rounded-md border border-emerald-700 h-7 w-full md:w-full md:max-w-3xl flex items-center justify-center animate-overlayShow text-lg translate-y-7 text-emerald-400 font-medium">
        {celebrate ? '🎉 ' : ''}
        {message}
      </div>
      {celebrate && <Confetti width={windowSize.width} height={windowSize.height} />}
    </div>
  )
}
