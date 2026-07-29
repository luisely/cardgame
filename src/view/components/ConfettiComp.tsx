import { useEffect, useState } from 'react'
import { useBoard } from '../pages/Board/components/BoardContext/useBoard'
import Confetti from 'react-confetti'

type WindowSize = {
  width: number
  height: number
}

const CONFETTI_DURATION_MS = 20000

export function ConfettiComp() {
  const { winner } = useBoard()
  const [showConfetti, setShowConfetti] = useState(false)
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

  // Show the confetti when there is a winner and auto-hide it after a while.
  useEffect(() => {
    if (!winner) {
      setShowConfetti(false)
      return
    }

    setShowConfetti(true)
    const timeoutId = window.setTimeout(() => setShowConfetti(false), CONFETTI_DURATION_MS)

    return () => window.clearTimeout(timeoutId)
  }, [winner])

  if (!showConfetti || !winner) {
    return null
  }

  return (
    <div className="w-screen h-screen fixed inset-0 flex justify-center items-center animate-overlayShow">
      <div className="bg-zinc-800 rounded-md border border-emerald-700 h-7 w-full md:w-full md:max-w-3xl flex items-center justify-center animate-overlayShow text-lg translate-y-7 text-emerald-400 font-medium">
        🎉 {winner.toUpperCase()} WIN
      </div>
      <Confetti width={windowSize.width} height={windowSize.height} />
    </div>
  )
}
