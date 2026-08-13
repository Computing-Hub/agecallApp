import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { CanvasPart, CANVAS_H, CANVAS_W } from './components/CanvasPart';
import { CodePanel } from './components/CodePanel';
import { Inspector, WIRE_COLORS } from './components/Inspector';
import { Palette } from './components/Palette';
import { createPart, defByKind, newId } from './parts';
import { BuzzerAudio, Simulator } from './sim';
import type {
  ConsoleLine,
  PartInstance,
  PinRef,
  Project,
  PropValue,
  Wire,
} from './types';

const STORAGE_KEY = 'circuit-studio_project_v1';

type Selection = { type: 'part' | 'wire'; id: string } | null;

/** First-run demo: an Uno blinking an LED on D13, ready to Run. */
function demoProject(): Project {
  const uno = createPart('uno', 340, 320);
  const led = createPart('led', 700, 200);
  return {
    parts: [uno, led],
    wires: [
      { id: newId('w'), a: { partId: uno.id, pinId: 'D13' }, b: { partId: led.id, pinId: 'A' }, color: '#f59e0b' },
      { id: newId('w'), a: { partId: uno.id, pinId: 'GND2' }, b: { partId: led.id, pinId: 'C' }, color: '#374151' },
    ],
  };
}

function sanitizeProject(raw: unknown): Project | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const candidate = raw as { parts?: unknown; wires?: unknown };
  if (!Array.isArray(candidate.parts) || !Array.isArray(candidate.wires)) return null;
  const parts = (candidate.parts as PartInstance[]).filter(
    (p) =>
      p &&
      typeof p.id === 'string' &&
      typeof p.x === 'number' &&
      typeof p.y === 'number' &&
      defByKind(p.kind) !== undefined,
  );
  const ids = new Set(parts.map((p) => p.id));
  const hasPin = (ref: PinRef | undefined) =>
    ref !== undefined &&
    ids.has(ref.partId) &&
    defByKind(parts.find((p) => p.id === ref.partId)?.kind ?? '')?.pins.some(
      (pin) => pin.id === ref.pinId,
    ) === true;
  const wires = (candidate.wires as Wire[]).filter(
    (w) => w && typeof w.id === 'string' && hasPin(w.a) && hasPin(w.b),
  );
  return {
    parts: parts.map((p) => ({ ...p, props: { ...(p.props ?? {}) } })),
    wires,
  };
}

function loadProject(): Project {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const project = sanitizeProject(JSON.parse(raw));
      if (project && project.parts.length > 0) return project;
    }
  } catch {
    // Corrupt storage falls through to the demo project.
  }
  return demoProject();
}

function pinPosition(part: PartInstance, pinId: string): { x: number; y: number } | null {
  const pin = defByKind(part.kind)?.pins.find((p) => p.id === pinId);
  if (!pin) return null;
  return { x: part.x + pin.x, y: part.y + pin.y };
}

function wirePath(ax: number, ay: number, bx: number, by: number): string {
  const sag = Math.min(60, 24 + Math.abs(bx - ax) / 8);
  return `M ${ax} ${ay} C ${ax} ${ay + sag}, ${bx} ${by + sag}, ${bx} ${by}`;
}

