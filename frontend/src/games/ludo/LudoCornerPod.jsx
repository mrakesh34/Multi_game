/**
 * FILE: frontend/src/games/ludo/LudoCornerPod.jsx
 * PURPOSE: Integrated corner player + dice dock inside the Ludo tabletop.
 *          Displays player name at their starting corner with the 3D dice
 *          recessed directly beneath their name. Pure visual state cues only.
 */

import { motion, AnimatePresence } from 'motion/react'
import { COLORS, COLOR_PALETTES } from './constants'
import LudoDice from './LudoDice'

export default function LudoCornerPod({
  colorIndex,
  player = null,
  isOnline = true,
  isMe = false,
  isTurn = false,
  phase = 'roll',
  consecutiveSixes = 0,
  diceAnim,
  canRoll = false,
  noMovesFlash = false,
  onRoll,
}) {
  const colorName = COLORS[colorIndex] || 'red'
  const pal = COLOR_PALETTES[colorName] || COLOR_PALETTES.red

  // Unoccupied seat in 2-player or 3-player game
  if (!player) {
    return (
      <div className="w-full rounded-2xl p-2.5 sm:p-3 bg-[#101319]/60 border border-dashed border-white/[0.06] opacity-40 flex flex-col gap-2 select-none">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full border border-white/25 flex-shrink-0"
            style={{ background: pal.deep }}
          />
          <span className="h-2.5 w-16 rounded bg-white/[0.06]" />
        </div>
        <div className="w-full h-[76px] md:h-[86px] rounded-xl bg-[#0a0c10]/70 border border-white/[0.04]" />
      </div>
    )
  }

  const homeCount = player.pieces_home ?? player.pieces?.filter((p) => p.steps === 56).length ?? 0

  return (
    <motion.div
      animate={isTurn ? { scale: 1 } : { scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      className={`relative w-full rounded-2xl p-2.5 sm:p-3 border transition-colors select-none flex flex-col gap-2 ${
        isTurn
          ? 'bg-[#1a1f29] border-white/20'
          : 'bg-[#12151d]/90 border-white/[0.06] opacity-78'
      }`}
      style={
        isTurn
          ? {
              boxShadow: `0 0 0 1.5px ${pal.solid}aa, 0 12px 26px ${pal.glow}, inset 0 1px 0 rgba(255,255,255,0.1)`,
            }
          : {
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
            }
      }
    >
      {/* Top: Player Name & Visual Progress at Starting Corner */}
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          {/* Sculpted Token Marker + Turn Pulse */}
          <div className="relative flex-shrink-0">
            <span
              className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center border border-white/50 shadow-sm"
              style={{
                background: `radial-gradient(circle at 30% 28%, #ffffff 0%, ${pal.highlight} 30%, ${pal.solid} 75%, ${pal.deep} 100%)`,
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
            </span>
            {isTurn && (
              <motion.span
                animate={{ scale: [1, 1.45, 1], opacity: [0.85, 0.25, 0.85] }}
                transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -inset-1 rounded-full border-2 pointer-events-none"
                style={{ borderColor: pal.highlight }}
              />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-[11px] sm:text-xs font-mono font-extrabold text-[#f2ece1] truncate">
                {player.name}
              </span>
              {isMe && (
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0 bg-amber-400"
                  title="You"
                />
              )}
            </div>

            {/* Home progress pips + online dot */}
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                  isOnline ? 'bg-[#10b981]' : 'bg-[#d9482b]'
                }`}
                title={isOnline ? 'Online' : 'Away'}
              />
              <div className="flex items-center gap-0.5">
                {[0, 1, 2, 3].map((pip) => (
                  <span
                    key={pip}
                    className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: pip < homeCount ? pal.highlight : '#2a303d',
                      boxShadow: pip < homeCount ? `0 0 5px ${pal.glow}` : undefined,
                    }}
                  />
                ))}
              </div>
              {isTurn && consecutiveSixes > 0 && (
                <div className="flex items-center gap-0.5 ml-0.5" title="Bonus six streak">
                  {Array.from({ length: consecutiveSixes }, (_, idx) => (
                    <span
                      key={idx}
                      className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_5px_rgba(251,191,36,0.85)]"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Directly Underneath Player Name: Recessed Dice Dock */}
      <div className="relative w-full">
        <AnimatePresence mode="wait">
          {isTurn ? (
            <motion.div
              key="active-die"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              className="relative"
            >
              <LudoDice
                value={diceAnim.value}
                rollSeq={diceAnim.rollSeq}
                rollPhase={diceAnim.phase}
                canRoll={canRoll}
                noMovesFlash={noMovesFlash}
                accentColor={pal.solid}
                onRoll={onRoll}
              />

              {/* Visual Move-Phase Badge on Active Corner */}
              {phase === 'move' && !canRoll && (
                <span
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-black text-[#fffaf0] border border-white/60 shadow-md pointer-events-none"
                  style={{ background: pal.solid }}
                >
                  {diceAnim.value}
                </span>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="empty-dock"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-[76px] md:h-[86px] rounded-xl bg-[#0b0d12]/80 border border-white/[0.05] shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)] flex items-center justify-center"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/[0.06]"
                style={{ background: `${pal.deep}44` }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
