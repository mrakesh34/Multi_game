/**
 * FILE: frontend/src/games/ludo/LudoDice.jsx
 * PURPOSE: Compact CSS 3D ceramic dice cube embedded directly inside the
 *          active player's starting corner pod. Pure visual feedback — no text clutter.
 */

import { motion, useReducedMotion } from 'motion/react'

const FACE_TARGETS = {
  1: { x: 0,    y: 0 },
  2: { x: 0,    y: -90 },
  3: { x: 0,    y: -180 },
  4: { x: 0,    y: 90 },
  5: { x: -90,  y: 0 },
  6: { x: 90,   y: 0 },
}

const PIP_LAYOUTS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

function DiceFace({ value, faceClass }) {
  const pips = PIP_LAYOUTS[value]
  return (
    <div className={`ludo-dice-face ${faceClass}`}>
      {Array.from({ length: 9 }, (_, i) => {
        const hasPip = pips.includes(i)
        if (!hasPip) return <span key={i} />
        return (
          <span
            key={i}
            className={value === 1 ? 'ludo-dice-pip ludo-dice-pip--ace' : 'ludo-dice-pip'}
          />
        )
      })}
    </div>
  )
}

export default function LudoDice({
  value,
  rollSeq = 0,
  rollPhase = 'idle',
  canRoll = false,
  noMovesFlash = false,
  accentColor = '#e07a22',
  onRoll,
}) {
  const reducedMotion = useReducedMotion()
  const settledValue = value >= 1 && value <= 6 ? value : 1
  const target = FACE_TARGETS[settledValue] || FACE_TARGETS[1]

  const isTumbling = rollPhase === 'tumbling' || rollPhase === 'lifting'
  const isLanding = rollPhase === 'landing'

  const baseSpinX = rollSeq * 720
  const baseSpinY = rollSeq * 1080
  const baseSpinZ = rollSeq * 360

  const cubeAnimate = reducedMotion
    ? {
        rotateX: target.x,
        rotateY: target.y,
        rotateZ: 0,
        y: 0,
        scale: 1,
      }
    : isTumbling
    ? {
        rotateX: baseSpinX + 310,
        rotateY: baseSpinY + 420,
        rotateZ: baseSpinZ + 125,
        y: -12,
        scale: 1.1,
      }
    : isLanding
    ? {
        rotateX: baseSpinX + target.x,
        rotateY: baseSpinY + target.y,
        rotateZ: baseSpinZ,
        y: [-8, 2, -2, 0],
        scale: [1.06, 0.94, 1.02, 1],
      }
    : {
        rotateX: baseSpinX + target.x,
        rotateY: baseSpinY + target.y,
        rotateZ: baseSpinZ,
        y: 0,
        scale: 1,
      }

  const cubeTransition = reducedMotion
    ? { duration: 0.01 }
    : isTumbling
    ? { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
    : isLanding
    ? {
        rotateX: { type: 'spring', stiffness: 260, damping: 20 },
        rotateY: { type: 'spring', stiffness: 260, damping: 20 },
        rotateZ: { type: 'spring', stiffness: 260, damping: 20 },
        y: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
        scale: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
      }
    : { type: 'spring', stiffness: 320, damping: 26 }

  return (
    <motion.button
      type="button"
      disabled={!canRoll}
      onClick={() => canRoll && onRoll?.()}
      aria-label={canRoll ? 'Roll dice' : `Dice showing ${settledValue}`}
      animate={
        canRoll && !isTumbling && !reducedMotion
          ? {
              boxShadow: [
                `inset 0 3px 10px rgba(0,0,0,0.82), 0 0 0 1.5px ${accentColor}77, 0 0 10px ${accentColor}33`,
                `inset 0 3px 10px rgba(0,0,0,0.82), 0 0 0 2.5px ${accentColor}, 0 0 18px ${accentColor}66`,
                `inset 0 3px 10px rgba(0,0,0,0.82), 0 0 0 1.5px ${accentColor}77, 0 0 10px ${accentColor}33`,
              ],
            }
          : {
              boxShadow: noMovesFlash
                ? 'inset 0 3px 10px rgba(0,0,0,0.82), 0 0 0 2px #d9482b, 0 0 14px rgba(217,72,43,0.45)'
                : 'inset 0 3px 10px rgba(0,0,0,0.82), 0 0 0 1px rgba(255,255,255,0.08)',
            }
      }
      transition={canRoll ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
      className={`relative w-full py-3 px-4 rounded-xl bg-[#0b0d12] flex items-center justify-center focus:outline-none ${
        canRoll ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {/* Dynamic Contact Shadow beneath the Die */}
      <motion.div
        animate={{
          scale: isTumbling ? 0.68 : 1,
          opacity: isTumbling ? 0.32 : 0.72,
        }}
        transition={{ duration: 0.22 }}
        className="absolute bottom-2 w-12 h-3 rounded-full bg-black/85 blur-[3px] pointer-events-none"
      />

      {/* 3D Scene */}
      <div className="ludo-dice-scene">
        <motion.div
          className="ludo-dice-cube"
          animate={cubeAnimate}
          transition={cubeTransition}
          whileHover={canRoll && !isTumbling && !reducedMotion ? { y: -4, scale: 1.05 } : undefined}
          whileTap={canRoll && !isTumbling ? { scale: 0.94 } : undefined}
        >
          <div className="ludo-dice-core" style={{ transform: 'rotateY(0deg)' }} />
          <div className="ludo-dice-core" style={{ transform: 'rotateY(90deg)' }} />
          <div className="ludo-dice-core" style={{ transform: 'rotateX(90deg)' }} />

          <DiceFace value={1} faceClass="ludo-face-1" />
          <DiceFace value={2} faceClass="ludo-face-2" />
          <DiceFace value={3} faceClass="ludo-face-3" />
          <DiceFace value={4} faceClass="ludo-face-4" />
          <DiceFace value={5} faceClass="ludo-face-5" />
          <DiceFace value={6} faceClass="ludo-face-6" />
        </motion.div>
      </div>
    </motion.button>
  )
}