export default function App() {
  const initial = useMemo(loadProject, []);
  const [parts, setParts] = useState<PartInstance[]>(initial.parts);
  const [wires, setWires] = useState<Wire[]>(initial.wires);
  const [selection, setSelection] = useState<Selection>(null);
  const [pendingPin, setPendingPin] = useState<PinRef | null>(null);
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const simRef = useRef<Simulator | null>(null);
  simRef.current ??= new Simulator();
  const sim = simRef.current;
  const audioRef = useRef<BuzzerAudio | null>(null);
  audioRef.current ??= new BuzzerAudio();
  const importRef = useRef<HTMLInputElement>(null);

  // Keep the simulator's view of the circuit current on every commit.
  useEffect(() => {
    sim.sync(parts, wires);
  }, [sim, parts, wires]);

  useEffect(() => {
    sim.onPrint = (text, isError) =>
      setConsoleLines((prev) => [...prev.slice(-199), { text, isError }]);
    return () => {
      sim.stop();
    };
  }, [sim]);

  // Autosave (debounced) — same localStorage-only persistence as AgeCall.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ parts, wires }));
      } catch {
        // Best-effort: a full quota just means no autosave this time.
      }
    }, 300);
    return () => clearTimeout(id);
  }, [parts, wires]);

  // While running: repaint at ~10fps so LEDs/buzzers track the sketch, and
  // keep buzzer audio in sync with the resolved nets.
  useEffect(() => {
    const audio = audioRef.current;
    if (!running || !audio) return;
    const id = setInterval(() => {
      setTick((t) => t + 1);
      audio.update(
        parts.filter((p) => p.kind === 'buzzer' && sim.buzzerActive(p)).map((p) => p.id),
      );
    }, 100);
    return () => {
      clearInterval(id);
      audio.stopAll();
    };
  }, [running, parts, wires, sim]);

  const deleteSelection = useCallback(() => {
    setSelection((sel) => {
      if (!sel) return sel;
      if (sel.type === 'wire') {
        setWires((prev) => prev.filter((w) => w.id !== sel.id));
      } else {
        setParts((prev) => prev.filter((p) => p.id !== sel.id));
        setWires((prev) =>
          prev.filter((w) => w.a.partId !== sel.id && w.b.partId !== sel.id),
        );
      }
      return null;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingPin(null);
        return;
      }
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      deleteSelection();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteSelection]);

  const addPart = (kind: string) => {
    const cascade = (parts.length % 6) * 28;
    const newPart = createPart(kind, 420 + cascade, 560 + cascade);
    setParts((prev) => [...prev, newPart]);
    setSelection({ type: 'part', id: newPart.id });
    if (defByKind(kind)?.isBoard) setActiveBoardId(newPart.id);
  };

  const movePart = (id: string, x: number, y: number) =>
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, x, y } : p)));

  const updateProps = (id: string, patch: Record<string, PropValue>) =>
    setParts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, props: { ...p.props, ...patch } } : p)),
    );

  const updateCode = (id: string, code: string) =>
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, code } : p)));

  const handlePinClick = (ref: PinRef) => {
    if (!pendingPin) {
      setPendingPin(ref);
      return;
    }
    if (pendingPin.partId === ref.partId && pendingPin.pinId === ref.pinId) {
      setPendingPin(null);
      return;
    }
    const roleOf = (r: PinRef) =>
      defByKind(parts.find((p) => p.id === r.partId)?.kind ?? '')?.pins.find(
        (pin) => pin.id === r.pinId,
      )?.role;
    const roles = [roleOf(pendingPin), roleOf(ref)];
    const color = roles.some((r) => r === 'gnd' || r === 'gnd-src')
      ? '#374151'
      : roles.some((r) => r === 'pwr' || r === 'vcc')
        ? '#e11d48'
        : WIRE_COLORS[wires.length % 6];
    const wire: Wire = { id: newId('w'), a: pendingPin, b: ref, color };
    setWires((prev) => [...prev, wire]);
    setPendingPin(null);
    setSelection({ type: 'wire', id: wire.id });
  };

  const handleCanvasPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!pendingPin) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setMouse({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.target === e.currentTarget) {
      setPendingPin(null);
      setSelection(null);
    }
  };

  const handleRun = () => {
    setConsoleLines([]);
    sim.start();
    setRunning(true);
  };

  const handleStop = () => {
    sim.stop();
    setRunning(false);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ parts, wires }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'circuit-studio-project.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File) => {
    try {
      const project = sanitizeProject(JSON.parse(await file.text()));
      if (!project) throw new Error('not a Circuit Studio project');
      handleStop();
      setParts(project.parts);
      setWires(project.wires);
      setSelection(null);
      setPendingPin(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setConsoleLines((prev) => [...prev, { text: `Import failed: ${msg}`, isError: true }]);
    }
  };

  const handleReset = () => {
    if (!window.confirm('Clear the canvas and restore the demo circuit?')) return;
    handleStop();
    const demo = demoProject();
    setParts(demo.parts);
    setWires(demo.wires);
    setSelection(null);
    setPendingPin(null);
  };

  const boards = parts.filter((p) => defByKind(p.kind)?.isBoard);
  const activeBoard = boards.find((b) => b.id === activeBoardId) ?? boards[0] ?? null;
  const selectedPart =
    selection?.type === 'part' ? parts.find((p) => p.id === selection.id) ?? null : null;
  const selectedWire =
    selection?.type === 'wire' ? wires.find((w) => w.id === selection.id) ?? null : null;
  const pendingPos = pendingPin
    ? (() => {
        const part = parts.find((p) => p.id === pendingPin.partId);
        return part ? pinPosition(part, pendingPin.pinId) : null;
      })()
    : null;

  return (
    <div className="app">
      <header className="topbar">
        <h1>⚡ Circuit Studio</h1>
        <span className="subtitle">virtual microcontroller &amp; sensor lab</span>
        <div className="topbar-actions">
          {running ? (
            <button type="button" className="btn btn-stop" onClick={handleStop}>
              ■ Stop
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-run"
              onClick={handleRun}
              disabled={boards.length === 0}
              title={boards.length === 0 ? 'Add a board first' : 'Run all sketches'}
            >
              ▶ Run
            </button>
          )}
          <button type="button" className="btn" onClick={handleExport}>
            Export
          </button>
          <button type="button" className="btn" onClick={() => importRef.current?.click()}>
            Import
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
              e.target.value = '';
            }}
          />
          <button type="button" className="btn" onClick={handleReset}>
            Reset
          </button>
        </div>
      </header>

      <div className="main">
        <Palette onAdd={addPart} />

        <div className="canvas-wrap">
          <svg
            width={CANVAS_W}
            height={CANVAS_H}
            className="canvas"
            onPointerMove={handleCanvasPointerMove}
            onPointerDown={handleCanvasPointerDown}
            role="application"
            aria-label="Circuit canvas"
          >
            <defs>
              <pattern id="grid" width={20} height={20} patternUnits="userSpaceOnUse">
                <circle cx={1.2} cy={1.2} r={1.2} fill="#dbe3ec" />
              </pattern>
            </defs>
            <rect
              width={CANVAS_W}
              height={CANVAS_H}
              fill="url(#grid)"
              pointerEvents="none"
            />

            {wires.map((wire) => {
              const partA = parts.find((p) => p.id === wire.a.partId);
              const partB = parts.find((p) => p.id === wire.b.partId);
              if (!partA || !partB) return null;
              const a = pinPosition(partA, wire.a.pinId);
              const b = pinPosition(partB, wire.b.pinId);
              if (!a || !b) return null;
              const d = wirePath(a.x, a.y, b.x, b.y);
              const isSelected = selection?.type === 'wire' && selection.id === wire.id;
              return (
                <g key={wire.id}>
                  <path
                    d={d}
                    className="wire-hit"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelection({ type: 'wire', id: wire.id });
                      setPendingPin(null);
                    }}
                  />
                  <path
                    d={d}
                    className={`wire${isSelected ? ' wire-selected' : ''}`}
                    stroke={wire.color}
                  />
                </g>
              );
            })}

            {pendingPos && mouse && (
              <path
                d={wirePath(pendingPos.x, pendingPos.y, mouse.x, mouse.y)}
                className="wire wire-pending"
                stroke="#64748b"
              />
            )}

            {parts.map((part) => {
              const def = defByKind(part.kind);
              if (!def) return null;
              return (
                <CanvasPart
                  key={part.id}
                  part={part}
                  def={def}
                  selected={selection?.type === 'part' && selection.id === part.id}
                  sim={sim}
                  pendingPin={pendingPin}
                  onSelect={(id) => {
                    setSelection({ type: 'part', id });
                    if (defByKind(part.kind)?.isBoard) setActiveBoardId(id);
                  }}
                  onMove={movePart}
                  onPinClick={handlePinClick}
                  onProps={updateProps}
                />
              );
            })}
          </svg>
        </div>

        <aside className="side">
          <Inspector
            part={selectedPart}
            wire={selectedWire}
            onProps={updateProps}
            onWireColor={(id, color) =>
              setWires((prev) => prev.map((w) => (w.id === id ? { ...w, color } : w)))
            }
            onDelete={deleteSelection}
          />
          <CodePanel
            boards={boards}
            activeBoard={activeBoard}
            running={running}
            consoleLines={consoleLines}
            onSelectBoard={setActiveBoardId}
            onCodeChange={updateCode}
            onClearConsole={() => setConsoleLines([])}
          />
        </aside>
      </div>
    </div>
  );
}
