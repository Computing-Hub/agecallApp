/**
 * A teaching-first Sudoku engine.
 *
 * The point of this module is not to solve puzzles quickly — it is to be able to say, in
 * plain English, *why* a particular number belongs in a particular square. Every solving
 * step it returns carries the human reasoning that produced it, so the game can hand the
 * player an argument rather than an answer.
 *
 * It is size-agnostic: a "shape" is a box height and a box width, so 4x4 (2x2 boxes),
 * 6x6 (2x3 boxes) and classic 9x9 (3x3 boxes) all run through the same code. The early
 * teaching levels use the small grids, where the whole board fits in one thought.
 */

export interface SudokuShape {
  /** Height of one box, in cells. */
  boxRows: number;
  /** Width of one box, in cells. */
  boxCols: number;
  /** Side length of the whole grid (also the largest digit). */
  size: number;
}

/** Row-major cell values, `0` meaning empty. Length is always `size * size`. */
export type Grid = number[];

export type Technique =
  | 'last-free-cell'
  | 'hidden-single-box'
  | 'hidden-single-line'
  | 'naked-single'
  | 'naked-pair'
  | 'pointing'
  | 'from-solution';

/** Techniques that place a number; the rest only rule candidates out. */
const PLACEMENT_TECHNIQUES: Technique[] = [
  'last-free-cell',
  'hidden-single-box',
  'hidden-single-line',
  'naked-single',
];

export const TECHNIQUE_NAMES: Record<Technique, string> = {
  'last-free-cell': 'Last empty square',
  'hidden-single-box': 'Only home in the box',
  'hidden-single-line': 'Only home in the line',
  'naked-single': 'Only number that fits',
  'naked-pair': 'Locked pair',
  pointing: 'Pointing pair',
  'from-solution': 'Answer revealed',
};

export interface SudokuStep {
  kind: 'place' | 'eliminate';
  technique: Technique;
  /** Target cell index for a placement (`-1` for a pure elimination step). */
  cell: number;
  /** Digit to write for a placement (`0` for a pure elimination step). */
  value: number;
  /** One-line summary, e.g. "Only 4 fits in row 3, column 7". */
  title: string;
  /** Where to look, before the answer is given away. */
  lookHere: string;
  /** The reasoning chain, one short sentence per line. */
  because: string[];
  /** The whole row / column / box the step is about — spotlighted before the answer is. */
  regionCells: number[];
  /** Cells to spotlight as the subject of the step. */
  focusCells: number[];
  /** Cells that supply the evidence (the numbers doing the ruling out). */
  supportCells: number[];
  /** Candidates removed by an elimination step. */
  eliminated: { cell: number; values: number[] }[];
  /** Eliminations that had to happen first for this placement to become visible. */
  prerequisites: SudokuStep[];
}

export interface Unit {
  kind: 'row' | 'col' | 'box';
  index: number;
  cells: number[];
  label: string;
}

// ---------------------------------------------------------------------------
// Shape helpers
// ---------------------------------------------------------------------------

export function makeShape(boxRows: number, boxCols: number): SudokuShape {
  return { boxRows, boxCols, size: boxRows * boxCols };
}

export function cellIndex(shape: SudokuShape, row: number, col: number): number {
  return row * shape.size + col;
}

export function rowOf(shape: SudokuShape, cell: number): number {
  return Math.floor(cell / shape.size);
}

export function colOf(shape: SudokuShape, cell: number): number {
  return cell % shape.size;
}

/** Boxes are numbered left-to-right, top-to-bottom. */
export function boxOf(shape: SudokuShape, cell: number): number {
  const boxesPerRow = shape.size / shape.boxCols;
  return (
    Math.floor(rowOf(shape, cell) / shape.boxRows) * boxesPerRow +
    Math.floor(colOf(shape, cell) / shape.boxCols)
  );
}

/** "row 3, column 7" — the wording the on-board rulers are labelled with. */
export function cellName(shape: SudokuShape, cell: number): string {
  return `row ${rowOf(shape, cell) + 1}, column ${colOf(shape, cell) + 1}`;
}

const BAND_WORDS: Record<number, string[]> = {
  1: [''],
  2: ['top', 'bottom'],
  3: ['top', 'middle', 'bottom'],
};

