/**
 * FILE: frontend/src/games/ludo/LudoBoard.jsx
 * PURPOSE: Sculpted 15x15 3D tabletop Ludo board supporting individual player
 *          POV rotation (`rotationTurns`: 0..3) so every player's starting
 *          corner sits at the bottom-left of their own screen.
 */

import { motion, AnimatePresence } from 'motion/react'
import {
  BOARD_PATH,
  HOME_COLUMNS,
  COLORS,
  COLOR_PALETTES,
  SAFE_SQUARES,
} from './constants'
import { rotateBoardCoords } from './gameLogic'

const CELL_PCT = 100 / 15

// Screen corner coordinates indexed by visual slot: 0=Top-Left, 1=Top-Right, 2=Bottom-Right, 3=Bottom-Left
const SCREEN_YARD_SLOTS = [
  { top: '0%',  left: '0%' },
  { top: '0%',  left: '60%' },
  { top: '60%', left: '60%' },
  { top: '60%', left: '0%' },
]

const START_SQUARE_MAP = {
  0:  { color: 'red',    baseRot: 0 },
  13: { color: 'green',  baseRot: 90 },
  26: { color: 'yellow', baseRot: 180 },
  39: { color: 'blue',   baseRot: -90 },
}

const FINAL_STRETCH_GATES = {
  50: { color: 'red',    baseRot: 0 },
  11: { color: 'green',  baseRot: 90 },
  24: { color: 'yellow', baseRot: 180 },
  37: { color: 'blue',   baseRot: -90 },
}

const HOME_COLUMN_ROT = {
  red: 0,
  green: 90,
  yellow: 180,
  blue: -90,
}

function SafeCompassIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[56%] h-[56%]" fill="none">
      <path
        d="M12 2.5L14.4 9.6L21.5 12L14.4 14.4L12 21.5L9.6 14.4L2.5 12L9.6 9.6L12 2.5Z"
        fill="#e07a22"
        fillOpacity="0.22"
        stroke="#e07a22"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.2" fill="#e07a22" />
    </svg>
  )
}

