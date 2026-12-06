/**
 * FILE: frontend/src/games/ludo/gameLogic.js
 * PURPOSE: Pure calculations for Ludo piece coordinates, valid moves,
 *          tile-by-tile movement paths, destination previews, capture detection,
 *          and cell clustering offsets.
 */

import {
  BOARD_PATH,
  HOME_COLUMNS,
  HOME_BASE_POSITIONS,
  CENTER_HOME,
  COLORS,
  PLAYER_STARTS,
  OUTER_TRACK_LEN,
  SAFE_SQUARES,
} from './constants.js'

export function getGlobalPos(colorIndex, steps) {
  if (steps < 0 || steps > 50) return null
  return (PLAYER_STARTS[colorIndex] + steps) % OUTER_TRACK_LEN
}

/**
 * Number of 90-degree clockwise turns needed to place `myColorIndex`
 * at the Bottom-Left starting corner of the local player's screen.
 *   Red (0) -> 3 (270° CW), Green (1) -> 2 (180°), Yellow (2) -> 1 (90° CW), Blue (3) -> 0
 */
export function getBoardRotation(myColorIndex = 0) {
  const safeColor = ((Number(myColorIndex) || 0) % 4 + 4) % 4
  return (3 - safeColor) % 4
}

/**
 * Rotate a 1x1 cell coordinate `{ row, col }` on the 15x15 grid
 * by `rotationTurns` (0..3) 90-degree clockwise steps.
 */
export function rotateBoardCoords(coords, rotationTurns = 0) {
  if (!coords) return { row: 7, col: 7 }
  const q = ((rotationTurns % 4) + 4) % 4
  const { row: r, col: c } = coords
  if (q === 1) return { row: c, col: 14 - r }
  if (q === 2) return { row: 14 - r, col: 14 - c }
  if (q === 3) return { row: 14 - c, col: r }
  return { row: r, col: c }
}

export function getBoardCoords(colorIndex, pieceId, steps) {
  const color = COLORS[colorIndex] || 'red'

  // In Yard
  if (steps === -1) {
    return HOME_BASE_POSITIONS[color][pieceId] || { row: 1.5, col: 1.5 }
  }

  // On Outer Track (steps 0 to 50)
  if (steps >= 0 && steps <= 50) {
    const globalPos = getGlobalPos(colorIndex, steps)
    return BOARD_PATH[globalPos]
  }

  // In Home Column (steps 51 to 55)
  if (steps >= 51 && steps <= 55) {
    const colIndex = steps - 51
    return HOME_COLUMNS[color][colIndex]
  }

  // Reached Home (step 56)
  if (steps === 56) {
    return CENTER_HOME[color]
  }

  return { row: 7, col: 7 }
}

export function getValidMoves(gameState, myColorIndex, diceValue) {
  if (!gameState || !diceValue) return []
  const current = gameState.players?.find(p => p.color_index === myColorIndex)
  if (!current) return []

  const valid = []
  for (const piece of current.pieces) {
    const s = piece.steps
    if (s === 56) continue
    if (s === -1) {
      if (diceValue === 6) valid.push(piece.id)
    } else if (s + diceValue <= 56) {
      valid.push(piece.id)
    }
  }
  return valid
}

/** Return the resulting step value for a legal move, or null if illegal. */
export function getDestinationSteps(fromSteps, diceValue) {
  if (!diceValue) return null
  if (fromSteps === 56) return null
  if (fromSteps === -1) return diceValue === 6 ? 0 : null
  if (fromSteps + diceValue <= 56) return fromSteps + diceValue
  return null
}

/**
 * Build the exact tile-by-tile sequence of step values from `fromSteps` to `toSteps`.
 * Example: (-1 -> 0) returns [0]; (10 -> 14) returns [11, 12, 13, 14].
 */
export function getStepPath(fromSteps, toSteps) {
  if (fromSteps === toSteps) return []
  if (fromSteps === -1 && toSteps >= 0) {
    const path = [0]
    for (let s = 1; s <= toSteps; s++) path.push(s)
    return path
  }
  if (toSteps > fromSteps) {
    const path = []
    for (let s = fromSteps + 1; s <= toSteps; s++) path.push(s)
    return path
  }
  return [toSteps]
}

/**
 * Build the exact reverse step-by-step retreat path from `fromSteps` back to yard (-1).
 * Example: captured at 4 -> [3, 2, 1, 0, -1]; captured at 0 -> [-1].
 */
export function getReverseStepPath(fromSteps) {
  if (fromSteps < 0) return []
  const path = []
  for (let s = fromSteps - 1; s >= 0; s--) {
    path.push(s)
  }
  path.push(-1)
  return path
}

