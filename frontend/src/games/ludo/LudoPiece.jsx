/**
 * FILE: frontend/src/games/ludo/LudoPiece.jsx
 * PURPOSE: 3D sculpted ceramic/lacquered tabletop game pawn using Motion
 *          spring physics, ground contact shadow, hover elevation,
 *          hop arc animation, reverse-path capture retreat, and cell clustering.
 */

import { motion, useReducedMotion } from 'motion/react'
import { COLORS, COLOR_PALETTES } from './constants'

export default function LudoPiece({
  pieceId,
  colorIndex,
  coords,
  steps,
  isSelectable = false,
  isHopping = false,
  isCaptured = false,
  isRetreating = false,
  clusterOffset = { dx: 0, dy: 0, scale: 1 },
  onSelect,
  onHoverStart,
  onHoverEnd,
}) {
  const reducedMotion = useReducedMotion()
  const colorName = COLORS[colorIndex] || 'red'
  const pal = COLOR_PALETTES[colorName] || COLOR_PALETTES.red

  const cellPct = 100 / 15
  const leftPct = (coords.col + clusterOffset.dx) * cellPct
  const topPct = (coords.row + clusterOffset.dy) * cellPct

  const isHome = steps === 56
  const baseScale = clusterOffset.scale * (isHome ? 0.78 : 1)
  const targetScale = isRetreating
    ? baseScale * 0.9
    : isSelectable
    ? baseScale * 1.05
    : baseScale

  const zIndex = isHopping ? 45 : isRetreating ? 42 : isSelectable ? 32 : 20 + pieceId

  return (
    <motion.button
      type="button"
      aria-label={`${pal.name} piece ${pieceId + 1}`}
      disabled={!isSelectable}
      initial={false}
      animate={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        scale: isCaptured ? [1, 1.28, 0.85, 1] : targetScale,
        rotate: isCaptured && !reducedMotion ? [0, -20, 22, 0] : isRetreating && !reducedMotion ? -10 : 0,
        opacity: isRetreating ? 0.9 : 1,
      }}
      transition={{
        left: reducedMotion
          ? { duration: 0.01 }
          : isRetreating
          ? { duration: 0.06, ease: 'linear' }
          : { type: 'spring', stiffness: 460, damping: 32 },
        top: reducedMotion
          ? { duration: 0.01 }
          : isRetreating
          ? { duration: 0.06, ease: 'linear' }
          : { type: 'spring', stiffness: 460, damping: 32 },
        scale: { type: 'spring', stiffness: 480, damping: 26 },
        rotate: { duration: 0.25 },
      }}
      whileHover={
        isSelectable && !reducedMotion
          ? { y: -6, scale: baseScale * 1.15 }
          : undefined
      }
      whileTap={isSelectable ? { scale: baseScale * 0.94 } : undefined}
      onClick={() => isSelectable && onSelect?.(pieceId)}
      onMouseEnter={() => isSelectable && onHoverStart?.(pieceId)}
      onMouseLeave={() => isSelectable && onHoverEnd?.(pieceId)}
      onFocus={() => isSelectable && onHoverStart?.(pieceId)}
      onBlur={() => isSelectable && onHoverEnd?.(pieceId)}
      className={`absolute flex items-center justify-center select-none focus:outline-none ${
        isSelectable ? 'cursor-pointer' : 'cursor-default pointer-events-none'
      }`}
      style={{
        width: `${cellPct}%`,
        height: `${cellPct}%`,
        zIndex,
      }}
    >
      {/* Movable Ground Halo */}
      {isSelectable && (
        <motion.span
          animate={
            reducedMotion
              ? { opacity: 0.85 }
              : { scale: [0.95, 1.16, 0.95], opacity: [0.45, 0.95, 0.45] }
          }
          transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-[90%] h-[90%] rounded-full pointer-events-none"
          style={{
            border: `2px solid ${pal.highlight}`,
            boxShadow: `0 0 11px ${pal.glow}`,
          }}
        />
      )}

      {/* Retreat Crimson Trail Ring */}
      {isRetreating && (
        <span
          className="absolute w-[88%] h-[88%] rounded-full pointer-events-none border-2 border-[#f06553]/80"
          style={{ boxShadow: '0 0 10px rgba(220,74,56,0.55)' }}
        />
      )}

      {/* Ground Contact Shadow */}
      <motion.span
        animate={
          (isHopping || isRetreating) && !reducedMotion
            ? { scaleX: [1, 0.68, 1], opacity: [0.65, 0.35, 0.65] }
            : { scaleX: 1, opacity: 0.62 }
        }
        transition={{ duration: 0.14 }}
        className="absolute bottom-[6%] w-[72%] h-[28%] rounded-full bg-black/75 blur-[1.8px] pointer-events-none"
      />

      {/* Sculpted 3D Ceramic Pawn Body */}
      <motion.div
        animate={
          isHopping && !reducedMotion
            ? { y: [0, -14, 0] }
            : isRetreating && !reducedMotion
            ? { y: -4 }
            : { y: 0 }
        }
        transition={
          isHopping
            ? { duration: 0.13, ease: [0.22, 1, 0.36, 1] }
            : { type: 'spring', stiffness: 450, damping: 24 }
        }
        className="relative w-[74%] h-[74%] rounded-full flex items-center justify-center"
        style={{
          background: `radial-gradient(circle at 30% 26%, #ffffff 0%, ${pal.highlight} 26%, ${pal.solid} 68%, ${pal.deep} 100%)`,
          border: '1.5px solid rgba(255, 250, 240, 0.85)',
          boxShadow: `0 3px 0 ${pal.deep}, 0 5px 8px rgba(0, 0, 0, 0.55), inset 0 2px 3px rgba(255, 255, 255, 0.45)`,
        }}
      >
        <div
          className="w-[54%] h-[54%] rounded-full flex items-center justify-center"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${pal.highlight} 0%, ${pal.solid} 75%, ${pal.deep} 100%)`,
            border: '1px solid rgba(255, 250, 240, 0.6)',
            boxShadow: '0 1.5px 3px rgba(0, 0, 0, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.5)',
          }}
        >
          <span className="w-[36%] h-[36%] rounded-full bg-[#fffaf0]/80 shadow-sm" />
        </div>
      </motion.div>
    </motion.button>
  )
}