const STACK_WORDS: Record<number, string[]> = {
  1: [''],
  2: ['left', 'right'],
  3: ['left', 'middle', 'right'],
};

function boxLabel(shape: SudokuShape, boxIndex: number): string {
  const boxesPerRow = shape.size / shape.boxCols;
  const boxesPerCol = shape.size / shape.boxRows;
  const band = Math.floor(boxIndex / boxesPerRow);
  const stack = boxIndex % boxesPerRow;
  const bandWord = BAND_WORDS[boxesPerCol]?.[band];
  const stackWord = STACK_WORDS[boxesPerRow]?.[stack];
  if (bandWord === undefined || stackWord === undefined) return `box ${boxIndex + 1}`;
  const words = [bandWord, stackWord].filter(Boolean).join('-');
  return words ? `the ${words} box` : 'the box';
}

const unitCache = new Map<string, Unit[]>();

/** Every row, column and box of the grid, with a human-readable name. */
export function unitsOf(shape: SudokuShape): Unit[] {
  const key = `${shape.boxRows}x${shape.boxCols}`;
  const cached = unitCache.get(key);
  if (cached) return cached;

  const units: Unit[] = [];
  const { size } = shape;

  for (let r = 0; r < size; r++) {
    const cells: number[] = [];
    for (let c = 0; c < size; c++) cells.push(cellIndex(shape, r, c));
    units.push({ kind: 'row', index: r, cells, label: `row ${r + 1}` });
  }

  for (let c = 0; c < size; c++) {
    const cells: number[] = [];
    for (let r = 0; r < size; r++) cells.push(cellIndex(shape, r, c));
    units.push({ kind: 'col', index: c, cells, label: `column ${c + 1}` });
  }

  for (let b = 0; b < size; b++) {
    const cells: number[] = [];
    for (let cell = 0; cell < size * size; cell++) {
      if (boxOf(shape, cell) === b) cells.push(cell);
    }
    units.push({ kind: 'box', index: b, cells, label: boxLabel(shape, b) });
  }

  unitCache.set(key, units);
  return units;
}

const peerCache = new Map<string, number[][]>();

/** For each cell, every other cell sharing its row, column or box. */
export function peersOf(shape: SudokuShape): number[][] {
  const key = `${shape.boxRows}x${shape.boxCols}`;
  const cached = peerCache.get(key);
  if (cached) return cached;

  const total = shape.size * shape.size;
  const peers: number[][] = [];
  for (let cell = 0; cell < total; cell++) {
    const set = new Set<number>();
    for (const unit of unitsOf(shape)) {
      if (!unit.cells.includes(cell)) continue;
      for (const other of unit.cells) if (other !== cell) set.add(other);
    }
    peers.push([...set]);
  }
  peerCache.set(key, peers);
  return peers;
}

// ---------------------------------------------------------------------------
// Candidate bitmasks
// ---------------------------------------------------------------------------

const bit = (value: number): number => 1 << (value - 1);

function fullMask(size: number): number {
  return (1 << size) - 1;
}

function maskDigits(mask: number, size: number): number[] {
  const digits: number[] = [];
  for (let v = 1; v <= size; v++) if (mask & bit(v)) digits.push(v);
  return digits;
}

function maskCount(mask: number): number {
  let count = 0;
  let m = mask;
  while (m) {
    m &= m - 1;
    count++;
  }
  return count;
}

/**
 * Candidate mask per cell: which digits the three rules still allow there.
 * Filled cells get `0`.
 */
export function candidateMasks(grid: Grid, shape: SudokuShape): number[] {
  const { size } = shape;
  const total = size * size;
  const full = fullMask(size);
  const rowUsed = new Array<number>(size).fill(0);
  const colUsed = new Array<number>(size).fill(0);
  const boxUsed = new Array<number>(size).fill(0);

  for (let cell = 0; cell < total; cell++) {
    const value = grid[cell];
    if (!value) continue;
    rowUsed[rowOf(shape, cell)] |= bit(value);
    colUsed[colOf(shape, cell)] |= bit(value);
    boxUsed[boxOf(shape, cell)] |= bit(value);
  }

  const masks = new Array<number>(total).fill(0);
  for (let cell = 0; cell < total; cell++) {
    if (grid[cell]) continue;
    masks[cell] =
      full &
      ~rowUsed[rowOf(shape, cell)] &
      ~colUsed[colOf(shape, cell)] &
      ~boxUsed[boxOf(shape, cell)];
  }
  return masks;
}

