import { PART_DEFS } from '../parts';
import type { PartCategory } from '../types';

const CATEGORIES: PartCategory[] = ['Boards', 'Inputs & Sensors', 'Outputs'];

const KIND_ICONS: Record<string, string> = {
  uno: '🔲',
  esp32: '📶',
  button: '🔘',
  potentiometer: '🎛️',
  ldr: '☀️',
  temp: '🌡️',
  pir: '🚶',
  ultrasonic: '📏',
  led: '💡',
  buzzer: '🔔',
};

interface Props {
  onAdd: (kind: string) => void;
}

export function Palette({ onAdd }: Props) {
  return (
    <nav className="palette" aria-label="Part palette">
      {CATEGORIES.map((category) => (
        <section key={category}>
          <h2>{category}</h2>
          {PART_DEFS.filter((d) => d.category === category).map((d) => (
            <button
              key={d.kind}
              type="button"
              className="palette-item"
              title={d.blurb}
              onClick={() => onAdd(d.kind)}
            >
              <span className="palette-icon" aria-hidden="true">
                {KIND_ICONS[d.kind] ?? '⚙️'}
              </span>
              {d.name}
            </button>
          ))}
        </section>
      ))}
      <p className="palette-hint">
        Click a part to add it, drag it into place, then click two pins to run a
        wire between them. Press <kbd>Esc</kbd> to cancel a wire,{' '}
        <kbd>Delete</kbd> to remove the selection.
      </p>
    </nav>
  );
}
