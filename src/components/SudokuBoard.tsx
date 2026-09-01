import React from 'react';
import { AppSettings } from '../types';
import { Grid, SudokuShape, cellName, colOf, rowOf } from '../utils/sudoku';

export interface BoardHighlight {
  /** The row / column / box a hint is talking about. */
  region: number[];
  /** The square (or squares) the hint is pointing at. */
  focus: number[];
  /** The numbers doing the ruling out. */
  support: number[];
}

interface SudokuBoardProps {
  shape: SudokuShape;
  grid: Grid;
  givens: Grid;
  selected: number | null;
  onSelect: (cell: number) => void;
  /** Auto-computed pencil marks, or `null` when the player has them switched off. */
  notes: number[][] | null;
  highlight: BoardHighlight;
  mistakes: number[];
  settings: AppSettings;
}

export const EMPTY_BOARD_HIGHLIGHT: BoardHighlight = { region: [], focus: [], support: [] };

/**
 * Digit sizes are chosen per grid size and then per the app-wide font setting, because a
 * 9x9 board on a phone is the one place in this app where "bigger is always better" stops
 * being true — past a point the board itself stops fitting.
 */
function digitClasses(size: number, fontSize: AppSettings['fontSize']): string {
  const scale: Record<number, string[]> = {
    4: ['text-4xl', 'text-5xl', 'text-6xl'],
    6: ['text-2xl sm:text-4xl', 'text-3xl sm:text-5xl', 'text-4xl sm:text-6xl'],
    9: ['text-lg sm:text-2xl', 'text-xl sm:text-3xl', 'text-2xl sm:text-4xl'],
  };
  const row = scale[size] ?? scale[9];
  const step = fontSize === 'extra-large' ? 2 : fontSize === 'large' ? 1 : 0;
  return row[step];
}

export const SudokuBoard: React.FC<SudokuBoardProps> = ({
  shape,
  grid,
  givens,
  selected,
  onSelect,
  notes,
  highlight,
  mistakes,
  settings,
}) => {
  const { size } = shape;
  const isDark = settings.colorTheme === 'high-contrast-dark';
  const digitClass = digitClasses(size, settings.fontSize);
  const noteCols = Math.ceil(Math.sqrt(size));

  const selectedValue = selected !== null ? grid[selected] : 0;
  const selectedRow = selected !== null ? rowOf(shape, selected) : -1;
  const selectedCol = selected !== null ? colOf(shape, selected) : -1;

  const rulerBase = `flex items-center justify-center font-black text-[10px] sm:text-xs ${
    isDark ? 'text-slate-500' : 'text-slate-400'
  }`;

  return (
    <div className="w-full max-w-[560px] mx-auto select-none">
      {/* Column ruler. The hint text says "row 3, column 7", so the board has to be countable. */}
      <div className="flex pl-6 sm:pl-7">
        {Array.from({ length: size }, (_, c) => (
          <div
            key={c}
            aria-hidden="true"
            className={`flex-1 ${rulerBase} pb-1 ${c === selectedCol ? 'text-emerald-500' : ''}`}
          >
            {c + 1}
          </div>
        ))}
      </div>

      <div className="flex">
        {/* Row ruler */}
        <div className="w-6 sm:w-7 flex flex-col">
          {Array.from({ length: size }, (_, r) => (
            <div
              key={r}
              aria-hidden="true"
              className={`flex-1 ${rulerBase} pr-1 ${r === selectedRow ? 'text-emerald-500' : ''}`}
            >
              {r + 1}
            </div>
          ))}
        </div>

        <div
          role="grid"
          aria-label={`Sudoku board, ${size} by ${size}`}
          className={`flex-1 grid aspect-square rounded-xl overflow-hidden border-4 shadow-xl ${
            isDark ? 'border-slate-500 bg-slate-900' : 'border-slate-800 bg-white'
          }`}
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: size * size }, (_, cell) => {
            const row = rowOf(shape, cell);
            const col = colOf(shape, cell);
            const value = grid[cell];
            const isGiven = givens[cell] !== 0;
            const isSelected = selected === cell;
            const isMistake = mistakes.includes(cell);
            const isFocus = highlight.focus.includes(cell);
            const isSupport = highlight.support.includes(cell);
            const inRegion = highlight.region.includes(cell);
            const sees =
              selected !== null &&
              !isSelected &&
              (row === selectedRow ||
                col === selectedCol ||
                Math.floor(row / shape.boxRows) === Math.floor(selectedRow / shape.boxRows) &&
                  Math.floor(col / shape.boxCols) === Math.floor(selectedCol / shape.boxCols));
            const sameNumber = selectedValue !== 0 && value === selectedValue && !isSelected;

            // Thick rules on box edges; the last row/column is covered by the outer border.
            const boxEdges = [
              col % shape.boxCols === 0 && col !== 0 ? 'border-l-[3px]' : 'border-l',
              row % shape.boxRows === 0 && row !== 0 ? 'border-t-[3px]' : 'border-t',
            ].join(' ');

            // Ordered so a hint's colours win over the ambient selection tint.
            const background = isFocus
              ? 'bg-amber-300 dark:bg-amber-500/80'
              : isSupport
              ? 'bg-amber-100 dark:bg-amber-900/50'
              : isMistake
              ? 'bg-red-200 dark:bg-red-900/60'
              : isSelected
              ? 'bg-emerald-200 dark:bg-emerald-800/70'
              : sameNumber
              ? 'bg-emerald-100 dark:bg-emerald-900/40'
              : inRegion
              ? 'bg-amber-50 dark:bg-amber-950/40'
              : sees
              ? isDark
                ? 'bg-slate-800/70'
                : 'bg-slate-100'
              : isDark
              ? 'bg-slate-900'
              : 'bg-white';

            const textColor = isMistake
              ? 'text-red-700 dark:text-red-300'
              : isGiven
              ? isDark
                ? 'text-slate-100'
                : 'text-slate-900'
              : 'text-emerald-700 dark:text-emerald-300';

            const label = value
              ? `${cellName(shape, cell)}, ${value}${isGiven ? ', given' : ''}${
                  isMistake ? ', wrong' : ''
                }`
              : `${cellName(shape, cell)}, empty`;

            return (
              <button
                key={cell}
                type="button"
                role="gridcell"
                aria-label={label}
                aria-selected={isSelected}
                onClick={() => onSelect(cell)}
                className={`relative flex items-center justify-center transition-colors duration-150 ${boxEdges} ${
                  isDark ? 'border-slate-600' : 'border-slate-300'
                } ${background} ${textColor} ${digitClass} font-black ${
                  isSelected ? 'ring-4 ring-inset ring-emerald-600 dark:ring-emerald-400' : ''
                } ${isFocus ? 'ring-4 ring-inset ring-amber-600 animate-pulse' : ''}`}
              >
                {value ? (
                  <span className={isGiven ? '' : 'italic'}>{value}</span>
                ) : notes && notes[cell].length ? (
                  <span
                    aria-hidden="true"
                    className="grid w-full h-full p-0.5 text-[8px] sm:text-[11px] font-bold leading-none text-slate-500 dark:text-slate-400"
                    style={{ gridTemplateColumns: `repeat(${noteCols}, minmax(0, 1fr))` }}
                  >
                    {Array.from({ length: size }, (_, i) => (
                      <span key={i} className="flex items-center justify-center">
                        {notes[cell].includes(i + 1) ? i + 1 : ''}
                      </span>
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};