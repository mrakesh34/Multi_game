/**
 * FILE: frontend/src/games/ludo/LudoGame.jsx
 * PURPOSE: Unified all-in-one Ludo tabletop orchestrator (per-player POV).
 *          - Everything lives inside the table (corner player pods + dice under corners + 15x15 board).
 *          - Diagonal 2-player layout (0 & 2), clockwise 3P (0,1,2) & 4P (0,1,2,3).
 *          - Pure visual feedback (no verbose roll/move dialogue banners).
 *          - Tile-by-tile forward hop animations & reverse-path capture retreats.
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useReducedMotion } from 'motion/react'
import { useRoomStore, usePlayerStore } from '../../store'
import socket from '../../socket/socket'
import { EVENTS } from '../../socket/events'
import { useSound } from '../../hooks/useSound'
import { playKeyThock, playSnap, playWarmChime } from '../../utils/uiAudio'
import LudoBoard from './LudoBoard'
import LudoPiece from './LudoPiece'
import LudoCornerPod from './LudoCornerPod'
import WinScreen from '../_shared/WinScreen'
import { COLORS, COLOR_PALETTES } from './constants'
import {
  getBoardCoords,
  getBoardRotation,
  rotateBoardCoords,
  getValidMoves,
  getDestinationSteps,
  getStepPath,
  getReverseStepPath,
  willCaptureAtDestination,
  getClusterTransform,
  diffLudoState,
} from './gameLogic'
import './ludo.css'

// Screen slot placements mapped cleanly by visual corner slot (0=Top-Left, 1=Top-Right, 2=Bottom-Right, 3=Bottom-Left)
const SCREEN_CORNER_CLASSES = {
  0: 'order-1 md:col-start-1 md:row-start-1 md:self-start', // Top-Left
  1: 'order-2 md:col-start-3 md:row-start-1 md:self-start', // Top-Right
  3: 'order-4 md:col-start-1 md:row-start-2 md:self-end',   // Bottom-Left (Local player's own corner)
  2: 'order-5 md:col-start-3 md:row-start-2 md:self-end',   // Bottom-Right
}
const RENDER_SLOT_ORDER = [0, 1, 3, 2]

export default function LudoGame() {
  const { gameState, status, players } = useRoomStore()
  const { socketId, name: myName } = usePlayerStore()
  const playSound = useSound('ludo')
  const reducedMotion = useReducedMotion()

  const [hoveredPieceId, setHoveredPieceId] = useState(null)

  // Authoritative 3D Dice animation state (held on active roller's corner until settled)
  const [diceAnim, setDiceAnim] = useState({
    value: 1,
    rollSeq: 0,
    phase: 'idle', // 'idle' | 'tumbling' | 'landing'
  })
  const [visualTurnIdx, setVisualTurnIdx] = useState(null)
  const [noMovesFlash, setNoMovesFlash] = useState(false)
  const [isRollLocked, setIsRollLocked] = useState(false)
  const [isDiceSettling, setIsDiceSettling] = useState(false)

  // Separate maps so forward hops & reverse capture retreats never collide
  const [moverStepsMap, setMoverStepsMap] = useState({})
  const [captureStepsMap, setCaptureStepsMap] = useState({})
  const [hoppingKey, setHoppingKey] = useState(null)
  const [capturedKey, setCapturedKey] = useState(null)
  const [retreatingKeys, setRetreatingKeys] = useState({})
  const [burstEffect, setBurstEffect] = useState(null)

  const prevGameStateRef = useRef(null)
  const rollStartTimeRef = useRef(0)
  const timersRef = useRef([])
  const captureTimersRef = useRef({})
  const playSoundRef = useRef(playSound)
  playSoundRef.current = playSound

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id))
    timersRef.current = []
  }, [])

  const clearAllCaptureTimers = useCallback(() => {
    Object.values(captureTimersRef.current).forEach((id) => clearTimeout(id))
    captureTimersRef.current = {}
  }, [])

  const scheduleTimer = useCallback((fn, ms) => {
    const id = setTimeout(fn, ms)
    timersRef.current.push(id)
    return id
  }, [])

  useEffect(() => {
    return () => {
      clearScheduledTimers()
      clearAllCaptureTimers()
    }
  }, [clearScheduledTimers, clearAllCaptureTimers])

  // Reverse-path capture retreat animation back to starting corner yard
  const startReverseRetreat = useCallback(
    (cap) => {
      const reversePath = getReverseStepPath(cap.fromSteps)
      if (reversePath.length === 0) return

      if (captureTimersRef.current[cap.key]) {
        clearTimeout(captureTimersRef.current[cap.key])
      }

      if (reducedMotion) {
        setCaptureStepsMap((prev) => {
          const next = { ...prev }
          delete next[cap.key]
          return next
        })
        return
      }

      // Hold briefly for impact flash, then walk backwards tile-by-tile along track
      setCapturedKey(cap.key)
      setRetreatingKeys((prev) => ({ ...prev, [cap.key]: true }))

      const perStepMs = Math.max(20, Math.min(44, Math.floor(620 / reversePath.length)))

      const stepBack = (idx) => {
        const s = reversePath[idx]
        setCaptureStepsMap((prev) => ({ ...prev, [cap.key]: s }))

        if (idx % 3 === 0) playKeyThock(150)

        if (idx < reversePath.length - 1) {
          captureTimersRef.current[cap.key] = setTimeout(() => stepBack(idx + 1), perStepMs)
        } else {
          // Arrived back in starting corner yard (-1)
          captureTimersRef.current[cap.key] = setTimeout(() => {
            setRetreatingKeys((prev) => {
              const next = { ...prev }
              delete next[cap.key]
              return next
            })
            setCaptureStepsMap((prev) => {
              const next = { ...prev }
              delete next[cap.key]
              return next
            })
            delete captureTimersRef.current[cap.key]
          }, 90)
        }
      }

      captureTimersRef.current[cap.key] = setTimeout(() => {
        setCapturedKey(null)
        stepBack(0)
      }, 170)
    },
    [reducedMotion]
  )

  // Synchronize incoming server gameState updates with dice & piece animations
  useEffect(() => {
    if (!gameState) {
      prevGameStateRef.current = null
      return
    }

    const prevState = prevGameStateRef.current
    if (prevState === gameState) return
    prevGameStateRef.current = gameState

    setHoveredPieceId(null)

    if (!prevState) {
      if (gameState.dice_value) {
        setDiceAnim((d) => ({ ...d, value: gameState.dice_value, phase: 'idle' }))
      }
      return
    }

    const { rolled, movedPiece, capturedPieces } = diffLudoState(prevState, gameState)

    // 1. Dice roll arrival (local or remote)
    if (rolled) {
      clearScheduledTimers()
      const elapsed = Date.now() - rollStartTimeRef.current
      const isLocalPending = rollStartTimeRef.current > 0 && elapsed < 3000
      const tumbleMs = reducedMotion ? 20 : isLocalPending ? Math.max(40, 320 - elapsed) : 340

      // Keep die visually on the roller's starting corner while tumbling & showing outcome
      setVisualTurnIdx(rolled.playerIndex)
      setNoMovesFlash(false)

      if (!isLocalPending) {
        playSoundRef.current('dice_roll')
        setDiceAnim((prev) => ({
          value: rolled.value,
          rollSeq: prev.rollSeq + 1,
          phase: 'tumbling',
        }))
      } else {
        setDiceAnim((prev) => ({ ...prev, value: rolled.value }))
      }

      rollStartTimeRef.current = 0
      setIsDiceSettling(true)

      scheduleTimer(() => {
        playKeyThock(185)
        setDiceAnim((prev) => ({
          ...prev,
          value: rolled.value,
          phase: 'landing',
        }))

        if (rolled.noMoves) {
          setNoMovesFlash(true)
          scheduleTimer(() => {
            setNoMovesFlash(false)
            setVisualTurnIdx(null)
            setDiceAnim((prev) => ({ ...prev, phase: 'idle' }))
            setIsDiceSettling(false)
            setIsRollLocked(false)
          }, reducedMotion ? 40 : 680)
        } else {
          setVisualTurnIdx(null)
          setIsDiceSettling(false)
          setIsRollLocked(false)
          scheduleTimer(() => {
            setDiceAnim((prev) => ({ ...prev, phase: 'idle' }))
          }, reducedMotion ? 20 : 260)
        }
      }, tumbleMs)
      return
    }

    // 2. Tile-by-tile movement + reverse capture retreat
    if (movedPiece) {
      clearScheduledTimers()
      setVisualTurnIdx(null)
      setNoMovesFlash(false)
      setIsRollLocked(false)
      setIsDiceSettling(false)

      const { key: moverKey, colorIndex, path, toSteps } = movedPiece
      const stepDelay = reducedMotion ? 16 : 105

      // Cancel any old capture timer if mover itself is somehow re-entering
      if (captureTimersRef.current[moverKey]) {
        clearTimeout(captureTimersRef.current[moverKey])
        delete captureTimersRef.current[moverKey]
      }

      // Hold captured opponent pawns at their pre-capture square until mover impacts
      if (capturedPieces.length > 0) {
        setCaptureStepsMap((prev) => {
          const next = { ...prev }
          capturedPieces.forEach((cap) => {
            next[cap.key] = cap.fromSteps
          })
          return next
        })
      }

      if (path.length > 0) {
        setMoverStepsMap({ [moverKey]: path[0] })
      }
      setHoppingKey(moverKey)
      playSoundRef.current('piece_move')

      const walkStep = (idx) => {
        const currentStep = path[idx]
        setMoverStepsMap({ [moverKey]: currentStep })
        setHoppingKey(moverKey)
        if (idx > 0) playKeyThock(210 + idx * 14)

        if (idx < path.length - 1) {
          scheduleTimer(() => walkStep(idx + 1), stepDelay)
        } else {
          scheduleTimer(() => {
            setHoppingKey(null)
            setMoverStepsMap({})
            const landCoords = getBoardCoords(colorIndex, movedPiece.pieceId, toSteps)
            const pal = COLOR_PALETTES[COLORS[colorIndex]] || COLOR_PALETTES.red

            if (capturedPieces.length > 0) {
              playSoundRef.current('piece_capture')
              playKeyThock(115)
              setBurstEffect({
                id: Date.now(),
                rawRow: landCoords.row,
                rawCol: landCoords.col,
                color: '#f06553',
              })
              capturedPieces.forEach((cap) => startReverseRetreat(cap))
              scheduleTimer(() => setBurstEffect(null), 600)
            } else if (toSteps === 56) {
              playWarmChime()
              setBurstEffect({
                id: Date.now(),
                rawRow: landCoords.row,
                rawCol: landCoords.col,
                color: pal.highlight,
              })
              scheduleTimer(() => setBurstEffect(null), 650)
            }
          }, reducedMotion ? 16 : 90)
        }
      }

      if (path.length > 0) {
        walkStep(0)
      }
      return
    }

    setVisualTurnIdx(null)
    setNoMovesFlash(false)
    setIsRollLocked(false)
    setIsDiceSettling(false)
  }, [gameState, clearScheduledTimers, scheduleTimer, startReverseRetreat, reducedMotion])

  // Player & turn identification
  const currentIdx = gameState?.current_player_index ?? 0
  const displayTurnIdx = visualTurnIdx !== null ? visualTurnIdx : currentIdx
  const currentGamePlayer = gameState?.players?.[currentIdx]
  const displayTurnGamePlayer = gameState?.players?.[displayTurnIdx]

  const currentRoomPlayer =
    players.find(
      (p) =>
        p.name &&
        currentGamePlayer?.name &&
        p.name.trim().toLowerCase() === currentGamePlayer.name.trim().toLowerCase()
    ) || players[currentIdx]

  const isMyTurn = Boolean(
    currentRoomPlayer?.socket_id === socketId ||
      (currentGamePlayer?.name &&
        myName &&
        currentGamePlayer.name.trim().toLowerCase() === myName.trim().toLowerCase())
  )

  const myPlayerInfo = useMemo(() => {
    if (!gameState?.players) return null
    const byName = gameState.players.find(
      (p) => myName && p.name?.trim().toLowerCase() === myName.trim().toLowerCase()
    )
    if (byName) return byName
    const byRoomIdx = players.findIndex((p) => p.socket_id === socketId)
    if (byRoomIdx >= 0 && gameState.players[byRoomIdx]) {
      return gameState.players[byRoomIdx]
    }
    return gameState.players[0]
  }, [gameState?.players, players, socketId, myName])

  const myColorIndex = myPlayerInfo?.color_index ?? 0
  const rotationTurns = getBoardRotation(myColorIndex)
  const activeColorIndex = displayTurnGamePlayer?.color_index ?? 0

  const isAnimatingMover = Boolean(hoppingKey)
  const canRoll =
    Boolean(gameState) &&
    isMyTurn &&
    visualTurnIdx === null &&
    gameState.phase === 'roll' &&
    !isRollLocked &&
    !isDiceSettling &&
    !isAnimatingMover &&
    status !== 'finished'

  const validMovePieces = useMemo(() => {
    if (
      !gameState ||
      !isMyTurn ||
      visualTurnIdx !== null ||
      gameState.phase !== 'move' ||
      isDiceSettling ||
      isAnimatingMover
    ) {
      return []
    }
    return getValidMoves(gameState, myColorIndex, gameState.dice_value)
  }, [gameState, isMyTurn, visualTurnIdx, myColorIndex, isDiceSettling, isAnimatingMover])

  const validDestinations = useMemo(() => {
    if (!myPlayerInfo || !gameState?.dice_value || validMovePieces.length === 0) return []
    return validMovePieces
      .map((pid) => {
        const piece = myPlayerInfo.pieces?.find((p) => p.id === pid)
        if (!piece) return null
        const toSteps = getDestinationSteps(piece.steps, gameState.dice_value)
        if (toSteps === null) return null
        return {
          pieceId: pid,
          fromSteps: piece.steps,
          toSteps,
          coords: rotateBoardCoords(getBoardCoords(myColorIndex, pid, toSteps), rotationTurns),
          isCapture: willCaptureAtDestination(gameState, myColorIndex, toSteps),
        }
      })
      .filter(Boolean)
  }, [myPlayerInfo, gameState, validMovePieces, myColorIndex, rotationTurns])

  const activePreviewPieceId =
    hoveredPieceId ?? (validMovePieces.length === 1 ? validMovePieces[0] : null)

  const previewDestination = useMemo(() => {
    if (activePreviewPieceId === null) return null
    return validDestinations.find((d) => d.pieceId === activePreviewPieceId) || null
  }, [activePreviewPieceId, validDestinations])

  const previewPathCoords = useMemo(() => {
    if (!previewDestination) return []
    const seq = getStepPath(previewDestination.fromSteps, previewDestination.toSteps)
    return seq
      .slice(0, -1)
      .map((s) => rotateBoardCoords(getBoardCoords(myColorIndex, previewDestination.pieceId, s), rotationTurns))
  }, [previewDestination, myColorIndex, rotationTurns])

  const handleRoll = useCallback(() => {
    if (!canRoll) return
    setIsRollLocked(true)
    rollStartTimeRef.current = Date.now()
    playSound('dice_roll')

    setDiceAnim((prev) => ({
      ...prev,
      rollSeq: prev.rollSeq + 1,
      phase: 'tumbling',
    }))

    socket.emit(EVENTS.GAME_ACTION, { action_type: 'roll_dice', payload: {} })

    scheduleTimer(() => {
      if (rollStartTimeRef.current > 0) {
        rollStartTimeRef.current = 0
        setIsRollLocked(false)
        setDiceAnim((prev) => ({ ...prev, phase: 'idle' }))
      }
    }, 8000)
  }, [canRoll, playSound, scheduleTimer])

  const executeMovePiece = useCallback(
    (pieceId) => {
      if (!isMyTurn || gameState?.phase !== 'move' || isDiceSettling || isAnimatingMover) return
      if (!validMovePieces.includes(pieceId)) return
      setHoveredPieceId(null)
      playSnap()
      socket.emit(EVENTS.GAME_ACTION, {
        action_type: 'move_piece',
        payload: { piece_id: pieceId },
      })
    },
    [isMyTurn, gameState?.phase, isDiceSettling, isAnimatingMover, validMovePieces]
  )

  // Compute all pieces with active forward or reverse visual step overrides + clustering
  const renderedPieces = useMemo(() => {
    if (!gameState?.players) return []
    const items = []
    gameState.players.forEach((p) => {
      p.pieces.forEach((piece) => {
        const key = `${p.color_index}-${piece.id}`
        const effSteps =
          moverStepsMap[key] !== undefined
            ? moverStepsMap[key]
            : captureStepsMap[key] !== undefined
            ? captureStepsMap[key]
            : piece.steps
        const coords = rotateBoardCoords(
          getBoardCoords(p.color_index, piece.id, effSteps),
          rotationTurns
        )
        const coordKey = `${coords.row.toFixed(2)},${coords.col.toFixed(2)}`
        items.push({
          key,
          colorIndex: p.color_index,
          pieceId: piece.id,
          steps: effSteps,
          coords,
          coordKey,
        })
      })
    })

    const groups = new Map()
    items.forEach((item) => {
      if (!groups.has(item.coordKey)) groups.set(item.coordKey, [])
      groups.get(item.coordKey).push(item)
    })

    return items.map((item) => {
      const bucket = groups.get(item.coordKey)
      const idxInCell = bucket.indexOf(item)
      const clusterOffset = getClusterTransform(idxInCell, bucket.length)
      return {
        ...item,
        clusterOffset,
      }
    })
  }, [gameState?.players, moverStepsMap, captureStepsMap, rotationTurns])

  const rotatedBurstEffect = useMemo(() => {
    if (!burstEffect) return null
    const rotated = rotateBoardCoords(
      { row: burstEffect.rawRow, col: burstEffect.rawCol },
      rotationTurns
    )
    return {
      id: burstEffect.id,
      row: rotated.row,
      col: rotated.col,
      color: burstEffect.color,
    }
  }, [burstEffect, rotationTurns])

  if (!gameState) {
    return (
      <div className="flex items-center justify-center h-full tabletop-surface font-mono text-xs text-[#8a919e]">
        Loading Ludo table...
      </div>
    )
  }

  const occupiedColorIndices = gameState.players?.map((p) => p.color_index) || [0, 2]
  const winnerPlayer = gameState.players?.find((p) => p.is_finished)

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full px-2 sm:px-4 py-2 tabletop-surface overflow-y-auto overflow-x-hidden">
      <div className="absolute inset-0 pointer-events-none tabletop-dots opacity-45" />
      <div className="absolute inset-0 pointer-events-none tabletop-grain" />

      {/* ── Unified All-In-One Physical Ludo Table (Everything inside the table) ── */}
      <div
        className="relative z-10 w-fit max-w-full mx-auto rounded-[24px] sm:rounded-[30px] p-2.5 sm:p-4 bg-[#151820] border border-white/[0.09] my-auto"
        style={{
          boxShadow:
            '0 28px 68px rgba(0, 0, 0, 0.72), 0 6px 0 #0b0d12, inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        }}
      >
        {/* Subtle table corner fasteners */}
        {['top-2.5 left-2.5', 'top-2.5 right-2.5', 'bottom-2.5 left-2.5', 'bottom-2.5 right-2.5'].map(
          (pos) => (
            <span
              key={pos}
              className={`hidden sm:block absolute ${pos} w-1.5 h-1.5 rounded-full bg-[#2b3140] border border-amber-400/20 pointer-events-none`}
            />
          )
        )}

        <div className="grid grid-cols-2 md:grid-cols-[150px_auto_150px] lg:grid-cols-[172px_auto_172px] md:grid-rows-2 items-center gap-2.5 sm:gap-3.5 md:gap-4">
          {/* 4 Starting Corner Pods rotated so local player is always Bottom-Left */}
          {RENDER_SLOT_ORDER.map((screenSlot) => {
            const colorIndex = (screenSlot - rotationTurns + 4) % 4
            const className = SCREEN_CORNER_CLASSES[screenSlot]
            const gameP = gameState.players?.find((p) => p.color_index === colorIndex) || null
            const roomP = gameP
              ? players.find(
                  (rp) => rp.name?.trim().toLowerCase() === gameP.name?.trim().toLowerCase()
                )
              : null
            const isOnline = roomP ? roomP.is_connected : true
            const isTurn =
              Boolean(gameP) &&
              displayTurnGamePlayer?.color_index === colorIndex &&
              status !== 'finished' &&
              gameState.phase !== 'finished'
            const isMe = Boolean(gameP) && colorIndex === myColorIndex

            return (
              <div key={screenSlot} className={className}>
                <LudoCornerPod
                  colorIndex={colorIndex}
                  player={gameP}
                  isOnline={isOnline}
                  isMe={isMe}
                  isTurn={isTurn}
                  phase={gameState.phase}
                  consecutiveSixes={gameState.consecutive_sixes}
                  diceAnim={diceAnim}
                  canRoll={isTurn && canRoll}
                  noMovesFlash={isTurn && noMovesFlash}
                  onRoll={handleRoll}
                />
              </div>
            )
          })}

          {/* Center 15x15 Sculpted Ludo Board */}
          <div className="col-span-2 order-3 md:col-span-1 md:col-start-2 md:row-start-1 md:row-span-2 flex items-center justify-center">
            <LudoBoard
              rotationTurns={rotationTurns}
              activeColorIndex={activeColorIndex}
              occupiedColorIndices={occupiedColorIndices}
              validDestinations={validDestinations}
              previewDestination={previewDestination}
              previewPathCoords={previewPathCoords}
              burstEffect={rotatedBurstEffect}
              onDestinationClick={executeMovePiece}
            >
              {renderedPieces.map((item) => {
                const isSelectable =
                  isMyTurn &&
                  visualTurnIdx === null &&
                  gameState.phase === 'move' &&
                  !isDiceSettling &&
                  !isAnimatingMover &&
                  item.colorIndex === myColorIndex &&
                  validMovePieces.includes(item.pieceId)

                return (
                  <LudoPiece
                    key={item.key}
                    pieceId={item.pieceId}
                    colorIndex={item.colorIndex}
                    coords={item.coords}
                    steps={item.steps}
                    isSelectable={isSelectable}
                    isHopping={hoppingKey === item.key}
                    isCaptured={capturedKey === item.key}
                    isRetreating={Boolean(retreatingKeys[item.key])}
                    clusterOffset={item.clusterOffset}
                    onSelect={executeMovePiece}
                    onHoverStart={(pid) => setHoveredPieceId(pid)}
                    onHoverEnd={() => setHoveredPieceId(null)}
                  />
                )
              })}
            </LudoBoard>
          </div>
        </div>
      </div>

      {status === 'finished' && (
        <WinScreen winnerName={winnerPlayer?.name} reason="normal" />
      )}
    </div>
  )
}
