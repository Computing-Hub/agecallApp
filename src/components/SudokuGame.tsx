import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Lightbulb,
  Eraser,
  Undo2,
  RefreshCw,
  CheckCheck,
  PencilLine,
  ScanSearch,
  BookOpen,
  PartyPopper,
  Timer,
} from 'lucide-react';
import { AppSettings, SudokuProgress } from '../types';
import { SUDOKU_LEVELS, SudokuLevel, levelById } from '../data/sudokuLevels';
import {
  Grid,
  Puzzle,
  SudokuShape,
  SudokuStep,
  analyseCell,
  candidateLists,
  cellName,
  findMistakes,
  findNextStep,
  generatePuzzle,
  isComplete,
  judgeMove,
  revealStep,
} from '../utils/sudoku';
import { SudokuBoard, BoardHighlight, EMPTY_BOARD_HIGHLIGHT } from './SudokuBoard';
import { SudokuHintCard, HintStage } from './SudokuHintCard';
import { SudokuLevelSelect } from './SudokuLevelSelect';
import { playTapSound, speakText, vibrateDevice } from '../utils/whatsapp';

interface SudokuGameProps {
  settings: AppSettings;
  progress: SudokuProgress;
  /** Same patch-merge contract as `onUpdateSettings` everywhere else in the app. */
  onUpdateProgress: (patch: Partial<SudokuProgress>) => void;
  onClose: () => void;
}

interface GameMessage {
  tone: 'good' | 'bad' | 'info';
  text: string;
}

