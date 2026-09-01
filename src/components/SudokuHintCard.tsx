import React from 'react';
import { Lightbulb, Eye, Crosshair, CheckCircle2, X, PenLine } from 'lucide-react';
import { AppSettings } from '../types';
import { SudokuShape, SudokuStep, TECHNIQUE_NAMES, cellName } from '../utils/sudoku';

/**
 * A hint is delivered in three stages, and the whole point of the feature lives in that
 * split. Handing over the answer teaches nothing; the stages walk the player through the
 * same argument a solver makes — where to look, which square, and only then why the number
 * has to be what it is. The player can stop at any stage and work the rest out themselves.
 */
export type HintStage = 1 | 2 | 3;

interface SudokuHintCardProps {
  step: SudokuStep;
  stage: HintStage;
  shape: SudokuShape;
  settings: AppSettings;
  onMore: () => void;
  onWriteIn: () => void;
  onDismiss: () => void;
}

const STAGE_HEADINGS: Record<HintStage, { icon: React.ReactNode; label: string }> = {
  1: { icon: <Eye className="w-5 h-5" />, label: 'Step 1 — Where to look' },
  2: { icon: <Crosshair className="w-5 h-5" />, label: 'Step 2 — Which square' },
  3: { icon: <CheckCircle2 className="w-5 h-5" />, label: 'Step 3 — Why it must be this' },
};

export const SudokuHintCard: React.FC<SudokuHintCardProps> = ({
  step,
  stage,
  shape,
  settings,
  onMore,
  onWriteIn,
  onDismiss,
}) => {
  const heading = STAGE_HEADINGS[stage];
  const textSize =
    settings.fontSize === 'extra-large'
      ? 'text-xl sm:text-2xl'
      : settings.fontSize === 'large'
      ? 'text-lg sm:text-xl'
      : 'text-base sm:text-lg';

  return (
    <section
      aria-live="polite"
      className="rounded-3xl border-4 border-amber-400 dark:border-amber-500/70 bg-amber-50/95 dark:bg-amber-950/60 shadow-xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100 font-black text-xs sm:text-sm uppercase tracking-wide">
          <Lightbulb className="w-5 h-5 shrink-0" />
          <span>{heading.label}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close the hint"
          className="shrink-0 p-2 rounded-xl bg-amber-200/80 dark:bg-amber-900/80 text-amber-900 dark:text-amber-100 active:scale-95 transition-transform"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Stage 1: the region only — no square named, nothing given away. */}
      {stage === 1 && (
        <p className={`font-black text-amber-950 dark:text-amber-50 ${textSize} leading-snug`}>
          {step.lookHere}
        </p>
      )}

      {/* Stage 2: the square, and the question worth asking about it. */}
      {stage === 2 && (
        <div className="space-y-2">
          <p className={`font-black text-amber-950 dark:text-amber-50 ${textSize} leading-snug`}>
            {step.kind === 'place'
              ? `The square highlighted in orange is ${cellName(shape, step.cell)}.`
              : step.title + '.'}
          </p>
          <p className="font-bold text-amber-900 dark:text-amber-200 text-sm sm:text-base leading-snug">
            {step.kind === 'place'
              ? 'The paler orange squares hold the numbers that decide it. Can you see which number has to go in?'
              : 'The paler orange squares are the ones this rules a number out of.'}
          </p>
        </div>
      )}

      {/* Stage 3: the full argument, ending in the number. */}
      {stage === 3 && (
        <div className="space-y-3">
          <p className="text-xs font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">
            {TECHNIQUE_NAMES[step.technique]}
          </p>

          {step.prerequisites.length > 0 && (
            <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-700 bg-amber-100/70 dark:bg-amber-900/40 p-3 space-y-2">
              <p className="text-xs font-black uppercase tracking-wide text-amber-800 dark:text-amber-300">
                First, this narrows things down
              </p>
              {step.prerequisites.map((pre, i) => (
                <div key={i} className="space-y-1">
                  <p className="font-extrabold text-sm sm:text-base text-amber-950 dark:text-amber-50">
                    {pre.title}
                  </p>
                  <ul className="space-y-0.5">
                    {pre.because.map((line, j) => (
                      <li
                        key={j}
                        className="font-semibold text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-snug"
                      >
                        • {line}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          <p className={`font-black text-amber-950 dark:text-amber-50 ${textSize} leading-snug`}>
            {step.title}
          </p>

          <ul className="space-y-1.5">
            {step.because.map((line, i) => (
              <li
                key={i}
                className="flex gap-2 font-bold text-amber-900 dark:text-amber-100 text-sm sm:text-base leading-snug"
              >
                <span aria-hidden="true" className="text-amber-500">
                  •
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-3 pt-1">
        {stage < 3 && (
          <button
            type="button"
            onClick={onMore}
            className="flex-1 min-w-[160px] px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-base sm:text-lg shadow-md active:scale-95 transition-transform"
          >
            Tell me more
          </button>
        )}
        {stage === 3 && step.kind === 'place' && (
          <button
            type="button"
            onClick={onWriteIn}
            className="flex-1 min-w-[160px] flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-base sm:text-lg shadow-md active:scale-95 transition-transform"
          >
            <PenLine className="w-5 h-5" />
            Write in the {step.value}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="flex-1 min-w-[160px] px-5 py-3 rounded-2xl border-2 border-amber-500 text-amber-900 dark:text-amber-200 font-black text-base sm:text-lg active:scale-95 transition-transform"
        >
          {stage === 3 ? 'I will do it myself' : 'I can see it — let me try'}
        </button>
      </div>
    </section>
  );
};
