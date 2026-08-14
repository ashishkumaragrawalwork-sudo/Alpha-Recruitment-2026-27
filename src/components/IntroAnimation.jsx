import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import alphaLogo from '../../Alpha logo.jpeg'

const INTRO_DURATION = 1450
const REDUCED_MOTION_DURATION = 180

function IntroAnimation({ onComplete }) {
  const prefersReducedMotion = useReducedMotion()
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    const duration = prefersReducedMotion ? REDUCED_MOTION_DURATION : INTRO_DURATION
    const timer = window.setTimeout(() => setIsExiting(true), duration)

    return () => window.clearTimeout(timer)
  }, [prefersReducedMotion])

  const transition = prefersReducedMotion
    ? { duration: 0.2, ease: 'easeOut' }
    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }

  return (
    <motion.div
      className="alpha-intro fixed inset-0 z-[100] flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#050807] text-neutral-100"
      initial={{ opacity: 1, scale: 1 }}
      animate={{
        opacity: isExiting ? 0 : 1,
        scale: isExiting ? 1.025 : 1,
      }}
      transition={transition}
      onAnimationComplete={() => {
        if (isExiting) onComplete()
      }}
      role="status"
      aria-label="Loading ALPHA Recruitment 2026"
    >
      <div className="alpha-intro-noise pointer-events-none absolute inset-0 opacity-[0.16]" />
      <div className="alpha-intro-vignette pointer-events-none absolute inset-0" />

      <div className="relative flex w-full max-w-md flex-col items-center px-6 text-center">
        <motion.div
          className="relative"
          initial={{ opacity: 0, scale: 0.78 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.2, ease: 'easeOut' }
              : { duration: 0.7, ease: [0.16, 1, 0.3, 1] }
          }
        >
          <motion.div
            className="absolute inset-[-18px] rounded-full border border-emerald-300/20"
            initial={{ opacity: 0, scale: 0.78, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.div
            className="absolute inset-[-27px] rounded-full border border-dashed border-emerald-400/15"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.24, ease: 'easeOut' }}
          />
          <div className="absolute inset-[-10px] rounded-full bg-emerald-400/20 blur-2xl" />
          <div className="relative h-28 w-28 overflow-hidden rounded-full border border-white/10 shadow-[0_0_34px_rgba(52,211,153,0.25)] sm:h-32 sm:w-32">
            <img src={alphaLogo} alt="" className="h-full w-full object-cover" />
          </div>
        </motion.div>

        <motion.div
          className="mt-7"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.15 }
              : { duration: 0.55, delay: 0.42, ease: [0.22, 1, 0.36, 1] }
          }
        >
          <p className="text-xl font-semibold tracking-[0.3em] text-emerald-300 sm:text-2xl">ALPHA</p>
          <p className="mt-2 text-[0.62rem] font-medium uppercase tracking-[0.28em] text-neutral-300 sm:text-xs">
            Finance &amp; Investment Cell
          </p>
          <p className="mt-5 text-[0.6rem] font-medium uppercase tracking-[0.38em] text-neutral-500 sm:text-[0.68rem]">
            Recruitment 2026
          </p>
          <p className="mt-6 text-[0.5rem] uppercase tracking-[0.3em] text-neutral-600">Access granted</p>
        </motion.div>
      </div>
    </motion.div>
  )
}

export default IntroAnimation