interface PendingStart {
  levelId: string;
  resume?: SudokuProgress['inProgress'];
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function encodeGrid(grid: Grid): string {
  return grid.join('');
}

/** Parses one stored digit-string, or `null` if it is not a board for this shape. */
function decodeGrid(text: string, shape: SudokuShape): Grid | null {
  const total = shape.size * shape.size;
  if (typeof text !== 'string' || text.length !== total) return null;
  const grid = new Array<number>(total);
  for (let i = 0; i < total; i++) {
    const value = Number(text[i]);
    if (!Number.isInteger(value) || value < 0 || value > shape.size) return null;
    grid[i] = value;
  }
  return grid;
}

/**
 * Rebuilds a saved game. Anything that does not add up — a board of the wrong size, a
 * solution that breaks the rules, entries that contradict the givens — is refused rather
 * than half-restored, and the player simply gets the level list.
 */
function restoreGame(
  level: SudokuLevel,
  saved: NonNullable<SudokuProgress['inProgress']>
): { puzzle: Puzzle; grid: Grid } | null {
  const { shape } = level;
  const givens = decodeGrid(saved.givens, shape);
  const solution = decodeGrid(saved.solution, shape);
  const entries = decodeGrid(saved.entries, shape);
  if (!givens || !solution || !entries) return null;
  if (solution.some(value => value === 0)) return null;
  if (givens.some((value, i) => value !== 0 && value !== solution[i])) return null;
  if (entries.some((value, i) => givens[i] !== 0 && value !== givens[i])) return null;

  return {
    puzzle: { shape, givens, solution, seed: 0, requiresNewTechnique: false },
    grid: entries,
  };
}

export const SudokuGame: React.FC<SudokuGameProps> = ({
  settings,
  progress,
  onUpdateProgress,
  onClose,
}) => {
  const [level, setLevel] = useState<SudokuLevel | null>(null);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [grid, setGrid] = useState<Grid>([]);
  const [history, setHistory] = useState<Grid[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<SudokuStep | null>(null);
  const [hintStage, setHintStage] = useState<HintStage>(1);
  const [message, setMessage] = useState<GameMessage | null>(null);
  const [flagged, setFlagged] = useState<number[]>([]);
  const [showNotes, setShowNotes] = useState(false);
  const [showFits, setShowFits] = useState(true);
  const [showLesson, setShowLesson] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [won, setWon] = useState(false);

  // Resume an unfinished puzzle if there is one; otherwise open on the level list.
  const [pending, setPending] = useState<PendingStart | null>(() =>
    progress.inProgress ? { levelId: progress.inProgress.levelId, resume: progress.inProgress } : null
  );

  // The timer changes every second; reading it through a ref keeps it out of the
  // dependencies of the effect that saves the board.
  const secondsRef = useRef(0);
  secondsRef.current = seconds;

  const speak = useCallback(
    (text: string) => {
      if (settings.speechFeedback) speakText(text);
    },
    [settings.speechFeedback]
  );

  // Puzzle generation runs a uniqueness check per removed square, so it is deferred by a
  // frame: on an old tablet that is long enough to drop one, and a blank board with no
  // explanation would look broken.
  useEffect(() => {
    if (!pending) return;
    const target = levelById(pending.levelId);
    if (!target) {
      setPending(null);
      return;
    }
    const timer = window.setTimeout(() => {
      const restored = pending.resume ? restoreGame(target, pending.resume) : null;
      if (pending.resume && !restored) {
        // The saved game did not survive validation; drop it rather than show a broken board.
        onUpdateProgress({ inProgress: undefined });
        setPending(null);
        return;
      }
      const built =
        restored?.puzzle ??
        generatePuzzle(target.shape, target.clues, target.techniques, undefined, {
          requires: target.requires,
        });
      const board = restored?.grid ?? built.givens.slice();

      setLevel(target);
      setPuzzle(built);
      setGrid(board);
      setHistory([]);
      setSelected(null);
      setHint(null);
      setMessage(null);
      setFlagged([]);
      setWon(false);
      setShowNotes(false);
      setSeconds(pending.resume?.seconds ?? 0);
      setHintsUsed(pending.resume?.hints ?? 0);
      setMistakeCount(pending.resume?.mistakes ?? 0);
      // The lesson opens itself the first time a level is played, and stays shut after.
      setShowLesson(!pending.resume && !(progress.records[target.id]?.solved ?? 0));
      setPending(null);
    }, 30);
    return () => window.clearTimeout(timer);
    // Runs only when a start is requested; `progress.records` is read here purely to decide
    // whether to open the lesson on a first play, and must not re-trigger generation.
  }, [pending]);

  // Elapsed time
  useEffect(() => {
    if (!puzzle || won) return;
    const interval = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => window.clearInterval(interval);
  }, [puzzle, won]);

  // Keep the unfinished board saved, so closing the app mid-puzzle loses nothing.
  useEffect(() => {
    if (!puzzle || !level || won || !grid.length) return;
    onUpdateProgress({
      inProgress: {
        levelId: level.id,
        givens: encodeGrid(puzzle.givens),
        solution: encodeGrid(puzzle.solution),
        entries: encodeGrid(grid),
        seconds: secondsRef.current,
        hints: hintsUsed,
        mistakes: mistakeCount,
      },
    });
    // Saves on each move. The counters are read, not watched — none of them changes without
    // the board changing too.
  }, [grid, puzzle, level, won]);

  // Completion
  useEffect(() => {
    if (!puzzle || !level || won || !grid.length) return;
    if (!isComplete(grid, puzzle.solution)) return;

    setWon(true);
    setHint(null);
    setSelected(null);
    speak('Well done! You finished the puzzle.');
    if (settings.soundEffects) playTapSound();
    if (settings.vibrationFeedback) vibrateDevice();

    const previous = progress.records[level.id] ?? { solved: 0 };
    const elapsed = secondsRef.current;
    onUpdateProgress({
      unlockedLevel: Math.max(progress.unlockedLevel, level.number + 1),
      records: {
        ...progress.records,
        [level.id]: {
          solved: previous.solved + 1,
          bestSeconds: Math.min(previous.bestSeconds ?? Infinity, elapsed),
          bestHints: Math.min(previous.bestHints ?? Infinity, hintsUsed),
        },
      },
      inProgress: undefined,
    });
    // Guarded by `won`, so this records the result exactly once.
  }, [grid, puzzle, level, won]);

  const shape = puzzle?.shape ?? null;

  const notes = useMemo(
    () => (showNotes && puzzle ? candidateLists(grid, puzzle.shape) : null),
    [showNotes, grid, puzzle]
  );

  const analysis = useMemo(
    () => (puzzle && selected !== null && !grid[selected] ? analyseCell(grid, puzzle.shape, selected) : null),
    [puzzle, selected, grid]
  );

  const placedCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const value of grid) if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;
  }, [grid]);

  const highlight = useMemo<BoardHighlight>(() => {
    if (!hint) return EMPTY_BOARD_HIGHLIGHT;
    // Stage 1 deliberately shows the region alone; naming the square is stage 2's job.
    if (hintStage === 1) return { region: hint.regionCells, focus: [], support: [] };
    return { region: hint.regionCells, focus: hint.focusCells, support: hint.supportCells };
  }, [hint, hintStage]);

  const placeValue = useCallback(
    (value: number) => {
      if (!puzzle || !level || selected === null || won) return;
      if (puzzle.givens[selected]) {
        setMessage({
          tone: 'info',
          text: 'That number was printed on the board at the start, so it cannot be changed.',
        });
        return;
      }
      if (grid[selected] === value) return;

      setHistory(past => [...past, grid]);
      const next = grid.slice();
      next[selected] = value;
      setGrid(next);
      setFlagged([]);

      if (value === 0) {
        setMessage(null);
        return;
      }

      if (settings.soundEffects) playTapSound();
      const verdict = judgeMove(grid, puzzle.solution, puzzle.shape, selected, value);
      if (verdict.kind === 'correct') {
        setMessage({ tone: 'good', text: verdict.message });
        // A hint answered by hand has done its job.
        if (hint && hint.cell === selected) setHint(null);
      } else {
        setMistakeCount(count => count + 1);
        setMessage({ tone: 'bad', text: verdict.message });
        setFlagged(verdict.conflictCells);
        if (settings.vibrationFeedback) vibrateDevice();
        speak(verdict.message);
      }
    },
    [puzzle, level, selected, grid, won, settings.soundEffects, settings.vibrationFeedback, hint, speak]
  );

  const handleHint = useCallback(() => {
    if (!puzzle || !level || won) return;

    // Every argument the engine can make assumes the board is right so far. If it is not,
    // saying so is the genuinely useful hint.
    const wrong = findMistakes(grid, puzzle.solution, puzzle.givens);
    if (wrong.length) {
      setHint(null);
      setFlagged(wrong);
      setSelected(wrong[0]);
      const text = `Before we go on: the ${grid[wrong[0]]} you wrote at ${cellName(
        puzzle.shape,
        wrong[0]
      )} is not right. Rub it out, then ask again.`;
      setMessage({ tone: 'bad', text });
      speak(text);
      return;
    }

    const step =
      findNextStep(grid, puzzle.shape, level.techniques) ?? revealStep(grid, puzzle.solution, puzzle.shape);
    if (!step) return;

    setHint(step);
    setHintStage(1);
    setHintsUsed(count => count + 1);
    setMessage(null);
    setFlagged([]);
    speak(step.lookHere);
  }, [puzzle, level, grid, won, speak]);

  const handleHintMore = useCallback(() => {
    if (!hint || !puzzle) return;
    const next = (hintStage + 1) as HintStage;
    setHintStage(next);
    if (next === 2) {
      if (hint.cell >= 0) setSelected(hint.cell);
      speak(
        hint.kind === 'place'
          ? `Look at ${cellName(puzzle.shape, hint.cell)}.`
          : hint.title
      );
    } else {
      speak([hint.title, ...hint.because].join(' '));
    }
  }, [hint, hintStage, puzzle, speak]);

  const handleWriteInHint = useCallback(() => {
    if (!hint || !puzzle || hint.cell < 0) return;
    setHistory(past => [...past, grid]);
    const next = grid.slice();
    next[hint.cell] = hint.value;
    setGrid(next);
    setSelected(hint.cell);
    setHint(null);
    setMessage({ tone: 'good', text: `${hint.value} written into ${cellName(puzzle.shape, hint.cell)}.` });
    if (settings.soundEffects) playTapSound();
  }, [hint, puzzle, grid, settings.soundEffects]);

  const handleUndo = useCallback(() => {
    setHistory(past => {
      if (!past.length) return past;
      setGrid(past[past.length - 1]);
      setFlagged([]);
      setMessage(null);
      return past.slice(0, -1);
    });
  }, []);

  const handleCheck = useCallback(() => {
    if (!puzzle) return;
    const wrong = findMistakes(grid, puzzle.solution, puzzle.givens);
    setFlagged(wrong);
    const filled = grid.filter(v => v).length - puzzle.givens.filter(v => v).length;
    const text = wrong.length
      ? `${wrong.length === 1 ? 'One number is' : `${wrong.length} numbers are`} wrong — shown in red.`
      : filled === 0
      ? 'Nothing to check yet. Fill in a square first.'
      : 'Every number you have written is correct. Keep going.';
    setMessage({ tone: wrong.length ? 'bad' : 'good', text });
    speak(text);
  }, [puzzle, grid, speak]);

  const handleBackToLevels = useCallback(() => {
    setLevel(null);
    setPuzzle(null);
    setGrid([]);
    setHint(null);
    setMessage(null);
    setWon(false);
  }, []);

  // Keyboard play, for anyone using this on a laptop.
  useEffect(() => {
    if (!puzzle || won) return;
    const { size } = puzzle.shape;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHint(null);
        return;
      }
      if (selected === null) return;
      const row = Math.floor(selected / size);
      const col = selected % size;
      const move = (r: number, c: number) => {
        event.preventDefault();
        setSelected(Math.min(size - 1, Math.max(0, r)) * size + Math.min(size - 1, Math.max(0, c)));
      };
      if (event.key === 'ArrowUp') return move(row - 1, col);
      if (event.key === 'ArrowDown') return move(row + 1, col);
      if (event.key === 'ArrowLeft') return move(row, col - 1);
      if (event.key === 'ArrowRight') return move(row, col + 1);
      if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
        event.preventDefault();
        return placeValue(0);
      }
      const digit = Number(event.key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= size) {
        event.preventDefault();
        placeValue(digit);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [puzzle, won, selected, placeValue]);

  // The overlay owns the scroll while it is up; without this the home screen slides about
  // behind it on touch.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const isDark = settings.colorTheme === 'high-contrast-dark';
  const panelClass = isDark
    ? 'bg-slate-900/70 border-slate-700 text-slate-100'
    : 'bg-white/85 border-white text-slate-900';

  // Built as one exclusive choice rather than by appending an "active" class: two
  // background utilities of equal specificity would otherwise be settled by stylesheet
  // order, which washed the pressed state out in light mode.
  const secondaryButton = (active: boolean) =>
    `flex flex-col items-center justify-center gap-1 px-2 py-3 rounded-2xl border-2 font-black text-[11px] sm:text-xs uppercase tracking-wide active:scale-95 transition-transform ${
      active
        ? 'bg-emerald-600 border-emerald-700 text-white'
        : isDark
        ? 'bg-slate-800 border-slate-700 text-slate-200'
        : 'bg-slate-100 border-slate-300 text-slate-700'
    }`;

  return (
    <div
      className={`fixed inset-0 z-40 overflow-y-auto ${
        isDark
          ? 'dark bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-slate-100'
          : 'bg-gradient-to-br from-[#e0f2f1] via-white to-[#c8e6c9] text-slate-900'
      }`}
    >
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-4 pb-16">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={level ? handleBackToLevels : onClose}
            className={`flex items-center gap-2 px-4 py-3 rounded-2xl border-2 font-black text-sm sm:text-base active:scale-95 transition-transform ${
              isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-300'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
            {level ? 'Levels' : 'Back to phone'}
          </button>

          {level && (
            <div className="text-right">
              <p className="font-black text-base sm:text-xl leading-tight">
                {level.number}. {level.name}
              </p>
              <p className="flex items-center justify-end gap-3 text-xs font-bold opacity-70">
                <span className="flex items-center gap-1">
                  <Timer className="w-4 h-4" />
                  {formatTime(seconds)}
                </span>
                <span className="flex items-center gap-1">
                  <Lightbulb className="w-4 h-4" />
                  {hintsUsed}
                </span>
              </p>
            </div>
          )}

          {!level && <h1 className="font-black text-xl sm:text-2xl">Sudoku</h1>}
        </div>

        {pending && (
          <div className={`p-6 rounded-3xl border-2 text-center font-black text-lg ${panelClass}`}>
            Setting up your puzzle…
          </div>
        )}

        {!level && !pending && (
          <SudokuLevelSelect
            settings={settings}
            progress={progress}
            onPlay={target => setPending({ levelId: target.id })}
          />
        )}

        {level && puzzle && shape && !pending && (
          <>
            {/* The lesson: the one new idea this level is about. */}
            <div className={`rounded-3xl border-2 overflow-hidden ${panelClass}`}>
              <button
                type="button"
                onClick={() => setShowLesson(open => !open)}
                aria-expanded={showLesson}
                className="w-full flex items-center gap-2 px-4 py-3 font-black text-sm sm:text-base"
              >
                <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="flex-1 text-left">{level.lesson.title}</span>
                <span className="text-xs font-bold opacity-70">{showLesson ? 'Hide' : 'Show'}</span>
              </button>
              {showLesson && (
                <ul className="px-4 pb-4 space-y-1.5">
                  {level.lesson.points.map((point, i) => (
                    <li key={i} className="flex gap-2 font-bold text-sm sm:text-base leading-snug">
                      <span aria-hidden="true" className="text-emerald-600 dark:text-emerald-400">
                        •
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <SudokuBoard
              shape={shape}
              grid={grid}
              givens={puzzle.givens}
              selected={selected}
              onSelect={cell => {
                setSelected(cell);
                setMessage(null);
              }}
              notes={notes}
              highlight={highlight}
              mistakes={flagged}
              settings={settings}
            />

            {/* What the app has to say about the last move, or about a check. */}
            {message && (
              <p
                role="status"
                className={`p-4 rounded-2xl border-2 font-black text-sm sm:text-lg leading-snug ${
                  message.tone === 'good'
                    ? 'bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-200'
                    : message.tone === 'bad'
                    ? 'bg-red-100 border-red-400 text-red-900 dark:bg-red-950 dark:border-red-700 dark:text-red-200'
                    : 'bg-slate-100 border-slate-300 text-slate-800 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200'
                }`}
              >
                {message.text}
              </p>
            )}

            {hint && (
              <SudokuHintCard
                step={hint}
                stage={hintStage}
                shape={shape}
                settings={settings}
                onMore={handleHintMore}
                onWriteIn={handleWriteInHint}
                onDismiss={() => setHint(null)}
              />
            )}

            {/* Number pad. With "What fits?" on, each button says why it cannot go in the
                selected square — the reasoning, at the moment of choosing. */}
            <div className={`p-3 sm:p-4 rounded-3xl border-2 space-y-3 ${panelClass}`}>
              <p className="font-black text-sm sm:text-base text-center opacity-80">
                {selected === null
                  ? 'Tap a square on the board, then choose a number.'
                  : grid[selected] && puzzle.givens[selected]
                  ? `${cellName(shape, selected)} was given at the start.`
                  : `Put a number into ${cellName(shape, selected)}`}
              </p>

              <div className="grid grid-cols-5 gap-2 sm:gap-3">
                {Array.from({ length: shape.size }, (_, i) => i + 1).map(digit => {
                  const verdict = analysis?.verdicts[digit - 1];
                  const blocked = showFits && verdict ? !verdict.possible : false;
                  const finished = (placedCounts.get(digit) ?? 0) >= shape.size;

                  return (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => placeValue(digit)}
                      disabled={selected === null}
                      aria-label={
                        blocked && verdict
                          ? `${digit}, blocked: ${verdict.reason}`
                          : `Write ${digit}`
                      }
                      className={`flex flex-col items-center justify-center py-3 rounded-2xl border-2 font-black shadow-sm transition-transform active:scale-95 disabled:opacity-40 ${
                        blocked
                          ? 'bg-red-50 border-red-200 text-red-400 dark:bg-red-950/40 dark:border-red-900 dark:text-red-500'
                          : finished
                          ? 'bg-slate-200 border-slate-300 text-slate-400 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500'
                          : 'bg-emerald-600 border-emerald-700 text-white'
                      }`}
                    >
                      <span className="text-2xl sm:text-3xl leading-none">{digit}</span>
                      {showFits && verdict && selected !== null && (
                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight leading-tight mt-1">
                          {verdict.possible ? (finished ? 'all in' : 'fits') : verdict.short}
                        </span>
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => placeValue(0)}
                  disabled={selected === null}
                  aria-label="Rub out this square"
                  className={`flex flex-col items-center justify-center py-3 rounded-2xl border-2 font-black shadow-sm active:scale-95 transition-transform disabled:opacity-40 ${
                    isDark
                      ? 'bg-slate-800 border-slate-600 text-slate-200'
                      : 'bg-white border-slate-400 text-slate-700'
                  }`}
                >
                  <Eraser className="w-6 h-6" />
                  <span className="text-[9px] sm:text-[10px] uppercase tracking-tight mt-1">Rub out</span>
                </button>
              </div>
            </div>

            {/* The hint button is deliberately the biggest control on the screen. */}
            <button
              type="button"
              onClick={handleHint}
              className="w-full flex items-center justify-center gap-3 px-6 py-5 rounded-3xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xl sm:text-2xl shadow-lg active:scale-95 transition-transform"
            >
              <Lightbulb className="w-8 h-8 fill-white/30" />
              Help me think
            </button>

            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setShowFits(on => !on)}
                aria-pressed={showFits}
                className={secondaryButton(showFits)}
              >
                <ScanSearch className="w-6 h-6" />
                What fits?
              </button>
              <button
                type="button"
                onClick={() => setShowNotes(on => !on)}
                aria-pressed={showNotes}
                className={secondaryButton(showNotes)}
              >
                <PencilLine className="w-6 h-6" />
                Pencil marks
              </button>
              <button type="button" onClick={handleCheck} className={secondaryButton(false)}>
                <CheckCheck className="w-6 h-6" />
                Check
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={!history.length}
                className={`${secondaryButton(false)} disabled:opacity-40`}
              >
                <Undo2 className="w-6 h-6" />
                Undo
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPending({ levelId: level.id })}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border-2 font-black text-sm active:scale-95 transition-transform ${
                isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-300'
              }`}
            >
              <RefreshCw className="w-5 h-5" />
              Start a fresh puzzle at this level
            </button>
          </>
        )}
      </div>

      {/* Finished */}
      {won && level && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sudoku-won-heading"
            className={`w-full max-w-lg rounded-[40px] border-[6px] p-6 sm:p-8 text-center space-y-5 shadow-2xl ${
              isDark ? 'border-emerald-700 bg-slate-900 text-white' : 'border-emerald-400 bg-white text-slate-900'
            }`}
          >
            <PartyPopper className="w-16 h-16 mx-auto text-emerald-600 dark:text-emerald-400" />
            <h2 id="sudoku-won-heading" className="font-black text-3xl sm:text-4xl">
              Well done!
            </h2>
            <p className="font-bold text-lg">
              You finished {level.name} in {formatTime(seconds)}
              {hintsUsed === 0 ? ' with no hints at all.' : `, using ${hintsUsed} hint${hintsUsed === 1 ? '' : 's'}.`}
            </p>
            {mistakeCount === 0 && (
              <p className="font-bold text-emerald-700 dark:text-emerald-300">
                And not one wrong number along the way.
              </p>
            )}

            <div className="space-y-3 pt-2">
              {level.number < SUDOKU_LEVELS.length && (
                <button
                  type="button"
                  onClick={() => {
                    const next = SUDOKU_LEVELS[level.number];
                    if (next) setPending({ levelId: next.id });
                  }}
                  className="w-full px-6 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xl shadow-md active:scale-95 transition-transform"
                >
                  Next level: {SUDOKU_LEVELS[level.number]?.name}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPending({ levelId: level.id })}
                className={`w-full px-6 py-4 rounded-2xl border-2 font-black text-lg active:scale-95 transition-transform ${
                  isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
                }`}
              >
                Another puzzle like this one
              </button>
              <button
                type="button"
                onClick={handleBackToLevels}
                className="w-full px-6 py-3 font-black text-base underline opacity-80"
              >
                Back to the levels
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
