import { defByKind } from '../parts';
import type { ConsoleLine, PartInstance } from '../types';

interface Props {
  boards: PartInstance[];
  activeBoard: PartInstance | null;
  running: boolean;
  consoleLines: ConsoleLine[];
  onSelectBoard: (id: string) => void;
  onCodeChange: (id: string, code: string) => void;
  onClearConsole: () => void;
}

export function CodePanel({
  boards,
  activeBoard,
  running,
  consoleLines,
  onSelectBoard,
  onCodeChange,
  onClearConsole,
}: Props) {
  return (
    <div className="code-panel">
      <div className="code-header">
        <h2>Code</h2>
        {boards.length > 1 && activeBoard && (
          <select value={activeBoard.id} onChange={(e) => onSelectBoard(e.target.value)}>
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {defByKind(b.kind)?.name ?? b.kind}
              </option>
            ))}
          </select>
        )}
        {running && <span className="pill pill-live">changes apply on next run</span>}
      </div>
      {activeBoard ? (
        <textarea
          className="code-editor"
          spellCheck={false}
          value={activeBoard.code ?? ''}
          onChange={(e) => onCodeChange(activeBoard.id, e.target.value)}
          aria-label="Sketch source code"
        />
      ) : (
        <p className="muted code-empty">
          Add a board from the palette to write a sketch for it.
        </p>
      )}
      <div className="console-header">
        <h2>Console</h2>
        <button type="button" className="btn btn-small" onClick={onClearConsole}>
          Clear
        </button>
      </div>
      <pre className="console" aria-live="polite">
        {consoleLines.length === 0 ? (
          <span className="muted">print(...) output and sketch errors appear here.</span>
        ) : (
          consoleLines.map((line, i) => (
            <span key={i} className={line.isError ? 'console-error' : undefined}>
              {line.text}
              {'\n'}
            </span>
          ))
        )}
      </pre>
    </div>
  );
}