/** Digits still allowed in a cell, as a plain list. */
export function candidatesFor(grid: Grid, shape: SudokuShape, cell: number): number[] {
  return maskDigits(candidateMasks(grid, shape)[cell], shape.size);
}

/** Every cell's remaining candidates in one pass — the pencil marks the board draws. */
export function candidateLists(grid: Grid, shape: SudokuShape): number[][] {
  return candidateMasks(grid, shape).map(mask => maskDigits(mask, shape.size));
}

/** Peers already holding `value` — i.e. the reason `value` cannot go in `cell`. */
export function conflictsFor(
  grid: Grid,
  shape: SudokuShape,
  cell: number,
  value: number
): number[] {
  return peersOf(shape)[cell].filter(peer => grid[peer] === value);
}

/** Which rule a blocking peer breaks, worded for the hint text. */
function blockerReason(shape: SudokuShape, cell: number, blocker: number): string {
  if (rowOf(shape, cell) === rowOf(shape, blocker)) return `already in row ${rowOf(shape, cell) + 1}`;
  if (colOf(shape, cell) === colOf(shape, blocker)) {
    return `already in column ${colOf(shape, cell) + 1}`;
  }
  return `already in ${boxLabel(shape, boxOf(shape, cell))}`;
}

/** "in this row" / "in this column" / "in this box" — for wording that already names the cell. */
function unitWord(shape: SudokuShape, cell: number, blocker: number): string {
  if (rowOf(shape, cell) === rowOf(shape, blocker)) return 'row';
  if (colOf(shape, cell) === colOf(shape, blocker)) return 'column';
  return 'box';
}

/** The same fact in the few characters a number-pad button can spare. */
function shortBlockerReason(shape: SudokuShape, cell: number, blocker: number): string {
  if (rowOf(shape, cell) === rowOf(shape, blocker)) return `in row ${rowOf(shape, cell) + 1}`;
  if (colOf(shape, cell) === colOf(shape, blocker)) return `in column ${colOf(shape, cell) + 1}`;
  return 'in this box';
}

// ---------------------------------------------------------------------------
// Per-cell teaching analysis ("what fits here, and why not?")
// ---------------------------------------------------------------------------

export interface DigitVerdict {
  digit: number;
  possible: boolean;
  /** Empty when the digit fits. */
  reason: string;
  /** The same reason, abbreviated for the number pad. */
  short: string;
  /** The peer cells that rule the digit out, for highlighting. */
  blockers: number[];
}

export interface CellAnalysis {
  cell: number;
  name: string;
  value: number;
  verdicts: DigitVerdict[];
  possibleDigits: number[];
}

/**
 * The heart of the teaching aid: for one square, every digit with a verdict and the
 * cells responsible for it. Rendered as a list the player can read while they think,
 * which is a different job from the hint button (that one picks the next move for them).
 */
export function analyseCell(grid: Grid, shape: SudokuShape, cell: number): CellAnalysis {
  const verdicts: DigitVerdict[] = [];
  for (let digit = 1; digit <= shape.size; digit++) {
    const blockers = conflictsFor(grid, shape, cell, digit);
    verdicts.push({
      digit,
      possible: blockers.length === 0,
      reason: blockers.length ? blockerReason(shape, cell, blockers[0]) : '',
      short: blockers.length ? shortBlockerReason(shape, cell, blockers[0]) : 'fits',
      blockers,
    });
  }
  return {
    cell,
    name: cellName(shape, cell),
    value: grid[cell],
    verdicts,
    possibleDigits: verdicts.filter(v => v.possible).map(v => v.digit),
  };
}

// ---------------------------------------------------------------------------
// Solving techniques — each returns a step carrying its own explanation
// ---------------------------------------------------------------------------