/** Check whether moving `colorIndex` to `toSteps` would capture any opponent piece. */
export function willCaptureAtDestination(gameState, colorIndex, toSteps) {
  if (!gameState || toSteps < 0 || toSteps > 50) return false
  const myGlobal = getGlobalPos(colorIndex, toSteps)
  if (myGlobal === null || SAFE_SQUARES.includes(myGlobal)) return false

  return Boolean(
    gameState.players?.some(p => {
      if (p.color_index === colorIndex) return false
      return p.pieces?.some(
        op => op.steps >= 0 && op.steps <= 50 && getGlobalPos(p.color_index, op.steps) === myGlobal
      )
    })
  )
}

/**
 * Parse a dice value from backend `last_action_summary` (e.g. "Alice rolled 4").
 * Used when a player rolls and has no valid moves, causing backend to reset dice_value=None.
 */
export function parseRollFromSummary(summary) {
  if (!summary || typeof summary !== 'string') return null
  const match = summary.match(/rolled\s+([1-6])\b/i)
  return match ? Number(match[1]) : null
}

/**
 * Compute positional offset (in cell fraction) & scale when multiple tokens share a square.
 */
export function getClusterTransform(indexInCell, totalInCell) {
  if (totalInCell <= 1) return { dx: 0, dy: 0, scale: 1 }
  if (totalInCell === 2) {
    return indexInCell === 0
      ? { dx: -0.17, dy: -0.12, scale: 0.82 }
      : { dx: 0.17, dy: 0.14, scale: 0.82 }
  }
  if (totalInCell === 3) {
    const offsets = [
      { dx: 0, dy: -0.19, scale: 0.74 },
      { dx: -0.19, dy: 0.16, scale: 0.74 },
      { dx: 0.19, dy: 0.16, scale: 0.74 },
    ]
    return offsets[indexInCell % 3]
  }
  const offsets = [
    { dx: -0.18, dy: -0.18, scale: 0.68 },
    { dx: 0.18, dy: -0.18, scale: 0.68 },
    { dx: -0.18, dy: 0.18, scale: 0.68 },
    { dx: 0.18, dy: 0.18, scale: 0.68 },
  ]
  return offsets[indexInCell % 4]
}

/**
 * Diff two Ludo gameStates to extract:
 *   - rolled: { value, playerIndex, noMoves } | null
 *   - movedPiece: { key, colorIndex, pieceId, fromSteps, toSteps, path } | null
 *   - capturedPieces: Array<{ key, colorIndex, pieceId, fromSteps }>
 */
export function diffLudoState(prevState, nextState) {
  if (!prevState || !nextState) {
    return { rolled: null, movedPiece: null, capturedPieces: [] }
  }

  let movedPiece = null
  const capturedPieces = []

  const prevPlayers = prevState.players || []
  const nextPlayers = nextState.players || []

  for (let pi = 0; pi < nextPlayers.length; pi++) {
    const prevP = prevPlayers[pi]
    const nextP = nextPlayers[pi]
    if (!prevP || !nextP) continue

    for (let k = 0; k < nextP.pieces.length; k++) {
      const pOld = prevP.pieces[k]
      const pNew = nextP.pieces[k]
      if (!pOld || !pNew) continue

      const key = `${nextP.color_index}-${pNew.id}`
      if (pNew.steps > pOld.steps) {
        movedPiece = {
          key,
          colorIndex: nextP.color_index,
          pieceId: pNew.id,
          fromSteps: pOld.steps,
          toSteps: pNew.steps,
          path: getStepPath(pOld.steps, pNew.steps),
        }
      } else if (pOld.steps >= 0 && pNew.steps === -1) {
        capturedPieces.push({
          key,
          colorIndex: nextP.color_index,
          pieceId: pNew.id,
          fromSteps: pOld.steps,
        })
      }
    }
  }

  let rolled = null
  if (!movedPiece) {
    if (prevState.phase === 'roll' && nextState.phase === 'move' && nextState.dice_value) {
      rolled = {
        value: nextState.dice_value,
        playerIndex: nextState.current_player_index,
        noMoves: false,
      }
    } else if (
      prevState.phase === 'roll' &&
      nextState.phase === 'roll' &&
      nextState.current_player_index !== prevState.current_player_index
    ) {
      const parsed = parseRollFromSummary(nextState.last_action_summary)
      if (parsed) {
        rolled = {
          value: parsed,
          playerIndex: prevState.current_player_index,
          noMoves: true,
        }
      }
    }
  }

  return { rolled, movedPiece, capturedPieces }
}
