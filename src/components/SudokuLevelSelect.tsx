import React from 'react';
import { Lock, Play, Star, Timer, Lightbulb, GraduationCap } from 'lucide-react';
import { AppSettings, SudokuProgress } from '../types';
import { SUDOKU_LEVELS, SudokuLevel } from '../data/sudokuLevels';

interface SudokuLevelSelectProps {
  settings: AppSettings;
  progress: SudokuProgress;
  onPlay: (level: SudokuLevel) => void;
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export const SudokuLevelSelect: React.FC<SudokuLevelSelectProps> = ({
  settings,
  progress,
  onPlay,
}) => {
  const isDark = settings.colorTheme === 'high-contrast-dark';

  return (
    <div className="space-y-4">
      <div
        className={`p-4 sm:p-5 rounded-3xl border-2 ${
          isDark
            ? 'bg-slate-900/70 border-slate-700 text-slate-200'
            : 'bg-white/80 border-white text-slate-800'
        }`}
      >
        <div className="flex items-center gap-2 mb-1">
          <GraduationCap className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          <h2 className="font-black text-xl sm:text-2xl">Learn Sudoku, one idea at a time</h2>
        </div>
        <p className="font-bold text-sm sm:text-base leading-snug opacity-80">
          Every level teaches one new way of working a square out, and the hint button always
          explains its reasoning before it gives you the number. Start at the top.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SUDOKU_LEVELS.map(level => {
          const record = progress.records[level.id];
          const locked = level.number > progress.unlockedLevel;
          const solved = (record?.solved ?? 0) > 0;

          return (
            <div
              key={level.id}
              className={`rounded-3xl border-4 p-4 sm:p-5 shadow-lg flex flex-col gap-3 transition-colors ${
                locked
                  ? isDark
                    ? 'border-slate-800 bg-slate-900/40 text-slate-400'
                    : 'border-slate-200 bg-slate-100/70 text-slate-500'
                  : solved
                  ? 'border-emerald-400 bg-emerald-50/90 dark:border-emerald-700 dark:bg-emerald-950/50 text-slate-900 dark:text-slate-100'
                  : isDark
                  ? 'border-slate-700 bg-slate-900/70 text-slate-100'
                  : 'border-white bg-white/90 text-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center font-black text-xl ${
                      locked
                        ? 'bg-slate-300 text-slate-600 dark:bg-slate-800 dark:text-slate-500'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {locked ? <Lock className="w-6 h-6" /> : level.number}
                  </span>
                  <div>
                    <h3 className="font-black text-lg sm:text-xl leading-tight">{level.name}</h3>
                    <p className="font-bold text-xs sm:text-sm opacity-75">
                      {level.shape.size} × {level.shape.size}
                    </p>
                  </div>
                </div>
                {solved && (
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-black">
                    <Star className="w-4 h-4 fill-white" />
                    {record?.solved}
                  </span>
                )}
              </div>

              <p className="font-bold text-sm sm:text-base leading-snug opacity-90">
                {level.tagline}
              </p>

              {record?.bestSeconds !== undefined && (
                <div className="flex flex-wrap gap-3 text-xs font-black opacity-75">
                  <span className="flex items-center gap-1">
                    <Timer className="w-4 h-4" /> best {formatTime(record.bestSeconds)}
                  </span>
                  {record.bestHints !== undefined && (
                    <span className="flex items-center gap-1">
                      <Lightbulb className="w-4 h-4" />
                      {record.bestHints === 0 ? 'no hints needed' : `fewest hints ${record.bestHints}`}
                    </span>
                  )}
                </div>
              )}

              {locked ? (
                <div className="mt-auto space-y-2">
                  <p className="font-bold text-xs sm:text-sm">
                    Finish level {level.number - 1} to unlock this one.
                  </p>
                  <button
                    type="button"
                    onClick={() => onPlay(level)}
                    className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-400 dark:border-slate-600 font-black text-sm active:scale-95 transition-transform"
                  >
                    Try it anyway
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onPlay(level)}
                  className="mt-auto w-full flex items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg shadow-md active:scale-95 transition-transform"
                >
                  <Play className="w-6 h-6 fill-white" />
                  {solved ? 'Play again' : 'Start'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
