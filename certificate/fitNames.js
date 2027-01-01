import { Font } from '@react-pdf/renderer'

// Must match the font used by the `name` and `chairName` styles.
const NAME_FONT = { fontFamily: 'NotoSans', fontWeight: 700 }

// Keeps rounding in the layout engine from wrapping a name that only just fits.
const SAFETY = 0.99

// Two lines take twice the height, so they start from a smaller size.
const TWO_LINE_SCALE = 0.75

// react-pdf may break a line at any ordinary space, even when the line fits.
const NBSP = '\u00a0'

// Await this before rendering to get exact measurements. Without it the first
// certificate after a server start falls back to estimateWidth().
export const loadNameFont = () => Font.load(NAME_FONT)

// Letter widths of bold Noto Sans at 1pt, rounded up so names never overflow.
const LETTER_WIDTHS = [
  [0.225, '’'],
  [0.275, " '"],
  [0.3, 'ijlı.,'],
  [0.325, 'ł-'],
  [0.35, 'J'],
  [0.4, 'fI'],
  [0.45, 'rt'],
  [0.5, 'z'],
  [0.525, 'cs'],
  [0.55, 'F'],
  [0.575, 'vyELSŁ'],
  [0.6, 'aexTZ'],
  [0.625, 'koPø'],
  [0.65, 'bdghnpquCVYđ'],
  [0.675, 'BKRX'],
  [0.7, 'A'],
  [0.725, 'Gß'],
  [0.75, 'DĐ'],
  [0.775, 'HU'],
  [0.8, 'OQØ'],
  [0.825, 'N'],
  [0.875, 'w'],
  [0.925, 'æ'],
  [0.95, 'M'],
  [0.975, 'mWÆŒ'],
  [1, 'œ'],
]
const OTHER_LETTER_WIDTH = 1

const letterWidth = (letter) => {
  const entry = LETTER_WIDTHS.find(([, letters]) => letters.includes(letter))
  return entry ? entry[0] : OTHER_LETTER_WIDTH
}

// Width of `text` at 1pt without the font. Accents don't change a letter's width.
const estimateWidth = (text) =>
  [...text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')]
    .map(letterWidth)
    .reduce((sum, width) => sum + width, 0)

// Width of `text` in points when set at 1pt.
const unitWidth = (text) => {
  const font = Font.getFont(NAME_FONT)?.data
  return font ? font.layout(text).advanceWidth / font.unitsPerEm : estimateWidth(text)
}

// Largest size, up to maxSize, at which every line fits into maxWidth.
const fitSize = (names, maxSize, maxWidth) => {
  const widest = Math.max(0, ...names.flat().map(unitWidth))
  return Math.min(maxSize, (maxWidth * SAFETY) / widest)
}

/**
 * Fits people's names into maxWidth without ever splitting a first or last name.
 *
 * 1. Full name on one line, shrinking from maxSize down to minSize.
 * 2. If that is not enough: first name on one line, last name on the next,
 *    as large as fits, up to TWO_LINE_SCALE of maxSize.
 *
 * People are { firstName, lastName }, or { name } when the parts are unknown.
 * All people get the same size and the same number of lines, so a row of
 * names stays aligned. Returns { fontSize, names }, one string per person.
 */
export function fitNames(people, { maxSize, minSize, maxWidth }) {
  const parts = people.map(({ firstName, lastName, name }) => {
    const split = [firstName, lastName].map((part) => (part || '').trim()).filter(Boolean)
    // Only a full name is known: keep it in one piece
    return split.length > 0 ? split : [(name || '').trim()]
  })

  const oneLine = parts.map((p) => [p.join(' ')])
  const oneLineSize = fitSize(oneLine, maxSize, maxWidth)
  const fits = oneLineSize >= minSize

  const lines = fits ? oneLine : parts
  return {
    fontSize: fits ? oneLineSize : fitSize(parts, maxSize * TWO_LINE_SCALE, maxWidth),
    names: lines.map((l) => l.join('\n').replace(/ +/g, NBSP)),
  }
}

// hyphenationCallback that turns off react-pdf's automatic hyphenation.
export const keepWordsWhole = (word) => [word]
