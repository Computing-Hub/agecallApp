import { defByKind } from '../parts';
import type { PartInstance, PropValue, Wire } from '../types';

export const WIRE_COLORS = [
  '#e11d48',
  '#2563eb',
  '#16a34a',
  '#f59e0b',
  '#9333ea',
  '#0d9488',
  '#374151',
];

interface Props {
  part: PartInstance | null;
  wire: Wire | null;
  onProps: (id: string, patch: Record<string, PropValue>) => void;
  onWireColor: (id: string, color: string) => void;
  onDelete: () => void;
}

function num(v: PropValue | undefined, fallback: number): number {
  return typeof v === 'number' ? v : fallback;
}

export function Inspector({ part, wire, onProps, onWireColor, onDelete }: Props) {
  if (!part && !wire) {
    return (
      <div className="inspector">
        <h2>Inspector</h2>
        <p className="muted">Select a part or a wire to edit it here.</p>
      </div>
    );
  }

  if (wire) {
    return (
      <div className="inspector">
        <h2>Wire</h2>
        <div className="swatch-row">
          {WIRE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch${wire.color === c ? ' swatch-active' : ''}`}
              style={{ background: c }}
              aria-label={`Set wire color ${c}`}
              onClick={() => onWireColor(wire.id, c)}
            />
          ))}
        </div>
        <button type="button" className="btn btn-danger" onClick={onDelete}>
          Delete wire
        </button>
      </div>
    );
  }

  const p = part as PartInstance;
  const def = defByKind(p.kind);

  const slider = (
    label: string,
    prop: string,
    min: number,
    max: number,
    unit = '',
  ) => (
    <label className="field">
      <span>
        {label}: <strong>{num(p.props[prop], min)}{unit}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={num(p.props[prop], min)}
        onChange={(e) => onProps(p.id, { [prop]: Number(e.target.value) })}
      />
    </label>
  );

  return (
    <div className="inspector">
      <h2>{def?.name ?? p.kind}</h2>
      {def && <p className="muted">{def.blurb}</p>}

      {p.kind === 'potentiometer' && slider('Position', 'value', 0, 1023)}
      {p.kind === 'ldr' && slider('Light level', 'light', 0, 100, '%')}
      {p.kind === 'temp' && slider('Temperature', 'temp', -10, 50, '°C')}
      {p.kind === 'ultrasonic' && slider('Distance', 'distance', 2, 300, 'cm')}
      {p.kind === 'pir' && (
        <label className="field field-row">
          <input
            type="checkbox"
            checked={p.props.motion === true}
            onChange={(e) => onProps(p.id, { motion: e.target.checked })}
          />
          <span>Motion detected</span>
        </label>
      )}
      {p.kind === 'button' && (
        <p className="muted">Hold the red cap on the canvas to press it.</p>
      )}
      {p.kind === 'led' && (
        <label className="field">
          <span>Color</span>
          <select
            value={String(p.props.color ?? 'red')}
            onChange={(e) => onProps(p.id, { color: e.target.value })}
          >
            <option value="red">Red</option>
            <option value="green">Green</option>
            <option value="yellow">Yellow</option>
            <option value="blue">Blue</option>
          </select>
        </label>
      )}
      {def?.isBoard && (
        <p className="muted">Edit this board's sketch in the Code panel below.</p>
      )}

      <button type="button" className="btn btn-danger" onClick={onDelete}>
        Delete part
      </button>
    </div>
  );
}