function emptyStep(): SudokuStep {
  return {
    kind: 'place',
    technique: 'naked-single',
    cell: -1,
    value: 0,
    title: '',
    lookHere: '',
    because: [],
    regionCells: [],
    focusCells: [],
    supportCells: [],
    eliminated: [],
    prerequisites: [],
  };
}

/** "a 4" but "an 8" — the only digit in 1-9 that needs the other article. */
function article(digit: number): string {
  return digit === 8 ? 'an' : 'a';
}

/** Unit labels are lower case ("row 4", "the top-left box") but often open a sentence. */
function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Applied on the way out, so every builder can write its labels in their natural case. */
function polish(step: SudokuStep): SudokuStep {
  return {
    ...step,
    title: capitalise(step.title),
    lookHere: capitalise(step.lookHere),
    because: step.because.map(capitalise),
    prerequisites: step.prerequisites.map(polish),
  };
}

function listWords(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** A unit with exactly one empty cell — the very first thing a beginner can spot. */
function findLastFreeCell(grid: Grid, shape: SudokuShape, masks: number[]): SudokuStep | null {
  for (const unit of unitsOf(shape)) {
    const empties = unit.cells.filter(c => !grid[c]);
    if (empties.length !== 1) continue;
    const cell = empties[0];
    const digits = maskDigits(masks[cell], shape.size);
    if (digits.length !== 1) continue;
    const value = digits[0];
    const filled = unit.cells.filter(c => grid[c]);
    return {
      ...emptyStep(),
      technique: 'last-free-cell',
      cell,
      value,
      title: `${unit.label} has only one empty square left`,
      lookHere: `Look at ${unit.label}. Every square but one is already filled in.`,
      because: [
        `${unit.label} must contain every number from 1 to ${shape.size}, once each.`,
        `It already has ${listWords(filled.map(c => String(grid[c])))}.`,
        `The only number missing is ${value}, so it goes in the last empty square.`,
      ],
      regionCells: unit.cells,
      focusCells: [cell],
      supportCells: filled,
    };
  }
  return null;
}

/** A digit with exactly one possible home inside a unit (classic cross-hatching). */
function findHiddenSingle(
  grid: Grid,
  shape: SudokuShape,
  masks: number[],
  kinds: Unit['kind'][]
): SudokuStep | null {
  for (const unit of unitsOf(shape)) {
    if (!kinds.includes(unit.kind)) continue;
    for (let value = 1; value <= shape.size; value++) {
      if (unit.cells.some(c => grid[c] === value)) continue;
      const homes = unit.cells.filter(c => !grid[c] && masks[c] & bit(value));
      if (homes.length !== 1) continue;

      const cell = homes[0];
      const blocked = unit.cells.filter(c => !grid[c] && c !== cell);
      const support: number[] = [];
      const blockedLines: string[] = [];
      for (const other of blocked) {
        const blockers = conflictsFor(grid, shape, other, value);
        if (blockers.length) {
          support.push(blockers[0]);
          blockedLines.push(`${cellName(shape, other)} can't take it — ${value} is ${blockerReason(shape, other, blockers[0])}.`);
        } else {
          // No peer holds the digit: this square was ruled out by an earlier elimination
          // step, which travels with the hint as a prerequisite.
          blockedLines.push(`${cellName(shape, other)} can't take it — we ruled ${value} out of it in the step above.`);
        }
      }
      const shown = blockedLines.slice(0, 5);
      if (blockedLines.length > shown.length) {
        shown.push(`…and the same goes for the other empty squares in ${unit.label}.`);
      }

      return {
        ...emptyStep(),
        technique: unit.kind === 'box' ? 'hidden-single-box' : 'hidden-single-line',
        cell,
        value,
        title: `${value} has only one home in ${unit.label}`,
        lookHere: `Look at ${unit.label}, and ask yourself: where can the ${value} go?`,
        because: [
          `${unit.label} still needs ${article(value)} ${value} somewhere.`,
          ...shown,
          `That leaves exactly one square, so ${value} goes in ${cellName(shape, cell)}.`,
        ],
        regionCells: unit.cells,
        focusCells: [cell],
        supportCells: [...new Set([...support, ...unit.cells.filter(c => grid[c])])],
      };
    }
  }
  return null;
}

/** A cell with exactly one surviving candidate. */
function findNakedSingle(grid: Grid, shape: SudokuShape, masks: number[]): SudokuStep | null {
  const total = shape.size * shape.size;
  for (let cell = 0; cell < total; cell++) {
    if (grid[cell] || maskCount(masks[cell]) !== 1) continue;
    const value = maskDigits(masks[cell], shape.size)[0];

    const support: number[] = [];
    const lines: string[] = [];
    for (let digit = 1; digit <= shape.size; digit++) {
      if (digit === value) continue;
      const blockers = conflictsFor(grid, shape, cell, digit);
      if (blockers.length) {
        support.push(blockers[0]);
        lines.push(`Not ${digit} — ${blockerReason(shape, cell, blockers[0])}.`);
      } else if (!(masks[cell] & bit(digit))) {
        lines.push(`Not ${digit} — we ruled that out in the step above.`);
      }
    }

    return {
      ...emptyStep(),
      technique: 'naked-single',
      cell,
      value,
      title: `Only ${value} fits in ${cellName(shape, cell)}`,
      lookHere: `Look at ${cellName(shape, cell)}. Check its row, its column and its box in turn.`,
      because: [
        `Cross off every number this square can already see:`,
        ...lines,
        `Nothing is left except ${value}, so ${value} must go here.`,
      ],
      regionCells: [cell, ...peersOf(shape)[cell]],
      focusCells: [cell],
      supportCells: [...new Set(support)],
    };
  }
  return null;
}

/** Two cells in a unit sharing the same two candidates lock those digits away. */
function findNakedPair(grid: Grid, shape: SudokuShape, masks: number[]): SudokuStep | null {
  for (const unit of unitsOf(shape)) {
    const pairCells = unit.cells.filter(c => !grid[c] && maskCount(masks[c]) === 2);
    for (let i = 0; i < pairCells.length; i++) {
      for (let j = i + 1; j < pairCells.length; j++) {
        const a = pairCells[i];
        const b = pairCells[j];
        if (masks[a] !== masks[b]) continue;

        const digits = maskDigits(masks[a], shape.size);
        const eliminated: { cell: number; values: number[] }[] = [];
        for (const other of unit.cells) {
          if (other === a || other === b || grid[other]) continue;
          const hit = digits.filter(d => masks[other] & bit(d));
          if (hit.length) eliminated.push({ cell: other, values: hit });
        }
        if (!eliminated.length) continue;

        return {
          ...emptyStep(),
          kind: 'eliminate',
          technique: 'naked-pair',
          title: `${digits[0]} and ${digits[1]} are locked into two squares of ${unit.label}`,
          lookHere: `Look at ${unit.label}. Two squares there can hold nothing but ${digits[0]} or ${digits[1]}.`,
          because: [
            `${cellName(shape, a)} and ${cellName(shape, b)} can each only be ${digits[0]} or ${digits[1]}.`,
            `Between them they will use up both numbers — we just don't know which way round yet.`,
            `So no other square in ${unit.label} can be ${digits[0]} or ${digits[1]}.`,
            `That rules them out of ${listWords(eliminated.map(e => cellName(shape, e.cell)))}.`,
          ],
          regionCells: unit.cells,
          focusCells: [a, b],
          supportCells: eliminated.map(e => e.cell),
          eliminated,
        };
      }
    }
  }
  return null;
}

/** All homes for a digit inside a box sit on one line, so the rest of that line is clear. */
function findPointing(grid: Grid, shape: SudokuShape, masks: number[]): SudokuStep | null {
  for (const unit of unitsOf(shape)) {
    if (unit.kind !== 'box') continue;
    for (let value = 1; value <= shape.size; value++) {
      if (unit.cells.some(c => grid[c] === value)) continue;
      const homes = unit.cells.filter(c => !grid[c] && masks[c] & bit(value));
      if (homes.length < 2) continue;

      const sameRow = homes.every(c => rowOf(shape, c) === rowOf(shape, homes[0]));
      const sameCol = homes.every(c => colOf(shape, c) === colOf(shape, homes[0]));
      if (!sameRow && !sameCol) continue;

      const line = unitsOf(shape).find(u =>
        sameRow ? u.kind === 'row' && u.index === rowOf(shape, homes[0])
                : u.kind === 'col' && u.index === colOf(shape, homes[0])
      );
      if (!line) continue;

      const eliminated: { cell: number; values: number[] }[] = [];
      for (const other of line.cells) {
        if (homes.includes(other) || grid[other] || boxOf(shape, other) === unit.index) continue;
        if (masks[other] & bit(value)) eliminated.push({ cell: other, values: [value] });
      }
      if (!eliminated.length) continue;

      return {
        ...emptyStep(),
        kind: 'eliminate',
        technique: 'pointing',
        title: `In ${unit.label}, every place for ${value} sits in ${line.label}`,
        lookHere: `Look at ${unit.label} and find every square where a ${value} could still go.`,
        because: [
          `${unit.label} needs ${article(value)} ${value}, and only ${listWords(homes.map(c => cellName(shape, c)))} can take it.`,
          `All of those squares are in ${line.label}.`,
          `Wherever the ${value} lands in that box, it is somewhere in ${line.label}.`,
          `So the rest of ${line.label} cannot hold the ${value}.`,
        ],
        regionCells: [...new Set([...unit.cells, ...line.cells])],
        focusCells: homes,
        supportCells: eliminated.map(e => e.cell),
        eliminated,
      };
    }
  }
  return null;
}

function findPlacement(
  grid: Grid,
  shape: SudokuShape,
  masks: number[],
  allowed: Technique[]
): SudokuStep | null {
  // Ordered easiest-to-explain first, so a hint always teaches the simplest available idea.
  if (allowed.includes('last-free-cell')) {
    const step = findLastFreeCell(grid, shape, masks);
    if (step) return step;
  }
  if (allowed.includes('hidden-single-box')) {
    const step = findHiddenSingle(grid, shape, masks, ['box']);
    if (step) return step;
  }
  if (allowed.includes('hidden-single-line')) {
    const step = findHiddenSingle(grid, shape, masks, ['row', 'col']);
    if (step) return step;
  }
  if (allowed.includes('naked-single')) {
    const step = findNakedSingle(grid, shape, masks);
    if (step) return step;
  }
  return null;
}

function findElimination(
  grid: Grid,
  shape: SudokuShape,
  masks: number[],
  allowed: Technique[]
): SudokuStep | null {
  if (allowed.includes('naked-pair')) {
    const step = findNakedPair(grid, shape, masks);
    if (step) return step;
  }
  if (allowed.includes('pointing')) {
    const step = findPointing(grid, shape, masks);
    if (step) return step;
  }
  return null;
}

function applyElimination(masks: number[], step: SudokuStep): void {
  for (const { cell, values } of step.eliminated) {
    for (const value of values) masks[cell] &= ~bit(value);
  }
}

/**
 * The hint engine. Returns the next number that can be *argued for* from the position on
 * the board, together with the argument. Any candidate eliminations needed to see it are
 * returned as `prerequisites`, so the explanation stays a complete chain rather than a
 * leap. Returns `null` when nothing further follows by logic — which, for the puzzles this
 * module generates, means the player has written a wrong number somewhere.
 */
export function findNextStep(
  grid: Grid,
  shape: SudokuShape,
  allowed: Technique[]
): SudokuStep | null {
  const masks = candidateMasks(grid, shape);
  const prerequisites: SudokuStep[] = [];

  // Bounded because each pass must either place a number or remove a candidate.
  for (let pass = 0; pass < shape.size * shape.size; pass++) {
    const placement = findPlacement(grid, shape, masks, allowed);
    if (placement) return polish({ ...placement, prerequisites });

    const elimination = findElimination(grid, shape, masks, allowed);
    if (!elimination) return null;
    applyElimination(masks, elimination);
    prerequisites.push(elimination);
  }
  return null;
}

/**
 * Last resort for the hint button: name the answer for the first empty square, with
 * whatever reasoning the position still supports. Generated puzzles never need this while
 * the board is correct, but a hint must never come back empty-handed.
 */
export function revealStep(grid: Grid, solution: Grid, shape: SudokuShape): SudokuStep | null {
  const cell = grid.findIndex((value, i) => !value && solution[i]);
  if (cell === -1) return null;
  const value = solution[cell];
  const analysis = analyseCell(grid, shape, cell);
  return polish({
    ...emptyStep(),
    technique: 'from-solution',
    cell,
    value,
    title: `${cellName(shape, cell)} is a ${value}`,
    lookHere: `Look at ${cellName(shape, cell)}.`,
    because: [
      `This one cannot be argued out from the board as it stands.`,
      analysis.possibleDigits.length > 1
        ? `The numbers still allowed here are ${analysis.possibleDigits.join(', ')}, and the answer is ${value}.`
        : `The answer is ${value}.`,
    ],
    regionCells: [cell, ...peersOf(shape)[cell]],
    focusCells: [cell],
    supportCells: [],
  });
}

/** Can this position be finished using only `allowed`? Used to keep levels teachable. */
export function isSolvableWith(grid: Grid, shape: SudokuShape, allowed: Technique[]): boolean {
  const work = grid.slice();
  let empty = work.filter(v => !v).length;
  while (empty > 0) {
    const step = findNextStep(work, shape, allowed);
    if (!step || step.kind !== 'place') return false;
    work[step.cell] = step.value;
    empty--;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Judging a move
// ---------------------------------------------------------------------------

export interface MoveVerdict {
  kind: 'correct' | 'breaks-rule' | 'wrong';
  message: string;
  conflictCells: number[];
}

/**
 * Judge a number the player just wrote. A move that breaks a rule gets the rule and the
 * offending square named; a legal-but-wrong move is told the truth — it is not wrong *yet*,
 * it just cannot be finished.
 */
export function judgeMove(
  grid: Grid,
  solution: Grid,
  shape: SudokuShape,
  cell: number,
  value: number
): MoveVerdict {
  const conflicts = conflictsFor(grid, shape, cell, value);
  if (conflicts.length) {
    const blocker = conflicts[0];
    return {
      kind: 'breaks-rule',
      message: `Not quite — there is already a ${value} in this ${unitWord(shape, cell, blocker)}, at ${cellName(shape, blocker)}. Each number may appear only once in a row, a column and a box.`,
      conflictCells: conflicts,
    };
  }
  if (solution[cell] !== value) {
    return {
      kind: 'wrong',
      message: `A ${value} does not break any rule here yet, but it is not the answer — later on it would leave another square with nothing to put in it. Try "Help me think".`,
      conflictCells: [],
    };
  }
  return { kind: 'correct', message: `Yes — ${value} is right.`, conflictCells: [] };
}

/** Player-entered cells that disagree with the solution. */
export function findMistakes(grid: Grid, solution: Grid, givens: Grid): number[] {
  const wrong: number[] = [];
  for (let cell = 0; cell < grid.length; cell++) {
    if (givens[cell]) continue;
    if (grid[cell] && grid[cell] !== solution[cell]) wrong.push(cell);
  }
  return wrong;
}

export function isComplete(grid: Grid, solution: Grid): boolean {
  return grid.every((value, cell) => value === solution[cell]);
}

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

/** Small deterministic PRNG, so a puzzle can be stored as a single seed number. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function fillGrid(grid: Grid, shape: SudokuShape, rng: () => number): boolean {
  const masks = candidateMasks(grid, shape);
  let best = -1;
  let bestCount = Infinity;
  for (let cell = 0; cell < grid.length; cell++) {
    if (grid[cell]) continue;
    const count = maskCount(masks[cell]);
    if (count === 0) return false;
    if (count < bestCount) {
      bestCount = count;
      best = cell;
      if (count === 1) break;
    }
  }
  if (best === -1) return true;

  for (const value of shuffle(maskDigits(masks[best], shape.size), rng)) {
    grid[best] = value;
    if (fillGrid(grid, shape, rng)) return true;
    grid[best] = 0;
  }
  return false;
}

export interface Puzzle {
  shape: SudokuShape;
  /** The starting numbers; `0` where the player must work it out. */
  givens: Grid;
  solution: Grid;
  seed: number;
  /** True when the puzzle genuinely cannot be finished without `requires`. */
  requiresNewTechnique: boolean;
}

export interface GenerateOptions {
  /**
   * Techniques the puzzle must actually *need*, not merely be allowed to use. A level that
   * announces it teaches locked pairs should hand out puzzles that cannot be finished
   * without them — otherwise the lesson never comes up.
   */
  requires?: Technique[];
  /** Cap on whole-puzzle attempts when `requires` is set. */
  attempts?: number;
  /** Wall-clock cap on those attempts, for the sake of an old tablet. */
  budgetMs?: number;
}

/** One dig: remove numbers from a solved grid for as long as the puzzle stays teachable. */
function digPuzzle(
  shape: SudokuShape,
  targetClues: number,
  allowed: Technique[],
  seed: number,
  requires: Technique[]
): Puzzle {
  const rng = mulberry32(seed);
  const total = shape.size * shape.size;

  const solution = new Array<number>(total).fill(0);
  fillGrid(solution, shape, rng);

  const givens = solution.slice();
  let remaining = total;

  /**
   * Removing `cell` is allowed only if the puzzle stays teachable. Uniqueness comes free
   * with that: every step the solver takes is forced, so a position it can finish has
   * exactly one solution. Checking the two separately would double the cost of the dig for
   * no extra guarantee.
   */
  const canRemove = (cell: number): boolean => {
    const value = givens[cell];
    givens[cell] = 0;
    const ok = isSolvableWith(givens, shape, allowed);
    if (!ok) givens[cell] = value;
    return ok;
  };

  for (const cell of shuffle([...Array(total).keys()], rng)) {
    if (remaining <= targetClues) break;
    if (givens[cell] && canRemove(cell)) remaining--;
  }

  // Second pass, only for levels that must exercise a specific technique. Clue count alone
  // does not force one — even quite sparse grids usually fall to singles — so keep taking
  // numbers away past the target until the simpler techniques genuinely run out.
  const simpler = allowed.filter(technique => !requires.includes(technique));
  let requiresNewTechnique = requires.length > 0 && !isSolvableWith(givens, shape, simpler);

  if (requires.length && !requiresNewTechnique) {
    for (const cell of shuffle([...Array(total).keys()], rng)) {
      if (!givens[cell] || !canRemove(cell)) continue;
      if (!isSolvableWith(givens, shape, simpler)) {
        requiresNewTechnique = true;
        break;
      }
    }
  }

  return { shape, givens, solution, seed, requiresNewTechnique };
}

/**
 * Build a puzzle that has exactly one solution *and* can be finished using only the
 * techniques the level has taught. Both properties matter: without uniqueness a hint could
 * be wrong, and without the technique limit a level could dead-end a player it has not yet
 * given the tools to continue.
 *
 * With `requires`, digging alone only occasionally lands on a puzzle that truly needs the
 * new technique, so whole puzzles are dug and discarded until one does. That makes the
 * result depend on the clock as well as the seed — callers must therefore save the board
 * itself to resume a game, not the seed.
 */
export function generatePuzzle(
  shape: SudokuShape,
  targetClues: number,
  allowed: Technique[],
  seed: number = Math.floor(Math.random() * 2 ** 31),
  options: GenerateOptions = {}
): Puzzle {
  const requires = options.requires ?? [];
  const attempts = options.attempts ?? 30;
  // Generous, because it is spent behind a "setting up your puzzle" card and only the
  // hardest two levels ever approach it — but bounded, because this may be an old tablet.
  const budgetMs = options.budgetMs ?? 2500;

  let best = digPuzzle(shape, targetClues, allowed, seed, requires);
  if (!requires.length || best.requiresNewTechnique) return best;

  const started = Date.now();
  for (let attempt = 1; attempt < attempts; attempt++) {
    if (Date.now() - started > budgetMs) break;
    const candidate = digPuzzle(shape, targetClues, allowed, seed + attempt * 7919, requires);
    // Fewer clues is the better consolation prize if none of the attempts forces the technique.
    if (candidate.requiresNewTechnique) return candidate;
    if (candidate.givens.filter(Boolean).length < best.givens.filter(Boolean).length) best = candidate;
  }
  return best;
}
