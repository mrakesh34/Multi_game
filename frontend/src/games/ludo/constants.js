/**
 * FILE: frontend/src/games/ludo/constants.js
 * PURPOSE: Authoritative board layout, coordinates, track path, safe squares,
 *          and 3D ceramic/tabletop material palettes for Ludo.
 */

export const BOARD_SIZE = 15

export const COLORS = ['red', 'green', 'yellow', 'blue']

export const COLOR_HEX = {
  red:    '#dc4a38',
  green:  '#109e6b',
  yellow: '#e59a1a',
  blue:   '#2e78b8',
}

export const COLOR_PALETTES = {
  red: {
    name: 'Crimson',
    solid: '#dc4a38',
    highlight: '#f27968',
    deep: '#8b2115',
    rim: 'rgba(242, 121, 104, 0.55)',
    glow: 'rgba(220, 74, 56, 0.35)',
    tint: 'rgba(220, 74, 56, 0.14)',
    text: '#fca5a5',
  },
  green: {
    name: 'Emerald',
    solid: '#109e6b',
    highlight: '#38d399',
    deep: '#06573b',
    rim: 'rgba(56, 211, 153, 0.55)',
    glow: 'rgba(16, 158, 107, 0.35)',
    tint: 'rgba(16, 158, 107, 0.14)',
    text: '#6ee7b7',
  },
  yellow: {
    name: 'Amber',
    solid: '#e59a1a',
    highlight: '#fbbf24',
    deep: '#8e5504',
    rim: 'rgba(251, 191, 36, 0.55)',
    glow: 'rgba(229, 154, 26, 0.35)',
    tint: 'rgba(229, 154, 26, 0.14)',
    text: '#fde68a',
  },
  blue: {
    name: 'Cobalt',
    solid: '#2e78b8',
    highlight: '#63a9e6',
    deep: '#16436b',
    rim: 'rgba(99, 169, 230, 0.55)',
    glow: 'rgba(46, 120, 184, 0.35)',
    tint: 'rgba(46, 120, 184, 0.14)',
    text: '#93c5fd',
  },
}

export const PLAYER_STARTS = [0, 13, 26, 39]

export const OUTER_TRACK_LEN = 52

export const SAFE_SQUARES = [0, 8, 13, 21, 26, 34, 39, 47]

/**
 * Standard 52-square outer track coordinate map on 15x15 grid.
 * Starts from Red's entry point (row 6, col 1) and circles clockwise.
 */
export const BOARD_PATH = [
  /* 0 - Red start */ { row: 6, col: 1 },
  { row: 6, col: 2 },
  { row: 6, col: 3 },
  { row: 6, col: 4 },
  { row: 6, col: 5 },
  { row: 5, col: 6 },
  { row: 4, col: 6 },
  { row: 3, col: 6 },
  /* 8 - Safe */ { row: 2, col: 6 },
  { row: 1, col: 6 },
  { row: 0, col: 6 },
  { row: 0, col: 7 },
  { row: 0, col: 8 },
  /* 13 - Green start */ { row: 1, col: 8 },
  { row: 2, col: 8 },
  { row: 3, col: 8 },
  { row: 4, col: 8 },
  { row: 5, col: 8 },
  { row: 6, col: 9 },
  { row: 6, col: 10 },
  { row: 6, col: 11 },
  /* 21 - Safe */ { row: 6, col: 12 },
  { row: 6, col: 13 },
  { row: 6, col: 14 },
  { row: 7, col: 14 },
  { row: 8, col: 14 },
  /* 26 - Yellow start */ { row: 8, col: 13 },
  { row: 8, col: 12 },
  { row: 8, col: 11 },
  { row: 8, col: 10 },
  { row: 8, col: 9 },
  { row: 9, col: 8 },
  { row: 10, col: 8 },
  { row: 11, col: 8 },
  /* 34 - Safe */ { row: 12, col: 8 },
  { row: 13, col: 8 },
  { row: 14, col: 8 },
  { row: 14, col: 7 },
  { row: 14, col: 6 },
  /* 39 - Blue start */ { row: 13, col: 6 },
  { row: 12, col: 6 },
  { row: 11, col: 6 },
  { row: 10, col: 6 },
  { row: 9, col: 6 },
  { row: 8, col: 5 },
  { row: 8, col: 4 },
  { row: 8, col: 3 },
  /* 47 - Safe */ { row: 8, col: 2 },
  { row: 8, col: 1 },
  { row: 8, col: 0 },
  { row: 7, col: 0 },
  { row: 6, col: 0 },
]

/** Private home columns for each color (steps 51 to 55). */
export const HOME_COLUMNS = {
  red: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
  ],
  green: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
  ],
  yellow: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
  ],
  blue: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
  ],
}

/** Yard base sockets for each color (steps = -1). */
export const HOME_BASE_POSITIONS = {
  red: [
    { row: 1.5, col: 1.5 },
    { row: 1.5, col: 3.5 },
    { row: 3.5, col: 1.5 },
    { row: 3.5, col: 3.5 },
  ],
  green: [
    { row: 1.5, col: 10.5 },
    { row: 1.5, col: 12.5 },
    { row: 3.5, col: 10.5 },
    { row: 3.5, col: 12.5 },
  ],
  yellow: [
    { row: 10.5, col: 10.5 },
    { row: 10.5, col: 12.5 },
    { row: 12.5, col: 10.5 },
    { row: 12.5, col: 12.5 },
  ],
  blue: [
    { row: 10.5, col: 1.5 },
    { row: 10.5, col: 3.5 },
    { row: 12.5, col: 1.5 },
    { row: 12.5, col: 3.5 },
  ],
}

/** Center finish coordinates (step = 56) */
export const CENTER_HOME = {
  red:    { row: 7, col: 6 },
  green:  { row: 6, col: 7 },
  yellow: { row: 7, col: 8 },
  blue:   { row: 8, col: 7 },
}