function DirectionArrow({ colorHex, rotation = 0, opacity = 0.36 }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className="w-[52%] h-[52%] pointer-events-none"
      style={{ transform: `rotate(${rotation}deg)`, opacity }}
      fill="none"
    >
      <path
        d="M4 10H15M15 10L10.5 5.5M15 10L10.5 14.5"
        stroke={colorHex}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function LudoBoard({
  rotationTurns = 0,
  activeColorIndex = 0,
  occupiedColorIndices = [0, 2],
  validDestinations = [],
  previewDestination = null,
  previewPathCoords = [],
  burstEffect = null,
  onDestinationClick,
  children,
}) {
  const activeColor = COLORS[activeColorIndex]
  const q = ((rotationTurns % 4) + 4) % 4
  const rotDeg = q * 90

  // Determine which color occupies each screen triangle in Center Sanctuary
  const colorAtScreenSlot = (slot) => COLORS[(slot - q + 4) % 4]

  return (
    <div className="relative ludo-board-shell mx-auto select-none">
      {/* Inner Recessed 15x15 Tabletop Bed */}
      <div
        className="relative w-full h-full rounded-[16px] sm:rounded-[20px] overflow-hidden bg-[#0c0e13] border border-white/[0.09]"
        style={{ boxShadow: 'inset 0 3px 12px rgba(0, 0, 0, 0.85), 0 10px 30px rgba(0, 0, 0, 0.45)' }}
      >
        {/* 1. Four Corner Yards rotated to local player POV */}
        {COLORS.map((color, colorIdx) => {
          const pal = COLOR_PALETTES[color]
          const screenSlot = (colorIdx + q) % 4
          const pos = SCREEN_YARD_SLOTS[screenSlot]
          const isOccupied = occupiedColorIndices.includes(colorIdx)
          const isTurn = activeColor === color

          return (
            <div
              key={color}
              className="absolute transition-all duration-300"
              style={{
                top: pos.top,
                left: pos.left,
                width: '40%',
                height: '40%',
                opacity: isOccupied ? 1 : 0.42,
              }}
            >
              <div
                className="absolute inset-[2.6%] rounded-[14px] sm:rounded-[18px] transition-shadow duration-300"
                style={{
                  background: `linear-gradient(145deg, ${pal.highlight} 0%, ${pal.solid} 48%, ${pal.deep} 100%)`,
                  boxShadow: isTurn
                    ? `0 0 0 2px ${pal.highlight}, 0 8px 22px ${pal.glow}, inset 0 1px 1px rgba(255,255,255,0.35)`
                    : '0 4px 10px rgba(0,0,0,0.45), inset 0 1px 1px rgba(255,255,255,0.28)',
                }}
              />

              <div
                className="absolute inset-[16.6667%] rounded-[10px] sm:rounded-[13px] bg-[#ede5d6]"
                style={{
                  boxShadow:
                    'inset 0 2px 6px rgba(20, 16, 10, 0.28), 0 1px 0 rgba(255, 255, 255, 0.25)',
                }}
              >
                {[
                  { t: '25%', l: '25%' },
                  { t: '25%', l: '75%' },
                  { t: '75%', l: '25%' },
                  { t: '75%', l: '75%' },
                ].map((socket, sIdx) => (
                  <div
                    key={sIdx}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-[31%] h-[31%] rounded-full"
                    style={{
                      top: socket.t,
                      left: socket.l,
                      background: `radial-gradient(circle at 60% 65%, #e2d7c5 0%, ${pal.tint} 100%)`,
                      border: `2px solid ${pal.solid}`,
                      boxShadow:
                        'inset 0 2px 4px rgba(0, 0, 0, 0.22), 0 1px 0 rgba(255, 255, 255, 0.7)',
                    }}
                  />
                ))}
              </div>
            </div>
          )
        })}

        {/* 2. 52 Outer Track Tiles */}
        {BOARD_PATH.map((rawCell, idx) => {
          const cell = rotateBoardCoords(rawCell, q)
          const startMeta = START_SQUARE_MAP[idx]
          const gateMeta = FINAL_STRETCH_GATES[idx]
          const isSafe = SAFE_SQUARES.includes(idx) && !startMeta
          const pal = startMeta ? COLOR_PALETTES[startMeta.color] : null
          const gatePal = gateMeta ? COLOR_PALETTES[gateMeta.color] : null

          return (
            <div
              key={`track-${idx}`}
              className="absolute p-[1.5px]"
              style={{
                top: `${cell.row * CELL_PCT}%`,
                left: `${cell.col * CELL_PCT}%`,
                width: `${CELL_PCT}%`,
                height: `${CELL_PCT}%`,
              }}
            >
              <div
                className="w-full h-full rounded-[4px] sm:rounded-[6px] flex items-center justify-center relative"
                style={
                  pal
                    ? {
                        background: `linear-gradient(155deg, ${pal.highlight} 0%, ${pal.solid} 65%, ${pal.deep} 100%)`,
                        boxShadow:
                          'inset 0 1px 0 rgba(255,255,255,0.35), 0 1px 2px rgba(0,0,0,0.5)',
                      }
                    : {
                        background: isSafe
                          ? 'linear-gradient(180deg, #242936 0%, #191d27 100%)'
                          : 'linear-gradient(180deg, #1d222c 0%, #141820 100%)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        boxShadow:
                          'inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 1px 2px rgba(0, 0, 0, 0.45)',
                      }
                }
              >
                {startMeta && (
                  <DirectionArrow
                    colorHex="#fffaf0"
                    rotation={startMeta.baseRot + rotDeg}
                    opacity={0.92}
                  />
                )}
                {isSafe && <SafeCompassIcon />}
                {gateMeta && gatePal && (
                  <DirectionArrow
                    colorHex={gatePal.highlight}
                    rotation={gateMeta.baseRot + rotDeg}
                    opacity={0.55}
                  />
                )}
              </div>
            </div>
          )
        })}

        {/* 3. Private Home Columns (Final Stretch) */}
        {COLORS.map((color) => {
          const pal = COLOR_PALETTES[color]
          const rot = HOME_COLUMN_ROT[color] + rotDeg
          return HOME_COLUMNS[color].map((rawCell, stepIdx) => {
            const cell = rotateBoardCoords(rawCell, q)
            return (
              <div
                key={`hc-${color}-${stepIdx}`}
                className="absolute p-[1.5px]"
                style={{
                  top: `${cell.row * CELL_PCT}%`,
                  left: `${cell.col * CELL_PCT}%`,
                  width: `${CELL_PCT}%`,
                  height: `${CELL_PCT}%`,
                }}
              >
                <div
                  className="w-full h-full rounded-[4px] sm:rounded-[6px] flex items-center justify-center"
                  style={{
                    background: `linear-gradient(160deg, ${pal.solid} 0%, ${pal.deep} 100%)`,
                    border: `1px solid ${pal.rim}`,
                    boxShadow:
                      'inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 1px 2px rgba(0, 0, 0, 0.45)',
                  }}
                >
                  <DirectionArrow colorHex="#fffaf0" rotation={rot} opacity={0.32} />
                </div>
              </div>
            )
          })
        })}

        {/* 4. Center 3x3 Home Sanctuary rotated cleanly */}
        <div
          className="absolute p-[2px]"
          style={{ top: '40%', left: '40%', width: '20%', height: '20%' }}
        >
          <div
            className="relative w-full h-full rounded-[10px] sm:rounded-[12px] overflow-hidden border border-white/15"
            style={{ boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.45)' }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Left triangle corresponds to screen slot 0, Top -> 1, Right -> 2, Bottom -> 3 */}
              <polygon points="0,100 0,0 50,50" fill={COLOR_PALETTES[colorAtScreenSlot(0)].solid} />
              <polygon points="0,0 100,0 50,50" fill={COLOR_PALETTES[colorAtScreenSlot(1)].solid} />
              <polygon points="100,0 100,100 50,50" fill={COLOR_PALETTES[colorAtScreenSlot(2)].solid} />
              <polygon points="100,100 0,100 50,50" fill={COLOR_PALETTES[colorAtScreenSlot(3)].solid} />
              <line x1="0" y1="0" x2="100" y2="100" stroke="#0c0e13" strokeWidth="2.5" strokeOpacity="0.6" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="#0c0e13" strokeWidth="2.5" strokeOpacity="0.6" />
            </svg>

            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36%] h-[36%] rounded-full bg-[#171a21] border border-amber-300/45 flex items-center justify-center"
              style={{ boxShadow: '0 2px 6px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.2)' }}
            >
              <span className="text-[7px] sm:text-[9px] font-mono font-black text-amber-200 tracking-tighter">
                ★
              </span>
            </div>
          </div>
        </div>

        {/* 5. Path Breadcrumbs */}
        <AnimatePresence>
          {previewPathCoords.map((pt, i) => (
            <motion.div
              key={`crumb-${pt.row}-${pt.col}-${i}`}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 0.85, scale: 1 }}
              exit={{ opacity: 0, scale: 0.4 }}
              transition={{ duration: 0.14, delay: i * 0.025 }}
              className="absolute pointer-events-none flex items-center justify-center z-10"
              style={{
                top: `${pt.row * CELL_PCT}%`,
                left: `${pt.col * CELL_PCT}%`,
                width: `${CELL_PCT}%`,
                height: `${CELL_PCT}%`,
              }}
            >
              <span className="w-2 h-2 rounded-full bg-amber-300/90 shadow-[0_0_6px_rgba(251,191,36,0.75)]" />
            </motion.div>
          ))}
        </AnimatePresence>

        {/* 6. Subtle Valid Destination Markers */}
        {validDestinations.map((dest) => {
          const isPrimary =
            previewDestination && previewDestination.pieceId === dest.pieceId
          if (isPrimary) return null
          return (
            <div
              key={`vdest-${dest.pieceId}`}
              className="absolute pointer-events-none flex items-center justify-center z-10"
              style={{
                top: `${dest.coords.row * CELL_PCT}%`,
                left: `${dest.coords.col * CELL_PCT}%`,
                width: `${CELL_PCT}%`,
                height: `${CELL_PCT}%`,
              }}
            >
              <span
                className={`w-[58%] h-[58%] rounded-full border-2 border-dashed ${
                  dest.isCapture ? 'border-[#f06553]/70' : 'border-amber-300/55'
                }`}
              />
            </div>
          )
        })}

        {/* 7. Active Hovered Destination Target Ring */}
        <AnimatePresence>
          {previewDestination && (
            <motion.button
              key={`pdest-${previewDestination.pieceId}-${previewDestination.coords.row}-${previewDestination.coords.col}`}
              type="button"
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.75, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 460, damping: 28 }}
              onClick={() => onDestinationClick?.(previewDestination.pieceId)}
              className="absolute z-20 flex items-center justify-center cursor-pointer focus:outline-none"
              style={{
                top: `${previewDestination.coords.row * CELL_PCT}%`,
                left: `${previewDestination.coords.col * CELL_PCT}%`,
                width: `${CELL_PCT}%`,
                height: `${CELL_PCT}%`,
              }}
              aria-label="Move to destination"
            >
              <motion.span
                animate={{ scale: [0.92, 1.12, 0.92] }}
                transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                className={`w-[86%] h-[86%] rounded-full border-[2.5px] flex items-center justify-center ${
                  previewDestination.isCapture
                    ? 'border-[#f06553] bg-[#dc4a38]/25 shadow-[0_0_14px_rgba(220,74,56,0.75)]'
                    : 'border-emerald-300 bg-emerald-400/20 shadow-[0_0_12px_rgba(16,185,129,0.65)]'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    previewDestination.isCapture ? 'bg-[#f06553]' : 'bg-emerald-300'
                  }`}
                />
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* 8. Capture / Home Arrival Shockwave FX */}
        <AnimatePresence>
          {burstEffect && (
            <motion.div
              key={burstEffect.id}
              initial={{ scale: 0.4, opacity: 1 }}
              animate={{ scale: 2.3, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="absolute pointer-events-none z-40 rounded-full border-[3px]"
              style={{
                top: `${burstEffect.row * CELL_PCT}%`,
                left: `${burstEffect.col * CELL_PCT}%`,
                width: `${CELL_PCT}%`,
                height: `${CELL_PCT}%`,
                borderColor: burstEffect.color,
                boxShadow: `0 0 18px ${burstEffect.color}`,
              }}
            />
          )}
        </AnimatePresence>

        {/* 9. Sculpted 3D Pieces Layer */}
        <div className="absolute inset-0 pointer-events-auto z-30">
          {children}
        </div>
      </div>
    </div>
  )
}
